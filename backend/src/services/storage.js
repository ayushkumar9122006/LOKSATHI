import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

// Private files: random names, outside the web root, AES-256-GCM when a key is configured.
const dir = () => path.join(config.dataDir, 'documents');
const key = () => (config.encryptionKey ? Buffer.from(config.encryptionKey, 'hex') : null);
const resolve = ref => {
  if (!/^[0-9a-f-]{36}\.(enc|bin)$/.test(ref)) throw new Error('bad file ref');
  return path.join(dir(), ref);
};

export async function saveFile(buffer) {
  await fs.mkdir(dir(), { recursive: true, mode: 0o700 });
  const k = key();
  const ref = `${crypto.randomUUID()}.${k ? 'enc' : 'bin'}`;
  let out = buffer;
  if (k) {
    const iv = crypto.randomBytes(12);
    const c = crypto.createCipheriv('aes-256-gcm', k, iv);
    const body = Buffer.concat([c.update(buffer), c.final()]);
    out = Buffer.concat([iv, c.getAuthTag(), body]);
  }
  await fs.writeFile(resolve(ref), out, { mode: 0o600 });
  return ref;
}
export async function readFile(ref) {
  const raw = await fs.readFile(resolve(ref));
  if (!ref.endsWith('.enc')) return raw;
  const d = crypto.createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]);
}
export const deleteFile = async ref => { if (ref) await fs.rm(resolve(ref), { force: true }); };
