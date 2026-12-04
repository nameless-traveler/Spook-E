import { classifyName, titleFromName } from '../scare/fileTypes';
import type { MediaScare } from '../scare/types';

export interface BundledClip {
  id: string;
  title: string;
  kind: 'video' | 'image';
  /** Path relative to public/scares/, forward slashes. */
  file: string;
  audioFile?: string;
}

function safePath(p: unknown): p is string {
  return typeof p === 'string' && p.length > 0 && p.length < 512 && !p.split('/').includes('..') && !p.startsWith('/');
}

/** Validate manifest.json. Bad entries are dropped, never thrown. */
export function parseManifest(raw: unknown): BundledClip[] {
  const clips = raw && typeof raw === 'object' ? (raw as { clips?: unknown }).clips : undefined;
  if (!Array.isArray(clips)) return [];
  const seen = new Set<string>();
  const out: BundledClip[] = [];
  for (const c of clips) {
    if (!c || typeof c !== 'object') continue;
    const r = c as Record<string, unknown>;
    if (!safePath(r.file)) continue;
    const kind = classifyName(r.file);
    if (kind !== 'video' && kind !== 'image') continue;
    const id = `bundled:${r.file}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const clip: BundledClip = {
      id,
      title: typeof r.title === 'string' && r.title.trim() ? r.title.slice(0, 80) : titleFromName(r.file),
      kind,
      file: r.file,
    };
    if (kind === 'image' && safePath(r.audioFile) && classifyName(r.audioFile) === 'audio') clip.audioFile = r.audioFile;
    out.push(clip);
  }
  return out;
}

export function scareUrl(file: string, base: string = import.meta.env.BASE_URL): string {
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}scares/${file.split('/').map(encodeURIComponent).join('/')}`;
}

export function bundledToScare(clip: BundledClip, base?: string): MediaScare {
  return {
    id: clip.id,
    title: clip.title,
    source: 'bundled',
    kind: clip.kind,
    hasAudio: clip.kind === 'image' ? Boolean(clip.audioFile) : undefined,
    media: {
      type: 'url',
      url: scareUrl(clip.file, base),
      audioUrl: clip.audioFile ? scareUrl(clip.audioFile, base) : undefined,
    },
  };
}

/** Fetch the bundled manifest. A missing or broken manifest just means "no bundled clips". */
export async function loadManifest(
  fetchFn: typeof fetch = fetch,
  base: string = import.meta.env.BASE_URL,
): Promise<BundledClip[]> {
  try {
    const res = await fetchFn(scareUrl('manifest.json', base), { cache: 'no-cache' });
    if (!res.ok) return [];
    return parseManifest(await res.json());
  } catch {
    return [];
  }
}
