import { createContext, useContext } from 'react';
import type { RoomOmenKind } from '../omen/omens';

/** Where the Watcher shows itself. 'edge' is used on small screens (no window, no doorway). */
export type WatcherSpot = 'window' | 'doorway' | 'edge';

export interface RoomOmen {
  kind: RoomOmenKind;
  key: number;
  spot: WatcherSpot;
}

export interface HouseApi {
  /** Show an omen in the room (or clear it with null). onGone is called if it leaves early. */
  setRoomOmen: (omen: RoomOmen | null, onGone?: () => void) => void;
}

export const HouseContext = createContext<HouseApi>({ setRoomOmen: () => {} });

export function useHouse(): HouseApi {
  return useContext(HouseContext);
}
