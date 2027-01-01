// Runs the real code nodes and SQL taken from the n8n workflow files.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setup, root } from './helpers.js';
import { evaluateScheme } from '../src/engine/eligibility.js';

let t; let uid;
const flow = f => JSON.parse(fs.readFileSync(path.join(root, 'n8n_workflows', f), 'utf8'));
const [inbound, profiler, matcher, executor, sentinel] = ['Haq_1_Inbound.json', 'Haq_2_Profiler.json', 'Haq_3_Matcher.json', 'Haq_4_Executor.json', 'Haq_5_Sentinel.json'].map(flow);
const node = (w, name) => w.nodes.find(n => n.name === name) || assert.fail(`no node ${name}`);
const runCode = (w, name, json, others = {}) => {
  const $ = n => ({ first: () => ({ json: others[n] }) });
  return new Function('$json', '$', 'items', '$input', node(w, name).parameters.jsCode)(json, $, [{ json }], { first: () => ({ json }), all: () => [{ json }] })[0].json;
};
// n8n (pg-promise) writes parameters into the text as literals.
const sql = (w, name, params = []) => {
  const lit = v => (v === null || v === undefined ? 'null' : typeof v === 'number' ? String(v) : `'${String(typeof v === 'object' ? JSON.stringify(v) : v).replace(/'/g, "''")}'`);
  return t.db.query(node(w, name).parameters.query.replace(/\$(\d+)/g, (_, i) => lit(params[i - 1])));
};
const gemini = o => ({ candidates: [{ content: { parts: [{ text: typeof o === 'string' ? o : JSON.stringify(o) }] } }] });
before(async () => { t = await setup(); uid = (await sql(inbound, 'Upsert User', ['555', 'Asha', 'hi'])).rows[0].id; });
after(() => t.close());

