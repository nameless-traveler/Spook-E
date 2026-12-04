import { render, screen, fireEvent } from '@testing-library/react';
import { buildRegistry, validateGameModule } from './validate';
import { GameErrorBoundary } from './GameErrorBoundary';
import { games } from './registry';

const Good = () => <div>good game</div>;
const meta = (id: string, extra: object = {}) => ({ id, title: id.toUpperCase(), description: 'd', icon: '?', ...extra });

describe('game registry', () => {
  it('accepts a valid module and skips broken ones without affecting the rest', () => {
    const warn = vi.fn();
    const list = buildRegistry(
      {
        './alpha/index.ts': { meta: meta('alpha'), Component: Good },
        './broken/index.ts': { meta: { id: 'broken' } },
        './empty/index.ts': null,
        './wrong-folder/index.ts': { meta: meta('other'), Component: Good },
        './beta/index.ts': { meta: meta('beta', { order: 1 }), Component: Good },
      },
      warn,
    );
    expect(list.map((g) => g.meta.id)).toEqual(['beta', 'alpha']);
    expect(warn).toHaveBeenCalledTimes(3);
  });

  it('skips duplicate ids', () => {
    const warn = vi.fn();
    const list = buildRegistry(
      {
        './a/index.ts': { meta: meta('a'), Component: Good },
        './a/../a/index.ts': { meta: meta('a'), Component: Good },
      },
      warn,
    );
    expect(list).toHaveLength(1);
  });

  it('never throws on hostile modules', () => {
    const hostile = new Proxy({}, { get: () => { throw new Error('boom'); } });
    expect(validateGameModule(hostile, './x/index.ts').ok).toBe(false);
  });

  // haunted-house R1.2: optional fields fall back to defaults and never reject a game
  it('defaults a missing scene to the parlour and missing omens to none', () => {
    const r = validateGameModule({ meta: meta('plain'), Component: Good }, './plain/index.ts');
    expect(r.ok && r.game.meta.scene).toBe('parlour');
    expect(r.ok && r.game.meta.omens).toEqual([]);
  });

  it('keeps valid optional fields and normalises bad ones without rejecting the game', () => {
    const good = validateGameModule(
      { meta: meta('cellar-game', { scene: 'cellar', omens: ['possession'] }), Component: Good },
      './cellar-game/index.ts',
    );
    expect(good.ok && good.game.meta.scene).toBe('cellar');
    expect(good.ok && good.game.meta.omens).toEqual(['possession']);
    for (const [scene, omens] of [
      ['attic', ['possession', 'poltergeist']],
      [42, 'possession'],
      [null, [null, {}, 7]],
    ] as const) {
      const r = validateGameModule({ meta: meta('odd', { scene, omens }), Component: Good }, './odd/index.ts');
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.game.meta.scene).toBe('parlour');
        expect(r.game.meta.omens?.every((k) => k === 'possession')).toBe(true);
      }
    }
  });

  it('discovers the real games from their folders', () => {
    expect(games.map((g) => g.meta.id)).toEqual(['chess', 'maze']);
  });

  it('shows a spooky error card when a game crashes, with a way back', () => {
    const Boom = () => {
      throw new Error('cursed');
    };
    const onExit = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <GameErrorBoundary gameTitle="Boom" onExit={onExit}>
        <Boom />
      </GameErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Something broke in the dark');
    fireEvent.click(screen.getByText('Back to the menu'));
    expect(onExit).toHaveBeenCalled();
  });
});
