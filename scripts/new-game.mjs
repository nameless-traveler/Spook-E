#!/usr/bin/env node
// Scaffold a new game: npm run new-game <id> ["Optional Title"]
// Creates src/games/<id>/ from scripts/templates/game/. The registry picks it up automatically.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const [id, titleArg] = process.argv.slice(2);

if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
  console.error('Usage: npm run new-game <id> ["Title"]   (id: lowercase kebab-case, e.g. "flashlight-maze")');
  process.exit(1);
}
const dir = join(root, 'src', 'games', id);
if (existsSync(dir)) {
  console.error(`src/games/${id} already exists; nothing changed.`);
  process.exit(1);
}
const words = id.split('-');
const title = titleArg || words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const component = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('') + 'Game';
const fill = (tpl) =>
  readFileSync(join(root, 'scripts', 'templates', 'game', tpl), 'utf8')
    .replaceAll('__ID__', id)
    .replaceAll('__TITLE__', title.replaceAll("'", "\\'"))
    .replaceAll('__COMPONENT__', component);

mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'index.ts'), fill('index.ts.tpl'));
writeFileSync(join(dir, `${component}.tsx`), fill('Component.tsx.tpl'));
console.log(`🕯  Created src/games/${id}/ (${component}). It will appear on the menu on the next reload.`);
