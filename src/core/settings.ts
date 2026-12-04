import {
  DEFAULT_MAX_GAP_SEC,
  DEFAULT_MIN_GAP_SEC,
  GAP_LIMIT_MAX_SEC,
  GAP_LIMIT_MIN_SEC,
} from '../config/scare.config';

export interface Settings {
  /** Shortest random gap between scares, seconds. */
  minGapSec: number;
  /** Longest random gap between scares, seconds. */
  maxGapSec: number;
  /** 0–1 volume for game sounds only. Scares ignore it. */
  gameVolume: number;
}

export const DEFAULT_SETTINGS: Settings = {
  minGapSec: DEFAULT_MIN_GAP_SEC,
  maxGapSec: DEFAULT_MAX_GAP_SEC,
  gameVolume: 0.6,
};

const STORAGE_KEY = 'spook-e:settings:v1';

function finite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/**
 * Turn anything (parsed JSON, garbage, null) into valid settings.
 * Invariants: GAP_LIMIT_MIN ≤ min ≤ max ≤ GAP_LIMIT_MAX, 0 ≤ gameVolume ≤ 1, all integers for gaps.
 */
export function parseSettings(raw: unknown): Settings {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const minRaw = finite(obj.minGapSec) ?? DEFAULT_SETTINGS.minGapSec;
  const maxRaw = finite(obj.maxGapSec) ?? DEFAULT_SETTINGS.maxGapSec;
  const volRaw = finite(obj.gameVolume) ?? DEFAULT_SETTINGS.gameVolume;

  const minGapSec = Math.round(clamp(minRaw, GAP_LIMIT_MIN_SEC, GAP_LIMIT_MAX_SEC));
  const maxGapSec = Math.round(clamp(maxRaw, minGapSec, GAP_LIMIT_MAX_SEC));
  const gameVolume = clamp(volRaw, 0, 1);
  return { minGapSec, maxGapSec, gameVolume };
}

export function loadSettings(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): Settings {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    return parseSettings(text ? JSON.parse(text) : null);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(
  settings: Settings,
  storage: Pick<Storage, 'setItem'> | undefined = safeStorage(),
): Settings {
  const valid = parseSettings(settings);
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(valid));
  } catch {
    // Storage full or blocked (private mode): settings still apply for this session.
  }
  return valid;
}

function safeStorage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}
