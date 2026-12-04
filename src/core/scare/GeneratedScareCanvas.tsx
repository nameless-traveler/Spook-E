import { useEffect, useRef } from 'react';
import { getAudioContext } from '../audio';
import { findVariant } from './generated/variants';
import { createScareOutput, playScream } from './generated/sound';

interface Props {
  variant: string;
  onEnd: () => void;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Full-screen canvas that plays one built-in scare with its synthesised scream. */
export function GeneratedScareCanvas({ variant, onEnd }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);

  useEffect(() => {
    const v = findVariant(variant);
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d') ?? null;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(window.innerWidth * dpr));
    const h = Math.max(1, Math.round(window.innerHeight * dpr));
    if (canvas) {
      canvas.width = w;
      canvas.height = h;
    }

    // Sound first, so it lands on the same frame as the visual.
    const ac = getAudioContext();
    let stopSound = () => {};
    let disposeOut = () => {};
    if (ac) {
      try {
        if (ac.state === 'suspended') void ac.resume().catch(() => {});
        const out = createScareOutput(ac);
        disposeOut = out.dispose;
        stopSound = playScream(ac, out.input, v.scream);
      } catch {
        // No audio is better than no scare.
      }
    }

    let raf = 0;
    let ended = false;
    const start = performance.now();
    const flashes = !prefersReducedMotion();
    const prepared = g ? v.prepare(w, h) : null;
    const frame = (now: number) => {
      const t = now - start;
      if (g && prepared) {
        try {
          prepared.draw({ g, w, h, t, flashes });
        } catch {
          // keep the timing even if a frame fails to draw
        }
      }
      if (t >= v.durationMs) {
        if (!ended) {
          ended = true;
          onEndRef.current();
        }
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    // rAF does not run in background tabs; make sure the scare still ends.
    const safety = window.setTimeout(() => {
      if (!ended) {
        ended = true;
        onEndRef.current();
      }
    }, v.durationMs + 1500);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(safety);
      stopSound();
      // let the limiter release before disconnecting
      window.setTimeout(disposeOut, 200);
    };
  }, [variant]);

  return <canvas ref={canvasRef} className="scare-canvas" aria-hidden="true" />;
}
