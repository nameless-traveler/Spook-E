import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { eyeOffset } from '../core/house/eyes';
import type { RoomScene } from '../core/house/scene';
import '../styles/room.css';

interface Props {
  scene: RoomScene;
  /** Something standing in the parlour doorway (the Watcher). */
  doorway?: ReactNode;
  /** Something outside the parlour window (the Watcher). */
  outside?: ReactNode;
  /** The lights gutter (the Disturbance omen). */
  disturbed?: boolean;
  /** A game is being played: keep the walls clear of the game's controls. */
  busy?: boolean;
  /** Something at the edge of the screen (the Watcher on small screens). */
  edge?: ReactNode;
}

/**
 * The house itself: the room drawn behind every screen. Purely decorative
 * (aria-hidden, no pointer events). Only transform and opacity are animated.
 */
export function HauntedRoom({ scene, doorway, outside, edge, disturbed = false, busy = false }: Props) {
  return (
    <div className={`room ${scene}${disturbed ? ' disturbed' : ''}${busy ? ' busy' : ''}`} aria-hidden="true" data-scene={scene}>
      <div className="room-wall" />
      {scene === 'parlour' ? (
        <>
          <div className="moon-shaft" />
          <div className="wainscot" />
          <div className="room-shade" />
          <ParlourWindow>{outside}</ParlourWindow>
          <Portrait />
          <div className="doorway">
            <div className="doorway-depth" />
            {doorway}
          </div>
          <Candle className="c1" duration={4.3} />
          <Candle className="c2" duration={5.1} />
        </>
      ) : null}
      {scene === 'crypt' ? (
        <>
          <Candle className="c1 low" duration={3.7} />
          <Candle className="c2 low" duration={4.9} />
          <Candle className="c3 low" duration={4.1} />
        </>
      ) : null}
      {scene === 'cellar' ? <div className="grate-light" /> : null}
      <div className="fog-layer two" />
      <div className="fog-layer one" />
      {scene === 'parlour' ? <div className="spectral-mist" /> : null}
      <div className="grain" />
      <div className="vignette" />
      <div className="room-dim" />
      <div className="room-edge">{edge}</div>
    </div>
  );
}

/** A tall window: moonlight, clouds and rain. Whatever stands outside is passed as children. */
function ParlourWindow({ children }: { children?: ReactNode }) {
  return (
    <div className="parlour-window">
      <div className="window-sky">
        <div className="window-moon" />
        <div className="window-cloud" />
        <div className="window-outside">{children}</div>
        <div className="window-rain" />
        <div className="window-rain far" />
      </div>
      <div className="window-bars" />
      <div className="window-sill" />
      <div className="curtain left" />
      <div className="curtain right" />
    </div>
  );
}

function Candle({ className, duration }: { className: string; duration: number }) {
  return (
    <div className={`candle ${className}`} style={{ '--d': `${duration}s` } as CSSProperties}>
      <div className="candle-glow" />
      <div className="flame" />
      <div className="candle-stick" />
      <div className="sconce" />
    </div>
  );
}

function prefersCalm(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return (
    window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(pointer: coarse)').matches
  );
}

/** Eye centre in the portrait's viewBox (140 × 180). */
const EYE_X = 70 / 140;
const EYE_Y = 78 / 180;
const PUPIL_TRAVEL = 1.7;

/** An old portrait whose eyes follow the pointer (static under reduced motion or on touch). */
function Portrait() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersCalm()) return;
    let raf = 0;
    let pointer = { x: 0, y: 0 };
    const frame = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      if (box.width === 0) return;
      const o = eyeOffset(pointer, { x: box.left + box.width * EYE_X, y: box.top + box.height * EYE_Y }, PUPIL_TRAVEL);
      el.style.setProperty('--ex', `${o.x.toFixed(2)}px`);
      el.style.setProperty('--ey', `${o.y.toFixed(2)}px`);
    };
    const move = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(frame);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="portrait">
      <svg viewBox="0 0 140 180" width="100%" height="100%" focusable="false">
        <defs>
          <linearGradient id="pf-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7a5c2a" />
            <stop offset="0.35" stopColor="#c19a55" />
            <stop offset="0.6" stopColor="#6b4f22" />
            <stop offset="1" stopColor="#9c7a3c" />
          </linearGradient>
          <radialGradient id="pf-bg" cx="0.45" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#2a2418" />
            <stop offset="0.6" stopColor="#14110c" />
            <stop offset="1" stopColor="#080706" />
          </radialGradient>
          <radialGradient id="pf-face" cx="0.45" cy="0.4" r="0.7">
            <stop offset="0" stopColor="#5a4c3e" />
            <stop offset="1" stopColor="#2c231c" />
          </radialGradient>
          <linearGradient id="pf-sheen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.08" />
            <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="140" height="180" rx="4" fill="url(#pf-gold)" />
        <rect x="6" y="6" width="128" height="168" rx="2" fill="none" stroke="#3a2a12" strokeWidth="2" />
        <rect x="11" y="11" width="118" height="158" fill="#2a1d0c" />
        <rect x="14" y="14" width="112" height="152" fill="url(#pf-bg)" />
        {/* the sitter */}
        <path d="M20 166 C 26 132, 48 122, 70 120 C 92 122, 114 132, 120 166 Z" fill="#0e0a09" />
        <path d="M60 123 L70 142 L80 123 Z" fill="#3e372f" />
        <rect x="63" y="100" width="14" height="22" fill="#2a211b" />
        <ellipse cx="70" cy="78" rx="21" ry="27" fill="url(#pf-face)" />
        <path d="M48 80 C 44 48, 96 48, 92 80 C 90 60, 50 60, 48 80 Z" fill="#0c0807" />
        <ellipse cx="61" cy="78" rx="5.4" ry="3.6" fill="#1a1310" />
        <ellipse cx="79" cy="78" rx="5.4" ry="3.6" fill="#1a1310" />
        <ellipse cx="61" cy="78" rx="3.9" ry="2.5" fill="#b3a88f" opacity="0.6" />
        <ellipse cx="79" cy="78" rx="3.9" ry="2.5" fill="#b3a88f" opacity="0.6" />
        <g className="pupils">
          <circle cx="61" cy="78" r="1.7" fill="#0a0606" />
          <circle cx="79" cy="78" r="1.7" fill="#0a0606" />
          <circle cx="61" cy="78" r="0.55" fill="#ff4d3d" opacity="0.7" />
          <circle cx="79" cy="78" r="0.55" fill="#ff4d3d" opacity="0.7" />
        </g>
        <path d="M64 93 Q70 95 76 93" stroke="#1a1210" strokeWidth="1.2" fill="none" />
        <rect x="14" y="14" width="112" height="152" fill="url(#pf-sheen)" />
      </svg>
      <div className="portrait-plate">The first owner</div>
    </div>
  );
}
