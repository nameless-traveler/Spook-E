#!/usr/bin/env node
// Records chess square geometry (a8, h1, board) at desktop and phone sizes, so a visual change can
// prove it did not move or resize any click target. Usage: node scripts/geometry-chess.mjs <distDir> <out.json>
/* global document */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { serveDist } from './serve-dist.mjs';

const server = await serveDist(resolve(process.argv[2] ?? 'dist'));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const out = {};
try {
  for (const [name, width, height] of [['desktop', 1280, 800], ['mobile', 375, 760]]) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    await ctx.addInitScript(() => sessionStorage.setItem('spook-e:prologue', '1'));
    const page = await ctx.newPage();
    await page.goto(server.url);
    await page.getByRole('button', { name: 'I dare to enter' }).click();
    await page.getByRole('button', { name: /Haunted Chess/ }).click();
    await page.getByText('Begin the séance').click();
    await page.waitForTimeout(500);
    out[name] = await page.evaluate(() => {
      const box = (sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return { w: +r.width.toFixed(2), h: +r.height.toFixed(2) };
      };
      return { a8: box('[data-square="a8"]'), h1: box('[data-square="h1"]'), board: box('.board') };
    });
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
writeFileSync(process.argv[3] ?? 'geometry.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out));
