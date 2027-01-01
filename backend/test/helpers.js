// Each test file gets its own throwaway database, data folder and server, so files can run side by side.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import pg from 'pg';

const BASE = process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/postgres';
export const root = path.resolve(import.meta.dirname, '../..');

export async function setup(env = {}) {
  const name = `loksathi_test_${crypto.randomBytes(5).toString('hex')}`;
  const url = new URL(BASE);
  const admin = async sql => { const c = new pg.Client({ connectionString: BASE }); await c.connect(); try { await c.query(sql); } finally { await c.end(); } };
  await admin(`CREATE DATABASE ${name}`);
  url.pathname = `/${name}`;
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'loksathi-test-'));
  Object.assign(process.env, { DATABASE_URL: url.href, DATA_DIR: dataDir, ENABLE_DEMO: 'true', DISABLE_RATE_LIMIT: 'true', NODE_ENV: 'test', GEMINI_API_KEY: '', DOCUMENT_ENCRYPTION_KEY: 'ab'.repeat(32), PDF_SERVICE_URL: 'http://127.0.0.1:9', ...env });
  execFileSync(process.execPath, [path.join(root, 'backend/scripts/migrate.js')], { env: process.env, stdio: 'pipe' });
  const { createApp } = await import('../src/app.js');
  const db = await import('../src/db.js');
  const server = await new Promise(r => { const s = createApp().listen(0, '127.0.0.1', () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  return {
    base, db, dataDir,
    client: () => client(base),
    async close() {
      await new Promise(r => { server.close(r); server.closeAllConnections(); });
      await db.pool.end();
      await admin(`DROP DATABASE ${name} WITH (FORCE)`);
      fs.rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

function client(base) {
  let cookie = '';
  const call = async (method, url, body, headers = {}) => {
    const form = body instanceof FormData;
    const res = await fetch(base + url, {
      method, body: body === undefined ? undefined : form ? body : JSON.stringify(body),
      headers: { 'X-Requested-With': 'loksathi', ...(cookie ? { cookie } : {}), ...(body !== undefined && !form ? { 'content-type': 'application/json' } : {}), ...headers },
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const buf = Buffer.from(await res.arrayBuffer());
    const json = (res.headers.get('content-type') || '').includes('json') ? JSON.parse(buf) : null;
    return { status: res.status, body: json, buf, headers: res.headers, code: json?.error?.code };
  };
  const c = { call, get: u => call('GET', u), post: (u, b = {}) => call('POST', u, b), put: (u, b) => call('PUT', u, b), patch: (u, b) => call('PATCH', u, b), del: (u, b) => call('DELETE', u, b) };
  c.register = async (email = `${crypto.randomUUID()}@example.org`) => { const r = await c.post('/auth/register', { email, password: 'correct-horse', name: 'Test Person', language: 'en' }); c.email = email; return r; };
  c.upload = (url, buffer, name, fields = {}) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) f.append(k, v); f.append('file', new Blob([buffer]), name); return call('POST', url, f); };
  return c;
}

export const STUDENT = { dob: '2006-02-10', gender: 'female', state: 'BR', district: 'Patna', education_level: 'class_12', currently_studying: 'yes', occupation: 'student', annual_income: 200000, category: 'EBC' };
