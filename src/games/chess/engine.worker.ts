/// <reference lib="webworker" />
import { chooseMove, type Level } from './engine';

interface Request {
  id: number;
  fen: string;
  level: Level;
}

self.onmessage = (e: MessageEvent<Request>) => {
  const { id, fen, level } = e.data;
  let move: ReturnType<typeof chooseMove>;
  try {
    move = chooseMove(fen, level);
  } catch {
    move = null;
  }
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, move });
};
