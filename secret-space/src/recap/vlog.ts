import type { Month } from '../cards';
import { PHOTO_BASE, videoUrl } from '../crypto';

const PLACEHOLDER_MS = 3000;

interface Options {
  heading: string;
  month: Month;
  /** The card's picture, shown while loading and when there is no video yet */
  art: string;
  /** First viewing: the month only counts once the video has reached its end */
  first: boolean;
  onClose: (watched: boolean) => void;
}

/** Full-screen player for one month. Returns a function that closes it without counting it as watched. */
export function openVlog(root: HTMLElement, o: Options): () => void {
  const d = document.createElement('dialog');
  d.className = 'vlog';
  d.innerHTML = `
    <h2></h2>
    <div class="reel"><div class="still">${o.art}<p role="status"></p></div><video controls playsinline hidden></video></div>
    <nav><button class="quit" type="button"></button><button class="keep" type="button" hidden>收下这个月</button></nav>`;
  d.querySelector('h2')!.textContent = o.heading;
  const video = d.querySelector('video')!, still = d.querySelector<HTMLElement>('.still')!, note = still.querySelector('p')!;
  const quit = d.querySelector<HTMLButtonElement>('.quit')!, keep = d.querySelector<HTMLButtonElement>('.keep')!;
  quit.textContent = o.first ? '先放回手里' : '关闭';
  root.append(d);

  let watched = false, closed = false, url = '', timer = 0;
  const abort = new AbortController();
  const close = () => {
    if (closed) return;
    closed = true;
    abort.abort();
    clearTimeout(timer);
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (url) URL.revokeObjectURL(url);
    d.close();
    d.remove();
    o.onClose(watched);
  };
  const finish = () => {
    if (!o.first || watched) return;
    watched = true;
    quit.hidden = true;
    keep.hidden = false;
    keep.focus();
  };
  const load = async (path: string) => {
    note.textContent = '正在取回…';
    try {
      url = await videoUrl(PHOTO_BASE + path, p => { note.textContent = `正在取回… ${Math.round(p * 100)}%`; }, abort.signal);
      if (closed) { URL.revokeObjectURL(url); return; }
      video.src = url;
      video.hidden = false;
      still.hidden = true;
      // Autoplay with sound can be refused after a long download; the controls are there for that.
      await video.play().catch(() => {});
    } catch (err) {
      if (closed) return;
      console.error(err);
      failed();
    }
  };
  const failed = () => {
    video.hidden = true;
    still.hidden = false;
    note.textContent = '视频没有加载出来。关掉再打一次试试。';
  };

  video.addEventListener('ended', finish);
  video.addEventListener('error', () => { if (!closed && video.hasAttribute('src')) failed(); });
  quit.addEventListener('click', close);
  keep.addEventListener('click', close);
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });
  d.showModal();
  if (o.month.video) void load(o.month.video);
  else {
    note.textContent = '这个月的 vlog 还没放进来。';
    timer = window.setTimeout(finish, PLACEHOLDER_MS);
  }
  return close;
}
