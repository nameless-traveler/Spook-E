import fc from 'fast-check';
import { Chess } from 'chess.js';
import { chooseMove, evaluate, positionFor, type Level } from './engine';

/** Reach a random position by playing random legal moves from the start. */
function randomPosition(picks: number[]): Chess {
  const chess = new Chess();
  for (const p of picks) {
    const moves = chess.moves();
    if (moves.length === 0) break;
    chess.move(moves[p % moves.length]);
  }
  return chess;
}

function legalFor(chess: Chess, from: string, to: string, promotion?: string): boolean {
  return chess
    .moves({ verbose: true })
    .some((m) => m.from === from && m.to === to && (m.promotion ?? undefined) === (promotion ?? undefined));
}

const unitArb = fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true });
const picksArb = fc.array(fc.nat(), { maxLength: 120 });

describe('chess engine', () => {
  const cases: [Level, number][] = [
    ['beginner', 80],
    ['intermediate', 40],
    ['hard', 15],
  ];
  for (const [level, numRuns] of cases) {
    it(`${level}: returns a legal move for any reachable position, or null when it is over`, () => {
      fc.assert(
        fc.property(picksArb, unitArb, (picks, r) => {
          const chess = randomPosition(picks);
          // Small time budget keeps the test fast; legality must hold whenever search is cut short.
          let t = 0;
          const move = chooseMove(chess.fen(), level, { rng: () => r, now: () => (t += 25) });
          if (chess.moves().length === 0) expect(move).toBeNull();
          else {
            expect(move).not.toBeNull();
            expect(legalFor(chess, move!.from, move!.to, move!.promotion)).toBe(true);
          }
        }),
        { numRuns },
      );
    }, 60_000);
  }

  it('the fast internal move generator agrees with the public chess.js API', () => {
    fc.assert(
      fc.property(picksArb, (picks) => {
        const chess = randomPosition(picks);
        const key = (m: { from: string; to: string; promotion?: string }) => `${m.from}${m.to}${m.promotion ?? ''}`;
        const fast = positionFor(chess, true).moves().map(key).sort();
        const slow = positionFor(chess, false).moves().map(key).sort();
        expect(fast).toEqual(slow);
        expect(positionFor(chess, true).whiteScore()).toBe(positionFor(chess, false).whiteScore());
      }),
      { numRuns: 150 },
    );
  });

  it('hard takes a free queen', () => {
    const fen = '3q3k/8/8/8/8/8/8/3Q3K w - - 0 1';
    expect(chooseMove(fen, 'hard', () => 0.5)).toMatchObject({ from: 'd1', to: 'd8' });
  });

  it('finds a back-rank mate in one at intermediate', () => {
    const fen = '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1';
    expect(chooseMove(fen, 'intermediate', () => 0.5)).toMatchObject({ from: 'a1', to: 'a8' });
  });

  it('evaluates the start position as equal', () => {
    expect(evaluate(new Chess())).toBe(0);
  });

  it('returns null for garbage FEN and for finished games', () => {
    expect(chooseMove('not a fen', 'hard')).toBeNull();
    // Fool's mate: white is checkmated
    expect(chooseMove('rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', 'hard')).toBeNull();
  });
});
