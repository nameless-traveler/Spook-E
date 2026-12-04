<p align="center"><img src="public/logo.svg" width="120" alt="Spook-E ghost logo"></p>

<h1 align="center">Spook-E</h1>

<p align="center"><strong>The House That Plays Back</strong><br>
<em>Play a quiet little game. Something is watching.</em></p>

<p align="center"><img src="docs/media/hero.png" width="860" alt="The parlour: an antique chessboard set into a thick wooden table, lit by one candle at its corner, in a dark room with a rain-streaked window and a doorway."></p>

Spook-E is a haunted house that happens to contain games. **The house is the main character.**
It watches you, it remembers your games and, now and then, it interferes.

- **The Parlour (Haunted Chess):** sit down at an antique board set into a heavy table, by the
  light of one candle. Your opponent is never seen. You only know it is there because its pieces
  move, and because a faint green light on the far side of the board grows while it thinks.
- **The Cellar (Flashlight Maze):** feel your way through the dark with a failing flashlight.
  No chess needed.
- **The Crypt (Crypt of Clips):** the house's collection of memories: the faces that may return.
- **House Rules (Settings):** how often the house may strike, and whether it should forget you.

The house speaks in two voices. **Omens** are quiet: the moonlight in the rainy window flickers
and, for a few seconds, a tall dark figure stands motionless behind the glass (on the menu too), the candles gutter, one of your pieces slides across the board by
itself and then slips back. **Scares** are loud: at a moment nobody can predict, a full-screen
jump scare tears through the screen. When either is over, your game is exactly where you left it.

