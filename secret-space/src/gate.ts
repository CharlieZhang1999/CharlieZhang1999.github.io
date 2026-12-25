import { deriveKey, forgetKey, rememberKey } from './crypto';

/**
 * Password gate. The page compares a SHA-256 of what is typed with the hash below, then derives
 * the photo decryption key from the same password (see crypto.ts) and remembers both for the tab.
 * To change the password: `echo -n newpassword | shasum -a 256`, paste the hash here, and
 * re-run `PASSWORD=newpassword npm run encrypt-photos`.
 */
const HASH = 'bb1ee9897f86a9c27893fd137cfb0ee2b5558de576eba0595ac85ce522a90ea5';
const KEY = 'secret-space-unlocked';

export function isUnlocked(): boolean {
  try { return sessionStorage.getItem(KEY) === HASH; } catch { return false; }
}

export async function tryUnlock(password: string): Promise<boolean> {
  const data = new TextEncoder().encode(password.trim());
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  if (hex !== HASH) return false;
  await rememberKey(await deriveKey(password.trim()));
  try { sessionStorage.setItem(KEY, HASH); } catch { /* private mode: the pass lasts for this page only */ }
  return true;
}

export function lock(): void {
  forgetKey();
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}

/** Render the lock screen into `root` and resolve once the right password is entered. */
export function renderGate(root: HTMLElement): Promise<void> {
  return new Promise(resolve => {
    root.innerHTML = `
      <section class="gate">
        <form class="gate-box" id="gate-form" autocomplete="off">
          <svg class="gate-logo" viewBox="0 0 96 96" aria-hidden="true">
            <path fill="#b4203c" d="M14 44h68v40H14z"/><path fill="#f3d27a" d="M42 44h12v40H42z"/>
            <path fill="#c92a46" d="M10 34h76v14H10z"/><path fill="#f3d27a" d="M42 34h12v14H42z"/>
            <path fill="#f3d27a" d="M48 34c-4-10-22-20-26-10s12 12 26 10zm0 0c4-10 22-20 26-10s-12 12-26 10z"/>
            <rect x="36" y="56" width="24" height="18" rx="4" fill="#3a1a10"/><path fill="none" stroke="#3a1a10" stroke-width="4" d="M41 56v-5a7 7 0 0 1 14 0v5"/>
          </svg>
          <h1>Secret Space</h1>
          <p>It's locked. You know the numbers.</p>
          <label class="gate-field">
            <span>Password</span>
            <input id="gate-pw" type="password" inputmode="numeric" autocomplete="off" required autofocus>
          </label>
          <p class="gate-err" id="gate-err" role="alert" hidden>That's not it. Try again.</p>
          <button class="gate-btn" type="submit" id="gate-go">Next</button>
        </form>
      </section>`;
    const form = root.querySelector<HTMLFormElement>('#gate-form')!;
    const input = root.querySelector<HTMLInputElement>('#gate-pw')!;
    const err = root.querySelector<HTMLElement>('#gate-err')!;
    const go = root.querySelector<HTMLButtonElement>('#gate-go')!;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      go.disabled = true; go.textContent = 'Opening…';
      const ok = await tryUnlock(input.value);
      go.disabled = false; go.textContent = 'Next';
      if (ok) { resolve(); return; }
      err.hidden = false;
      input.value = '';
      input.focus();
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    });
  });
}
