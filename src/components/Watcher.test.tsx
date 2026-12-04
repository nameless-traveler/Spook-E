import { act, render } from '@testing-library/react';
import fc from 'fast-check';
import { Watcher } from './Watcher';
import { watcherSpot } from '../core/house/useHouseOmens';

describe('where the Watcher stands (haunted-house R4)', () => {
  it('uses the screen edge on small screens, the window on the menu, and mostly the window in games', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true, maxExcluded: true }), fc.constantFrom('menu', 'game' as const), (r, place) => {
        expect(watcherSpot(true, place, r)).toBe('edge');
      }),
    );
    expect(watcherSpot(false, 'menu', 0.99)).toBe('window');
    expect(watcherSpot(false, 'game', 0.1)).toBe('window');
    expect(watcherSpot(false, 'game', 0.69)).toBe('window');
    expect(watcherSpot(false, 'game', 0.7)).toBe('doorway');
  });
});

describe('the window apparition (haunted-house R4)', () => {
  it('renders a large figure with its own flicker in the window, and a small figure elsewhere', () => {
    const { container, unmount } = render(<Watcher spot="window" onGone={() => {}} />);
    expect(container.querySelector('.watcher.window .apparition')).not.toBeNull();
    expect(container.querySelector('.window-flash')).not.toBeNull();
    unmount();
    const other = render(<Watcher spot="doorway" onGone={() => {}} />);
    expect(other.container.querySelector('.apparition')).toBeNull();
    expect(other.container.querySelector('.watcher.doorway')).not.toBeNull();
  });

  it('slips away when the pointer comes near, but only after it has been seen', () => {
    vi.useFakeTimers();
    try {
      const onGone = vi.fn();
      const { container } = render(<Watcher spot="window" onGone={onGone} />);
      const el = container.querySelector('.watcher') as HTMLElement;
      el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 200, right: 100, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });
      const near = () => window.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: 50, clientY: 100 }));
      act(() => near());
      expect(el.className).not.toContain('fleeing');
      vi.spyOn(performance, 'now').mockReturnValue(performance.now() + 5000);
      act(() => near());
      expect(el.className).toContain('fleeing');
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(onGone).toHaveBeenCalledTimes(1);
    } finally {
      vi.restoreAllMocks();
      vi.useRealTimers();
    }
  });
});
