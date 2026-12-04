/**
 * Built-in scares drawn in code: no files, no copyright, always available.
 * Each variant prepares its assets once, then draw() is called every animation frame.
 */
import { DEMON, GHOUL, PALE, paintFace, tinted, type FaceStyle } from './face';
import type { ScreamParams } from './sound';
import type { GeneratedScare } from '../types';

export interface DrawContext {
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
  /** ms since the scare started */
  t: number;
  /** false under prefers-reduced-motion: no full-screen strobe flashes */
  flashes: boolean;
}

export interface Prepared {
  draw: (dc: DrawContext) => void;
}

export interface GeneratedVariant {
  id: string;
  title: string;
  description: string;
  durationMs: number;
  scream: ScreamParams;
  prepare: (w: number, h: number) => Prepared;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOutExpo = (p: number) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));

interface FaceAssets {
  face: HTMLCanvasElement;
  red: HTMLCanvasElement;
  cyan: HTMLCanvasElement;
}

function faceAssets(w: number, h: number, style: FaceStyle): FaceAssets {
  const size = Math.min(1100, Math.max(w, h * 0.8) * 0.75);
  const face = paintFace(size, style);
  return { face, red: tinted(face, 'rgba(255,0,30,0.9)'), cyan: tinted(face, 'rgba(0,255,230,0.8)') };
}

/** Draw the face centred at (x, y) with height `fh`, with RGB ghosting and shake. */
function drawFace(dc: DrawContext, a: FaceAssets, x: number, y: number, fh: number, shake: number, ghost: number) {
  const { g } = dc;
  const fw = fh * (a.face.width / a.face.height);
  const jx = (Math.random() - 0.5) * shake;
  const jy = (Math.random() - 0.5) * shake;
  const left = x - fw / 2 + jx;
  const top = y - fh / 2 + jy;
  if (ghost > 0) {
    g.save();
    g.globalAlpha = 0.55;
    g.globalCompositeOperation = 'lighter';
    g.drawImage(a.red, left - ghost, top, fw, fh);
    g.drawImage(a.cyan, left + ghost, top + ghost * 0.4, fw, fh);
    g.restore();
  }
  g.drawImage(a.face, left, top, fw, fh);
}

function black(dc: DrawContext) {
  dc.g.globalAlpha = 1;
  dc.g.globalCompositeOperation = 'source-over';
  dc.g.fillStyle = '#000';
  dc.g.fillRect(0, 0, dc.w, dc.h);
}

function flash(dc: DrawContext, color: string, alpha = 1) {
  if (!dc.flashes) return;
  dc.g.save();
  dc.g.globalAlpha = alpha;
  dc.g.fillStyle = color;
  dc.g.fillRect(0, 0, dc.w, dc.h);
  dc.g.restore();
}

function fadeOut(dc: DrawContext, durationMs: number, fadeMs = 260) {
  const p = clamp01((dc.t - (durationMs - fadeMs)) / fadeMs);
  if (p <= 0) return;
  dc.g.save();
  dc.g.globalAlpha = p;
  dc.g.fillStyle = '#000';
  dc.g.fillRect(0, 0, dc.w, dc.h);
  dc.g.restore();
}

function vignette(dc: DrawContext, color = 'rgba(0,0,0,0.85)') {
  const { g, w, h } = dc;
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, color);
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
}

const lunge: GeneratedVariant = {
  id: 'lunge',
  title: 'The Lunge',
  description: 'A pale face rushes out of the dark, straight at you.',
  durationMs: 2600,
  scream: { durationSec: 2.3, startHz: 420, peakHz: 980, endHz: 620, noise: 0.55, growl: 0, boom: true },
  prepare(w, h) {
    const a = faceAssets(w, h, PALE);
    return {
      draw(dc) {
        black(dc);
        const p = easeOutExpo(clamp01(dc.t / 230));
        const fh = dc.h * (0.08 + p * 1.12 + clamp01((dc.t - 230) / 2400) * 0.18);
        drawFace(dc, a, dc.w / 2, dc.h * 0.52, fh, dc.flashes ? 26 : 10, 4 + p * 10);
        vignette(dc);
        if (dc.t < 70) flash(dc, '#fff', 0.9);
        fadeOut(dc, 2600);
      },
    };
  },
};

const redEyes: GeneratedVariant = {
  id: 'red-eyes',
  title: 'Red Eyes',
  description: 'Two red eyes open in the darkness. Then it comes for you.',
  durationMs: 2900,
  scream: { durationSec: 2.2, startHz: 260, peakHz: 640, endHz: 300, noise: 0.35, growl: 0.9, boom: true },
  prepare(w, h) {
    const a = faceAssets(w, h, DEMON);
    const hit = 420;
    return {
      draw(dc) {
        black(dc);
        const { g } = dc;
        if (dc.t < hit) {
          const s = 1 + dc.t / hit;
          g.save();
          g.shadowColor = '#ff0000';
          g.shadowBlur = 30;
          g.fillStyle = '#ff2a1a';
          for (const side of [-1, 1]) {
            g.beginPath();
            g.ellipse(dc.w / 2 + side * 34 * s, dc.h * 0.46, 7 * s, 4 * s, side * 0.3, 0, Math.PI * 2);
            g.fill();
          }
          g.restore();
          return;
        }
        const t = dc.t - hit;
        const p = easeOutExpo(clamp01(t / 180));
        const fh = dc.h * (0.3 + p * 1.05);
        drawFace(dc, a, dc.w / 2, dc.h * 0.55, fh, dc.flashes ? 30 : 10, 12);
        g.save();
        g.globalCompositeOperation = 'multiply';
        g.fillStyle = 'rgba(200,0,0,0.55)';
        g.fillRect(0, 0, dc.w, dc.h);
        g.restore();
        vignette(dc, 'rgba(30,0,0,0.92)');
        if (t < 90) flash(dc, '#ff1a1a', 0.85);
        fadeOut(dc, 2900);
      },
    };
  },
};

