import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';
import { query } from '../db.js';

// Re-checks the official pages already recorded for a scheme. It never edits eligibility
// rules: a mismatch is stored as "needs_review" for a person to look at.
const ALLOWED = /(^|\.)(gov\.in|nic\.in)$/;
const MAX_BYTES = 3 * 1024 * 1024;

export function officialUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443') || !ALLOWED.test(u.hostname)) return null;
  return u;
}
const privateIp = ip => {
  if (net.isIPv6(ip)) return /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i.test(ip);
  const [a, b] = ip.split('.').map(Number);
  return a === 10 || a === 127 || a === 0 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128);
};
async function assertPublic(host, lookup) {
  const addrs = await lookup(host, { all: true });
  if (!addrs.length || addrs.some(a => privateIp(a.address))) throw new Error('blocked address');
}

async function readCapped(res) {
  const chunks = []; let size = 0;
  for await (const c of res.body) { size += c.length; if (size > MAX_BYTES) break; chunks.push(c); }
  return Buffer.concat(chunks);
}
async function toText(buf, type) {
  if (type.includes('pdf') || buf.subarray(0, 5).toString('latin1') === '%PDF-') {
    const { extractText } = await import('../services/ocr.js');
    return { text: (await extractText(buf, 'application/pdf')).text, title: null };
  }
  const html = buf.toString('utf8');
  const title = /<title[^>]*>([^<]{1,200})/i.exec(html)?.[1]?.replace(/\s+/g, ' ').trim() || null;
  return { title, text: html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ') };
}

export async function fetchOfficial(raw, { fetchImpl = fetch, lookup = dns.lookup } = {}) {
  let url = officialUrl(raw);
  for (let hop = 0; hop < 4; hop++) {
    if (!url) throw new Error('not an official https address');
    await assertPublic(url.hostname, lookup);
    const res = await fetchImpl(url.href, { redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; scheme-source-check)' } });
    if (res.status >= 300 && res.status < 400) { url = officialUrl(new URL(res.headers.get('location') || '', url).href); continue; }
    if (!res.ok) throw new Error(`http ${res.status}`);
    const buf = await readCapped(res);
    return { ...(await toText(buf, res.headers.get('content-type') || '')), hash: crypto.createHash('sha256').update(buf).digest('hex') };
  }
  throw new Error('too many redirects');
}

const digits = s => s.replace(/(\d),(?=\d)/g, '$1');
export async function checkScheme(scheme, deps) {
  const results = [];
  const pages = [];
  for (const src of scheme.sources || []) {
    try { const page = await fetchOfficial(src.url, deps); pages.push(page.text); results.push({ url: src.url, title: page.title || src.title, hash: page.hash, reachable: true }); } catch (err) { results.push({ url: src.url, title: src.title, reachable: false, error: err.message.slice(0, 80) }); }
  }
  const all = digits(pages.join(' '));
  const expected = scheme.source_expectations || [];
  // Only a full read of every source can say a detail has gone.
  const missing = results.every(r => r.reachable) ? expected.filter(e => !new RegExp(e, 'i').test(all)) : [];
  const out = results.map(r => ({ url: r.url, title: r.title, hash: r.hash || null, status: !r.reachable ? 'unreachable' : missing.length ? 'needs_review' : expected.length ? 'matches' : 'read', findings: { expected: expected.length, missing, ...(r.error ? { error: r.error } : {}) } }));
  for (const r of out) await query('INSERT INTO scheme_source_checks (scheme_id, url, title, status, content_hash, findings) VALUES ($1,$2,$3,$4,$5,$6)', [scheme.id, r.url, r.title, r.status, r.hash, r.findings]);
  return out;
}
