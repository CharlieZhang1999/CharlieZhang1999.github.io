import type { ECard } from './cards';

const fmtDate = (iso: string) => {
  const d = new Date(iso + 'T12:00:00');
  const now = new Date();
  return d.getFullYear() === now.getFullYear()
    ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Gmail-like inbox listing every e-card. Clicking a row navigates to #/card/<id>. */
export function renderInbox(root: HTMLElement, cards: ECard[], opts: { onLock: () => void }): void {
  const sorted = [...cards].sort((a, b) => (a.date < b.date ? 1 : -1));
  const rows = (list: ECard[]) => list.length
    ? list.map(c => `
      <a class="row" href="#/card/${esc(c.id)}" data-id="${esc(c.id)}">
        <span class="row-star ${c.starred ? 'on' : ''}" aria-hidden="true">${c.starred ? '★' : '☆'}</span>
        <span class="row-from">${esc(c.from)}</span>
        <span class="row-text"><b>${esc(c.subject)}</b><span class="row-snip"> – ${esc(c.snippet)}</span></span>
        <span class="row-date">${fmtDate(c.date)}</span>
      </a>`).join('')
    : `<p class="empty">Nothing here yet.</p>`;

  root.innerHTML = `
    <div class="mail">
      <header class="mail-top">
        <button class="icon-btn menu" id="menu" aria-label="Menu">☰</button>
        <div class="brand"><span class="brand-mark" aria-hidden="true">✦</span> Secret Space</div>
        <form class="search" role="search" id="search-form"><input id="q" type="search" placeholder="Search cards" aria-label="Search cards"></form>
        <button class="icon-btn" id="lock" title="Lock">⎋</button>
      </header>
      <div class="mail-body">
        <nav class="side" aria-label="Folders">
          <div class="compose">✎ Compose</div>
          <a class="side-item on" href="#/"><i>▣</i> Inbox <span class="count">${sorted.length}</span></a>
          <a class="side-item" href="#/starred"><i>☆</i> Starred</a>
          <a class="side-item" href="#/"><i>⌛</i> Snoozed</a>
          <a class="side-item" href="#/"><i>➤</i> Sent</a>
          <a class="side-item" href="#/"><i>▤</i> Drafts</a>
        </nav>
        <section class="list" aria-label="Cards">
          <div class="tabs"><span class="tab on">Primary</span><span class="tab">Promotions</span><span class="tab">Social</span></div>
          <div id="rows">${rows(sorted)}</div>
          <p class="list-foot">${sorted.length} card${sorted.length === 1 ? '' : 's'} · tap one to open it</p>
        </section>
      </div>
    </div>`;

  const q = root.querySelector<HTMLInputElement>('#q')!;
  const rowsEl = root.querySelector<HTMLElement>('#rows')!;
  const filter = () => {
    const t = q.value.trim().toLowerCase();
    rowsEl.innerHTML = rows(sorted.filter(c => !t || [c.from, c.to, c.subject, c.snippet].join(' ').toLowerCase().includes(t)));
  };
  q.addEventListener('input', filter);
  root.querySelector('#search-form')!.addEventListener('submit', e => e.preventDefault());
  root.querySelector('#lock')!.addEventListener('click', opts.onLock);
  root.querySelector('#menu')!.addEventListener('click', () => root.querySelector('.mail')!.classList.toggle('side-open'));
  const starred = location.hash === '#/starred';
  if (starred) {
    rowsEl.innerHTML = rows(sorted.filter(c => c.starred));
    root.querySelectorAll('.side-item').forEach((a, i) => a.classList.toggle('on', i === 1));
  }
}
