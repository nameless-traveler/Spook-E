# Requirements: Flashlight Maze

## Introduction
A second game for players who don't know chess. You walk a pitch-dark maze with only a
flashlight cone, collect keys and reach the door. The darkness and focus make scares land harder.

### R1 Setup
**User story:** As a player, I want to pick how big the maze is, so that I can have a short or a long game.
1. Before each game the player SHALL choose The Cellar (9×9, 2 keys), The Catacombs (13×13, 3 keys) or The Labyrinth (17×17, 4 keys).
2. During setup the game SHALL report phase `setup`; starting SHALL report `playing`; escaping or giving up SHALL report `over`.

### R2 The maze
1. Every maze SHALL be newly generated at random and every cell SHALL be reachable from the start.
2. Keys SHALL be on distinct cells that are neither the start nor the exit; the exit SHALL be the cell farthest from the start.
3. The door SHALL open only when every key is collected; reaching the open door wins.

### R3 Movement and light
1. Arrow keys and WASD SHALL move one cell at a time along open passages; holding a key keeps moving. Touch screens SHALL get on-screen arrow buttons.
2. Pressing toward a wall SHALL turn the flashlight that way without moving.
3. Only the flashlight cone and a small circle around the player SHALL be lit; walls SHALL block the light.
4. Uncollected keys SHALL show as faint will-o'-wisp glints in the dark so the player always has a goal.
5. Pale eyes MAY appear in the dark at random and SHALL vanish when the flashlight touches them.
6. Under `prefers-reduced-motion` the flashlight SHALL NOT flicker and glints SHALL NOT pulse.

### R4 Freeze
1. WHILE `paused` is true, movement, timers, the eyes, flicker and input SHALL stop, and the ambient drone SHALL fall silent.
2. WHEN `paused` returns to false the game SHALL continue from the same position and time.
3. Game sounds SHALL use the game volume only.

### R5 Independence
1. The game SHALL live entirely in `src/games/maze/` and SHALL NOT import from another game or from `core/scare`.
