import fc from 'fast-check';
import { createSchedule, endScare, forceScare, newRound, randomGapMs, tick, type GapRange } from './scheduler';
import { GRACE_MS, MAX_TICK_MS } from '../../config/scare.config';

const gapsArb: fc.Arbitrary<GapRange> = fc
  .tuple(fc.integer({ min: 5, max: 1800 }), fc.integer({ min: 0, max: 1800 }))
  .map(([min, extra]) => ({ minGapSec: min, maxGapSec: Math.min(1800, min + extra) }));

/** rng driven by fast-check so failures shrink and replay. */
const rngArb = fc.infiniteStream(fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true })).map((s) => {
  const it = s[Symbol.iterator]();
  return () => it.next().value as number;
});

const stepArb = fc.record({
  dt: fc.oneof(fc.integer({ min: 0, max: 400 }), fc.integer({ min: 0, max: 120_000 }), fc.constant(Number.NaN)),
  counting: fc.boolean(),
  event: fc.constantFrom('none', 'none', 'none', 'none', 'end', 'round', 'force'),
});

describe('scare scheduler', () => {
  it('every gap lies within [min, max]', () => {
    fc.assert(
      fc.property(gapsArb, fc.double({ min: -1, max: 2, noNaN: true }), (gaps, r) => {
        const ms = randomGapMs(() => r, gaps);
        expect(ms).toBeGreaterThanOrEqual(gaps.minGapSec * 1000);
        expect(ms).toBeLessThanOrEqual(gaps.maxGapSec * 1000);
      }),
    );
  });

  it('never fires while not counting, during a scare, or inside the grace period; one at a time', () => {
    fc.assert(
      fc.property(gapsArb, rngArb, fc.array(stepArb, { maxLength: 300 }), (gaps, rng, steps) => {
        let s = createSchedule(rng, gaps);
        for (const step of steps) {
          const before = s;
          const res = tick(s, step.dt, step.counting, rng);
          if (res.fire) {
            expect(step.counting).toBe(true);
            expect(before.scaring).toBe(false);
            expect(res.state.roundMs).toBeGreaterThanOrEqual(GRACE_MS);
            expect(res.state.scaring).toBe(true);
          }
          if (!step.counting || before.scaring) expect(res.state).toBe(before);
          // time only moves forward, by at most MAX_TICK_MS per tick
          expect(res.state.activeMs - before.activeMs).toBeGreaterThanOrEqual(0);
          expect(res.state.activeMs - before.activeMs).toBeLessThanOrEqual(MAX_TICK_MS);
          s = res.state;
          if (step.event === 'end' && s.scaring) s = endScare(s, rng, gaps);
          if (step.event === 'round') s = newRound(s);
          if (step.event === 'force') {
            const forced = forceScare(s);
            if (s.scaring) expect(forced).toBeNull();
            else s = forced!;
          }
        }
      }),
    );
  });

  it('always fires eventually while playing, no later than grace + max gap + jitter', () => {
    fc.assert(
      fc.property(gapsArb, rngArb, (gaps, rng) => {
        let s = createSchedule(rng, gaps);
        let elapsed = 0;
        const limit = GRACE_MS + gaps.maxGapSec * 1000 + 6000 + 1000;
        for (;;) {
          const res = tick(s, 1000, true, rng);
          elapsed += 1000;
          s = res.state;
          if (res.fire) break;
          expect(elapsed).toBeLessThanOrEqual(limit);
        }
        // and the next one comes after a fresh gap, not instantly
        s = endScare(s, rng, gaps);
        expect(s.nextAtMs - s.activeMs).toBeGreaterThanOrEqual(gaps.minGapSec * 1000);
      }),
      { numRuns: 60 },
    );
  });

  it('a clock jump (sleeping laptop) does not cause an instant scare', () => {
    const gaps = { minGapSec: 60, maxGapSec: 60 };
    let s = createSchedule(() => 0, gaps);
    s = tick(s, 20_000, true, () => 0).state; // 20 s, clamped to 1 s
    s = tick(s, 3_600_000, true, () => 0).state; // one hour asleep
    expect(s.activeMs).toBe(2 * MAX_TICK_MS);
    expect(s.scaring).toBe(false);
  });
});
