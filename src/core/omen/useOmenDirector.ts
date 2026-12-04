import { useCallback, useEffect, useRef, useState } from 'react';
import { DEV_OMEN_WORD, DISTURBANCE_MS, POSSESSION_MS, WATCHER_MAX_MS } from '../../config/omen.config';
import { TICK_INTERVAL_MS } from '../../config/scare.config';
import {
  createOmenSchedule,
  endOmen,
  forceOmen,
  omenNewRound,
  pickOmenKind,
  tickOmen,
  type OmenKind,
  type OmenState,
  type Rng,
} from './omens';

const MAX_MS: Record<OmenKind, number> = {
  watcher: WATCHER_MAX_MS,
  disturbance: DISTURBANCE_MS,
  possession: POSSESSION_MS,
};

interface Options {
  /** Playing, not paused, tab visible. */
  counting: boolean;
  /** A scare is running (scares win). */
  scaring: boolean;
  /** Omens available here. Empty: omens never show. */
  kinds: readonly OmenKind[];
  rng?: Rng;
}

export interface ActiveOmen {
  kind: OmenKind;
  key: number;
}

export interface OmenDirector {
  active: ActiveOmen | null;
  end: () => void;
  newRound: () => void;
}

/** Drives the pure omen scheduler. Independent of the scare director (scare-rules.md 11). */
export function useOmenDirector({ counting, scaring, kinds, rng = Math.random }: Options): OmenDirector {
  const [active, setActive] = useState<ActiveOmen | null>(null);
  const stateRef = useRef<OmenState | null>(null);
  const activeRef = useRef<ActiveOmen | null>(null);
  const seqRef = useRef(0);
  const lastKindRef = useRef<OmenKind | null>(null);
  const live = useRef({ counting, scaring, kinds, rng });

  useEffect(() => {
    live.current = { counting, scaring, kinds, rng };
  });

  const getState = useCallback((): OmenState => {
    if (!stateRef.current) stateRef.current = createOmenSchedule(live.current.rng);
    return stateRef.current;
  }, []);

  const show = useCallback((): boolean => {
    const kind = pickOmenKind(live.current.kinds, lastKindRef.current, live.current.rng);
    if (!kind) return false;
    lastKindRef.current = kind;
    seqRef.current += 1;
    const next = { kind, key: seqRef.current };
    activeRef.current = next;
    setActive(next);
    return true;
  }, []);

  const end = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = null;
    stateRef.current = endOmen(getState(), live.current.rng);
    setActive(null);
  }, [getState]);

  useEffect(() => {
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const { counting: c, scaring: s, rng: r } = live.current;
      const res = tickOmen(getState(), now - last, c, s, r);
      last = now;
      stateRef.current = res.state;
      if (res.cancel && activeRef.current) {
        activeRef.current = null;
        setActive(null);
      }
      if (res.fire && !show()) stateRef.current = endOmen(res.state, r);
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [getState, show]);

  // Scares win, and nothing lingers while paused or hidden.
  useEffect(() => {
    if (!activeRef.current) return;
    if (scaring) {
      activeRef.current = null;
      stateRef.current = { ...getState(), showing: false, sinceScareMs: 0 };
      setActive(null);
    } else if (!counting) {
      end();
    }
  }, [scaring, counting, end, getState]);

  // Every omen is short.
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(end, MAX_MS[active.kind]);
    return () => window.clearTimeout(t);
  }, [active, end]);

  const newRound = useCallback(() => {
    stateRef.current = omenNewRound(getState());
  }, [getState]);

  // Dev / demo shortcut.
  useEffect(() => {
    let buffer = '';
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-DEV_OMEN_WORD.length);
      if (buffer !== DEV_OMEN_WORD) return;
      buffer = '';
      const forced = forceOmen(getState(), live.current.scaring, live.current.counting);
      if (!forced) return;
      stateRef.current = forced;
      if (!show()) stateRef.current = endOmen(forced, live.current.rng);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [getState, show]);

  return { active, end, newRound };
}
