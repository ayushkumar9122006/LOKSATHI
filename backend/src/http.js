import { config } from './config.js';

// Every user-facing error carries both languages.
export class ApiError extends Error {
  constructor(status, code, en, hi, extra) {
    super(en);
    Object.assign(this, { status, code, body: { code, message: { en, hi }, ...extra } });
  }
}
export const notFound = () => new ApiError(404, 'not_found', 'We could not find that.', 'यह नहीं मिला।');
export const badRequest = (en, hi, extra) => new ApiError(400, 'invalid', en, hi, extra);

export const intParam = v => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 2147483647) throw notFound();
  return n;
};
export const str = (v, max, { required = false, en = 'This field', hi = 'यह जानकारी' } = {}) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s && required) throw badRequest(`${en} is required.`, `${hi} ज़रूरी है।`);
  if (s.length > max) throw badRequest(`${en} is too long.`, `${hi} बहुत लंबी है।`);
  return s || null;
};
export const isoDate = v => {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v);
  const d = new Date(`${s}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s)
    throw badRequest('Please enter a valid date.', 'कृपया सही तारीख़ डालें।');
  return s;
};

// Citizens are in India: a UTC date is still yesterday there until 05:30.
export const indiaToday = (now = Date.now()) => new Date(now + 19800000).toISOString().slice(0, 10);

export function rateLimit({ name, max, windowMs }) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset < now) hits.delete(k); }, windowMs).unref();
  return (req, res, next) => {
    if (!config.rateLimit) return next();
    const key = `${name}:${req.user ? `u${req.user.id}` : req.ip}`;
    const now = Date.now();
    let h = hits.get(key);
    if (!h || h.reset < now) hits.set(key, (h = { n: 0, reset: now + windowMs }));
    h.n += 1;
    if (h.n > max) {
      res.set('Retry-After', String(Math.ceil((h.reset - now) / 1000)));
      throw new ApiError(429, 'rate_limited', 'Too many attempts. Please wait a little and try again.', 'बहुत बार कोशिश हुई। थोड़ी देर बाद फिर कोशिश करें।');
    }
    next();
  };
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.body });
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: new ApiError(413, 'too_large', 'The file is larger than 8 MB. Please upload a smaller one.', 'फ़ाइल 8 MB से बड़ी है। छोटी फ़ाइल डालें।').body });
  if (err.name === 'MulterError' || err.type === 'entity.parse.failed' || err.type === 'entity.too.large')
    return res.status(400).json({ error: badRequest('The request could not be read.', 'अनुरोध पढ़ा नहीं जा सका।').body });
  // Log the shape of the failure only. Messages can contain citizen data.
  console.error(JSON.stringify({ level: 'error', method: req.method, route: req.route?.path || 'unmatched', name: err.name, code: err.code, at: err.stack?.split('\n')[1]?.trim() }));
  res.status(500).json({ error: new ApiError(500, 'server_error', 'Something went wrong on our side. Please try again.', 'हमारी तरफ़ से गड़बड़ी हुई। कृपया फिर कोशिश करें।').body });
}
