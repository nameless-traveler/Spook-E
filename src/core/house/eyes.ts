/** Portrait eyes that follow the pointer. Pure, so it can be property-tested (haunted-house R1.3). */
export interface Vec {
  x: number;
  y: number;
}

/**
 * How far a pupil moves from the centre of its eye toward the pointer.
 * The result never leaves a circle of radius maxR, and is (0, 0) for any odd input.
 * `reach` is the pointer distance at which the pupil reaches the edge of the eye.
 */
export function eyeOffset(pointer: Vec, centre: Vec, maxR: number, reach = 420): Vec {
  const dx = pointer.x - centre.x;
  const dy = pointer.y - centre.y;
  const d = Math.hypot(dx, dy);
  if (!Number.isFinite(d) || d === 0 || !Number.isFinite(maxR) || maxR <= 0) return { x: 0, y: 0 };
  const r = reach > 0 && Number.isFinite(reach) ? reach : 1;
  const m = maxR * Math.min(1, d / r);
  return { x: (dx / d) * m, y: (dy / d) * m };
}
