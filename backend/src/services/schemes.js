import { many, one } from '../db.js';
import { evaluateScheme, benefitScore, normalizeProfile } from '../engine/eligibility.js';
import { FIELD, STATES, docLabel, SCHEME_CATEGORIES, BENEFICIARIES } from '../catalog.js';
import { notFound } from '../http.js';
import { readiness } from './readiness.js';

const SELECT = 'SELECT id, version, config FROM schemes WHERE active';
const shape = r => ({ ...r.config, id: r.id, version: r.version });
export const allSchemes = async () => (await many(`${SELECT} ORDER BY id`)).map(shape);
export async function getScheme(id) {
  const row = await one(`${SELECT} AND id = $1`, [String(id)]);
  if (!row) throw notFound();
  return shape(row);
}

const OP_TEXT = {
  gte: v => ({ en: `${v} or more`, hi: `${v} या अधिक` }), lte: v => ({ en: `up to ${v}`, hi: `${v} तक` }),
  gt: v => ({ en: `more than ${v}`, hi: `${v} से अधिक` }), lt: v => ({ en: `less than ${v}`, hi: `${v} से कम` }),
};
const optionLabel = (field, v) => {
  const o = (FIELD[field]?.options || []).find(x => String(x.value).toLowerCase() === String(v).toLowerCase());
  return o ? o.label : { en: String(v), hi: String(v) };
};
export function describeRule(r) {
  if (r.label) return r.label;
  if (r.type === 'any' || r.any) { const c = (r.children || r.any).map(describeRule); return { en: c.map(x => x.en).join(' or '), hi: c.map(x => x.hi).join(' या ') }; }
  if (r.type === 'all' || r.all) { const c = (r.children || r.all).map(describeRule); return { en: c.map(x => x.en).join(' and '), hi: c.map(x => x.hi).join(' और ') }; }
  const f = FIELD[r.field]?.label || { en: r.field, hi: r.field };
  if (OP_TEXT[r.op]) {
    const t = OP_TEXT[r.op](r.field === 'annual_income' ? `₹${Number(r.value).toLocaleString('en-IN')}` : r.value);
    return { en: `${f.en}: ${t.en}`, hi: `${f.hi}: ${t.hi}` };
  }
  const vals = [].concat(r.value).map(v => optionLabel(r.field, v));
  const not = r.op === 'neq' ? { en: 'not ', hi: ' नहीं' } : { en: '', hi: '' };
  return { en: `${f.en}: ${not.en}${vals.map(v => v.en).join(' / ')}`, hi: `${f.hi}: ${vals.map(v => v.hi).join(' / ')}${not.hi}` };
}

const REASONS = {
  missing_info: { en: 'You have not told us this yet.', hi: 'आपने यह अभी नहीं बताया है।' },
  rule_unconfirmed: { en: 'We could not confirm this rule on an official page. Check it on the portal.', hi: 'इस नियम की आधिकारिक पन्ने पर पुष्टि नहीं हुई। पोर्टल पर जाँचें।' },
  invalid_value: { en: 'Your answer could not be read. Please correct it.', hi: 'आपका जवाब समझ नहीं आया। कृपया ठीक करें।' },
  unsupported_rule: { en: 'This rule needs a manual check.', hi: 'यह नियम ख़ुद जाँचना होगा।' },
};
const firstReason = n => n.reason || n.children?.map(firstReason).find(Boolean) || null;

export const STATUS_TEXT = {
  potentially_eligible: { en: 'You may be eligible', hi: 'आप पात्र हो सकते हैं' },
  more_info: { en: 'More information needed', hi: 'और जानकारी चाहिए' },
  not_eligible: { en: 'Does not match known conditions', hi: 'ज्ञात शर्तों से मेल नहीं' },
  cannot_verify: { en: 'Eligibility cannot be confirmed', hi: 'पात्रता की पुष्टि नहीं हो सकती' },
};

