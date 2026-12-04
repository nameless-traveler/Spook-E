#!/usr/bin/env node
// Kiroween 2026 submission checklist. Run: npm run submission:check
// Checks what the official rules require of the repository. Exit 1 if anything fails.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : '');
const results = [];
const check = (name, ok, hint = '') => results.push({ name, ok: Boolean(ok), hint });

const license = read('LICENSE');
check('MIT LICENSE file at the root', /MIT License/.test(license) && /Permission is hereby granted/.test(license));

check('.kiro/ exists with specs, steering and hooks', ['specs', 'steering', 'hooks'].every((d) => existsSync(join(root, '.kiro', d))));

const gitignore = read('.gitignore');
const ignoresKiro = gitignore.split('\n').some((l) => /^\s*\/?\.kiro(\/|\s*$)/.test(l));
const sh = (cmd) => {
  try {
    return { ok: true, out: execSync(cmd, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() };
  } catch {
    return { ok: false, out: '' };
  }
};
const gitIgnoredKiro = sh('git check-ignore -q .kiro/steering/product.md').ok;
check('.kiro/ is NOT git-ignored', !ignoresKiro && !gitIgnoredKiro, 'remove .kiro from .gitignore');

const trackedKiro = sh('git ls-files .kiro').out.split('\n').filter(Boolean).length;
check('.kiro/ files are committed', trackedKiro > 0, 'git add .kiro && git commit');

const readme = read('README.md');
for (const section of ['How to play', 'Add your own scares', 'Add a new game', 'Built with', 'How Kiro was used', 'Content warning']) {
  check(`README has "${section}"`, readme.toLowerCase().includes(section.toLowerCase()));
}
check('docs/KIRO_USAGE.md write-up exists', read('docs/KIRO_USAGE.md').length > 500);

const pkg = JSON.parse(read('package.json') || '{}');
const deps = Object.keys({ ...pkg.dependencies });
check('every runtime dependency is listed in README "Built with"', deps.every((d) => readme.includes(d)), deps.filter((d) => !readme.includes(d)).join(', '));

let creditsOk = true;
try {
  execSync('node scripts/check-credits.mjs --strict', { cwd: root, stdio: 'ignore' });
} catch {
  creditsOk = false;
}
check('every bundled scare is credited in CREDITS.md', creditsOk, 'run node scripts/check-credits.mjs');

check('deploy workflow for GitHub Pages', existsSync(join(root, '.github', 'workflows')) && readdirSync(join(root, '.github', 'workflows')).length > 0);

if (!process.argv.includes('--no-build')) {
  let built = true;
  try {
    execSync('npm run build', { cwd: root, stdio: 'ignore', env: { ...process.env, VITE_BASE: '/spook-e-check/' } });
  } catch {
    built = false;
  }
  check('production build succeeds under a sub-path base', built && read('dist/index.html').includes('/spook-e-check/'));
}

const remote = sh('git remote get-url origin').out;
check('git remote points at GitHub', /github\.com[:/]/.test(remote), 'not set yet (needed before submitting)');

let failed = 0;
for (const r of results) {
  if (!r.ok) failed++;
  console.log(`${r.ok ? '✔' : '✖'} ${r.name}${!r.ok && r.hint ? `  → ${r.hint}` : ''}`);
}
console.log(failed ? `\n👻 ${failed} check(s) failed` : '\n🕯  Ready to haunt the judges.');
process.exit(failed ? 1 : 0);
