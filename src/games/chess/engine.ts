/**
 * Small chess opponent: material + piece-square tables, negamax with alpha-beta pruning,
 * iterative deepening with a time budget, and a short capture-only quiescence search.
 *
 * chess.js provides the rules. Its public verbose move API builds SAN strings for every move
 * (which plays each move to test for check/mate) and is far too slow for search, so the search
 * uses chess.js's internal 0x88 move generator when it is present (pinned chess.js 1.4.0) and
 * falls back to the public API otherwise. The engine.test.ts legality property test guards this.
 *
 * Pure: give it a FEN and an rng, get a legal move (or null when the game is over).
 */
import { Chess, type PieceSymbol } from 'chess.js';

export type Level = 'beginner' | 'intermediate' | 'hard';

export interface EngineMove {
  from: string;
  to: string;
  promotion?: string;
}

export interface LevelConfig {
  /** Maximum search depth in plies. */
  depth: number;
  /** Chance of playing a random legal move instead of searching. */
  randomMoveChance: number;
  /** Random score noise (centipawns) at the root, so play is not robotic. */
  noise: number;
  /** Capture-only search depth at the leaves. */
  quiescence: number;
  /** Time budget; deeper iterations are abandoned when it runs out. */
  budgetMs: number;
}

export const LEVELS: Record<Level, LevelConfig> = {
  beginner: { depth: 1, randomMoveChance: 0.4, noise: 60, quiescence: 0, budgetMs: 400 },
  intermediate: { depth: 2, randomMoveChance: 0, noise: 15, quiescence: 2, budgetMs: 1200 },
  hard: { depth: 4, randomMoveChance: 0, noise: 4, quiescence: 4, budgetMs: 2200 },
};

const VALUE: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const MATE = 100_000;

// Piece-square tables from White's point of view, index 0 = a8 … 63 = h1.
// prettier-ignore
const PST: Record<PieceSymbol, readonly number[]> = {
  p: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0,
  ],
  n: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50,
  ],
  b: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20,
  ],
  r: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0,
  ],
  q: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20,
  ],
  k: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20,
  ],
};

// ---------- position adapter ----------

/** A move as the search sees it. `raw` is whatever the backend needs to play it. */
interface SMove {
  from: string;
  to: string;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  raw: unknown;
}

interface Position {
  moves(): SMove[];
  make(m: SMove): void;
  undo(): void;
  inCheck(): boolean;
  turn(): 'w' | 'b';
  /** Material + PST from White's view. */
  whiteScore(): number;
  drawish(): boolean;
}

interface InternalMove {
  from: number;
  to: number;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
}

interface ChessInternals {
  _moves(opts?: { legal?: boolean }): InternalMove[];
  _makeMove(m: InternalMove): void;
  _undoMove(): unknown;
  _isKingAttacked(color: 'w' | 'b'): boolean;
  _board: ({ type: PieceSymbol; color: 'w' | 'b' } | undefined)[];
  _turn: 'w' | 'b';
}

const FILES = 'abcdefgh';
const algebraic = (sq: number) => FILES[sq & 7] + String(8 - (sq >> 4));

function hasInternals(c: Chess): boolean {
  const i = c as unknown as Partial<ChessInternals>;
  return (
    typeof i._moves === 'function' &&
    typeof i._makeMove === 'function' &&
    typeof i._undoMove === 'function' &&
    typeof i._isKingAttacked === 'function' &&
    Array.isArray(i._board) &&
    i._board.length === 128
  );
}

function fastPosition(c: Chess): Position {
  const i = c as unknown as ChessInternals;
  return {
    moves: () =>
      i._moves({ legal: true }).map((m) => ({
        from: algebraic(m.from),
        to: algebraic(m.to),
        piece: m.piece,
        captured: m.captured,
        promotion: m.promotion,
        raw: m,
      })),
    make: (m) => i._makeMove(m.raw as InternalMove),
    undo: () => void i._undoMove(),
    inCheck: () => i._isKingAttacked(i._turn),
    turn: () => i._turn,
    whiteScore: () => {
      let s = 0;
      const b = i._board;
      for (let sq = 0; sq < 128; sq++) {
        if (sq & 0x88) {
          sq += 7;
          continue;
        }
        const p = b[sq];
        if (!p) continue;
        const r = sq >> 4;
        const f = sq & 7;
        if (p.color === 'w') s += VALUE[p.type] + PST[p.type][r * 8 + f];
        else s -= VALUE[p.type] + PST[p.type][(7 - r) * 8 + f];
      }
      return s;
    },
    drawish: () => c.isInsufficientMaterial() || c.isDrawByFiftyMoves(),
  };
}

function slowPosition(c: Chess): Position {
  return {
    moves: () =>
      c.moves({ verbose: true }).map((m) => ({
        from: m.from,
        to: m.to,
        piece: m.piece,
        captured: m.captured,
        promotion: m.promotion as PieceSymbol | undefined,
        raw: m,
      })),
    make: (m) => void c.move({ from: m.from, to: m.to, promotion: m.promotion }),
    undo: () => void c.undo(),
    inCheck: () => c.inCheck(),
    turn: () => c.turn(),
    whiteScore: () => {
      let s = 0;
      const board = c.board();
      for (let r = 0; r < 8; r++)
        for (let f = 0; f < 8; f++) {
          const p = board[r][f];
          if (!p) continue;
          if (p.color === 'w') s += VALUE[p.type] + PST[p.type][r * 8 + f];
          else s -= VALUE[p.type] + PST[p.type][(7 - r) * 8 + f];
        }
      return s;
    },
    drawish: () => c.isInsufficientMaterial() || c.isDrawByFiftyMoves(),
  };
}

