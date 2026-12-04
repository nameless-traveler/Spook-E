import { useCallback, useEffect, useRef, useState } from 'react';
import { DEV_SCARE_WORD, TICK_INTERVAL_MS } from '../../config/scare.config';
import { randomGeneratedScare } from './generated/variants';
import { pickScare } from './picker';
import {
  createSchedule,
  endScare,
  forceScare,
  newRound,
  reschedule,
  tick,
  type GapRange,
  type Rng,
  type ScheduleState,
} from './scheduler';
import type { ScareItem } from './types';

interface Options {
  /** True only while scare time should count (playing, not paused, tab visible). */
  counting: boolean;
  gaps: GapRange;
  pool: readonly ScareItem[];
  rng?: Rng;
}

export interface ScareDirector {
  active: ScareItem | null;
  /** Changes with every new scare (use as a React key). */
  activeKey: number;
  end: () => void;
  force: () => void;
  newRound: () => void;
}

/** Drives the pure scheduler with a timer and turns "fire" into an active scare. */
export function useScareDirector({ counting, gaps, pool, rng = Math.random }: Options): ScareDirector {
  const [active, setActive] = useState<{ item: ScareItem; key: number } | null>(null);
  const seqRef = useRef(0);
  const stateRef = useRef<ScheduleState | null>(null);
  const countingRef = useRef(counting);
  const poolRef = useRef(pool);
  const gapsRef = useRef(gaps);
  const rngRef = useRef(rng);
  const lastIdRef = useRef<string | null>(null);

  useEffect(() => {
    countingRef.current = counting;
    poolRef.current = pool;
    rngRef.current = rng;
  });

  const getState = useCallback((): ScheduleState => {
    if (!stateRef.current) stateRef.current = createSchedule(rngRef.current, gapsRef.current);
    return stateRef.current;
  }, []);

  // New gap range from Settings: draw a fresh gap.
  useEffect(() => {
    const changed = gapsRef.current.minGapSec !== gaps.minGapSec || gapsRef.current.maxGapSec !== gaps.maxGapSec;
    gapsRef.current = gaps;
    if (changed && stateRef.current) stateRef.current = reschedule(stateRef.current, rngRef.current, gaps);
  }, [gaps]);

  const start = useCallback(() => {
    const item = pickScare(poolRef.current, lastIdRef.current, rngRef.current, () =>
      randomGeneratedScare(rngRef.current),
    );
    lastIdRef.current = item.id;
    seqRef.current += 1;
    setActive({ item, key: seqRef.current });
  }, []);

  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const res = tick(getState(), now - last, countingRef.current, rngRef.current);
      last = now;
      stateRef.current = res.state;
      if (res.fire) start();
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [getState, start]);

  const end = useCallback(() => {
    stateRef.current = endScare(getState(), rngRef.current, gapsRef.current);
    setActive(null);
  }, [getState]);

  const force = useCallback(() => {
    const forced = forceScare(getState());
    if (!forced) return;
    stateRef.current = forced;
    start();
  }, [getState, start]);

  const onNewRound = useCallback(() => {
    stateRef.current = newRound(getState());
  }, [getState]);

  // Developer / demo shortcut: type the secret word during a game.
  useEffect(() => {
    let buffer = '';
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-DEV_SCARE_WORD.length);
      if (buffer === DEV_SCARE_WORD) {
        buffer = '';
        force();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [force]);

  return { active: active?.item ?? null, activeKey: active?.key ?? 0, end, force, newRound: onNewRound };
}
