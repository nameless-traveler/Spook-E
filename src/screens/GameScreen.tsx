import { useCallback, useMemo, useRef, useState } from 'react';
import type { Settings } from '../core/settings';
import { useDocumentHidden } from '../core/useDocumentHidden';
import { ScareOverlay } from '../core/scare/ScareOverlay';
import { useScareDirector } from '../core/scare/useScareDirector';
import type { MediaResolver, ScareItem } from '../core/scare/types';
import { GameErrorBoundary } from '../games/GameErrorBoundary';
import { ROOM_NAMES } from '../core/house/scene';
import type { GameModule, GamePhase } from '../games/types';

interface Props {
  game: GameModule;
  settings: Settings;
  pool: readonly ScareItem[];
  resolveMedia: MediaResolver;
  onExit: () => void;
}

/**
 * Hosts one game, owns the pause state and the scare director.
 * The game only sees `paused`; it never knows a scare is coming.
 */
export function GameScreen({ game, settings, pool, resolveMedia, onExit }: Props) {
  const hidden = useDocumentHidden();
  const [userPaused, setUserPaused] = useState(false);
  const [phase, setPhase] = useState<GamePhase>('playing');
  const phaseRef = useRef<GamePhase>('playing');
  const gaps = useMemo(
    () => ({ minGapSec: settings.minGapSec, maxGapSec: settings.maxGapSec }),
    [settings.minGapSec, settings.maxGapSec],
  );

  const director = useScareDirector({
    counting: phase === 'playing' && !userPaused && !hidden,
    gaps,
    pool,
  });
  const { newRound } = director;

  const onPhaseChange = useCallback(
    (next: GamePhase) => {
      if (next === 'playing' && phaseRef.current !== 'playing') newRound();
      phaseRef.current = next;
      setPhase(next);
    },
    [newRound],
  );

  const paused = director.active !== null || userPaused || hidden;
  const { Component, meta } = game;

  return (
    <main className={`screen game-screen${director.active ? ' is-scaring' : ''}`}>
      <header className="topbar wide">
        <div className="topbar-title">
          <span className="room-kicker">{ROOM_NAMES[meta.scene ?? 'parlour']}</span>
          <h2>
            <span aria-hidden="true">{meta.icon}</span> {meta.title}
          </h2>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn small"
            onClick={() => setUserPaused(true)}
            disabled={userPaused || director.active !== null}
          >
            ❚❚ Pause
          </button>
          <button type="button" className="btn ghost small" onClick={onExit}>
            ← Leave
          </button>
        </div>
      </header>

      <div className="wide game-host" aria-hidden={director.active ? true : undefined}>
        <GameErrorBoundary gameTitle={meta.title} onExit={onExit}>
          <Component paused={paused} gameVolume={settings.gameVolume} onPhaseChange={onPhaseChange} onExit={onExit} />
        </GameErrorBoundary>
      </div>

      {userPaused && !director.active ? (
        <div className="pause-veil" role="dialog" aria-modal="true" aria-labelledby="pause-title">
          <div className="panel stack center">
            <h2 id="pause-title" className="title-sm">
              The house holds its breath
            </h2>
            <p className="muted">Nothing will happen while you're away. Probably.</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn blood" onClick={() => setUserPaused(false)} autoFocus>
                Resume
              </button>
              <button type="button" className="btn ghost" onClick={onExit}>
                Leave the house
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {director.active ? (
        <ScareOverlay key={director.activeKey} item={director.active} resolveMedia={resolveMedia} onDone={director.end} />
      ) : null}
    </main>
  );
}
