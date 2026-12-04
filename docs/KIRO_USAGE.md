# How Kiro was used to build Spook-E

> Sections marked **✍ Your words** are for the author's own experience; judges value original
> insight over a feature list. Each one has a few questions to answer in your own voice.
> Everything else describes what is in the repository or what demonstrably happened.

## Which Kiro

Spook-E was built with the **Kiro CLI** on Debian 13 (an i3 laptop with 8 GB RAM). The whole
loop ran in the terminal: planning, writing code, running tests, driving a real browser and
committing.

✍ Your words. *What was it like to build a visual, design-heavy app from a terminal agent? How did
you judge the look of something you could only see in screenshots? What surprised you?*

## 1. Planning before code

Before any code, the agent and I agreed a plan in a planning session: category (Costume Contest,
checked against the official rules), platform (static web app so judges just open a link), the
honest limits (a web page can't set the system volume, so "75%" means 75% of the app's output),
scope that fits 8–12 hours, and how judges get access (GitHub Pages).

The second half of the build ("The House That Plays Back", §8) started the same way: a planning
pass that inspected the code and screenshots, rated every proposed idea against the existing
architecture, and **rejected** some (a progression and unlock system, a flashlight overhaul,
illustrated background art, new dependencies) because their cost outweighed their value for a
judge who plays for five minutes.

## 2. Spec-driven development (`.kiro/specs/`)

Five specs, each with `requirements.md` (user stories + numbered acceptance criteria),
`design.md` and `tasks.md`:

| Spec | What it pins down |
| --- | --- |
| `scare-engine` | R1 unpredictable timing, R2 fixed loudness, R3 freeze/resume, R4 never empty / never crash, R5 warning gate + `boo` shortcut |
| `chess` | setup (difficulty, colour), click-to-move rules, opponent strength per level, pause behaviour |
| `clip-library` | sources, supported formats, upload / folder import / drag-and-drop, previews, count consistency |
| `flashlight-maze` | maze sizes, generation guarantees (fully connected, valid keys and exit), movement, occluded flashlight, the eyes, pause freeze, independence from other games |
| `haunted-house` | R1 rooms of the house, R2 the unseen opponent, R3 omen scheduling, R4 the Watcher, R5 Possession, R6 the prologue, R7 the house remembers |

