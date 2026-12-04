import { useState } from 'react';
import { DEFAULT_SETTINGS, parseSettings, type Settings } from '../core/settings';
import { GAP_LIMIT_MAX_SEC, GAP_LIMIT_MIN_SEC, SCARE_VOLUME } from '../config/scare.config';

interface Props {
  settings: Settings;
  onChange: (next: Settings) => void;
  onBack: () => void;
  /** Erase what the house remembers (visits, results, scares survived). */
  onForget?: () => void;
}

function fmt(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

export function SettingsScreen({ settings, onChange, onBack, onForget }: Props) {
  const [confirmForget, setConfirmForget] = useState(false);
  const [forgotten, setForgotten] = useState(false);
  const [draft, setDraft] = useState({
    min: String(settings.minGapSec),
    max: String(settings.maxGapSec),
  });

  function commitGaps(next = draft) {
    const parsed = parseSettings({ ...settings, minGapSec: Number(next.min), maxGapSec: Number(next.max) });
    onChange(parsed);
    setDraft({ min: String(parsed.minGapSec), max: String(parsed.maxGapSec) });
  }

  return (
    <main className="screen">
      <div className="narrow">
        <header className="topbar">
          <div className="topbar-title">
            <span className="room-kicker">How the house behaves</span>
            <h2>House Rules</h2>
          </div>
          <button type="button" className="btn ghost" onClick={onBack}>
            ← Back
          </button>
        </header>

        <section className="panel stack">
          <h3 className="display" style={{ color: 'var(--bone)' }}>
            When the dead may strike
          </h3>
          <p className="muted small">
            Each gap between scares is random between these two numbers. Only time spent actually
            playing counts, and nothing strikes in the first 15 seconds of a game.
          </p>
          <div className="row">
            <div className="field">
              <label htmlFor="min-gap">Shortest gap (seconds)</label>
              <input
                id="min-gap"
                type="number"
                min={GAP_LIMIT_MIN_SEC}
                max={GAP_LIMIT_MAX_SEC}
                value={draft.min}
                onChange={(e) => setDraft({ ...draft, min: e.target.value })}
                onBlur={() => commitGaps()}
              />
            </div>
            <div className="field">
              <label htmlFor="max-gap">Longest gap (seconds)</label>
              <input
                id="max-gap"
                type="number"
                min={GAP_LIMIT_MIN_SEC}
                max={GAP_LIMIT_MAX_SEC}
                value={draft.max}
                onChange={(e) => setDraft({ ...draft, max: e.target.value })}
                onBlur={() => commitGaps()}
              />
            </div>
          </div>
          <p className="small" aria-live="polite">
            Currently: a scare every <strong>{fmt(settings.minGapSec)}</strong> to{' '}
            <strong>{fmt(settings.maxGapSec)}</strong> of play.
          </p>

          <hr className="rule" />

          <div className="field">
            <label htmlFor="game-volume">Game sounds: {Math.round(settings.gameVolume * 100)}%</label>
            <input
              id="game-volume"
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.gameVolume * 100)}
              onChange={(e) => onChange(parseSettings({ ...settings, gameVolume: Number(e.target.value) / 100 }))}
            />
            <span className="hint">
              Moves and ambience only. Scares always play at {Math.round(SCARE_VOLUME * 100)}% no matter
              what this is set to.
            </span>
          </div>

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => {
                onChange({ ...DEFAULT_SETTINGS });
                setDraft({ min: String(DEFAULT_SETTINGS.minGapSec), max: String(DEFAULT_SETTINGS.maxGapSec) });
              }}
            >
              Restore defaults
            </button>
          </div>
        </section>

        {onForget ? (
          <section className="panel stack" style={{ marginTop: '1.25rem' }} aria-labelledby="memory-title">
            <h3 id="memory-title" className="display" style={{ color: 'var(--bone)' }}>
              What the house remembers
            </h3>
            <p className="muted small">
              Your visits, how your last games ended and how many scares you survived. It stays in this browser only.
            </p>
            {forgotten ? (
              <p className="small" role="status">
                The house has forgotten you. For now.
              </p>
            ) : null}
            {confirmForget ? (
              <div className="row" role="group" aria-label="Confirm">
                <span className="small">Forget everything?</span>
                <button
                  type="button"
                  className="btn blood small"
                  onClick={() => {
                    onForget();
                    setConfirmForget(false);
                    setForgotten(true);
                  }}
                >
                  Yes, forget me
                </button>
                <button type="button" className="btn ghost small" onClick={() => setConfirmForget(false)} autoFocus>
                  Keep the memories
                </button>
              </div>
            ) : (
              <div className="row">
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => {
                    setForgotten(false);
                    setConfirmForget(true);
                  }}
                >
                  Make the house forget
                </button>
              </div>
            )}
          </section>
        ) : null}
      </div>
    </main>
  );
}
