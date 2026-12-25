// Verifier: builds nothing, just opens a URL (default: local preview of dist/) in headless Chrome,
// screenshots the opened card on desktop and phone, and checks that a tree-shaped green mass is on screen.
// Usage: node scripts/verify.mjs [url]
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';

const url = process.argv[2];
mkdirSync('verify-out', { recursive: true });
let server = null, target = url;
if (!target) {
  // serve the repository root, so /secret/ (the build) and /secret-space/public/ (the photos) both resolve
  server = spawn('python3', ['-m', 'http.server', '4173', '--bind', '127.0.0.1'], { cwd: '..', stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1500));
  target = 'http://127.0.0.1:4173/secret/';
}
const exe = process.env.CHROME ?? '/usr/bin/google-chrome';
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = [];
for (const [name, width, height] of [['desktop', 1280, 760], ['phone', 390, 800]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(target + '?open#/card/' + (process.env.CARD ?? 'christmas-2026'), { waitUntil: 'load' });
  await page.fill('#gate-pw', process.env.PASSWORD ?? '').catch(() => {});
  await page.press('#gate-pw', 'Enter').catch(() => {});
  await page.waitForTimeout(6500);
  const file = `verify-out/${name}.png`;
  await page.screenshot({ path: file });
  // count clearly green pixels: a fir should cover a decent share of the view
  const shot = await page.screenshot({ type: 'jpeg', quality: 80 });
  const green = await page.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/jpeg;base64,' + b64; await img.decode();
    const o = document.createElement('canvas'); o.width = 128; o.height = 96;
    const x = o.getContext('2d'); x.drawImage(img, 0, 0, 128, 96);
    const d = x.getImageData(0, 0, 128, 96).data; let g = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 60 && d[i + 1] > d[i] * 1.25 && d[i + 1] > d[i + 2] * 1.25) g++;
    return g / (128 * 96);
  }, shot.toString('base64')).catch(() => -1);
  const pass = green >= 0.04 && errors.length === 0;
  report.push({ name, file, greenShare: +green.toFixed(3), errors, pass });
  await page.close();
}
await browser.close();
server?.kill();
writeFileSync('verify-out/report.json', JSON.stringify(report, null, 2));
console.table(report.map(r => ({ view: r.name, greenShare: r.greenShare, errors: r.errors.length, pass: r.pass })));
if (!report.every(r => r.pass)) { console.error('VERIFY FAILED'); process.exit(1); }
console.log('VERIFY PASSED');
