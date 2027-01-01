// The full citizen journey, clicked through in a real browser against a running LOKSATHI.
//   ENABLE_DEMO=true on the server, PDF service running, then:
//   node e2e/demo.mjs            (BASE_URL, default http://localhost:8000; SHOTS=folder saves screenshots)
// Needs Playwright: npm i -g playwright && npx playwright install chromium
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8000';
const SHOTS = process.env.SHOTS;
const FIX = path.join(import.meta.dirname, '../backend/test/fixtures');
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, acceptDownloads: true });
const page = await ctx.newPage();
page.setDefaultTimeout(10000);
const problems = [];
page.on('pageerror', e => problems.push(e.message));
page.on('response', r => { if (r.status() >= 500) problems.push(`${r.status()} ${r.url()}`); });
const shot = async n => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${n}.png`) }); };
let n = 0;
const step = async (name, fn) => { await fn(); console.log(`ok ${++n} ${name}`); };
const btn = name => page.getByRole('button', { name, exact: true });
const link = name => page.getByRole('link', { name });
const heading = name => page.getByRole('heading', { name }).first().waitFor();

try {
  await step('landing page, English', async () => { await page.goto(BASE); await page.locator('.top .lang [lang=en]').click(); await heading('Find government help that fits you'); });
  await step('demo citizen', async () => { await btn('Try a demo').click(); await heading(/Namaste, Demo Citizen/); });
  await step('profile has clearly fictional data', async () => { await page.goto(`${BASE}/profile`); await page.getByText('Demo account.').waitFor(); assert.equal(await page.getByLabel('Full name').inputValue(), 'Demo Citizen'); });
  await step('search for a scholarship', async () => { await page.goto(`${BASE}/schemes`); await page.getByRole('searchbox').fill('central sector'); await link(/PM-USP Central Sector/).waitFor(); });
  await step('recommendations are explained', async () => { await btn('For you').click(); await page.getByText(/The match score orders this list/).waitFor(); await page.getByText('Why this?').first().click(); await shot('recommendations'); });
  await step('scheme details, conditions and official source', async () => { await link(/PM-USP Central Sector/).first().click(); await page.waitForURL(/schemes\/pmusp/); await btn('Start application').waitFor(); assert.match(await page.locator('main').innerText(), /gov\.in|Official/); await shot('scheme'); });
  await step('start an application', async () => { await btn('Start application').click(); await page.waitForURL(/prepare\/\d+/); });
  await step('it cannot be approved while documents are missing', async () => { await page.getByText('Before you can finish:').waitFor(); assert.equal(await btn('Finish preparation').count(), 0); });
  await step('upload an income certificate and see what was read', async () => {
    await page.goto(`${BASE}/documents`); await page.getByLabel('Which document?').selectOption({ label: 'Income certificate' });
    await page.locator('input[type=file]').setInputFiles(path.join(FIX, 'income_certificate.png'));
    await page.getByText(/A computer read these details/).waitFor({ timeout: 90000 });
    assert.equal(await page.getByLabel('Annual income (₹)').inputValue(), '200000'); await shot('document');
  });
  await step('correct a value and confirm', async () => { await page.getByLabel('Annual income (₹)').fill('190000'); await btn('I checked, details are correct').click(); await btn('Yes, update profile').click(); await btn('Yes, update profile').waitFor({ state: 'detached' }); });
  await step('mark the other papers as in hand; readiness reaches 100%', async () => {
    await page.goto(`${BASE}/prepare`); await link(/PM-USP/).first().click(); await page.waitForURL(/prepare\/\d+/); await btn('I have it').first().waitFor(); await shot('prepare');
    const more = page.locator('button:enabled', { hasText: /^I have it$/ });
    for (let i = 0; i < 12 && !(await btn('Finish preparation').count()); i++) { await more.first().or(btn('Finish preparation')).first().waitFor(); if (await more.count()) await more.first().click(); await page.waitForLoadState('networkidle'); }
  });
  await step('review and approve the preparation', async () => { await page.getByRole('checkbox').last().check(); await btn('Finish preparation').click(); await page.getByText(/Nothing has been sent to the government/).waitFor(); });
  await step('download the PDF checklist', async () => {
    const [d] = await Promise.all([page.waitForEvent('download'), btn('Download checklist (PDF)').click()]);
    const file = await d.path(); assert.equal(fs.readFileSync(file).subarray(0, 5).toString(), '%PDF-'); if (SHOTS) fs.copyFileSync(file, path.join(SHOTS, 'checklist.pdf'));
  });
  await step('record "submitted" only after confirming it was done personally', async () => {
    await page.goto(`${BASE}/applications`); await link(/PM-USP/).first().click(); await page.getByLabel('What happened?').selectOption({ label: 'Submitted' }).catch(async () => { throw new Error(`options: ${await page.getByLabel('What happened?').innerText()}`); });
    await btn('Save status').click(); await page.getByText(/Please confirm that you submitted this yourself/).waitFor();
    await page.getByLabel(/I submitted this myself/).check(); await btn('Save status').click(); await page.locator('.steps .now', { hasText: 'Submitted' }).waitFor(); await shot('tracking');
  });
  await step('dashboard shows the next actions', async () => { await page.goto(BASE); await page.getByText(/Check status/).first().waitFor(); await shot('dashboard'); });
  await step('assistant answers in Hindi', async () => {
    await page.locator('.top .lang [lang=hi]').click(); await page.goto(`${BASE}/assistant`);
    await page.locator('#m').fill('मैं बिहार से हूँ, 12वीं पास छात्र हूँ, परिवार की आय दो लाख है। मुझे कौन सी छात्रवृत्ति मिल सकती है?'); await btn('पूछें').click();
    await page.getByText(/विकल्प मिले/).waitFor(); await page.waitForTimeout(400); await shot('assistant');
  });
  await step('delete the demo account', async () => { await page.goto(`${BASE}/settings`); await btn('मेरा खाता हटाएँ').click(); await btn('सब कुछ हटाएँ').click(); await heading('आपके लिए सही सरकारी योजना खोजें'); });
  assert.deepEqual(problems, []);
  console.log(`All ${n} steps passed.`);
} catch (err) { console.error(`FAILED after step ${n}:`, err.message, problems); await page.screenshot({ path: path.join(process.env.TMPDIR || '/tmp', 'loksathi-e2e-failure.png') }); process.exitCode = 1; } finally { await browser.close(); }
