import fc from 'fast-check';
import { DIRS, distances, generateMaze, lineOfSight, pathTo, visibilityPolygon, wallSegments, type Dir } from './maze';
import { allKeysFound, createWorld, update, type Input } from './world';

const rngArb = fc.infiniteStream(fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true })).map((s) => {
  const it = s[Symbol.iterator]();
  return () => it.next().value as number;
});
const sizeArb = fc.integer({ min: 3, max: 18 });
const keysArb = fc.integer({ min: 0, max: 6 });

describe('maze generation', () => {
  it('every cell is reachable, walls are consistent, and keys/exit are valid', () => {
    fc.assert(
      fc.property(sizeArb, sizeArb, keysArb, rngArb, (w, h, k, rng) => {
        const m = generateMaze(w, h, k, rng);
        const dist = distances(m, m.start);
        expect(Array.from(dist).every((d) => d >= 0)).toBe(true);
        for (let y = 0; y < m.h; y++) {
          for (let x = 0; x < m.w; x++) {
            for (const d of Object.keys(DIRS) as Dir[]) {
              const { bit, opp, dx, dy } = DIRS[d];
              const nx = x + dx;
              const ny = y + dy;
              const isOpen = (m.open[y * m.w + x] & bit) !== 0;
              if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) expect(isOpen).toBe(false);
              else expect((m.open[ny * m.w + nx] & opp) !== 0).toBe(isOpen);
            }
          }
        }
        const key = (c: { x: number; y: number }) => `${c.x},${c.y}`;
        const used = new Set(m.keys.map(key));
        expect(used.size).toBe(m.keys.length);
        expect(m.keys.length).toBe(Math.min(k, m.w * m.h - 2));
        expect(used.has(key(m.start))).toBe(false);
        expect(used.has(key(m.exit))).toBe(false);
        expect(key(m.exit)).not.toBe(key(m.start));
        const maxD = Math.max(...Array.from(dist));
        expect(dist[m.exit.y * m.w + m.exit.x]).toBe(maxD);
      }),
    );
  });

  it('survives silly sizes', () => {
    const m = generateMaze(Number.NaN, -4, 99, () => 0.5);
    expect(m.w).toBe(3);
    expect(m.h).toBe(3);
    expect(m.keys).toHaveLength(7);
  });
});

describe('playing the maze', () => {
  it('following the shortest paths through the real movement code always escapes', () => {
    fc.assert(
      fc.property(fc.integer({ min: 3, max: 13 }), fc.integer({ min: 0, max: 4 }), rngArb, (n, k, rng) => {
        const w = createWorld(n, k, rng);
        const input: Input = { held: [], queued: null };
        let at = { ...w.maze.start };
        for (const goal of [...w.maze.keys, w.maze.exit]) {
          const path = pathTo(w.maze, at, goal);
          expect(path).not.toBeNull();
          for (const d of path!) {
            input.queued = d;
            let guard = 0;
            do {
              update(w, 50, input, rng, true);
              guard++;
            } while ((w.px !== w.tx || w.py !== w.ty) && !w.won && guard < 100);
            if (w.won) break;
          }
          at = goal;
          if (w.won) break;
        }
        expect(allKeysFound(w)).toBe(true);
        expect(w.won).toBe(true);
      }),
      { numRuns: 60 },
    );
  });

  it('pressing toward a wall turns the light but does not move', () => {
    const w = createWorld(5, 1, () => 0.3);
    const blocked = (Object.keys(DIRS) as Dir[]).find(
      (d) => !(w.maze.open[w.maze.start.y * w.maze.w + w.maze.start.x] & DIRS[d].bit),
    )!;
    const input: Input = { held: [blocked], queued: null };
    for (let i = 0; i < 20; i++) update(w, 50, input, () => 0.5, true);
    expect([w.px, w.py]).toEqual([w.maze.start.x + 0.5, w.maze.start.y + 0.5]);
    expect(Math.abs(w.facing - DIRS[blocked].angle) % (2 * Math.PI)).toBeLessThan(0.05);
  });

  it('the door stays shut until every key is found', () => {
    const w = createWorld(4, 2, () => 0.42);
    w.px = w.tx = w.maze.exit.x + 0.5;
    w.py = w.ty = w.maze.exit.y + 0.5;
    update(w, 16, { held: [], queued: null }, () => 0.5, true);
    expect(w.won).toBe(false);
  });
});

describe('flashlight', () => {
  it('light never passes through a wall', () => {
    fc.assert(
      fc.property(fc.integer({ min: 3, max: 14 }), rngArb, fc.nat(), (n, rng, pick) => {
        const m = generateMaze(n, n, 0, rng);
        const segs = wallSegments(m);
        const c = pick % (m.w * m.h);
        const px = (c % m.w) + 0.5;
        const py = Math.floor(c / m.w) + 0.5;
        for (const p of visibilityPolygon(px, py, 5, segs, 120)) {
          expect(Math.hypot(p.x - px, p.y - py)).toBeLessThanOrEqual(5 + 1e-9);
          // Stop just short of the hit point: nothing may be in the way.
          expect(lineOfSight(segs, px, py, px + (p.x - px) * 0.99, py + (p.y - py) * 0.99)).toBe(true);
        }
      }),
      { numRuns: 80 },
    );
  });
});
