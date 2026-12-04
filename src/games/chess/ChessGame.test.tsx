import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ChessGame, MIN_THINK_MS } from './ChessGame';
import type { GamePhase } from '../types';

function setup(paused = false) {
  const phases: GamePhase[] = [];
  const props = { gameVolume: 0, onPhaseChange: (p: GamePhase) => phases.push(p), onExit: () => {} };
  const utils = render(<ChessGame paused={paused} {...props} />);
  return { ...utils, phases, rerenderPaused: (p: boolean) => utils.rerender(<ChessGame paused={p} {...props} />) };
}

const sq = (name: string) => document.querySelector(`[data-square="${name}"]`) as HTMLButtonElement;
const pieceCount = () => document.querySelectorAll('.board .piece').length;

describe('Haunted Chess', () => {
  it('starts in setup, then plays a legal move by clicking', () => {
    const { phases } = setup();
    expect(phases).toEqual(['setup']);
    fireEvent.click(screen.getByLabelText(/Bone \(white\)/));
    fireEvent.click(screen.getByText('Begin the séance'));
    expect(phases).toEqual(['setup', 'playing']);
    fireEvent.click(sq('e2'));
    expect(sq('e4')).toHaveAttribute('aria-label', expect.stringContaining('can move here'));
    fireEvent.click(sq('e4'));
    expect(sq('e4')).toHaveAttribute('aria-label', expect.stringContaining('bone pawn'));
    expect(screen.getByTestId('chess-status')).toHaveTextContent(/ponder/i);
  });

  it('holds the opponent reply while paused and plays it after resume', async () => {
    const { rerenderPaused } = setup(false);
    fireEvent.click(screen.getByLabelText(/Blood \(black\)/));
    fireEvent.click(screen.getByText('Begin the séance'));
    // Opponent (white) is thinking; pause immediately, like a scare would.
    rerenderPaused(true);
    await act(async () => {
      await new Promise((r) => setTimeout(r, MIN_THINK_MS + 600));
    });
    // No white piece has left ranks 1–2 yet.
    const moved = () =>
      Array.from(document.querySelectorAll('[data-square$="3"], [data-square$="4"]')).some((el) =>
        el.getAttribute('aria-label')?.includes('bone'),
      );
    expect(moved()).toBe(false);
    rerenderPaused(false);
    await waitFor(() => expect(moved()).toBe(true), { timeout: 3000 });
    expect(pieceCount()).toBe(32);
  });

  it('ignores clicks while paused', () => {
    const { rerenderPaused } = setup(false);
    fireEvent.click(screen.getByLabelText(/Bone \(white\)/));
    fireEvent.click(screen.getByText('Begin the séance'));
    rerenderPaused(true);
    fireEvent.click(sq('e2'));
    fireEvent.click(sq('e4'));
    expect(sq('e2')).toHaveAttribute('aria-label', expect.stringContaining('bone pawn'));
  });

  it('resigning ends the game and reports the phase', () => {
    const { phases } = setup();
    fireEvent.click(screen.getByText('Begin the séance'));
    fireEvent.click(screen.getByText(/Resign/));
    expect(screen.getByText('You fled the board')).toBeInTheDocument();
    expect(phases.at(-1)).toBe('over');
  });
});
