import { BRAND } from '../config/brand';
import type { GameModule } from '../games/types';

interface Props {
  games: GameModule[];
  scareCount: number | null;
  onPlay: (id: string) => void;
  onCrypt: () => void;
  onSettings: () => void;
}

export function MainMenu({ games, scareCount, onPlay, onCrypt, onSettings }: Props) {
  return (
    <main className="screen menu">
      <header className="menu-hero center">
        <img className="menu-logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width={120} height={120} />
        <h1 className="title flicker">{BRAND.name}</h1>
        <p className="tagline">{BRAND.tagline}</p>
      </header>

      <section aria-labelledby="games-heading" className="wide">
        <h2 id="games-heading" className="sr-only">
          Games
        </h2>
        {games.length === 0 ? (
          <p className="panel center">No games have crawled into the house yet.</p>
        ) : (
          <ul className="game-grid" role="list">
            {games.map((g) => (
              <li key={g.meta.id}>
                <button type="button" className="game-card" onClick={() => onPlay(g.meta.id)}>
                  <span className="game-icon" aria-hidden="true">
                    {g.meta.icon}
                  </span>
                  <span className="game-title display">{g.meta.title}</span>
                  <span className="game-desc">{g.meta.description}</span>
                  <span className="game-cta">Play if you dare →</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav className="menu-actions row" aria-label="More">
        <button type="button" className="btn" onClick={onCrypt}>
          <span aria-hidden="true">⚰</span> Crypt of Clips
          {scareCount !== null ? (
            <span className="badge blood" style={{ marginLeft: '0.5rem' }}>
              {scareCount} {scareCount === 1 ? 'scare' : 'scares'} lurking
            </span>
          ) : null}
        </button>
        <button type="button" className="btn ghost" onClick={onSettings}>
          <span aria-hidden="true">⚙</span> Settings
        </button>
      </nav>
    </main>
  );
}
