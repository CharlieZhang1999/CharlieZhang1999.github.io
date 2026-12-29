import './style.css';
import { cards } from './cards';
import { isUnlocked, lock, renderGate } from './gate';
import { renderInbox, markUnboxed } from './inbox';
import { renderCard } from './card';
import { renderRecap } from './recap/recap';

const root = document.getElementById('app')!;
let cleanup: (() => void) | null = null;

async function route(): Promise<void> {
  cleanup?.();
  cleanup = null;
  if (!isUnlocked()) {
    await renderGate(root);
  }
  const hash = location.hash || '#/';
  const m = hash.match(/^#\/card\/([\w-]+)/);
  const card = m && cards.find(c => c.id === m[1]);
  if (card) {
    document.title = `${card.subject} · Secret Space`;
    const onOpen = () => markUnboxed(card.id);
    cleanup = card.kind === 'recap'
      ? renderRecap(root, card, { onOpen })
      : renderCard(root, card, { openNow: new URLSearchParams(location.search).has('open'), onOpen });
  } else {
    document.title = 'Secret Space';
    if (m) location.hash = '#/';
    renderInbox(root, cards, { onLock: () => { lock(); void route(); } });
  }
}

window.addEventListener('hashchange', () => void route());
void route();
