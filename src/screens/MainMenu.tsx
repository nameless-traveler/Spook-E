import { BRAND } from '../config/brand';
import { ROOM_NAMES } from '../core/house/scene';
import { useHouseOmens } from '../core/house/useHouseOmens';
import { useDocumentHidden } from '../core/useDocumentHidden';

const MENU_OMENS = ['watcher'] as const;
import type { GameModule } from '../games/types';

interface Props {
  games: GameModule[];
  scareCount: number | null;
  /** One short line from the house (what it remembers about you). */
  greeting?: string;
  onPlay: (id: string) => void;
  onCrypt: () => void;
  onSettings: () => void;
  /** False while something covers the menu (the prologue): the house waits. */
  watched?: boolean;
}

/** The hall of the house: every game is a door into one of its rooms. */
export function MainMenu({ games, scareCount, greeting, onPlay, onCrypt, onSettings, watched = true }: Props) {
  // The same omen scheduler as in games: now and then a figure stands outside the window.
  const hidden = useDocumentHidden();
  useHouseOmens({ place: 'menu', counting: watched && !hidden, scaring: false, kinds: MENU_OMENS });
  return (
    <main className="screen menu">
      <header className="menu-hero center">
        <img className="menu-logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={100} height={100} />
        <h1 className="title flicker" tabIndex={-1}>
          {BRAND.name}
        </h1>
        <p className="house-sub">{BRAND.subtitle}</p>
        <p className="tagline">{BRAND.tagline}</p>
        {greeting ? (
          <p className="house-greeting" data-testid="house-greeting">
            {greeting}
          </p>
        ) : null}
      </header>

      <section aria-labelledby="games-heading" className="wide">
        <h2 id="games-heading" className="sr-only">
          Rooms of the house
        </h2>
        {games.length === 0 ? (
          <p className="panel center">No games have crawled into the house yet.</p>
        ) : (
          <ul className="game-grid" role="list">
            {games.map((g) => (
              <li key={g.meta.id}>
                <button type="button" className="game-card" onClick={() => onPlay(g.meta.id)}>
                  <span className="room-kicker">{ROOM_NAMES[g.meta.scene ?? 'parlour']}</span>
                  <span className="game-head">
                    <span className="game-icon" aria-hidden="true">
                      {g.meta.icon}
                    </span>
                    <span className="game-title display">{g.meta.title}</span>
                  </span>
                  <span className="game-desc">{g.meta.description}</span>
                  <span className="game-cta">Open the door →</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav className="menu-actions row" aria-label="More rooms">
        <button type="button" className="btn" onClick={onCrypt}>
          <span aria-hidden="true">⚰</span> Crypt of Clips
          {scareCount !== null ? (
            <span className="badge blood" style={{ marginLeft: '0.5rem' }}>
              {scareCount} {scareCount === 1 ? 'scare' : 'scares'} lurking
            </span>
          ) : null}
        </button>
        <button type="button" className="btn ghost" onClick={onSettings}>
          <span aria-hidden="true">⚙</span> House Rules<span className="btn-sub">settings</span>
        </button>
      </nav>
    </main>
  );
}
