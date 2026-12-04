# Design: The House That Plays Back

```mermaid
flowchart LR
  App --> Prologue
  App --> Room[HauntedRoom: parlour / cellar / crypt]
  App --> Memory[houseMemory.ts → localStorage]
  GS[GameScreen] --> SD[useScareDirector, unchanged]
  GS --> OD[useOmenDirector + omens.ts, pure]
  SD -- scare active --> OD
  OD -- watcher --> Room
  OD -- "omen prop: possession" --> Chess
  Chess --> Phantom[phantom layer, reads a FEN copy only]
  GS -- "phase + result" --> Memory
```

## Contract additions (all optional)
- `GameMeta.scene?: 'parlour' | 'cellar' | 'crypt'` (default `parlour`).
- `GameMeta.omens?: readonly 'possession'[]` (default none).
- `GameProps.omen?: { kind: 'possession'; key: number } | null`.
- `onPhaseChange(phase, result?: { outcome: 'win' | 'loss' | 'draw' })`.
- `validate.ts` normalises these: an unknown scene becomes `parlour`, unknown omen kinds are
  dropped. A game is never rejected because of them.

## Room layer (`src/components/HauntedRoom.tsx`, `src/styles/room.css`)
- Fixed, `pointer-events: none`, `aria-hidden`, behind `.app`. Pure CSS and inline SVG.
- Parlour: damask wallpaper (SVG pattern), wainscot, candles with a radial warm glow, a portrait
  and a doorway where the Watcher stands. Cellar: cold stone and a single draught of light.
  Crypt: low candles and colder light.
- Portrait eyes: `eyeOffset(pointer, centre, maxR)` (pure, in `src/core/house/eyes.ts`) applied once
  per animation frame via a CSS variable. Hidden on `pointer: coarse` and below 700 px.
- Only `transform` and `opacity` animate. Fog blur is reduced and layers are narrower.

## Omens (`src/core/omen/`)
- `omens.ts`: pure state machine with an injectable rng, mirroring the scare scheduler's shape:
  `createOmenSchedule`, `tickOmen(state, dt, counting, scaring, rng)`, `endOmen`, `forceOmen`,
  `omenNewRound`. It tracks `sinceScareMs` itself (fed `scaring` as an input) and never touches
  `ScheduleState`.
- `useOmenDirector.ts`: drives the machine on the same tick interval, picks a kind from the
  available list, cancels a showing omen when a scare starts, listens for the `omen` word.
- `GameScreen` passes `omen` to the game for game kinds and passes the Watcher to the room through
  a small context (`HouseContext`) so the room layer can render it.

## Possession (`src/games/chess/phantom.ts`)
- `pickPhantomMove(fen, rng)` builds `new Chess(fen)` and picks a non-capturing move for the side to
  move when one exists. The live `chessRef` is never passed in.
- The phantom is an absolutely positioned, `aria-hidden`, `pointer-events: none` glyph over the
  board that slides to the target and back via CSS (≈1.6 s). A real square click clears it.

## Prologue (`src/screens/Prologue.tsx`)
- A screen state between `warning` and `menu`. Audio is already unlocked by the gate click.
- Seen flag in `sessionStorage` under `spook-e:prologue`, read and written in try/catch.

## Memory (`src/core/houseMemory.ts`)
- `{ visits, scaresSurvived, last: { [room]: outcome }, lastRoom }` under `spook-e:house:v1`.
- `parseMemory(unknown)` never throws; `recordVisit`, `recordResult`, `recordScare`, `forget`.
- `greeting(memory)` picks one line; property-tested for totality.

## Testing
- Property tests: `eyeOffset` stays within the radius; omen rules (counting, grace, after-scare
  cool-down, one at a time, gap bounds, independence); phantom leaves FEN and history untouched;
  memory parsing survives `fc.anything()`.
- Component tests: ghost mood table; possession does not change square labels and a click still
  moves; prologue skip and session flag.
- Smoke: prologue skip, parlour visible, `omen` in chess leaves the board unchanged, `boo` still
  freezes both games.

## The unseen opponent and the table (later revision)
- The visible figure at the table was removed at the user's request. `ghostMood()` stays and sets a
  `mood-*` class on `.board-wrap`, which only changes the opacity of an even green band on the far
  side of the board (`.light-spirit`).
- The board is drawn as set into the table: `.board` is the raised lip (lit faces toward the candle at
  the near-left), `.board::before` the inner bevel lit the opposite way, then a groove and a contact
  shadow. `.board-light` (z-index 0) sits under the pieces and coordinates and holds the falloff, the
  amber pool and the green band. `.chess-table::after` is the front edge, `::before` the floor shadow.
- Square sizes are checked unchanged by `scripts/geometry-chess.mjs`.