export function positionFor(c: Chess, preferFast = true): Position {
  return preferFast && hasInternals(c) ? fastPosition(c) : slowPosition(c);
}

// ---------- search ----------

/** Static evaluation from the point of view of the side to move. */
export function evaluate(chess: Chess): number {
  const pos = positionFor(chess);
  const s = pos.whiteScore();
  return pos.turn() === 'w' ? s : -s;
}

class OutOfTime extends Error {}

interface SearchCtx {
  pos: Position;
  deadline: number;
  nodes: number;
  now: () => number;
}

function orderScore(m: SMove): number {
  let s = 0;
  if (m.captured) s += 10 * VALUE[m.captured] - VALUE[m.piece] + 1000;
  if (m.promotion) s += VALUE[m.promotion] + 900;
  return s;
}

function ordered(moves: SMove[]): SMove[] {
  return moves.sort((a, b) => orderScore(b) - orderScore(a));
}

function checkTime(ctx: SearchCtx) {
  if ((++ctx.nodes & 255) === 0 && ctx.now() > ctx.deadline) throw new OutOfTime();
}

function stand(ctx: SearchCtx): number {
  const s = ctx.pos.whiteScore();
  return ctx.pos.turn() === 'w' ? s : -s;
}

function quiesce(ctx: SearchCtx, alpha: number, beta: number, depth: number): number {
  checkTime(ctx);
  const standPat = stand(ctx);
  if (depth <= 0 || standPat >= beta) return standPat >= beta ? beta : standPat;
  if (standPat > alpha) alpha = standPat;
  const captures = ordered(ctx.pos.moves().filter((m) => m.captured || m.promotion));
  for (const m of captures) {
    ctx.pos.make(m);
    const score = -quiesce(ctx, -beta, -alpha, depth - 1);
    ctx.pos.undo();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(ctx: SearchCtx, depth: number, alpha: number, beta: number, ply: number, q: number): number {
  checkTime(ctx);
  const moves = ctx.pos.moves();
  if (moves.length === 0) return ctx.pos.inCheck() ? -MATE + ply : 0;
  if (ctx.pos.drawish()) return 0;
  if (depth <= 0) return q > 0 ? quiesce(ctx, alpha, beta, q) : stand(ctx);
  let best = -Infinity;
  for (const m of ordered(moves)) {
    ctx.pos.make(m);
    const score = -negamax(ctx, depth - 1, -beta, -alpha, ply + 1, q);
    ctx.pos.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

function unit(rng: () => number): number {
  const r = rng();
  return Number.isFinite(r) && r >= 0 && r < 1 ? r : 0;
}

export interface ChooseOptions {
  rng?: () => number;
  now?: () => number;
  /** For tests: force the public chess.js API path. */
  slow?: boolean;
}

/** Pick a move for the side to move. Returns null if there are no legal moves or the FEN is invalid. */
export function chooseMove(fen: string, level: Level, rngOrOpts: (() => number) | ChooseOptions = {}): EngineMove | null {
  const opts: ChooseOptions = typeof rngOrOpts === 'function' ? { rng: rngOrOpts } : rngOrOpts;
  const rng = opts.rng ?? Math.random;
  const now = opts.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return null;
  }
  const pos = positionFor(chess, !opts.slow);
  const rootMoves = pos.moves();
  if (rootMoves.length === 0) return null;
  const cfg = LEVELS[level] ?? LEVELS.beginner;
  const pick = (m: SMove): EngineMove => (m.promotion ? { from: m.from, to: m.to, promotion: m.promotion } : { from: m.from, to: m.to });

  if (cfg.randomMoveChance > 0 && unit(rng) < cfg.randomMoveChance) {
    return pick(rootMoves[Math.floor(unit(rng) * rootMoves.length)]);
  }

  const ctx: SearchCtx = { pos, deadline: now() + cfg.budgetMs, nodes: 0, now };
  const noise = new Map(rootMoves.map((m) => [m, unit(rng) * cfg.noise]));
  let order = ordered(rootMoves.slice());
  let best: SMove = order[0];

  // Iterative deepening: each completed depth refines the move; running out of time keeps the last one.
  for (let depth = 1; depth <= cfg.depth; depth++) {
    const scored: { m: SMove; s: number }[] = [];
    let alpha = -Infinity;
    try {
      for (const m of order) {
        pos.make(m);
        let s: number;
        try {
          s = -negamax(ctx, depth - 1, -Infinity, -(alpha - cfg.noise), 1, cfg.quiescence) + (noise.get(m) ?? 0);
        } finally {
          pos.undo();
        }
        scored.push({ m, s });
        if (s > alpha) alpha = s;
      }
    } catch (err) {
      if (!(err instanceof OutOfTime)) throw err;
      // Partial iteration: every move in `scored` was searched fully at this depth, and the
      // previous best was searched first, so the best of them is at least as good.
      const partialBest = scored.sort((a, b) => b.s - a.s)[0];
      if (partialBest) best = partialBest.m;
      break;
    }
    scored.sort((a, b) => b.s - a.s);
    best = scored[0].m;
    order = scored.map((x) => x.m);
    if (scored[0].s > MATE / 2) break; // found a mate
  }
  return pick(best);
}
