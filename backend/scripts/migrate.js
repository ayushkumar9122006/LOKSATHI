// Applies schema.sql (only on an empty database), then each file once, tracked in loksathi_migrations.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { pool, tx } from '../src/db.js';
import { ROOT, assertConfig } from '../src/config.js';

const db = path.join(ROOT, 'db');
// Seeds re-run when their content changes; migrations never do.
const FILES = [['schema.sql', 'base'], ['migrations/002_web_platform.sql', 'once'], ['scheme_seed_pack.sql', 'once'], ['scheme_seed_bihar_central.sql', 'seed']];

export async function migrate(log = console.log) {
  await tx(async c => {
    await c.query('SELECT pg_advisory_xact_lock(727274)');
    await c.query('CREATE TABLE IF NOT EXISTS loksathi_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())');
    await c.query('ALTER TABLE loksathi_migrations ENABLE ROW LEVEL SECURITY');
    for (const [name, mode] of FILES) {
      const sql = await fs.readFile(path.join(db, name), 'utf8');
      const sum = crypto.createHash('sha256').update(sql).digest('hex');
      const seen = (await c.query('SELECT checksum FROM loksathi_migrations WHERE name = $1', [name])).rows[0];
      if (seen && (mode !== 'seed' || seen.checksum === sum)) continue;
      let present = false; // an existing Telegram deployment already has these
      if (mode === 'base') present = (await c.query("SELECT to_regclass('public.users') IS NOT NULL AS x")).rows[0].x;
      if (name === 'scheme_seed_pack.sql') present = (await c.query('SELECT count(*) > 0 AS x FROM schemes')).rows[0].x;
      if (!present) await c.query(sql);
      await c.query('INSERT INTO loksathi_migrations (name, checksum) VALUES ($1,$2) ON CONFLICT (name) DO UPDATE SET checksum = EXCLUDED.checksum, applied_at = now()', [name, sum]);
      log(`${present ? 'already present' : 'applied'}: ${name}`);
    }
  });
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  try { assertConfig(); await migrate(); console.log('Database is up to date.'); } catch (err) { console.error(err.message); process.exitCode = 1; } finally { await pool.end(); }
}
