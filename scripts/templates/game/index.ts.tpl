import type { ComponentType } from 'react';
import type { GameMeta, GameProps } from '../types';
import { __COMPONENT__ } from './__COMPONENT__';

export const meta: GameMeta = {
  id: '__ID__',
  title: '__TITLE__',
  description: 'Describe your haunted game in one or two sentences.',
  icon: '🕯',
};

export const Component: ComponentType<GameProps> = __COMPONENT__;
