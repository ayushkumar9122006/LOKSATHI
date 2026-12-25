import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, STUDENT } from './helpers.js';

let t;
before(async () => { t = await setup(); });
after(() => t.close());

test('register, log in, log out', async () => {
  const c = t.client();
  assert.equal((await c.register('a@example.org')).status, 201);
  assert.equal((await c.get('/me')).body.user.email, 'a@example.org');
  assert.equal((await c.post('/auth/logout')).status, 204);
  assert.equal((await c.get('/me')).body.user, null);
  assert.equal((await c.post('/auth/login', { email: 'A@example.org', password: 'correct-horse' })).status, 200);
});
test('bad credentials get one answer whether or not the account exists', async () => {
  const c = t.client();
  const a = await c.post('/auth/login', { email: 'a@example.org', password: 'wrong-pass' });
  const b = await c.post('/auth/login', { email: 'nobody@example.org', password: 'wrong-pass' });
  assert.equal(a.status, 401); assert.deepEqual(a.body, b.body);
});
test('weak password, bad email and duplicate email are refused', async () => {
  const c = t.client();
  assert.equal((await c.post('/auth/register', { email: 'x@example.org', password: 'short' })).status, 400);
  assert.equal((await c.post('/auth/register', { email: 'nope', password: 'correct-horse' })).status, 400);
  assert.equal((await c.post('/auth/register', { email: 'A@EXAMPLE.org', password: 'correct-horse' })).code, 'email_taken');
});
test('sessions are stored hashed and the cookie is not readable by scripts', async () => {
  const c = t.client();
  const r = await c.register();
  const cookie = r.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i); assert.match(cookie, /SameSite=Lax/i);
  const token = /ls_session=([^;]+)/.exec(cookie)[1];
  const rows = await t.db.many('SELECT token_hash FROM sessions');
  assert.ok(rows.length && rows.every(x => x.token_hash !== token));
  assert.match((await t.db.one("SELECT password_hash FROM users WHERE email = $1", [c.email])).password_hash, /^scrypt\$/);
});
test('writes without the same-origin header are blocked', async () => {
  const c = t.client(); await c.register();
  assert.equal((await c.call('PUT', '/profile', { profile: STUDENT }, { 'X-Requested-With': 'evil' })).status, 403);
});
test('private pages need a login', async () => {
  const c = t.client();
  for (const u of ['/profile', '/documents', '/applications', '/dashboard', '/notifications', '/rejections', '/recommendations', '/plan', '/me/export']) assert.equal((await c.get(u)).status, 401, u);
  assert.equal((await c.post('/assistant', { message: 'hi' })).status, 401);
});
test('profile: save, merge, clear one answer, delete', async () => {
  const c = t.client(); await c.register();
  let r = await c.put('/profile', { profile: STUDENT });
  assert.equal(r.status, 200); assert.ok(r.body.age >= 19); assert.equal(r.body.profile.annual_income, 200000);
  r = await c.put('/profile', { profile: { district: 'Gaya' } });
  assert.equal(r.body.profile.district, 'Gaya'); assert.equal(r.body.profile.category, 'EBC');
  r = await c.put('/profile', { profile: { annual_income: '' } });
  assert.ok(!('annual_income' in r.body.profile)); assert.ok(r.body.completion.missing.includes('annual_income'));
  assert.deepEqual((await c.del('/profile')).body.profile, {});
});
test('profile: bad values are explained per field and unknown fields ignored', async () => {
  const c = t.client(); await c.register();
  const r = await c.put('/profile', { profile: { annual_income: -5, dob: '2999-01-01', gender: 'robot' } });
  assert.equal(r.status, 400); assert.deepEqual(Object.keys(r.body.error.fields).sort(), ['annual_income', 'dob', 'gender']);
  assert.ok(r.body.error.message.hi);
  const p = (await c.put('/profile', { profile: { is_admin: true, aadhaar: '123456789012', district: 'Patna' } })).body.profile;
  assert.ok(!('is_admin' in p) && !('aadhaar' in p));
});
test('one citizen can never reach another citizen\'s records', async () => {
  const a = t.client(); const b = t.client(); await a.register(); await b.register();
  await a.put('/profile', { profile: STUDENT });
  const doc = (await a.post('/documents/declare', { doc_type: 'bank_passbook' })).body;
  const app = (await a.post('/applications', { scheme_id: 'br_pms_bcebc' })).body;
  const rej = (await a.post('/rejections', { text: 'income exceeds the limit', scheme_id: 'br_pms_bcebc' })).body;
  const note = (await a.get('/notifications')).body.items[0];
  assert.ok(doc.id && app.id && rej.id && note.id);
  const tries = [['GET', `/documents/${doc.id}`], ['PATCH', `/documents/${doc.id}`, { confirm: true }], ['GET', `/documents/${doc.id}/file`], ['DELETE', `/documents/${doc.id}`],
    ['GET', `/applications/${app.id}`], ['PATCH', `/applications/${app.id}`, { notes: 'x' }], ['POST', `/applications/${app.id}/state`, { state: 'closed' }], ['POST', `/applications/${app.id}/prepare`, { reviewed: true }], ['GET', `/applications/${app.id}/checklist.pdf`], ['DELETE', `/applications/${app.id}`],
    ['GET', `/rejections/${rej.id}`], ['PATCH', `/rejections/${rej.id}`, { draft: 'x' }], ['DELETE', `/rejections/${rej.id}`], ['POST', '/rejections', { text: 'x', application_id: app.id }], ['POST', `/notifications/${note.id}/read`, {}]];
  for (const [m, u, body] of tries) assert.equal((await b.call(m, u, body)).status, 404, `${m} ${u}`);
  for (const u of ['/documents', '/applications', '/rejections', '/notifications']) assert.equal((await b.get(u)).body.items.length, 0, u);
  assert.equal((await a.get(`/applications/${app.id}`)).status, 200);
});
test('export contains own data and deleting the account removes everything', async () => {
  const c = t.client(); await c.register(); await c.put('/profile', { profile: STUDENT });
  await c.post('/applications', { scheme_id: 'br_pms_bcebc' });
  const { body } = await c.get('/me/export');
  assert.equal(body.applications.length, 1); assert.ok(!JSON.stringify(body).includes('scrypt'));
  assert.equal((await c.del('/me', { password: 'wrong' })).status, 403);
  assert.equal((await c.del('/me', { password: 'correct-horse' })).status, 204);
  assert.equal((await c.get('/me')).body.user, null);
  const id = body.account.id;
  for (const tb of ['applications', 'documents', 'events', 'rejection_cases', 'sessions', 'notifications', 'agent_executions']) assert.equal((await t.db.one(`SELECT count(*)::int n FROM ${tb} WHERE user_id = $1`, [id])).n, 0, tb);
});
test('each demo visitor gets a separate, clearly marked demo citizen', async () => {
  const a = t.client(); const b = t.client();
  const x = await a.post('/auth/demo'); const y = await b.post('/auth/demo');
  assert.ok(x.body.user.is_demo); assert.notEqual(x.body.user.id, y.body.user.id);
});
test('errors are clear and leak nothing', async () => {
  const c = t.client(); await c.register();
  assert.equal((await c.get('/nope')).status, 404);
  assert.equal((await c.get('/schemes/unknown')).status, 404);
  assert.equal((await c.get("/applications/1'%20OR%201=1")).status, 404);
  const bad = await fetch(`${t.base}/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', 'X-Requested-With': 'loksathi' }, body: '{bad' });
  assert.equal(bad.status, 400);
  const e = (await c.post('/applications', {})).body.error;
  assert.ok(e.message.en && e.message.hi && !e.stack);
});
test('security headers are set', async () => {
  const h = (await t.client().get('/health')).headers;
  assert.match(h.get('content-security-policy'), /default-src 'self'/); assert.equal(h.get('x-content-type-options'), 'nosniff'); assert.equal(h.get('x-powered-by'), null);
});
