/**
 * The house remembers (haunted-house R7): a small local memory of visits, results and scares.
 * Everything read from storage is validated; corrupt data becomes an empty memory.
 */
export type Outcome = 'win' | 'loss' | 'draw';

export interface HouseMemory {
  visits: number;
  scaresSurvived: number;
  /** The most recent finished game. */
  last: { game: string; outcome: Outcome } | null;
  /** Results per game id. */
  tally: Record<string, Record<Outcome, number>>;
}

const KEY = 'spook-e:house:v1';
const OUTCOMES: readonly Outcome[] = ['win', 'loss', 'draw'];
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_COUNT = 1_000_000;

export const EMPTY_MEMORY: HouseMemory = { visits: 0, scaresSurvived: 0, last: null, tally: {} };

function count(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(MAX_COUNT, Math.max(0, Math.floor(v))) : 0;
}

function isOutcome(v: unknown): v is Outcome {
  return typeof v === 'string' && (OUTCOMES as readonly string[]).includes(v);
}

function isGameId(v: unknown): v is string {
  return typeof v === 'string' && v.length <= 40 && ID.test(v);
}

export function parseMemory(raw: unknown): HouseMemory {
  try {
    if (!raw || typeof raw !== 'object') return { ...EMPTY_MEMORY, tally: {} };
    const o = raw as Record<string, unknown>;
    const lastRaw = o.last as Record<string, unknown> | null | undefined;
    const last =
      lastRaw && typeof lastRaw === 'object' && isGameId(lastRaw.game) && isOutcome(lastRaw.outcome)
        ? { game: lastRaw.game, outcome: lastRaw.outcome }
        : null;
    const tally: HouseMemory['tally'] = {};
    if (o.tally && typeof o.tally === 'object') {
      for (const [id, t] of Object.entries(o.tally as Record<string, unknown>).slice(0, 50)) {
        if (!isGameId(id) || !t || typeof t !== 'object') continue;
        const r = t as Record<string, unknown>;
        tally[id] = { win: count(r.win), loss: count(r.loss), draw: count(r.draw) };
      }
    }
    return { visits: count(o.visits), scaresSurvived: count(o.scaresSurvived), last, tally };
  } catch {
    return { ...EMPTY_MEMORY, tally: {} };
  }
}

export function recordVisit(m: HouseMemory): HouseMemory {
  return { ...m, visits: Math.min(MAX_COUNT, m.visits + 1) };
}

export function recordScare(m: HouseMemory): HouseMemory {
  return { ...m, scaresSurvived: Math.min(MAX_COUNT, m.scaresSurvived + 1) };
}

export function recordResult(m: HouseMemory, game: string, outcome: Outcome): HouseMemory {
  if (!isGameId(game) || !isOutcome(outcome)) return m;
  const t = m.tally[game] ?? { win: 0, loss: 0, draw: 0 };
  return {
    ...m,
    last: { game, outcome },
    tally: { ...m.tally, [game]: { ...t, [outcome]: Math.min(MAX_COUNT, t[outcome] + 1) } },
  };
}

const LINES: Record<string, Record<Outcome, string>> = {
  chess: {
    win: 'You came back. The spirit has not forgiven you for last time.',
    loss: 'You came back. Last time the spirit took your soul. It kept it.',
    draw: 'You came back. Your last game ended in a draw. It wants another.',
  },
  maze: {
    win: 'You escaped the cellar last time. The house has moved the walls.',
    loss: 'You never left the cellar last time. Something is still down there.',
    draw: 'The cellar remembers you.',
  },
};

/** One short line from the house, chosen from what it remembers. Never empty. */
export function greeting(m: HouseMemory): string {
  let line: string;
  if (m.last) line = LINES[m.last.game]?.[m.last.outcome] ?? 'You came back. The house remembers your last game.';
  else if (m.visits <= 1 && m.scaresSurvived === 0) line = 'Someone new. Sit, and stay a while.';
  else line = 'You came back.';
  if (m.scaresSurvived > 0) {
    line += ` ${m.scaresSurvived} ${m.scaresSurvived === 1 ? 'scare' : 'scares'} survived.`;
  }
  return line;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function local(): Store | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    return undefined;
  }
}

export function loadMemory(storage: Store | undefined = local()): HouseMemory {
  try {
    const text = storage?.getItem(KEY);
    return parseMemory(text ? JSON.parse(text) : null);
  } catch {
    return { ...EMPTY_MEMORY, tally: {} };
  }
}

export function saveMemory(m: HouseMemory, storage: Store | undefined = local()): HouseMemory {
  const valid = parseMemory(m);
  try {
    storage?.setItem(KEY, JSON.stringify(valid));
  } catch {
    // Storage blocked: the house remembers for this session only.
  }
  return valid;
}

export function forgetMemory(storage: Store | undefined = local()): HouseMemory {
  try {
    storage?.removeItem(KEY);
  } catch {
    // ignore
  }
  return { ...EMPTY_MEMORY, tally: {} };
}
