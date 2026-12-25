import { Router } from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import { one, many, query, audit, logEvent } from '../db.js';
import { ApiError, badRequest, notFound, intParam, isoDate, str, rateLimit } from '../http.js';
import { requireUser, consentState } from '../services/auth.js';
import { getScheme } from '../services/schemes.js';
import { documentState } from '../services/readiness.js';
import { saveFile, readFile, deleteFile } from '../services/storage.js';
import { sniff, extractText } from '../services/ocr.js';
import { maskIds } from '../services/extract.js';
import { readDocument } from '../agents/document.js';
import { analyseRejection, draftLetter } from '../agents/rejection.js';
import { handleMessage } from '../agents/coordinator.js';
import { newRun, runAgent } from '../agents/runtime.js';
import { createApplication, getApplication, listApplications, timeline, changeState, preparation } from '../services/applications.js';
import { loadCitizen, recommendations, syncNotifications, buildPlan, doneActions, DOC_COLS, listDocuments } from '../services/citizen.js';
import { completion } from '../services/profile.js';
import { checklistPdf } from '../services/pdf.js';
import { DOC_TYPES, docLabel, PRE_SUBMIT_STATES } from '../catalog.js';
import { config } from '../config.js';

export const router = Router();
router.use(requireUser);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadBytes, files: 1, fields: 5, parts: 7 } }).single('file');
const uploadLimit = rateLimit({ name: 'upload', max: 20, windowMs: 10 * 60000 });
const ALL_SCOPES = ['profile', 'documents', 'applications']; // the citizen started these flows directly
const fileFrom = req => {
  if (!req.file?.buffer?.length) throw badRequest('Please choose a file.', 'कृपया फ़ाइल चुनें।');
  const mime = sniff(req.file.buffer);
  if (!mime) throw new ApiError(415, 'bad_type', 'Please upload a PDF, JPG or PNG file.', 'कृपया PDF, JPG या PNG फ़ाइल डालें।');
  return { buffer: req.file.buffer, mime };
};

// ---------- dashboard, recommendations, plan ----------
router.get('/dashboard', async (req, res) => {
  const c = await loadCitizen(req.user.id);
  const recs = recommendations(c);
  const live = recs.filter(r => !r.dismissed);
  const [notifications, done, recent] = await Promise.all([syncNotifications(c), doneActions(req.user.id),
    many("SELECT e.id, e.kind, e.payload->>'to' AS state, e.created_at, s.config->'name' AS scheme_name FROM events e LEFT JOIN applications a ON a.id = e.application_id LEFT JOIN schemes s ON s.id = a.scheme_id WHERE e.user_id = $1 ORDER BY e.id DESC LIMIT 6", [req.user.id])]);
  const active = c.apps.filter(a => a.active);
  const missing = new Map();
  for (const r of live.filter(x => x.saved || active.some(a => a.scheme_id === x.scheme.id && PRE_SUBMIT_STATES.includes(a.state)))) for (const i of r.readiness.items) if (!i.optional && ['missing', 'expired'].includes(i.status)) missing.set(i.type, i.label);
  res.json({
    completion: completion(c.profile), plan: buildPlan(c, recs, done).filter(s => !s.done).slice(0, 5),
    recommended: live.filter(r => ['potentially_eligible', 'more_info'].includes(r.eligibility.status)).slice(0, 4), potentially_eligible_count: live.filter(r => r.eligibility.status === 'potentially_eligible').length,
    active_applications: active.slice(0, 5), active_count: active.length, missing_documents: [...missing].map(([type, label]) => ({ type, label })),
    deadlines: [...active.filter(a => a.user_deadline).map(a => ({ date: a.user_deadline, name: a.scheme_name, official: false, to: `/applications/${a.id}` })),
      ...live.filter(r => r.saved && c.byId[r.scheme.id].deadline?.verified).map(r => ({ date: c.byId[r.scheme.id].deadline.date, name: r.scheme.name, official: true, to: `/schemes/${r.scheme.id}` }))].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5),
    notifications: notifications.filter(n => !n.read_at).slice(0, 3), unread: notifications.filter(n => !n.read_at).length, recent,
  });
});
router.get('/recommendations', async (req, res) => { const c = await loadCitizen(req.user.id); res.json({ completion: completion(c.profile), items: recommendations(c) }); });
router.put('/schemes/:id/mark', async (req, res) => {
  const s = await getScheme(req.params.id);
  const b = v => (typeof v === 'boolean' ? v : null);
  const row = await one(`INSERT INTO user_schemes (user_id, scheme_id, saved, dismissed) VALUES ($1,$2,coalesce($3,false),coalesce($4,false))
    ON CONFLICT (user_id, scheme_id) DO UPDATE SET saved = coalesce($3, user_schemes.saved), dismissed = coalesce($4, user_schemes.dismissed), updated_at = now() RETURNING saved, dismissed`, [req.user.id, s.id, b(req.body?.saved), b(req.body?.dismissed)]);
  res.json(row);
});
router.get('/plan', async (req, res) => { const c = await loadCitizen(req.user.id); res.json({ items: buildPlan(c, recommendations(c), await doneActions(req.user.id)) }); });
router.put('/plan', async (req, res) => {
  const key = str(req.body?.key, 300, { required: true, en: 'Step', hi: 'काम' });
  if (req.body?.done) await query('INSERT INTO action_completions (user_id, key) VALUES ($1,$2) ON CONFLICT DO NOTHING', [req.user.id, key]);
  else await query('DELETE FROM action_completions WHERE user_id = $1 AND key = $2', [req.user.id, key]);
  res.status(204).end();
});

