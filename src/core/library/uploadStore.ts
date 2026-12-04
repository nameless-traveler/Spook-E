import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { titleFromName } from '../scare/fileTypes';

export interface UploadMeta {
  id: string;
  name: string;
  title: string;
  kind: 'video' | 'image';
  size: number;
  type: string;
  addedAt: number;
  audioName?: string;
}

export interface UploadBlobs {
  media: Blob;
  audio?: Blob;
}

interface CryptDB extends DBSchema {
  clips: { key: string; value: UploadMeta };
  blobs: { key: string; value: UploadBlobs };
}

const DB_NAME = 'spook-e';
let dbPromise: Promise<IDBPDatabase<CryptDB>> | null = null;

function db(): Promise<IDBPDatabase<CryptDB>> {
  if (!dbPromise) {
    dbPromise = openDB<CryptDB>(DB_NAME, 1, {
      upgrade(d) {
        if (!d.objectStoreNames.contains('clips')) d.createObjectStore('clips', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs');
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return `upload:${c.randomUUID()}`;
  return `upload:${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function validMeta(m: unknown): m is UploadMeta {
  if (!m || typeof m !== 'object') return false;
  const r = m as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    typeof r.name === 'string' &&
    typeof r.title === 'string' &&
    (r.kind === 'video' || r.kind === 'image') &&
    typeof r.size === 'number' &&
    typeof r.addedAt === 'number'
  );
}

/** All stored uploads, oldest first. Corrupt records are ignored. */
export async function listUploads(): Promise<UploadMeta[]> {
  const all = await (await db()).getAll('clips');
  return all.filter(validMeta).sort((a, b) => a.addedAt - b.addedAt);
}

export async function addUpload(
  file: Blob & { name: string },
  kind: 'video' | 'image',
  audio?: Blob & { name: string },
): Promise<UploadMeta> {
  const meta: UploadMeta = {
    id: newId(),
    name: file.name,
    title: titleFromName(file.name),
    kind,
    size: file.size + (audio?.size ?? 0),
    type: file.type,
    addedAt: Date.now(),
    audioName: audio?.name,
  };
  const d = await db();
  const tx = d.transaction(['clips', 'blobs'], 'readwrite');
  const blobs: UploadBlobs = { media: file };
  if (audio) blobs.audio = audio;
  await Promise.all([tx.objectStore('blobs').put(blobs, meta.id), tx.objectStore('clips').put(meta), tx.done]);
  return meta;
}

export async function removeUpload(id: string): Promise<void> {
  const d = await db();
  const tx = d.transaction(['clips', 'blobs'], 'readwrite');
  await Promise.all([tx.objectStore('clips').delete(id), tx.objectStore('blobs').delete(id), tx.done]);
}

export async function getUploadBlobs(id: string): Promise<UploadBlobs | undefined> {
  const rec = await (await db()).get('blobs', id);
  if (!rec || !(rec.media instanceof Blob)) return undefined;
  return rec;
}

/** Ask the browser not to evict the crypt under storage pressure. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export interface StorageInfo {
  usage: number;
  quota: number;
}

export async function storageInfo(): Promise<StorageInfo | null> {
  try {
    const est = await navigator.storage?.estimate?.();
    if (!est || !est.quota) return null;
    return { usage: est.usage ?? 0, quota: est.quota };
  } catch {
    return null;
  }
}

/** For tests: forget the cached connection. */
export function _resetDbForTests(): void {
  dbPromise = null;
}
