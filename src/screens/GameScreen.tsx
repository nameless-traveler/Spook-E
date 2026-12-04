import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Settings } from '../core/settings';
import { useDocumentHidden } from '../core/useDocumentHidden';
import { ScareOverlay } from '../core/scare/ScareOverlay';
import { useScareDirector } from '../core/scare/useScareDirector';
import type { MediaResolver, ScareItem } from '../core/scare/types';
import { GameErrorBoundary } from '../games/GameErrorBoundary';
import { ROOM_NAMES } from '../core/house/scene';
import { useHouse, type WatcherSpot } from '../core/house/HouseContext';
import { useOmenDirector } from '../core/omen/useOmenDirector';
import type { OmenKind } from '../core/omen/omens';
import type { GameModule, GameOmen, GamePhase, GameResult } from '../games/types';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function watcherSpot(): WatcherSpot {
  if (typeof window === 'undefined' || window.matchMedia?.('(max-width: 700px)').matches) return 'edge';
  return Math.random() < 0.6 ? 'window' : 'doorway';
}

interface Props {
  game: GameModule;
  settings: Settings;
  pool: readonly ScareItem[];
  resolveMedia: MediaResolver;
  onExit: () => void;
  /** The house remembers results and survived scares. */
  onResult?: (game: string, outcome: GameResult['outcome']) => void;
  onScareSurvived?: () => void;
}

/**
 * Hosts one game, owns the pause state and the scare director.
 * The game only sees `paused`; it never knows a scare is coming.
 */
export function GameScreen({ game, settings, pool, resolveMedia, onExit, onResult, onScareSurvived }: Props) {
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

  // Omens: the house's quiet voice. The Watcher and the Disturbance live in the room;
  // game omens (Possession) go to the game as a prop. None of them pause or change the game.
  const { meta: gameMeta } = game;
  const kinds = useMemo<OmenKind[]>(() => {
    const scene = gameMeta.scene ?? 'parlour';
    const k: OmenKind[] = [];
    if (scene === 'parlour') k.push('watcher');
    if (scene !== 'cellar' && !prefersReducedMotion()) k.push('disturbance');
    return [...k, ...(gameMeta.omens ?? [])];
  }, [gameMeta]);
  const omens = useOmenDirector({
    counting: phase === 'playing' && !userPaused && !hidden,
    scaring: director.active !== null,
    kinds,
  });
  const { newRound: omenNewRound, end: endOmen } = omens;
  const house = useHouse();
  useEffect(() => {
    const a = omens.active;
    if (a && (a.kind === 'watcher' || a.kind === 'disturbance')) {
      house.setRoomOmen({ kind: a.kind, key: a.key, spot: watcherSpot() }, endOmen);
    } else {
      house.setRoomOmen(null);
    }
  }, [omens.active, house, endOmen]);
  useEffect(() => () => house.setRoomOmen(null), [house]);
  const gameOmen = useMemo<GameOmen | null>(
    () => (omens.active?.kind === 'possession' ? { kind: 'possession', key: omens.active.key } : null),
    [omens.active],
  );

  const onPhaseChange = useCallback(
    (next: GamePhase, result?: GameResult) => {
      if (next === 'over' && phaseRef.current !== 'over' && result) onResult?.(gameMeta.id, result.outcome);
      if (next === 'playing' && phaseRef.current !== 'playing') {
        newRound();
        omenNewRound();
      }
      phaseRef.current = next;
      setPhase(next);
    },
    [newRound, omenNewRound, onResult, gameMeta.id],
  );
  const { end: endScare } = director;
  const scareDone = useCallback(() => {
    endScare();
    onScareSurvived?.();
  }, [endScare, onScareSurvived]);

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
          <Component
            paused={paused}
            gameVolume={settings.gameVolume}
            onPhaseChange={onPhaseChange}
            onExit={onExit}
            omen={gameOmen}
          />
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
        <ScareOverlay key={director.activeKey} item={director.active} resolveMedia={resolveMedia} onDone={scareDone} />
      ) : null}
    </main>
  );
}
