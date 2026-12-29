// Encrypt every file under private/photos/ and private/videos/ into public/ as <name>.enc (AES-256-GCM,
// key from PBKDF2-SHA256 of the password; same parameters as src/crypto.ts).
// Usage: PASSWORD=… node scripts/encrypt-photos.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { webcrypto as crypto } from 'node:crypto';

const SALT = 'secret-space-v1', ROUNDS = 600_000;
const password = process.env.PASSWORD;
if (!password) { console.error('Set PASSWORD=… (the Secret Space password)'); process.exit(1); }

const enc = new TextEncoder();
const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode(SALT), iterations: ROUNDS, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);

const walk = dir => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
// GitHub refuses files over 100 MB and warns over 50 MB; the page also has to download the whole file before it plays.
const MAX_MB = 95, WARN_MB = 45;
let count = 0, tooBig = 0;
for (const [kind, types] of [['photos', /\.(jpe?g|png|webp|svg)$/i], ['videos', /\.(mp4|webm)$/i]]) {
  const src = join('private', kind), out = join('public', kind);
  if (!existsSync(src)) continue;
  for (const file of walk(src)) {
    if (!types.test(file)) { if (!file.endsWith('.DS_Store')) console.warn('skipped (type not supported):', file); continue; }
    const mb = statSync(file).size / 1e6;
    if (mb > MAX_MB) { console.error(`too big for GitHub (${mb.toFixed(0)} MB), compress it first:`, file); tooBig++; continue; }
    if (mb > WARN_MB) console.warn(`${mb.toFixed(0)} MB will be slow to open on a phone:`, file);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, readFileSync(file)));
    const target = join(out, relative(src, file)) + '.enc';
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, Buffer.concat([iv, body]));
    count++;
    console.log(file, '->', target);
  }
}
console.log(count, 'file(s) encrypted. Commit public/; private/ stays out of git.');
if (tooBig) process.exit(1);
