import { config, assertConfig } from './config.js';
import { pool } from './db.js';
import { createApp } from './app.js';

try { assertConfig(); } catch (err) { console.error(err.message); process.exit(1); }
const server = createApp().listen(config.port, () => {
  console.log(`LOKSATHI running on http://localhost:${config.port}`);
  if (!config.encryptionKey) console.warn('DOCUMENT_ENCRYPTION_KEY is not set: uploaded files are stored unencrypted (development only).');
  if (!config.geminiKey) console.warn('GEMINI_API_KEY is not set: using local OCR and built-in language rules only.');
});
const stop = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
