/**
 * Pure game state for the Flashlight Maze. update() advances it by dt and returns what happened,
 * so the component only plays sounds and draws. No DOM in here.
 */
import {
  canMove,
  DIR_ORDER,
  DIRS,
  distances,
  generateMaze,
  lineOfSight,
  nearbySegments,
  unit,
  wallSegments,
  type Dir,
  type Maze,
  type Rng,
  type Seg,
} from './maze';

/** Cells per second. */
export const SPEED = 4.2;
/** Half-angle of the flashlight cone (radians) and its reach in cells. */
export const CONE_HALF = 0.55;
export const CONE_LEN = 4.6;
/** Radius of the dim light around the player, in cells. */
export const AMBIENT_R = 1.3;
/** How close (cells) you must get to a key or the door. */
export const PICK_R = 0.3;
/** Longest step a single update may take (ms). */
export const MAX_DT = 100;

export interface Eyes {
  x: number;
  y: number;
  bornMs: number;
  lifeMs: number;
}

export interface World {
  maze: Maze;
  segs: Seg[];
  /** Player position in cell units (centre of a cell = integer + 0.5). */
  px: number;
  py: number;
  /** Cell centre the player is walking to. */
  tx: number;
  ty: number;
  facing: number;
  targetFacing: number;
  collected: boolean[];
  elapsedMs: number;
  eyes: Eyes | null;
  nextEyesMs: number;
  flickerMs: number;
  /** 0–1 flashlight strength (drops during a flicker). */
  light: number;
  won: boolean;
  stepAcc: number;
}

export interface Input {
  /** Directions currently held, oldest first. */
  held: Dir[];
  /** A tap waiting to be used when the player next stands on a cell centre. */
  queued: Dir | null;
}

export type GameEvent = 'step' | 'key' | 'unlock' | 'win' | 'eyes' | 'eyes-lit';

export function createWorld(cells: number, keys: number, rng: Rng): World {
  const maze = generateMaze(cells, cells, keys, rng);
  const px = maze.start.x + 0.5;
  const py = maze.start.y + 0.5;
  const firstOpen = DIR_ORDER.find((d) => canMove(maze, maze.start.x, maze.start.y, d)) ?? 'up';
  const facing = DIRS[firstOpen].angle;
  return {
    maze,
    segs: wallSegments(maze),
    px,
    py,
    tx: px,
    ty: py,
    facing,
    targetFacing: facing,
    collected: maze.keys.map(() => false),
    elapsedMs: 0,
    eyes: null,
    nextEyesMs: 8000 + unit(rng) * 6000,
    flickerMs: 0,
    light: 1,
    won: false,
    stepAcc: 0,
  };
}

export function allKeysFound(w: World): boolean {
  return w.collected.every(Boolean);
}

export function foundCount(w: World): number {
  return w.collected.filter(Boolean).length;
}

/** Signed smallest difference a − b, in (−π, π]. */
export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

/** Is the point (x, y) lit by the flashlight cone or the small circle around the player? */
export function isLit(w: World, x: number, y: number): boolean {
  const dx = x - w.px;
  const dy = y - w.py;
  const dist = Math.hypot(dx, dy);
  if (dist > CONE_LEN) return false;
  const inCircle = dist <= AMBIENT_R;
  const inCone = dist <= CONE_LEN && Math.abs(angleDiff(Math.atan2(dy, dx), w.facing)) <= CONE_HALF;
  if (!inCircle && !inCone) return false;
  return lineOfSight(nearbySegments(w.px, w.py, CONE_LEN + 1, w.segs), w.px, w.py, x, y);
}

function scheduleEyes(w: World, rng: Rng) {
  w.nextEyesMs = w.elapsedMs + 7000 + unit(rng) * 9000;
}

