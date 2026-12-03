/**
 * File classification shared by the app and scripts/build-scare-manifest.mjs.
 * Keep this file dependency-free and erasable-syntax only (Node strips the types).
 */

export type MediaKind = 'video' | 'image' | 'audio';

export const VIDEO_EXTENSIONS: readonly string[] = ['mp4', 'm4v', 'webm', 'ogv', 'mov'];
export const IMAGE_EXTENSIONS: readonly string[] = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif'];
export const AUDIO_EXTENSIONS: readonly string[] = ['mp3', 'wav', 'ogg', 'oga', 'm4a', 'aac', 'opus', 'flac'];

/** Lower-case extension without the dot, or '' when there is none. */
export function extensionOf(name: string): string {
  const file = String(name).split(/[\\/]/).pop() ?? '';
  const dot = file.lastIndexOf('.');
  if (dot <= 0 || dot === file.length - 1) return '';
  return file.slice(dot + 1).toLowerCase();
}

/** File name without folders and without the last extension. */
export function baseName(name: string): string {
  const file = String(name).split(/[\\/]/).pop() ?? '';
  const dot = file.lastIndexOf('.');
  return dot > 0 ? file.slice(0, dot) : file;
}

/** Classify by file name. Never throws; unknown or hidden files return null. */
export function classifyName(name: string): MediaKind | null {
  const file = String(name).split(/[\\/]/).pop() ?? '';
  if (file.startsWith('.')) return null;
  const ext = extensionOf(file);
  if (VIDEO_EXTENSIONS.includes(ext)) return 'video';
  if (IMAGE_EXTENSIONS.includes(ext)) return 'image';
  if (AUDIO_EXTENSIONS.includes(ext)) return 'audio';
  return null;
}

/** Turn a file name into a readable title: "pale_lady-02.mp4" -> "Pale Lady 02". */
export function titleFromName(name: string): string {
  const words = baseName(name)
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'Nameless Horror';
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}
