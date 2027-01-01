import { annual, type MonthCard } from './annual-data';
import { loadVlogSources, mountVlog, type VlogSource } from './annual-media';
import './annual.css';
import { annualAsset as asset } from './annual-assets';
import { annualLetter, envelope, letterPaper } from './annual-letter';

const typeNames = { attack: '攻击', skill: '技能', power: '能力' };
const rarityNames = { common: '普通', uncommon: '罕见', rare: '稀有' };
const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];

function cardFace(card: MonthCard, cost: number, index: number): string {
  return `<img class="card-frame" src="${asset(`frame-${card.colorless ? 'colorless-' : ''}${card.type}`)}" alt="">
    <img class="card-portrait" src="${asset(card.art)}" alt="">
    <img class="card-border" src="${asset(`border-${card.type}-${card.rarity}`)}" alt="">
    <img class="card-banner" src="${asset(`banner-${card.rarity}`)}" alt="">
    <b class="card-cost ${cost === 0 ? 'free' : ''}">${cost}</b><strong>${card.name}</strong>
    <span class="card-type">${typeNames[card.type]}</span>
    <span class="card-description">${card.description}</span>
    <span class="card-month">${monthNames[index]}</span>`;
}

export function renderAnnual(root: HTMLElement): () => void {
  // Each visit is a new run; remove checkpoints saved by older releases.
  let completed = 0;
  try { localStorage.removeItem(`secret-annual-${annual.year}`); } catch { /* Storage is optional. */ }
  let disposed = false;
  let selected: number | null = null;
  let active: number | null = null;
  let activeWasNew = false;
  let launching = false;
  let mediaCleanup: (() => void) | null = null;
  let localURL = '';
  let focusAfterPlayback = false;
  let suppressCardClick = false;
  let drag: { pointerId: number; x: number; y: number; index: number; button: HTMLButtonElement; ghost: HTMLElement | null; lastX: number } | null = null;
  const animations = new Set<Animation>();
  const abort = new AbortController();
  const videoSources = loadVlogSources(annual.year, abort.signal);
  const timers = new Set<number>();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const later = (callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => { timers.delete(timer); if (!disposed) callback(); }, delay);
    timers.add(timer);
  };
  root.innerHTML = `<main class="annual">
    <header class="annual-top">
      <a class="space-back" href="#/" aria-label="返回 Secret Space">‹</a>
      <div class="top-character"><img src="${asset('character_icon_fool')}" alt=""><b>愚者</b></div>
      <span class="top-stat hp"><img src="${asset('top_bar_heart')}" alt="生命">77 / 77</span>
      <span class="top-stat gold"><img src="${asset('top_bar_gold')}" alt="金币">199</span>
      <div class="top-potions" aria-label="三个空药水栏">${Array.from({ length: 3 }, () => `<img src="${asset('potion_placeholder')}" alt="">`).join('')}</div>
      <span class="top-act">${annual.year}　·　荣耀</span>
      <span class="top-stat floor"><img src="${asset('top_bar_floor')}" alt="层数">48</span>
      <button class="top-button deck-button" aria-label="查看牌组"><img src="${asset('top_bar_deck')}" alt=""><span>12</span></button>
      <button class="top-button settings-button" aria-label="游戏选项"><img src="${asset('top_bar_settings')}" alt=""></button>
    </header>
    <aside class="relic-bar" aria-label="遗物">
      <span tabindex="0" class="relic" data-tip="歌之弓"><img src="${asset('song_bow')}" alt="歌之弓"></span>
      <span tabindex="0" class="relic" data-tip="指挥棒"><img src="${asset('conductors_baton')}" alt="指挥棒"></span>
    </aside>
    <div class="annual-scene">
      <section class="combatant hero hero-lead"><div class="actor"><img src="${asset('fool-idle_loop')}" data-idle="${asset('fool-idle_loop')}" data-still="${asset('fool-still')}" alt="愚者 · zbs"></div><h2>zbs</h2><div class="life hero-life">77 / 77</div><div class="hero-status"><img src="${asset('arrow')}" alt="箭矢"><span class="melody cho"><img src="${asset('symbol_cho')}" alt="啾旋律"></span><span class="melody ki"><img src="${asset('symbol_ki')}" alt="叽旋律"></span></div></section>
      <section class="combatant hero hero-partner"><div class="actor"><img src="${asset('fool-idle_loop')}" data-idle="${asset('fool-idle_loop')}" data-still="${asset('fool-still')}" alt="愚者 · 你"></div><h2>你</h2><div class="life hero-life">77 / 77</div><div class="hero-status"><img src="${asset('arrow')}" alt="箭矢"><span class="melody cho"><img src="${asset('symbol_cho')}" alt="啾旋律"></span><span class="melody ki"><img src="${asset('symbol_ki')}" alt="叽旋律"></span></div></section>
      <button class="combatant queen" aria-label="选择女王为目标" aria-disabled="true"><span class="intent"><img src="${asset('intent_unknown')}" alt="未知意图"></span><span class="actor"><img src="${asset('queen-idle_loop')}" data-idle="${asset('queen-idle_loop')}" data-still="${asset('queen-still')}" alt="女王"></span><span class="creature-name">女王</span><span class="life queen-life"><i></i><span></span></span><span class="target-reticle" aria-hidden="true"></span></button>
      <div class="turn-banner" aria-hidden="true">你的回合</div>
      <div class="annual-hit" aria-hidden="true"></div>
      <svg class="targeting-line" aria-hidden="true"><defs><marker id="annual-arrow" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0 0 10 4 0 8 3 4Z" fill="#f6dc8a"/></marker></defs><path marker-end="url(#annual-arrow)"/></svg>
    </div>
    <section class="hand-zone">
      <div class="energy" aria-label="剩余能量">${[1,2,3,4,5].map(i => `<img src="${asset('orb_' + i)}" alt="">`).join('')}<b></b><span>/ 1</span></div>
      <div class="draw-pile" aria-label="抽牌堆，零张"><img src="${asset('draw_pile')}" alt=""><span>0</span></div>
      <div class="annual-hand" aria-label="手牌"></div>
      <button class="discard-pile" aria-label="查看弃牌堆"><img src="${asset('discard_pile')}" alt=""><span></span></button>
      <button class="end-turn" disabled>结束回合</button>
    </section>
    <footer class="annual-bottom"><span>非官方同人</span><span class="annual-progress" role="status" aria-live="polite"></span></footer>
    <dialog class="vlog-dialog" aria-label="月度影像"><span class="vlog-card-cost" aria-hidden="true"></span><header class="vlog-heading"><div class="vlog-card-banner"><img src="${asset('banner-common')}" alt=""><h2></h2></div><button class="vlog-close" aria-label="关闭">×</button></header><div class="vlog-portrait-frame"><div class="vlog-content"></div></div><footer class="vlog-card-footer"><span class="vlog-card-type"></span><span class="vlog-card-month"></span></footer><p class="vlog-status" role="status" aria-live="polite"></p></dialog>
    <dialog class="collection-dialog"><header><h2></h2><button class="collection-close" aria-label="关闭">×</button></header><div class="collection-grid"></div></dialog>
    <dialog class="settings-dialog"><h2>已暂停</h2><button class="settings-resume">继续游戏</button><button class="restart">重新开始</button><a href="#/">返回 Secret Space</a></dialog>
    <dialog class="victory-dialog"><p>VICTORY</p><h2>胜利</h2><span>${annual.year}</span><button class="letter-reward" aria-label="打开信封">${envelope}</button><button class="victory-dismiss">回到战场</button></dialog>
    <dialog class="letter-dialog" aria-label="给你的一封信"><button class="letter-close" aria-label="关闭信纸">×</button><div class="letter-stage"><div class="letter-opening-envelope" aria-hidden="true">${envelope}</div>${letterPaper()}</div></dialog>
    <p class="battle-status sr-only" role="status" aria-live="polite"></p>
  </main>`;
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const battle = $('.annual');
  for (const [variable, name] of [['battle-background', 'battle-background'], ['top-bar', 'top_bar'], ['card-energy', 'energy_fool'], ['end-turn', 'end_turn_button']]) {
    battle.style.setProperty(`--annual-${variable}`, `url("${asset(name)}")`);
  }
  const dialog = $<HTMLDialogElement>('.vlog-dialog');
  const collection = $<HTMLDialogElement>('.collection-dialog');
  const settings = $<HTMLDialogElement>('.settings-dialog');
  const victory = $<HTMLDialogElement>('.victory-dialog');
  const letter = $<HTMLDialogElement>('.letter-dialog');
  letter.setAttribute('aria-label', annualLetter.title);
  const queen = $<HTMLButtonElement>('.queen');
  const hp = () => Math.max(0, annual.bossHp - completed);

  function animateActor(selector: string, action: string, duration: number): void {
    if (motion.matches) return;
    root.querySelectorAll<HTMLImageElement>(selector + ' .actor img').forEach((image, index) => {
      const play = () => {
        image.src = asset(action);
        later(() => { image.src = (motion.matches ? image.dataset.still : image.dataset.idle)!; }, duration);
      };
      if (index) later(play, index * 100); else play();
    });
  }

  function clearTarget(): void {
    selected = null;
    battle.classList.remove('targeting');
    queen.setAttribute('aria-disabled', 'true');
    queen.classList.remove('drop-ready');
    root.querySelector('.month-card.selected')?.classList.remove('selected');
  }
  function draw(): void {
    clearTarget();
    $('.energy b').textContent = completed ? '0' : '1';
    $('.annual-progress').textContent = `${String(completed).padStart(2, '0')} / 12`;
    $('.queen-life span').textContent = `${hp()} / ${annual.bossHp}`;
    $('.queen-life i').style.width = `${(12 - completed) / 12 * 100}%`;
    queen.classList.toggle('defeated', completed === 12);
    $('.discard-pile span').textContent = String(completed);
    root.querySelectorAll('.cho').forEach(symbol => symbol.classList.toggle('lit', completed >= 2));
    root.querySelectorAll('.ki').forEach(symbol => symbol.classList.toggle('lit', completed >= 5));
    const remaining = annual.months.slice(completed);
    $('.annual-hand').style.setProperty('--count', String(remaining.length));
    $('.annual-hand').innerHTML = remaining.map((card, index) => {
      const ready = card.month === completed + 1;
      const tilt = (index - (remaining.length - 1) / 2) * Math.min(3, 24 / Math.max(1, remaining.length - 1));
      const lift = Math.abs(index - (remaining.length - 1) / 2) ** 1.65 * 1.35;
      return `<button class="month-card ${ready ? 'ready' : 'locked'} rarity-${card.rarity}" data-month="${card.month - 1}" data-rarity="${card.rarity}" style="--tilt:${tilt}deg;--lift:${lift}px" ${ready ? '' : 'disabled'} aria-label="${monthNames[card.month - 1]} ${card.name}，${rarityNames[card.rarity]}${typeNames[card.type]}">${cardFace(card, ready && completed > 0 ? 0 : 1, card.month - 1)}</button>`;
    }).join('');
    root.querySelectorAll<HTMLButtonElement>('.annual-hand .month-card').forEach(button => {
      button.addEventListener('click', event => {
        if (suppressCardClick) return;
        focusAfterPlayback = event.detail === 0;
        chooseCard(Number(button.dataset.month));
      });
      button.addEventListener('pointerdown', event => startDrag(button, event));
    });
    $('.end-turn').textContent = completed === 12 ? '胜利' : '结束回合';
    $<HTMLButtonElement>('.end-turn').disabled = completed !== 12;
  }
  function positionArrow(x?: number, y?: number): void {
    if (selected === null) return;
    const origin = $('.annual-scene').getBoundingClientRect();
    const card = (drag?.ghost ?? root.querySelector<HTMLElement>(`.annual-hand [data-month="${selected}"]`)!).getBoundingClientRect();
    const target = queen.getBoundingClientRect();
    const sx = card.left + card.width / 2 - origin.left, sy = card.top + 24 - origin.top;
    const ex = (x ?? target.left + target.width / 2) - origin.left, ey = (y ?? target.top + target.height / 2) - origin.top;
    $<SVGPathElement & HTMLElement>('.targeting-line > path').setAttribute('d', `M${sx},${sy} Q${sx},${Math.min(sy, ey) - 90} ${ex},${ey}`);
  }
  function chooseCard(index: number): void {
    if (launching || dialog.open || index !== completed) return;
    if (selected === index) { clearTarget(); return; }
    clearTarget(); selected = index;
    battle.classList.add('targeting');
    queen.setAttribute('aria-disabled', 'false');
    root.querySelector(`.annual-hand [data-month="${index}"]`)?.classList.add('selected');
    positionArrow();
    $('.battle-status').textContent = '选择目标';
    if (focusAfterPlayback) queen.focus();
  }
  function stopMedia(): void {
    mediaCleanup?.(); mediaCleanup = null;
    if (localURL) { URL.revokeObjectURL(localURL); localURL = ''; }
  }
  function unavailable(index: number, failed = false): void {
    $('.vlog-content').innerHTML = `<div class="vlog-empty"><span>✧</span><h3>${monthNames[index]} · 未完待续</h3>${failed ? '<p>暂时无法播放，请稍后再试。</p>' : ''}${import.meta.env.DEV ? '<label class="local-video">选择视频<input type="file" accept="video/*"></label>' : ''}</div>`;
    root.querySelector<HTMLInputElement>('.local-video input')?.addEventListener('change', event => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;
      stopMedia(); localURL = URL.createObjectURL(file);
      playSource({ kind: 'file', url: localURL }, index);
    });
  }
  function recordCardPlayed(index: number): void {
    if (disposed || active !== index || index !== completed) return;
    completed++;
    animateActor('.queen', 'queen-hurt', 1720);
    $('.annual-hit').textContent = '−1';
    $('.annual-hit').classList.remove('hit');
    void $('.annual-hit').offsetWidth;
    $('.annual-hit').classList.add('hit');
    draw();
  }
  function playSource(source: VlogSource, index: number): void {
    $('.vlog-status').textContent = '';
    mediaCleanup = mountVlog($('.vlog-content'), source, {
      onLayout: (width, height) => {
        dialog.classList.toggle('portrait', height > width);
        dialog.style.setProperty('--video-aspect', `${width} / ${height}`);
        dialog.style.setProperty('--video-ratio', String(width / height));
      },
      onEnded: () => dialog.close(),
      onError: () => {
        const release = mediaCleanup; mediaCleanup = null; release?.();
        if (!disposed && active === index) unavailable(index, true);
      },
    });
  }
  async function beginPlayback(index: number, droppedCard: HTMLElement | null = null): Promise<void> {
    if (launching || dialog.open || index > completed) return;
    launching = true;
    clearTarget();
    collection.close();
    active = index;
    activeWasNew = index === completed;
    const card = annual.months[index];
    const handCard = root.querySelector<HTMLElement>(`.annual-hand [data-month="${index}"]`);
    if (handCard) {
      const ghost = droppedCard ?? createCardGhost(handCard);
      handCard.classList.add('pending');
      flyCardToQueen(ghost);
    } else droppedCard?.remove();
    animateActor('.hero', card.type === 'attack' ? 'fool-shoot' : 'fool-idle_loop', 1450);
    dialog.className = `vlog-dialog rarity-${card.rarity}${card.colorless ? ' colorless' : ''}`;
    dialog.setAttribute('aria-label', `${card.name} · ${monthNames[index]}`);
    dialog.style.setProperty('--vlog-card-frame', `url("${asset(`frame-${card.colorless ? 'colorless-' : ''}${card.type}`)}")`);
    $<HTMLImageElement>('.vlog-card-banner img').src = asset(`banner-${card.rarity}`);
    $('.vlog-heading h2').textContent = card.name;
    $('.vlog-card-type').textContent = typeNames[card.type];
    $('.vlog-card-month').textContent = monthNames[index];
    $('.vlog-card-cost').textContent = index === 0 ? '1' : '0';
    $('.vlog-card-cost').classList.toggle('free', index !== 0);
    $('.vlog-status').textContent = '';
    dialog.classList.remove('portrait');
    dialog.style.removeProperty('--video-aspect');
    dialog.style.removeProperty('--video-ratio');
    $('.vlog-content').replaceChildren();
    const sources = await videoSources;
    if (disposed) return;
    later(() => {
      launching = false;
      dialog.showModal();
      if (activeWasNew) recordCardPlayed(index);
      const source = sources.get(card.month);
      if (source) playSource(source, index); else unavailable(index);
    }, motion.matches || !activeWasNew ? 0 : 480);
  }
  function showCollection(discardOnly: boolean): void {
    if (launching || dialog.open) return;
    clearTarget();
    $('.collection-dialog h2').textContent = discardOnly ? '弃牌堆' : '牌组';
    const cards = discardOnly ? annual.months.slice(0, completed) : annual.months;
    $('.collection-grid').innerHTML = cards.length ? cards.map(card => `<button class="month-card collection-card rarity-${card.rarity}" data-replay="${card.month - 1}" ${card.month > completed ? 'disabled' : ''} aria-label="${monthNames[card.month - 1]} ${card.name}${card.month <= completed ? '，重温' : ''}">${cardFace(card, card.month === 1 ? 1 : 0, card.month - 1)}</button>`).join('') : '<p class="empty-pile">空</p>';
    root.querySelectorAll<HTMLButtonElement>('[data-replay]').forEach(button => button.addEventListener('click', () => void beginPlayback(Number(button.dataset.replay))));
    collection.showModal();
  }
  queen.addEventListener('click', () => { if (selected !== null) void beginPlayback(selected); });
  $('.vlog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (disposed) return;
    const awardLetter = activeWasNew && completed === 12;
    stopMedia(); active = null; activeWasNew = false;
    root.querySelector('.pending')?.classList.remove('pending');
    const ready = root.querySelector<HTMLElement>('.month-card.ready');
    if (ready && matchMedia('(max-width: 650px)').matches) ready.scrollIntoView({ block: 'nearest', inline: 'center', behavior: motion.matches ? 'instant' : 'smooth' });
    if (focusAfterPlayback) ready?.focus({ preventScroll: true });
    if (awardLetter) later(showVictory, motion.matches ? 0 : 220);
  });
  $('.discard-pile').addEventListener('click', () => showCollection(true));
  $('.deck-button').addEventListener('click', () => showCollection(false));
  $('.collection-close').addEventListener('click', () => collection.close());
  $('.settings-button').addEventListener('click', () => { if (!launching) { clearTarget(); settings.showModal(); } });
  $('.settings-resume').addEventListener('click', () => settings.close());
  $('.restart').addEventListener('click', () => {
    if (!confirm('重新开始这场战斗？')) return;
    completed = 0;
    settings.close(); victory.close(); letter.close(); draw();
  });
  function showVictory(): void {
    if (completed === 12 && !dialog.open && !victory.open && !letter.open) victory.showModal();
  }
  $('.victory-dismiss').addEventListener('click', () => victory.close());
  $('.letter-reward').addEventListener('click', () => {
    victory.close();
    letter.classList.remove('opened');
    letter.showModal();
    later(() => { if (letter.open) letter.classList.add('opened'); }, motion.matches ? 0 : 100);
  });
  $('.letter-close').addEventListener('click', () => letter.close());
  letter.addEventListener('close', () => letter.classList.remove('opened'));
  $('.letter-exit').addEventListener('click', () => {
    // Navigate out as a fallback: browsers may decline to close a tab they did not open by script.
    stopMedia();
    letter.close(); victory.close();
    location.hash = '#/';
    try { window.close(); } catch { /* The fallback navigation above still exits the battle. */ }
  });
  $('.end-turn').addEventListener('click', showVictory);

  function createCardGhost(button: HTMLElement): HTMLElement {
    const ghost = document.createElement('div');
    ghost.className = `month-card dragging-card rarity-${button.dataset.rarity ?? 'common'}`;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = button.innerHTML;
    const box = button.getBoundingClientRect();
    const width = button.offsetWidth * 1.12;
    const height = width * 422 / 300;
    Object.assign(ghost.style, { left: `${box.left + box.width / 2 - width / 2}px`, top: `${box.top}px`, width: `${width}px`, height: `${height}px` });
    battle.append(ghost);
    return ghost;
  }
  function animateGhost(ghost: HTMLElement, frames: Keyframe[], duration: number, finish: () => void): void {
    if (motion.matches) { ghost.remove(); finish(); return; }
    const animation = ghost.animate(frames, { duration, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'forwards' });
    animations.add(animation);
    animation.onfinish = () => { animations.delete(animation); ghost.remove(); if (!disposed) finish(); };
  }
  function flyCardToQueen(ghost: HTMLElement): void {
    const box = ghost.getBoundingClientRect();
    const target = $('.queen .actor').getBoundingClientRect();
    const x = target.left + target.width / 2, y = target.top + target.height * .53;
    const dx = x - box.left - box.width / 2, dy = y - box.top - box.height / 2;
    ghost.classList.remove('dragging-card'); ghost.classList.add('card-ghost');
    ghost.style.transform = 'none';
    animateGhost(ghost, [
      { transform: 'translate(0,0) rotate(-4deg) scale(1)', opacity: 1 },
      { offset: .65, transform: `translate(${dx * .7}px,${dy * .7 - 45}px) rotate(9deg) scale(.8)`, opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(20deg) scale(.18)`, opacity: 0 },
    ], 460, () => {});
    if (!motion.matches) later(() => {
      const impact = document.createElement('div'); impact.className = 'card-impact'; impact.setAttribute('aria-hidden', 'true');
      Object.assign(impact.style, { left: `${x}px`, top: `${y}px` });
      battle.append(impact); later(() => impact.remove(), 550);
    }, 320);
  }
  function startDrag(button: HTMLButtonElement, event: PointerEvent): void {
    if (button.disabled || launching || dialog.open || !event.isPrimary || event.button !== 0) return;
    focusAfterPlayback = false;
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, index: Number(button.dataset.month), button, ghost: null, lastX: event.clientX };
    try { button.setPointerCapture(event.pointerId); } catch { /* Synthetic events do not own a native pointer. */ }
  }
  function releasePointer(state: NonNullable<typeof drag>): void {
    try { if (state.button.hasPointerCapture(state.pointerId)) state.button.releasePointerCapture(state.pointerId); } catch { /* The card may have left the DOM. */ }
  }
  function cancelDrag(): void {
    const state = drag; drag = null;
    battle.classList.remove('dragging');
    clearTarget();
    if (!state) return;
    releasePointer(state);
    if (!state.ghost) return;
    const box = state.ghost.getBoundingClientRect(), target = state.button.getBoundingClientRect();
    const dx = target.left + target.width / 2 - box.left - box.width / 2;
    const dy = target.top + target.height / 2 - box.top - box.height / 2;
    animateGhost(state.ghost, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.88)`, opacity: .75 }], 220, () => state.button.classList.remove('pending'));
  }
  const onPointerMove = (event: PointerEvent) => {
    if (drag && event.pointerId === drag.pointerId) {
      if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 9) {
        if (selected !== drag.index) chooseCard(drag.index);
        drag.ghost = createCardGhost(drag.button);
        drag.button.classList.add('pending');
        battle.classList.add('dragging');
      }
      if (drag.ghost) {
        if (event.cancelable) event.preventDefault();
        const tilt = Math.max(-8, Math.min(8, (event.clientX - drag.lastX) / 3));
        Object.assign(drag.ghost.style, { left: `${event.clientX - drag.ghost.offsetWidth / 2}px`, top: `${event.clientY - drag.ghost.offsetHeight * .58}px`, transform: `rotate(${tilt}deg)` });
        drag.lastX = event.clientX;
        const box = queen.getBoundingClientRect();
        queen.classList.toggle('drop-ready', event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom);
        positionArrow();
        return;
      }
    }
    if (selected !== null) positionArrow(event.clientX, event.clientY);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const state = drag;
    if (state.ghost) {
      suppressCardClick = true; later(() => { suppressCardClick = false; }, 100);
      if (queen.classList.contains('drop-ready')) {
        drag = null; releasePointer(state); battle.classList.remove('dragging');
        void beginPlayback(state.index, state.ghost);
      } else cancelDrag();
    } else { drag = null; releasePointer(state); }
  };
  const onPointerCancel = () => cancelDrag();
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && (selected !== null || drag)) { event.preventDefault(); cancelDrag(); }
  };
  const onResize = () => { if (drag) cancelDrag(); else positionArrow(); };
  const applyMotion = () => root.querySelectorAll<HTMLImageElement>('.actor img').forEach(image => { image.src = (motion.matches ? image.dataset.still : image.dataset.idle)!; });
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('blur', onPointerCancel);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  motion.addEventListener('change', applyMotion);
  applyMotion(); draw();
  if (completed === 12) later(showVictory, 250);
  else {
    later(() => $('.turn-banner').classList.add('shown'), 150);
    later(() => $('.turn-banner').classList.remove('shown'), 1900);
  }
  return () => {
    disposed = true; abort.abort(); stopMedia(); timers.forEach(clearTimeout); animations.forEach(animation => animation.cancel());
    if (drag) releasePointer(drag); drag = null;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('blur', onPointerCancel);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    motion.removeEventListener('change', applyMotion);
    root.innerHTML = '';
  };
}
