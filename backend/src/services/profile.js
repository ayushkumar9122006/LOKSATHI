import { PROFILE_FIELDS, FIELD } from '../catalog.js';
import { badRequest, isoDate, indiaToday } from '../http.js';
import { normalizeProfile, isMissing } from '../engine/eligibility.js';

export function validateProfile(input, { allowAge = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw badRequest('Profile is not valid.', 'प्रोफ़ाइल सही नहीं है।');
  const out = {};
  const errors = {};
  for (const [key, raw] of Object.entries(input)) {
    const f = key === 'age' && !allowAge ? null : FIELD[key];
    if (!f) continue; // ignore anything we do not ask for
    if (isMissing(raw)) { out[key] = null; continue; } // null clears the answer
    const fail = (en, hi) => { errors[key] = { en, hi }; };
    if (f.type === 'number') {
      const n = Number(String(raw).replace(/[,₹\s]/g, ''));
      if (!Number.isFinite(n) || n < f.min || n > f.max) fail(`Enter a number between ${f.min} and ${f.max}.`, `${f.min} से ${f.max} के बीच संख्या लिखें।`);
      else out[key] = Math.round(n);
    } else if (f.type === 'date') {
      try {
        const d = isoDate(raw);
        if (d > indiaToday() || d < '1900-01-01') throw new Error();
        out[key] = d;
      } catch { fail('Enter a valid date of birth.', 'सही जन्म तिथि लिखें।'); }
    } else if (f.type === 'select') {
      if (f.options.some(o => o.value === raw)) out[key] = raw;
      else fail('Choose one of the options.', 'दिए गए विकल्पों में से चुनें।');
    } else {
      const s = String(raw).replace(/\s+/g, ' ').trim();
      if (s.length > f.max) fail('This is too long.', 'यह बहुत लंबा है।');
      else out[key] = s;
    }
  }
  if (Object.keys(errors).length) throw badRequest('Please correct the marked answers.', 'कृपया चिह्नित जवाब ठीक करें।', { fields: errors });
  return out;
}

export function completion(profile) {
  const p = normalizeProfile(profile);
  const basic = PROFILE_FIELDS.filter(f => f.group === 'basic');
  const answered = f => !isMissing(p[f.key]) || (f.key === 'dob' && !isMissing(p.age));
  const missing = basic.filter(f => !answered(f)).map(f => f.key);
  return { done: basic.length - missing.length, total: basic.length, percent: Math.round(((basic.length - missing.length) / basic.length) * 100), missing };
}
