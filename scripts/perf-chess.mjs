#!/usr/bin/env node
// Compare rendering cost of two builds. Usage: node scripts/perf-chess.mjs <distDir> <label> [throttle...]
// Headless Chromium may draw without the GPU here, so only before/after comparisons are meaningful.
/* global document, requestAnimationFrame */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { serveDist } from './serve-dist.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(process.argv[2] ?? join(root, 'dist'));
const label = process.argv[3] ?? 'run';
const throttles = (process.argv.slice(4).length ? process.argv.slice(4) : ['1']).map(Number);
const outDir = join(root, 'test-results', 'perf');
mkdirSync(outDir, { recursive: true });

const server = await serveDist(dist);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const METRICS = ['TaskDuration', 'ScriptDuration', 'RecalcStyleDuration', 'LayoutDuration'];

async function measure(page, cdp, ms) {
  const before = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const frames = await page.evaluate(
    (dur) =>
      new Promise((done) => {
        const times = [];
        let last = performance.now();
        const end = last + dur;
        const step = (now) => {
          times.push(now - last);
          last = now;
          if (now < end) requestAnimationFrame(step);
          else done(times);
        };
        requestAnimationFrame(step);
      }),
    ms,
  );
  const after = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const sorted = [...frames].sort((a, b) => a - b);
  const r = {
    fps: +(frames.length / (ms / 1000)).toFixed(1),
    p95: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1),
    over50: frames.filter((t) => t > 50).length,
  };
  for (const k of METRICS) r[k] = +(((after[k] ?? 0) - (before[k] ?? 0)) * 1000).toFixed(0);
  return r;
}

const results = [];
try {
  for (const throttle of throttles) {
    for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 375, 760]]) {
      const ctx = await browser.newContext({ viewport: { width, height } });
      await ctx.addInitScript(() => {
        localStorage.setItem('spook-e:settings:v1', JSON.stringify({ minGapSec: 1800, maxGapSec: 1800, gameVolume: 0 }));
        sessionStorage.setItem('spook-e:prologue', '1');
      });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Performance.enable');
      await page.goto(server.url);
      await page.getByRole('button', { name: 'I dare to enter' }).click();
      await page.getByRole('button', { name: /Haunted Chess/ }).waitFor();
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
      const run = async (scenario, ms) => {
        await page.waitForTimeout(1000);
        results.push({ scenario: `${scenario} (${name})`, throttle, ...(await measure(page, cdp, ms)) });
      };
      if (name === 'desktop') await run('menu at rest', 5000);
      await page.getByRole('button', { name: /Haunted Chess/ }).click();
      await page.getByText('Begin the séance').click();
      await run('chess at rest', 5000);
      if (name === 'desktop') {
        await page.locator('[data-square="e2"]').click();
        await page.locator('[data-square="e4"]').click();
        results.push({ scenario: 'spirit thinking (desktop)', throttle, ...(await measure(page, cdp, 1500)) });
        await page.waitForFunction(() => !document.querySelector('.board.thinking'), null, { timeout: 15000 });
        await page.mouse.move(640, 790);
        await page.keyboard.type('omen');
        results.push({ scenario: 'chess with an omen (desktop)', throttle, ...(await measure(page, cdp, 3000)) });
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
writeFileSync(join(outDir, `${label}.json`), JSON.stringify(results, null, 2));
console.log(`\n${label} (${dist})`);
console.log('| scenario | CPU | fps | p95 frame ms | frames >50 ms | task ms | script ms | style ms | layout ms |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const r of results) {
  console.log(`| ${r.scenario} | ${r.throttle}× | ${r.fps} | ${r.p95} | ${r.over50} | ${r.TaskDuration} | ${r.ScriptDuration} | ${r.RecalcStyleDuration} | ${r.LayoutDuration} |`);
}
