import type { ComponentType } from 'react';
import type { GameMeta, GameProps } from '../types';
import { MazeGame } from './MazeGame';

export const meta: GameMeta = {
  id: 'maze',
  title: 'Flashlight Maze',
  description: 'Lost in the dark with only a flashlight. Find the keys, reach the door. No chess needed.',
  icon: '🔦',
  order: 2,
  scene: 'cellar',
};

export const Component: ComponentType<GameProps> = MazeGame;
