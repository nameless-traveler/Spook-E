import fc from 'fast-check';
import { Chess } from 'chess.js';
import { pickPhantomMove } from './phantom';

/** A random reachable position: play `plies` random legal moves from the start. */
function randomGame(seed: number[], plies: number): Chess {
  const c = new Chess();
  for (let i = 0; i < plies && !c.isGameOver(); i++) {
    const moves = c.moves();
    c.move(moves[Math.floor((seed[i % seed.length] ?? 0) * moves.length) % moves.length]);
  }
  return c;
}

describe('Possession (haunted-house R5)', () => {
  it('never changes the real game: position, history and turn are identical afterwards', () => {
    fc.assert(
      fc.property(
        fc.array(fc.double({ min: 0, max: 1, noNaN: true, maxExcluded: true }), { minLength: 1, maxLength: 40 }),
        fc.integer({ min: 0, max: 60 }),
        fc.double({ min: 0, max: 1, noNaN: true, maxExcluded: true }),
        (seed, plies, r) => {
          const live = randomGame(seed, plies);
          const fen = live.fen();
          const history = live.history();
          const turn = live.turn();
          const legalBefore = live.moves().sort();
          const phantom = pickPhantomMove(live.fen(), () => r);
          expect(live.fen()).toBe(fen);
          expect(live.history()).toEqual(history);
          expect(live.turn()).toBe(turn);
          expect(live.moves().sort()).toEqual(legalBefore);
          if (live.isGameOver() && live.moves().length === 0) expect(phantom).toBeNull();
          if (phantom) {
            // it is a legal move of the side to move, so it looks plausible
            expect(live.moves({ verbose: true }).some((m) => m.from === phantom.from && m.to === phantom.to)).toBe(true);
            expect(phantom.color).toBe(turn);
          }
        },
      ),
      { numRuns: 60 },
    );
  });

  it('survives a broken position and an odd rng', () => {
    expect(pickPhantomMove('not a fen', () => 0.5)).toBeNull();
    expect(pickPhantomMove(new Chess().fen(), () => NaN)).not.toBeNull();
    expect(pickPhantomMove(new Chess().fen(), () => 7)).not.toBeNull();
  });
});
