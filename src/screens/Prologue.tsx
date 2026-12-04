import { useEffect, useRef } from 'react';
import { BRAND } from '../config/brand';
import { PROLOGUE_CALM_MS, PROLOGUE_MS } from '../core/house/prologue';
import { startClockTicks } from '../core/house/tick';
import '../styles/prologue.css';

interface Props {
  gameVolume: number;
  onDone: () => void;
}

function calm(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The house opens its doors (haunted-house R6). Plays after the content warning, so audio is
 * already unlocked. Any key, click or the Skip button ends it; it never lasts longer than 7 s.
 */
export function Prologue({ gameVolume, onDone }: Props) {
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const quiet = calm();
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDoneRef.current();
    };
    const timer = window.setTimeout(finish, quiet ? PROLOGUE_CALM_MS : PROLOGUE_MS);
    const stopTicks = quiet ? () => {} : startClockTicks(gameVolume, 6, 1.1);
    const onKey = () => finish();
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      stopTicks();
    };
    // Once per mount; the volume at the start is the one that counts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const skip = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current();
  };

  return (
    <div className="prologue" data-testid="prologue" onClick={skip}>
      <div className="prologue-door left" aria-hidden="true" />
      <div className="prologue-door right" aria-hidden="true" />
      <div className="prologue-light" aria-hidden="true">
        <div className="prologue-glow" />
        <div className="prologue-candle">
          <div className="prologue-flame" />
          <div className="prologue-wax" />
        </div>
      </div>
      <div className="prologue-title">
        <p className="prologue-name display">{BRAND.name}</p>
        <p className="prologue-sub">{BRAND.subtitle}</p>
      </div>
      <button type="button" className="btn ghost small prologue-skip" onClick={skip} autoFocus>
        Skip
      </button>
    </div>
  );
}
