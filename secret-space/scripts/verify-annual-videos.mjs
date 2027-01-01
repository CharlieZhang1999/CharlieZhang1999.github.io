import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('verify-out', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:5173/secret/');
  await page.evaluate(async () => {
    const { renderAnnual } = await import('/secret/src/annual.ts');
    window.annualCleanup = renderAnnual(document.querySelector('#app'));
  });
  const report = [];
  for (let month = 1; month <= 12; month++) {
    if (month > 1) await page.waitForTimeout(950);
    await page.locator(`.annual-hand [data-month="${month - 1}"]`).click();
    if (await page.locator('.annual').evaluate(element => element.classList.contains('targeting'))) await page.locator('.queen').click();
    await page.waitForFunction(() => document.querySelector('.vlog-dialog').open);
    await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
    const metadata = await page.locator('video').evaluate(video => ({
      src: video.currentSrc, width: video.videoWidth, height: video.videoHeight,
      duration: video.duration, controls: video.controls,
    }));
    assert.match(metadata.src, new RegExp(`/vlogs/2026/${String(month).padStart(2, '0')}\\.mp4$`));
    assert.equal(metadata.controls, true);
    assert.equal(await page.locator('iframe').count(), 0);
    assert.equal(await page.locator('.vlog-dialog').evaluate(element => element.classList.contains('portrait')), metadata.height > metadata.width);
    const box = await page.locator('.vlog-dialog').boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 1441 && box.y + box.height <= 901);
    if (month === 3 || month === 4) await page.screenshot({ path: `verify-out/annual-video-${metadata.height > metadata.width ? 'portrait' : 'landscape'}.png` });
    // Decode and play the complete real file at an accelerated test speed, without seeking.
    await page.locator('video').evaluate(async video => { video.muted = true; video.playbackRate = 16; await video.play(); });
    await page.waitForFunction(() => !document.querySelector('.vlog-dialog').open, undefined, { timeout: 120000 });
    await page.waitForFunction(count => document.querySelector('.annual-progress').textContent === `${String(count).padStart(2, '0')} / 12`, month, { timeout: 120000 });
    report.push({ month, ...metadata });
    console.log(`PASS ${String(month).padStart(2, '0')}: ${metadata.width}×${metadata.height}, ${metadata.duration.toFixed(2)}s, native controls, full completion`);
  }
  await page.waitForFunction(() => document.querySelector('.victory-dialog').open);
  assert.deepEqual(errors, []);
  writeFileSync('verify-out/annual-real-videos.json', JSON.stringify(report, null, 2));
  console.log('PASS: all twelve supplied films decode, play completely, preserve orientation and complete the battle');
} finally { await browser.close(); }
