import { one, many, tx } from '../db.js';
import { STATES_APP, DONE_STATES } from '../catalog.js';
import { ApiError, notFound, badRequest, isoDate, str, indiaToday } from '../http.js';
import { getScheme, explain } from './schemes.js';
import { readiness } from './readiness.js';
import { normalizeProfile, isMissing } from '../engine/eligibility.js';
import { FIELD } from '../catalog.js';

const COLS = `a.id, a.scheme_id, a.state, a.state_since, a.deadline_at, a.app_number, a.applied_on, a.user_deadline, a.notes, a.meta, a.created_at, a.updated_at, s.config->'name' AS scheme_name, s.config->>'apply_url' AS apply_url`;
const FROM = 'FROM applications a JOIN schemes s ON s.id = a.scheme_id';

export const view = a => {
  const st = STATES_APP[a.state] || { step: 1, label: { en: a.state, hi: a.state }, next: [] };
  return {
    id: a.id, scheme_id: a.scheme_id, scheme_name: a.scheme_name, apply_url: a.apply_url, state: a.state, state_label: st.label, step: st.step, active: !DONE_STATES.includes(a.state),
    next_states: st.next.map(k => ({ state: k, label: STATES_APP[k].label })), state_since: a.state_since, follow_up_at: a.deadline_at, app_number: a.app_number,
    applied_on: a.applied_on, user_deadline: a.user_deadline, notes: a.notes, prepared_at: a.meta?.prepared_at || null, created_at: a.created_at, updated_at: a.updated_at,
  };
};
export const listApplications = async userId => (await many(`SELECT ${COLS} ${FROM} WHERE a.user_id = $1 ORDER BY a.updated_at DESC, a.id DESC`, [userId])).map(view);
export async function getApplication(userId, id) {
  const row = await one(`SELECT ${COLS} ${FROM} WHERE a.id = $1 AND a.user_id = $2`, [id, userId]);
  if (!row) throw notFound();
  return view(row);
}
export const timeline = (userId, id) =>
  many(`SELECT e.id, e.kind, e.created_at, e.payload FROM events e JOIN applications a ON a.id = e.application_id WHERE e.application_id = $1 AND a.user_id = $2 ORDER BY e.id`, [id, userId])
    .then(rows => rows.map(e => ({
      id: e.id, at: e.created_at, kind: e.kind, note: e.payload?.note || null, reported_by: e.payload?.reported_by || null,
      label: e.kind === 'transition' ? STATES_APP[e.payload?.to]?.label || { en: e.payload?.to, hi: e.payload?.to } : { created: { en: 'Added to your applications', hi: 'आपके आवेदनों में जोड़ा गया' }, consent: { en: 'You agreed to prepare this application', hi: 'आपने आवेदन तैयार करने की सहमति दी' } }[e.kind] || { en: e.kind, hi: e.kind },
    })));

export async function createApplication(userId, schemeId) {
  await getScheme(schemeId);
  const id = await tx(async c => {
    await c.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]); // serialises double taps
    const dup = (await c.query('SELECT id FROM applications WHERE user_id = $1 AND scheme_id = $2 AND NOT (state = ANY($3))', [userId, schemeId, DONE_STATES])).rows[0];
    if (dup) return dup.id;
    const row = (await c.query("INSERT INTO applications (user_id, scheme_id, state) VALUES ($1,$2,'discovered') RETURNING id", [userId, schemeId])).rows[0];
    await c.query("INSERT INTO events (application_id, user_id, kind, payload) VALUES ($1,$2,'created','{\"via\":\"web\"}')", [row.id, userId]);
    return row.id;
  });
  return getApplication(userId, id);
}

