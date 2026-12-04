import fc from 'fast-check';
import {
  EMPTY_MEMORY,
  forgetMemory,
  greeting,
  loadMemory,
  parseMemory,
  recordResult,
  recordScare,
  recordVisit,
  saveMemory,
  type HouseMemory,
} from './houseMemory';

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

const valid = (m: HouseMemory) => {
  for (const n of [m.visits, m.scaresSurvived]) {
    expect(Number.isInteger(n) && n >= 0).toBe(true);
  }
  for (const t of Object.values(m.tally)) for (const n of Object.values(t)) expect(Number.isInteger(n) && n >= 0).toBe(true);
  if (m.last) expect(['win', 'loss', 'draw']).toContain(m.last.outcome);
};

describe('the house remembers (haunted-house R7)', () => {
  it('parsing survives anything and never yields negative counts', () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        const m = parseMemory(raw);
        valid(m);
        expect(greeting(m).length).toBeGreaterThan(0);
      }),
    );
    fc.assert(
      fc.property(
        fc.record({
          visits: fc.oneof(fc.integer(), fc.double(), fc.string()),
          scaresSurvived: fc.oneof(fc.integer(), fc.double()),
          last: fc.anything(),
          tally: fc.dictionary(fc.string(), fc.anything()),
        }),
        (raw) => valid(parseMemory(raw)),
      ),
    );
  });

  it('survives corrupt storage', () => {
    const s = memoryStorage();
    s.setItem('spook-e:house:v1', '{not json');
    expect(loadMemory(s)).toEqual(EMPTY_MEMORY);
    const thrower = {
      getItem: () => {
        throw new Error('x');
      },
      setItem: () => {
        throw new Error('x');
      },
      removeItem: () => {
        throw new Error('x');
      },
    };
    expect(loadMemory(thrower)).toEqual(EMPTY_MEMORY);
    expect(() => saveMemory(EMPTY_MEMORY, thrower)).not.toThrow();
    expect(forgetMemory(thrower)).toEqual(EMPTY_MEMORY);
  });

  it('records visits, scares and results, round-trips them and forgets on request', () => {
    const s = memoryStorage();
    let m = recordVisit(recordVisit(EMPTY_MEMORY));
    m = recordScare(m);
    m = recordResult(m, 'chess', 'loss');
    m = recordResult(m, 'chess', 'win');
    m = recordResult(m, 'Not An Id!', 'win');
    saveMemory(m, s);
    const back = loadMemory(s);
    expect(back).toEqual(m);
    expect(back.tally.chess).toEqual({ win: 1, loss: 1, draw: 0 });
    expect(back.last).toEqual({ game: 'chess', outcome: 'win' });
    expect(forgetMemory(s)).toEqual(EMPTY_MEMORY);
    expect(loadMemory(s)).toEqual(EMPTY_MEMORY);
  });

  it('greets the player from what it remembers', () => {
    expect(greeting(recordVisit(EMPTY_MEMORY))).toBe('Someone new. Sit, and stay a while.');
    const back = recordVisit(recordVisit(EMPTY_MEMORY));
    expect(greeting(back)).toBe('You came back.');
    expect(greeting(recordResult(back, 'chess', 'loss'))).toMatch(/took your soul/);
    expect(greeting(recordResult(back, 'maze', 'win'))).toMatch(/escaped the cellar/);
    expect(greeting(recordResult(back, 'some-new-game', 'draw'))).toMatch(/remembers your last game/);
    expect(greeting(recordScare(recordScare(back)))).toBe('You came back. 2 scares survived.');
  });
});
