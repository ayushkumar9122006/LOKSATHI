// Embeds src/engine/eligibility.js into the n8n Matcher so Telegram and web run one engine.
// `npm run sync-engine -- --check` only verifies.
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../src/config.js';

const file = path.join(ROOT, 'n8n_workflows/Haq_3_Matcher.json');
const RE = /(\/\/ >>> ENGINE[^\n]*\n)[\s\S]*?(\/\/ <<< ENGINE)/;
const source = (await fs.readFile(path.join(ROOT, 'backend/src/engine/eligibility.js'), 'utf8')).replace(/^export \{[^}]*\};\n?/m, '');
const raw = await fs.readFile(file, 'utf8');
const wf = JSON.parse(raw);
const node = wf.nodes.find(n => n.name === 'Eligibility Engine');
node.parameters.jsCode = node.parameters.jsCode.replace(RE, (_, a, b) => `${a}${source}${b}`);
const next = `${JSON.stringify(wf, null, 2)}\n`;
if (next === raw) console.log('n8n Matcher already has the current engine.');
else if (process.argv.includes('--check')) { console.error('n8n Matcher engine is out of date. Run: npm run sync-engine'); process.exitCode = 1; } else { await fs.writeFile(file, next); console.log('n8n Matcher updated.'); }