The acceptance criteria were written so each one maps to a test. For example *R1.4 "a clock jump
of more than 1 s counts as 1 s"* became `scheduler.test.ts › a clock jump (sleeping laptop) does
not cause an instant scare`, and *haunted-house R5.1 "the real board, move history, legal moves
and turn SHALL be identical before and after"* became `phantom.test.ts › never changes the real
game`.

The spec also changed when reality disagreed: the first chess engine took up to 22 s per move at
"Hard". Instead of quietly weakening it, the requirement (R3.2) was rewritten to "iterative
deepening up to 4 ply within a ~2 s budget" and the engine was rebuilt to match (see §6). Later,
the reviewer agent (§5) pointed out that the "Disturbance" omen was not covered by the omen
rules at all; the rule and the requirement were rewritten (and the effect toned down) before the
code was accepted.

✍ Your words. *Spec-driven vs. vibe coding for this project: where did writing requirements first
help, and where did it feel slow?*

## 3. Steering (`.kiro/steering/`)

| File | Why it exists |
| --- | --- |
| `product.md` | the story (the house is the central character), who it's for, six non-negotiables |
| `tech.md` | stack, licences allowed (no GPL, so no Stockfish), commands, "pure logic + injectable rng" rule |
| `structure.md` | where things go; games may not import each other |
| `game-contract.md` | the props every game gets, what `paused` must mean, the optional `scene`, `omens` and `omen` fields |
| `spooky-design.md` | palette (incl. candlelight as the one warm light source), type, the house as the interface, voice, accessibility, chess set look |
| `scare-rules.md` | rules that must never break: 0.75 volume, timing, one at a time, never empty, Esc, and the omen rules 10–12 ("an omen is not a scare and changes nothing") |

The most useful strategy was writing the **invariants** ("never empty", "count equals pool",
"volume ignores the slider", "an omen never changes game state") as short numbered rules. They
became both the agent's guard rails and the property tests' assertions.

## 4. Agent hooks (`.kiro/hooks/`)

| Hook | Trigger | What it automates |
| --- | --- | --- |
| `test-on-save` | file saved in `src/` | runs Vitest so regressions show up immediately |
| `check-before-finish` | agent stops | `tsc` + ESLint before Kiro may call a task done; exits 1 on failure, which sends the errors back to Kiro and keeps it working |
| `scare-clip-added` | file created in `public/scares/` | rebuilds the manifest and warns if `CREDITS.md` lacks the clip (copyright safety) |
| `submission-check` | a prompt containing "submission check" | runs the Kiroween checklist (licence, `.kiro` not ignored, README sections, credits, workflow, remote) and hands the result to Kiro |

How they were actually used, honestly: the hooks were written partway through the first build,
and hooks are only picked up when a new session starts. Before keeping `test-on-save` for the
second build, its cost was measured: one full test run took about 14 s on this laptop, under the
15 s limit we had agreed would make it too slow to run on every save. The same checks the hooks
automate (`npm test`, `npm run check`, the smoke run, `npm run submission:check`) were run by the
agent after every task and before every commit and push. This write-up does not claim a specific
hook fired at a specific moment, because the agent could not see hook output in its own session.

✍ Your words. *Did you see a hook fire (for example `check-before-finish` sending errors back)?
Which automation saved you the most time or caught a mistake?*

## 5. MCP and a custom agent

- **Playwright, two ways.** `scripts/smoke.mjs` drives a real Chromium through the whole app
  (warning → prologue → menu → chess → forced scare → omens → crypt upload → maze → settings →
  phone size) and saves screenshots; it ran after every task. **Playwright MCP**
  (`.kiro/settings/mcp.json`, headless Chromium, no machine-specific paths) is what the reviewer
  agent below uses to look at the running app.
- **`spook-reviewer`** (`.kiro/agents/`) is a read-only reviewer that checks changes against the
  steering docs (scare and omen rules, game contract, never-cascade rules, design language) and
  looks at the UI through Playwright MCP.

The smoke screenshots caught design issues that unit tests can't: legal-move markers that were
too faint on dark squares, a single game card stretched across the whole menu, the move list
wrapping "No moves yet." into three columns, the portrait colliding with the game's Leave button,
and a candle that looked like it stood on the floor instead of the table.

`spook-reviewer` was run once on the finished "House That Plays Back" changes, against a
production build. Its verdict was **CHANGES NEEDED**, with findings that were then fixed:

- typing `omen` still worked behind the pause dialog and on the setup screen (breaking omen rule 11);
- the Disturbance dimmed the whole page heavily and was not covered by the omen rules;
- the board's coordinate labels were 3.1:1 contrast (below the 4.5:1 rule) and collided with
  pieces at 360 px;
- the Watcher floated mid-air in the doorway; keyboard focus was lost after the prologue; a
  first-time greeting could say "Someone new" and "7 scares survived" in one breath.

Its notes that were *not* fixed yet are listed in the "Later" section of
`.kiro/specs/haunted-house/tasks.md` rather than hidden (for example: Creepster blood-red headings
are below 3:1 contrast).

## 6. Property-based testing (fast-check)

| Property | Catches |
| --- | --- |
| every scare gap is within `[min, max]`, for any rng value (even out-of-range ones) | off-by-one / rng edge cases |
| over random sequences of ticks, pauses, forced scares and round resets: no scare while not counting, during a scare, or in the grace period | timing rules R1.2–R1.5 |
| a scare always fires eventually while playing | "scares silently stop" bugs |
| omens: never while not counting, during a scare, while one shows, in the grace period or right after a scare; a scare cancels a showing omen | omen rules 10–12 |
| the scare schedule is identical with and without omens running | omens leaking into the scare system |
| Possession: on random reachable positions the real game's position, history, turn and legal moves are unchanged | "an omen changes nothing" |
| the house's memory survives `fc.anything()` and never holds negative counts | corrupt localStorage |
| the portrait's pupils never leave the eye socket, for any pointer position | NaN / runaway eyes |
| the picker always returns something and never repeats with 2+ items | empty pool / repeat |
| settings parsing survives `fc.anything()` and random strings in storage | corrupt localStorage |
| `classifyName` / `planImport` never throw; every file is accepted, paired, or reported | messy folder imports |
| manifest parsing drops `..` paths and unsupported files | path traversal / bad manifests |
| chess: from random reachable positions every level returns a legal move (or none when over) | engine legality |
| chess: the fast internal move generator equals chess.js's public API on random positions | the speed hack being wrong |
| maze: every generated maze is fully connected, walls are symmetric, keys are distinct and never on the start or exit | unwinnable mazes |
| maze: following BFS paths through the real `update()` movement code always collects every key and escapes | movement/pickup bugs that make a maze unwinnable |
| maze: every point of the flashlight's visibility polygon is reachable without crossing a wall | light leaking through walls |

The chess one mattered most. chess.js's public verbose move list computes SAN (and plays every
move to test for check/mate), which made a 3-ply search take 8–22 s. The engine now reads
chess.js's internal 0x88 generator, which made "Hard" ~1 s at depth 4. That's only safe because
a property test compares the two on random positions every run, and chess.js is pinned.

## 7. What I'd tell the next builder

✍ Your words. *One or two things you would do the same way, and one you would do differently.*

## 8. The second pass: The House That Plays Back

The first build worked but looked like "dark-themed games with jump scares". The second pass
reframed the product around one idea, written into `product.md` first: **the house is the central
character**. It was then built as eight small tasks from the `haunted-house` spec, each committed
and pushed only after tests, type-check, lint, build and the browser smoke run passed:

1. spec, steering and optional contract fields (`scene`, `omens`, `omen`, a result with `'over'`);
2. the rooms (parlour, cellar, crypt) drawn in CSS and inline SVG behind every screen;
3. the spirit at the chess table, the antique board and the rainy window;
4. a second, independent scheduler for omens, the Watcher and the Disturbance;
5. Possession, computed from a copy of the position;
6. the prologue (candle, ticking clock, doors);
7. the house's memory and its greeting;
8. media capture (`scripts/capture-media.mjs`), this write-up and the review.

Two later rounds changed the look again after the user reviewed screenshots: the figure in the
window became a large, motionless shape revealed by a weak flicker, and a visible figure at the
chess table was later removed at the user's request; the opponent is now unseen. The board was
redrawn as set into a thick table. Each round was measured before and after with
`scripts/perf-chess.mjs`, and `scripts/geometry-chess.mjs` checked the squares did not move.

Because the omen system was added *beside* the scare system rather than inside it, none of the
existing scare tests had to change, and a new property test proves the scare schedule is
unaffected.

✍ Your words. *How did it feel to change the whole look of the app with a few hours left? What
did the user (you) push back on, and what did the agent push back on?*
