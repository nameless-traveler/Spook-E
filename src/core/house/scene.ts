import type { Scene } from '../../games/types';

/** The room drawn behind a screen. 'threshold' is outside the front door (the warning gate). */
export type RoomScene = Scene | 'threshold';

export type ScreenName = 'warning' | 'prologue' | 'menu' | 'settings' | 'crypt' | 'game';

export const ROOM_NAMES: Record<Scene, string> = {
  parlour: 'The Parlour',
  cellar: 'The Cellar',
  crypt: 'The Crypt',
};

/** Which room of the house a screen lives in (haunted-house R1.1). */
export function sceneFor(screen: ScreenName, gameScene?: Scene): RoomScene {
  switch (screen) {
    case 'warning':
      return 'threshold';
    case 'crypt':
      return 'crypt';
    case 'game':
      return gameScene === 'cellar' || gameScene === 'crypt' ? gameScene : 'parlour';
    default:
      return 'parlour';
  }
}
