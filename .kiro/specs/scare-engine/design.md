# Design: Scare engine

```mermaid
flowchart LR
  GS[GameScreen] -- paused/phase/hidden --> Dir[useScareDirector]
  Dir -- tick(dt) --> Sch[scheduler.ts pure]
  Sch -- fire --> Dir
  Dir -- pickScare(pool,last,rng) --> Pick[picker.ts pure]
  Dir -- activeScare --> Ov[ScareOverlay]
  Ov -- onDone --> Dir
  Lib[useScareLibrary] -- pool --> Dir
```

## Modules
- `config/scare.config.ts`: `SCARE_VOLUME`, `GRACE_MS`, `MAX_SCARE_MS`, `MAX_TICK_MS`, default gaps.
- `core/scare/scheduler.ts`: pure state machine.
  `createSchedule(rng, gaps)`, `tick(state, dtMs, ctx, gaps, rng)`, `endScare(state, rng, gaps)`, `newRound(state)`.
  State: `{ activeMs, roundMs, nextAtMs, scaring }`. Fires when `activeMs ≥ nextAtMs && roundMs ≥ GRACE_MS`.
- `core/scare/picker.ts`: `pickScare(pool, lastId, rng, fallback)`.
- `core/scare/generated/`: canvas + WebAudio scare variants; each exports `{ id, title, durationMs, draw(ctx,w,h,t,flashes), scream(audio) }`.
- `core/scare/ScareOverlay.tsx`: renders one `ScareItem`; video / image(+audio) / generated; error → generated fallback; cap timer; Esc.
- `core/scare/useScareDirector.ts`: 250 ms interval drives `tick`; keyboard buffer for `boo`.

## Testing strategy
Property tests (fast-check) on scheduler invariants (R1.1–R1.5), volume independence (R2.2),
picker invariants (R4.1–R4.3). Component test for overlay fallback.
