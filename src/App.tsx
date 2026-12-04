import { useCallback, useState } from 'react';
import { Atmosphere } from './components/Atmosphere';
import { ScareLibraryProvider, useScareLibrary } from './core/library/ScareLibrary';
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
      <Atmosphere />
      <div className="app">
        <Router />
      </div>
    </ScareLibraryProvider>
  );
}

function Router() {
  const [screen, setScreen] = useState<Screen>({ name: 'warning' });
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const lib = useScareLibrary();
  const toMenu = useCallback(() => setScreen({ name: 'menu' }), []);

  const updateSettings = useCallback((next: Settings) => setSettings(saveSettings(next)), []);
  const menu = (
    <MainMenu
      games={games}
      scareCount={lib.ready ? lib.pool.length : null}
      onPlay={(id) => setScreen({ name: 'game', id })}
      onCrypt={() => setScreen({ name: 'crypt' })}
      onSettings={() => setScreen({ name: 'settings' })}
    />
  );

  switch (screen.name) {
    case 'warning':
      return <WarningGate onAccept={toMenu} />;
    case 'settings':
      return <SettingsScreen settings={settings} onChange={updateSettings} onBack={toMenu} />;
    case 'crypt':
      return <CryptScreen onBack={toMenu} />;
    case 'game': {
      const game = findGame(screen.id);
      if (!game) return menu;
      return (
        <GameScreen
          key={game.meta.id}
          game={game}
          settings={settings}
          pool={lib.pool}
          resolveMedia={lib.resolveMedia}
          onExit={toMenu}
        />
      );
    }
    default:
      return menu;
  }
}
