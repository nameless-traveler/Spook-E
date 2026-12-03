# Game contract

Every game lives in `src/games/<id>/` and its `index.ts` exports exactly:

```ts
export const meta: GameMeta = { id: 'chess', title: 'Haunted Chess', description: '…', icon: '♞' };
export const Component: ComponentType<GameProps> = ChessGame;
```

`GameProps` (see `src/games/types.ts`):

| prop | meaning |
| --- | --- |
| `paused: boolean` | true during a scare, the pause menu or a hidden tab. While true the game must freeze **everything**: timers, animation loops, AI moves, sounds, input. When it flips back, continue exactly where it was. |
| `gameVolume: number` | 0–1, the user's game-sound slider. Never use it for scares. |
| `onPhaseChange(phase)` | report `'setup' \| 'playing' \| 'over'`. Scares only count down during `'playing'`; entering `'playing'` from another phase starts a new round (15 s grace). Default phase is `'playing'`. |
| `onExit()` | return to the main menu. |

Rules:

- The registry (`src/games/registry.ts`) discovers games with `import.meta.glob`. A module that
  does not match the contract is skipped with a console warning; it never breaks the menu.
- Each game is rendered inside its own error boundary.
- Ids are lowercase kebab-case and unique; `meta.id` must equal the folder name.
- Scaffold new games with `npm run new-game <id>`; it copies `scripts/templates/game/`.
- A game must not import another game, and must not touch the scare system directly.
