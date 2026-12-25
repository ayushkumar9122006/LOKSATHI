import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, STUDENT } from './helpers.js';

let t; let c;
before(async () => { t = await setup(); c = t.client(); await c.register(); await c.put('/profile', { profile: STUDENT }); });
after(() => t.close());
const ids = r => r.body.items.map(i => i.id);

test('search works in English and Hindi, and an unknown word finds nothing', async () => {
  assert.ok(ids(await c.get('/schemes?q=kisan')).includes('pm_kisan'));
  assert.ok(ids(await c.get(`/schemes?q=${encodeURIComponent('वृद्धजन')}`)).includes('br_mvpy'));
  assert.equal((await c.get('/schemes?q=zzzz')).body.total, 0);
});
test('filters narrow the list', async () => {
  const sch = await c.get('/schemes?category=scholarship&page_size=50');
  assert.ok(sch.body.items.length && sch.body.items.every(s => s.category === 'scholarship'));
  assert.ok((await c.get('/schemes?level=central&page_size=50')).body.items.every(s => s.state === 'IN'));
  assert.ok((await c.get('/schemes?state=BR&page_size=50')).body.items.every(s => ['BR', 'IN'].includes(s.state)));
  assert.ok(!ids(await c.get('/schemes?annual_income=400000&page_size=50')).includes('br_pms_bcebc'));
});
test('paging covers every scheme once', async () => {
  const seen = []; let page = 1; let total;
  do { const r = await c.get(`/schemes?page=${page}&page_size=7`); total = r.body.total; seen.push(...ids(r)); page += 1; } while (seen.length < total && page < 20);
  assert.equal(new Set(seen).size, total); assert.equal(seen.length, total);
});
test('odd query values do not break the list', async () => {
  for (const q of ['page=-1&page_size=0', 'page=abc', 'q[]=x', 'category=__proto__', 'annual_income=abc']) assert.equal((await c.get(`/schemes?${q}`)).status, 200, q);
});
test('every scheme shown as checked names an official source; the rest say unverified', async () => {
  const { items } = (await c.get('/schemes?page_size=50')).body;
  for (const s of items) {
    const d = (await c.get(`/schemes/${s.id}`)).body;
    if (s.verification.status === 'unverified') continue;
    assert.ok(d.sources.length, s.id);
    for (const x of d.sources) assert.match(new URL(x.url).hostname, /\.(gov|nic)\.in$/, `${s.id} ${x.url}`);
    assert.ok(d.name.hi && d.name.en && d.required_docs.length && d.how_to_apply.length, s.id);
  }
});
test('no unverified deadline is ever shown', async () => {
  for (const s of (await c.get('/schemes?page_size=50')).body.items) { const d = (await c.get(`/schemes/${s.id}`)).body.deadline; assert.ok(d === null || d.verified === true); }
});
test('recommendations: ranked, explained and with a score that adds up', async () => {
  const { items } = (await c.get('/recommendations')).body;
  const pms = items.find(i => i.scheme.id === 'br_pms_bcebc');
  assert.equal(pms.eligibility.status, 'potentially_eligible'); assert.equal(pms.match.parts.conditions, 80);
  for (const i of items) assert.equal(i.match.score, i.match.parts.conditions + i.match.parts.documents);
  const rank = { potentially_eligible: 0, more_info: 1, cannot_verify: 2, not_eligible: 3 };
  const r = items.map(i => rank[i.eligibility.status]);
  assert.deepEqual(r, [...r].sort());
  assert.equal(items.find(i => i.scheme.id === 'br_kanya_utthan_graduate').eligibility.status, 'cannot_verify');
  assert.ok(!items.some(i => i.scheme.state === 'RJ'));
});
test('eligibility can be checked without an account and stores nothing', async () => {
  const anon = t.client();
  const before = (await t.db.one('SELECT count(*)::int n FROM users')).n;
  const one = async profile => (await anon.post('/eligibility/check', { scheme_id: 'br_mvpy', profile })).body.items[0].eligibility.status;
  assert.equal(await one({ state: 'BR', age: 65 }), 'potentially_eligible');
  assert.equal(await one({ state: 'BR', age: 40 }), 'not_eligible');
  assert.equal(await one({ state: 'BR' }), 'more_info');
  assert.equal((await t.db.one('SELECT count(*)::int n FROM users')).n, before);
});
test('save and dismiss are remembered', async () => {
  await c.put('/schemes/pm_kisan/mark', { saved: true }); await c.put('/schemes/pm_kisan/mark', { dismissed: true });
  const s = (await c.get('/schemes/pm_kisan')).body;
  assert.ok(s.saved && s.dismissed);
  await c.put('/schemes/pm_kisan/mark', { saved: false, dismissed: false });
});
test('compare takes 2 to 4 schemes and does not rank unlike benefits', async () => {
  const r = await c.get('/schemes/compare?ids=br_mvpy,pmjay_70plus');
  assert.equal(r.body.items.length, 2); assert.equal(r.body.comparable_amounts, false);
  assert.equal((await c.get('/schemes/compare?ids=br_mvpy')).status, 400);
  assert.equal((await c.get('/schemes/compare?ids=br_mvpy,nope')).status, 404);
});
