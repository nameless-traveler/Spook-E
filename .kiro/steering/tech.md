# Tech stack and conventions

- **Runtime:** static web app. React 19 + TypeScript 6 + Vite 8. No backend, no accounts, no tracking.
- **Hosting:** GitHub Pages via GitHub Actions. Vite `base` comes from `VITE_BASE` (set in CI to `/<repo>/`).
  Always build asset URLs from `import.meta.env.BASE_URL`, never from a hard-coded `/`.
- **Libraries (keep this list in sync with README "Built with"):**
  - `chess.js` (BSD-2) for chess rules. Do **not** add Stockfish or any GPL code.
  - `idb` (ISC) for IndexedDB. `@fontsource/creepster` (OFL) for the display font.
  - Dev: Vitest, jsdom, Testing Library, fast-check, fake-indexeddb, ESLint, typescript-eslint, Playwright.
- **Node scripts** in `scripts/*.mjs` may import erasable-syntax `.ts` files from `src/` directly
  (Node 24+ strips types). Keep such shared files free of enums, namespaces and parameter properties.

## Commands

- `npm run dev` – dev server (regenerates the scare manifest first)
- `npm test` – Vitest, single run. `npm run check` – `tsc` + ESLint.
- `npm run build` – production build. `npm run smoke` – Playwright smoke run against a preview build.
- `npm run new-game <id>` – scaffold a game. `npm run submission:check` – hackathon checklist.

## Code rules

- Strict TypeScript, no `any` unless commented. Pure logic lives in plain `.ts` modules with an
  injectable `rng: () => number` so it can be property-tested; React components stay thin.
- Property-based tests (fast-check) for anything with an invariant: scheduler, picker, settings
  parsing, file classification, chess engine legality, maze solvability.
- Never let one failure cascade: wrap games in an error boundary, wrap media playback in a fallback,
  validate anything read from localStorage, IndexedDB, files or the manifest.
- Commit after every task with a clear message. Never rewrite history.
