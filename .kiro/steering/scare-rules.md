# Scare rules (do not break these)

1. **Volume:** every scare plays at `SCARE_VOLUME = 0.75` (from `src/config/scare.config.ts`):
   `video.volume = 0.75` and the WebAudio master gain = 0.75 after a limiter. It never reads the game
   volume slider. The app never tries to read or change the operating system volume.
2. **Timing:** gaps are uniformly random in `[minGapSec, maxGapSec]` (defaults 20 s – 240 s,
   user-adjustable in Settings, validated). Only *active play time* counts: not while paused,
   during a scare, while the tab is hidden, or outside the `'playing'` phase. No scare in the first
   `GRACE_MS` (15 s) of a round. Large clock jumps (sleep, throttled tabs) are clamped.
3. **One at a time:** a scare can never start while another is running.
4. **Freeze and resume:** the game receives `paused = true` for the full scare and resumes unchanged.
5. **Never empty:** the picker draws from enabled generated + enabled bundled + uploaded scares.
   If that pool is empty it falls back to a generated scare. With 2+ items it never repeats the last one.
6. **Never crash:** a clip that fails to load or play is replaced by a generated scare. Each scare is
   capped at `MAX_SCARE_MS` (30 s). Esc ends a scare early (accessibility escape hatch).
7. **Content warning first:** nothing plays until the player accepts the warning gate; that click
   also unlocks browser audio.
8. **Copyright:** only clips we own or that are licensed for redistribution go in `public/scares/`,
   each listed in `CREDITS.md`. The clip-added hook warns when a credit is missing.
9. **Dev shortcut:** typing `boo` during a game forces a scare (for testing and the demo video).

## Omens (the house's quiet voice)

10. **An omen is not a scare and changes nothing:** omens (the Watcher, the Disturbance,
    Possession) never take over the screen, never pause the game and never change game state,
    legal moves, history, input or saved data. Possession is computed from a *copy* of the
    position. The Disturbance only gutters the room's candles and lightly dims the page (≤ 35 %,
    ≤ 1.6 s, darkening only, never blocks input); it is skipped under reduced motion.
11. **Same counting rules, own schedule:** omens count down only while `'playing'`, not paused, tab
    visible and no scare active. Gaps are random in `[OMEN_MIN_GAP_SEC, OMEN_MAX_GAP_SEC]`
    (`src/config/omen.config.ts`), with their own grace period and a cool-down after each scare.
    The omen scheduler never reads or writes the scare scheduler's state.
12. **Scares win:** at most one omen at a time, none during a scare, and a showing omen is cancelled
    the moment a scare starts. Typing `omen` during a game forces one (testing and the demo video).
