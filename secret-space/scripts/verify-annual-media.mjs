import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5173/secret/');
  const sources = await page.evaluate(async () => {
    const { parseVlogSource } = await import('/secret/src/annual-media.ts');
    return [
      'https://youtu.be/abcdefghijk?t=30',
      'https://www.youtube.com/watch?v=abcdefghijk',
      'https://www.youtube.com/embed/abcdefghijk',
      'https://www.youtube.com/shorts/abcdefghijk',
      'abcdefghijk',
      '01.mp4',
      'javascript:alert(1)',
      'https://www.youtube.com/watch?v=wrong',
    ].map(value => parseVlogSource(value, 'https://example.com/secret/vlogs/2026/'));
  });
  sources.slice(0, 5).forEach(source => assert.deepEqual(source, { kind: 'youtube', id: 'abcdefghijk' }));
  assert.deepEqual(sources[5], { kind: 'file', url: 'https://example.com/secret/vlogs/2026/01.mp4' });
  assert.equal(sources[6], null); assert.equal(sources[7], null);

  // Exercise the YouTube adapter with a deterministic API double; no external media is fetched.
  await page.evaluate(async () => {
    window.mock = { time: 0, ended: 0, seeks: [], destroyed: 0, options: null };
    window.YT = { Player: class {
      constructor(node, options) {
        window.mock.options = options;
        this.iframe = document.createElement('iframe'); node.replaceWith(this.iframe);
        queueMicrotask(() => options.events.onReady());
      }
      playVideo() {}
      getCurrentTime() { return window.mock.time; }
      getDuration() { return 2; }
      getPlayerState() { return 1; }
      getPlaybackRate() { return 1; }
      seekTo(time) { window.mock.seeks.push(time); window.mock.time = time; }
      getIframe() { return this.iframe; }
      destroy() { window.mock.destroyed++; this.iframe.remove(); }
    } };
    const { mountVlog } = await import('/secret/src/annual-media.ts');
    const host = document.createElement('div'); document.body.append(host);
    window.disposePlayer = mountVlog(host, { kind: 'youtube', id: 'abcdefghijk' }, { onEnded() { window.mock.ended++; }, onError() { throw new Error('unexpected error'); } });
  });
  await page.waitForTimeout(100);
  await page.evaluate(() => { window.mock.time = 1.5; window.mock.options.events.onStateChange({ data: 1 }); });
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => window.mock.time), 1.5);
  assert.equal(await page.evaluate(() => window.mock.seeks.length), 0);
  await page.evaluate(() => { window.mock.time = .25; });
  await page.waitForTimeout(350);
  assert.equal(await page.evaluate(() => window.mock.time), .25);
  assert.equal(await page.evaluate(() => window.mock.ended), 0);
  await page.evaluate(() => { window.mock.time = 2; window.mock.options.events.onStateChange({ data: 0 }); });
  assert.equal(await page.evaluate(() => window.mock.ended), 1);
  await page.evaluate(() => { window.disposePlayer(); window.mock.options.events.onStateChange({ data: 0 }); });
  assert.equal(await page.evaluate(() => window.mock.ended), 1);
  assert.equal(await page.evaluate(() => window.mock.destroyed), 1);
  assert.equal(await page.locator('iframe').count(), 0);

  const failurePage = await browser.newPage();
  await failurePage.route('https://www.youtube.com/iframe_api', route => route.abort());
  await failurePage.goto('http://127.0.0.1:5173/secret/');
  await failurePage.evaluate(async () => {
    const { mountVlog } = await import('/secret/src/annual-media.ts');
    window.failed = false; window.finished = false;
    const host = document.createElement('div'); document.body.append(host);
    mountVlog(host, { kind: 'youtube', id: 'abcdefghijk' }, { onEnded() { window.finished = true; }, onError() { window.failed = true; } });
  });
  await failurePage.waitForFunction(() => window.failed);
  assert.equal(await failurePage.evaluate(() => window.finished), false);
  console.log('PASS: file and YouTube URL parsing, free forward/backward seeking, single YouTube completion, cleanup, loader failure without completion (mock API, no external videos)');
} finally { await browser.close(); }