/** Advance the world by dtMs. Mutates `w` and `input` (consumes the queued tap). */
export function update(w: World, dtMs: number, input: Input, rng: Rng, calm: boolean): GameEvent[] {
  const events: GameEvent[] = [];
  if (w.won) return events;
  const dt = Number.isFinite(dtMs) ? Math.min(Math.max(dtMs, 0), MAX_DT) : 0;
  w.elapsedMs += dt;

  // Choose the next step when standing on a cell centre.
  if (w.px === w.tx && w.py === w.ty) {
    const held = [...input.held].reverse();
    const wants = input.queued ? [input.queued, ...held.filter((d) => d !== input.queued)] : held;
    input.queued = null;
    if (wants.length > 0) {
      const cx = Math.floor(w.tx);
      const cy = Math.floor(w.ty);
      // Turn toward what was pressed even into a wall: you can look around with the light.
      w.targetFacing = DIRS[wants[0]].angle;
      const go = wants.find((d) => canMove(w.maze, cx, cy, d));
      if (go) {
        w.tx += DIRS[go].dx;
        w.ty += DIRS[go].dy;
        w.targetFacing = DIRS[go].angle;
      }
    }
  }

  // Walk toward the target.
  const dx = w.tx - w.px;
  const dy = w.ty - w.py;
  const dist = Math.hypot(dx, dy);
  if (dist > 0) {
    const step = (SPEED * dt) / 1000;
    if (dist <= step) {
      w.px = w.tx;
      w.py = w.ty;
    } else {
      w.px += (dx / dist) * step;
      w.py += (dy / dist) * step;
    }
    w.stepAcc += Math.min(dist, step);
    if (w.stepAcc >= 0.5) {
      w.stepAcc -= 0.5;
      events.push('step');
    }
  }
  w.facing += angleDiff(w.targetFacing, w.facing) * Math.min(1, (dt / 1000) * 14);

  // Keys and the door.
  w.maze.keys.forEach((k, i) => {
    if (w.collected[i]) return;
    if (Math.hypot(w.px - (k.x + 0.5), w.py - (k.y + 0.5)) < PICK_R) {
      w.collected[i] = true;
      events.push('key');
      if (allKeysFound(w)) events.push('unlock');
    }
  });
  if (allKeysFound(w) && Math.hypot(w.px - (w.maze.exit.x + 0.5), w.py - (w.maze.exit.y + 0.5)) < PICK_R) {
    w.won = true;
    w.light = 1;
    events.push('win');
    return events;
  }

  // A dying flashlight.
  if (calm) {
    w.flickerMs = 0;
  } else if (w.flickerMs > 0) {
    w.flickerMs = Math.max(0, w.flickerMs - dt);
  } else if (unit(rng) < (0.22 * dt) / 1000) {
    w.flickerMs = 80 + unit(rng) * 160;
  }
  w.light = w.flickerMs > 0 ? 0.3 : 1;

  // Something watches from the dark, and hides from the light.
  if (w.eyes) {
    if (isLit(w, w.eyes.x, w.eyes.y)) {
      w.eyes = null;
      events.push('eyes-lit');
      scheduleEyes(w, rng);
    } else if (w.elapsedMs - w.eyes.bornMs > w.eyes.lifeMs) {
      w.eyes = null;
      scheduleEyes(w, rng);
    }
  } else if (w.elapsedMs >= w.nextEyesMs) {
    const here = { x: Math.floor(w.px), y: Math.floor(w.py) };
    const dist = distances(w.maze, here);
    const spots: number[] = [];
    for (let i = 0; i < dist.length; i++) {
      if (dist[i] < 3 || dist[i] > 8) continue;
      if (!isLit(w, (i % w.maze.w) + 0.5, ((i / w.maze.w) | 0) + 0.5)) spots.push(i);
    }
    if (spots.length > 0) {
      const i = spots[Math.floor(unit(rng) * spots.length)];
      w.eyes = { x: (i % w.maze.w) + 0.5, y: ((i / w.maze.w) | 0) + 0.5, bornMs: w.elapsedMs, lifeMs: 2500 + unit(rng) * 3000 };
      events.push('eyes');
    } else {
      w.nextEyesMs = w.elapsedMs + 3000;
    }
  }
  return events;
}
