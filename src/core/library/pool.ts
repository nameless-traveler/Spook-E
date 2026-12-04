import type { MediaScare, ScareItem } from '../scare/types';
import type { UploadMeta } from './uploadStore';

export function uploadToScare(u: UploadMeta): MediaScare {
  return {
    id: u.id,
    title: u.title,
    source: 'upload',
    kind: u.kind,
    hasAudio: u.kind === 'image' ? Boolean(u.audioName) : undefined,
    media: { type: 'upload', id: u.id },
  };
}

/**
 * The scares that can actually play right now. The number shown as "N scares lurking"
 * is always pool.length, so what you see is what can strike.
 */
export function buildPool(
  generated: readonly ScareItem[],
  bundled: readonly ScareItem[],
  uploads: readonly ScareItem[],
  disabled: ReadonlySet<string>,
): ScareItem[] {
  const seen = new Set<string>();
  const out: ScareItem[] = [];
  for (const item of [...generated, ...bundled, ...uploads]) {
    if (disabled.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}
