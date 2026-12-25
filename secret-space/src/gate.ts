/**
 * Password gate. The site is static, so this only keeps the space out of casual view:
 * the page compares a SHA-256 of what is typed with the hash below and remembers a pass for the tab.
 * To change the password: `echo -n newpassword | shasum -a 256` and paste the hash here.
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
  try { sessionStorage.setItem(KEY, HASH); } catch { /* private mode: the pass lasts for this page only */ }
  return true;
}

export function lock(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
}

/** Render the lock screen into `root` and resolve once the right password is entered. */
export function renderGate(root: HTMLElement): Promise<void> {
  return new Promise(resolve => {
    root.innerHTML = `
      <section class="gate">
        <form class="gate-box" id="gate-form" autocomplete="off">
          <div class="gate-logo" aria-hidden="true">✦</div>
          <h1>Secret Space</h1>
          <p>Enter the password to continue</p>
          <label class="gate-field">
            <span>Password</span>
            <input id="gate-pw" type="password" inputmode="numeric" autocomplete="off" required autofocus>
          </label>
          <p class="gate-err" id="gate-err" role="alert" hidden>That's not it. Try again.</p>
          <button class="gate-btn" type="submit">Next</button>
        </form>
      </section>`;
    const form = root.querySelector<HTMLFormElement>('#gate-form')!;
    const input = root.querySelector<HTMLInputElement>('#gate-pw')!;
    const err = root.querySelector<HTMLElement>('#gate-err')!;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (await tryUnlock(input.value)) { resolve(); return; }
      err.hidden = false;
      input.value = '';
      input.focus();
      form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    });
  });
}
