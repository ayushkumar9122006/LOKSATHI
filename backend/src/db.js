import pg from 'pg';
import { config } from './config.js';

pg.types.setTypeParser(1082, v => v); // DATE stays 'YYYY-MM-DD' (no timezone shift)
pg.types.setTypeParser(20, Number); // BIGINT ids

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: true } : undefined,
  max: 10,
  connectionTimeoutMillis: 8000,
});
pool.on('error', err => console.error('database pool error:', err.code || err.message));

export const query = (text, params) => pool.query(text, params);
export const one = async (text, params) => (await pool.query(text, params)).rows[0] || null;
export const many = async (text, params) => (await pool.query(text, params)).rows;

export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export const logEvent = (userId, kind, payload = {}, applicationId = null) =>
  query('INSERT INTO events (application_id, user_id, kind, payload) VALUES ($1,$2,$3,$4)', [applicationId, userId, kind, payload]);
export const audit = (userId, action, object = null) =>
  query('INSERT INTO audit_logs (user_id, action, object) VALUES ($1,$2,$3)', [userId, action, object]);
