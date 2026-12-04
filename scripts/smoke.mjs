#!/usr/bin/env node
// End-to-end smoke run in a real Chromium: warning → menu → chess → forced scare → resume → crypt upload.
// Builds nothing itself: run `npm run build` first. Screenshots go to test-results/smoke/.
// Usage: npm run smoke   (CHROMIUM_PATH=/path/to/chrome to override the browser)
/* global document */
import { createServer } from 'node:http';
import { mkdirSync, existsSync, readFileSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const outDir = join(root, 'test-results', 'smoke');
mkdirSync(outDir, { recursive: true });

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/ missing: run `npm run build` first');
  process.exit(1);
}

// Tiny static server for dist/ (no extra dependencies, picks a free port).
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.md': 'text/plain',
};
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  let file = join(dist, path);
  if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) file = join(dist, 'index.html');
  const body = readFileSync(file);
  const range = req.headers.range;
  const type = MIME[extname(file)] ?? 'application/octet-stream';
  if (range) {
    const [s, e] = range.replace('bytes=', '').split('-');
    const start = Number(s);
    const end = e ? Number(e) : body.length - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${body.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
    res.end(body.subarray(start, end + 1));
    return;
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, 'Accept-Ranges': 'bytes' });
  res.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
const errors = [];
let failed = false;
const step = async (name, fn) => {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed = true;
    console.error(`  ✗ ${name}\n    ${err.message.split('\n')[0]}`);
  }
};

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  // Screens fade in over 350 ms: let the fade finish before each screenshot.
  const shot = async (n) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(outDir, `${n}.png`) });
  };

  await step('warning gate appears first', async () => {
    await page.goto(url);
    await page.getByRole('heading', { name: 'This place is haunted' }).waitFor();
    await shot('01-warning');
  });
  await step('the prologue plays after the warning and Esc skips it', async () => {
    await page.getByRole('button', { name: 'I dare to enter' }).click();
    await page.getByTestId('prologue').waitFor({ timeout: 2000 });
    await page.waitForTimeout(2800);
    await page.screenshot({ path: join(outDir, '01b-prologue-candle.png') });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: join(outDir, '01c-prologue-doors.png') });
    await page.keyboard.press('Escape');
    await page.getByTestId('prologue').waitFor({ state: 'detached', timeout: 2000 });
  });
  await step('menu lists the games and the scare count', async () => {
    await page.getByRole('button', { name: /Haunted Chess/ }).waitFor();
    await page.getByText(/scares? lurking/).waitFor();
    await page.waitForTimeout(400);
    await shot('02-menu');
  });
  await step('chess setup and a first move', async () => {
    await page.getByRole('button', { name: /Haunted Chess/ }).click();
    await page.getByText('Prepare the séance').waitFor();
    await shot('03-setup');
    await page.getByText('Begin the séance').click();
    await page.locator('[data-square="e2"]').click();
    await shot('04-select');
    await page.locator('[data-square="e4"]').click();
    await page.waitForFunction(() => !document.querySelector('.board.thinking'), null, { timeout: 8000 });
    await shot('05-board');
  });
  let fenBefore = '';
  await step('typing "boo" forces a scare that covers the game', async () => {
    fenBefore = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-square]')).map((e) => e.getAttribute('aria-label')).join('|'),
    );
    await page.keyboard.type('boo');
    await page.locator('.scare-overlay').waitFor({ timeout: 2000 });
    await page.waitForTimeout(250);
    await shot('06-scare');
  });
  await step('scare ends on its own and the board is unchanged', async () => {
    await page.locator('.scare-overlay').waitFor({ state: 'detached', timeout: 35000 });
    const after = await page.evaluate(() =>
      Array.from(document.querySelectorAll('[data-square]')).map((e) => e.getAttribute('aria-label')).join('|'),
    );
    if (after !== fenBefore) throw new Error('board changed during the scare');
  });
  await step('omens: typing "omen" shows the Watcher and a possession, and the board does not change', async () => {
    const labels = () =>
      page.evaluate(() => Array.from(document.querySelectorAll('[data-square]')).map((e) => e.getAttribute('aria-label')).join('|'));
    const before = await labels();
    await page.mouse.move(560, 470);
    const seen = new Set();
    for (let i = 0; i < 8 && !(seen.has('watcher') && seen.has('possession')); i++) {
      await page.keyboard.type('omen');
      await page.waitForTimeout(700);
      const kind = await page.evaluate(() =>
        document.querySelector('[data-testid="watcher"]') ? 'watcher'
          : document.querySelector('[data-testid="phantom"]') ? 'possession'
          : document.querySelector('.house-dim') ? 'disturbance' : null,
      );
      if (kind && !seen.has(kind)) {
        // the Watcher fades in slowly; the phantom is mid-slide right now
        if (kind === 'watcher') await page.waitForTimeout(800);
        await page.screenshot({ path: join(outDir, `13-omen-${kind}.png`) });
      }
      if (kind) seen.add(kind);
      await page.waitForFunction(
        () => !document.querySelector('[data-testid="watcher"], [data-testid="phantom"], .house-dim'),
        null,
        { timeout: 6000 },
      );
    }
    if (!seen.has('watcher') || !seen.has('possession')) throw new Error(`saw only: ${[...seen].join(', ')}`);
    if ((await labels()) !== before) throw new Error('board changed during an omen');
  });
  await step('the house remembers: resign, and the menu mentions it', async () => {
    await page.getByRole('button', { name: /Resign/ }).click();
    await page.getByRole('button', { name: /Leave/ }).click();
    const text = await page.getByTestId('house-greeting').textContent();
    if (!/took your soul/.test(text ?? '') || !/1 scare survived/.test(text ?? '')) throw new Error(`greeting: ${text}`);
    await shot('02b-menu-remembers');
  });
  await step('crypt imports a clip and the count goes up', async () => {
    await page.getByRole('button', { name: /Crypt of Clips/ }).click();
    const countText = await page.getByTestId('scare-count').textContent();
    const before = parseInt(countText ?? '0', 10);
    await page.getByTestId('file-input').setInputFiles([
      { name: 'signal-lost-copy.mp4', mimeType: 'video/mp4', buffer: readFileSync(join(root, 'public', 'scares', 'signal-lost.mp4')) },
      { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('not a scare') },
    ]);
    await page.getByText(/new scare now lurking/).waitFor({ timeout: 15000 });
    const after = parseInt((await page.getByTestId('scare-count').textContent()) ?? '0', 10);
    if (after !== before + 1) throw new Error(`count ${before} -> ${after}`);
    await page.getByText(/notes\.txt/).waitFor();
    await shot('07-crypt');
  });
  await step('flashlight maze: walk, forced scare, same position after', async () => {
    await page.getByRole('button', { name: /Back/ }).click();
    await page.getByRole('button', { name: /Flashlight Maze/ }).click();
    await page.getByText('Into the dark').waitFor();
    await shot('10-maze-setup');
    await page.getByText('Enter the dark').click();
    const canvas = page.locator('canvas.maze-canvas');
    const start = await canvas.getAttribute('data-player');
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(900);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(300);
    const moved = await canvas.getAttribute('data-player');
    if (moved === start) throw new Error('player did not move');
    await shot('11-maze');
    await page.keyboard.type('boo');
    await page.locator('.scare-overlay').waitFor({ timeout: 2000 });
    await page.keyboard.down('ArrowDown'); // input during a scare must be ignored
    await page.locator('.scare-overlay').waitFor({ state: 'detached', timeout: 35000 });
    await page.keyboard.up('ArrowDown');
    await page.waitForTimeout(300);
    const after = await canvas.getAttribute('data-player');
    if (after !== moved) throw new Error(`moved during the scare: ${moved} -> ${after}`);
    await page.getByRole('button', { name: /Leave/ }).click();
  });
  await step('settings screen', async () => {
    await page.getByRole('button', { name: /House Rules/ }).click();
    await shot('08-settings');
  });
  await step('small screen layout', async () => {
    await page.setViewportSize({ width: 375, height: 760 });
    await page.getByRole('button', { name: /Back/ }).click();
    await page.getByRole('button', { name: /Haunted Chess/ }).click();
    await page.getByText('Begin the séance').click();
    await shot('09-mobile-board');
    await page.getByRole('button', { name: /Leave/ }).click();
    await page.getByRole('button', { name: /Flashlight Maze/ }).click();
    await page.getByText('Enter the dark').click();
    await page.waitForTimeout(300);
    await shot('12-mobile-maze');
  });
  const real = errors.filter((e) => !/favicon|Failed to load resource/.test(e));
  if (real.length) {
    failed = true;
    console.error('  ✗ console errors:\n    ' + real.join('\n    '));
  }
} finally {
  await browser.close();
  server.close();
}
console.log(failed ? '\n👻 smoke FAILED' : `\n🕯  smoke passed. Screenshots: ${outDir}`);
process.exit(failed ? 1 : 0);
