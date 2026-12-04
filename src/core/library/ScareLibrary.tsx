import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GENERATED_SCARES } from '../scare/generated/variants';
import type { MediaResolver, MediaScare, ScareItem } from '../scare/types';
import { importFiles, type ImportResult } from './importFiles';
import { bundledToScare, loadManifest } from './manifest';
import { buildPool, uploadToScare } from './pool';
import { loadDisabled, saveDisabled } from './prefs';
import { browserProbe, type Probe } from './probe';
import {
  getUploadBlobs,
  listUploads,
  removeUpload,
  requestPersistence,
  storageInfo,
  type StorageInfo,
  type UploadMeta,
} from './uploadStore';

export interface ScareLibrary {
  ready: boolean;
  generated: readonly ScareItem[];
  bundled: readonly MediaScare[];
  uploads: readonly MediaScare[];
  uploadMeta: ReadonlyMap<string, UploadMeta>;
  /** What can strike right now. Its length is the "scares lurking" count. */
  pool: readonly ScareItem[];
  isEnabled: (id: string) => boolean;
  setEnabled: (id: string, on: boolean) => void;
  importFiles: (files: readonly (Blob & { name: string })[]) => Promise<ImportResult>;
  remove: (id: string) => Promise<void>;
  resolveMedia: MediaResolver;
  storage: StorageInfo | null;
  /** Set when IndexedDB is unavailable (e.g. some private windows). */
  uploadsError: string | null;
}

const Ctx = createContext<ScareLibrary | null>(null);

export function useScareLibrary(): ScareLibrary {
  const lib = useContext(Ctx);
  if (!lib) throw new Error('useScareLibrary must be used inside <ScareLibraryProvider>');
  return lib;
}

export const resolveMediaFor: MediaResolver = async (item) => {
  if (item.media.type === 'url') {
    return { src: item.media.url, audioSrc: item.media.audioUrl, release: () => {} };
  }
  const blobs = await getUploadBlobs(item.media.id);
  if (!blobs) throw new Error('upload missing');
  const src = URL.createObjectURL(blobs.media);
  const audioSrc = blobs.audio ? URL.createObjectURL(blobs.audio) : undefined;
  return {
    src,
    audioSrc,
    release: () => {
      URL.revokeObjectURL(src);
      if (audioSrc) URL.revokeObjectURL(audioSrc);
    },
  };
};

export function ScareLibraryProvider({ children, probe = browserProbe }: { children: ReactNode; probe?: Probe }) {
  const [bundled, setBundled] = useState<MediaScare[]>([]);
  const [uploadList, setUploadList] = useState<UploadMeta[]>([]);
  const [disabled, setDisabled] = useState<Set<string>>(() => loadDisabled());
  const [ready, setReady] = useState(false);
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const [uploadsError, setUploadsError] = useState<string | null>(null);

  const refreshUploads = useCallback(async () => {
    try {
      setUploadList(await listUploads());
      setUploadsError(null);
    } catch {
      setUploadsError('This browser is not letting Spook-E store clips (private window?). Built-in and bundled scares still work.');
    }
    setStorage(await storageInfo());
  }, []);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      loadManifest().then((clips) => alive && setBundled(clips.map((c) => bundledToScare(c)))),
      refreshUploads(),
    ]).finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [refreshUploads]);

  const uploads = useMemo(() => uploadList.map(uploadToScare), [uploadList]);
  const uploadMeta = useMemo(() => new Map(uploadList.map((u) => [u.id, u])), [uploadList]);
  const pool = useMemo(() => buildPool(GENERATED_SCARES, bundled, uploads, disabled), [bundled, uploads, disabled]);

  const setEnabled = useCallback((id: string, on: boolean) => {
    setDisabled((prev) => {
      const next = new Set(prev);
      if (on) next.delete(id);
      else next.add(id);
      saveDisabled(next);
      return next;
    });
  }, []);

  const doImport = useCallback(
    async (files: readonly (Blob & { name: string })[]) => {
      void requestPersistence();
      const result = await importFiles(files, probe);
      await refreshUploads();
      return result;
    },
    [probe, refreshUploads],
  );

  const remove = useCallback(
    async (id: string) => {
      await removeUpload(id);
      setDisabled((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        saveDisabled(next);
        return next;
      });
      await refreshUploads();
    },
    [refreshUploads],
  );

  const value = useMemo<ScareLibrary>(
    () => ({
      ready,
      generated: GENERATED_SCARES,
      bundled,
      uploads,
      uploadMeta,
      pool,
      isEnabled: (id) => !disabled.has(id),
      setEnabled,
      importFiles: doImport,
      remove,
      resolveMedia: resolveMediaFor,
      storage,
      uploadsError,
    }),
    [ready, bundled, uploads, uploadMeta, pool, disabled, setEnabled, doImport, remove, storage, uploadsError],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
