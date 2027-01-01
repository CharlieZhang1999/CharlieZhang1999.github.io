import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
mkdirSync('verify-out', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const expected = [
  '祝贺你已经和zbs走过了390天，',
  '你们在今年走过了美国的4个州',
  '你们已经在塔里战斗了215.4个小时',
  '你今年买了5个微型帐篷',
  '你今年买了4个冰激凌',
  '准备好和zbs解锁新的关卡了吗',
];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/vlogs/2026/videos.json', route => route.fulfill({ json: {} }));
  await page.goto('http://127.0.0.1:5173/secret/');
  await page.evaluate(async () => { const { renderAnnual } = await import('/secret/src/annual.ts'); window.releaseAnnual = renderAnnual(document.querySelector('#app')); });
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every(image => image.complete && image.naturalWidth > 0));
  assert.equal(await page.locator('.hero .actor img').count(), 2);
  assert.deepEqual(await page.locator('.hero h2').allTextContents(), ['zbs', '你']);
  await page.waitForTimeout(2600);
  for (const [name, width, height] of [['desktop', 1440, 900], ['short-desktop', 1280, 720], ['phone', 390, 844]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(150);
    const heroes = await page.locator('.hero').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().toJSON()));
    const queen = await page.locator('.queen').boundingBox();
    assert.ok(heroes[0].right <= heroes[1].left + 1);
    assert.ok(heroes[1].right <= queen.x + 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: `verify-out/annual-party-${name}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('[data-month="0"]').click(); await page.locator('.queen').click();
  await page.waitForTimeout(180);
  assert.equal(await page.locator('.hero .actor img').evaluateAll(images => images.every(image => image.src.includes('fool-shoot.webp'))), true);
  await page.waitForFunction(() => document.querySelector('.vlog-dialog').open);
  await page.locator('.vlog-close').click();
  await page.evaluate(() => { const letter = document.querySelector('.letter-dialog'); letter.showModal(); letter.classList.add('opened'); });
  assert.equal(await page.locator('.letter-title-frame h2').textContent(), '2026年度总结');
  assert.deepEqual(await page.locator('.letter-paragraphs p').allTextContents(), expected);
  assert.equal(await page.locator('.letter-exit span').textContent(), 'Dear-DJOGEM');
  assert.match(await page.locator('.letter-exit img').evaluate(image => getComputedStyle(image).filter), /grayscale\(1\)/);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'verify-out/annual-summary-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200);
  const letter = await page.locator('.letter-dialog').boundingBox();
  assert.ok(letter.x >= 0 && letter.y >= 0 && letter.x + letter.width <= 391 && letter.y + letter.height <= 845);
  assert.equal(await page.locator('.annual-letter-paper').evaluate(paper => paper.scrollWidth <= paper.clientWidth), true);
  await page.locator('.letter-exit').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'verify-out/annual-summary-phone.png' });
  // Browsers can refuse closing ordinary tabs: the button must still leave the battle.
  await page.evaluate(() => { window.closeAttempted = false; window.close = () => { window.closeAttempted = true; throw new Error('Simulated browser close restriction'); }; });
  await page.locator('.letter-exit').click();
  await page.waitForFunction(() => location.hash === '#/');
  assert.equal(await page.evaluate(() => window.closeAttempted), true);
  await page.evaluate(() => window.releaseAnnual());
  // An actual script-opened tab is closable, and should really close on the same button.
  const popupReady = page.waitForEvent('popup');
  await page.evaluate(() => window.open('http://127.0.0.1:5173/secret/', '_blank'));
  const popup = await popupReady;
  await popup.waitForLoadState();
  await popup.evaluate(async () => {
    const { renderAnnual } = await import('/secret/src/annual.ts');
    renderAnnual(document.querySelector('#app'));
    const letter = document.querySelector('.letter-dialog'); letter.showModal(); letter.classList.add('opened');
  });
  const closed = popup.waitForEvent('close');
  await popup.locator('.letter-exit').click();
  await closed;
  assert.equal(popup.isClosed(), true);
  assert.deepEqual(errors, []);
  console.log('PASS: two allied Fools, aligned desktop/phone layout, both attack, exact supplied letter, gray username button, close-tab action and blocked-close fallback');
} finally { await browser.close(); }
