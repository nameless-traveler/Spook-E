import fc from 'fast-check';
import { ghostMood, type GhostMood } from './ghost';

const MOODS: GhostMood[] = ['idle', 'pondering', 'pleased', 'wary', 'banished', 'draw'];

describe('the spirit at the table (haunted-house R2.2)', () => {
  it('has a mood for every possible state', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('setup', 'playing', 'over') as fc.Arbitrary<'setup' | 'playing' | 'over'>,
        fc.boolean(),
        fc.boolean(),
        fc.boolean(),
        fc.option(fc.constantFrom('win', 'loss', 'draw') as fc.Arbitrary<'win' | 'loss' | 'draw'>, { nil: undefined }),
        (stage, thinking, playerInCheck, aiInCheck, outcome) => {
          expect(MOODS).toContain(ghostMood({ stage, thinking, playerInCheck, aiInCheck, outcome }));
        },
      ),
    );
  });

  it.each([
    [{ stage: 'setup', thinking: false, playerInCheck: false, aiInCheck: false }, 'idle'],
    [{ stage: 'playing', thinking: false, playerInCheck: false, aiInCheck: false }, 'idle'],
    [{ stage: 'playing', thinking: true, playerInCheck: false, aiInCheck: false }, 'pondering'],
    [{ stage: 'playing', thinking: false, playerInCheck: true, aiInCheck: false }, 'pleased'],
    [{ stage: 'playing', thinking: true, playerInCheck: false, aiInCheck: true }, 'wary'],
    [{ stage: 'over', thinking: false, playerInCheck: false, aiInCheck: false, outcome: 'win' }, 'banished'],
    [{ stage: 'over', thinking: false, playerInCheck: true, aiInCheck: false, outcome: 'loss' }, 'pleased'],
    [{ stage: 'over', thinking: false, playerInCheck: false, aiInCheck: false, outcome: 'draw' }, 'draw'],
  ] as const)('%o → %s', (input, mood) => {
    expect(ghostMood(input)).toBe(mood);
  });
});
