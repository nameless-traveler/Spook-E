import { chooseMove, type EngineMove, type Level } from './engine';

export interface EngineClient {
  request(fen: string, level: Level): Promise<EngineMove | null>;
  dispose(): void;
}

interface Pending {
  fen: string;
  level: Level;
  resolve: (m: EngineMove | null) => void;
}

function onMainThread(fen: string, level: Level): Promise<EngineMove | null> {
  return new Promise((resolve) => {
    setTimeout(() => {
      try {
        resolve(chooseMove(fen, level));
      } catch {
        resolve(null);
      }
    }, 0);
  });
}

/** Runs the engine in a Web Worker; falls back to the main thread if workers are unavailable or crash. */
export function createEngineClient(): EngineClient {
  let worker: Worker | null = null;
  try {
    if (typeof Worker !== 'undefined') {
      worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
    }
  } catch {
    worker = null;
  }

  let nextId = 1;
  const pending = new Map<number, Pending>();

  if (worker) {
    worker.onmessage = (e: MessageEvent<{ id: number; move: EngineMove | null }>) => {
      const p = pending.get(e.data.id);
      pending.delete(e.data.id);
      p?.resolve(e.data.move);
    };
    worker.onerror = () => {
      worker?.terminate();
      worker = null;
      for (const [id, p] of pending) {
        pending.delete(id);
        void onMainThread(p.fen, p.level).then(p.resolve);
      }
    };
  }

  return {
    request(fen, level) {
      if (!worker) return onMainThread(fen, level);
      const id = nextId++;
      return new Promise((resolve) => {
        pending.set(id, { fen, level, resolve });
        try {
          worker!.postMessage({ id, fen, level });
        } catch {
          pending.delete(id);
          void onMainThread(fen, level).then(resolve);
        }
      });
    },
    dispose() {
      worker?.terminate();
      worker = null;
      pending.clear();
    },
  };
}
