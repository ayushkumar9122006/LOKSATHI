import crypto from 'node:crypto';
import { one, many, query } from '../db.js';
import { allSchemes, recommend } from './schemes.js';
import { readiness, documentState } from './readiness.js';
import { listApplications } from './applications.js';
import { completion } from './profile.js';
import { indiaToday } from '../http.js';
import { docLabel, PRE_SUBMIT_STATES, FIELD } from '../catalog.js';

export const DOC_COLS = 'id, doc_type, fields, field_meta, quality_score, status, mime, size_bytes, original_name, issued_on, expires_on, warnings, extraction_method, created_at, updated_at, file_ref IS NOT NULL AS has_file';
export const listDocuments = userId => many(`SELECT ${DOC_COLS} FROM documents WHERE user_id = $1 ORDER BY id DESC`, [userId]);

export async function loadCitizen(userId) {
  const [user, docs, apps, marks, schemes] = await Promise.all([
    one('SELECT id, name, email, language, profile, consent_log, is_demo FROM users WHERE id = $1', [userId]),
    listDocuments(userId), listApplications(userId),
    many('SELECT scheme_id, saved, dismissed FROM user_schemes WHERE user_id = $1', [userId]), allSchemes(),
  ]);
  return { user, profile: user.profile || {}, docs, apps, schemes, marks: Object.fromEntries(marks.map(m => [m.scheme_id, m])), byId: Object.fromEntries(schemes.map(s => [s.id, s])) };
}
export const recommendations = c => recommend(c.schemes, c.profile, c.docs, c.marks);

const days = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5);
const today = indiaToday;

// ---------- Notifications: derived from facts, one row per fact ----------
export function buildNotifications(c, changedSources = [], now = today()) {
  const out = [];
  const add = (key, type, title, body, extra = {}) => out.push({ key, type, title, body, ...extra });
  for (const a of c.apps) {
    const name = a.scheme_name;
    const s = c.byId[a.scheme_id];
    if (s && PRE_SUBMIT_STATES.includes(a.state)) {
      const missing = readiness(s, c.docs).items.filter(i => !i.optional && ['missing', 'expired'].includes(i.status));
      if (missing.length) {
        const h = crypto.createHash('sha1').update(missing.map(m => m.type).sort().join()).digest('hex').slice(0, 10);
        add(`missing:${a.id}:${h}`, 'missing_document', { en: `${missing.length} document(s) needed for ${name.en}`, hi: `${name.hi} के लिए ${missing.length} दस्तावेज़ चाहिए` },
          { en: missing.map(m => m.label.en).join(', '), hi: missing.map(m => m.label.hi).join(', ') }, { scheme_id: a.scheme_id, application_id: a.id, action: { to: `/prepare/${a.id}`, label: { en: 'See checklist', hi: 'सूची देखें' } } });
      }
    }
    if (a.user_deadline && a.active) {
      const left = days(now, a.user_deadline);
      const bucket = left < 0 ? null : left <= 1 ? 1 : left <= 7 ? 7 : null;
      if (bucket) add(`userdl:${a.id}:${a.user_deadline}:${bucket}`, 'deadline', { en: `${left === 0 ? 'Today' : `${left} day(s) left`}: ${name.en}`, hi: `${left === 0 ? 'आज' : `${left} दिन बाक़ी`}: ${name.hi}` },
        { en: 'This is the date you entered. Confirm it on the official portal.', hi: 'यह तारीख़ आपने डाली है। आधिकारिक पोर्टल पर पुष्टि करें।' }, { scheme_id: a.scheme_id, application_id: a.id, deadline: a.user_deadline, action: { to: `/applications/${a.id}`, label: { en: 'Open application', hi: 'आवेदन खोलें' } } });
    }
    if (a.state === 'info_required') add(`info:${a.id}:${new Date(a.state_since).getTime()}`, 'info_required', { en: `More information asked: ${name.en}`, hi: `और जानकारी माँगी गई: ${name.hi}` },
      { en: 'You marked that the department asked for more information. Reply before their time limit.', hi: 'आपने बताया कि विभाग ने और जानकारी माँगी है। समय सीमा से पहले जवाब दें।' }, { scheme_id: a.scheme_id, application_id: a.id, action: { to: `/applications/${a.id}`, label: { en: 'Open application', hi: 'आवेदन खोलें' } } });
    else if (['submitted', 'acknowledged', 'under_review'].includes(a.state) && a.follow_up_at && new Date(a.follow_up_at) < new Date(`${now}T23:59:59Z`))
      add(`follow:${a.id}:${new Date(a.follow_up_at).toISOString().slice(0, 10)}`, 'follow_up', { en: `Time to check: ${name.en}`, hi: `स्थिति देखें: ${name.hi}` },
        { en: 'Check the status on the official portal and update it here.', hi: 'आधिकारिक पोर्टल पर स्थिति देखें और यहाँ अपडेट करें।' }, { scheme_id: a.scheme_id, application_id: a.id, source_url: a.apply_url, action: { to: `/applications/${a.id}`, label: { en: 'Update status', hi: 'स्थिति अपडेट करें' } } });
  }
  for (const d of c.docs) {
    const label = docLabel(d.doc_type);
    const st = documentState(d);
    const action = { to: `/documents/${d.id}`, label: { en: 'Check document', hi: 'दस्तावेज़ जाँचें' } };
    if (['needs_verification', 'low_confidence'].includes(st)) add(`verify:${d.id}`, 'verify_document', { en: `Check your ${label.en}`, hi: `${label.hi} जाँचें` }, { en: 'Confirm that the details we read are correct.', hi: 'जो जानकारी हमने पढ़ी, उसकी पुष्टि करें।' }, { action });
    if (d.expires_on && days(now, d.expires_on) <= 30) add(`expiry:${d.id}:${d.expires_on}:${d.expires_on < now ? 'past' : 'soon'}`, 'document_expiry', d.expires_on < now ? { en: `${label.en} has expired`, hi: `${label.hi} की वैधता ख़त्म` } : { en: `${label.en} expires soon`, hi: `${label.hi} की वैधता जल्द ख़त्म होगी` }, { en: `Valid until ${d.expires_on}.`, hi: `${d.expires_on} तक मान्य।` }, { deadline: d.expires_on, action });
  }
  const followed = new Set([...c.apps.filter(a => a.active).map(a => a.scheme_id), ...Object.values(c.marks).filter(m => m.saved).map(m => m.scheme_id)]);
  for (const id of followed) {
    const s = c.byId[id];
    if (s?.deadline?.verified && s.deadline.date >= now && days(now, s.deadline.date) <= 14) // official dates only when a human verified them
      add(`official:${id}:${s.deadline.date}`, 'deadline', { en: `Last date is near: ${s.name.en}`, hi: `अंतिम तिथि नज़दीक: ${s.name.hi}` }, { en: `Official last date: ${s.deadline.date}.`, hi: `आधिकारिक अंतिम तिथि: ${s.deadline.date}।` }, { scheme_id: id, deadline: s.deadline.date, source_url: s.deadline.source_url, action: { to: `/schemes/${id}`, label: { en: 'View scheme', hi: 'योजना देखें' } } });
  }
  for (const ch of changedSources) if (followed.has(ch.scheme_id)) {
    const n = c.byId[ch.scheme_id].name;
    add(`source:${ch.id}`, 'source_changed', { en: `Check details again: ${n.en}`, hi: `जानकारी फिर जाँचें: ${n.hi}` }, { en: 'The official page no longer shows some details we have on record. Please check it before applying.', hi: 'आधिकारिक पन्ने पर हमारी कुछ जानकारी अब नहीं दिखती। आवेदन से पहले पन्ना देखें।' }, { scheme_id: ch.scheme_id, source_url: ch.url, action: { to: `/schemes/${ch.scheme_id}`, label: { en: 'View scheme', hi: 'योजना देखें' } } });
  }
  return out;
}

