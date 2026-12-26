import type { ECard } from './cards';
import { createStage, type Stage } from './scene/stage';
import { createViewer } from './ui/viewer';
import { MusicBox } from './ui/music';
import { PHOTO_BASE } from './crypto';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const base = PHOTO_BASE;

/** Full-screen e-card: sealed envelope, then the 3D tree with the letter. Returns a cleanup function. */
export function renderCard(root: HTMLElement, card: ECard, opts: { openNow?: boolean; onOpen?: () => void } = {}): () => void {
  root.innerHTML = `
    <div class="ecard">
      <canvas id="scene" aria-hidden="true"></canvas>
      <a class="back" href="#/" aria-label="Back to the gifts">‹ Gifts</a>
      <main id="card" hidden>
        <h1 id="title">${esc(card.title)}</h1>
        <section id="letter" aria-label="Letter"${card.lang ? ` lang="${esc(card.lang)}"` : ''}>${card.letter.map((l, i) => `<p style="--i:${i * 0.7 + 1}">${esc(l)}</p>`).join('')}</section>
        <nav id="tools" aria-label="Card controls" style="--i:${card.letter.length * 0.7 + 1.5}">
          <button id="music" aria-pressed="false">Play music</button>
          <button id="snow" aria-pressed="true">Snow on</button>
          <span id="hint">Drag to spin the tree · tap a photo</span>
        </nav>
      </main>
      <section id="cover">
        <h2 id="to"${card.lang ? ` lang="${esc(card.lang)}"` : ''}>To ${esc(card.to)}</h2>
        <div id="env">
          <div class="env-back"></div>
          <div id="note">${esc(card.title)}</div>
          <svg class="pocket" viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true">
            <path fill="#d3677d" d="M0 0 52 36 0 64zM100 0 48 36l52 28z"/>
            <path fill="#b9485f" d="M0 64 46 31q4-3 8 0l46 33z"/>
            <path fill="#e58a99" d="M0 64 46 31q4-3 8 0l46 33-46-32q-4-3-8 0z"/>
          </svg>
          <svg id="flap" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
            <path fill="#a43a52" d="M0 0h100L54 38q-4 3-8 0z"/>
            <path fill="#dd7a8c" d="M0 0h100L54 36q-4 3-8 0z"/>
          </svg>
          <button id="seal" aria-label="Open the card">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path fill="#5d0d20" d="M52 6c14-2 20 6 29 13s15 17 13 31-2 22-13 31-19 14-32 13-23-3-32-13S4 63 6 49s4-24 14-32S39 8 52 6z"/>
              <path fill="#a81f39" d="M51 4c14-2 20 6 28 13s14 17 12 30-2 21-12 30-18 13-31 12-22-3-31-12S5 60 7 47s4-23 13-31S38 6 51 4z"/>
              <circle cx="49" cy="47" r="31" fill="#8c152d"/>
              <path fill="none" stroke="#c9405a" stroke-width="2" d="M20 57a31 31 0 0 0 59-1"/>
              <path fill="#d9566e" d="M49 23 61 39h-6l10 13h-7l10 13H53v7h-8v-7H30l10-13h-7l10-13h-6z"/>
            </svg>
          </button>
        </div>
        <p>Press the seal to open</p>
      </section>
      <dialog id="viewer" aria-label="Photo">
        <figure class="polaroid"><img id="big" alt=""><figcaption id="caption"></figcaption></figure>
        <nav><button id="prev">Previous</button><button id="close">Close</button><button id="next">Next</button></nav>
      </dialog>
    </div>`;

  const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const ecard = root.querySelector<HTMLElement>('.ecard')!;
  const viewer = createViewer(card.photos, base, root);
  const music = new MusicBox();
  const musicBtn = $<HTMLButtonElement>('music');
  const setMusicLabel = () => {
    musicBtn.textContent = music.playing ? 'Pause music' : 'Play music';
    musicBtn.setAttribute('aria-pressed', String(music.playing));
  };
  musicBtn.addEventListener('click', () => { music.toggle(); setMusicLabel(); });
  if (!music.supported) musicBtn.hidden = true;

  let stage: Stage | null = null;
  const stagePromise = createStage($<HTMLCanvasElement>('scene'), card.photos, base).then(s => (stage = s)).catch(err => {
    console.error(err);
    ecard.classList.add('no-webgl');
    return null;
  });

  let snowOn = true;
  const snowBtn = $<HTMLButtonElement>('snow');
  snowBtn.addEventListener('click', async () => {
    snowOn = !snowOn;
    snowBtn.textContent = snowOn ? 'Snow on' : 'Snow off';
    snowBtn.setAttribute('aria-pressed', String(snowOn));
    (await stagePromise)?.setSnow(snowOn);
  });

  let opened = false;
  const open = async (instant: boolean) => {
    if (opened) return;
    opened = true;
    ecard.classList.add('open');
    opts.onOpen?.();
    $('cover').inert = true;
    $('card').hidden = false;
    if (card.music && !instant) { music.play(); setMusicLabel(); }
    const s = await stagePromise;
    if (!s) return;
    setTimeout(() => s.setReveal(1), instant ? 0 : 900);
    s.onPhotoClick(i => viewer.show(i));
  };
  $('seal').addEventListener('click', () => open(false));
  if (opts.openNow) void open(true);

  return () => { music.pause(); stage?.dispose(); root.innerHTML = ''; };
}
