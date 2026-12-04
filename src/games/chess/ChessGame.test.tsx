import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ChessGame, MIN_THINK_MS, PHANTOM_MS } from './ChessGame';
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

  // haunted-house R5: a possession is purely visual
  it('a possession shows a phantom but changes nothing, and a real click still moves', async () => {
    const props = { paused: false, gameVolume: 0, onPhaseChange: () => {}, onExit: () => {} };
    const { rerender } = render(<ChessGame {...props} omen={null} />);
    fireEvent.click(screen.getByLabelText(/Bone \(white\)/));
    fireEvent.click(screen.getByText('Begin the séance'));
    const labels = () => Array.from(document.querySelectorAll('[data-square]')).map((e) => e.getAttribute('aria-label'));
    const before = labels();
    rerender(<ChessGame {...props} omen={{ kind: 'possession', key: 1 }} />);
    expect(screen.getByTestId('phantom')).toBeInTheDocument();
    expect(labels()).toEqual(before);
    expect(pieceCount()).toBe(32);
    // the phantom vanishes on its own
    await act(async () => {
      await new Promise((r) => setTimeout(r, PHANTOM_MS + 100));
    });
    expect(screen.queryByTestId('phantom')).toBeNull();
    expect(labels()).toEqual(before);
    // a second omen, interrupted by a real move
    rerender(<ChessGame {...props} omen={{ kind: 'possession', key: 2 }} />);
    expect(screen.getByTestId('phantom')).toBeInTheDocument();
    fireEvent.click(sq('e2'));
    expect(screen.queryByTestId('phantom')).toBeNull();
    fireEvent.click(sq('e4'));
    expect(sq('e4')).toHaveAttribute('aria-label', expect.stringContaining('bone pawn'));
  });

  it('ignores a possession while paused or during setup', () => {
    const props = { gameVolume: 0, onPhaseChange: () => {}, onExit: () => {} };
    const { rerender } = render(<ChessGame {...props} paused={false} omen={{ kind: 'possession', key: 1 }} />);
    expect(screen.queryByTestId('phantom')).toBeNull();
    fireEvent.click(screen.getByText('Begin the séance'));
    rerender(<ChessGame {...props} paused omen={{ kind: 'possession', key: 2 }} />);
    expect(screen.queryByTestId('phantom')).toBeNull();
  });
});

// haunted-house R2: the opponent is never seen; ghostMood() only drives the faint green light
describe('the unseen opponent', () => {
  const wrap = () => document.querySelector('.board-wrap') as HTMLElement;

  it('draws no figure, face or eyes at the table', () => {
    setup();
    fireEvent.click(screen.getByText('Begin the séance'));
    expect(document.querySelector('.ghost-opponent')).toBeNull();
    expect(wrap().querySelector('svg')).toBeNull();
    expect(wrap().querySelector('.light-spirit')).not.toBeNull();
    expect(wrap().querySelector('.light-spirit')?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('its mood classes control the green light: idle, pondering while it thinks, pleased when it wins', () => {
    setup();
    fireEvent.click(screen.getByLabelText(/Bone \(white\)/));
    fireEvent.click(screen.getByText('Begin the séance'));
    expect(wrap()).toHaveClass('mood-idle');
    fireEvent.click(sq('e2'));
    fireEvent.click(sq('e4'));
    expect(wrap()).toHaveClass('mood-pondering');
    expect(wrap()).not.toHaveClass('mood-idle');
    fireEvent.click(screen.getByText(/Resign/));
    expect(wrap()).toHaveClass('mood-pleased');
  });
});
