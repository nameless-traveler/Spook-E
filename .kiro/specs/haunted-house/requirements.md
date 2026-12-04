# Requirements: The House That Plays Back

## Introduction
Spook-E becomes one haunted house rather than a set of themed games. The house is the central
character: it watches the player, remembers their games and occasionally interferes. Chess is an
encounter with the spirit, the maze is an exploration of the cellar, the Crypt is the house's
collection of memories, and the scares are how the house speaks.

None of this may weaken the scare rules (`.kiro/steering/scare-rules.md` 1–9) or the game contract.

### R1 One house, several rooms
**User story:** As a player, I want every screen to feel like a room of the same house, so that the
games feel like they belong to one place.
1. The app SHALL render a room scene behind every screen: `parlour` (menu, chess, settings),
   `cellar` (Flashlight Maze) and `crypt` (Crypt of Clips).
2. A game MAY choose its scene with the optional `meta.scene`; a missing or invalid value SHALL
   fall back to `parlour` and SHALL NOT stop the game from loading.
3. The parlour SHALL contain candlelight and a portrait whose eyes follow the pointer on devices
   with a fine pointer. The eye offset SHALL never leave the eye socket.
4. Under `prefers-reduced-motion: reduce` candle flicker, eye movement and screen fades SHALL stop.
5. Body text contrast SHALL stay at least 4.5:1 and layouts SHALL work at 360 px wide.

### R2 The unseen opponent
**User story:** As a chess player, I want to feel that something is playing against me without
being shown a character, so that the opponent stays frightening.
1. There SHALL be no visible opponent figure, face or eyes. Its presence SHALL be shown only by its
   moves, the status text, a faint, even, full-width green light across the far side of the board
   (no central hotspot or head-like shape) and the house's omens.
4. The table SHALL look physically present (a thick top and front edge, bevels, the board set into
   the tabletop with a raised lip, an inner bevel and a dark groove, a floor shadow)
   and be lit by two sources: an irregularly flickering candle around the table and a faint green
   spill from the spirit whose strength follows its mood. Square sizes and click targets SHALL NOT change.
2. Its mood (which sets the strength of the green light) SHALL follow the game: idle, pondering (its turn), pleased (it gives check or wins),
   wary (it is in check), banished (the player won) and draw.
3. The light SHALL be decorative (`aria-hidden`); the status text stays the accessible source.

### R3 Omens
**User story:** As a player, I want small, quiet signs that the house is watching between the big
scares, so that the tension never becomes a predictable rhythm.
1. An omen SHALL never be a full-screen scare and SHALL never change game state, legal moves,
   history, input or saved data.
2. Omens SHALL count down only while the game is `'playing'`, not paused, the tab is visible and
   no scare is active. Gaps SHALL be uniformly random within `[OMEN_MIN_GAP_SEC, OMEN_MAX_GAP_SEC]`.
3. No omen SHALL start in the first `OMEN_GRACE_MS` of a round, or within `OMEN_AFTER_SCARE_MS`
   after a scare ends.
4. At most one omen SHALL be showing at a time. A showing omen SHALL be cancelled the moment a
   scare starts.
5. The omen schedule SHALL be independent of the scare schedule: the scare scheduler's state is
   never read or written by omens.
6. Typing `omen` during a game SHALL force an omen (testing and the demo video), unless a scare or
   another omen is active, or play is not counting (paused, hidden, setup or over).
7. Omen kinds: `watcher` (parlour scenes only), `disturbance` (every scene except the cellar, never
   under reduced motion) plus the kinds a game lists in `meta.omens`.
8. The Disturbance SHALL gutter the room's candles and dim the page by at most 35 % for at most
   1.6 s, darkening only, without blocking input.

### R4 The Watcher
1. A faint silhouette SHALL appear at the edge of the parlour and fade away when the pointer comes
   near it, or after a short time on touch screens. It SHALL last at most `WATCHER_MAX_MS`.
3. In the window it SHALL be a large, motionless dark figure covering about 75 % of the glass,
   behind the rain, revealed by a weak flicker of moonlight local to the window (no more than two
   flickers per second, no movement, no sound). Under reduced motion it SHALL only fade.
4. It SHALL appear on the menu as well as in games, through the same omen scheduler and the same
   component (`useHouseOmens`, `Watcher`); there is no second timer.
2. It SHALL be `aria-hidden` and SHALL NOT intercept pointer input.

### R5 Possession
1. A chess piece SHALL appear to move by itself and then return. The real board, move history,
   legal moves and turn SHALL be identical before and after.
2. The phantom move SHALL be computed from a copy of the position, never from the live game.
3. A real click during a possession SHALL cancel it and behave exactly as it would without it.
4. A possession SHALL only start while the game is playing and no piece is selected.
5. Under reduced motion the phantom SHALL fade instead of sliding.

### R6 Prologue
1. After the content warning (never before it) a skippable opening SHALL play once per tab
   session: a candle lights, the wordmark warms into view, a clock ticks, the doors open.
2. Any key, click or the Skip button SHALL end it. It SHALL last at most 7 s.
3. Under reduced motion it SHALL be a short fade with no door movement.
4. Storage errors SHALL NOT stop the app (the prologue simply plays again).

### R7 The house remembers
1. The house SHALL keep a small local memory: visits, the last result per room and scares survived.
2. The menu SHALL greet the player with one short line chosen from that memory.
3. Anything read from storage SHALL be validated; corrupt data SHALL become an empty memory and
   counts SHALL never be negative.
4. Settings SHALL offer "Make the house forget", with confirmation.
5. Games MAY report a result with `onPhaseChange('over', { outcome })`; the argument is optional.
