import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { GameProps } from '../types';
import { visibilityPolygon, type Dir, type Maze } from './maze';
import { drawFrame, paintBase, type FrameState } from './render';
import { createAmbience, playMazeSound, type Ambience } from './sounds';
import {
  allKeysFound,
  AMBIENT_R,
  CONE_HALF,
  CONE_LEN,
  createWorld,
  foundCount,
  update,
  type GameEvent,
  type Input,
  type World,
} from './world';
import './maze.css';

type SizeId = 'small' | 'medium' | 'large';
type Stage = 'setup' | 'playing' | 'over';

const SIZES: Record<SizeId, { cells: number; keys: number; title: string; blurb: string }> = {
  small: { cells: 9, keys: 2, title: 'The Cellar', blurb: 'A small, damp room of passages. Two keys.' },
  medium: { cells: 13, keys: 3, title: 'The Catacombs', blurb: 'Bones line the walls. Three keys.' },
  large: { cells: 17, keys: 4, title: 'The Labyrinth', blurb: 'Easy to get lost, hard to get out. Four keys.' },
};

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up',
  w: 'up',
  ArrowRight: 'right',
  d: 'right',
  ArrowDown: 'down',
  s: 'down',
  ArrowLeft: 'left',
  a: 'left',
};

interface Hud {
  found: number;
  total: number;
  seconds: number;
  cell: string;
  unlocked: boolean;
}

function hudOf(w: World): Hud {
  return {
    found: foundCount(w),
    total: w.collected.length,
    seconds: Math.floor(w.elapsedMs / 1000),
    cell: `${Math.floor(w.px)},${Math.floor(w.py)}`,
    unlocked: allKeysFound(w),
  };
}

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function frameOf(w: World, calm: boolean): FrameState {
  let eyes: FrameState['eyes'] = null;
  if (w.eyes) {
    const age = w.elapsedMs - w.eyes.bornMs;
    const fade = Math.min(1, age / 500, Math.max(0, (w.eyes.lifeMs - age) / 400));
    const blink = !calm && age % 1900 > 1780 ? 0.15 : 1;
    eyes = { x: w.eyes.x, y: w.eyes.y, alpha: fade, open: blink };
  }
  return {
    maze: w.maze,
    px: w.px,
    py: w.py,
    facing: w.facing,
    collected: w.collected,
    unlocked: allKeysFound(w),
    light: w.light,
    eyes,
    poly: visibilityPolygon(w.px, w.py, CONE_LEN + 0.6, w.segs, 240),
    coneHalf: CONE_HALF,
    coneLen: CONE_LEN,
    ambientR: AMBIENT_R,
    t: w.elapsedMs,
    calm,
  };
}

