import { useCallback, useState } from 'react';
import { HauntedRoom } from './components/HauntedRoom';
import { ScareLibraryProvider, useScareLibrary } from './core/library/ScareLibrary';
import { sceneFor } from './core/house/scene';
import { loadSettings, saveSettings, type Settings } from './core/settings';
import { findGame, games } from './games/registry';
import { CryptScreen } from './screens/CryptScreen';
import { GameScreen } from './screens/GameScreen';
import { MainMenu } from './screens/MainMenu';
import { SettingsScreen } from './screens/SettingsScreen';
import { WarningGate } from './screens/WarningGate';
import type { Probe } from './core/library/probe';

type Screen =
  | { name: 'warning' }
  | { name: 'menu' }
  | { name: 'settings' }
  | { name: 'crypt' }
  | { name: 'game'; id: string };

export function App({ probe }: { probe?: Probe } = {}) {
  return (
    <ScareLibraryProvider probe={probe}>
      <Router />
    </ScareLibraryProvider>
  );
}

function Router() {
  const [screen, setScreen] = useState<Screen>({ name: 'warning' });
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const lib = useScareLibrary();
  const toMenu = useCallback(() => setScreen({ name: 'menu' }), []);

  const updateSettings = useCallback((next: Settings) => setSettings(saveSettings(next)), []);
  const game = screen.name === 'game' ? findGame(screen.id) : undefined;
  const scene = sceneFor(game ? 'game' : screen.name === 'game' ? 'menu' : screen.name, game?.meta.scene);

  const menu = (
    <MainMenu
      games={games}
      scareCount={lib.ready ? lib.pool.length : null}
      onPlay={(id) => setScreen({ name: 'game', id })}
      onCrypt={() => setScreen({ name: 'crypt' })}
      onSettings={() => setScreen({ name: 'settings' })}
    />
  );

  let content;
  switch (screen.name) {
    case 'warning':
      content = <WarningGate onAccept={toMenu} />;
      break;
    case 'settings':
      content = <SettingsScreen settings={settings} onChange={updateSettings} onBack={toMenu} />;
      break;
    case 'crypt':
      content = <CryptScreen onBack={toMenu} />;
      break;
    case 'game':
      content = game ? (
        <GameScreen
          key={game.meta.id}
          game={game}
          settings={settings}
          pool={lib.pool}
          resolveMedia={lib.resolveMedia}
          onExit={toMenu}
        />
      ) : (
        menu
      );
      break;
    default:
      content = menu;
  }

  return (
    <>
      <HauntedRoom scene={scene} busy={screen.name === 'game'} />
      <div className="app">{content}</div>
    </>
  );
}
