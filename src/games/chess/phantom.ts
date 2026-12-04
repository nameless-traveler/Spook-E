import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

/** A move the house "plays" for a moment. Never applied to the real game (haunted-house R5). */
export interface PhantomMove {
  from: Square;
  to: Square;
  piece: PieceSymbol;
  color: Color;
}

/**
 * Pick a plausible move for the side to move, from a *copy* of the position (a FEN string).
 * Prefers quiet moves (no capture) so the illusion reads as "a piece moved", not "a piece died".
 * Returns null when the position has no legal moves or the FEN is invalid.
 */
export function pickPhantomMove(fen: string, rng: () => number): PhantomMove | null {
  let copy: Chess;
  try {
    copy = new Chess(fen);
  } catch {
    return null;
  }
  const moves = copy.moves({ verbose: true });
  if (moves.length === 0) return null;
  const quiet = moves.filter((m) => !m.captured);
  const pool = quiet.length ? quiet : moves;
  const r = rng();
  const i = Number.isFinite(r) ? Math.min(pool.length - 1, Math.max(0, Math.floor(r * pool.length))) : 0;
  const m = pool[i];
  return { from: m.from, to: m.to, piece: m.piece, color: m.color };
}
