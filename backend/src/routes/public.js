import { Router } from 'express';
import { PROFILE_FIELDS, DOC_TYPES, SCHEME_CATEGORIES, BENEFICIARIES, STATES, STATES_APP, GRIEVANCE_CHANNELS } from '../catalog.js';
import { allSchemes, getScheme, filterSchemes, card, detail, explain, recommend } from '../services/schemes.js';
import { readiness } from '../services/readiness.js';
import { validateProfile } from '../services/profile.js';
import { listDocuments } from '../services/citizen.js';
import { llmAvailable } from '../services/llm.js';
import { checkScheme } from '../agents/research.js';
import { newRun, runAgent } from '../agents/runtime.js';
import { requireUser } from '../services/auth.js';
import { rateLimit, badRequest } from '../http.js';
import { one, many } from '../db.js';
import { config } from '../config.js';

export const router = Router();
router.get('/health', async (_req, res) => {
  try { await one('SELECT 1'); res.json({ ok: true }); } catch { res.status(503).json({ ok: false }); }
});
router.get('/meta', async (_req, res) => {
  const schemes = await allSchemes();
  const departments = [...new Map(schemes.filter(s => s.department).map(s => [s.department.en, s.department])).values()];
  res.json({
    profile_fields: PROFILE_FIELDS, categories: SCHEME_CATEGORIES, beneficiaries: BENEFICIARIES, states: STATES, departments, channels: GRIEVANCE_CHANNELS,
    doc_types: Object.fromEntries(Object.entries(DOC_TYPES).map(([k, d]) => [k, { label: d.label, sensitive: !!d.sensitive }])),
    app_states: Object.fromEntries(Object.entries(STATES_APP).map(([k, s]) => [k, { label: s.label, step: s.step }])),
    demo_enabled: config.demoEnabled, external_ai: llmAvailable(),
  });
});

const loadMarks = async user => user ? Object.fromEntries((await many('SELECT scheme_id, saved, dismissed FROM user_schemes WHERE user_id = $1', [user.id])).map(m => [m.scheme_id, m])) : {};
router.get('/schemes', async (req, res) => {
  const q = Object.fromEntries(Object.entries(req.query).filter(([, v]) => typeof v === 'string' && v.length <= 120));
  const size = Math.min(50, Math.max(1, Number(q.page_size) || 12));
  const page = Math.max(1, Math.floor(Number(q.page)) || 1);
  const [found, marks] = [filterSchemes(await allSchemes(), q), await loadMarks(req.user)];
  const list = found.sort((a, b) => (a.verification?.status === 'unverified') - (b.verification?.status === 'unverified') || (a.state === 'IN') - (b.state === 'IN') || a.name.en.localeCompare(b.name.en));
  res.json({ total: list.length, page, page_size: size, items: list.slice((page - 1) * size, page * size).map(s => ({ ...card(s), saved: !!marks[s.id]?.saved, status: req.user && Object.keys(req.user.profile || {}).length ? { key: explain(s, req.user.profile).status, label: explain(s, req.user.profile).status_label } : null })) });
});
router.get('/schemes/compare', async (req, res) => {
  const ids = [...new Set(String(req.query.ids || '').split(',').filter(Boolean))];
  if (ids.length < 2 || ids.length > 4) throw badRequest('Choose 2 to 4 schemes to compare.', 'तुलना के लिए 2 से 4 योजनाएँ चुनें।');
  const schemes = await Promise.all(ids.map(getScheme));
  const docs = req.user ? await listDocuments(req.user.id) : [];
  const cash = s => s.benefit?.amount_inr && ['monthly_cash', 'yearly_cash', 'one_time'].includes(s.benefit.type) && s.verification?.status !== 'unverified';
  const comparable = schemes.every(cash) && new Set(schemes.map(s => s.benefit.type)).size === 1;
  res.json({
    comparable_amounts: comparable,
    items: schemes.map(s => ({ ...detail(s), eligibility_result: req.user ? explain(s, req.user.profile) : null, readiness: req.user ? readiness(s, docs) : null })),
  });
});
router.get('/schemes/:id', async (req, res) => {
  const s = await getScheme(req.params.id);
  const marks = await loadMarks(req.user);
  const checks = await many('SELECT DISTINCT ON (url) url, status, retrieved_at FROM scheme_source_checks WHERE scheme_id = $1 ORDER BY url, id DESC', [s.id]);
  const docs = req.user ? await listDocuments(req.user.id) : [];
  const app = req.user ? await one("SELECT id FROM applications WHERE user_id = $1 AND scheme_id = $2 AND state NOT IN ('approved','disbursed','rejected','closed') LIMIT 1", [req.user.id, s.id]) : null;
  res.json({ ...detail(s), source_checks: checks, saved: !!marks[s.id]?.saved, dismissed: !!marks[s.id]?.dismissed, application_id: app?.id || null, eligibility_result: req.user ? explain(s, req.user.profile) : null, readiness: req.user ? readiness(s, docs) : null });
});
// Checks answers without an account. Nothing is stored.
router.post('/eligibility/check', rateLimit({ name: 'elig', max: 60, windowMs: 60000 }), async (req, res) => {
  const profile = validateProfile(req.body?.profile, { allowAge: true });
  const schemes = req.body?.scheme_id ? [await getScheme(req.body.scheme_id)] : await allSchemes();
  res.json({ items: recommend(schemes, profile, []).map(({ readiness: _r, match: _m, saved: _s, dismissed: _d, ...r }) => r) });
});
router.post('/schemes/:id/check-sources', requireUser, rateLimit({ name: 'src', max: 5, windowMs: 3600000 }), async (req, res) => {
  const s = await getScheme(req.params.id);
  const run = newRun({ userId: req.user.id });
  res.json({ items: await runAgent(run, 'scheme_research', () => checkScheme(s), { timeoutMs: 45000, detail: { scheme: s.id } }) });
});
