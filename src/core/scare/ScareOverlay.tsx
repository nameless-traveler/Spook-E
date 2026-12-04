import { useCallback, useEffect, useRef, useState } from 'react';
import { IMAGE_SCARE_MS, MAX_SCARE_MS } from '../../config/scare.config';
import { getAudioContext } from '../audio';
import { GeneratedScareCanvas } from './GeneratedScareCanvas';
import { createScareOutput, playScream } from './generated/sound';
import { findVariant, randomGeneratedScare } from './generated/variants';
import type { MediaResolver, ResolvedMedia, ScareItem } from './types';
import { applyScareVolume, keepScareVolume } from './volume';

/** If a clip has not started playing by then, a generated scare takes over. */
export const LOAD_TIMEOUT_MS = 4000;

interface Props {
  item: ScareItem;
  resolveMedia: MediaResolver;
  onDone: () => void;
}

type Mode =
  | { t: 'loading' }
  | { t: 'video'; media: ResolvedMedia }
  | { t: 'image'; media: ResolvedMedia }
  | { t: 'generated'; variant: string };

/**
 * Plays exactly one scare full-screen, then calls onDone exactly once.
 * Any failure (missing file, decode error, autoplay block, stall) falls back to a generated scare.
 */
export function ScareOverlay({ item, resolveMedia, onDone }: Props) {
  const [mode, setMode] = useState<Mode>(() =>
    item.kind === 'generated' ? { t: 'generated', variant: item.variant } : { t: 'loading' },
  );
  const doneRef = useRef(false);
  const startedRef = useRef(item.kind === 'generated');
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current();
  }, []);

  const fallback = useCallback(() => {
    if (doneRef.current) return;
    startedRef.current = true;
    setMode((m) => (m.t === 'generated' ? m : { t: 'generated', variant: randomGeneratedScare().variant }));
  }, []);

  // Hard cap and Esc escape hatch.
  useEffect(() => {
    const cap = window.setTimeout(finish, MAX_SCARE_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(cap);
      window.removeEventListener('keydown', onKey);
    };
  }, [finish]);

  // Resolve media for clips.
  useEffect(() => {
    if (item.kind === 'generated') return;
    let cancelled = false;
    let resolved: ResolvedMedia | null = null;
    resolveMedia(item)
      .then((media) => {
        if (cancelled) {
          media.release();
          return;
        }
        resolved = media;
        setMode({ t: item.kind, media });
      })
      .catch(() => {
        if (!cancelled) fallback();
      });
    const stall = window.setTimeout(() => {
      if (!startedRef.current) fallback();
    }, LOAD_TIMEOUT_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(stall);
      resolved?.release();
    };
  }, [item, resolveMedia, fallback]);

  return (
    <div className="scare-overlay" role="alertdialog" aria-label="Jump scare. Press Escape to end it.">
      {mode.t === 'generated' ? <GeneratedScareCanvas variant={mode.variant} onEnd={finish} /> : null}
      {mode.t === 'video' ? (
        <ScareVideo
          src={mode.media.src}
          onStart={() => (startedRef.current = true)}
          onEnd={finish}
          onFail={fallback}
        />
      ) : null}
      {mode.t === 'image' ? (
        <ScareImage
          src={mode.media.src}
          audioSrc={mode.media.audioSrc}
          onStart={() => (startedRef.current = true)}
          onEnd={finish}
          onFail={fallback}
        />
      ) : null}
    </div>
  );
}

interface MediaProps {
  src: string;
  onStart: () => void;
  onEnd: () => void;
  onFail: () => void;
}

function ScareVideo({ src, onStart, onEnd, onFail }: MediaProps) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    applyScareVolume(el);
    let p: Promise<void> | undefined;
    try {
      p = el.play();
    } catch {
      onFail();
      return;
    }
    if (p && typeof p.then === 'function') {
      p.then(onStart).catch(onFail);
    } else {
      onStart();
    }
    // Only once per src.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);
  return (
    <video
      ref={ref}
      className="scare-media"
      src={src}
      playsInline
      preload="auto"
      onEnded={onEnd}
      onError={onFail}
      onVolumeChange={(e) => keepScareVolume(e.currentTarget)}
    />
  );
}

function ScareImage({ src, audioSrc, onStart, onEnd, onFail }: MediaProps & { audioSrc?: string }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!loaded) return;
    onStart();
    let timer = 0;
    let stop = () => {};
    if (audioSrc) {
      const audio = new Audio(audioSrc);
      applyScareVolume(audio);
      audio.onended = onEnd;
      audio.onerror = () => {
        // Image is fine, audio is not: keep the image with a generated scream.
        stop = screamFor(IMAGE_SCARE_MS);
        timer = window.setTimeout(onEnd, IMAGE_SCARE_MS);
      };
      void audio.play().catch(() => audio.onerror?.(new Event('error')));
      stop = () => {
        audio.pause();
        audio.src = '';
      };
    } else {
      stop = screamFor(IMAGE_SCARE_MS);
      timer = window.setTimeout(onEnd, IMAGE_SCARE_MS);
    }
    return () => {
      window.clearTimeout(timer);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, audioSrc]);

  return (
    <img
      className={`scare-media scare-image${loaded ? ' lunge' : ''}`}
      src={src}
      alt=""
      onLoad={() => setLoaded(true)}
      onError={onFail}
    />
  );
}

function screamFor(ms: number): () => void {
  const ac = getAudioContext();
  if (!ac) return () => {};
  try {
    const out = createScareOutput(ac);
    const params = { ...findVariant('lunge').scream, durationSec: Math.min(ms / 1000, 3) };
    const stop = playScream(ac, out.input, params);
    return () => {
      stop();
      window.setTimeout(out.dispose, 200);
    };
  } catch {
    return () => {};
  }
}
