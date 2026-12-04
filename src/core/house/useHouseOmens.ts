import { useEffect, useMemo } from 'react';
import type { GameOmen } from '../../games/types';
import { useOmenDirector } from '../omen/useOmenDirector';
import type { OmenKind } from '../omen/omens';
import { useHouse, type WatcherSpot } from './HouseContext';

export type OmenPlace = 'menu' | 'game';

/**
 * Where the Watcher shows itself. Pure: the caller passes the screen width test and a random number.
 * Small screens have no window or doorway; the menu always uses the window (the first thing judges see).
 */
export function watcherSpot(narrow: boolean, place: OmenPlace, r: number): WatcherSpot {
  if (narrow) return 'edge';
  if (place === 'menu') return 'window';
  return r < 0.7 ? 'window' : 'doorway';
}

function isNarrow(): boolean {
  return typeof window === 'undefined' || !!window.matchMedia?.('(max-width: 700px)').matches;
}

interface Options {
  place: OmenPlace;
  counting: boolean;
  scaring: boolean;
  kinds: readonly OmenKind[];
}

/**
 * The one path from the omen scheduler to the room (scare-rules 10–12). Used by the menu and by
 * every game screen, so there is a single scheduler and a single Watcher component.
 * Room omens (watcher, disturbance) go to the house; game omens (possession) are returned.
 */
export function useHouseOmens({ place, counting, scaring, kinds }: Options): { gameOmen: GameOmen | null; newRound: () => void } {
  const omens = useOmenDirector({ counting, scaring, kinds });
  const { end, newRound } = omens;
  const house = useHouse();

  useEffect(() => {
    const a = omens.active;
    if (a && (a.kind === 'watcher' || a.kind === 'disturbance')) {
      house.setRoomOmen({ kind: a.kind, key: a.key, spot: watcherSpot(isNarrow(), place, Math.random()) }, end);
    } else {
      house.setRoomOmen(null);
    }
  }, [omens.active, house, end, place]);
  useEffect(() => () => house.setRoomOmen(null), [house]);

  const gameOmen = useMemo<GameOmen | null>(
    () => (omens.active?.kind === 'possession' ? { kind: 'possession', key: omens.active.key } : null),
    [omens.active],
  );
  return { gameOmen, newRound };
}
