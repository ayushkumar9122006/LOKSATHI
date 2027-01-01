import { Router } from 'express';
import { one, many, query, tx, audit, logEvent } from '../db.js';
import { ApiError, badRequest, rateLimit, str } from '../http.js';
import { hashPassword, verifyPassword, startSession, endSession, requireUser, consentState, setConsent, CONSENTS } from '../services/auth.js';
import { validateProfile, completion } from '../services/profile.js';
import { normalizeProfile } from '../engine/eligibility.js';
import { deleteFile } from '../services/storage.js';
import { config } from '../config.js';

export const router = Router();
const me = u => ({ id: u.id, email: u.email, name: u.name, language: u.language, is_demo: u.is_demo, consents: consentState(u.consent_log) });
const lang = v => (v === 'en' ? 'en' : 'hi');
const authLimit = rateLimit({ name: 'auth', max: 10, windowMs: 15 * 60000 });
const email = v => {
  const e = String(v || '').trim().toLowerCase();
  if (e.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw badRequest('Please enter a valid email address.', 'कृपया सही ईमेल पता लिखें।');
  return e;
};
const password = v => {
  if (typeof v !== 'string' || v.length < 8 || v.length > 200) throw badRequest('The password must have at least 8 characters.', 'पासवर्ड कम से कम 8 अक्षरों का हो।');
  return v;
};

router.post('/auth/register', authLimit, async (req, res) => {
  const e = email(req.body?.email);
  const hash = await hashPassword(password(req.body?.password));
  const name = str(req.body?.name, 100, { en: 'Name', hi: 'नाम' });
  let u;
  try {
    u = await one('INSERT INTO users (email, password_hash, name, language, profile) VALUES ($1,$2,$3,$4,$5) RETURNING *', [e, hash, name, lang(req.body?.language), name ? { name } : {}]);
  } catch (err) {
    if (err.code === '23505') throw new ApiError(409, 'email_taken', 'An account with this email already exists. Please log in.', 'इस ईमेल से खाता पहले से है। कृपया लॉग इन करें।');
    throw err;
  }
  await startSession(res, u.id); await audit(u.id, 'register');
  res.status(201).json({ user: me(u) });
});
router.post('/auth/login', authLimit, async (req, res) => {
  const u = await one('SELECT * FROM users WHERE lower(email) = $1', [String(req.body?.email || '').trim().toLowerCase()]);
  if (!(await verifyPassword(String(req.body?.password || '').slice(0, 200), u?.password_hash))) throw new ApiError(401, 'bad_login', 'The email or password is not correct.', 'ईमेल या पासवर्ड सही नहीं है।');
  await startSession(res, u.id); await audit(u.id, 'login');
  res.json({ user: me(u) });
});
router.post('/auth/logout', async (req, res) => { await endSession(req, res); res.status(204).end(); });

// Each visitor gets their own throwaway demo citizen, so demo data is never shared.
router.post('/auth/demo', authLimit, async (req, res) => {
  if (!config.demoEnabled) throw new ApiError(404, 'demo_off', 'The demo is not available.', 'डेमो उपलब्ध नहीं है।');
  const old = await many("SELECT id FROM users WHERE is_demo AND created_at < now() - interval '1 day' LIMIT 20");
  for (const o of old) await deleteAccount(o.id);
  const year = new Date().getFullYear() - 19;
  const profile = { name: 'Demo Citizen', dob: `${year}-02-10`, gender: 'female', state: 'BR', district: 'Patna', education_level: 'class_12', currently_studying: 'yes', occupation: 'student', annual_income: 200000, category: 'EBC' };
  const u = await one("INSERT INTO users (name, language, profile, is_demo, consent_log) VALUES ('Demo Citizen',$1,$2,true, jsonb_build_array(jsonb_build_object('key','assistant_data','granted',true,'at',now()), jsonb_build_object('key','store_documents','granted',true,'at',now()))) RETURNING *", [lang(req.body?.language), profile]);
  await startSession(res, u.id);
  res.status(201).json({ user: me(u) });
});

router.get('/me', (req, res) => res.json({ user: req.user ? me(req.user) : null }));

router.use(['/me', '/profile', '/consents'], requireUser);
router.patch('/me', async (req, res) => {
  const u = await one('UPDATE users SET language = $2, updated_at = now() WHERE id = $1 RETURNING *', [req.user.id, lang(req.body?.language)]);
  res.json({ user: me(u) });
});
router.get('/me/export', async (req, res) => {
  const id = req.user.id;
  const t = (sql) => many(sql, [id]);
  res.set('Content-Disposition', 'attachment; filename="loksathi-my-data.json"').json({
    account: me(req.user), profile: req.user.profile, consent_log: req.user.consent_log,
    documents: await t('SELECT id, doc_type, status, fields, issued_on, expires_on, original_name, created_at FROM documents WHERE user_id = $1'),
    applications: await t('SELECT id, scheme_id, state, app_number, applied_on, user_deadline, notes, created_at FROM applications WHERE user_id = $1'),
    events: await t('SELECT kind, payload, created_at FROM events WHERE user_id = $1 ORDER BY id'),
    rejection_cases: await t('SELECT scheme_id, reason_text, draft, created_at FROM rejection_cases WHERE user_id = $1'),
  });
});
async function deleteAccount(id) {
  const files = await many('SELECT file_ref FROM documents WHERE user_id = $1 AND file_ref IS NOT NULL', [id]);
  await tx(async c => {
    await c.query('DELETE FROM events WHERE user_id = $1 OR application_id IN (SELECT id FROM applications WHERE user_id = $1)', [id]);
    await c.query('DELETE FROM rejection_cases WHERE user_id = $1', [id]);
    await c.query('DELETE FROM applications WHERE user_id = $1', [id]);
    await c.query('DELETE FROM documents WHERE user_id = $1', [id]);
    await c.query('DELETE FROM users WHERE id = $1', [id]);
  });
  for (const f of files) await deleteFile(f.file_ref).catch(() => console.error('file cleanup failed'));
}
router.delete('/me', authLimit, async (req, res) => {
  const row = await one('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!req.user.is_demo && !(await verifyPassword(String(req.body?.password || '').slice(0, 200), row.password_hash))) throw new ApiError(403, 'bad_password', 'The password is not correct.', 'पासवर्ड सही नहीं है।');
  await deleteAccount(req.user.id);
  await endSession(req, res);
  res.status(204).end();
});

const profileView = p => ({ profile: p, age: normalizeProfile(p).age ?? null, completion: completion(p) });
router.get('/profile', (req, res) => res.json(profileView(req.user.profile || {})));
router.put('/profile', async (req, res) => {
  const patch = validateProfile(req.body?.profile);
  if (patch.dob) patch.age = null; // date of birth replaces a typed age
  const row = await one('UPDATE users SET profile = jsonb_strip_nulls(coalesce(profile,\'{}\') || $2::jsonb), name = coalesce($3, name), updated_at = now() WHERE id = $1 RETURNING profile', [req.user.id, patch, patch.name || null]);
  await logEvent(req.user.id, 'profile_updated', { fields: Object.keys(patch) });
  res.json(profileView(row.profile));
});
router.delete('/profile', async (req, res) => {
  await query("UPDATE users SET profile = '{}', updated_at = now() WHERE id = $1", [req.user.id]);
  await audit(req.user.id, 'profile_deleted');
  res.json(profileView({}));
});
router.put('/consents', async (req, res) => {
  const { key, granted } = req.body || {};
  if (!CONSENTS.includes(key) || typeof granted !== 'boolean') throw badRequest('Unknown permission.', 'अज्ञात अनुमति।');
  await setConsent(req.user.id, key, granted);
  await audit(req.user.id, granted ? 'consent_granted' : 'consent_withdrawn', key);
  res.json({ consents: { ...consentState(req.user.consent_log), [key]: granted } });
});
