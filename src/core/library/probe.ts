/** Check in the browser that a file really decodes before it goes into the crypt. */
export type Probe = (file: Blob, kind: 'video' | 'image') => Promise<boolean>;

const PROBE_TIMEOUT_MS = 8000;

export const browserProbe: Probe = (file, kind) =>
  new Promise((resolve) => {
    let url = '';
    try {
      url = URL.createObjectURL(file);
    } catch {
      resolve(false);
      return;
    }
    let settled = false;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(ok);
    };
    const timer = window.setTimeout(() => done(false), PROBE_TIMEOUT_MS);
    if (kind === 'image') {
      const img = new Image();
      img.onload = () => done(img.naturalWidth > 0);
      img.onerror = () => done(false);
      img.src = url;
    } else {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.muted = true;
      v.onloadedmetadata = () => done(true);
      v.onerror = () => done(false);
      v.src = url;
    }
  });
