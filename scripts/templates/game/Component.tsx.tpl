import { useEffect, useRef, useState } from 'react';
import type { GameProps } from '../types';

/**
 * Game contract (see .kiro/steering/game-contract.md):
 * - freeze EVERYTHING while `paused` is true (timers, loops, input, sounds)
 * - report 'setup' | 'playing' | 'over' with onPhaseChange
 * - use `gameVolume` for game sounds only
 */
export function __COMPONENT__({ paused, onPhaseChange }: GameProps) {
  const [ticks, setTicks] = useState(0);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    onPhaseChange('playing');
    const id = window.setInterval(() => {
      if (!pausedRef.current) setTicks((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="panel narrow center stack">
      <h3 className="title-sm">__TITLE__</h3>
      <p>You have survived {ticks} seconds. {paused ? '(frozen)' : ''}</p>
    </section>
  );
}
