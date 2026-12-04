import fc from 'fast-check';
import { OMEN_AFTER_SCARE_MS, OMEN_GRACE_MS, OMEN_MAX_GAP_SEC, OMEN_MIN_GAP_SEC } from '../../config/omen.config';
import { MAX_TICK_MS } from '../../config/scare.config';
import { createSchedule, tick as scareTick } from '../scare/scheduler';
import {
  createOmenSchedule,
  endOmen,
  forceOmen,
  omenGapMs,
  omenNewRound,
  pickOmenKind,
  tickOmen,
  type OmenState,
} from './omens';

const rngArb = fc.double({ min: 0, max: 1, noNaN: true, maxExcluded: true });

type Op =
  | { t: 'tick'; dt: number; counting: boolean; scaring: boolean; r: number }
  | { t: 'end'; r: number }
  | { t: 'force'; scaring: boolean }
  | { t: 'round' };

const opArb: fc.Arbitrary<Op> = fc.oneof(
  { weight: 12, arbitrary: fc.record({ t: fc.constant('tick' as const), dt: fc.double({ min: -50, max: 5000, noNaN: true }), counting: fc.boolean(), scaring: fc.boolean(), r: rngArb }) },
  { weight: 2, arbitrary: fc.record({ t: fc.constant('end' as const), r: rngArb }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('force' as const), scaring: fc.boolean() }) },
  { weight: 1, arbitrary: fc.record({ t: fc.constant('round' as const) }) },
);

describe('omen scheduler (haunted-house R3, scare-rules 10–12)', () => {
  it('every gap is within [OMEN_MIN_GAP_SEC, OMEN_MAX_GAP_SEC], for any rng value', () => {
    fc.assert(
      fc.property(fc.double(), (r) => {
        const g = omenGapMs(() => r);
        expect(g).toBeGreaterThanOrEqual(OMEN_MIN_GAP_SEC * 1000);
        expect(g).toBeLessThanOrEqual(OMEN_MAX_GAP_SEC * 1000);
      }),
    );
  });

  it('never fires while not counting, during a scare, while one shows, in the grace period or right after a scare', () => {
    fc.assert(
      fc.property(rngArb, fc.array(opArb, { maxLength: 300 }), (r0, ops) => {
        let s: OmenState = createOmenSchedule(() => r0);
        for (const op of ops) {
          if (op.t === 'tick') {
            const before = s;
            const res = tickOmen(s, op.dt, op.counting, op.scaring, () => op.r);
            if (res.fire) {
              expect(op.counting).toBe(true);
              expect(op.scaring).toBe(false);
              expect(before.showing).toBe(false);
              expect(res.state.roundMs).toBeGreaterThanOrEqual(OMEN_GRACE_MS);
              expect(res.state.sinceScareMs).toBeGreaterThanOrEqual(OMEN_AFTER_SCARE_MS);
            }
            if (op.scaring) expect(res.state.showing).toBe(false);
            if (res.cancel) expect(before.showing).toBe(true);
            // clock jumps are clamped
            expect(res.state.activeMs - before.activeMs).toBeLessThanOrEqual(MAX_TICK_MS);
            s = res.state;
          } else if (op.t === 'end') {
            s = endOmen(s, () => op.r);
          } else if (op.t === 'force') {
            const f = forceOmen(s, op.scaring);
            if (s.showing || op.scaring) expect(f).toBeNull();
            expect(forceOmen(s, op.scaring, false)).toBeNull();
            if (f) s = f;
          } else {
            s = omenNewRound(s);
          }
        }
      }),
    );
  });

  it('a second omen can never start while one is showing (only one at a time)', () => {
    fc.assert(
      fc.property(fc.array(fc.double({ min: 0, max: 1000, noNaN: true }), { maxLength: 400 }), (dts) => {
        let s = createOmenSchedule(() => 0);
        let fires = 0;
        for (const dt of dts) {
          const res = tickOmen(s, dt, true, false, () => 0.5);
          if (res.fire) fires++;
          s = res.state;
        }
        expect(fires).toBeLessThanOrEqual(1);
      }),
    );
  });

  it('eventually fires while playing', () => {
    let s = createOmenSchedule(() => 0.99);
    let fired = false;
    for (let i = 0; i < 2000 && !fired; i++) {
      const res = tickOmen(s, 250, true, false, () => 0.5);
      fired = res.fire;
      s = res.state;
    }
    expect(fired).toBe(true);
  });

  it('a scare cancels a showing omen at once', () => {
    const showing = forceOmen(createOmenSchedule(() => 0), false)!;
    const res = tickOmen(showing, 250, true, true, () => 0.5);
    expect(res.cancel).toBe(true);
    expect(res.state.showing).toBe(false);
  });

  it('does not change the scare schedule (independence, R3.5)', () => {
    fc.assert(
      fc.property(fc.array(fc.tuple(fc.double({ min: 0, max: 2000, noNaN: true }), fc.boolean()), { maxLength: 200 }), (steps) => {
        const scareRng = () => 0.37;
        const gaps = { minGapSec: 20, maxGapSec: 240 };
        let alone = createSchedule(scareRng, gaps);
        let withOmens = createSchedule(scareRng, gaps);
        let omen = createOmenSchedule(() => 0.2);
        for (const [dt, counting] of steps) {
          alone = scareTick(alone, dt, counting, scareRng).state;
          const res = scareTick(withOmens, dt, counting, scareRng);
          withOmens = res.state;
          omen = tickOmen(omen, dt, counting, withOmens.scaring, () => 0.6).state;
        }
        expect(withOmens).toEqual(alone);
      }),
    );
  });

  it('picks a kind from the list and never repeats the last one when there is a choice', () => {
    fc.assert(
      fc.property(rngArb, fc.constantFrom('watcher', 'disturbance', 'possession' as const), (r, last) => {
        const kinds = ['watcher', 'disturbance', 'possession'] as const;
        const k = pickOmenKind(kinds, last, () => r);
        expect(kinds).toContain(k);
        expect(k).not.toBe(last);
      }),
    );
    expect(pickOmenKind([], null, () => 0.5)).toBeNull();
    expect(pickOmenKind(['watcher'], 'watcher', () => 0.5)).toBe('watcher');
  });
});
