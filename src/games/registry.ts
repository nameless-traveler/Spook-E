import type { GameModule } from './types';
import { buildRegistry } from './validate';

/**
 * Every folder in src/games/ with an index.ts is a game. Adding a folder adds a menu card;
 * a broken folder is skipped with a console warning and never breaks the others.
 */
const modules = import.meta.glob('./*/index.ts', { eager: true });

export const games: GameModule[] = buildRegistry(modules);

export function findGame(id: string): GameModule | undefined {
  return games.find((g) => g.meta.id === id);
}
