import { act, fireEvent, render, screen } from '@testing-library/react';
import { MazeGame } from './MazeGame';
import type { GamePhase } from '../types';

function setup() {
  const phases: GamePhase[] = [];
  const props = { gameVolume: 0, onPhaseChange: (p: GamePhase) => phases.push(p), onExit: () => {} };
  const utils = render(<MazeGame paused={false} {...props} />);
  return { phases, setPaused: (p: boolean) => utils.rerender(<MazeGame paused={p} {...props} />) };
}

const player = () => document.querySelector('canvas.maze-canvas')?.getAttribute('data-player');
const wait = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));
const hold = (...keys: string[]) => keys.forEach((key) => fireEvent.keyDown(window, { key }));
const releaseAll = (...keys: string[]) => keys.forEach((key) => fireEvent.keyUp(window, { key }));

describe('Flashlight Maze', () => {
  it('reports setup, then playing, then over when you give up', () => {
    const { phases } = setup();
    expect(phases).toEqual(['setup']);
    fireEvent.click(screen.getByText('Enter the dark'));
    expect(phases).toEqual(['setup', 'playing']);
    fireEvent.click(screen.getByText(/Give up/));
    expect(phases.at(-1)).toBe('over');
    expect(screen.getByText('The dark keeps you')).toBeInTheDocument();
  });

  it('ignores movement while paused and moves again after resume', async () => {
    const { setPaused } = setup();
    fireEvent.click(screen.getByText('Enter the dark'));
    await wait(50);
    const start = player();
    expect(start).toBeTruthy();

    setPaused(true);
    hold('ArrowUp', 'ArrowRight'); // the start corner always opens up or right
    await wait(400);
    expect(player()).toBe(start);
    releaseAll('ArrowUp', 'ArrowRight');

    setPaused(false);
    hold('ArrowUp', 'ArrowRight');
    await wait(500);
    releaseAll('ArrowUp', 'ArrowRight');
    expect(player()).not.toBe(start);
  });
});
