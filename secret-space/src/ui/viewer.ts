import type { Photo } from '../cards';
import { photoUrl } from '../crypto';

/** Full-screen polaroid viewer with previous/next, arrow keys and swipe. */
export function createViewer(photos: Photo[], base: string, root: ParentNode = document) {
  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const dialog = $<HTMLDialogElement>('viewer');
  const img = $<HTMLImageElement>('big');
  const caption = $('caption');
  const fig = dialog.querySelector('figure')!;
  let at = 0;
  const n = photos.length;

  const show = (i: number) => {
    at = ((i % n) + n) % n;
    img.removeAttribute('src');
    void photoUrl(base + photos[at].src).then(u => { if (at === ((i % n) + n) % n) img.src = u; }).catch(() => {});
    img.alt = caption.textContent = photos[at].caption;
    fig.style.animation = 'none';
    void fig.offsetWidth;
    fig.style.animation = '';
    if (!dialog.open) dialog.showModal();
  };

  $('prev').addEventListener('click', () => show(at - 1));
  $('next').addEventListener('click', () => show(at + 1));
  $('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  let swipe = 0;
  fig.addEventListener('pointerdown', e => { swipe = e.clientX; });
  fig.addEventListener('pointerup', e => { const d = e.clientX - swipe; if (Math.abs(d) > 40) show(at + (d < 0 ? 1 : -1)); });

  return { show, get open() { return dialog.open; } };
}
