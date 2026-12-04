# Requirements: Haunted Chess

### R1 Setup
**User story:** As a beginner, I want to choose how strong my opponent is, so that I can actually win.
1. Before each game the player SHALL choose Beginner, Intermediate or Hard and a colour (white, black, random).
2. During setup the game SHALL report phase `setup` (no scares count down).

### R2 Play
1. Moves SHALL be made by clicking a piece and then a highlighted legal square.
2. Only legal moves (chess.js) SHALL be possible; pawns reaching the last rank SHALL become queens.
3. The board SHALL show the last move, check, captured pieces and whose turn it is.
4. Checkmate, stalemate, threefold repetition, insufficient material and the 50-move rule SHALL end the game with a clear message; the player MAY resign or start a new game.

### R3 Opponent
1. The opponent SHALL run off the main thread (Web Worker) with a main-thread fallback.
2. Beginner: 1-ply search, random legal move ~40 % of the time. Intermediate: 2-ply + short capture search. Hard: iterative deepening up to 4-ply alpha-beta within a ~2 s budget.
3. For any non-terminal position every level SHALL return a legal move; for a terminal one, none.

### R4 Freeze
1. WHILE `paused` is true the board SHALL ignore input and the opponent's reply SHALL be held until resume.
2. Game sounds SHALL use the game volume and SHALL NOT play while paused.

### R5 Later (if time allows)
1. Two players on one device (opponent disabled).
