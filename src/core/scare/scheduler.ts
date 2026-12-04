/**
 * Pure scare scheduler. No timers, no DOM: the director feeds it elapsed time.
 * Rules: .kiro/steering/scare-rules.md (R1 in .kiro/specs/scare-engine/requirements.md).
 */
import { GRACE_MS, MAX_TICK_MS } from '../../config/scare.config';

export type Rng = () => number;

export interface GapRange {
  minGapSec: number;
  maxGapSec: number;
}

export interface ScheduleState {
  /** Active play time counted so far (ms). */
  activeMs: number;
  /** Active play time in the current round (ms); reset by newRound(). */
  roundMs: number;
  /** activeMs at which the next scare is due. */
  nextAtMs: number;
  /** True from fire until endScare(). */
  scaring: boolean;
}

export interface TickResult {
  state: ScheduleState;
  fire: boolean;
}

/** Keep rng output inside [0, 1) even if a caller passes something odd. */
function unit(rng: Rng): number {
  const r = rng();
  if (!Number.isFinite(r) || r < 0) return 0;
  return r >= 1 ? 0.999999 : r;
}

/** A uniformly random gap in [minGapSec, maxGapSec], in ms. */
export function randomGapMs(rng: Rng, gaps: GapRange): number {
  const lo = Math.max(0, Math.min(gaps.minGapSec, gaps.maxGapSec)) * 1000;
  const hi = Math.max(gaps.minGapSec, gaps.maxGapSec) * 1000;
  return lo + unit(rng) * (hi - lo);
}

export function createSchedule(rng: Rng, gaps: GapRange): ScheduleState {
  return { activeMs: 0, roundMs: 0, nextAtMs: randomGapMs(rng, gaps), scaring: false };
}

/**
 * Advance the clock by dtMs. `counting` is false while paused, hidden, outside the
 * 'playing' phase, etc. Returns fire = true exactly when a scare must start.
 */
export function tick(state: ScheduleState, dtMs: number, counting: boolean, rng: Rng): TickResult {
  if (state.scaring || !counting) return { state, fire: false };
  const dt = Number.isFinite(dtMs) ? Math.min(Math.max(dtMs, 0), MAX_TICK_MS) : 0;
  const activeMs = state.activeMs + dt;
  const roundMs = state.roundMs + dt;
  let nextAtMs = state.nextAtMs;

  if (activeMs >= nextAtMs) {
    if (roundMs >= GRACE_MS) {
      return { state: { activeMs, roundMs, nextAtMs, scaring: true }, fire: true };
    }
    // Due during the grace period: push it past the grace with a random 0–6 s jitter so it
    // never lands on a predictable "15 seconds in".
    nextAtMs = activeMs + (GRACE_MS - roundMs) + unit(rng) * 6000;
  }
  return { state: { activeMs, roundMs, nextAtMs, scaring: false }, fire: false };
}

/** Start a scare now (developer shortcut). Returns null if one is already running. */
export function forceScare(state: ScheduleState): ScheduleState | null {
  return state.scaring ? null : { ...state, scaring: true };
}

/** The scare finished: schedule the next one. */
export function endScare(state: ScheduleState, rng: Rng, gaps: GapRange): ScheduleState {
  return { ...state, scaring: false, nextAtMs: state.activeMs + randomGapMs(rng, gaps) };
}

/** A new round of the game started (grace period applies again). */
export function newRound(state: ScheduleState): ScheduleState {
  return { ...state, roundMs: 0 };
}

/** Settings changed: draw a fresh gap with the new range (only when not scaring). */
export function reschedule(state: ScheduleState, rng: Rng, gaps: GapRange): ScheduleState {
  if (state.scaring) return state;
  return { ...state, nextAtMs: state.activeMs + randomGapMs(rng, gaps) };
}
