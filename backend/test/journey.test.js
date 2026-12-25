import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { setup, STUDENT } from './helpers.js';

let t; let c; let app; let pdf; let sent; let fail = false;
const SCHEME = 'pmusp_csss';
before(async () => {
  pdf = http.createServer((q, s) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => { sent = JSON.parse(b); s.statusCode = fail ? 500 : 200; s.end('%PDF-1.4 stub'); }); });
  await new Promise(r => { pdf.listen(0, '127.0.0.1', r); });
  t = await setup({ PDF_SERVICE_URL: `http://127.0.0.1:${pdf.address().port}` });
  c = t.client(); await c.register(); await c.put('/profile', { profile: STUDENT });
});
after(async () => { await t.close(); pdf.close(); });
const move = (state, extra = {}) => c.post(`/applications/${app.id}/state`, { state, ...extra });

test('starting twice opens the same application', async () => {
  const [a, b] = await Promise.all([c.post('/applications', { scheme_id: SCHEME }), c.post('/applications', { scheme_id: SCHEME })]);
  assert.equal(a.body.id, b.body.id); app = a.body; assert.equal(app.state, 'discovered');
});
test('missing documents create a notification and plan steps', async () => {
  const n = (await c.get('/notifications')).body;
  assert.ok(n.items.some(i => i.type === 'missing_document'));
  assert.equal((await c.get('/notifications')).body.items.length, n.items.length, 'no duplicates on a second visit');
  assert.ok((await c.get('/plan')).body.items.some(p => p.key.startsWith('doc:')));
  assert.ok((await c.get('/dashboard')).body.missing_documents.length);
});
test('it cannot be prepared or marked ready while documents are missing', async () => {
  const r = await c.post(`/applications/${app.id}/prepare`, { reviewed: true });
  assert.equal(r.code, 'not_ready'); assert.ok(r.body.error.blockers.length);
  assert.equal((await c.get(`/applications/${app.id}`)).body.state, 'docs_pending');
  assert.equal((await move('ready')).code, 'documents_incomplete');
});
test('preparing needs the citizen to review first', async () => {
  const need = (await c.get(`/schemes/${SCHEME}`)).body.required_docs.filter(d => !d.optional);
  for (const d of need) assert.ok([200, 201].includes((await c.post('/documents/declare', { doc_type: d.type })).status));
  const s = (await c.get(`/schemes/${SCHEME}`)).body.readiness;
  assert.equal(s.percent, 100); assert.equal(s.declared, need.length); assert.equal(s.confirmed, 0);
  assert.equal((await c.post(`/applications/${app.id}/prepare`, {})).code, 'review_required');
  const r = await c.post(`/applications/${app.id}/prepare`, { reviewed: true });
  assert.equal(r.body.state, 'prepared'); assert.ok(r.body.prepared_at); assert.equal(r.body.app_number, null);
});
test('the PDF gets the checklist, and a failed PDF service gives a clear message', async () => {
  const r = await c.get(`/applications/${app.id}/checklist.pdf?lang=hi`);
  assert.equal(r.headers.get('content-type'), 'application/pdf'); assert.equal(sent.lang, 'hi');
  assert.ok(sent.documents.length && sent.sources.length && sent.details.every(d => d.label));
  fail = true; const e = await c.get(`/applications/${app.id}/checklist.pdf`); fail = false;
  assert.equal(e.status, 503); assert.equal(e.code, 'pdf_unavailable');
});
test('submitted is recorded only when the citizen confirms it', async () => {
  assert.equal((await move('submitted')).code, 'confirmation_required');
  assert.equal((await move('submitted', { confirmed: true, applied_on: '2999-01-01' })).status, 400);
  const r = await move('submitted', { confirmed: true, note: 'At the college desk' });
  assert.equal(r.body.state, 'submitted'); assert.equal(r.body.app_number, null, 'no number is invented'); assert.ok(r.body.follow_up_at && r.body.applied_on);
  assert.equal((await c.post(`/applications/${app.id}/prepare`, { reviewed: true })).code, 'already_submitted');
});
test('steps cannot be skipped and every change is in the timeline', async () => {
  assert.equal((await move('disbursed')).code, 'invalid_transition');
  assert.equal((await move('nonsense')).status, 400);
  assert.equal((await move('under_review')).status, 200);
  const { timeline } = (await c.get(`/applications/${app.id}`)).body;
  assert.ok(timeline.length >= 4); assert.ok(timeline.some(e => e.note === 'At the college desk'));
});
test('a follow-up reminder appears when it is due', async () => {
  await t.db.query("UPDATE applications SET deadline_at = now() - interval '1 day' WHERE id = $1", [app.id]);
  assert.ok((await c.get('/notifications')).body.items.some(i => i.type === 'follow_up'));
});
test('notes, number and own deadline can be edited', async () => {
  const day = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  const r = await c.patch(`/applications/${app.id}`, { notes: 'call back', app_number: 'ABC-1', user_deadline: day });
  assert.equal(r.body.user_deadline, day); assert.equal(r.body.app_number, 'ABC-1');
  const n = (await c.get('/notifications')).body.items.find(i => i.type === 'deadline'); assert.match(n.body.en, /you entered/);
  assert.equal((await c.patch(`/applications/${app.id}`, { user_deadline: '2026-13-01' })).status, 400);
});
test('rejection: explained, drafted, editable, never sent', async () => {
  assert.equal((await move('rejected', { note: 'income' })).body.state, 'rejected');
  const r = await c.post('/rejections', { application_id: app.id, text: 'Rejected as family income exceeds the limit. Aadhaar 1234 5678 9012', language: 'en' });
  assert.equal(r.status, 201); assert.equal(r.body.analysis.reasons[0].code, 'income'); assert.equal(r.body.analysis.reasons[0].finding.stance, 'contradicts');
  assert.ok(!r.body.reason_text.includes('5678')); assert.match(r.body.draft, /ABC-1/);
  assert.ok(r.body.analysis.channels.every(x => x.url.startsWith('https://')));
  assert.equal((await c.patch(`/rejections/${r.body.id}`, { draft: 'My own words' })).body.draft, 'My own words');
  assert.equal((await c.del(`/rejections/${r.body.id}`)).status, 204);
});
test('plan steps can be ticked and unticked', async () => {
  const s = (await c.get('/plan')).body.items.find(i => i.manual) || (await c.get('/plan')).body.items[0];
  await c.put('/plan', { key: s.key, done: true }); assert.ok((await c.get('/plan')).body.items.find(i => i.key === s.key).done);
  await c.put('/plan', { key: s.key, done: false }); assert.ok(!(await c.get('/plan')).body.items.find(i => i.key === s.key).done);
});
test('an application can be deleted with its history', async () => {
  assert.equal((await c.del(`/applications/${app.id}`)).status, 204);
  assert.equal((await t.db.one('SELECT count(*)::int n FROM events WHERE application_id = $1', [app.id])).n, 0);
});
