import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { config } from '../config.js';
import { badRequest } from '../http.js';

const require = createRequire(import.meta.url);
const MAX_PAGES = 4;
const OCR_TIMEOUT = 60000;

// Trust the bytes, not the file name or the browser's content type.
export function sniff(buf) {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  return null;
}

let langDir;
async function languages() {
  if (langDir) return langDir;
  const out = path.join(config.dataDir, 'tessdata');
  await fs.mkdir(out, { recursive: true });
  for (const l of ['eng', 'hin']) {
    const src = path.join(path.dirname(require.resolve(`@tesseract.js-data/${l}/package.json`)), '4.0.0_best_int', `${l}.traineddata.gz`);
    await fs.copyFile(src, path.join(out, `${l}.traineddata.gz`));
  }
  return (langDir = out);
}

// One OCR job at a time: it is CPU-heavy and must not starve the API.
let queue = Promise.resolve();
const inQueue = fn => { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; };

const recognise = images => inQueue(async () => {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(['eng', 'hin'], 1, { langPath: await languages(), gzip: true, cacheMethod: 'none', errorHandler: () => {} });
  let timer;
  try {
    const run = (async () => {
      const pages = [];
      for (const img of images) { const { data } = await worker.recognize(img); pages.push({ text: data.text, confidence: data.confidence / 100 }); }
      return pages;
    })();
    run.catch(() => {});
    return await Promise.race([run, new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('ocr_timeout')), OCR_TIMEOUT); })]);
  } finally {
    clearTimeout(timer);
    await worker.terminate();
  }
});

async function readPdf(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, verbosity: 0 });
  let doc;
  try { doc = await task.promise; } catch (err) {
    if (err?.name === 'PasswordException') throw badRequest('This PDF has a password. Please remove it and upload again.', 'इस PDF पर पासवर्ड है। पासवर्ड हटाकर फिर अपलोड करें।');
    throw badRequest('This PDF could not be opened. It may be damaged.', 'यह PDF नहीं खुला। शायद ख़राब है।');
  }
  try {
    const pages = Math.min(doc.numPages, MAX_PAGES);
    let text = '';
    for (let i = 1; i <= pages; i++) {
      const { items } = await (await doc.getPage(i)).getTextContent();
      text += items.map(t => t.str + (t.hasEOL ? '\n' : ' ')).join('') + '\n';
    }
    if (text.replace(/\s/g, '').length > 40) return { text, images: null };
    const images = [];
    for (let i = 1; i <= pages; i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(2, 2200 / Math.max(base.width, base.height)) });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      await page.render({ canvasContext: canvas.getContext('2d'), canvas, viewport }).promise;
      images.push(canvas.toBuffer('image/png'));
    }
    return { text: null, images };
  } finally { await task.destroy(); }
}

const W = {
  small: { code: 'small_image', en: 'The photo is small. Take a closer, clearer photo if the text looks wrong.', hi: 'फ़ोटो छोटी है। अगर जानकारी ग़लत दिखे तो पास से साफ़ फ़ोटो लें।' },
  low: { code: 'low_confidence', en: 'The text was hard to read. Check every value below.', hi: 'लिखावट पढ़ना मुश्किल था। नीचे हर जानकारी जाँचें।' },
  none: { code: 'no_text', en: 'We could not read any text. Please enter the details yourself.', hi: 'हम कुछ पढ़ नहीं पाए। कृपया जानकारी ख़ुद भरें।' },
};

export async function extractText(buffer, mime) {
  const warnings = [];
  let images;
  if (mime === 'application/pdf') {
    const pdf = await readPdf(buffer);
    if (pdf.text) return { text: pdf.text, confidence: 0.95, method: 'pdf_text', warnings };
    images = pdf.images;
  } else {
    let img;
    try { img = await loadImage(buffer); } catch { throw badRequest('This image could not be opened. It may be damaged.', 'यह फ़ोटो नहीं खुली। शायद ख़राब है।'); }
    if (img.width * img.height > 50e6) throw badRequest('This image is too large. Please upload a smaller one.', 'यह फ़ोटो बहुत बड़ी है। छोटी फ़ोटो डालें।');
    if (Math.max(img.width, img.height) < 700) warnings.push(W.small);
    const scale = Math.min(1, 2400 / Math.max(img.width, img.height));
    const canvas = createCanvas(Math.round(img.width * scale), Math.round(img.height * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    images = [canvas.toBuffer('image/png')];
  }
  let pages;
  try { pages = await recognise(images); } catch { return { text: '', confidence: 0, method: 'ocr_failed', warnings: [...warnings, W.none] }; }
  const text = pages.map(p => p.text).join('\n');
  const confidence = pages.reduce((a, p) => a + p.confidence, 0) / pages.length;
  if (text.replace(/\s/g, '').length < 10) return { text: '', confidence: 0, method: 'ocr', warnings: [...warnings, W.none] };
  if (confidence < 0.7) warnings.push(W.low);
  return { text, confidence, method: 'ocr', warnings };
}
