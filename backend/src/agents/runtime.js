import crypto from 'node:crypto';
import { query } from '../db.js';

// Each agent may only touch the data scopes listed here, and only if the citizen granted them.
export const AGENTS = {
  coordinator: [], scheme_research: [], eligibility: [],
  citizen_profile: ['profile'], document: ['documents'], application_preparation: ['profile', 'documents', 'applications'],
  application_tracking: ['applications'], rejection_analysis: ['profile', 'documents', 'applications'],
};
export class PermissionDenied extends Error {}

export function newRun({ userId = null, grants = [] } = {}) {
  return { id: crypto.randomUUID(), userId, grants: new Set(grants), trace: [] };
}

// Runs one agent step with a permission check, timeout, bounded retries and a persisted log row.
export async function runAgent(run, agent, fn, { timeoutMs = 10000, attempts = 1, detail = {} } = {}) {
  const started = Date.now();
  const usage = {};
  let status = 'ok';
  let n = 0;
  let error;
  let result;
  const denied = AGENTS[agent].filter(s => !run.grants.has(s));
  if (denied.length) { status = 'denied'; error = new PermissionDenied(denied.join()); } else {
    while (n < attempts) {
      n += 1;
      let timer;
      try {
        const work = Promise.resolve().then(() => fn(usage));
        work.catch(() => {});
        result = await Promise.race([work, new Promise((_, rej) => { timer = setTimeout(() => rej(Object.assign(new Error('timeout'), { timeout: true })), timeoutMs); })]);
        status = 'ok'; error = undefined;
        break;
      } catch (err) { status = err.timeout ? 'timeout' : 'error'; error = err; if (err.status) break; } finally { clearTimeout(timer); }
    }
  }
  const latency = Date.now() - started;
  run.trace.push({ agent, status, latency_ms: latency });
  await query('INSERT INTO agent_executions (run_id, user_id, agent, status, attempts, latency_ms, model, tokens_in, tokens_out, detail) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
    [run.id, run.userId, agent, status, Math.max(1, n), latency, usage.model || null, usage.tokens_in || null, usage.tokens_out || null, detail]).catch(() => console.error('agent log failed'));
  if (error) throw error;
  return result;
}
