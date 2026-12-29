import './recap.css';
import type { Recap } from '../cards';
import { Deck, MONTHS } from './deck';
import { keeper, moth, palette, scene, spots } from './art';
import { openVlog } from './vlog';
import { Chimes } from './chimes';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const CN = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
/** What the moth says after losing each month. */
const MOTH_SAYS = ['一月？还你就是了，我还有很多。', '哎，那盏灯笼我还没尝完。', '风把我的翅膀吹漏了。', '下雨天的味道……你拿走吧。', '酸的。难怪我一直没咽下去。', '好吵的夏天，别在我肚子里叫了。',
  '嗝。都是气泡。', '那颗星星明明是我先看见的。', '好香。真的不能留一点吗？', '我不怕南瓜。我只是退后一点。', '就剩最后一张了……', '原来被记得，是暖的。'];

/** The year in review as a card battle. Returns a cleanup function. */
export function renderRecap(root: HTMLElement, gift: Recap, opts: { onOpen?: () => void } = {}): () => void {
  const deck = new Deck(`secret-space-${gift.id}`, gift.year);
  const chimes = new Chimes();
  const timers = new Set<number>();
  const later = (ms: number, fn: () => void) => { const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

  root.innerHTML = `
    <div class="recap" lang="zh">
      <a class="back" href="#/">‹ Gifts</a>
      <button class="again" id="again" type="button">重新开始</button>
      <div class="moth" id="moth">
        ${moth()}
        ${spots.map(([x, y], m) => `<button class="spot" type="button" data-m="${m}" style="left:${x / 6}%;top:${y / 3.8}%;--c:${palette[m][2]}" disabled></button>`).join('')}
      </div>
      <div class="days"><p id="days-text" aria-live="polite"></p><div class="bar"><i id="bar"></i></div></div>
      <p class="says" id="says" aria-live="polite"></p>
      <div class="keeper" id="keeper">${keeper()}<b id="flame"></b></div>
      <p class="tip" id="tip" role="status"></p>
      <div class="hand" id="hand" role="group" aria-label="手牌">
        ${gift.months.map((c, m) => `
        <button class="mcard" type="button" data-m="${m}" style="--sky:${palette[m][0]};--dark:${palette[m][1]};--lit:${palette[m][2]}">
          <span class="cost"></span>
          <span class="mhead"><b>${CN[m]}</b></span>
          ${scene(m)}
          <span class="mname">${esc(c.name)}</span>
          <span class="mline">${esc(c.line)}</span>
          <span class="mrule">夺回 ${deck.days(m)} 天<br>${m < MONTHS - 1 ? `${CN[m + 1]}变为 0 费` : '点亮一整年'}</span>
        </button>`).join('')}
      </div>
      <section class="end" id="end" hidden>
        <h2>${esc(gift.ending)}</h2>
        <p>点翅膀上的光，可以重看任何一个月。</p>
      </section>
      <section class="intro" id="intro">
        <h1>${esc(gift.subject)}</h1>
        <p id="intro-text"></p>
        <button class="go" id="go" type="button"></button>
      </section>
    </div>`;

  const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const stage = root.querySelector<HTMLElement>('.recap')!;
  const hand = $('hand'), tip = $('tip'), says = $('says');
  const cards = [...hand.querySelectorAll<HTMLButtonElement>('.mcard')];
  const spotEls = [...root.querySelectorAll<HTMLButtonElement>('.spot')];
  let picked = Math.min(deck.played, MONTHS - 1);
  let busy = false;
  let closeVlog: (() => void) | null = null;

  /** Fan the remaining cards out. The picked one stands up in place, so it stays under the pointer that picked it. */
  const layout = () => {
    const live = cards.filter((_, m) => m >= deck.played);
    if (!live.length) return;
    const w = hand.clientWidth, cw = live[0].offsetWidth;
    const at = live.findIndex(c => +c.dataset.m! === picked);
    const n = live.length;
    const lean = w < 700 ? 4 : 9;
    const room = Math.max(0, w - cw - (w < 700 ? 36 : 16));
    const gap = n > 1 ? Math.min(cw * .8, room / (n - 1)) : 0;
    live.forEach((c, i) => {
      const t = n > 1 ? i - (n - 1) / 2 : 0;
      const spread = n > 1 ? t / ((n - 1) / 2) : 0;
      c.style.setProperty('--x', `${t * gap}px`);
      c.style.setProperty('--y', i === at ? '0px' : `${26 + spread * spread * 22}px`);
      c.style.setProperty('--r', i === at ? '0deg' : `${spread * lean}deg`);
      c.style.zIndex = String(i === at ? 50 : 20 - Math.abs(i - at));
      c.classList.toggle('picked', i === at);
      c.tabIndex = i === at ? 0 : -1;
    });
  };

  const update = () => {
    cards.forEach((c, m) => {
      const cost = deck.cost(m), ok = deck.playable(m);
      c.hidden = m < deck.played;
      c.classList.toggle('ready', ok);
      c.classList.remove('picked');
      c.querySelector('.cost')!.textContent = String(cost);
      c.setAttribute('aria-label', `${CN[m]}，${gift.months[m].name}，${cost} 费${ok ? '，可以打出' : ''}`);
    });
    spotEls.forEach((s, m) => {
      const lit = m < deck.played;
      s.classList.toggle('lit', lit);
      s.disabled = !lit;
      s.setAttribute('aria-label', lit ? `重看${CN[m]}` : `${CN[m]}，还没找回`);
      s.textContent = lit ? String(m + 1) : '';
    });
    $('flame').textContent = String(deck.flame);
    $('keeper').classList.toggle('spent', deck.flame === 0 && !deck.done);
    $('days-text').textContent = deck.done ? `${deck.total} 天，全部点亮` : `蚀忆蛾还藏着 ${deck.left} 天`;
    $('bar').style.width = `${(deck.left / deck.total) * 100}%`;
    stage.style.setProperty('--healed', String(deck.played / MONTHS));
    stage.classList.toggle('done', deck.done);
    $('end').hidden = !deck.done;
    $('again').hidden = deck.played === 0;
    layout();
  };

  const pick = (m: number) => {
    if (busy || m === picked || m < deck.played) return;
    picked = m;
    layout();
  };

  let tipTimer = 0;
  const say = (text: string) => {
    tip.textContent = text;
    tip.classList.add('on');
    clearTimeout(tipTimer);
    tipTimer = window.setTimeout(() => tip.classList.remove('on'), 3200);
  };

  const refuse = (m: number) => {
    const c = cards[m];
    c.classList.remove('no'); void c.offsetWidth; c.classList.add('no');
    say(`${CN[m]}要 ${deck.cost(m)} 点烛火，现在只有 ${deck.flame} 点。先打出${CN[deck.played]}。`);
    // bring the card that can be played back to the front
    later(1100, () => { if (!drag) pick(deck.played); });
  };

  const play = (m: number) => {
    if (busy) return;
    if (!deck.playable(m)) { refuse(m); return; }
    busy = true;
    picked = m;
    layout();
    const c = cards[m];
    c.classList.add('cast');
    tip.classList.remove('on');
    chimes.cast(m);
    later(480, () => {
      closeVlog = openVlog(stage, {
        heading: `${CN[m]} · ${gift.months[m].name}`, month: gift.months[m], art: scene(m), first: true,
        onClose: watched => {
          closeVlog = null;
          c.classList.remove('cast');
          if (!watched) { busy = false; layout(); c.focus({ preventScroll: true }); return; }
          deck.play(m);
          picked = Math.min(m + 1, MONTHS - 1);
          hit(m);
        },
      });
    });
  };

  const hit = (m: number) => {
    const el = $('moth');
    update();
    chimes.hit(m);
    spotEls[m].classList.add('new');
    el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt');
    const f = document.createElement('span');
    f.className = 'lost';
    f.textContent = `+${deck.days(m)} 天`;
    f.style.left = spotEls[m].style.left;
    f.style.top = spotEls[m].style.top;
    el.append(f);
    says.textContent = MOTH_SAYS[m];
    later(1500, () => { f.remove(); spotEls[m].classList.remove('new'); });
    if (deck.done) chimes.finale();
    busy = false;
    (deck.done ? spotEls[0] : cards[picked]).focus({ preventScroll: true });
  };

  // Tap a card to raise it, tap the raised one to play it, or drag any card upwards.
  // Sliding sideways leafs through the hand, which is how to reach the narrow strips on a phone.
  let drag: { m: number; x: number; y: number; moved: boolean; wasPicked: boolean; id: number } | null = null;
  const release = () => {
    if (!drag) return;
    const c = cards[drag.m];
    c.classList.remove('dragging');
    c.style.removeProperty('--dx'); c.style.removeProperty('--dy');
    drag = null;
  };
  hand.addEventListener('pointerdown', e => {
    const c = (e.target as Element).closest<HTMLElement>('.mcard');
    if (!c || busy || e.button !== 0) return;
    const m = +c.dataset.m!;
    drag = { m, x: e.clientX, y: e.clientY, moved: false, wasPicked: m === picked, id: e.pointerId };
    c.setPointerCapture(e.pointerId);
    pick(m);
  });
  hand.addEventListener('pointermove', e => {
    if (!drag) {
      if (e.pointerType === 'mouse') { const c = (e.target as Element).closest<HTMLElement>('.mcard'); if (c) pick(+c.dataset.m!); }
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (dy > -12) {
        if (Math.abs(dx) < 10) return;
        const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.mcard');
        if (over && +over.dataset.m! !== drag.m) {
          drag.m = +over.dataset.m!;
          drag.wasPicked = false;
          pick(drag.m);
          over.setPointerCapture(e.pointerId);
        }
        drag.x = e.clientX;
        return;
      }
      drag.moved = true;
    }
    const c = cards[drag.m];
    c.classList.add('dragging');
    c.style.setProperty('--dx', `${dx}px`);
    c.style.setProperty('--dy', `${dy}px`);
  });
  hand.addEventListener('pointerup', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const { m, moved, wasPicked, y } = drag;
    const up = y - e.clientY;
    release();
    if (moved ? up > 90 : wasPicked) play(m);
  });
  hand.addEventListener('pointercancel', release);
  hand.addEventListener('keydown', e => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (step) {
      e.preventDefault();
      pick(Math.max(deck.played, Math.min(MONTHS - 1, picked + step)));
      cards[picked].focus({ preventScroll: true });
    } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(picked); }
  });

  spotEls.forEach((s, m) => s.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    closeVlog = openVlog(stage, {
      heading: `${CN[m]} · ${gift.months[m].name}`, month: gift.months[m], art: scene(m), first: false,
      onClose: () => { closeVlog = null; busy = false; s.focus({ preventScroll: true }); },
    });
  }));

  const intro = $('intro');
  const setIntro = () => {
    $('intro-text').textContent = deck.done
      ? '这一年已经全部找回来了。'
      : `一只蚀忆蛾吞掉了 ${gift.year} 年的 ${deck.total} 天。你只有一点烛火，从一月开始，把它们一张一张打回来。`;
    $('go').textContent = deck.done ? '回去看看' : deck.played ? `继续，从${CN[deck.played]}开始` : '点亮灯笼';
  };
  $('go').addEventListener('click', () => {
    opts.onOpen?.();
    chimes.wake();
    intro.classList.add('gone');
    intro.inert = true;
    if (!deck.done) {
      cards[picked].focus({ preventScroll: true });
      say(`再点一次${CN[deck.played]}，或者把它往上拖，就能打出去。`);
    }
  });
  $('again').addEventListener('click', () => {
    if (busy) return;
    deck.reset();
    picked = 0;
    says.textContent = '';
    update();
    setIntro();
    intro.classList.remove('gone');
    intro.inert = false;
    $('go').focus();
  });

  const resize = new ResizeObserver(layout);
  resize.observe(hand);
  setIntro();
  update();

  return () => {
    timers.forEach(clearTimeout);
    clearTimeout(tipTimer);
    resize.disconnect();
    closeVlog?.();
    chimes.close();
    root.innerHTML = '';
  };
}