Built for **Kiroween 2026**, category **Costume Contest**, with [Kiro](https://kiro.dev).

- **Live demo:** https://nameless-traveler.github.io/Spook-E/
- **Demo video:** _YouTube link goes here_

<p align="center"><img src="docs/media/gameplay.gif" width="720" alt="The doors of the house open by candlelight, the portrait's eyes follow the pointer, a chess piece moves by itself and returns, a figure appears in the window and slips away, then the flashlight maze in the cellar."></p>

> ## ⚠ Content warning
> Spook-E shows **sudden jump scares** with frightening faces, **flashing images** and **loud
> screams**. Scares play at 75% of the app's output volume. Not recommended for people with
> photosensitive epilepsy or heart conditions. Press <kbd>Esc</kbd> to end a scare early.
> The animated GIF above contains no scares.

<details>
<summary>What a scare looks like (still image, frightening)</summary>
<p><img src="docs/media/scare.png" width="640" alt="A generated jump scare: a pale distorted face fills the screen."></p>
</details>

## How to play

1. Open the live demo (desktop Chrome, Edge, Firefox or Safari; phones work too).
2. Read the warning and click **I dare to enter**. That click also lets the browser play sound.
   The doors of the house open (any key skips this).
3. Choose a door:
   - **Haunted Chess:** choose **Beginner**, **Intermediate** or **Hard** and your colour. Click a
     piece, then one of its glowing squares. Pawns that reach the far side become queens.
   - **Flashlight Maze:** choose a maze size, then move with the arrow keys or WASD (on-screen
     arrows on phones). The flashlight only lights what's in front of you, and walls block it.
     The faint green glints are keys. Collect them all, then reach the door.
4. Keep playing. You will be interrupted.

**For judges and demos:** type `boo` during a game to summon a scare, and `omen` to summon an
omen (the Watcher, the guttering candles or a possessed piece). House Rules lets you shorten the
random gap between scares (for example 5–20 seconds).

## What makes it tick

- **The house is the interface.** Every screen is a room: the parlour (damask wallpaper, wood
  panelling, candles, a rainy moonlit window, a portrait whose eyes follow your pointer, a dark
  doorway), the cold cellar and the low-lit crypt. All of it is original CSS and inline SVG, it
  animates only `transform` and `opacity`, and it goes still under *reduced motion*.
- **Omens never touch the game.** The possessed piece is computed from a *copy* of the position;
  a property test checks that the real board, history, turn and legal moves are identical
  afterwards. Omens have their own random schedule, their own grace period and a cool-down after
  each scare; a scare cancels a showing omen at once; another property test checks that the scare
  schedule is the same with and without omens.
- **Truly unpredictable scares.** Each gap is random between a minimum and a maximum (default
  20 s – 4 min). Only real play time counts: the countdown stops while you're paused, in the
  setup screen, after the game ends or in another tab. Nothing happens in the first 15 seconds
  of a game, and two scares can never overlap.
- **Fixed loudness.** Every scare plays at exactly 75% of the app's output, whatever the game
  volume slider says. Videos get `volume = 0.75`; generated screams pass a limiter and a 0.75 gain.
  A web page cannot (and should not) change your computer's system volume, so it doesn't try.
- **Freeze and resume.** While a scare plays, the game receives `paused = true`: no input, no
  opponent moves, no timers. Afterwards it continues from the same position.
- **It never comes up empty.** Four scares are drawn and voiced in code (canvas + Web Audio), so
  there's always something to show. A clip that fails to load or play is replaced by one of them.
- **The house remembers.** Visits, how your last game ended and how many scares you survived are
  kept in your browser, and the house greets you with them ("You came back. Last time the spirit
  took your soul. It kept it."). House Rules can make it forget.
- **A real opponent.** The spirit is an alpha-beta search with piece-square tables, written for
  this project. It reads chess.js's internal move generator for speed (Hard went from 22 s to
  about 1 s per move); a property test checks it agrees with the public API on random positions.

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
export const meta = { id: 'flashlight-maze', title: 'Flashlight Maze', description: '…', icon: '🔦',
  scene: 'cellar' /* optional: which room of the house */, omens: [] /* optional: e.g. ['possession'] */ };
export const Component = MazeGame; // receives { paused, gameVolume, onPhaseChange, onExit, omen? }
```

## How Kiro was used

The full write-up is in [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md). In short:

- **Spec-driven development:** `.kiro/specs/` holds requirements, design and tasks for the scare
  engine, the chess game, the Flashlight Maze, the clip library and "The House That Plays Back".
  Requirements are numbered and referenced by tests.
- **Steering:** `.kiro/steering/` keeps Kiro consistent on the product story, stack, structure, the
  game contract, the design language and the non-negotiable scare and omen rules.
- **Agent hooks:** `.kiro/hooks/` type-checks and lints before Kiro may finish, runs tests on save,
  rebuilds the scare manifest and checks credits when a clip is added, and runs the submission checklist.
- **MCP and a custom agent:** Playwright MCP config and a `spook-reviewer` agent that reviews
  changes against the steering rules.
- **Property-based testing:** fast-check covers the scare and omen schedulers, the picker,
  settings, file import, manifest parsing, the house's memory, chess-engine legality,
  "a possession never changes the game", maze solvability and "light never passes through walls".

## Built with

| Package | Why | Licence |
| --- | --- | --- |
| [react](https://react.dev), react-dom | UI | MIT |
| [chess.js](https://github.com/jhlywa/chess.js) | Chess rules and move generation | BSD-2-Clause |
| [idb](https://github.com/jakearchibald/idb) | IndexedDB storage for uploaded clips | ISC |
| [@fontsource/creepster](https://fontsource.org/fonts/creepster) | Creepster display font | OFL-1.1 |
| Vite, TypeScript, Vitest, jsdom, Testing Library, fast-check, fake-indexeddb, ESLint, typescript-eslint, Playwright | Build, tests and tooling (dev only) | MIT / Apache-2.0 |

No other pre-existing code or art is included. The chess opponent, the Flashlight Maze, the rooms
of the house, the spirit, the omens and all scares were written for this project during the
hackathon. chess.js is pinned to the version the engine's property test was run against.

## Development

Requires Node.js 22.18+ (Node 24 recommended) and npm.

```bash
npm install
npm run dev               # local dev server
npm test                  # unit + property tests (Vitest, fast-check)
npm run check             # TypeScript + ESLint
npm run build             # production build in dist/
npm run smoke             # real-browser run (Playwright Chromium) with screenshots in test-results/smoke/
npm run capture           # re-record docs/media (needs ffmpeg)
npm run submission:check  # Kiroween checklist: license, .kiro, README, credits, build
```

Deployment: pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds with the
right base path and publishes to GitHub Pages (enable *Settings → Pages → Source: GitHub Actions*).

## Project layout

```
src/components/      the house: rooms, candles, portrait, window, the Watcher
src/core/scare/      scare scheduler, picker, generated scares, overlay, director
src/core/omen/       omen scheduler and director (the house's quiet voice)
src/core/house/      scenes, portrait eyes, prologue, house context; houseMemory.ts
src/core/library/    bundled manifest, IndexedDB uploads, import planning, Crypt state
src/games/           registry, contract, one folder per game (chess/, maze/)
src/screens/         warning gate, prologue, menu, game screen, crypt, house rules
public/scares/       bundled clips (+ generated manifest.json)
scripts/             manifest, credits, scaffold, smoke, media capture and submission checks
.kiro/               specs, steering, hooks, agents, settings
```

## Credits and licence

Clip, art and font credits: [`CREDITS.md`](CREDITS.md). Code: [MIT](LICENSE) © 2026 nameless-traveler.
