#!/usr/bin/env node
// Records the README media in a real Chromium: docs/media/hero.png, docs/media/gameplay.gif and
// docs/media/scare.png. The GIF never contains a scare (it autoplays; flashing is a photosensitivity
// risk). Natural scares are pushed out to 30 minutes for the recording; only the still uses `boo`.
// Usage: npm run build && node scripts/capture-media.mjs   (needs ffmpeg on PATH)
/* global document */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serveDist } from './serve-dist.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const media = join(root, 'docs', 'media');
const tmp = join(root, 'test-results', 'capture');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/ missing: run `npm run build` first');
  process.exit(1);
}
mkdirSync(media, { recursive: true });
rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

const server = await serveDist(dist);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
const W = 1280;
const H = 720;
const noScares = () =>
  localStorage.setItem('spook-e:settings:v1', JSON.stringify({ minGapSec: 1800, maxGapSec: 1800, gameVolume: 0.6 }));

/** Move the pointer slowly so the portrait's eyes follow it. */
async function glide(page, from, to, steps = 25) {
  for (let i = 0; i <= steps; i++) {
    await page.mouse.move(from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps);
    await page.waitForTimeout(30);
  }
}

const omenNow = (page) =>
  page.evaluate(() =>
    document.querySelector('[data-testid="watcher"]') ? 'watcher'
      : document.querySelector('[data-testid="phantom"]') ? 'possession'
      : document.querySelector('.house-dim') ? 'disturbance' : null,
  );

try {
  // ---------- the GIF ----------
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: tmp, size: { width: W, height: H } } });
  await ctx.addInitScript(noScares);
  const page = await ctx.newPage();
  // The 6 % film grain changes every pixel of every frame, which GIF cannot compress. Leave it out here only.
  await page.addInitScript(() =>
    document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = '.grain{display:none!important}';
      document.head.append(s);
    }),
  );
  const t0 = Date.now();
  await page.goto(server.url);
  await page.getByRole('button', { name: 'I dare to enter' }).waitFor();
  await page.mouse.move(640, 700);
  const gifStart = (Date.now() - t0) / 1000;
  await page.getByRole('button', { name: 'I dare to enter' }).click();
  await page.getByTestId('prologue').waitFor({ state: 'detached', timeout: 9000 });
  await glide(page, [640, 700], [300, 200]);
  await glide(page, [300, 200], [1100, 250]);
  await page.getByRole('button', { name: /Haunted Chess/ }).click();
  await page.waitForTimeout(900);
  await page.getByText('Begin the séance').click();
  await page.waitForTimeout(500);
  await page.locator('[data-square="e2"]').click();
  await page.waitForTimeout(500);
  await page.locator('[data-square="e4"]').click();
  await page.waitForFunction(() => !document.querySelector('.board.thinking'), null, { timeout: 8000 });
  await page.mouse.move(600, 450);
  const seen = new Set();
  for (let i = 0; i < 8 && seen.size < 3; i++) {
    await page.keyboard.type('omen');
    await page.waitForTimeout(400);
    const kind = await omenNow(page);
    if (kind) seen.add(kind);
    if (kind === 'watcher') {
      await page.waitForTimeout(1600);
      // reach toward it: it slips away
      const box = await page.getByTestId('watcher').boundingBox();
      if (box) await glide(page, [600, 450], [box.x + box.width / 2, box.y + box.height / 2], 20);
    }
    await page.waitForFunction(() => !document.querySelector('[data-testid="watcher"], [data-testid="phantom"], .house-dim'), null, { timeout: 6000 });
    await page.waitForTimeout(500);
    await page.mouse.move(600, 450);
  }
  await page.getByRole('button', { name: /Leave/ }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: /Flashlight Maze/ }).click();
  await page.waitForTimeout(700);
  await page.getByText('Enter the dark').click();
  for (const key of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowUp']) {
    await page.keyboard.down(key);
    await page.waitForTimeout(650);
    await page.keyboard.up(key);
  }
  await page.waitForTimeout(500);
  const gifEnd = (Date.now() - t0) / 1000;
  const video = page.video();
  await ctx.close();
  const webm = await video.path();
  console.log(`  omens recorded: ${[...seen].join(', ')}`);

  const gif = join(media, 'gameplay.gif');
  const encode = (fps, width, colors = 96) =>
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-ss', gifStart.toFixed(2), '-t', (gifEnd - gifStart).toFixed(2), '-i', webm,
      '-vf', `fps=${fps},scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=${colors}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
      '-loop', '0', gif,
    ]);
  encode(10, 720);
  if (statSync(gif).size > 5 * 1024 * 1024) encode(8, 600);
  if (statSync(gif).size > 5 * 1024 * 1024) encode(7, 520, 64);
  console.log(`  ✓ gameplay.gif ${(statSync(gif).size / 1024 / 1024).toFixed(1)} MB, ${(gifEnd - gifStart).toFixed(0)} s`);

  // ---------- the hero image and the scare still ----------
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx2.addInitScript(noScares);
  await ctx2.addInitScript(() => sessionStorage.setItem('spook-e:prologue', '1'));
  const p2 = await ctx2.newPage();
  await p2.goto(server.url);
  await p2.getByRole('button', { name: 'I dare to enter' }).click();
  await p2.getByRole('button', { name: /Haunted Chess/ }).click();
  await p2.getByText('Begin the séance').click();
  for (const [a, b] of [['e2', 'e4'], ['g1', 'f3']]) {
    await p2.locator(`[data-square="${a}"]`).click();
    await p2.locator(`[data-square="${b}"]`).click();
    await p2.waitForFunction(() => !document.querySelector('.board.thinking'), null, { timeout: 8000 });
  }
  await p2.mouse.move(1000, 120);
  // wait for the Watcher to stand in the window or the doorway for the hero shot
  for (let i = 0; i < 8; i++) {
    await p2.keyboard.type('omen');
    await p2.waitForTimeout(400);
    if ((await omenNow(p2)) === 'watcher') {
      await p2.waitForTimeout(1500);
      break;
    }
    await p2.waitForFunction(() => !document.querySelector('[data-testid="watcher"], [data-testid="phantom"], .house-dim'), null, { timeout: 6000 });
  }
  await p2.screenshot({ path: join(media, 'hero.png') });
  console.log('  ✓ hero.png');
  await p2.waitForFunction(() => !document.querySelector('[data-testid="watcher"], [data-testid="phantom"], .house-dim'), null, { timeout: 6000 });
  await p2.keyboard.type('boo');
  await p2.locator('.scare-overlay').waitFor({ timeout: 2000 });
  await p2.waitForTimeout(450);
  await p2.screenshot({ path: join(media, 'scare.png') });
  console.log('  ✓ scare.png');
  await ctx2.close();
} finally {
  await browser.close();
  server.close();
  for (const f of existsSync(tmp) ? readdirSync(tmp) : []) rmSync(join(tmp, f), { force: true });
}
