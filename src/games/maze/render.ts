/** Canvas drawing for the Flashlight Maze. All sizes are in device pixels. */
import type { Maze, Pt, Seg } from './maze';

export interface FrameState {
  maze: Maze;
  px: number;
  py: number;
  facing: number;
  collected: readonly boolean[];
  unlocked: boolean;
  light: number;
  eyes: { x: number; y: number; alpha: number; open: number } | null;
  /** Visibility polygon in cell units. */
  poly: readonly Pt[];
  coneHalf: number;
  coneLen: number;
  ambientR: number;
  t: number;
  /** Reduced motion: no pulsing. */
  calm: boolean;
}

function hash(x: number, y: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const cellSize = (maze: Maze, size: number) => size / Math.max(maze.w, maze.h);

function strokeWalls(g: CanvasRenderingContext2D, segs: readonly Seg[], s: number) {
  g.beginPath();
  for (const w of segs) {
    g.moveTo(w.x1 * s, w.y1 * s);
    g.lineTo(w.x2 * s, w.y2 * s);
  }
  g.stroke();
}

/** Floor and walls: drawn once per maze and size. */
export function paintBase(maze: Maze, segs: readonly Seg[], size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const s = cellSize(maze, size);
  g.fillStyle = '#0d0a10';
  g.fillRect(0, 0, size, size);
  for (let y = 0; y < maze.h; y++) {
    for (let x = 0; x < maze.w; x++) {
      const v = hash(x, y);
      g.fillStyle = `rgb(${(54 + v * 18) | 0},${(45 + v * 14) | 0},${(60 + v * 18) | 0})`;
      g.fillRect(x * s, y * s, s + 0.5, s + 0.5);
      if (v > 0.82) {
        // scratches and old bones on the floor
        g.strokeStyle = 'rgba(232,226,208,0.22)';
        g.lineWidth = Math.max(1, s * 0.03);
        g.beginPath();
        g.moveTo(x * s + s * 0.25, y * s + s * (0.3 + hash(y, x) * 0.4));
        g.lineTo(x * s + s * 0.7, y * s + s * (0.35 + hash(x + 7, y) * 0.4));
        g.stroke();
      }
    }
  }
  g.lineCap = 'round';
  g.strokeStyle = '#08060a';
  g.lineWidth = s * 0.3;
  strokeWalls(g, segs, s);
  g.strokeStyle = '#8b7f93';
  g.lineWidth = s * 0.18;
  strokeWalls(g, segs, s);
  g.strokeStyle = 'rgba(214,204,220,0.7)';
  g.lineWidth = Math.max(1, s * 0.05);
  g.save();
  g.translate(-s * 0.03, -s * 0.03);
  strokeWalls(g, segs, s);
  g.restore();

  // The door frame
  const ex = maze.exit.x * s;
  const ey = maze.exit.y * s;
  g.fillStyle = '#1c0a0c';
  g.fillRect(ex + s * 0.22, ey + s * 0.16, s * 0.56, s * 0.68);
  g.strokeStyle = '#5a3420';
  g.lineWidth = Math.max(1, s * 0.06);
  g.strokeRect(ex + s * 0.22, ey + s * 0.16, s * 0.56, s * 0.68);
  return c;
}

function drawKey(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.save();
  g.translate(x, y);
  g.shadowColor = 'rgba(143,255,208,0.9)';
  g.shadowBlur = s * 0.35;
  g.strokeStyle = '#e3c98a';
  g.lineWidth = Math.max(1.5, s * 0.055);
  g.lineCap = 'round';
  g.beginPath();
  g.arc(-s * 0.1, 0, s * 0.09, 0, Math.PI * 2);
  g.moveTo(-s * 0.01, 0);
  g.lineTo(s * 0.2, 0);
  g.moveTo(s * 0.13, 0);
  g.lineTo(s * 0.13, s * 0.07);
  g.moveTo(s * 0.19, 0);
  g.lineTo(s * 0.19, s * 0.09);
  g.stroke();
  g.restore();
}

function conePath(g: CanvasRenderingContext2D, x: number, y: number, r: number, facing: number, half: number) {
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, r, facing - half, facing + half);
  g.closePath();
}

