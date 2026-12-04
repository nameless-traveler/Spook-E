import type { ComponentType } from 'react';

/** See .kiro/steering/game-contract.md */
export type GamePhase = 'setup' | 'playing' | 'over';

/** The room of the house drawn behind a screen. */
export type Scene = 'parlour' | 'cellar' | 'crypt';
export const SCENES: readonly Scene[] = ['parlour', 'cellar', 'crypt'];

/** Game-specific omens a game knows how to show (purely visual, never changes game state). */
export type GameOmenKind = 'possession';
export const GAME_OMEN_KINDS: readonly GameOmenKind[] = ['possession'];

export interface GameOmen {
  kind: GameOmenKind;
  /** New for every omen, so the game can tell two omens apart. */
  key: number;
}

export interface GameResult {
  outcome: 'win' | 'loss' | 'draw';
}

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
  /** Room drawn behind the game. Defaults to 'parlour'. */
  scene?: Scene;
  /** Omens this game can show. Defaults to none. */
  omens?: readonly GameOmenKind[];
}

export interface GameProps {
  /** True during a scare, the pause menu or a hidden tab: freeze everything. */
  paused: boolean;
  /** 0–1 volume for game sounds. Never used by scares. */
  gameVolume: number;
  /** Report the game phase. Scares only count down during 'playing'. With 'over', optionally the result. */
  onPhaseChange: (phase: GamePhase, result?: GameResult) => void;
  /** Return to the main menu. */
  onExit: () => void;
  /** An omen sent by the house (only kinds listed in meta.omens). Visual only. */
  omen?: GameOmen | null;
}

export interface GameModule {
  meta: GameMeta;
  Component: ComponentType<GameProps>;
}