export function MazeGame({ paused, gameVolume, onPhaseChange }: GameProps) {
  const [stage, setStage] = useState<Stage>('setup');
  const [size, setSize] = useState<SizeId>('small');
  const [hud, setHud] = useState<Hud>({ found: 0, total: 0, seconds: 0, cell: '', unlocked: false });
  const [result, setResult] = useState<{ escaped: boolean; seconds: number } | null>(null);

  const worldRef = useRef<World | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<{ canvas: HTMLCanvasElement; size: number; maze: Maze } | null>(null);
  const darkRef = useRef<CanvasRenderingContext2D | null>(null);
  const inputRef = useRef<Input>({ held: [], queued: null });
  const ambienceRef = useRef<Ambience | null>(null);
  const calmRef = useRef(prefersReducedMotion());
  const pausedRef = useRef(paused);
  const volumeRef = useRef(gameVolume);
  const phaseRef = useRef(onPhaseChange);
  const hudKeyRef = useRef('');

  useEffect(() => {
    volumeRef.current = gameVolume;
    phaseRef.current = onPhaseChange;
  });

  useEffect(() => {
    phaseRef.current('setup');
  }, []);

  // Freeze: drop any held keys so nothing "walks on" after a scare.
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) inputRef.current = { held: [], queued: null };
  }, [paused]);

  const draw = useCallback(() => {
    const w = worldRef.current;
    const canvas = canvasRef.current;
    if (!w || !canvas) return;
    const g = canvas.getContext('2d');
    const px = canvas.width;
    if (!g || px <= 0) return;
    let base = baseRef.current;
    if (!base || base.size !== px || base.maze !== w.maze) {
      base = { canvas: paintBase(w.maze, w.segs, px), size: px, maze: w.maze };
      baseRef.current = base;
    }
    let dark = darkRef.current;
    if (!dark || dark.canvas.width !== px) {
      const c = document.createElement('canvas');
      c.width = px;
      c.height = px;
      dark = c.getContext('2d');
      darkRef.current = dark;
    }
    if (!dark) return;
    drawFrame(g, dark, base.canvas, px, frameOf(w, calmRef.current));
  }, []);

  const syncHud = useCallback(() => {
    const w = worldRef.current;
    if (!w) return;
    const next = hudOf(w);
    const key = JSON.stringify(next);
    if (key !== hudKeyRef.current) {
      hudKeyRef.current = key;
      setHud(next);
    }
  }, []);

  // Fit the canvas to the screen.
  useEffect(() => {
    if (stage === 'setup') return;
    const resize = () => {
      const wrap = wrapRef.current;
      const canvas = canvasRef.current;
      if (!wrap || !canvas) return;
      const css = Math.max(200, Math.floor(Math.min(wrap.clientWidth - 20, window.innerHeight * 0.62, 680)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${css}px`;
      canvas.style.height = `${css}px`;
      const px = Math.round(css * dpr);
      if (canvas.width !== px) {
        canvas.width = px;
        canvas.height = px;
      }
      draw();
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [stage, draw]);

  // The game loop: runs only while playing and not paused.
  useEffect(() => {
    if (stage !== 'playing' || paused) {
      draw();
      return;
    }
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const w = worldRef.current;
      if (!w) return;
      const dt = now - last;
      last = now;
      const events: GameEvent[] = update(w, dt, inputRef.current, Math.random, calmRef.current);
      const v = volumeRef.current;
      for (const e of events) {
        if (e === 'step') playMazeSound('step', v * 0.5);
        else if (e === 'key') playMazeSound('key', v);
        else if (e === 'unlock') playMazeSound('unlock', v);
        else if (e === 'eyes-lit') playMazeSound('whisper', v);
      }
      draw();
      syncHud();
      if (w.won) {
        playMazeSound('win', v);
        setResult({ escaped: true, seconds: Math.floor(w.elapsedMs / 1000) });
        setStage('over');
        phaseRef.current('over', { outcome: 'win' });
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [stage, paused, draw, syncHud]);

  // Keyboard
  useEffect(() => {
    if (stage !== 'playing') return;
    const dirOf = (e: KeyboardEvent): Dir | undefined =>
      e.ctrlKey || e.metaKey || e.altKey ? undefined : KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    const down = (e: KeyboardEvent) => {
      const dir = dirOf(e);
      if (!dir) return;
      e.preventDefault();
      if (pausedRef.current) return;
      const inp = inputRef.current;
      if (!e.repeat) inp.queued = dir;
      inp.held = [...inp.held.filter((d) => d !== dir), dir];
    };
    const up = (e: KeyboardEvent) => {
      const dir = dirOf(e);
      if (dir) inputRef.current.held = inputRef.current.held.filter((d) => d !== dir);
    };
    const blur = () => {
      inputRef.current = { held: [], queued: null };
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [stage]);

  // Ambient drone: only while playing, silent while paused.
  useEffect(() => {
    if (stage !== 'playing') {
      ambienceRef.current?.stop();
      ambienceRef.current = null;
      return;
    }
    if (!ambienceRef.current) ambienceRef.current = createAmbience();
  }, [stage]);
  useEffect(() => {
    ambienceRef.current?.setLevel(paused ? 0 : gameVolume);
  }, [paused, gameVolume, stage]);
  useEffect(
    () => () => {
      ambienceRef.current?.stop();
      ambienceRef.current = null;
    },
    [],
  );

  function start(which: SizeId = size) {
    const cfg = SIZES[which];
    worldRef.current = createWorld(cfg.cells, cfg.keys, Math.random);
    baseRef.current = null;
    inputRef.current = { held: [], queued: null };
    hudKeyRef.current = '';
    syncHud();
    setResult(null);
    setStage('playing');
    phaseRef.current('playing');
  }

  function giveUp() {
    const w = worldRef.current;
    setResult({ escaped: false, seconds: w ? Math.floor(w.elapsedMs / 1000) : 0 });
    setStage('over');
    phaseRef.current('over', { outcome: 'loss' });
  }

  function toSetup() {
    setStage('setup');
    setResult(null);
    phaseRef.current('setup');
  }

  const press = (dir: Dir) => (e: ReactPointerEvent) => {
    e.preventDefault();
    if (pausedRef.current || stage !== 'playing') return;
    const inp = inputRef.current;
    inp.queued = dir;
    inp.held = [...inp.held.filter((d) => d !== dir), dir];
  };
  const release = (dir: Dir) => () => {
    inputRef.current.held = inputRef.current.held.filter((d) => d !== dir);
  };

  if (stage === 'setup') {
    return (
      <section className="maze-setup panel narrow stack" aria-labelledby="maze-setup-title">
        <h3 id="maze-setup-title" className="title-sm center">
          Into the dark
        </h3>
        <p className="center">
          Your flashlight is failing. Somewhere in this maze are the keys to the only door out. Find them all, then find
          the door.
        </p>
        <fieldset className="maze-choices-group">
          <legend>Where will you wake up?</legend>
          <div className="maze-choices">
            {(Object.keys(SIZES) as SizeId[]).map((id) => (
              <label key={id} className={`maze-choice${size === id ? ' chosen' : ''}`}>
                <input type="radio" name="maze-size" value={id} checked={size === id} onChange={() => setSize(id)} />
                <span className="maze-choice-title display">{SIZES[id].title}</span>
                <span className="maze-choice-blurb">{SIZES[id].blurb}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="btn blood big" style={{ alignSelf: 'center' }} onClick={() => start()}>
          Enter the dark
        </button>
        <p className="muted small center">
          Move with the arrow keys or WASD (or the arrows on screen). Press toward a wall to turn your light. The faint
          green glints are keys.
        </p>
      </section>
    );
  }

  const cfg = SIZES[size];
  const status = hud.unlocked ? 'The door is open. Get out.' : `The door is locked. ${hud.total - hud.found} key${hud.total - hud.found === 1 ? '' : 's'} left.`;

  return (
    <div className="maze-layout">
      <div className="maze-hud" aria-live="polite">
        <span className="maze-keys" aria-label={`${hud.found} of ${hud.total} keys found`}>
          {Array.from({ length: hud.total }, (_, i) => (
            <span key={i} className={`key-slot${i < hud.found ? ' found' : ''}`} aria-hidden="true">
              🗝
            </span>
          ))}
        </span>
        <span className="maze-time" aria-label={`Time ${clock(hud.seconds)}`}>
          ⏳ {clock(hud.seconds)}
        </span>
        <span className={`maze-status${hud.unlocked ? ' open' : ''}`} data-testid="maze-status">
          {status}
        </span>
      </div>

      <div ref={wrapRef} className="maze-wrap">
        <div className="maze-frame">
          <canvas
            ref={canvasRef}
            className="maze-canvas"
            role="img"
            aria-label={`${cfg.title}, dark maze. ${hud.found} of ${hud.total} keys found. ${hud.unlocked ? 'The door is open.' : 'The door is locked.'}`}
            data-player={hud.cell}
          />
          {stage === 'over' && result ? (
            <div className={`maze-veil ${result.escaped ? 'win' : 'loss'}`} role="status">
              <h3 className="display">{result.escaped ? 'You escaped' : 'The dark keeps you'}</h3>
              <p>
                {result.escaped
                  ? `Out of ${cfg.title} in ${clock(result.seconds)}. For now.`
                  : `You stopped walking after ${clock(result.seconds)}. Something else didn't.`}
              </p>
              <div className="row" style={{ justifyContent: 'center' }}>
                <button type="button" className="btn blood" onClick={() => start()}>
                  New maze
                </button>
                <button type="button" className="btn" onClick={toSetup}>
                  Choose another maze
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {stage === 'playing' ? (
        <p className="maze-hint" data-testid="maze-hint">
          <span className="hint-keys">
            <kbd>↑</kbd>
            <kbd>↓</kbd>
            <kbd>←</kbd>
            <kbd>→</kbd> or <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> to move
          </span>
          <span className="hint-touch">Tap the arrows to move</span>
        </p>
      ) : null}

      <div className="dpad" aria-label="Move">
        {(
          [
            ['up', '▲', 'Move up'],
            ['left', '◀', 'Move left'],
            ['down', '▼', 'Move down'],
            ['right', '▶', 'Move right'],
          ] as const
        ).map(([dir, glyph, label]) => (
          <button
            key={dir}
            type="button"
            className={`btn dpad-${dir}`}
            aria-label={label}
            onPointerDown={press(dir)}
            onPointerUp={release(dir)}
            onPointerLeave={release(dir)}
            onPointerCancel={release(dir)}
            onClick={(e) => {
              // keyboard activation (Enter/Space on a focused button): one step
              if (e.detail === 0 && !pausedRef.current && stage === 'playing') inputRef.current.queued = dir;
            }}
          >
            {glyph}
          </button>
        ))}
      </div>

      <div className="row" style={{ justifyContent: 'center' }}>
        {stage === 'playing' ? (
          <button type="button" className="btn ghost small" onClick={giveUp}>
            🏳 Give up
          </button>
        ) : null}
        <button type="button" className="btn ghost small" onClick={toSetup}>
          ↺ Choose another maze
        </button>
      </div>
    </div>
  );
}
