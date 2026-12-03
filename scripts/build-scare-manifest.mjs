#!/usr/bin/env node
// Scans public/scares/ and writes public/scares/manifest.json.
// Runs before `npm run dev` / `npm run build` and from the scare-clip-added Kiro hook.
// Never fails the build because of a bad clip: unsupported files are reported and skipped.
import { readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyName, baseName, titleFromName } from '../src/core/scare/fileTypes.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const scaresDir = join(root, 'public', 'scares');
const IGNORED = new Set(['manifest.json', 'README.md', '.gitkeep']);

if (!existsSync(scaresDir)) mkdirSync(scaresDir, { recursive: true });

/** Recursively list files (relative, forward slashes). */
function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('.')) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full));
    else out.push(relative(scaresDir, full).split(sep).join('/'));
  }
  return out;
}

const files = walk(scaresDir).filter((f) => !IGNORED.has(f));
const audioByBase = new Map();
for (const f of files) {
  if (classifyName(f) === 'audio') {
    const dir = f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : '';
    audioByBase.set(dir + baseName(f).toLowerCase(), f);
  }
}

const clips = [];
const skipped = [];
const usedAudio = new Set();
for (const f of files.sort()) {
  const kind = classifyName(f);
  if (kind === 'audio') continue;
  if (kind === null) {
    skipped.push(f);
    continue;
  }
  const dir = f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : '';
  const clip = { id: `bundled:${f}`, title: titleFromName(f), kind, file: f };
  if (kind === 'image') {
    const audio = audioByBase.get(dir + baseName(f).toLowerCase());
    if (audio) {
      clip.audioFile = audio;
      usedAudio.add(audio);
    }
  }
  clips.push(clip);
}
for (const [, audio] of audioByBase) {
  if (!usedAudio.has(audio)) skipped.push(`${audio} (audio needs an image with the same name)`);
}

writeFileSync(join(scaresDir, 'manifest.json'), JSON.stringify({ version: 1, clips }, null, 2) + '\n');
console.log(`👻 scare manifest: ${clips.length} bundled clip(s)`);
for (const s of skipped) console.warn(`   skipped: ${s}`);
