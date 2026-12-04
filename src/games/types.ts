import type { ComponentType } from 'react';

/** See .kiro/steering/game-contract.md */
export type GamePhase = 'setup' | 'playing' | 'over';

export interface GameMeta {
  /** Lowercase kebab-case, equal to the folder name. */
  id: string;
  title: string;
  /** One or two sentences shown on the menu card. */
  description: string;
  /** A single glyph or emoji for the card. */
  icon: string;
  /** Lower numbers appear first on the menu. Defaults to 100. */
  order?: number;
}

export interface GameProps {
  /** True during a scare, the pause menu or a hidden tab: freeze everything. */
  paused: boolean;
  /** 0–1 volume for game sounds. Never used by scares. */
  gameVolume: number;
  /** Report the game phase. Scares only count down during 'playing'. */
  onPhaseChange: (phase: GamePhase) => void;
  /** Return to the main menu. */
  onExit: () => void;
}

export interface GameModule {
  meta: GameMeta;
  Component: ComponentType<GameProps>;
}
