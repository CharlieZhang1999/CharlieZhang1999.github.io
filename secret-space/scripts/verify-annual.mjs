import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
const fixture = process.argv[2];
if (!fixture) throw new Error('Usage: node scripts/verify-annual.mjs /absolute/path/to/short-test-video.mp4');
mkdirSync('verify-out', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/vlogs/2026/videos.json', route => route.fulfill({ json: {} }));
  await page.goto('http://127.0.0.1:5173/secret/');
  // Render only the component under test; the production password gate is untouched.
  await page.evaluate(async () => {
    const { renderAnnual } = await import('/secret/src/annual.ts');
    window.annualCleanup = renderAnnual(document.querySelector('#app'));
  });
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(image => image.complete && image.naturalWidth > 0));
  assert.equal(await page.locator('.annual-hand .month-card').count(), 12);
  assert.equal(await page.locator('.annual-hand .month-card:disabled').count(), 11);
  assert.equal(await page.locator('[data-month="6"]').getAttribute('data-rarity'), 'rare');
  assert.match(await page.locator('[data-month="6"] .card-banner').getAttribute('src'), /banner-rare/);
  assert.match(await page.locator('[data-month="2"] .card-banner').getAttribute('src'), /banner-uncommon/);
  assert.match(await page.locator('[data-month="11"] .card-frame').getAttribute('src'), /frame-colorless/);
  assert.equal(await page.locator('[data-month="1"] strong').textContent(), '啾 坚定');
  assert.equal(await page.locator('[data-month="4"] strong').textContent(), '叽 长鞭');
  assert.equal(await page.locator('[data-month="6"] strong').textContent(), '重复射击');
  assert.equal(await page.getByText('看完当前月份的 vlog，下一张牌才会解锁。', { exact: true }).count(), 0);
  await page.waitForTimeout(2600);
  await page.screenshot({ path: 'verify-out/annual-desktop.png' });
  await page.locator('[data-month="0"]').click();
  assert.equal(await page.locator('.annual').evaluate(element => element.classList.contains('targeting')), true);
  assert.equal(await page.locator('.vlog-dialog').evaluate(dialog => dialog.open), false);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.annual').evaluate(element => element.classList.contains('targeting')), false);

  const openCard = async index => {
    await page.waitForTimeout(900); // Let the prior damage animation settle.
    await page.locator(`.annual-hand [data-month="${index}"]`).click();
    if (await page.locator('.annual').evaluate(element => element.classList.contains('targeting'))) await page.locator('.queen').click();
    await page.waitForFunction(() => document.querySelector('.vlog-dialog').open);
  };
  await openCard(0);
  await page.locator('.vlog-close').click();
  assert.equal(await page.locator('.annual-hand .month-card').count(), 12);
  for (let index = 0; index < 12; index++) {
    await openCard(index);
    await page.locator('input[type=file]').setInputFiles(fixture);
    if (index === 0) {
      await page.locator('video').evaluate(video => { video.currentTime = 1.9; });
      await page.waitForTimeout(100);
      assert.equal(await page.locator('.annual-progress').textContent(), '00 / 12');
    }
    await page.waitForFunction(count => document.querySelector('.annual-progress').textContent === `${String(count).padStart(2, '0')} / 12`, index + 1);
    assert.equal(await page.locator('.annual-hand .month-card').count(), 11 - index);
    assert.equal(await page.locator('.discard-pile span').textContent(), String(index + 1));
    assert.equal(await page.locator('.vlog-dialog').evaluate(dialog => dialog.open), false);
  }
  await page.waitForFunction(() => document.querySelector('.victory-dialog').open);
  await page.locator('.victory-dialog button').click();
  assert.equal(await page.locator('.queen-life > span').textContent(), '0 / 720');
  await page.locator('.discard-pile').click();
  assert.equal(await page.locator('.collection-card').count(), 12);
  await page.locator('[data-replay="0"]').click();
  await page.waitForFunction(() => document.querySelector('.vlog-dialog').open);
  await page.locator('input[type=file]').setInputFiles(fixture);
  await page.waitForFunction(() => !document.querySelector('.vlog-dialog').open);
  assert.equal(await page.locator('.annual-progress').textContent(), '12 / 12');
  assert.equal(await page.locator('.victory-dialog').evaluate(dialog => dialog.open), false);
  await page.evaluate(() => { window.annualCleanup(); });
  await page.reload();
  await page.evaluate(async () => { const { renderAnnual } = await import('/secret/src/annual.ts'); window.annualCleanup = renderAnnual(document.querySelector('#app')); });
  assert.equal(await page.locator('.annual-progress').textContent(), '12 / 12');
  await page.locator('.settings-button').click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('.restart').click();
  assert.equal(await page.locator('.annual-hand .month-card').count(), 12);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  await page.screenshot({ path: 'verify-out/annual-phone.png' });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => [...document.querySelectorAll('.actor img')].every(image => image.src.includes('-still.webp')));
  await page.evaluate(() => window.annualCleanup());
  await page.waitForTimeout(1600);
  assert.deepEqual(errors, []);
  console.log('PASS: rarity/art, favorite cards, no tutorial cues, target/cancel, 12 real completions, seek guard, cards leave hand, HP, replay, persistence, reset, phone, reduced motion, cleanup');
} finally { await browser.close(); }