export async function syncNotifications(c) {
  const changed = await many(`SELECT * FROM (SELECT DISTINCT ON (scheme_id, url) id, scheme_id, url, status FROM scheme_source_checks ORDER BY scheme_id, url, id DESC) t WHERE status = 'needs_review'`);
  const list = buildNotifications(c, changed);
  const uid = c.user.id;
  await query('DELETE FROM notifications WHERE user_id = $1 AND NOT (dedupe_key = ANY($2))', [uid, list.map(n => n.key)]); // resolved facts disappear
  for (const n of list)
    await query(`INSERT INTO notifications (user_id, dedupe_key, type, title, body, scheme_id, application_id, deadline, source_url, action)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (user_id, dedupe_key) DO UPDATE SET title = EXCLUDED.title, body = EXCLUDED.body`,
      [uid, n.key, n.type, n.title, n.body, n.scheme_id || null, n.application_id || null, n.deadline || null, n.source_url || null, n.action || null]);
  return many('SELECT id, type, title, body, scheme_id, application_id, deadline, source_url, action, read_at, created_at FROM notifications WHERE user_id = $1 AND dismissed_at IS NULL ORDER BY read_at IS NOT NULL, id DESC LIMIT 100', [uid]);
}

// ---------- Action plan ----------
export function buildPlan(c, recs, done = new Set(), now = today()) {
  const steps = [];
  const add = (priority, key, title, why, to, manual = false) => { if (!steps.some(s => s.key === key)) steps.push({ priority, key, title, why, to, manual, done: done.has(key) }); };
  const comp = completion(c.profile);
  if (comp.missing.length) add(10, `profile:${comp.missing.join('.')}`, { en: 'Complete your profile', hi: 'अपनी प्रोफ़ाइल पूरी करें' },
    { en: `Still needed: ${comp.missing.map(f => FIELD[f].label.en).join(', ')}. This makes matching more accurate.`, hi: `बाक़ी: ${comp.missing.map(f => FIELD[f].label.hi).join(', ')}। इससे सही योजनाएँ मिलेंगी।` }, '/profile');
  for (const a of c.apps.filter(x => x.active)) {
    const n = a.scheme_name;
    const s = c.byId[a.scheme_id];
    const urgent = a.user_deadline && days(now, a.user_deadline) >= 0 && days(now, a.user_deadline) <= 14 ? -15 : 0;
    if (a.state === 'info_required') add(5, `info:${a.id}`, { en: `Send the information asked for: ${n.en}`, hi: `माँगी गई जानकारी दें: ${n.hi}` }, { en: 'The department is waiting for your reply.', hi: 'विभाग आपके जवाब का इंतज़ार कर रहा है।' }, `/applications/${a.id}`);
    else if (s && PRE_SUBMIT_STATES.includes(a.state)) {
      const items = readiness(s, c.docs).items.filter(i => !i.optional && !['confirmed', 'declared'].includes(i.status));
      for (const i of items.slice(0, 4)) {
        const fix = i.status === 'missing' ? { en: `Add ${i.label.en}`, hi: `${i.label.hi} जोड़ें` } : i.status === 'expired' ? { en: `Renew ${i.label.en}`, hi: `${i.label.hi} नया बनवाएँ` } : { en: `Check ${i.label.en}`, hi: `${i.label.hi} जाँचें` };
        add(20 + urgent, `doc:${i.type}`, fix, { en: `Required for ${n.en}.`, hi: `${n.hi} के लिए ज़रूरी।` }, i.document_id ? `/documents/${i.document_id}` : '/documents');
      }
      add(30 + urgent, `prepare:${a.id}`, { en: `Prepare your application: ${n.en}`, hi: `आवेदन तैयार करें: ${n.hi}` }, { en: 'Review your details and download the checklist.', hi: 'अपनी जानकारी देखें और सूची डाउनलोड करें।' }, `/prepare/${a.id}`);
    } else if (['prepared', 'pdf_sent'].includes(a.state)) add(15 + urgent, `submit:${a.id}`, { en: `Submit on the official portal: ${n.en}`, hi: `आधिकारिक पोर्टल पर जमा करें: ${n.hi}` }, { en: 'Your preparation is done. Only you can submit it. Then update the status here.', hi: 'तैयारी पूरी है। जमा केवल आप कर सकते हैं। फिर यहाँ स्थिति बदलें।' }, `/applications/${a.id}`);
    else add(40, `track:${a.id}:${a.state}`, { en: `Check status: ${n.en}`, hi: `स्थिति देखें: ${n.hi}` }, { en: 'Look it up on the official portal with your application number.', hi: 'आवेदन संख्या से आधिकारिक पोर्टल पर देखें।' }, `/applications/${a.id}`, true);
  }
  for (const a of c.apps.filter(x => x.state === 'rejected')) add(12, `rejected:${a.id}`, { en: `Understand the rejection: ${a.scheme_name.en}`, hi: `अस्वीकृति का कारण समझें: ${a.scheme_name.hi}` }, { en: 'We can explain the reason and draft a reply.', hi: 'हम कारण समझाकर जवाब का मसौदा बना सकते हैं।' }, `/rejection?application=${a.id}`, true);
  for (const d of c.docs.filter(x => ['needs_verification', 'low_confidence'].includes(documentState(x)))) add(25, `doc:${d.doc_type}`, { en: `Check ${docLabel(d.doc_type).en}`, hi: `${docLabel(d.doc_type).hi} जाँचें` }, { en: 'Confirm that the details we read are correct.', hi: 'पढ़ी गई जानकारी की पुष्टि करें।' }, `/documents/${d.id}`);
  const started = new Set(c.apps.map(a => a.scheme_id));
  const open = recs.filter(r => !r.dismissed && !started.has(r.scheme.id));
  for (const r of [...open.filter(x => x.saved), ...open.filter(x => !x.saved && x.eligibility.status === 'potentially_eligible')].slice(0, 3))
    add(r.saved ? 35 : 45, `start:${r.scheme.id}`, { en: `Look at ${r.scheme.name.en}`, hi: `${r.scheme.name.hi} देखें` }, r.saved ? { en: 'You saved this scheme.', hi: 'आपने यह योजना सहेजी है।' } : { en: 'Your answers match the conditions we can check.', hi: 'आपके जवाब हमारी जाँची शर्तों से मेल खाते हैं।' }, `/schemes/${r.scheme.id}`, true);
  return steps.sort((a, b) => a.done - b.done || a.priority - b.priority).slice(0, 12);
}
export const doneActions = async userId => new Set((await many('SELECT key FROM action_completions WHERE user_id = $1', [userId])).map(r => r.key));
