import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setup, STUDENT } from './helpers.js';

const fixture = n => fs.readFileSync(path.join(import.meta.dirname, 'fixtures', n));
let t; let c; const logs = [];
const real = { log: console.log, error: console.error };
before(async () => { t = await setup(); c = t.client(); await c.register(); await c.put('/profile', { profile: STUDENT }); for (const k of ['log', 'error']) console[k] = (...a) => { logs.push(a.join(' ')); real[k](...a); }; });
after(async () => { Object.assign(console, real); await t.close(); });

test('nothing is stored before the citizen allows it', async () => {
  const r = await c.upload('/documents', fixture('income_certificate.png'), 'a.png');
  assert.equal(r.code, 'consent_required');
  assert.equal((await c.put('/consents', { key: 'store_documents', granted: true })).body.consents.store_documents, true);
});
let doc;
test('English photo: OCR reads the fields and asks the citizen to check them', async () => {
  const png = fixture('income_certificate.png');
  const r = await c.upload('/documents', png, 'income 1234 5678 9012.png');
  assert.equal(r.status, 201, JSON.stringify(r.body)); doc = r.body;
  assert.equal(doc.doc_type, 'income_certificate'); assert.equal(doc.fields.annual_income, 200000); assert.equal(doc.fields.name, 'Demo Citizen'); assert.equal(doc.issued_on, '2026-04-05');
  assert.equal(doc.status, 'needs_verification'); assert.ok(!doc.original_name.includes('5678'));
  assert.ok(!('file_ref' in doc));
});
test('files are encrypted on disk and come back unchanged to their owner', async () => {
  const dir = path.join(t.dataDir, 'documents'); const [f] = fs.readdirSync(dir);
  assert.match(f, /\.enc$/); assert.ok(!fs.readFileSync(path.join(dir, f)).includes(Buffer.from('PNG')));
  const r = await c.get(`/documents/${doc.id}/file`);
  assert.deepEqual(r.buf, fixture('income_certificate.png')); assert.match(r.headers.get('cache-control'), /no-store/);
});
test('the same file twice is refused', async () => assert.equal((await c.upload('/documents', fixture('income_certificate.png'), 'b.png')).code, 'duplicate'));
test('reading alone does not count as ready; confirming does', async () => {
  const item = async () => (await c.get('/schemes/pmusp_csss')).body.readiness.items.find(i => i.type === 'income_certificate').status;
  assert.equal(await item(), 'needs_verification');
  const r = await c.patch(`/documents/${doc.id}`, { fields: { annual_income: '1,90,000', role: 'admin' }, confirm: true });
  assert.equal(r.body.fields.annual_income, 190000); assert.ok(!('role' in r.body.fields)); assert.equal(r.body.field_meta.annual_income.source, 'citizen'); assert.equal(r.body.status, 'confirmed');
  assert.ok(['confirmed', 'maybe_outdated'].includes(await item()));
  assert.equal((await c.patch(`/documents/${doc.id}`, { fields: { annual_income: 'lots' } })).status, 400);
  assert.equal((await c.patch(`/documents/${doc.id}`, { fields: { aadhaar_last4: '123456789012' } })).status, 400);
  assert.equal((await c.patch(`/documents/${doc.id}`, { issued_on: '2026-02-31' })).status, 400);
});
test('an expired document is flagged', async () => {
  const r = await c.patch(`/documents/${doc.id}`, { expires_on: '2020-01-01' });
  assert.equal(r.body.state, 'expired'); assert.ok((await c.get('/notifications')).body.items.some(n => n.type === 'document_expiry'));
});
test('Hindi photo is read', async () => {
  const r = await c.upload('/documents', fixture('income_certificate_hi.png'), 'hi.png');
  assert.equal(r.status, 201); assert.equal(r.body.doc_type, 'income_certificate'); assert.equal(r.body.fields.annual_income, 120000);
  assert.ok(r.body.warnings.some(w => w.code === 'same_type'));
});
test('text PDF is read without OCR and a wrong type is pointed out', async () => {
  const r = await c.upload('/documents', fixture('residence_certificate.pdf'), 'r.pdf', { doc_type: 'caste_certificate' });
  assert.equal(r.status, 201); assert.equal(r.body.extraction_method, 'pdf_text'); assert.ok(r.body.warnings.some(w => w.code === 'type_mismatch'));
});
test('scanned PDF goes through OCR', async () => {
  const r = await c.upload('/documents', fixture('income_certificate_scan.pdf'), 's.pdf');
  assert.equal(r.status, 201); assert.equal(r.body.extraction_method, 'ocr'); assert.equal(r.body.fields.annual_income, 200000);
});
test('files are judged by content, not by name', async () => {
  assert.equal((await c.upload('/documents', Buffer.from('<script>alert(1)</script>'), 'x.png')).code, 'bad_type');
  assert.equal((await c.upload('/documents', Buffer.concat([Buffer.from('%PDF-1.7 broken')]), 'x.pdf')).status, 400);
  assert.equal((await c.upload('/documents', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 1]), 'x.png')).status, 400);
  assert.equal((await c.upload('/documents', Buffer.alloc(8 * 1024 * 1024 + 1), 'big.pdf')).status, 413);
  assert.equal((await c.upload('/documents', Buffer.alloc(0), 'empty.pdf')).status, 400);
});
test('a rejection letter is read but not kept', async () => {
  const n = fs.readdirSync(path.join(t.dataDir, 'documents')).length;
  const r = await c.upload('/rejections/read-letter', fixture('residence_certificate.pdf'), 'l.pdf');
  assert.match(r.body.text, /RESIDENCE/); assert.equal(fs.readdirSync(path.join(t.dataDir, 'documents')).length, n);
});
test('deleting removes the file from disk', async () => {
  const dir = path.join(t.dataDir, 'documents'); const n = fs.readdirSync(dir).length;
  assert.equal((await c.del(`/documents/${doc.id}`)).status, 204);
  assert.equal(fs.readdirSync(dir).length, n - 1); assert.equal((await c.get(`/documents/${doc.id}`)).status, 404);
});
test('document contents never reach the logs', async () => {
  assert.ok(!logs.some(l => /Demo Citizen|SAMPLE\/2026|200000/.test(l)));
  const rows = JSON.stringify(await t.db.many('SELECT detail FROM agent_executions UNION ALL SELECT to_jsonb(object) FROM audit_logs'));
  assert.ok(!/Demo Citizen|SAMPLE\/2026/.test(rows));
});
