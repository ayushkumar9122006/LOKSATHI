import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const env = process.env;
const production = env.NODE_ENV === 'production';

export const config = {
  production,
  port: Number(env.PORT || 8000),
  databaseUrl: env.DATABASE_URL || '',
  databaseSsl: env.DATABASE_SSL === 'true',
  dataDir: path.resolve(env.DATA_DIR || path.join(ROOT, 'backend/data')),
  encryptionKey: env.DOCUMENT_ENCRYPTION_KEY || '',
  pdfServiceUrl: (env.PDF_SERVICE_URL || 'http://localhost:3200').replace(/\/$/, ''),
  geminiKey: env.GEMINI_API_KEY || '',
  geminiModel: env.GEMINI_MODEL || 'gemini-3.5-flash',
  demoEnabled: env.ENABLE_DEMO === 'true',
  trustProxy: Number(env.TRUST_PROXY || 0),
  rateLimit: env.DISABLE_RATE_LIMIT !== 'true' || production,
  cookieSecure: env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : production,
  maxUploadBytes: 8 * 1024 * 1024,
  sessionDays: 14,
  frontendDist: path.join(ROOT, 'frontend/dist'),
};

export function assertConfig() {
  const problems = [];
  if (!config.databaseUrl) problems.push('DATABASE_URL is required.');
  if (config.encryptionKey && Buffer.from(config.encryptionKey, 'hex').length !== 32) problems.push('DOCUMENT_ENCRYPTION_KEY must be 64 hex characters (openssl rand -hex 32).');
  if (production && !config.encryptionKey) problems.push('DOCUMENT_ENCRYPTION_KEY is required in production.');
  if (problems.length) throw new Error(`Configuration error:\n- ${problems.join('\n- ')}\nSee backend/.env.example.`);
}
