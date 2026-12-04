/**
 * Pure maze logic: generation, path finding, wall geometry and line of sight.
 * All randomness comes from the injected rng so everything can be property-tested.
 */
export type Rng = () => number;
export type Dir = 'up' | 'right' | 'down' | 'left';

export const N = 1;
export const E = 2;
export const S = 4;
export const W = 8;

export const DIRS: Record<Dir, { bit: number; opp: number; dx: number; dy: number; angle: number }> = {
  up: { bit: N, opp: S, dx: 0, dy: -1, angle: -Math.PI / 2 },
  right: { bit: E, opp: W, dx: 1, dy: 0, angle: 0 },
  down: { bit: S, opp: N, dx: 0, dy: 1, angle: Math.PI / 2 },
  left: { bit: W, opp: E, dx: -1, dy: 0, angle: Math.PI },
};
export const DIR_ORDER: readonly Dir[] = ['up', 'right', 'down', 'left'];

export interface Cell {
  x: number;
  y: number;
}

export interface Maze {
  w: number;
  h: number;
  /** Per cell: bitmask of open sides (N, E, S, W). */
  open: Uint8Array;
  start: Cell;
  exit: Cell;
  keys: Cell[];
}

export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Pt {
  x: number;
  y: number;
}

export function unit(rng: Rng): number {
  const r = rng();
  return Number.isFinite(r) && r >= 0 && r < 1 ? r : 0;
}

function clampInt(n: number, lo: number, hi: number): number {
  if (!Number.isFinite(n)) return lo;
  return Math.min(hi, Math.max(lo, Math.round(n)));
}

export function inBounds(m: Maze, x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < m.w && y < m.h;
}

export function canMove(m: Maze, x: number, y: number, dir: Dir): boolean {
  if (!inBounds(m, x, y)) return false;
  return (m.open[y * m.w + x] & DIRS[dir].bit) !== 0;
}

function shuffle<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(unit(rng) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** BFS distance in steps from `from` to every cell; -1 where unreachable. */
export function distances(m: Maze, from: Cell): Int32Array {
  const dist = new Int32Array(m.w * m.h).fill(-1);
  if (!inBounds(m, from.x, from.y)) return dist;
  const queue = [from.y * m.w + from.x];
  dist[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    const x = i % m.w;
    const y = (i / m.w) | 0;
    for (const d of DIR_ORDER) {
      if (!(m.open[i] & DIRS[d].bit)) continue;
      const nx = x + DIRS[d].dx;
      const ny = y + DIRS[d].dy;
      if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h) continue;
      const n = ny * m.w + nx;
      if (dist[n] === -1) {
        dist[n] = dist[i] + 1;
        queue.push(n);
      }
    }
  }
  return dist;
}

/** Shortest list of moves from `from` to `to`, or null if unreachable. */
export function pathTo(m: Maze, from: Cell, to: Cell): Dir[] | null {
  if (!inBounds(m, from.x, from.y) || !inBounds(m, to.x, to.y)) return null;
  const prev = new Int32Array(m.w * m.h).fill(-1);
  const how: Dir[] = new Array(m.w * m.h);
  const start = from.y * m.w + from.x;
  const goal = to.y * m.w + to.x;
  prev[start] = start;
  const queue = [start];
  for (let head = 0; head < queue.length && prev[goal] === -1; head++) {
    const i = queue[head];
    const x = i % m.w;
    const y = (i / m.w) | 0;
    for (const d of DIR_ORDER) {
      if (!canMove(m, x, y, d)) continue;
      const n = (y + DIRS[d].dy) * m.w + (x + DIRS[d].dx);
      if (prev[n] !== -1) continue;
      prev[n] = i;
      how[n] = d;
      queue.push(n);
    }
  }
  if (prev[goal] === -1) return null;
  const path: Dir[] = [];
  for (let i = goal; i !== start; i = prev[i]) path.push(how[i]);
  return path.reverse();
}

/**
 * A random maze: depth-first backtracker from the bottom-left corner, then a few extra openings
 * (loops). The exit is the cell farthest from the start; keys prefer cells far from the start.
 */
