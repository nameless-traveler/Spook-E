/** Paints a grotesque face onto an offscreen canvas once; the scare variants then animate it. */
import { seeded } from './random';

export interface FaceStyle {
  seed: number;
  /** Skin gradient: centre, middle, edge. */
  skin: [string, string, string];
  /** Pupil colour and its glow. */
  pupil: string;
  glow: string;
  /** 0–1: how far the jaw hangs open. */
  mouthOpen: number;
  hair: boolean;
}

export const PALE: FaceStyle = {
  seed: 13,
  skin: ['#e9e3d3', '#a49c8a', '#2b2622'],
  pupil: '#ffffff',
  glow: '#bfefff',
  mouthOpen: 1,
  hair: true,
};

export const DEMON: FaceStyle = {
  seed: 66,
  skin: ['#b9a79a', '#5e3b36', '#120606'],
  pupil: '#ff2a1a',
  glow: '#ff0000',
  mouthOpen: 0.8,
  hair: false,
};

export const GHOUL: FaceStyle = {
  seed: 404,
  skin: ['#c9d6c4', '#6f7f6c', '#141a14'],
  pupil: '#d6ffe0',
  glow: '#8fffd0',
  mouthOpen: 0.95,
  hair: true,
};

const TAU = Math.PI * 2;

function headPath(g: CanvasRenderingContext2D, w: number, h: number) {
  const cx = w / 2;
  const top = h * 0.05;
  const half = w * 0.4;
  g.beginPath();
  g.moveTo(cx, top);
  g.bezierCurveTo(cx + half * 1.28, top, cx + half * 1.08, h * 0.56, cx + half * 0.55, h * 0.83);
  g.quadraticCurveTo(cx + half * 0.24, h * 0.985, cx, h * 0.985);
  g.quadraticCurveTo(cx - half * 0.24, h * 0.985, cx - half * 0.55, h * 0.83);
  g.bezierCurveTo(cx - half * 1.08, h * 0.56, cx - half * 1.28, top, cx, top);
  g.closePath();
}

