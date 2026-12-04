#!/usr/bin/env node
// Warns about files in public/scares/ that CREDITS.md does not mention.
// Never fails (exit 0): it is a reminder, used by the scare-clip-added Kiro hook.
// Pass --strict to exit 1 when something is missing (used by submission:check).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const scares = join(root, 'public', 'scares');
const IGNORED = new Set(['manifest.json', 'README.md', '.gitkeep']);
const credits = existsSync(join(root, 'CREDITS.md')) ? readFileSync(join(root, 'CREDITS.md'), 'utf8') : '';

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((e) => {
    if (e.startsWith('.')) return [];
    const full = join(dir, e);
    return statSync(full).isDirectory() ? walk(full) : [relative(scares, full).split(sep).join('/')];
  });
}

const missing = walk(scares).filter((f) => !IGNORED.has(f) && !credits.includes(f));
if (missing.length === 0) {
  console.log('🕯  CREDITS.md covers every bundled scare.');
} else {
  console.warn('⚠  These bundled scares are not credited in CREDITS.md (add source + licence before shipping):');
  for (const f of missing) console.warn(`   - ${f}`);
  if (process.argv.includes('--strict')) process.exit(1);
}
