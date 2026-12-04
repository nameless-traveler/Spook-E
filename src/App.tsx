import { useCallback, useMemo, useState } from 'react';
import { HauntedRoom } from './components/HauntedRoom';
import { Watcher } from './components/Watcher';
import { ScareLibraryProvider, useScareLibrary } from './core/library/ScareLibrary';
import { HouseContext, type HouseApi, type RoomOmen } from './core/house/HouseContext';
import { sceneFor } from './core/house/scene';
import { hasSeenPrologue, markPrologueSeen } from './core/house/prologue';
import { Prologue } from './screens/Prologue';
import { loadSettings, saveSettings, type Settings } from './core/settings';
import {
  forgetMemory,
  greeting,
  loadMemory,
  recordResult,
  recordScare,
  recordVisit,
  saveMemory,
  type HouseMemory,
  type Outcome,
} from './core/houseMemory';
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

const noop = () => {};

function Router() {
  const [screen, setScreen] = useState<Screen>({ name: 'warning' });
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [roomOmen, setRoomOmenState] = useState<{ omen: RoomOmen; onGone: () => void } | null>(null);
  const lib = useScareLibrary();
  const [prologue, setPrologue] = useState(false);
  const [memory, setMemory] = useState<HouseMemory>(() => loadMemory());
  const remember = useCallback((change: (m: HouseMemory) => HouseMemory) => {
    setMemory((m) => saveMemory(change(m)));
  }, []);
  const onResult = useCallback((game: string, outcome: Outcome) => remember((m) => recordResult(m, game, outcome)), [remember]);
  const onScareSurvived = useCallback(() => remember(recordScare), [remember]);
  const onForget = useCallback(() => setMemory(forgetMemory()), []);
  const toMenu = useCallback(() => setScreen({ name: 'menu' }), []);
  // After the content warning (never before it), the house opens its doors once per session.
  const enterHouse = useCallback(() => {
    setScreen({ name: 'menu' });
    remember(recordVisit);
    if (!hasSeenPrologue()) {
      markPrologueSeen();
      setPrologue(true);
    }
  }, [remember]);
  const endPrologue = useCallback(() => {
    setPrologue(false);
    // Give keyboard users a place to start once the doors are open.
    window.setTimeout(() => document.querySelector<HTMLElement>('.menu h1')?.focus(), 0);
  }, []);

  const house = useMemo<HouseApi>(
    () => ({
      setRoomOmen: (omen, onGone = noop) => setRoomOmenState(omen ? { omen, onGone } : null),
    }),
    [],
  );

  const updateSettings = useCallback((next: Settings) => setSettings(saveSettings(next)), []);
  const game = screen.name === 'game' ? findGame(screen.id) : undefined;
  const scene = sceneFor(game ? 'game' : screen.name === 'game' ? 'menu' : screen.name, game?.meta.scene);

  const menu = (
    <MainMenu
      games={games}
      scareCount={lib.ready ? lib.pool.length : null}
      greeting={greeting(memory)}
      watched={!prologue}
      onPlay={(id) => setScreen({ name: 'game', id })}
      onCrypt={() => setScreen({ name: 'crypt' })}
      onSettings={() => setScreen({ name: 'settings' })}
    />
  );

  let content;
  switch (screen.name) {
    case 'warning':
      content = <WarningGate onAccept={enterHouse} />;
      break;
    case 'settings':
      content = <SettingsScreen settings={settings} onChange={updateSettings} onBack={toMenu} onForget={onForget} />;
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
          onResult={onResult}
          onScareSurvived={onScareSurvived}
        />
      ) : (
        menu
      );
      break;
    default:
      content = menu;
  }

  // Omens exist on the menu and inside game screens (each clears its omen when it leaves).
  const omen = screen.name === 'game' || screen.name === 'menu' ? roomOmen?.omen : undefined;
  const watcher =
    omen?.kind === 'watcher' ? <Watcher key={omen.key} spot={omen.spot} onGone={roomOmen?.onGone ?? noop} /> : null;

  return (
    <HouseContext.Provider value={house}>
      <HauntedRoom
        scene={scene}
        busy={screen.name === 'game'}
        disturbed={omen?.kind === 'disturbance'}
        outside={omen?.spot === 'window' ? watcher : null}
        doorway={omen?.spot === 'doorway' ? watcher : null}
        edge={omen?.spot === 'edge' ? watcher : null}
      />
      <div className="app" inert={prologue}>
        {content}
      </div>
      {prologue ? <Prologue gameVolume={settings.gameVolume} onDone={endPrologue} /> : null}
      {omen?.kind === 'disturbance' ? <div key={omen.key} className="house-dim" aria-hidden="true" /> : null}
    </HouseContext.Provider>
  );
}
