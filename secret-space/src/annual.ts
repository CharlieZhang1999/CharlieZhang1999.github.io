import { annual, type MonthCard } from './annual-data';
import { loadVlogSources, mountVlog, type VlogSource } from './annual-media';
import './annual.css';
import { annualAsset as asset } from './annual-assets';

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
  const storageKey = `secret-annual-${annual.year}`;
  let completed = 0;
  try {
    const value = Number(localStorage.getItem(storageKey));
    if (Number.isInteger(value)) completed = Math.max(0, Math.min(12, value));
  } catch { /* Progress persistence is optional. */ }
  let disposed = false;
  let selected: number | null = null;
  let active: number | null = null;
  let resolving = false;
  let launching = false;
  let mediaCleanup: (() => void) | null = null;
  let localURL = '';
  let focusAfterPlayback = false;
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
      <section class="combatant hero"><div class="actor"><img src="${asset('fool-idle_loop')}" data-idle="${asset('fool-idle_loop')}" data-still="${asset('fool-still')}" alt="愚者"></div><h2>愚者</h2><div class="life hero-life">77 / 77</div><div class="hero-status"><img src="${asset('arrow')}" alt="箭矢"><span class="melody cho"><img src="${asset('symbol_cho')}" alt="啾旋律"></span><span class="melody ki"><img src="${asset('symbol_ki')}" alt="叽旋律"></span></div></section>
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
    <dialog class="vlog-dialog" aria-label="月度影像"><header class="vlog-heading"><div><small></small><h2></h2></div><button class="vlog-close" aria-label="关闭">×</button></header><div class="vlog-content"></div><p class="vlog-status" role="status" aria-live="polite"></p></dialog>
    <dialog class="collection-dialog"><header><h2></h2><button class="collection-close" aria-label="关闭">×</button></header><div class="collection-grid"></div></dialog>
    <dialog class="settings-dialog"><h2>已暂停</h2><button class="settings-resume">继续游戏</button><button class="restart">重新开始</button><a href="#/">返回 Secret Space</a></dialog>
    <dialog class="victory-dialog"><p>VICTORY</p><h2>胜利</h2><span>${annual.year}</span><button>继续</button></dialog>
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
  const queen = $<HTMLButtonElement>('.queen');
  const hp = () => Math.round(annual.bossHp * (12 - completed) / 12);

  function animateActor(selector: string, action: string, duration: number): void {
    if (motion.matches) return;
    const image = $<HTMLImageElement>(selector + ' .actor img');
    image.src = asset(action);
    later(() => { image.src = (motion.matches ? image.dataset.still : image.dataset.idle)!; }, duration);
  }
  function clearTarget(): void {
    selected = null;
    battle.classList.remove('targeting');
    queen.setAttribute('aria-disabled', 'true');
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
    $('.cho').classList.toggle('lit', completed >= 2);
    $('.ki').classList.toggle('lit', completed >= 5);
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
        focusAfterPlayback = event.detail === 0;
        chooseCard(Number(button.dataset.month));
      });
      button.addEventListener('pointerdown', event => {
        if (button.disabled || event.pointerType !== 'mouse' || event.button !== 0) return;
        dragStart = { x: event.clientX, y: event.clientY, index: Number(button.dataset.month) };
      });
    });
    $('.end-turn').textContent = completed === 12 ? '胜利' : '结束回合';
    $<HTMLButtonElement>('.end-turn').disabled = completed !== 12;
  }
  function positionArrow(x?: number, y?: number): void {
    if (selected === null) return;
    const origin = $('.annual-scene').getBoundingClientRect();
    const card = root.querySelector<HTMLElement>(`.annual-hand [data-month="${selected}"]`)!.getBoundingClientRect();
    const target = queen.getBoundingClientRect();
    const sx = card.left + card.width / 2 - origin.left, sy = card.top + 24 - origin.top;
    const ex = (x ?? target.left + target.width / 2) - origin.left, ey = (y ?? target.top + target.height / 2) - origin.top;
    $<SVGPathElement & HTMLElement>('.targeting-line > path').setAttribute('d', `M${sx},${sy} Q${sx},${Math.min(sy, ey) - 90} ${ex},${ey}`);
  }
  function chooseCard(index: number): void {
    if (launching || resolving || dialog.open || index !== completed) return;
    if (annual.months[index].type !== 'attack') { void beginPlayback(index); return; }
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
  function completeMonth(index: number): void {
    if (disposed || active !== index || index !== completed || resolving) return;
    resolving = true;
    completed++;
    try { localStorage.setItem(storageKey, String(completed)); } catch { /* optional persistence */ }
    dialog.close();
  }
  function playSource(source: VlogSource, index: number): void {
    $('.vlog-status').textContent = '';
    mediaCleanup = mountVlog($('.vlog-content'), source, {
      replay: index < completed,
      onLayout: (width, height) => {
        dialog.classList.toggle('portrait', height > width);
        dialog.style.setProperty('--video-aspect', `${width} / ${height}`);
        dialog.style.setProperty('--video-ratio', String(width / height));
      },
      onEnded: () => { if (index < completed) dialog.close(); else completeMonth(index); },
      onError: () => {
        const release = mediaCleanup; mediaCleanup = null; release?.();
        if (!disposed && active === index) unavailable(index, true);
      },
    });
  }
  async function beginPlayback(index: number): Promise<void> {
    if (launching || resolving || dialog.open || index > completed) return;
    launching = true;
    clearTarget();
    collection.close();
    active = index;
    const card = annual.months[index];
    const handCard = root.querySelector<HTMLElement>(`.annual-hand [data-month="${index}"]`);
    if (handCard && !motion.matches) {
      const ghost = handCard.cloneNode(true) as HTMLElement;
      ghost.className = 'month-card card-ghost'; ghost.tabIndex = -1; ghost.removeAttribute('data-month'); ghost.setAttribute('aria-hidden', 'true');
      const box = handCard.getBoundingClientRect();
      Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
      battle.append(ghost);
      handCard.classList.add('pending');
      later(() => ghost.remove(), 650);
    }
    animateActor('.hero', card.type === 'attack' ? 'fool-shoot' : 'fool-idle_loop', 1450);
    $('.vlog-heading small').textContent = `${annual.year} / ${String(card.month).padStart(2, '0')}`;
    $('.vlog-heading h2').textContent = card.caption;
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
      const source = sources.get(card.month);
      if (source) playSource(source, index); else unavailable(index);
    }, motion.matches || index < completed ? 0 : 450);
  }
  function showCollection(discardOnly: boolean): void {
    if (launching || resolving || dialog.open) return;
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
    stopMedia(); active = null;
    root.querySelector('.pending')?.classList.remove('pending');
    if (resolving) {
      animateActor('.queen', 'queen-hurt', 1720);
      $('.annual-hit').textContent = `−${annual.bossHp / 12}`;
      $('.annual-hit').classList.remove('hit');
      void $('.annual-hit').offsetWidth;
      $('.annual-hit').classList.add('hit');
      draw();
      const ready = root.querySelector<HTMLElement>('.month-card.ready');
      if (ready && matchMedia('(max-width: 650px)').matches) ready.scrollIntoView({ block: 'nearest', inline: 'center', behavior: motion.matches ? 'instant' : 'smooth' });
      if (focusAfterPlayback) ready?.focus({ preventScroll: true });
      later(() => { resolving = false; if (completed === 12) victory.showModal(); }, motion.matches ? 0 : 850);
    } else if (focusAfterPlayback) root.querySelector<HTMLElement>('.month-card.ready')?.focus({ preventScroll: true });
  });
  $('.discard-pile').addEventListener('click', () => showCollection(true));
  $('.deck-button').addEventListener('click', () => showCollection(false));
  $('.collection-close').addEventListener('click', () => collection.close());
  $('.settings-button').addEventListener('click', () => { if (!launching && !resolving) { clearTarget(); settings.showModal(); } });
  $('.settings-resume').addEventListener('click', () => settings.close());
  $('.restart').addEventListener('click', () => {
    if (!confirm('重新开始这场战斗？')) return;
    completed = 0;
    try { localStorage.removeItem(storageKey); } catch { /* optional persistence */ }
    settings.close(); victory.close(); draw();
  });
  $('.victory-dialog button').addEventListener('click', () => victory.close());
  $('.end-turn').addEventListener('click', () => { if (completed === 12) victory.showModal(); });

  let dragStart: { x: number; y: number; index: number } | null = null;
  let dragging = false;
  const onPointerMove = (event: PointerEvent) => {
    if (dragStart && Math.hypot(event.clientX - dragStart.x, event.clientY - dragStart.y) > 15 && !dragging) {
      if (annual.months[dragStart.index].type === 'attack') {
        if (selected !== dragStart.index) chooseCard(dragStart.index);
        dragging = true;
      }
    }
    if (selected !== null) positionArrow(event.clientX, event.clientY);
  };
  const onPointerUp = (event: PointerEvent) => {
    if (dragging && selected !== null) {
      const box = queen.getBoundingClientRect();
      if (event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom) void beginPlayback(selected);
      else clearTarget();
    }
    dragStart = null; dragging = false;
  };
  const onPointerCancel = () => { dragStart = null; dragging = false; clearTarget(); };
  const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && selected !== null) { event.preventDefault(); clearTarget(); } };
  const onResize = () => positionArrow();
  const applyMotion = () => root.querySelectorAll<HTMLImageElement>('.actor img').forEach(image => { image.src = (motion.matches ? image.dataset.still : image.dataset.idle)!; });
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('keydown', onKey);
  window.addEventListener('resize', onResize);
  motion.addEventListener('change', applyMotion);
  applyMotion(); draw();
  later(() => $('.turn-banner').classList.add('shown'), 150);
  later(() => $('.turn-banner').classList.remove('shown'), 1900);
  return () => {
    disposed = true; abort.abort(); stopMedia(); timers.forEach(clearTimeout);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('resize', onResize);
    motion.removeEventListener('change', applyMotion);
    root.innerHTML = '';
  };
}
