import fc from 'fast-check';
import { pickScare } from './picker';

const fallback = { id: 'generated:fallback' };

describe('scare picker', () => {
  it('always returns a scare, from the pool when it has one, otherwise the fallback', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.string({ minLength: 1 }), { maxLength: 30 }).map((ids) => ids.map((id) => ({ id }))),
        fc.option(fc.string(), { nil: null }),
        fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
        (pool, lastId, r) => {
          const picked = pickScare(pool, lastId, () => r, () => fallback);
          if (pool.length === 0) expect(picked).toBe(fallback);
          else expect(pool).toContain(picked);
        },
      ),
    );
  });

  it('never repeats the previous scare when there are two or more', () => {
    fc.assert(
      fc.property(
        fc.uniqueArray(fc.string({ minLength: 1 }), { minLength: 2, maxLength: 30 }).map((ids) => ids.map((id) => ({ id }))),
        fc.nat(),
        fc.array(fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }), { minLength: 1, maxLength: 50 }),
        (pool, startIndex, rolls) => {
          let last = pool[startIndex % pool.length].id;
          for (const r of rolls) {
            const picked = pickScare(pool, last, () => r, () => fallback);
            expect(picked.id).not.toBe(last);
            last = picked.id;
          }
        },
      ),
    );
  });

  it('tolerates a broken rng', () => {
    const pool = [{ id: 'a' }, { id: 'b' }];
    expect(pool).toContain(pickScare(pool, null, () => Number.NaN, () => fallback));
    expect(pool).toContain(pickScare(pool, null, () => 1, () => fallback));
  });
});
