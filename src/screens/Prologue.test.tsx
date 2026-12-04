import { act, fireEvent, render, screen } from '@testing-library/react';
import { Prologue } from './Prologue';
import { hasSeenPrologue, markPrologueSeen, PROLOGUE_MS } from '../core/house/prologue';

function memory(): Pick<Storage, 'getItem' | 'setItem'> {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}
const broken: Pick<Storage, 'getItem' | 'setItem'> = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

describe('the prologue (haunted-house R6)', () => {
  it('plays once per session', () => {
    const s = memory();
    expect(hasSeenPrologue(s)).toBe(false);
    markPrologueSeen(s);
    expect(hasSeenPrologue(s)).toBe(true);
  });

  it('survives blocked storage (it simply plays again)', () => {
    expect(() => markPrologueSeen(broken)).not.toThrow();
    expect(hasSeenPrologue(broken)).toBe(false);
    expect(hasSeenPrologue(undefined)).toBe(false);
  });

  it('any key ends it, exactly once', () => {
    const onDone = vi.fn();
    render(<Prologue gameVolume={0} onDone={onDone} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'a' });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('the Skip button and a click end it', () => {
    const onDone = vi.fn();
    render(<Prologue gameVolume={0} onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('ends on its own within 7 s', () => {
    vi.useFakeTimers();
    try {
      const onDone = vi.fn();
      render(<Prologue gameVolume={0} onDone={onDone} />);
      expect(PROLOGUE_MS).toBeLessThanOrEqual(7000);
      act(() => {
        vi.advanceTimersByTime(PROLOGUE_MS + 10);
      });
      expect(onDone).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
