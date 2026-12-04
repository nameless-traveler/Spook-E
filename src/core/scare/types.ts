export type ScareSource = 'generated' | 'bundled' | 'upload';

/** Where a clip's bytes come from: a URL (bundled) or an IndexedDB record (upload). */
export type MediaRef = { type: 'url'; url: string; audioUrl?: string } | { type: 'upload'; id: string };

interface BaseScare {
  /** Unique across all sources, e.g. "generated:lunge", "bundled:pale.mp4", "upload:abc". */
  id: string;
  title: string;
  source: ScareSource;
}

export interface GeneratedScare extends BaseScare {
  kind: 'generated';
  variant: string;
}

export interface MediaScare extends BaseScare {
  kind: 'video' | 'image';
  media: MediaRef;
  /** Image scares only: true when a same-named audio file comes with it. */
  hasAudio?: boolean;
}

export type ScareItem = GeneratedScare | MediaScare;

/** Playable URLs for a media scare. `release` frees object URLs when the scare ends. */
export interface ResolvedMedia {
  src: string;
  audioSrc?: string;
  release: () => void;
}

export type MediaResolver = (item: MediaScare) => Promise<ResolvedMedia>;