test('workflow files are valid, use placeholders and connect to existing nodes', () => {
  for (const w of [inbound, profiler, matcher, executor, sentinel]) {
    const names = new Set(w.nodes.map(n => n.name));
    for (const [from, outs] of Object.entries(w.connections)) { assert.ok(names.has(from), from); for (const o of Object.values(outs).flat(2)) if (o) assert.ok(names.has(o.node), o.node); }
    assert.ok(!/AIza[\w-]{20}|\b\d{8,10}:[\w-]{30,}/.test(JSON.stringify(w)));
  }
});
test('the matcher runs exactly the web engine', async () => {
  execFileSync(process.execPath, [path.join(root, 'backend/scripts/sync-engine.js'), '--check']);
  const schemes = await t.db.many('SELECT id, config FROM schemes WHERE active');
  for (const profile of [{}, { state: 'BR', age: 65 }, { annual_income: '' }, { state: 'Bihar', category: 'EBC', annual_income: 200000, education_level: 'class_12', currently_studying: 'yes' }]) {
    const out = runCode(matcher, 'Eligibility Engine', { profile, schemes, language: 'hi' }, { 'Matcher Trigger': { user_id: 1, chat_id: '555' } });
    const web = new Map(schemes.map(s => [s.id, evaluateScheme(s.config, profile)]));
    for (const m of [...out.matches, ...out.need_info]) { assert.equal(m.status, web.get(m.id).status); assert.deepEqual(m.unknown_fields, web.get(m.id).unknown_fields); }
    assert.ok(out.matches.every(m => web.get(m.id).unknown === 0));
  }
  assert.equal(runCode(matcher, 'Eligibility Engine', { profile: {}, schemes }, { 'Matcher Trigger': {} }).matches.length, 0);
});
test('JAMA is understood without the model, other text still uses it', () => {
  const run = (text, intent) => runCode(inbound, 'Parse Intent', gemini({ intent }), { 'Build Classifier Request': { text } }).intent;
  assert.equal(run('JAMA', 'SMALLTALK'), 'SUBMITTED'); assert.equal(run('जमा कर दिया', 'CONSENT_YES'), 'SUBMITTED'); assert.equal(run('haan', 'CONSENT_YES'), 'CONSENT_YES');
});
test('photo: hostile values are stored as plain text, Aadhaar is masked, dates are Indian', async () => {
  const out = runCode(profiler, 'Parse & Mask', gemini({ doc_type: 'income_cert', fields: { name: "x'); DROP TABLE users; --", dob_or_age: '05/04/1980', annual_income: 'Rs 48,000', note: '1234 5678 9012' } }), { 'Quality Gate': { chat_id: '555' } });
  await sql(profiler, 'Store Doc + Profile', [out.patch_json, '555', out.doc_type, out.fields_json]);
  const u = await t.db.one('SELECT profile FROM users WHERE id = $1', [uid]);
  assert.equal(u.profile.name, "x'); DROP TABLE users; --"); assert.equal(u.profile.dob, '1980-04-05'); assert.equal(u.profile.annual_income, 48000);
  const d = await t.db.one('SELECT doc_type, status, fields FROM documents WHERE user_id = $1', [uid]);
  assert.equal(d.doc_type, 'income_certificate'); assert.equal(d.status, 'needs_verification'); assert.ok(!JSON.stringify(d.fields).includes('5678'));
});
test('saying yes: nothing without an offer, one application with it, no duplicate', async () => {
  const yes = async () => (await sql(inbound, 'Create Application', [uid])).rows[0];
  assert.equal((await yes()).application_id, null);
  await sql(matcher, 'Log Offer', [uid, 'br_mvpy']);
  const first = await yes(); assert.ok(first.application_id); assert.equal(first.reply, null);
  const again = await yes(); assert.equal(again.application_id, null); assert.match(again.reply, /pehle se/);
});
test('telegram application moves from PDF to submitted and shows up in the timeline', async () => {
  const { id } = await t.db.one('SELECT id FROM applications WHERE user_id = $1', [uid]);
  assert.equal((await sql(executor, 'Load Application', [id])).rows[0].chat_id, '555');
  assert.match((await sql(inbound, 'Mark Submitted', [uid])).rows[0].reply, /nahi mila/);
  await sql(executor, 'Transition: pdf_sent', [id]);
  assert.match((await sql(inbound, 'Mark Submitted', [uid])).rows[0].reply, /likh liya/);
  const row = (await sql(inbound, 'Fetch Applications', [uid])).rows[0];
  assert.equal(row.state, 'submitted'); assert.ok(row.timeline.length >= 3);
});
test('sentinel finds overdue telegram applications but not rejected or web-only ones', async () => {
  const { id } = await t.db.one('SELECT id FROM applications WHERE user_id = $1', [uid]);
  await t.db.query("UPDATE applications SET deadline_at = now() - interval '1 day'");
  const web = t.client(); await web.register(); await web.post('/applications', { scheme_id: 'pm_kisan' });
  await t.db.query("UPDATE applications SET deadline_at = now() - interval '1 day'");
  const find = async () => (await sql(sentinel, 'Find Breaches')).rows.map(r => r.application_id);
  assert.deepEqual(await find(), [id]);
  await sql(sentinel, 'Extend Deadline (Reminder)', [id, 'submitted']); assert.deepEqual(await find(), []);
  await t.db.query("UPDATE applications SET state = 'rejected', deadline_at = now() - interval '1 day' WHERE id = $1", [id]); assert.deepEqual(await find(), []);
});
test('migration can be run again without changing anything', async () => {
  const n = async () => t.db.one('SELECT (SELECT count(*) FROM schemes)::int s, (SELECT count(*) FROM users)::int u');
  const a = await n(); execFileSync(process.execPath, [path.join(root, 'backend/scripts/migrate.js')], { env: process.env }); assert.deepEqual(await n(), a);
});
test('row level security is on for every table', async () => {
  assert.deepEqual(await t.db.many("SELECT relname FROM pg_class WHERE relkind = 'r' AND relnamespace = 'public'::regnamespace AND NOT relrowsecurity"), []);
});
