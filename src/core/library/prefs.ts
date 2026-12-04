const KEY = 'spook-e:disabled-scares:v1';

/** Ids of scares the player switched off. Anything malformed reads as "none disabled". */
export function parseDisabled(raw: unknown): Set<string> {
  if (!Array.isArray(raw)) return new Set();
  return new Set(raw.filter((x): x is string => typeof x === 'string' && x.length < 600));
}

export function loadDisabled(): Set<string> {
  try {
    const text = localStorage.getItem(KEY);
    return parseDisabled(text ? JSON.parse(text) : null);
  } catch {
    return new Set();
  }
}

export function saveDisabled(ids: ReadonlySet<string>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    // storage blocked: the toggle still applies for this session
  }
}
