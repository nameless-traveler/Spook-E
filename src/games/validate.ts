import { GAME_OMEN_KINDS, SCENES, type GameMeta, type GameModule, type Scene } from './types';

export type ValidationResult = { ok: true; game: GameModule } | { ok: false; reason: string };

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Folder name from a glob key like "./chess/index.ts". */
export function folderFromPath(path: string): string {
  const parts = path.split('/').filter((p) => p && p !== '.');
  return parts.length >= 2 ? parts[parts.length - 2] : '';
}

/** Check an imported module against the game contract. Never throws. */
export function validateGameModule(mod: unknown, path: string): ValidationResult {
  try {
    if (!mod || typeof mod !== 'object') return { ok: false, reason: 'module is empty' };
    const m = mod as Record<string, unknown>;
    const meta = m.meta as Record<string, unknown> | undefined;
    if (!meta || typeof meta !== 'object') return { ok: false, reason: 'missing `meta` export' };
    for (const key of ['id', 'title', 'description', 'icon'] as const) {
      if (typeof meta[key] !== 'string' || !(meta[key] as string).trim()) {
        return { ok: false, reason: `meta.${key} must be a non-empty string` };
      }
    }
    const id = meta.id as string;
    if (!ID_PATTERN.test(id)) return { ok: false, reason: `meta.id "${id}" must be kebab-case` };
    const folder = folderFromPath(path);
    if (folder && folder !== id) return { ok: false, reason: `meta.id "${id}" must match folder "${folder}"` };
    if (meta.order !== undefined && (typeof meta.order !== 'number' || !Number.isFinite(meta.order))) {
      return { ok: false, reason: 'meta.order must be a number' };
    }
    const C = m.Component;
    const isComponent = typeof C === 'function' || (typeof C === 'object' && C !== null && '$$typeof' in C);
    if (!isComponent) return { ok: false, reason: 'missing `Component` export' };
    const clean = { ...(meta as unknown as GameMeta) };
    // Optional fields: normalise, never reject.
    clean.scene = SCENES.includes(meta.scene as Scene) ? (meta.scene as Scene) : 'parlour';
    clean.omens = Array.isArray(meta.omens)
      ? GAME_OMEN_KINDS.filter((k) => (meta.omens as unknown[]).includes(k))
      : [];
    return { ok: true, game: { meta: clean, Component: C as GameModule['Component'] } };
  } catch (err) {
    return { ok: false, reason: `validation crashed: ${String(err)}` };
  }
}

/** Validate many modules, drop invalid ones and duplicate ids, sort for the menu. */
export function buildRegistry(
  modules: Record<string, unknown>,
  warn: (msg: string) => void = (msg) => console.warn(msg),
): GameModule[] {
  const seen = new Set<string>();
  const games: GameModule[] = [];
  for (const path of Object.keys(modules).sort()) {
    const result = validateGameModule(modules[path], path);
    if (!result.ok) {
      warn(`[Spook-E] Skipping game at ${path}: ${result.reason}`);
      continue;
    }
    if (seen.has(result.game.meta.id)) {
      warn(`[Spook-E] Skipping duplicate game id "${result.game.meta.id}" at ${path}`);
      continue;
    }
    seen.add(result.game.meta.id);
    games.push(result.game);
  }
  return games.sort(
    (a, b) => (a.meta.order ?? 100) - (b.meta.order ?? 100) || a.meta.title.localeCompare(b.meta.title),
  );
}
