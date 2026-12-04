/**
 * Pure omen scheduler (haunted-house R3, scare-rules.md 10–12). No timers, no DOM.
 * It is fed whether a scare is running, but never sees or touches the scare scheduler's state.
 */
import { MAX_TICK_MS } from '../../config/scare.config';
import {
  OMEN_AFTER_SCARE_MS,
  OMEN_GRACE_MS,
  OMEN_MAX_GAP_SEC,
  OMEN_MIN_GAP_SEC,
} from '../../config/omen.config';

export type Rng = () => number;

export type RoomOmenKind = 'watcher' | 'disturbance';
export type OmenKind = RoomOmenKind | 'possession';

export interface OmenState {
  /** Active play time counted so far (ms). */
  activeMs: number;
  /** Active play time in this round (ms). */
  roundMs: number;
  /** Active play time since the last scare ended (ms); Infinity if none yet. */
  sinceScareMs: number;
  /** activeMs at which the next omen is due. */
  nextAtMs: number;
  /** True from fire until endOmen(). */
  showing: boolean;
}

export interface OmenTick {
  state: OmenState;
  fire: boolean;
  /** A showing omen must be removed now (a scare started). */
  cancel: boolean;
}

function unit(rng: Rng): number {
  const r = rng();
  if (!Number.isFinite(r) || r < 0) return 0;
  return r >= 1 ? 0.999999 : r;
}

export function omenGapMs(rng: Rng): number {
  return (OMEN_MIN_GAP_SEC + unit(rng) * (OMEN_MAX_GAP_SEC - OMEN_MIN_GAP_SEC)) * 1000;
}

export function createOmenSchedule(rng: Rng): OmenState {
  return { activeMs: 0, roundMs: 0, sinceScareMs: Infinity, nextAtMs: omenGapMs(rng), showing: false };
}

/**
 * Advance by dtMs. `counting`: playing, not paused, tab visible. `scaring`: a scare is running.
 */
export function tickOmen(state: OmenState, dtMs: number, counting: boolean, scaring: boolean, rng: Rng): OmenTick {
  if (scaring) {
    // Scares win: cancel a showing omen, restart the after-scare cool-down, draw a fresh gap.
    const cancel = state.showing;
    const next: OmenState = { ...state, sinceScareMs: 0, showing: false };
    if (cancel) next.nextAtMs = state.activeMs + omenGapMs(rng);
    return { state: next, fire: false, cancel };
  }
  if (!counting || state.showing) return { state, fire: false, cancel: false };
  const dt = Number.isFinite(dtMs) ? Math.min(Math.max(dtMs, 0), MAX_TICK_MS) : 0;
  const activeMs = state.activeMs + dt;
  const roundMs = state.roundMs + dt;
  const sinceScareMs = state.sinceScareMs + dt;
  let nextAtMs = state.nextAtMs;
  if (activeMs >= nextAtMs) {
    if (roundMs >= OMEN_GRACE_MS && sinceScareMs >= OMEN_AFTER_SCARE_MS) {
      return { state: { activeMs, roundMs, sinceScareMs, nextAtMs, showing: true }, fire: true, cancel: false };
    }
    const wait = Math.max(OMEN_GRACE_MS - roundMs, OMEN_AFTER_SCARE_MS - sinceScareMs, 0);
    nextAtMs = activeMs + wait + unit(rng) * 4000;
  }
  return { state: { activeMs, roundMs, sinceScareMs, nextAtMs, showing: false }, fire: false, cancel: false };
}

/** The omen finished: schedule the next one. */
export function endOmen(state: OmenState, rng: Rng): OmenState {
  return { ...state, showing: false, nextAtMs: state.activeMs + omenGapMs(rng) };
}

/** Force an omen now (dev word). Null while one is showing, a scare runs, or play is not counting. */
export function forceOmen(state: OmenState, scaring: boolean, counting = true): OmenState | null {
  return state.showing || scaring || !counting ? null : { ...state, showing: true };
}

export function omenNewRound(state: OmenState): OmenState {
  return { ...state, roundMs: 0 };
}

/** Pick a kind uniformly, never repeating the last one when there is a choice. */
export function pickOmenKind(kinds: readonly OmenKind[], last: OmenKind | null, rng: Rng): OmenKind | null {
  if (kinds.length === 0) return null;
  const pool = kinds.length > 1 && last ? kinds.filter((k) => k !== last) : kinds;
  return pool[Math.floor(unit(rng) * pool.length)] ?? pool[0];
}