const FOLLOW_UP_DAYS = { submitted: 15, under_review: 15, info_required: 3, approved: 15 }; // our suggestion, not an official time limit
export async function changeState(userId, id, to, { confirmed, note, app_number, applied_on, docs, internal = false } = {}) {
  if (!Object.hasOwn(STATES_APP, String(to))) throw badRequest('Unknown status.', 'अज्ञात स्थिति।');
  const text = str(note, 500, { en: 'Note', hi: 'टिप्पणी' });
  const number = str(app_number, 60, { en: 'Application number', hi: 'आवेदन संख्या' });
  const date = isoDate(applied_on);
  if (date && date > indiaToday()) throw badRequest('The application date cannot be in the future.', 'आवेदन की तारीख़ आगे की नहीं हो सकती।');
  await tx(async c => {
    const app = (await c.query('SELECT id, state, scheme_id FROM applications WHERE id = $1 AND user_id = $2 FOR UPDATE', [id, userId])).rows[0];
    if (!app) throw notFound();
    if (!internal && !(STATES_APP[app.state]?.next || []).includes(to))
      throw new ApiError(409, 'invalid_transition', `This application cannot move from "${STATES_APP[app.state]?.label.en}" to "${STATES_APP[to].label.en}".`, `यह आवेदन "${STATES_APP[app.state]?.label.hi}" से "${STATES_APP[to].label.hi}" नहीं हो सकता।`);
    if (to === 'ready' && !readiness(await getScheme(app.scheme_id), docs || []).complete)
      throw new ApiError(409, 'documents_incomplete', 'Some required documents are still missing or not checked.', 'कुछ ज़रूरी दस्तावेज़ अभी बाक़ी हैं या जाँचे नहीं गए।');
    if (to === 'submitted' && confirmed !== true)
      throw new ApiError(409, 'confirmation_required', 'Please confirm that you submitted this yourself on the official portal or at the office.', 'कृपया पुष्टि करें कि आपने आधिकारिक पोर्टल या कार्यालय में ख़ुद जमा किया है।');
    const days = FOLLOW_UP_DAYS[to];
    await c.query('SELECT transition($1,$2,$3,$4)', [id, to, days ? new Date(Date.now() + days * 864e5) : null, { via: 'web', reported_by: 'citizen', ...(text ? { note: text } : {}) }]);
    if (to === 'submitted') await c.query('UPDATE applications SET applied_on = $2, app_number = coalesce($3, app_number) WHERE id = $1', [id, date || indiaToday(), number]);
  });
  return getApplication(userId, id);
}

// Everything a citizen must have in place before filling the official form.
export function preparation(scheme, profile, docs) {
  const p = normalizeProfile(profile);
  const eligibility = explain(scheme, profile);
  const ready = readiness(scheme, docs);
  const ruleFields = new Set();
  (function walk(r) { if (r.all || r.any) (r.all || r.any).forEach(walk); else ruleFields.add(r.field); })(scheme.eligibility || { all: [] });
  const wanted = [...new Set(['name', 'age', 'state', 'district', ...ruleFields])];
  const label = (f, v) => FIELD[f]?.options?.find(o => o.value === v)?.label || { en: String(v), hi: String(v) };
  const info = wanted.map(f => ({ field: FIELD[f]?.ask || f, label: FIELD[f]?.label || { en: f, hi: f }, value: isMissing(p[f]) ? null : f === 'annual_income' ? { en: `₹${Number(p[f]).toLocaleString('en-IN')}`, hi: `₹${Number(p[f]).toLocaleString('en-IN')}` } : label(f, p[f]) }));
  const missingInfo = info.filter(i => !i.value);
  const blockers = [];
  if (missingInfo.length) blockers.push({ code: 'missing_info', en: `Add to your profile: ${missingInfo.map(i => i.label.en).join(', ')}.`, hi: `प्रोफ़ाइल में जोड़ें: ${missingInfo.map(i => i.label.hi).join(', ')}।` });
  if (!ready.complete) blockers.push({ code: 'documents', en: `${ready.required - ready.ready} required document(s) still need your attention.`, hi: `${ready.required - ready.ready} ज़रूरी दस्तावेज़ बाक़ी हैं।` });
  const warnings = [];
  if (eligibility.status === 'not_eligible') warnings.push({ code: 'not_eligible', ...eligibility.summary });
  if (eligibility.status === 'cannot_verify') warnings.push({ code: 'cannot_verify', ...eligibility.summary });
  const income = docs.find(d => d.doc_type === 'income_certificate' && d.status === 'confirmed' && d.fields?.annual_income);
  if (income && !isMissing(p.annual_income) && Number(income.fields.annual_income) !== Number(p.annual_income))
    warnings.push({ code: 'income_mismatch', en: 'The income in your profile is different from your income certificate. Correct whichever is wrong.', hi: 'प्रोफ़ाइल की आय और आय प्रमाण पत्र की आय अलग है। जो ग़लत हो उसे ठीक करें।' });
  return { info, readiness: ready, eligibility, blockers, warnings, can_prepare: blockers.length === 0, how_to_apply: scheme.how_to_apply || [], apply_url: scheme.apply_url || null };
}
