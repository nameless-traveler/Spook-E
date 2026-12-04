import type { GameMeta, GameProps } from '../types';
import type { ComponentType } from 'react';
import { ChessGame } from './ChessGame';

export const meta: GameMeta = {
  id: 'chess',
  title: 'Haunted Chess',
  description: 'A quiet game of chess against something that is not quite a person. Beginner to Hard.',
  icon: '♞',
  order: 1,
  scene: 'parlour',
  omens: ['possession'],
};

export const Component: ComponentType<GameProps> = ChessGame;
