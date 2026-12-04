import { MAX_UPLOAD_BYTES } from '../../config/scare.config';
import { baseName, classifyName, type MediaKind } from '../scare/fileTypes';

/** The parts of a File we need; plain objects work in tests. */
export interface FileLike {
  name: string;
  size: number;
  type: string;
  webkitRelativePath?: string;
}

export interface PlannedClip<F extends FileLike> {
  file: F;
  kind: 'video' | 'image';
  audio?: F;
}

export interface SkippedFile {
  name: string;
  reason: string;
}

export interface ImportPlan<F extends FileLike> {
  accepted: PlannedClip<F>[];
  skipped: SkippedFile[];
}

function displayName(f: FileLike): string {
  return f.webkitRelativePath || f.name;
}

function kindOf(f: FileLike): MediaKind | null {
  const byName = classifyName(f.name);
  if (byName) return byName;
  const t = typeof f.type === 'string' ? f.type : '';
  if (t.startsWith('video/')) return 'video';
  if (t.startsWith('image/') && t !== 'image/svg+xml') return 'image';
  if (t.startsWith('audio/')) return 'audio';
  return null;
}

function folderOf(f: FileLike): string {
  const path = f.webkitRelativePath || '';
  const i = path.lastIndexOf('/');
  return i >= 0 ? path.slice(0, i + 1) : '';
}

/**
 * Decide which picked/dropped files become scares. Pure and total: never throws.
 * - videos and images are accepted (images grab a same-named audio file from the same folder)
 * - everything else is skipped with a human-readable reason
 */
export function planImport<F extends FileLike>(files: readonly F[], maxBytes = MAX_UPLOAD_BYTES): ImportPlan<F> {
  const accepted: PlannedClip<F>[] = [];
  const skipped: SkippedFile[] = [];
  const audioByKey = new Map<string, F>();
  const usedAudio = new Set<F>();

  const valid: { f: F; kind: MediaKind }[] = [];
  for (const f of files) {
    if (!f || typeof f.name !== 'string') continue;
    const name = displayName(f);
    if (f.name.startsWith('.')) continue; // hidden files from folder imports (.DS_Store etc.)
    const kind = kindOf(f);
    if (!kind) {
      skipped.push({ name, reason: 'not a video or image' });
      continue;
    }
    if (!Number.isFinite(f.size) || f.size <= 0) {
      skipped.push({ name, reason: 'file is empty' });
      continue;
    }
    if (f.size > maxBytes) {
      skipped.push({ name, reason: `larger than ${Math.round(maxBytes / 1024 / 1024)} MB` });
      continue;
    }
    if (kind === 'audio') {
      const key = folderOf(f) + baseName(f.name).toLowerCase();
      if (!audioByKey.has(key)) audioByKey.set(key, f);
      continue;
    }
    valid.push({ f, kind });
  }

  for (const { f, kind } of valid) {
    const clip: PlannedClip<F> = { file: f, kind: kind as 'video' | 'image' };
    if (kind === 'image') {
      const audio = audioByKey.get(folderOf(f) + baseName(f.name).toLowerCase());
      if (audio) {
        clip.audio = audio;
        usedAudio.add(audio);
      }
    }
    accepted.push(clip);
  }

  for (const audio of audioByKey.values()) {
    if (!usedAudio.has(audio)) {
      skipped.push({ name: displayName(audio), reason: 'sound needs an image with the same name' });
    }
  }
  return { accepted, skipped };
}
