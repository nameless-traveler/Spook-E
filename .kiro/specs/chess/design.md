# Design: Haunted Chess

- `games/chess/index.ts` – contract exports (`meta`, `Component`).
- `games/chess/engine.ts` – pure: `evaluate(chess)`, `search(chess, depth, α, β)`, `chooseMove(fen, level, rng)`
  returning `{from,to,promotion}` or `null`. Material + piece-square tables, captures ordered first.
- `games/chess/engine.worker.ts` – thin wrapper: `onmessage({id,fen,level,seed}) → postMessage({id,move})`.
- `games/chess/useOpponent.ts` – owns the worker (fallback: `setTimeout` + `chooseMove`), min "thinking"
  time 450 ms, holds the reply while `paused`, discards stale replies by request id.
- `games/chess/ChessGame.tsx` – setup panel → board → game-over panel. Reports phases.
- `games/chess/sounds.ts` – tiny WebAudio "thock" / capture sounds at `gameVolume`.

Testing: property test on `chooseMove` legality over random playouts (R3.3); hook test that a reply
arriving while paused is applied only after resume (R4.1).
