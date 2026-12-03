# Requirements: Scare engine

## Introduction
The scare engine interrupts gameplay with full-screen jump scares at unpredictable moments and
then hands control back to the game exactly where it stopped.

## Requirements

### R1 Unpredictable timing
**User story:** As a player, I want scares to come without a pattern, so that I can never brace for them.
1. WHEN a scare is scheduled THEN the gap SHALL be uniformly random within `[minGapSec, maxGapSec]`.
2. WHILE the game is paused, hidden, outside the `playing` phase, or a scare is running, the countdown SHALL NOT advance.
3. The engine SHALL NOT fire during the first 15 s of a round.
4. IF the clock jumps by more than 1 s between ticks THEN only 1 s SHALL be counted.
5. WHEN a scare is running THEN no second scare SHALL start.

### R2 Fixed loudness
**User story:** As the creator, I want every scare at 75 % of the app's maximum output, so that it is loud but consistent.
1. Video scares SHALL play with `volume = 0.75`; generated audio SHALL pass a limiter then a 0.75 gain.
2. The scare volume SHALL NOT depend on the game volume setting.
3. The app SHALL NOT attempt to change the operating system volume.

### R3 Freeze and resume
1. WHEN a scare starts THEN the game SHALL receive `paused = true` until the scare ends.
2. WHEN the scare ends THEN the game SHALL continue with identical state.

### R4 Never empty, never crash
1. The picker SHALL choose from enabled generated, enabled bundled and uploaded scares.
2. IF the pool is empty THEN a generated scare SHALL be used.
3. IF the pool has 2+ items THEN the same scare SHALL NOT play twice in a row.
4. IF a clip fails to load or play THEN a generated scare SHALL play instead.
5. A scare SHALL end after at most 30 s; Esc SHALL end it early.

### R5 Safety and testing
1. A content warning SHALL be accepted before any scare can play; the click unlocks audio.
2. Typing `boo` during a game SHALL force a scare (developer / demo shortcut).