export function paintFace(width: number, style: FaceStyle): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const w = Math.max(64, Math.round(width));
  const h = Math.round(w * 1.25);
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  const rnd = seeded(style.seed);
  const cx = w / 2;

  // Skull
  g.save();
  headPath(g, w, h);
  const skin = g.createRadialGradient(cx, h * 0.36, w * 0.04, cx, h * 0.46, w * 0.62);
  skin.addColorStop(0, style.skin[0]);
  skin.addColorStop(0.55, style.skin[1]);
  skin.addColorStop(1, style.skin[2]);
  g.fillStyle = skin;
  g.fill();
  g.clip();

  // Side shading and cheek hollows
  const side = g.createLinearGradient(0, 0, w, 0);
  side.addColorStop(0, 'rgba(0,0,0,0.75)');
  side.addColorStop(0.28, 'rgba(0,0,0,0)');
  side.addColorStop(0.72, 'rgba(0,0,0,0)');
  side.addColorStop(1, 'rgba(0,0,0,0.75)');
  g.fillStyle = side;
  g.fillRect(0, 0, w, h);
  for (const s of [-1, 1]) {
    const hollow = g.createRadialGradient(cx + s * w * 0.22, h * 0.6, 1, cx + s * w * 0.22, h * 0.6, w * 0.16);
    hollow.addColorStop(0, 'rgba(0,0,0,0.55)');
    hollow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hollow;
    g.fillRect(0, 0, w, h);
  }

  // Veins and cracks
  for (let i = 0; i < 18; i++) {
    g.beginPath();
    let x = cx + (rnd() - 0.5) * w * 0.8;
    let y = h * (0.08 + rnd() * 0.8);
    g.moveTo(x, y);
    const steps = 4 + Math.floor(rnd() * 6);
    for (let k = 0; k < steps; k++) {
      x += (rnd() - 0.5) * w * 0.08;
      y += (rnd() - 0.3) * h * 0.05;
      g.lineTo(x, y);
    }
    g.strokeStyle = rnd() > 0.5 ? 'rgba(70,0,10,0.45)' : 'rgba(20,15,25,0.5)';
    g.lineWidth = 0.6 + rnd() * 1.8;
    g.stroke();
  }

  // Eye sockets with tiny burning pupils
  for (const s of [-1, 1]) {
    const ex = cx + s * w * 0.17;
    const ey = h * 0.4;
    const sock = g.createRadialGradient(ex, ey, 1, ex, ey, w * 0.17);
    sock.addColorStop(0, '#000');
    sock.addColorStop(0.5, '#000');
    sock.addColorStop(0.78, 'rgba(0,0,0,0.65)');
    sock.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sock;
    g.beginPath();
    g.ellipse(ex, ey, w * 0.16, h * 0.105, s * 0.28, 0, TAU);
    g.fill();
    g.save();
    g.shadowColor = style.glow;
    g.shadowBlur = w * 0.05;
    g.fillStyle = style.pupil;
    g.beginPath();
    g.ellipse(ex + s * w * 0.012, ey + h * 0.012, w * 0.017, w * 0.023, 0, 0, TAU);
    g.fill();
    g.fill();
    g.restore();
  }

  // Nose slits
  g.fillStyle = 'rgba(0,0,0,0.85)';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + s * w * 0.028, h * 0.56, w * 0.014, h * 0.03, s * -0.35, 0, TAU);
    g.fill();
  }

  // Gaping mouth with jagged teeth
  const my = h * 0.75;
  const mrx = w * 0.14;
  const mry = h * (0.05 + style.mouthOpen * 0.1);
  g.save();
  g.beginPath();
  g.ellipse(cx, my, mrx, mry, 0, 0, TAU);
  const mouth = g.createRadialGradient(cx, my, 1, cx, my, mry * 1.1);
  mouth.addColorStop(0, '#000');
  mouth.addColorStop(0.7, '#0a0003');
  mouth.addColorStop(1, '#3a0008');
  g.fillStyle = mouth;
  g.fill();
  g.clip();
  g.fillStyle = '#d8cda8';
  const teeth = 9;
  for (let i = 0; i < teeth; i++) {
    const x0 = cx - mrx + (i * 2 * mrx) / teeth;
    const x1 = x0 + (2 * mrx) / teeth;
    const len = mry * (0.35 + rnd() * 0.35);
    g.beginPath();
    g.moveTo(x0, my - mry);
    g.lineTo((x0 + x1) / 2 + (rnd() - 0.5) * 4, my - mry + len);
    g.lineTo(x1, my - mry);
    g.fill();
    const len2 = mry * (0.25 + rnd() * 0.3);
    g.beginPath();
    g.moveTo(x0, my + mry);
    g.lineTo((x0 + x1) / 2 + (rnd() - 0.5) * 4, my + mry - len2);
    g.lineTo(x1, my + mry);
    g.fill();
  }
  g.restore();

  // Blood drips from the mouth
  g.fillStyle = 'rgba(120,0,12,0.9)';
  for (let i = 0; i < 4; i++) {
    const x = cx + (rnd() - 0.5) * mrx * 1.4;
    const len = h * (0.04 + rnd() * 0.12);
    g.fillRect(x, my + mry * 0.8, 1.5 + rnd() * 2.5, len);
    g.beginPath();
    g.arc(x + 2, my + mry * 0.8 + len, 2.6, 0, TAU);
    g.fill();
  }
  g.restore();

  // Long wet hair framing the face
  if (style.hair) {
    g.save();
    g.lineCap = 'round';
    for (let i = 0; i < 140; i++) {
      const s = rnd() < 0.5 ? -1 : 1;
      const startX = cx + s * w * (0.02 + rnd() * 0.42);
      const endX = cx + s * w * (0.3 + rnd() * 0.25);
      g.beginPath();
      g.moveTo(startX, -5);
      g.bezierCurveTo(
        startX + s * w * 0.08 * rnd(),
        h * 0.3,
        endX - s * w * 0.06,
        h * 0.6,
        endX + (rnd() - 0.5) * w * 0.1,
        h * (0.75 + rnd() * 0.3),
      );
      g.strokeStyle = `rgba(4,3,6,${0.55 + rnd() * 0.45})`;
      g.lineWidth = 1 + rnd() * 3.5;
      g.stroke();
    }
    g.restore();
  }
  return canvas;
}

/** A copy of `src` tinted with `color` (keeps alpha). Used for the red/cyan ghosting effect. */
export function tinted(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const g = c.getContext('2d');
  if (!g) return c;
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
