# How Kiro was used to build Spook-E

> Draft written during the build. Sections marked **✍ Your words** are for the author's own
> experience; judges value original insight over a feature list.

## Which Kiro

Spook-E was built with the **Kiro CLI** on Debian 13 (an i3 laptop with 8 GB RAM). The whole
loop ran in the terminal: planning, writing code, running tests, driving a real browser and
committing.

✍ Your words: what was it like to build a visual, design-heavy app from a terminal agent?

## 1. Planning before code

Before any code, the agent and I agreed a plan in a planning session: category (Costume Contest,
checked against the official rules), platform (static web app so judges just open a link), the
honest limits (a web page can't set the system volume, so "75%" means 75% of the app's output),
scope that fits 8–12 hours, and how judges get access (GitHub Pages).

## 2. Spec-driven development (`.kiro/specs/`)

Four specs, each with `requirements.md` (user stories + numbered acceptance criteria),
`design.md` and `tasks.md`:

| Spec | What it pins down |
| --- | --- |
| `scare-engine` | R1 unpredictable timing, R2 fixed loudness, R3 freeze/resume, R4 never empty / never crash, R5 warning gate + `boo` shortcut |
| `chess` | setup (difficulty, colour), click-to-move rules, opponent strength per level, pause behaviour |
| `clip-library` | sources, supported formats, upload / folder import / drag-and-drop, previews, count consistency |
| `flashlight-maze` | maze sizes, generation guarantees (fully connected, valid keys and exit), movement, occluded flashlight, the eyes, pause freeze, independence from other games |

The acceptance criteria were written so each one maps to a test. For example *R1.4 "a clock jump
of more than 1 s counts as 1 s"* became `scheduler.test.ts › a clock jump (sleeping laptop) does
not cause an instant scare`.

The spec also changed when reality disagreed: the first chess engine took up to 22 s per move at
"Hard". Instead of quietly weakening it, the requirement (R3.2) was rewritten to "iterative
deepening up to 4 ply within a ~2 s budget" and the engine was rebuilt to match (see §6).

✍ Your words: spec-driven vs. vibe coding for this project.

## 3. Steering (`.kiro/steering/`)

| File | Why it exists |
| --- | --- |
| `product.md` | what Spook-E is, who it's for, six non-negotiables |
| `tech.md` | stack, licences allowed (no GPL, so no Stockfish), commands, "pure logic + injectable rng" rule |
| `structure.md` | where things go; games may not import each other |
| `game-contract.md` | the four props every game gets and what `paused` must mean |
| `spooky-design.md` | palette, type, atmosphere, voice, accessibility, chess set look |
| `scare-rules.md` | the rules that must never break: 0.75 volume, timing, one at a time, never empty, Esc |

The most useful strategy was writing the **invariants** ("never empty", "count equals pool",
"volume ignores the slider") as short numbered rules. They became both the agent's guard rails
and the property tests' assertions.

## 4. Agent hooks (`.kiro/hooks/`)

| Hook | Trigger | What it automates |
| --- | --- | --- |
| `test-on-save` | file saved in `src/` | runs Vitest so regressions show up immediately |
| `check-before-finish` | agent stops | `tsc` + ESLint before Kiro may call a task done |
| `scare-clip-added` | file created in `public/scares/` | rebuilds the manifest and warns if `CREDITS.md` lacks the clip (copyright safety) |
| `submission-check` | a prompt containing "submission check" | runs the Kiroween checklist (licence, `.kiro` not ignored, README sections, credits, workflow, remote) and hands the result to Kiro |

`check-before-finish` exits 1 on failure, which sends the errors back to Kiro and keeps it working
instead of letting it report a broken task as done.

✍ Your words: which hook saved you the most time or caught a mistake?

## 5. MCP and a custom agent

- **Playwright MCP** (`.kiro/settings/mcp.json`) runs headless Chromium (no machine-specific
  paths in the repo) so Kiro can open the running app, click through it and look at screenshots of the warning gate, menu,
  board, scare overlay and Crypt. The same flow is scripted in `scripts/smoke.mjs`.
- **`spook-reviewer`** (`.kiro/agents/`) is a custom reviewer agent that checks changes against
  the steering docs (scare rules, game contract, design language) and uses Playwright to look
  at the UI.

Screenshots taken this way caught design issues that unit tests can't: legal-move markers that
were too faint on dark squares, a single game card stretched across the whole menu, and the move
list wrapping "No moves yet." into three columns.

## 6. Property-based testing (fast-check)

| Property | Catches |
| --- | --- |
| every gap is within `[min, max]`, for any rng value (even out-of-range ones) | off-by-one / rng edge cases |
| over random sequences of ticks, pauses, forced scares and round resets: no scare while not counting, during a scare, or in the grace period | timing rules R1.2–R1.5 |
| a scare always fires eventually while playing | "scares silently stop" bugs |
| the picker always returns something and never repeats with 2+ items | empty pool / repeat |
| settings parsing survives `fc.anything()` and random strings in storage | corrupt localStorage |
| `classifyName` / `planImport` never throw; every file is accepted, paired, or reported | messy folder imports |
| manifest parsing drops `..` paths and unsupported files | path traversal / bad manifests |
| chess: from random reachable positions every level returns a legal move (or none when over) | engine legality |
| chess: the fast internal move generator equals chess.js's public API on random positions | the speed hack being wrong |
| maze: every generated maze is fully connected, walls are symmetric, keys are distinct and never on the start or exit | unwinnable mazes |
| maze: following BFS paths through the real `update()` movement code always collects every key and escapes | movement/pickup bugs that make a maze unwinnable |
| maze: every point of the flashlight's visibility polygon is reachable without crossing a wall | light leaking through walls |

The last one mattered most. chess.js's public verbose move list computes SAN (and plays every
move to test for check/mate), which made a 3-ply search take 8–22 s. The engine now reads
chess.js's internal 0x88 generator, which made "Hard" ~1 s at depth 4. That's only safe because
a property test compares the two on 150 random positions every run, and chess.js is pinned.

## 7. What I'd tell the next builder

✍ Your words.