const staticGhoul: GeneratedVariant = {
  id: 'static-ghoul',
  title: 'Static Ghoul',
  description: 'The screen dissolves into static. Something is inside it.',
  durationMs: 2700,
  scream: { durationSec: 2.5, startHz: 600, peakHz: 1250, endHz: 800, noise: 1, growl: 0.2, boom: false },
  prepare(w, h) {
    const a = faceAssets(w, h, GHOUL);
    const noise = document.createElement('canvas');
    noise.width = 160;
    noise.height = 90;
    const ng = noise.getContext('2d');
    const img = ng?.createImageData(noise.width, noise.height);
    return {
      draw(dc) {
        const { g } = dc;
        black(dc);
        if (ng && img) {
          for (let i = 0; i < img.data.length; i += 4) {
            const v = Math.random() * 255;
            img.data[i] = v * 0.8;
            img.data[i + 1] = v;
            img.data[i + 2] = v * 0.9;
            img.data[i + 3] = 255;
          }
          ng.putImageData(img, 0, 0);
          g.save();
          g.imageSmoothingEnabled = false;
          g.globalAlpha = dc.t < 1700 ? 0.9 : 0.35;
          g.drawImage(noise, 0, 0, dc.w, dc.h);
          g.restore();
        }
        const late = dc.t >= 1700;
        const visible = late || !dc.flashes ? dc.t > 300 : Math.random() < 0.38;
        if (visible) {
          const fh = dc.h * (late ? 1.15 + clamp01((dc.t - 1700) / 900) * 0.3 : 0.95);
          // Horizontal glitch slices
          const fw = fh * (a.face.width / a.face.height);
          const left = dc.w / 2 - fw / 2;
          const top = dc.h * 0.52 - fh / 2;
          const slices = 14;
          for (let i = 0; i < slices; i++) {
            const sy = (a.face.height / slices) * i;
            const sh = a.face.height / slices;
            const off = late ? (Math.random() - 0.5) * 16 : (Math.random() - 0.5) * 90;
            g.drawImage(a.face, 0, sy, a.face.width, sh, left + off, top + (fh / slices) * i, fw, fh / slices + 1);
          }
          if (late) drawFace(dc, a, dc.w / 2, dc.h * 0.52, fh, 18, 10);
        }
        vignette(dc);
        fadeOut(dc, 2700);
      },
    };
  },
};

const behindYou: GeneratedVariant = {
  id: 'behind-you',
  title: 'Behind You',
  description: 'A warning flickers on screen. It is already too late.',
  durationMs: 2800,
  scream: { durationSec: 2.1, startHz: 500, peakHz: 1100, endHz: 520, noise: 0.6, growl: 0.4, boom: true },
  prepare(w, h) {
    const a = faceAssets(w, h, PALE);
    const hit = 650;
    return {
      draw(dc) {
        const { g } = dc;
        black(dc);
        if (dc.t < hit) {
          const on = !dc.flashes || Math.floor(dc.t / 90) % 3 !== 1;
          if (on) {
            g.save();
            g.fillStyle = '#b3001b';
            g.shadowColor = '#ff0000';
            g.shadowBlur = 25;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.font = `${Math.round(Math.min(dc.w / 7, dc.h / 4))}px Creepster, fantasy`;
            g.fillText('BEHIND YOU', dc.w / 2 + (Math.random() - 0.5) * 6, dc.h / 2);
            g.restore();
          }
          return;
        }
        const t = dc.t - hit;
        const p = easeOutExpo(clamp01(t / 190));
        const x = -dc.w * 0.3 + p * dc.w * 0.8;
        const fh = dc.h * (0.6 + p * 0.75);
        drawFace(dc, a, x, dc.h * 0.5, fh, dc.flashes ? 28 : 10, 14);
        vignette(dc);
        if (t < 80) flash(dc, '#fff', 0.95);
        fadeOut(dc, 2800);
      },
    };
  },
};

export const GENERATED_VARIANTS: readonly GeneratedVariant[] = [lunge, redEyes, staticGhoul, behindYou];

export function findVariant(id: string): GeneratedVariant {
  return GENERATED_VARIANTS.find((v) => v.id === id) ?? GENERATED_VARIANTS[0];
}

/** All built-in scares as library items. */
export const GENERATED_SCARES: readonly GeneratedScare[] = GENERATED_VARIANTS.map((v) => ({
  id: `generated:${v.id}`,
  title: v.title,
  source: 'generated',
  kind: 'generated',
  variant: v.id,
}));

/** Fallback when the pool is empty or a clip fails: any built-in scare. */
export function randomGeneratedScare(rng: () => number = Math.random): GeneratedScare {
  const r = rng();
  const i = Number.isFinite(r) && r >= 0 && r < 1 ? Math.floor(r * GENERATED_SCARES.length) : 0;
  return GENERATED_SCARES[i];
}
