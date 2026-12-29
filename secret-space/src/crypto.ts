/**
 * Photos are stored in the repo encrypted (AES-256-GCM) with a key derived from the password
 * (PBKDF2-SHA256, 600 000 rounds, the fixed salt below). The gate derives the key once and keeps
 * it for the tab; the page decrypts each photo in memory. Nobody browsing the repo sees a picture.
 * The same parameters live in scripts/encrypt-photos.mjs. Keep them in sync.
 */
export const SALT = 'secret-space-v1';
export const ROUNDS = 600_000;
const KEY_STORE = 'secret-space-key';

/** Where photo paths from cards.ts resolve: Vite's own public/ in dev, the committed folder on the live site. */
export const PHOTO_BASE = import.meta.env.DEV ? import.meta.env.BASE_URL : '/secret-space/public/';

let key: CryptoKey | null = null;

export async function deriveKey(password: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const material = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: enc.encode(SALT), iterations: ROUNDS, hash: 'SHA-256' },
    material, { name: 'AES-GCM', length: 256 }, true, ['decrypt'],
  );
}

/** Keep the key for this tab so a reload does not ask for the password again. */
export async function rememberKey(k: CryptoKey): Promise<void> {
  key = k;
  try {
    const raw = await crypto.subtle.exportKey('raw', k);
    sessionStorage.setItem(KEY_STORE, btoa(String.fromCharCode(...new Uint8Array(raw))));
  } catch { /* private mode: lasts for this page only */ }
}

export async function restoreKey(): Promise<CryptoKey | null> {
  if (key) return key;
  try {
    const b64 = sessionStorage.getItem(KEY_STORE);
    if (!b64) return null;
    const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['decrypt']);
    return key;
  } catch { return null; }
}

export function forgetKey(): void {
  key = null;
  try { sessionStorage.removeItem(KEY_STORE); } catch { /* ignore */ }
}

const cache = new Map<string, Promise<string>>();

/**
 * Resolve a photo path to something an <img> can show. A plain image path is returned as is;
 * a `.enc` file is fetched, decrypted and returned as a blob: URL (cached for the page).
 */
export function photoUrl(url: string): Promise<string> {
  if (!url.endsWith('.enc')) return Promise.resolve(url);
  let p = cache.get(url);
  if (!p) {
    p = (async () => {
      const k = await restoreKey();
      if (!k) throw new Error('locked');
      const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
      const iv = buf.slice(0, 12), body = buf.slice(12);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, body);
      const type = url.replace(/\.enc$/, '').endsWith('.svg') ? 'image/svg+xml' : url.replace(/\.enc$/, '').endsWith('.png') ? 'image/png' : 'image/jpeg';
      return URL.createObjectURL(new Blob([plain], { type }));
    })();
    cache.set(url, p);
  }
  return p;
}

/**
 * Load a video as a blob: URL, decrypting it when it ends in `.enc`. Videos are large, so nothing is
 * cached here: the caller revokes the URL when it is done. `onProgress` gets 0..1 while downloading.
 */
export async function videoUrl(url: string, onProgress: (p: number) => void, signal: AbortSignal): Promise<string> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`video ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let got = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    if (total) onProgress(Math.min(1, got / total));
  }
  const file = new Blob(chunks);
  const type = /\.webm(\.enc)?$/i.test(url) ? 'video/webm' : 'video/mp4';
  if (!url.endsWith('.enc')) return URL.createObjectURL(new Blob([file], { type }));
  const k = await restoreKey();
  if (!k) throw new Error('locked');
  const buf = await file.arrayBuffer();
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(buf, 0, 12) }, k, new Uint8Array(buf, 12));
  signal.throwIfAborted();
  return URL.createObjectURL(new Blob([plain], { type }));
}
