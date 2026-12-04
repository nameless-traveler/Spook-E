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
| `onPhaseChange(phase, result?)` | report `'setup' \| 'playing' \| 'over'`. Scares only count down during `'playing'`; entering `'playing'` from another phase starts a new round (15 s grace). Default phase is `'playing'`. With `'over'` a game MAY pass `{ outcome: 'win' \| 'loss' \| 'draw' }` so the house remembers it. |
| `onExit()` | return to the main menu. |
| `omen?` | optional. `{ kind, key }` when the house sends an omen the game declared in `meta.omens` (a new `key` per omen), otherwise `null`/absent. The game shows a purely visual effect and **must not change any game state** because of it. Ignore it when not playing. |

Optional `meta` fields (validated; bad values fall back to defaults, never reject the game):

- `scene?: 'parlour' | 'cellar' | 'crypt'` — the room drawn behind the game (default `parlour`).
- `omens?: readonly 'possession'[]` — game-specific omens it knows how to show (default none).

Rules:

- The registry (`src/games/registry.ts`) discovers games with `import.meta.glob`. A module that
  does not match the contract is skipped with a console warning; it never breaks the menu.
- Each game is rendered inside its own error boundary.
- Ids are lowercase kebab-case and unique; `meta.id` must equal the folder name.
- Scaffold new games with `npm run new-game <id>`; it copies `scripts/templates/game/`.
- A game must not import another game, and must not touch the scare system directly.
