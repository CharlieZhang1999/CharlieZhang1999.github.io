import type { ECard } from './cards';
import { annualGift } from './annual-data';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const UNBOXED = 'secret-space-unboxed';

const unboxed = (): Set<string> => {
  try { return new Set(JSON.parse(localStorage.getItem(UNBOXED) ?? '[]') as string[]); } catch { return new Set(); }
};
export const markUnboxed = (id: string) => {
  try { localStorage.setItem(UNBOXED, JSON.stringify([...unboxed().add(id)])); } catch { /* ignore */ }
};

const fmtDate = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

/** A wrapped gift box: lid, ribbon and bow, drawn in SVG with the card's own colours. */
const gift = (c: Pick<ECard, 'wrap'>, i: number) => {
  const p = c.wrap?.paper ?? '#b4203c', r = c.wrap?.ribbon ?? '#f3d27a';
  return `
  <svg class="gift-svg" viewBox="0 0 200 200" aria-hidden="true" style="--p:${esc(p)};--r:${esc(r)};--d:${(i % 5) * 0.35}s">
    <ellipse cx="100" cy="186" rx="78" ry="9" fill="#000" opacity=".35"/>
    <g class="box">
      <path fill="${esc(p)}" d="M28 92h144v92H28z"/>
      <path fill="#000" opacity=".18" d="M28 92h144v10H28z"/>
      <path fill="#fff" opacity=".12" d="M28 92h22v92H28z"/>
      <path fill="${esc(r)}" d="M88 92h24v92H88z"/>
    </g>
    <g class="lid">
      <path fill="${esc(p)}" d="M20 70h160v26H20z"/>
      <path fill="#fff" opacity=".2" d="M20 70h160v6H20z"/>
      <path fill="${esc(r)}" d="M88 70h24v26H88z"/>
      <path fill="${esc(r)}" d="M100 70c-6-14-34-30-40-16s20 18 40 16zm0 0c6-14 34-30 40-16s-20 18-40 16z"/>
      <path fill="#000" opacity=".15" d="M100 70c-6-14-34-30-40-16 4 6 20 14 40 16zm0 0c6-14 34-30 40-16-4 6-20 14-40 16z"/>
      <circle cx="100" cy="68" r="7" fill="${esc(r)}"/>
    </g>
  </svg>`;
};

/** The shelf: e-cards and the annual recap use the same wrapped-gift presentation. */
export function renderInbox(root: HTMLElement, cards: ECard[], opts: { onLock: () => void }): void {
  const sorted = [...cards.map(card => ({ ...card, href: `#/card/${card.id}` })), { ...annualGift, href: '#/annual' }]
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const seen = unboxed();
  const n = sorted.length;
  root.innerHTML = `
    <div class="shelf">
      <div class="snowfall" aria-hidden="true">${Array.from({ length: 40 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--t:${8 + (i * 7) % 9}s;--s:${0.5 + (i % 4) * 0.25};--k:${((i * 53) % 100) / 100}"></i>`).join('')}</div>
      <header class="shelf-head">
        <p class="kicker">Secret Space</p>
        <h1>${n === 1 ? 'One gift, kept for you' : `${n} gifts, kept for you`}</h1>
        <p class="lead">${n === 1 ? 'Tap it to unbox.' : 'Unbox them one at a time. They stay here, so you can come back any time.'}</p>
      </header>
      <ul class="gifts">
        ${sorted.map((c, i) => `
        <li>
          <a class="gift ${seen.has(c.id) ? 'opened' : ''}" href="${esc(c.href)}" data-gift="${esc(c.id)}">
            ${gift(c, i)}
            <span class="tag">
              <b>${esc(c.subject)}</b>
              <span>${fmtDate(c.date)} · from ${esc(c.from)}</span>
              <em>${seen.has(c.id) ? 'Open again' : 'Unbox'}</em>
            </span>
          </a>
        </li>`).join('')}
      </ul>
      <footer class="shelf-foot">
        <button id="lock" type="button">Lock the space</button>
      </footer>
    </div>`;
  root.querySelector('#lock')!.addEventListener('click', opts.onLock);
  const annualBox = root.querySelector<HTMLAnchorElement>(`[data-gift="${annualGift.id}"]`)!;
  let opening = false;
  annualBox.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (opening) return;
    opening = true;
    annualBox.classList.add('unboxing');
    annualBox.setAttribute('aria-busy', 'true');
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 520;
    window.setTimeout(() => {
      if (root.contains(annualBox)) location.hash = annualBox.hash;
    }, delay);
  });
}