export function explain(scheme, profile) {
  const ev = evaluateScheme(scheme, profile);
  const checks = ev.checks.map(c => ({ outcome: c.outcome, field: c.field || null, label: describeRule(c), reason: c.outcome === 'unknown' ? REASONS[firstReason(c)] || null : null }));
  const failed = checks.filter(c => c.outcome === 'failed').map(c => c.label);
  const ask = [...new Set(ev.unknown_fields.map(f => FIELD[f]?.ask || f))];
  const join = (l, k, sep) => l.map(x => x[k]).join(sep);
  const summary = {
    potentially_eligible: { en: 'Your answers match every condition we can check. The department makes the final decision.', hi: 'आपके जवाब उन सभी शर्तों से मेल खाते हैं जिन्हें हम जाँच सकते हैं। अंतिम फ़ैसला विभाग का है।' },
    more_info: { en: `Nothing rules you out so far. Tell us: ${ask.map(f => FIELD[f]?.label.en || f).join(', ')}.`, hi: `अभी तक कोई शर्त आपको बाहर नहीं करती। हमें बताएँ: ${ask.map(f => FIELD[f]?.label.hi || f).join(', ')}।` },
    not_eligible: { en: `This condition does not match: ${join(failed, 'en', '; ')}.`, hi: `यह शर्त मेल नहीं खाती: ${join(failed, 'hi', '; ')}।` },
    cannot_verify: { en: 'Some rules of this scheme are not confirmed from an official source, so we cannot judge. Check the official portal.', hi: 'इस योजना के कुछ नियमों की आधिकारिक पुष्टि नहीं है, इसलिए हम फ़ैसला नहीं दे सकते। आधिकारिक पोर्टल देखें।' },
  }[ev.status];
  return {
    status: ev.status, status_label: STATUS_TEXT[ev.status], summary, checks, ask_fields: ask,
    counts: { passed: ev.passed, failed: ev.failed, unknown: ev.unknown, total: ev.total },
    manual_conditions: scheme.manual_conditions || [], sources: scheme.sources || [],
  };
}

export const card = s => ({
  id: s.id, name: s.name, description: s.description || null, state: s.state, category: s.category || null, department: s.department || null,
  beneficiaries: s.beneficiaries || [], benefit: s.benefit, apply_url: s.apply_url || null, application_window: s.application_window || null,
  verification: s.verification || { status: 'unverified' }, required_docs_count: (s.required_docs || []).filter(d => !d.optional).length,
});
export const detail = s => ({
  ...card(s), eligibility: (s.eligibility?.all || []).map(r => ({ label: describeRule(r), confirmed: r.confirmed !== false })),
  manual_conditions: s.manual_conditions || [], how_to_apply: s.how_to_apply || [], sources: s.sources || [], deadline: s.deadline?.verified ? s.deadline : null,
  required_docs: (s.required_docs || []).map(d => ({ type: d.type, optional: !!d.optional, note: d.note || null, label: docLabel(d.type) })),
});

const text = v => (v ? `${v.en} ${v.hi}` : '');
const mentions = (rule, field, value) => (rule.all || rule.any) ? (rule.all || rule.any).some(r => mentions(r, field, value)) : rule.field === field && [].concat(rule.value).some(v => String(v).toLowerCase() === value);
export function filterSchemes(schemes, f = {}) {
  const words = String(f.q || '').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  return schemes.filter(s => {
    if (f.state && s.state !== 'IN' && s.state !== f.state) return false;
    if (f.level === 'state' && s.state === 'IN') return false;
    if (f.level === 'central' && s.state !== 'IN') return false;
    if (f.category && s.category !== f.category) return false;
    if (f.beneficiary && !(s.beneficiaries || []).includes(f.beneficiary)) return false;
    if (f.department && s.department?.en !== f.department) return false;
    if (f.availability && (s.application_window?.status || 'check_portal') !== f.availability) return false;
    // Structured filters hide only schemes whose own rule excludes the value.
    const probe = {};
    for (const k of ['education_level', 'occupation', 'annual_income']) if (f[k]) probe[k] = f[k];
    if (Object.keys(probe).length && evaluateScheme(s, probe).checks.some(c => c.outcome === 'failed' && (c.field in probe))) return false;
    if (words.length) {
      const hay = [text(s.name), text(s.description), text(s.department), text(SCHEME_CATEGORIES[s.category]), (s.beneficiaries || []).map(b => text(BENEFICIARIES[b])).join(' '), text(s.benefit?.text), s.id.replace(/_/g, ' ')].join(' ').toLowerCase();
      if (!words.every(w => hay.includes(w))) return false;
    }
    return true;
  });
}

const RANK = { potentially_eligible: 0, more_info: 1, cannot_verify: 2, not_eligible: 3 };
// Transparent score: share of checkable conditions already satisfied (80) + share of documents in hand (20).
export function recommend(schemes, profile, docs, marks = {}) {
  const p = normalizeProfile(profile);
  const local = p.state === 'BR' || p.state === 'RJ' ? p.state : null;
  return schemes
    .filter(s => s.state === 'IN' || !local || s.state === local)
    .map(s => {
      const eligibility = explain(s, profile);
      const ready = readiness(s, docs);
      const { passed, total } = eligibility.counts;
      const parts = { conditions: total ? Math.round((passed / total) * 80) : 0, documents: Math.round((ready.percent / 100) * 20) };
      return { scheme: card(s), eligibility, readiness: ready, match: { score: parts.conditions + parts.documents, parts }, saved: !!marks[s.id]?.saved, dismissed: !!marks[s.id]?.dismissed, _b: benefitScore(s) };
    })
    .sort((a, b) => RANK[a.eligibility.status] - RANK[b.eligibility.status] || b.match.score - a.match.score || b._b - a._b)
    .map(({ _b, ...r }) => r);
}
export { STATES };
