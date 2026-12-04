<p align="center"><img src="public/logo.svg" width="160" alt="Spook-E ghost logo"></p>

<h1 align="center">Spook-E</h1>

<p align="center"><strong>Play a quiet little game. Something is watching.</strong></p>

Spook-E is a small, haunted game room in your browser. You sit down for a calm game of chess
against a ghostly opponent, or feel your way through a pitch-dark maze with a failing flashlight,
and at a moment nobody can predict a full-screen jump scare tears
through the screen. When it's gone, your game is exactly where you left it, and the waiting
starts again.

Built for **Kiroween 2026**, category **Costume Contest**, with [Kiro](https://kiro.dev).

- **Live demo:** https://nameless-traveler.github.io/Spook-E/
- **Demo video:** _YouTube link goes here_

> ## ⚠ Content warning
> Spook-E shows **sudden jump scares** with frightening faces, **flashing images** and **loud
> screams**. Scares play at 75% of the app's output volume. Not recommended for people with
> photosensitive epilepsy or heart conditions. Press <kbd>Esc</kbd> to end a scare early.

## How to play

1. Open the live demo (desktop Chrome, Edge, Firefox or Safari; phones work too).
2. Read the warning and click **I dare to enter**. That click also lets the browser play sound.
3. Pick a game:
   - **Haunted Chess:** choose **Beginner**, **Intermediate** or **Hard** and your colour. Click a
     piece, then one of its glowing squares. Pawns that reach the far side become queens.
   - **Flashlight Maze** (no chess needed): choose a maze size, then move with the arrow keys or
     WASD (on-screen arrows on phones). Your flashlight only lights what's in front of you, and
     walls block it. The faint green glints are keys. Collect them all, then reach the door.
     Something may be watching you from the dark.
4. Keep playing. You will be interrupted.

**For judges and demos:** type `boo` during a game to summon a scare immediately. Settings lets
you shorten the random gap (for example 5–20 seconds) so scares come quickly.

## What makes it tick

- **Truly unpredictable scares.** Each gap is random between a minimum and a maximum (default
  20 s – 4 min). Only real play time counts: the countdown stops while you're paused, in the
  setup screen, after the game ends, or in another tab. Nothing happens in the first 15 seconds
  of a game, and two scares can never overlap.
- **Fixed loudness.** Every scare plays at exactly 75% of the app's output, whatever the game
  volume slider says. Videos get `volume = 0.75`; generated screams pass a limiter and a 0.75 gain.
  A web page cannot (and should not) change your computer's system volume, so it doesn't try.
- **Freeze and resume.** While a scare plays, the game receives `paused = true`: no input, no
  opponent moves, no timers. Afterwards it continues from the same position.
- **It never comes up empty.** Four scares are drawn and voiced in code (canvas + Web Audio), so
  there's always something to show. A clip that fails to load or play is replaced by one of them.
- **A haunted interface.** Drifting fog, film grain, a flickering title, legal moves that glow
  like will-o'-wisps, an opponent that "ponders", and copy written in the house's voice.

## Add your own scares

### In the app: the Crypt of Clips

Open **Crypt of Clips** from the menu. You can:

- **Add clips:** pick several files at once.
- **Import a folder:** choose a whole folder; unsupported files are skipped and listed.
- **Drag and drop** files or folders onto the drop zone.
- **Preview** any scare (at 75% volume, Esc to stop).
- **Switch scares on or off**, and **remove** your own uploads.
- See how many scares are lurking: the number is exactly what can strike next.

Supported: video `.mp4 .webm .mov .m4v .ogv`, images `.png .jpg .jpeg .gif .webp .avif`. An image
can be paired with a sound file of the same name (`ghoul.png` + `ghoul.mp3`); without one, a
generated scream plays. Uploads are stored in your browser (IndexedDB) on that device only.

### Bundled with the site

Drop files into `public/scares/` (sub-folders are fine) and rebuild. A manifest is generated
automatically before `dev` and `build`; bad files are skipped with a warning. **Only add clips you
own or that are licensed for redistribution, and list each one in [`CREDITS.md`](CREDITS.md).**

## Add a new game

```bash
npm run new-game flashlight-maze "Flashlight Maze"
```

This creates `src/games/flashlight-maze/`. The registry discovers every `src/games/*/index.ts`
automatically, checks it against the game contract and skips it with a warning if it's broken, so
a new game can never take the others down. Each game also runs inside its own error boundary.
The contract is small (see [`.kiro/steering/game-contract.md`](.kiro/steering/game-contract.md)):

```ts
export const meta = { id: 'flashlight-maze', title: 'Flashlight Maze', description: '…', icon: '🔦' };
export const Component = MazeGame; // receives { paused, gameVolume, onPhaseChange, onExit }
```

## How Kiro was used

The full write-up is in [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md). In short:

- **Spec-driven development:** `.kiro/specs/` holds requirements, design and tasks for the scare
  engine, the chess game, the Flashlight Maze and the clip library. Requirements are numbered and referenced by tests.
- **Steering:** `.kiro/steering/` keeps Kiro consistent on the product rules, stack, structure, the
  game contract, the design language and the non-negotiable scare rules (0.75 volume, never empty).
- **Agent hooks:** `.kiro/hooks/` runs tests on save, type-checks before Kiro finishes, rebuilds
  the scare manifest and checks credits when a clip is added, and runs the submission checklist.
- **MCP:** Playwright MCP lets Kiro open the app in Chromium and look at the screens it built.
- **Custom agent:** `spook-reviewer` reviews changes against the steering rules.
- **Property-based testing:** fast-check covers the scheduler, picker, settings, file import,
  manifest parsing, chess-engine legality, maze solvability and "light never passes through walls".

## Built with

| Package | Why | Licence |
| --- | --- | --- |
| [react](https://react.dev), react-dom | UI | MIT |
| [chess.js](https://github.com/jhlywa/chess.js) | Chess rules and move generation | BSD-2-Clause |
| [idb](https://github.com/jakearchibald/idb) | IndexedDB storage for uploaded clips | ISC |
| [@fontsource/creepster](https://fontsource.org/fonts/creepster) | Creepster display font | OFL-1.1 |
| Vite, TypeScript, Vitest, jsdom, Testing Library, fast-check, fake-indexeddb, ESLint, typescript-eslint, Playwright | Build, tests and tooling (dev only) | MIT / Apache-2.0 |

No other pre-existing code is included. The chess opponent (alpha-beta search with
piece-square tables), the Flashlight Maze and all scares were written for this project during the hackathon.
The search reads chess.js's internal move generator for speed; a property test checks it agrees
with the public API, and chess.js is pinned to the tested version.

## Development

Requires Node.js 22.18+ (Node 24 recommended) and npm.

```bash
npm install
npm run dev               # local dev server
npm test                  # unit + property tests (Vitest, fast-check)
npm run check             # TypeScript + ESLint
npm run build             # production build in dist/
npm run smoke             # real-browser run (Playwright Chromium) with screenshots in test-results/smoke/
npm run submission:check  # Kiroween checklist: license, .kiro, README, credits, build
```

Deployment: pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds with the
right base path and publishes to GitHub Pages (enable *Settings → Pages → Source: GitHub Actions*).

## Project layout

```
src/core/scare/      scheduler, picker, generated scares, overlay, director
src/core/library/    bundled manifest, IndexedDB uploads, import planning, Crypt state
src/games/           registry, contract, one folder per game (chess/, maze/)
src/screens/         warning gate, menu, game screen, crypt, settings
public/scares/       bundled clips (+ generated manifest.json)
scripts/             manifest, credits, scaffold, smoke and submission checks
.kiro/               specs, steering, hooks, agents, settings
```

## Credits and licence

Clip and font credits: [`CREDITS.md`](CREDITS.md). Code: [MIT](LICENSE) © 2026 nameless-traveler.
