import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from '../config.js';
import { one, query } from '../db.js';
import { ApiError } from '../http.js';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'ls_session';
const sha = v => crypto.createHash('sha256').update(v).digest('hex');

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}
const DUMMY = `scrypt$${'00'.repeat(16)}$${'00'.repeat(64)}`;
export async function verifyPassword(password, stored) {
  const [, salt, key] = (stored || DUMMY).split('$'); // always do the work, so timing does not reveal accounts
  const got = await scrypt(password, Buffer.from(salt, 'hex'), 64);
  return crypto.timingSafeEqual(got, Buffer.from(key, 'hex')) && Boolean(stored);
}

const cookieOptions = () => ({ httpOnly: true, sameSite: 'lax', secure: config.cookieSecure, path: '/', maxAge: config.sessionDays * 864e5 });
export async function startSession(res, userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await query("DELETE FROM sessions WHERE expires_at < now()");
  await query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1,$2, now() + make_interval(days => $3))", [sha(token), userId, config.sessionDays]);
  res.cookie(COOKIE, token, cookieOptions());
}
const readToken = req => {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, v] = part.trim().split('=');
    if (k === COOKIE && v) return v;
  }
  return null;
};
export async function endSession(req, res) {
  const token = readToken(req);
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [sha(token)]);
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE, opts);
}

export async function loadUser(req, _res, next) {
  const token = readToken(req);
  req.user = token
    ? await one(`SELECT u.id, u.email, u.name, u.language, u.is_demo, u.profile, u.consent_log
                   FROM sessions s JOIN users u ON u.id = s.user_id
                  WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha(token)])
    : null;
  next();
}
export function requireUser(req, _res, next) {
  if (!req.user) throw new ApiError(401, 'login_required', 'Please log in to continue.', 'आगे बढ़ने के लिए लॉग इन करें।');
  next();
}
// Cross-site pages cannot set this header, so it blocks CSRF on top of SameSite cookies.
export function requireSameOrigin(req, _res, next) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('X-Requested-With') !== 'loksathi')
    throw new ApiError(403, 'bad_origin', 'This request was blocked for your safety.', 'आपकी सुरक्षा के लिए यह अनुरोध रोका गया।');
  next();
}

export const CONSENTS = ['store_documents', 'assistant_data', 'external_ai'];
export const consentState = log => {
  const state = Object.fromEntries(CONSENTS.map(k => [k, false]));
  for (const c of Array.isArray(log) ? log : []) if (c.key in state) state[c.key] = c.granted === true;
  return state;
};
export const setConsent = (userId, key, granted) =>
  query("UPDATE users SET consent_log = coalesce(consent_log,'[]') || jsonb_build_array(jsonb_build_object('key',$2::text,'granted',$3::boolean,'at',now())) WHERE id = $1", [userId, key, granted]);
