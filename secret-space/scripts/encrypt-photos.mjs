// Encrypt every file under private/photos/ into public/photos/ as <name>.enc (AES-256-GCM,
// key from PBKDF2-SHA256 of the password; same parameters as src/crypto.ts).
// Usage: PASSWORD=… node scripts/encrypt-photos.mjs
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { webcrypto as crypto } from 'node:crypto';

const SALT = 'secret-space-v1', ROUNDS = 600_000;
const password = process.env.PASSWORD;
if (!password) { console.error('Set PASSWORD=… (the Secret Space password)'); process.exit(1); }

const enc = new TextEncoder();
const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode(SALT), iterations: ROUNDS, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);

const walk = dir => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const src = 'private/photos', out = 'public/photos';
let count = 0;
for (const file of walk(src)) {
  if (/\.(jpe?g|png|webp|svg)$/i.test(file) === false) continue;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, readFileSync(file)));
  const target = join(out, relative(src, file)) + '.enc';
  mkdirSync(join(target, '..'), { recursive: true });
  writeFileSync(target, Buffer.concat([Buffer.from(iv), Buffer.from(body)]));
  count++;
  console.log(file, '->', target);
}
console.log(count, 'file(s) encrypted. Commit public/photos; private/photos stays out of git.');
