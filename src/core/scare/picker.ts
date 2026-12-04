import type { Rng } from './scheduler';

/**
 * Choose the next scare. Never returns nothing: an empty pool uses the fallback.
 * With 2+ items, never repeats the previous one.
 */
export function pickScare<T extends { id: string }>(
  pool: readonly T[],
  lastId: string | null,
  rng: Rng,
  fallback: () => T,
): T {
  if (pool.length === 0) return fallback();
  const candidates = pool.length >= 2 && lastId !== null ? pool.filter((s) => s.id !== lastId) : pool;
  const list = candidates.length > 0 ? candidates : pool;
  const r = rng();
  const unit = Number.isFinite(r) && r >= 0 && r < 1 ? r : 0;
  return list[Math.floor(unit * list.length)];
}
