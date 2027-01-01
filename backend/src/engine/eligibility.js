// ===== LOKSATHI deterministic eligibility engine — zero LLM tokens =====
// Evolved from the original engine inside the n8n "3 - Matcher" workflow.
// This file is the ONLY copy to edit. `npm run sync-engine` embeds it into the
// n8n Matcher code node so Telegram and web always share identical rules.
// Keep it dependency-free and side-effect-free.

const STATE_ALIASES = { bihar: 'BR', 'बिहार': 'BR', rajasthan: 'RJ', 'राजस्थान': 'RJ' };
const VALUE_ALIASES = {
  gender: { f: 'female', woman: 'female', mahila: 'female', m: 'male', man: 'male', purush: 'male' },
  marital_status: { widow: 'widowed', vidhva: 'widowed', unmarried: 'single', 'never married': 'single' },
  occupation: { kisan: 'farmer', agriculture: 'farmer', khetihar: 'farmer', farming: 'farmer' },
};

const isMissing = v => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

function ageFromDob(dob, today) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dob));
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < mo || (today.getMonth() + 1 === mo && today.getDate() < d)) age -= 1;
  return age >= 0 && age < 130 ? age : null;
}

function normalizeProfile(raw, today = new Date()) {
  const p = {};
  for (const [k, v] of Object.entries(raw || {})) {
    if (isMissing(v)) continue;
    let val = v === true ? 'yes' : v === false ? 'no' : v;
    if (typeof val === 'string') {
      val = val.trim();
      const low = val.toLowerCase();
      if (k === 'state') val = STATE_ALIASES[low] || (val.length === 2 ? val.toUpperCase() : val);
      else if (VALUE_ALIASES[k] && VALUE_ALIASES[k][low]) val = VALUE_ALIASES[k][low];
    }
    p[k] = val;
  }
  if (!isMissing(p.dob)) {
    const age = ageFromDob(p.dob, today);
    if (age !== null) p.age = age;
  }
  return p;
}

const low = x => String(x).trim().toLowerCase();
// Number('') is 0, which used to make a blank income pass every income limit.
const num = x => {
  if (isMissing(x)) return NaN;
  return Number(typeof x === 'string' ? x.replace(/[,₹\s]/g, '') : x);
};
const OPS = {
  eq: (a, b) => low(a) === low(b),
  neq: (a, b) => low(a) !== low(b),
  in: (a, b) => Array.isArray(b) && b.map(low).includes(low(a)),
  gte: (a, b) => num(a) >= num(b),
  lte: (a, b) => num(a) <= num(b),
  gt: (a, b) => num(a) > num(b),
  lt: (a, b) => num(a) < num(b),
};
const NUMERIC = ['gte', 'lte', 'gt', 'lt'];

// Every node resolves to passed | failed | unknown. Unknown is never "passed".
function evalNode(rule, prof) {
  if (rule.all || rule.any) {
    const isAny = !rule.all;
    const children = (rule.all || rule.any).map(r => evalNode(r, prof));
    const has = o => children.some(c => c.outcome === o);
    const outcome = isAny
      ? (has('passed') ? 'passed' : has('unknown') ? 'unknown' : 'failed')
      : (has('failed') ? 'failed' : has('unknown') ? 'unknown' : 'passed');
    return { type: isAny ? 'any' : 'all', outcome, label: rule.label || null, children };
  }
  const actual = isMissing(prof[rule.field]) ? null : prof[rule.field];
  const check = {
    type: 'rule', field: rule.field, op: rule.op, value: rule.value,
    actual, label: rule.label || null, outcome: 'unknown', reason: null,
  };
  if (rule.confirmed === false) return { ...check, reason: 'rule_unconfirmed' };
  if (actual === null) return { ...check, reason: 'missing_info' };
  if (!OPS[rule.op]) return { ...check, reason: 'unsupported_rule' };
  if (NUMERIC.includes(rule.op) && !Number.isFinite(num(actual))) return { ...check, reason: 'invalid_value' };
  return { ...check, outcome: OPS[rule.op](actual, rule.value) ? 'passed' : 'failed' };
}

// Leaves that still matter: inside a satisfied "any", the other branches do not.
function openLeaves(node) {
  if (node.outcome !== 'unknown') return [];
  if (node.type === 'rule') return [node];
  return node.children.flatMap(openLeaves);
}

const TRUSTED = ['verified', 'official_extract'];

function evaluateScheme(config, rawProfile, today = new Date()) {
  const profile = normalizeProfile(rawProfile, today);
  const root = evalNode({ all: (config.eligibility && (config.eligibility.all || [config.eligibility])) || [] }, profile);
  const checks = root.children;
  const open = checks.flatMap(openLeaves);
  const count = o => checks.filter(c => c.outcome === o).length;
  const missing = [...new Set(open.filter(l => l.reason === 'missing_info' || l.reason === 'invalid_value').map(l => l.field))];
  const trusted = TRUSTED.includes(config.verification && config.verification.status);
  const stateFailed = checks.some(c => c.outcome === 'failed' && c.field === 'state');

  let status;
  if (!checks.length) status = 'cannot_verify';
  else if (root.outcome === 'failed') status = trusted || stateFailed ? 'not_eligible' : 'cannot_verify';
  else if (!trusted) status = 'cannot_verify';
  else if (missing.length) status = 'more_info';
  else if (root.outcome === 'unknown') status = 'cannot_verify';
  else status = 'potentially_eligible';

  return {
    status,
    eligible: root.outcome !== 'failed', // legacy flag: nothing known rules the citizen out
    unknown_fields: missing,
    unconfirmed_rules: open.filter(l => l.reason === 'rule_unconfirmed' || l.reason === 'unsupported_rule').length,
    checks,
    passed: count('passed'), failed: count('failed'), unknown: count('unknown'), total: checks.length,
  };
}

// Original ranking: annualised benefit divided by effort.
function benefitScore(config) {
  const b = config.benefit || {};
  const amt = b.amount_inr || 0;
  const annual = b.type === 'monthly_cash' ? amt * 12 : b.type === 'insurance_cover' ? amt * 0.01 : amt;
  return annual / (config.effort_score || 3);
}

export { evaluateScheme, normalizeProfile, benefitScore, isMissing };