export function drawFrame(
  g: CanvasRenderingContext2D,
  dark: CanvasRenderingContext2D,
  base: HTMLCanvasElement,
  size: number,
  f: FrameState,
) {
  const s = cellSize(f.maze, size);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.drawImage(base, 0, 0);

  // Door
  const ex = f.maze.exit.x * s;
  const ey = f.maze.exit.y * s;
  g.save();
  if (f.unlocked) {
    g.shadowColor = '#ff4d3d';
    g.shadowBlur = s * 0.5;
    g.strokeStyle = '#ff4d3d';
    g.lineWidth = Math.max(1.5, s * 0.06);
    g.strokeRect(ex + s * 0.22, ey + s * 0.16, s * 0.56, s * 0.68);
    g.fillStyle = 'rgba(255,77,61,0.35)';
    g.fillRect(ex + s * 0.25, ey + s * 0.19, s * 0.5, s * 0.62);
  } else {
    g.fillStyle = '#8a6a3a';
    g.beginPath();
    g.arc(ex + s * 0.5, ey + s * 0.48, s * 0.05, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // Keys
  f.maze.keys.forEach((k, i) => {
    if (!f.collected[i]) drawKey(g, (k.x + 0.5) * s, (k.y + 0.5) * s, s);
  });

  // Player with a flashlight
  const ppx = f.px * s;
  const ppy = f.py * s;
  g.fillStyle = '#e8e2d0';
  g.strokeStyle = '#07060a';
  g.lineWidth = Math.max(1, s * 0.04);
  g.beginPath();
  g.arc(ppx, ppy, s * 0.2, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = '#ffe9a8';
  g.beginPath();
  g.arc(ppx + Math.cos(f.facing) * s * 0.17, ppy + Math.sin(f.facing) * s * 0.17, s * 0.07, 0, Math.PI * 2);
  g.fill();

  // Darkness, with light cut out where the walls let it reach
  dark.globalCompositeOperation = 'source-over';
  dark.clearRect(0, 0, size, size);
  dark.fillStyle = 'rgb(3,2,5)';
  dark.fillRect(0, 0, size, size);
  dark.globalCompositeOperation = 'destination-out';
  dark.save();
  if (f.poly.length > 2) {
    dark.beginPath();
    dark.moveTo(f.poly[0].x * s, f.poly[0].y * s);
    for (let i = 1; i < f.poly.length; i++) dark.lineTo(f.poly[i].x * s, f.poly[i].y * s);
    dark.closePath();
    dark.clip();
  }
  const amb = dark.createRadialGradient(ppx, ppy, 0, ppx, ppy, s * f.ambientR);
  amb.addColorStop(0, 'rgba(0,0,0,0.85)');
  amb.addColorStop(0.6, 'rgba(0,0,0,0.45)');
  amb.addColorStop(1, 'rgba(0,0,0,0)');
  dark.fillStyle = amb;
  dark.fillRect(0, 0, size, size);
  if (f.light > 0) {
    const reach = s * f.coneLen;
    const soft = dark.createRadialGradient(ppx, ppy, s * 0.2, ppx, ppy, reach);
    soft.addColorStop(0, `rgba(0,0,0,${0.35 * f.light})`);
    soft.addColorStop(1, 'rgba(0,0,0,0)');
    dark.fillStyle = soft;
    conePath(dark, ppx, ppy, reach, f.facing, f.coneHalf * 1.35);
    dark.fill();
    const beam = dark.createRadialGradient(ppx, ppy, s * 0.2, ppx, ppy, reach);
    beam.addColorStop(0, `rgba(0,0,0,${f.light})`);
    beam.addColorStop(0.7, `rgba(0,0,0,${0.9 * f.light})`);
    beam.addColorStop(1, 'rgba(0,0,0,0)');
    dark.fillStyle = beam;
    conePath(dark, ppx, ppy, reach, f.facing, f.coneHalf);
    dark.fill();
  }
  dark.restore();
  dark.globalCompositeOperation = 'source-over';
  g.drawImage(dark.canvas, 0, 0);

  // Warm tint in the beam (clipped like the light, so it never shows through walls)
  if (f.light > 0) {
    g.save();
    if (f.poly.length > 2) {
      g.beginPath();
      g.moveTo(f.poly[0].x * s, f.poly[0].y * s);
      for (let i = 1; i < f.poly.length; i++) g.lineTo(f.poly[i].x * s, f.poly[i].y * s);
      g.closePath();
      g.clip();
    }
    g.globalCompositeOperation = 'lighter';
    const warm = g.createRadialGradient(ppx, ppy, 0, ppx, ppy, s * f.coneLen);
    warm.addColorStop(0, `rgba(255,205,130,${0.16 * f.light})`);
    warm.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = warm;
    conePath(g, ppx, ppy, s * f.coneLen, f.facing, f.coneHalf);
    g.fill();
    g.restore();
  }

  // Will-o'-wisp glints over uncollected keys, visible through the dark
  g.save();
  g.shadowColor = '#8fffd0';
  g.shadowBlur = s * 0.4;
  f.maze.keys.forEach((k, i) => {
    if (f.collected[i]) return;
    const a = f.calm ? 0.4 : 0.28 + 0.18 * Math.sin(f.t / 380 + i * 1.7);
    g.fillStyle = `rgba(143,255,208,${a})`;
    g.beginPath();
    g.arc((k.x + 0.5) * s, (k.y + 0.5) * s, s * 0.06, 0, Math.PI * 2);
    g.fill();
  });
  if (f.unlocked) {
    g.shadowColor = '#ff4d3d';
    g.fillStyle = 'rgba(255,77,61,0.45)';
    g.beginPath();
    g.arc(ex + s * 0.5, ey + s * 0.5, s * 0.09, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // The eyes
  if (f.eyes && f.eyes.alpha > 0) {
    const x = f.eyes.x * s;
    const y = f.eyes.y * s;
    g.save();
    g.globalAlpha = f.eyes.alpha;
    g.shadowColor = '#ff2a1a';
    g.shadowBlur = s * 0.35;
    g.fillStyle = '#f4efe0';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(x + side * s * 0.11, y, s * 0.055, Math.max(0.5, s * 0.035 * f.eyes.open), side * 0.25, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
}
