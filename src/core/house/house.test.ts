import fc from 'fast-check';
import { eyeOffset } from './eyes';
import { sceneFor } from './scene';

const num = fc.double({ noNaN: false });

describe('portrait eyes (haunted-house R1.3)', () => {
  it('never leave the eye socket and are always finite', () => {
    fc.assert(
      fc.property(num, num, num, num, fc.double({ min: -5, max: 40, noNaN: false }), (px, py, cx, cy, r) => {
        const o = eyeOffset({ x: px, y: py }, { x: cx, y: cy }, r);
        expect(Number.isFinite(o.x) && Number.isFinite(o.y)).toBe(true);
        const limit = Number.isFinite(r) && r > 0 ? r : 0;
        expect(Math.hypot(o.x, o.y)).toBeLessThanOrEqual(limit + 1e-9);
      }),
    );
  });

  it('look toward the pointer', () => {
    const o = eyeOffset({ x: 1000, y: 0 }, { x: 0, y: 0 }, 3);
    expect(o.x).toBeCloseTo(3);
    expect(o.y).toBeCloseTo(0);
    expect(eyeOffset({ x: 0, y: -50 }, { x: 0, y: 0 }, 3).y).toBeLessThan(0);
  });
});

describe('rooms of the house (haunted-house R1.1)', () => {
  it('puts each screen in its room', () => {
    expect(sceneFor('warning')).toBe('threshold');
    expect(sceneFor('menu')).toBe('parlour');
    expect(sceneFor('prologue')).toBe('parlour');
    expect(sceneFor('settings')).toBe('parlour');
    expect(sceneFor('crypt')).toBe('crypt');
    expect(sceneFor('game', 'cellar')).toBe('cellar');
    expect(sceneFor('game', 'parlour')).toBe('parlour');
    expect(sceneFor('game')).toBe('parlour');
  });
});
