/** The spirit's mood, from the state of the game (haunted-house R2.2). Pure. */
export type GhostMood = 'idle' | 'pondering' | 'pleased' | 'wary' | 'banished' | 'draw';

export interface MoodInput {
  stage: 'setup' | 'playing' | 'over';
  /** The spirit is to move. */
  thinking: boolean;
  /** The player's king is in check (the spirit gave check). */
  playerInCheck: boolean;
  /** The spirit's king is in check. */
  aiInCheck: boolean;
  /** Result from the player's point of view, when over. */
  outcome?: 'win' | 'loss' | 'draw';
}

export function ghostMood({ stage, thinking, playerInCheck, aiInCheck, outcome }: MoodInput): GhostMood {
  if (stage === 'over') {
    if (outcome === 'win') return 'banished';
    if (outcome === 'loss') return 'pleased';
    return 'draw';
  }
  if (stage !== 'playing') return 'idle';
  if (aiInCheck) return 'wary';
  if (playerInCheck) return 'pleased';
  return thinking ? 'pondering' : 'idle';
}
