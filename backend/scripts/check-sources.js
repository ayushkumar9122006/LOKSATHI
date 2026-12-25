// Re-reads the official pages behind each scheme. Usage: npm run check-sources [-- scheme_id ...]
import { pool } from '../src/db.js';
import { allSchemes } from '../src/services/schemes.js';
import { checkScheme } from '../src/agents/research.js';

const only = process.argv.slice(2);
for (const s of await allSchemes()) {
  if (!s.sources?.length || (only.length && !only.includes(s.id))) continue;
  for (const r of await checkScheme(s)) console.log(`${r.status.padEnd(12)} ${s.id.padEnd(26)} ${r.url}${r.findings.missing.length ? `  not found: ${r.findings.missing.join(', ')}` : ''}`);
}
await pool.end();
