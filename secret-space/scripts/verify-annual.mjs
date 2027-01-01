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
  // Exercise the annual component without modifying the production password gate.
  await page.evaluate(async () => { const { renderAnnual } = await import('/secret/src/annual.ts'); window.annualCleanup = renderAnnual(document.querySelector('#app')); });
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(image => image.complete && image.naturalWidth > 0));
  assert.equal(await page.locator('.hero .actor img').count(), 2);
  assert.equal(await page.locator('.annual-hand .month-card').count(), 12);
  assert.equal(await page.locator('.annual-hand .month-card:disabled').count(), 11);
  assert.equal(await page.locator('.queen-life > span').textContent(), '12 / 12');
  assert.equal(await page.locator('[data-month="6"]').getAttribute('data-rarity'), 'rare');
  assert.match(await page.locator('[data-month="6"] .card-banner').getAttribute('src'), /banner-rare/);
  assert.match(await page.locator('[data-month="2"] .card-banner').getAttribute('src'), /banner-uncommon/);
  assert.match(await page.locator('[data-month="11"] .card-frame').getAttribute('src'), /frame-colorless/);
  assert.equal(await page.locator('[data-month="1"] strong').textContent(), '啾 坚定');
  assert.equal(await page.locator('[data-month="4"] strong').textContent(), '叽 长鞭');
  assert.equal(await page.locator('[data-month="6"] strong').textContent(), '重复射击');
  await page.locator('[data-month="0"]').click();
  assert.equal(await page.locator('.annual').evaluate(element => element.classList.contains('targeting')), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.annual').evaluate(element => element.classList.contains('targeting')), false);

  const dragCard = async (index, hit = true) => {
    await page.waitForTimeout(950);
    const button = page.locator(`.annual-hand [data-month="${index}"]`);
    await button.hover({ position: { x: 15, y: 70 } });
    await page.waitForTimeout(220);
    const box = await button.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height * .45;
    await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x + 25, y - 35, { steps: 3 });
    assert.equal(await page.locator('.dragging-card').count(), 1);
    const queen = await page.locator('.queen').boundingBox();
    await page.mouse.move(hit ? queen.x + queen.width / 2 : 40, hit ? queen.y + queen.height / 2 : 170, { steps: 8 });
    if (hit) {
      assert.equal(await page.locator('.queen').evaluate(element => element.classList.contains('drop-ready')), true);
      if (index === 1) await page.screenshot({ path: 'verify-out/annual-drag-skill.png' });
    }
    await page.mouse.up();
    if (hit) await page.waitForFunction(() => document.querySelector('.vlog-dialog').open);
    else {
      await page.waitForFunction(() => !document.querySelector('.dragging-card') && !document.querySelector('.pending'));
      assert.equal(await page.locator('.dragging-card').count(), 0);
      assert.equal(await page.locator('.pending').count(), 0);
      assert.equal(await page.locator('.vlog-dialog').evaluate(dialog => dialog.open), false);
    }
  };
  await dragCard(0, false);
  await dragCard(0);
  assert.equal(await page.locator('.annual-progress').textContent(), '01 / 12');
  assert.equal(await page.locator('.queen-life > span').textContent(), '11 / 12');
  assert.equal(await page.locator('.annual-hand [data-month="1"] .card-cost').textContent(), '0');
  await page.locator('input[type=file]').setInputFiles(fixture);
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
  await page.locator('video').evaluate(video => { video.pause(); video.currentTime = video.duration * .65; });
  await page.waitForTimeout(200);
  assert.equal(await page.locator('video').evaluate(video => Math.abs(video.currentTime - video.duration * .65) < .08), true);
  await page.locator('video').evaluate(video => { video.currentTime = .2; });
  await page.waitForTimeout(200);
  assert.equal(await page.locator('video').evaluate(video => Math.abs(video.currentTime - .2) < .08), true);
  await page.locator('.vlog-close').click();
  assert.equal(await page.locator('.queen-life > span').textContent(), '11 / 12');
  for (let index = 1; index < 12; index++) {
    const name = await page.locator(`.annual-hand [data-month="${index}"] > strong`).textContent();
    await dragCard(index);
    assert.equal(await page.locator('.vlog-heading h2').textContent(), name);
    assert.equal(await page.locator('.annual-progress').textContent(), `${String(index + 1).padStart(2, '0')} / 12`);
    assert.equal(await page.locator('.queen-life > span').textContent(), `${11 - index} / 12`);
    assert.equal(await page.locator('.annual-hand .month-card').count(), 11 - index);
    if (index < 11) assert.equal(await page.locator('.annual-hand .month-card.ready .card-cost').textContent(), '0');
    if (index === 3) {
      assert.equal(await page.locator('.vlog-heading h2').textContent(), '万事无忧');
      assert.match(await page.locator('.vlog-card-banner img').getAttribute('src'), /banner-uncommon/);
      assert.equal(await page.locator('.vlog-card-type').textContent(), '能力');
      assert.equal(await page.locator('.vlog-card-month').textContent(), '四月');
      assert.equal(await page.getByText('慢一点，也没关系', { exact: true }).count(), 0);
    }
    assert.equal(await page.locator('.victory-dialog').evaluate(dialog => dialog.open), false);
    // Closing an unplayed film still leaves the card spent, without charging damage twice.
    await page.locator('.vlog-close').click();
    await page.waitForTimeout(30);
    assert.equal(await page.locator('.queen-life > span').textContent(), `${11 - index} / 12`);
    console.log(`PASS ${index + 1}: opening spends card, next card free immediately, early close retains progress`);
  }
  await page.waitForFunction(() => document.querySelector('.victory-dialog').open);
  await page.locator('.letter-reward').click();
  await page.waitForFunction(() => document.querySelector('.letter-dialog').classList.contains('opened'));
  assert.equal(await page.locator('.letter-dialog').evaluate(dialog => dialog.open), true);
  assert.equal(await page.locator('.letter-title-frame h2').textContent(), '2026年度总结');
  assert.equal(await page.locator('.letter-paragraphs p').count(), 6);
  assert.equal(await page.locator('.letter-exit span').textContent(), 'Dear-DJOGEM');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'verify-out/annual-letter.png' });
  await page.locator('.letter-close').click();
  await page.locator('.discard-pile').click();
  assert.equal(await page.locator('.collection-card').count(), 12);
  await page.locator('[data-replay="0"]').click();
  await page.waitForFunction(() => document.querySelector('.vlog-dialog').open);
  await page.locator('.vlog-close').click();
  await page.waitForFunction(() => !document.querySelector('.vlog-dialog').open);
  assert.equal(await page.locator('.queen-life > span').textContent(), '0 / 12');
  await page.evaluate(() => window.annualCleanup());
  await page.reload();
  await page.evaluate(async () => { const { renderAnnual } = await import('/secret/src/annual.ts'); window.annualCleanup = renderAnnual(document.querySelector('#app')); });
  assert.equal(await page.locator('.annual-progress').textContent(), '00 / 12');
  assert.equal(await page.locator('.queen-life > span').textContent(), '12 / 12');
  assert.equal(await page.locator('.annual-hand .month-card').count(), 12);
  assert.equal(await page.locator('.victory-dialog').evaluate(dialog => dialog.open), false);
  await page.locator('.settings-button').click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('.restart').click();
  assert.equal(await page.locator('.queen-life > span').textContent(), '12 / 12');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await page.locator('.month-card.ready').evaluate(element => getComputedStyle(element).touchAction), 'none');
  // A touch pointer follows the same drag/drop path, with native scrolling disabled only on the playable card.
  const source = await page.locator('.month-card.ready').boundingBox();
  const target = await page.locator('.queen').boundingBox();
  await page.locator('.month-card.ready').dispatchEvent('pointerdown', { pointerId: 42, pointerType: 'touch', isPrimary: true, button: 0, clientX: source.x + 30, clientY: source.y + 60 });
  await page.evaluate(({ x, y }) => window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 42, pointerType: 'touch', isPrimary: true, cancelable: true, clientX: x, clientY: y })), { x: target.x + target.width / 2, y: target.y + target.height / 2 });
  assert.equal(await page.locator('.dragging-card').count(), 1);
  await page.evaluate(({ x, y }) => window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 42, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y })), { x: target.x + target.width / 2, y: target.y + target.height / 2 });
  await page.waitForFunction(() => document.querySelector('.vlog-dialog').open);
  await page.locator('.vlog-close').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => [...document.querySelectorAll('.actor img')].every(image => image.src.includes('-still.webp')));
  await page.evaluate(() => window.annualCleanup());
  await page.waitForTimeout(1600);
  assert.deepEqual(errors, []);
  console.log('PASS: all twelve cards advance on opening, immediate zero-cost successor, card-name/rarity video frame, early close, drag/drop, free seek, one damage, two-Fool party, supplied letter and username, replay, refresh reset, reset, touch, cleanup');
} finally { await browser.close(); }
