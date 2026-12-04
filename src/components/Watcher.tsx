import { useEffect, useRef, useState } from 'react';
import { WATCHER_FLEE_PX, WATCHER_TOUCH_MS } from '../config/omen.config';
import type { WatcherSpot } from '../core/house/HouseContext';

/** Ignore the pointer while the figure is still fading in, so it is actually seen. */
const NOTICE_AFTER_MS = 900;

/**
 * The Watcher: a figure that is only there while you are not looking at it (haunted-house R4).
 * Decorative: the room it lives in is aria-hidden and ignores the pointer.
 */
export function Watcher({ spot, onGone }: { spot: WatcherSpot; onGone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fleeing, setFleeing] = useState(false);
  const onGoneRef = useRef(onGone);
  useEffect(() => {
    onGoneRef.current = onGone;
  }, [onGone]);

  useEffect(() => {
    const born = performance.now();
    let gone = false;
    let timer = 0;
    const flee = () => {
      if (gone) return;
      gone = true;
      setFleeing(true);
      timer = window.setTimeout(() => onGoneRef.current(), 450);
    };
    const coarse = !window.matchMedia || window.matchMedia('(pointer: coarse)').matches;
    const touchTimer = coarse ? window.setTimeout(flee, WATCHER_TOUCH_MS) : 0;
    const move = (e: PointerEvent) => {
      if (performance.now() - born < NOTICE_AFTER_MS) return;
      const box = ref.current?.getBoundingClientRect();
      if (!box || box.width === 0) return;
      const d = Math.hypot(e.clientX - (box.left + box.width / 2), e.clientY - (box.top + box.height / 2));
      if (d < WATCHER_FLEE_PX) flee();
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.clearTimeout(timer);
      window.clearTimeout(touchTimer);
    };
  }, []);

  return (
    <div ref={ref} className={`watcher ${spot}${fleeing ? ' fleeing' : ''}`} data-testid="watcher">
      <svg viewBox="0 0 100 160" width="100%" height="100%" preserveAspectRatio="xMidYMax meet" focusable="false">
        <path
          className="watcher-body"
          d="M50 6 C 64 6, 70 18, 69 32 C 68 44, 62 50, 60 54 C 78 58, 90 70, 94 92 L 100 160 L 0 160 L 6 92 C 10 70, 22 58, 40 54 C 38 50, 32 44, 31 32 C 30 18, 36 6, 50 6 Z"
        />
        <ellipse className="watcher-eye" cx="43" cy="31" rx="2.6" ry="1.5" />
        <ellipse className="watcher-eye" cx="57" cy="31" rx="2.6" ry="1.5" />
      </svg>
    </div>
  );
}
