import { annualPublicBase } from './annual-assets';

export type VlogSource = { kind: 'file'; url: string } | { kind: 'youtube'; id: string };

export function parseVlogSource(value: string, base = location.href): VlogSource | null {
  const input = value.trim();
  if (!input) return null;
  if (/^[\w-]{11}$/.test(input)) return { kind: 'youtube', id: input };
  try {
    const url = new URL(input, base);
    if (!['https:', 'http:', 'blob:'].includes(url.protocol)) return null;
    const youtube = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(url.hostname);
    if (youtube || url.hostname === 'youtu.be') {
      const id = url.hostname === 'youtu.be' ? url.pathname.slice(1).split('/')[0] : url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1];
      return id && /^[\w-]{11}$/.test(id) ? { kind: 'youtube', id } : null;
    }
    return { kind: 'file', url: url.href };
  } catch { return null; }
}

interface YouTubePlayer {
  playVideo(): void;
  destroy(): void;
  getDuration(): number;
  getIframe(): HTMLIFrameElement;
}
interface YouTubeAPI { Player: new (node: HTMLElement, options: Record<string, unknown>) => YouTubePlayer; }
declare global { interface Window { YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void; } }
let youtubeReady: Promise<YouTubeAPI> | null = null;
function loadYouTube(): Promise<YouTubeAPI> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeReady) return youtubeReady;
  youtubeReady = new Promise<YouTubeAPI>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    const script = document.createElement('script');
    const fail = () => { clearTimeout(timer); script.remove(); youtubeReady = null; reject(new Error('YouTube unavailable')); };
    const timer = window.setTimeout(fail, 15000);
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      clearTimeout(timer);
      if (window.YT?.Player) resolve(window.YT); else fail();
    };
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = fail;
    document.head.append(script);
  });
  return youtubeReady;
}

export function mountVlog(host: HTMLElement, source: VlogSource, options: { onEnded: () => void; onError: () => void; onLayout?: (width: number, height: number) => void }): () => void {
  let disposed = false;
  let finished = false;
  const finish = () => {
    if (disposed || finished) return;
    finished = true;
    options.onEnded();
  };
  host.replaceChildren();
  if (source.kind === 'file') {
    const video = document.createElement('video');
    video.controls = true; video.playsInline = true; video.preload = 'metadata';
    video.setAttribute('aria-label', '月度影像'); video.setAttribute('controlslist', 'nodownload');
    video.addEventListener('loadedmetadata', () => {
      if (!disposed && video.videoWidth && video.videoHeight) options.onLayout?.(video.videoWidth, video.videoHeight);
    });
    video.addEventListener('ended', finish);
    video.addEventListener('error', () => { if (!disposed) options.onError(); });
    host.append(video); video.src = source.url;
    void video.play().catch(() => { /* Native controls remain available when autoplay is blocked. */ });
    return () => { disposed = true; video.pause(); video.removeAttribute('src'); video.load(); video.remove(); };
  }
  let player: YouTubePlayer | null = null;
  const placeholder = document.createElement('div'); placeholder.className = 'youtube-player'; host.append(placeholder);
  void loadYouTube().then(YT => {
    if (disposed) return;
    player = new YT.Player(placeholder, {
      host: 'https://www.youtube-nocookie.com',
      videoId: source.id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, controls: 1, origin: location.origin },
      events: {
        onReady: () => {
          if (disposed) { player?.destroy(); return; }
          const frame = player?.getIframe();
          if (frame) { frame.title = '月度影像'; frame.referrerPolicy = 'strict-origin-when-cross-origin'; }
          player?.playVideo();
        },
        onStateChange: (event: { data: number }) => { if (!disposed && event.data === 0 && player && player.getDuration() > 0) finish(); },
        onError: () => { if (!disposed) options.onError(); },
      },
    });
  }).catch(() => { if (!disposed) options.onError(); });
  return () => { disposed = true; player?.destroy(); host.replaceChildren(); };
}

/** One editable file holds all twelve sources; empty months can be filled at any time. */
export async function loadVlogSources(year: number, signal: AbortSignal): Promise<Map<number, VlogSource>> {
  const sources = new Map<number, VlogSource>();
  try {
    const response = await fetch(`${annualPublicBase}vlogs/${year}/videos.json`, { cache: 'no-store', signal });
    if (!response.ok) return sources;
    const values: unknown = await response.json();
    if (!values || typeof values !== 'object' || Array.isArray(values)) return sources;
    for (let month = 1; month <= 12; month++) {
      const value = (values as Record<string, unknown>)[String(month).padStart(2, '0')];
      if (typeof value !== 'string') continue;
      const source = parseVlogSource(value, new URL(`${annualPublicBase}vlogs/${year}/`, location.origin).href);
      if (source) sources.set(month, source);
    }
  } catch { /* Missing sources leave the month waiting; no progress is granted. */ }
  return sources;
}