export function generateMaze(width: number, height: number, keyCount: number, rng: Rng, loopChance = 0.08): Maze {
  const w = clampInt(width, 3, 40);
  const h = clampInt(height, 3, 40);
  const open = new Uint8Array(w * h);
  const visited = new Uint8Array(w * h);
  const start: Cell = { x: 0, y: h - 1 };

  const stack = [start.y * w + start.x];
  visited[stack[0]] = 1;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const cx = cur % w;
    const cy = (cur / w) | 0;
    const options = DIR_ORDER.filter((d) => {
      const nx = cx + DIRS[d].dx;
      const ny = cy + DIRS[d].dy;
      return nx >= 0 && ny >= 0 && nx < w && ny < h && !visited[ny * w + nx];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const d = options[Math.floor(unit(rng) * options.length)];
    const next = (cy + DIRS[d].dy) * w + (cx + DIRS[d].dx);
    open[cur] |= DIRS[d].bit;
    open[next] |= DIRS[d].opp;
    visited[next] = 1;
    stack.push(next);
  }

  const chance = Number.isFinite(loopChance) ? Math.min(Math.max(loopChance, 0), 1) : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (x < w - 1 && !(open[i] & E) && unit(rng) < chance) {
        open[i] |= E;
        open[i + 1] |= W;
      }
      if (y < h - 1 && !(open[i] & S) && unit(rng) < chance) {
        open[i] |= S;
        open[i + w] |= N;
      }
    }
  }

  const maze: Maze = { w, h, open, start, exit: start, keys: [] };
  const dist = distances(maze, start);
  let exitIndex = 0;
  for (let i = 1; i < dist.length; i++) if (dist[i] > dist[exitIndex]) exitIndex = i;
  maze.exit = { x: exitIndex % w, y: (exitIndex / w) | 0 };

  const startIndex = start.y * w + start.x;
  const maxDist = dist[exitIndex];
  const others: number[] = [];
  for (let i = 0; i < w * h; i++) if (i !== startIndex && i !== exitIndex) others.push(i);
  const far = shuffle(others.filter((i) => dist[i] >= maxDist * 0.35), rng);
  const near = shuffle(others.filter((i) => dist[i] < maxDist * 0.35), rng);
  const k = clampInt(keyCount, 0, others.length);
  maze.keys = [...far, ...near].slice(0, k).map((i) => ({ x: i % w, y: (i / w) | 0 }));
  return maze;
}

/** Wall line segments in cell units (a cell spans [x, x+1] × [y, y+1]). */
export function wallSegments(m: Maze): Seg[] {
  const segs: Seg[] = [];
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      const o = m.open[y * m.w + x];
      if (!(o & N)) segs.push({ x1: x, y1: y, x2: x + 1, y2: y });
      if (!(o & W)) segs.push({ x1: x, y1: y, x2: x, y2: y + 1 });
      if (y === m.h - 1 && !(o & S)) segs.push({ x1: x, y1: y + 1, x2: x + 1, y2: y + 1 });
      if (x === m.w - 1 && !(o & E)) segs.push({ x1: x + 1, y1: y, x2: x + 1, y2: y + 1 });
    }
  }
  return segs;
}

/** Distance along the ray from (px, py) at `angle` to the first wall, capped at maxDist. */
export function castRay(px: number, py: number, angle: number, maxDist: number, segs: readonly Seg[]): number {
  const rx = Math.cos(angle);
  const ry = Math.sin(angle);
  let best = maxDist;
  for (const s of segs) {
    const sx = s.x2 - s.x1;
    const sy = s.y2 - s.y1;
    const denom = rx * sy - ry * sx;
    if (Math.abs(denom) < 1e-12) continue;
    const qx = s.x1 - px;
    const qy = s.y1 - py;
    const t = (qx * sy - qy * sx) / denom;
    const u = (qx * ry - qy * rx) / denom;
    if (t >= 0 && t < best && u >= -1e-9 && u <= 1 + 1e-9) best = t;
  }
  return best;
}

/** Walls within `radius` of a point (cheap pre-filter for ray casting). */
export function nearbySegments(px: number, py: number, radius: number, segs: readonly Seg[]): Seg[] {
  return segs.filter(
    (s) =>
      Math.max(s.x1, s.x2) >= px - radius &&
      Math.min(s.x1, s.x2) <= px + radius &&
      Math.max(s.y1, s.y2) >= py - radius &&
      Math.min(s.y1, s.y2) <= py + radius,
  );
}

/** Points where `rays` evenly spread rays stop: the area visible from (px, py) within radius. */
export function visibilityPolygon(px: number, py: number, radius: number, segs: readonly Seg[], rays = 240): Pt[] {
  const near = nearbySegments(px, py, radius, segs);
  const n = Math.max(8, Math.floor(rays));
  const pts: Pt[] = [];
  // A small irrational offset keeps rays from passing exactly through wall corners.
  const offset = 0.0137;
  for (let i = 0; i < n; i++) {
    const a = offset + (i / n) * Math.PI * 2;
    const d = castRay(px, py, a, radius, near);
    pts.push({ x: px + Math.cos(a) * d, y: py + Math.sin(a) * d });
  }
  return pts;
}

/** True when the straight line from a to b crosses no wall. */
export function lineOfSight(segs: readonly Seg[], ax: number, ay: number, bx: number, by: number): boolean {
  const rx = bx - ax;
  const ry = by - ay;
  for (const s of segs) {
    const sx = s.x2 - s.x1;
    const sy = s.y2 - s.y1;
    const denom = rx * sy - ry * sx;
    if (Math.abs(denom) < 1e-12) continue;
    const qx = s.x1 - ax;
    const qy = s.y1 - ay;
    const t = (qx * sy - qy * sx) / denom;
    const u = (qx * ry - qy * rx) / denom;
    if (t > 1e-6 && t < 1 - 1e-6 && u >= -1e-9 && u <= 1 + 1e-9) return false;
  }
  return true;
}
