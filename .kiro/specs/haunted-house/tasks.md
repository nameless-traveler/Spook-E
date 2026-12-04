# Tasks: The House That Plays Back

- [x] 1. Spec, steering and optional contract fields (`scene`, `omens`, `omen`, phase result) with validation tests (R1.2, R7.5)
- [x] 2. Room layer: parlour, cellar, crypt; candles, portrait eyes, screen fades; house copy on the menu (R1)
- [x] 3. Ghost opponent with moods, the antique board on a table with a candle, and the parlour window (rain, moonlight) (R2, R1)
- [x] 4. Omen scheduler + director + the Watcher (in the window or the doorway) + the Disturbance (lights gutter) + `omen` shortcut (R3, R4)
- [x] 5. Possession in chess (R5)
- [x] 6. Prologue (R6)
- [x] 7. The house remembers (R7)
- [x] 8. Presentation: hero image, GIF, README, Kiro write-up, review, submission check

- [x] 9. Window apparition on the menu and in games (one hook, one component); the spirit as a silhouette; the 2.5D table with candle and spirit light; darker parlour during play (`scripts/perf-chess.mjs` before/after)
- [x] 10. The opponent becomes unseen (figure removed); the board is set into a thick table; light from one side; carved pieces

## Later (only if time is left after the feature freeze checks)

- [ ] L1. A better portrait face: less cartoonish, more like an old oil painting (user request).
- [ ] L2. More of the "Victorian chess chamber" concept: peeling wallpaper, floorboards, dust in the moonlight.
- [ ] L3. spook-reviewer: blood-red Creepster headings (level choices, game titles, end-of-game title) are ~2.5:1; use `--ember` where the player must read them.
- [ ] L4. spook-reviewer: move the end-of-game veil and the phantom outside the board's `role="grid"`; use `aria-selected` instead of `aria-pressed` on grid cells.
- [ ] L5. spook-reviewer: let the chess game tell the house when a possession can be shown, so a forced `omen` never looks like nothing happened.
- [ ] L6. Bigger, flame-shaped legal-move wisps.
