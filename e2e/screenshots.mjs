// Phone, Hindi and comparison pictures for the README. demo.mjs (with SHOTS) makes the others.
//   node e2e/screenshots.mjs     (BASE_URL, default http://localhost:8000; demo mode must be on)
import { createRequire } from 'node:module';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8000';
const OUT = process.env.SHOTS || path.join(import.meta.dirname, '../docs/screenshots');
const browser = await chromium.launch();

async function visitor(lang, viewport) {
  const page = await (await browser.newContext({ viewport, deviceScaleFactor: 2, locale: lang === 'hi' ? 'hi-IN' : 'en-IN' })).newPage();
  const api = (url, body) => page.evaluate(async ([u, b]) => (await fetch(`/api${u}`, { method: 'POST', headers: { 'X-Requested-With': 'loksathi', 'content-type': 'application/json' }, body: JSON.stringify(b) })).json(), [url, body]);
  const shot = async (url, name) => { if (url) await page.goto(BASE + url, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: path.join(OUT, `${name}.png`) }); };
  await page.goto(BASE);
  await page.locator(`.top .lang [lang=${lang}]`).click();
  return { page, api, shot };
}

const phone = { width: 390, height: 844 };
const desk = { width: 1280, height: 860 };
const hi = await visitor('hi', phone);
await hi.shot('/', 'mobile-home');
await hi.api('/auth/demo', { language: 'hi' });
const app = await hi.api('/applications', { scheme_id: 'pmusp_csss' });
await hi.shot('/', 'mobile-dashboard');
await hi.shot('/schemes/br_pms_bcebc', 'mobile-scheme');
await hi.shot(`/prepare/${app.id}`, 'mobile-prepare');
const en = await visitor('en', desk);
await en.shot('/', 'home');
await en.api('/auth/demo', { language: 'en' });
await en.shot('/compare?ids=br_pms_bcebc,pmusp_csss,br_student_credit_card', 'compare');
const r = await en.api('/rejections', { text: 'Rejected: family income exceeds the limit', scheme_id: 'br_pms_bcebc', language: 'en' });
await en.shot(`/rejection/${r.id}`, 'rejection');
await browser.close();