// ---------- documents ----------
const docView = d => ({ ...d, label: docLabel(d.doc_type), state: documentState(d) });
const ownDoc = async (req, cols = DOC_COLS) => { const d = await one(`SELECT ${cols} FROM documents WHERE id = $1 AND user_id = $2`, [intParam(req.params.id), req.user.id]); if (!d) throw notFound(); return d; };
const docType = v => { if (!Object.hasOwn(DOC_TYPES, String(v))) throw badRequest('Choose the type of document.', 'दस्तावेज़ का प्रकार चुनें।'); return v; };
router.get('/documents', async (req, res) => res.json({ items: (await listDocuments(req.user.id)).map(docView) }));
router.post('/documents', uploadLimit, (req, _res, next) => {
  if (!consentState(req.user.consent_log).store_documents) throw new ApiError(403, 'consent_required', 'Please allow us to store your documents first.', 'पहले दस्तावेज़ सहेजने की अनुमति दें।', { consent: 'store_documents' });
  next();
}, upload, async (req, res) => {
  const { buffer, mime } = fileFrom(req);
  const declaredType = req.body.doc_type ? docType(req.body.doc_type) : null;
  const sha = crypto.createHash('sha256').update(buffer).digest('hex');
  const dup = await one('SELECT id, doc_type FROM documents WHERE user_id = $1 AND sha256 = $2', [req.user.id, sha]);
  const duplicate = d => new ApiError(409, 'duplicate', 'You have already uploaded this file.', 'यह फ़ाइल आप पहले ही डाल चुके हैं।', { document_id: d.id });
  if (dup) throw duplicate(dup);
  const run = newRun({ userId: req.user.id, grants: ALL_SCOPES });
  const r = await runAgent(run, 'document', usage => readDocument(buffer, mime, { declaredType, allowExternal: consentState(req.user.consent_log).external_ai, usage }), { timeoutMs: 170000, detail: { mime } });
  const others = await many('SELECT id FROM documents WHERE user_id = $1 AND doc_type = $2', [req.user.id, r.doc_type]);
  if (others.length && r.doc_type !== 'other') r.warnings.push({ code: 'same_type', en: 'You already have a document of this type. Delete the older one if you do not need it.', hi: 'इस प्रकार का दस्तावेज़ पहले से है। पुराने की ज़रूरत न हो तो हटा दें।' });
  const ref = await saveFile(buffer);
  let row;
  try {
    row = await one(`INSERT INTO documents (user_id, doc_type, fields, field_meta, quality_score, file_ref, status, sha256, mime, size_bytes, original_name, issued_on, expires_on, warnings, extraction_method)
      VALUES ($1,$2,$3,$4,$5,$6,'needs_verification',$7,$8,$9,$10,$11,$12,$13,$14) RETURNING ${DOC_COLS}`,
      [req.user.id, r.doc_type, r.fields, r.field_meta, r.quality_score, ref, sha, mime, buffer.length, maskIds(String(req.file.originalname || '')).slice(0, 120), r.issued_on, r.expires_on, JSON.stringify(r.warnings), r.method]);
  } catch (err) { await deleteFile(ref); if (err.code === '23505') throw duplicate({ id: null }); throw err; }
  await logEvent(req.user.id, 'document_added', { doc_type: r.doc_type }); await audit(req.user.id, 'document_uploaded', String(row.id));
  res.status(201).json(docView(row));
});
// "I have this at home" — lets citizens track sensitive papers without uploading them.
router.post('/documents/declare', async (req, res) => {
  const type = docType(req.body?.doc_type);
  const old = await one(`SELECT ${DOC_COLS} FROM documents WHERE user_id = $1 AND doc_type = $2 AND status = 'declared'`, [req.user.id, type]);
  if (old) return res.json(docView(old));
  const row = await one(`INSERT INTO documents (user_id, doc_type, fields, status) VALUES ($1,$2,'{}','declared') RETURNING ${DOC_COLS}`, [req.user.id, type]);
  await logEvent(req.user.id, 'document_declared', { doc_type: type });
  res.status(201).json(docView(row));
});
router.get('/documents/:id', async (req, res) => res.json(docView(await ownDoc(req))));
const EDITABLE = ['name', 'father_name', 'annual_income', 'certificate_number', 'dob', 'district', 'category', 'ifsc', 'disability_percent', 'aadhaar_last4'];
router.patch('/documents/:id', async (req, res) => {
  const d = await ownDoc(req);
  const fields = { ...(d.fields || {}) };
  const meta = { ...(d.field_meta || {}) };
  for (const [k, v] of Object.entries(req.body?.fields || {})) {
    if (!EDITABLE.includes(k)) continue;
    const s = str(v === null || v === undefined ? '' : String(v), 80, { en: 'Value', hi: 'जानकारी' });
    if (!s) { delete fields[k]; delete meta[k]; continue; }
    let clean = maskIds(s);
    if (k === 'annual_income' || k === 'disability_percent') { clean = Number(s.replace(/[,₹\s]/g, '')); if (!Number.isFinite(clean) || clean < 0) throw badRequest('Enter numbers only.', 'केवल संख्या लिखें।'); }
    if (k === 'dob') clean = isoDate(s);
    if (k === 'aadhaar_last4' && !/^\d{4}$/.test(s)) throw badRequest('Enter only the last 4 digits.', 'केवल आख़िरी 4 अंक लिखें।');
    if (String(fields[k] ?? '') !== String(clean)) meta[k] = { confidence: 1, source: 'citizen' };
    fields[k] = clean;
  }
  const has = k => Object.hasOwn(req.body || {}, k);
  const row = await one(`UPDATE documents SET doc_type=$3, fields=$4, field_meta=$5, issued_on=$6, expires_on=$7, status=$8, updated_at=now() WHERE id=$1 AND user_id=$2 RETURNING ${DOC_COLS}`,
    [d.id, req.user.id, has('doc_type') ? docType(req.body.doc_type) : d.doc_type, fields, meta, has('issued_on') ? isoDate(req.body.issued_on) : d.issued_on, has('expires_on') ? isoDate(req.body.expires_on) : d.expires_on, d.status === 'declared' ? 'declared' : req.body?.confirm === true ? 'confirmed' : has('confirm') || has('fields') ? 'needs_verification' : d.status]);
  if (req.body?.confirm) await logEvent(req.user.id, 'document_confirmed', { doc_type: row.doc_type });
  res.json(docView(row));
});
router.get('/documents/:id/file', async (req, res) => {
  const d = await ownDoc(req, 'file_ref, mime, doc_type');
  if (!d.file_ref) throw notFound();
  await audit(req.user.id, 'document_viewed', String(req.params.id));
  const ext = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg' }[d.mime] || 'bin';
  res.set({ 'Content-Type': d.mime || 'application/octet-stream', 'Content-Disposition': `inline; filename="${d.doc_type}.${ext}"`, 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" });
  res.send(await readFile(d.file_ref));
});
router.delete('/documents/:id', async (req, res) => {
  const row = await one('DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING file_ref', [intParam(req.params.id), req.user.id]);
  if (!row) throw notFound();
  await deleteFile(row.file_ref); await audit(req.user.id, 'document_deleted', String(req.params.id));
  res.status(204).end();
});

// ---------- applications ----------
router.get('/applications', async (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim();
  const all = await listApplications(req.user.id);
  res.json({ total: all.length, items: all.filter(a => (!q || `${a.scheme_name.en} ${a.scheme_name.hi} ${a.app_number || ''}`.toLowerCase().includes(q)) && (!req.query.state || a.state_label.en === req.query.state) && (!req.query.active || a.active === (req.query.active === 'true'))) });
});
router.post('/applications', async (req, res) => res.status(201).json(await createApplication(req.user.id, str(req.body?.scheme_id, 80, { required: true, en: 'Scheme', hi: 'योजना' }))));
router.get('/applications/:id', async (req, res) => {
  const id = intParam(req.params.id);
  const app = await getApplication(req.user.id, id);
  const c = await loadCitizen(req.user.id);
  res.json({ ...app, timeline: await timeline(req.user.id, id), preparation: preparation(await getScheme(app.scheme_id), c.profile, c.docs) });
});
router.patch('/applications/:id', async (req, res) => {
  const id = intParam(req.params.id);
  const cur = await getApplication(req.user.id, id);
  const has = k => Object.hasOwn(req.body || {}, k);
  await query('UPDATE applications SET notes=$3, app_number=$4, user_deadline=$5, updated_at=now() WHERE id=$1 AND user_id=$2',
    [id, req.user.id, has('notes') ? str(req.body.notes, 2000, { en: 'Notes', hi: 'टिप्पणी' }) : cur.notes, has('app_number') ? str(req.body.app_number, 60, { en: 'Application number', hi: 'आवेदन संख्या' }) : cur.app_number, has('user_deadline') ? isoDate(req.body.user_deadline) : cur.user_deadline]);
  res.json(await getApplication(req.user.id, id));
});
router.post('/applications/:id/state', async (req, res) => {
  const { state, confirmed, note, app_number, applied_on } = req.body || {};
  res.json(await changeState(req.user.id, intParam(req.params.id), state, { confirmed, note, app_number, applied_on, docs: await listDocuments(req.user.id) }));
});
// The citizen reviews everything, then approves. This never submits anything.
router.post('/applications/:id/prepare', async (req, res) => {
  const id = intParam(req.params.id);
  const app = await getApplication(req.user.id, id);
  if (![...PRE_SUBMIT_STATES, 'prepared', 'pdf_sent'].includes(app.state)) throw new ApiError(409, 'already_submitted', 'This application is already past the preparation step.', 'यह आवेदन तैयारी के चरण से आगे है।');
  const c = await loadCitizen(req.user.id);
  const scheme = await getScheme(app.scheme_id);
  const run = newRun({ userId: req.user.id, grants: ALL_SCOPES });
  const prep = await runAgent(run, 'application_preparation', () => preparation(scheme, c.profile, c.docs), { detail: { application: id } });
  if (!prep.can_prepare) {
    if (!prep.readiness.complete && app.state !== 'docs_pending') await changeState(req.user.id, id, 'docs_pending', { internal: true });
    throw new ApiError(409, 'not_ready', prep.blockers.map(b => b.en).join(' '), prep.blockers.map(b => b.hi).join(' '), { blockers: prep.blockers });
  }
  if (req.body?.reviewed !== true) throw new ApiError(409, 'review_required', 'Please review your details and tick the box first.', 'पहले अपनी जानकारी देखकर बॉक्स पर निशान लगाएँ।');
  await query("UPDATE applications SET meta = coalesce(meta,'{}') || jsonb_build_object('prepared_at', now()) WHERE id = $1 AND user_id = $2", [id, req.user.id]);
  if (app.state !== 'prepared') await changeState(req.user.id, id, 'prepared', { internal: true });
  res.json(await getApplication(req.user.id, id));
});
router.get('/applications/:id/checklist.pdf', rateLimit({ name: 'pdf', max: 20, windowMs: 60000 }), async (req, res) => {
  const app = await getApplication(req.user.id, intParam(req.params.id));
  const c = await loadCitizen(req.user.id);
  const scheme = await getScheme(app.scheme_id);
  const p = preparation(scheme, c.profile, c.docs);
  const l = req.query.lang === 'hi' ? 'hi' : 'en';
  const pdf = await checklistPdf({
    lang: l, scheme: scheme.name[l], department: scheme.department?.[l] || '', prepared: !!app.prepared_at, is_demo: c.user.is_demo, apply_url: scheme.apply_url || '',
    details: p.info.map(i => ({ label: i.label[l], value: i.value?.[l] || '' })),
    documents: p.readiness.items.map(i => ({ label: i.label[l], optional: i.optional, status: i.status, note: i.note?.[l] || '' })),
    steps: p.how_to_apply.map(s => s[l]), conditions: p.eligibility.manual_conditions.map(m => m[l]), sources: (scheme.sources || []).map(s => s.url), last_verified: scheme.verification?.last_verified || '',
  });
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="loksathi-checklist-${app.id}.pdf"`, 'Cache-Control': 'private, no-store' }).send(pdf);
});
router.delete('/applications/:id', async (req, res) => {
  const id = intParam(req.params.id);
  await getApplication(req.user.id, id);
  await query('DELETE FROM events WHERE application_id = $1', [id]);
  await query('DELETE FROM applications WHERE id = $1 AND user_id = $2', [id, req.user.id]);
  await audit(req.user.id, 'application_deleted', String(id));
  res.status(204).end();
});

// ---------- rejection help ----------
const CASE = "r.id, r.application_id, r.scheme_id, r.reason_text, r.analysis, r.draft, r.created_at, r.updated_at, s.config->'name' AS scheme_name";
const getCase = async (req, id) => { const r = await one(`SELECT ${CASE} FROM rejection_cases r LEFT JOIN schemes s ON s.id = r.scheme_id WHERE r.id = $1 AND r.user_id = $2`, [id, req.user.id]); if (!r) throw notFound(); return r; };
router.get('/rejections', async (req, res) => res.json({ items: await many(`SELECT ${CASE} FROM rejection_cases r LEFT JOIN schemes s ON s.id = r.scheme_id WHERE r.user_id = $1 ORDER BY r.id DESC`, [req.user.id]) }));
router.get('/rejections/:id', async (req, res) => res.json(await getCase(req, intParam(req.params.id))));
// Reads a letter into text for the citizen to check. The file itself is not kept.
router.post('/rejections/read-letter', uploadLimit, upload, async (req, res) => {
  const { buffer, mime } = fileFrom(req);
  const run = newRun({ userId: req.user.id, grants: ALL_SCOPES });
  const r = await runAgent(run, 'document', () => extractText(buffer, mime), { timeoutMs: 120000 });
  res.json({ text: maskIds(r.text).trim().slice(0, 4000), confidence: r.confidence, warnings: r.warnings });
});
router.post('/rejections', async (req, res) => {
  const text = maskIds(str(req.body?.text, 4000, { required: true, en: 'Rejection message', hi: 'अस्वीकृति का संदेश' }));
  const application = req.body?.application_id ? await getApplication(req.user.id, intParam(req.body.application_id)) : null;
  const schemeId = application?.scheme_id || req.body?.scheme_id || null;
  const scheme = schemeId ? await getScheme(schemeId) : null;
  const c = await loadCitizen(req.user.id);
  const run = newRun({ userId: req.user.id, grants: ALL_SCOPES });
  const analysis = await runAgent(run, 'rejection_analysis', () => analyseRejection({ text, scheme, profile: c.profile, docs: c.docs, application }));
  const draft = draftLetter({ analysis, scheme, text, language: req.body?.language === 'hi' ? 'hi' : 'en' });
  const { id } = await one('INSERT INTO rejection_cases (user_id, application_id, scheme_id, reason_text, analysis, draft) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id', [req.user.id, application?.id || null, schemeId, text, analysis, draft]);
  await logEvent(req.user.id, 'rejection_analysed', {}, application?.id || null);
  res.status(201).json(await getCase(req, id));
});
router.patch('/rejections/:id', async (req, res) => {
  const id = intParam(req.params.id);
  await getCase(req, id);
  await query('UPDATE rejection_cases SET draft = $3, updated_at = now() WHERE id = $1 AND user_id = $2', [id, req.user.id, str(req.body?.draft, 8000, { required: true, en: 'Draft', hi: 'मसौदा' })]);
  res.json(await getCase(req, id));
});
router.delete('/rejections/:id', async (req, res) => {
  const r = await query('DELETE FROM rejection_cases WHERE id = $1 AND user_id = $2', [intParam(req.params.id), req.user.id]);
  if (!r.rowCount) throw notFound();
  res.status(204).end();
});

// ---------- notifications ----------
router.get('/notifications', async (req, res) => { const items = await syncNotifications(await loadCitizen(req.user.id)); res.json({ items, unread: items.filter(n => !n.read_at).length }); });
router.post('/notifications/read-all', async (req, res) => { await query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL', [req.user.id]); res.status(204).end(); });
router.post('/notifications/:id/:action', async (req, res) => {
  const col = { read: 'read_at', dismiss: 'dismissed_at' }[req.params.action];
  if (!col) throw notFound();
  const r = await query(`UPDATE notifications SET ${col} = now() WHERE id = $1 AND user_id = $2`, [intParam(req.params.id), req.user.id]);
  if (!r.rowCount) throw notFound();
  res.status(204).end();
});

// ---------- assistant ----------
router.post('/assistant', rateLimit({ name: 'assistant', max: 30, windowMs: 60000 }), async (req, res) => {
  const message = maskIds(str(req.body?.message, 1000, { required: true, en: 'Message', hi: 'संदेश' }));
  res.json(await handleMessage({ user: req.user, message, contextScheme: typeof req.body?.context_scheme === 'string' ? req.body.context_scheme : null }));
});
