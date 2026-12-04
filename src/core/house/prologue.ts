/** The opening plays once per tab session (haunted-house R6). Storage errors never stop the app. */
const KEY = 'spook-e:prologue';

/** Full sequence and the reduced-motion version, in ms. */
export const PROLOGUE_MS = 6400;
export const PROLOGUE_CALM_MS = 1200;

type Store = Pick<Storage, 'getItem' | 'setItem'>;

function session(): Store | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
  } catch {
    return undefined;
  }
}

export function hasSeenPrologue(storage: Store | undefined = session()): boolean {
  try {
    return storage?.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function markPrologueSeen(storage: Store | undefined = session()): void {
  try {
    storage?.setItem(KEY, '1');
  } catch {
    // Blocked storage: the prologue simply plays again next time.
  }
}
