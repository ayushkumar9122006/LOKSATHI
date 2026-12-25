import { DOC_TYPES } from '../catalog.js';

// Pure text → fields. Document text is untrusted data: it can only ever fill these
// whitelisted slots, never trigger an action.
const toLatinDigits = s => s.replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)));
const NAME_CHARS = "[A-Za-z\\u0900-\\u097F][A-Za-z\\u0900-\\u097F .']{2,58}";

export function parseDate(s) {
  const m = /(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/.exec(s) || null;
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(s);
  const [y, mo, d] = iso ? [iso[1], iso[2], iso[3]] : m ? [m[3], m[2], m[1]] : [];
  if (!y) return null;
  const out = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const dt = new Date(`${out}T00:00:00Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === out && Number(y) > 1900 && Number(y) < 2100 ? out : null;
}
export const maskIds = s => s.replace(/(?<!\d)\d{4}[ -]?\d{4}[ -]?(\d{4})(?!\d)/g, 'XXXX-XXXX-$1');

export function classify(raw) {
  const text = ` ${raw.toLowerCase().replace(/\s+/g, ' ')} `;
  const head = text.slice(0, 260);
  let best = { type: 'other', score: 0 };
  for (const [type, d] of Object.entries(DOC_TYPES)) {
    const score = d.keywords.reduce((n, k) => n + (head.includes(k) ? 3 : text.includes(k) ? 1 : 0), 0);
    if (score > best.score) best = { type, score };
  }
  return { type: best.type, confidence: best.score >= 3 ? 0.9 : best.score ? 0.5 : 0 };
}

const DATE = '(\\d{1,2}[\\/.\\-]\\d{1,2}[\\/.\\-]\\d{4}|\\d{4}-\\d{2}-\\d{2})';
const cleanName = s => s.replace(/\s+/g, ' ').replace(/\s*(?:s\/o|d\/o|w\/o|son of|daughter of|wife of|father|पिता|पुत्र|पुत्री|पति).*$/i, '').trim();

export function extractFields(raw, ocrConfidence = 0.95) {
  const text = toLatinDigits(raw).replace(/[ \t]+/g, ' ');
  const fields = {};
  const meta = {};
  const put = (key, value, weight = 1) => {
    if (value === null || value === undefined || value === '' || key in fields) return;
    fields[key] = value;
    meta[key] = { confidence: Math.round(Math.min(0.99, ocrConfidence * weight) * 100) / 100, source: 'extracted' };
  };
  const find = re => re.exec(text)?.[1]?.trim() || null;

  const name = find(new RegExp(`(?<!father'?s? |mother'?s? |husband'?s? |पिता का |माता का |पति का )(?:name(?: of (?:the )?(?:applicant|candidate|student|holder))?|नाम)\\s*[:\\-–]\\s*(${NAME_CHARS})`, 'i'));
  const certified = find(new RegExp(`certif(?:y|ied) that (?:shri|smt\\.?|sri|kumari|km\\.?|mr\\.?|ms\\.?)?\\s*(${NAME_CHARS})`, 'i'));
  put('name', name ? cleanName(name.split('\n')[0]) : certified ? cleanName(certified.split('\n')[0]) : null, name ? 1 : 0.8);
  put('father_name', find(new RegExp(`(?:father'?s? name|पिता का नाम)\\s*[:\\-–]\\s*(${NAME_CHARS})`, 'i')));

  const income = find(/(?:annual (?:family )?income|total income|वार्षिक आय|सालाना आय|कुल आय)[^\d\n]{0,40}([\d,]{4,12})/i);
  if (income) { const n = Number(income.replace(/,/g, '')); if (n > 0 && n < 1e8) put('annual_income', n); }
  put('certificate_number', find(/(?:certificate (?:no|number)|प्रमाण पत्र (?:संख्या|सं\.?))\s*\.?\s*[:\-–]?\s*([A-Z0-9][A-Z0-9\/\-]{4,30})/i));
  put('dob', parseDate(find(new RegExp(`(?:date of birth|dob|जन्म तिथि|जन्म की तारीख)[^\\d\\n]{0,12}${DATE}`, 'i')) || ''));
  put('district', find(/(?:district|जिला|ज़िला)\s*[:\-–]\s*([A-Za-z\u0900-\u097F ]{3,30})/i));
  put('category', find(/(?:category|वर्ग)\s*[:\-–]\s*(SC|ST|OBC|EBC|BC|EWS|GEN)\b/i)?.toUpperCase());
  put('ifsc', find(/\b([A-Z]{4}0[A-Z0-9]{6})\b/));
  put('disability_percent', find(/(\d{1,3})\s?% ?(?:permanent |temporary )?(?:disab|दिव्यांग|निःशक्त)/i));
  const aadhaar = /(?<!\d)\d{4}[ -]?\d{4}[ -]?(\d{4})(?!\d)/.exec(text);
  if (aadhaar && /aadhaar|आधार|unique identification/i.test(text)) put('aadhaar_last4', aadhaar[1]);

  const issued = parseDate(find(new RegExp(`(?:date of issue|issue date|issued on|dated|निर्गत (?:की )?तिथि|जारी (?:करने की )?(?:तिथि|तारीख))[^\\d\\n]{0,12}${DATE}`, 'i')) || '');
  const expires = parseDate(find(new RegExp(`(?:valid (?:up ?to|till|until)|expiry date|date of expiry|expires on|वैधता|मान्य)[^\\d\\n]{0,16}${DATE}`, 'i')) || '');
  for (const k of ['name', 'father_name', 'district', 'certificate_number']) if (fields[k]) fields[k] = maskIds(String(fields[k])).slice(0, 80);
  return { fields, field_meta: meta, issued_on: issued, expires_on: expires };
}
