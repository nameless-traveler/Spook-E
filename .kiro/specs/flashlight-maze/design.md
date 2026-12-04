# Design: Flashlight Maze

- `maze.ts` (pure): `generateMaze(w, h, keys, rng)` iterative depth-first backtracker plus a few
  extra openings (loops) so it isn't one long corridor; walls as a per-cell bitmask (N=1 E=2 S=4 W=8).
  `distances` (BFS), `pathTo`, `wallSegments`, `castRay`, `visibilityPolygon`, `lineOfSight`.
- `world.ts` (pure): `createWorld`, `update(world, dtMs, input, rng, calm) → events`. Grid-step
  movement with smooth interpolation, facing turns toward the pressed direction, key pickup, door,
  win, flashlight flicker, the eyes. No DOM.
- `render.ts`: `paintBase` (floor + stone walls, cached per maze and size) and `drawFrame`
  (keys, door, player, darkness layer with `destination-out` light clipped to the visibility polygon,
  glints and eyes drawn above the darkness).
- `sounds.ts`: ambient drone (detuned low sines + filtered noise) with a level that drops to 0 while
  paused; step, key, unlock, whisper and win sounds. Never suspends the shared AudioContext (scares use it).
- `MazeGame.tsx`: setup → playing → over. A `requestAnimationFrame` loop runs only while playing
  and not paused; dt is capped at 100 ms.

Testing: property tests that every maze is fully connected with valid keys/exit (R2.1–R2.2), that
following BFS paths through the real `update()` always wins (R2.3, R3.1), that light never passes
through walls (R3.3); component test that input is ignored while paused (R4.1).
