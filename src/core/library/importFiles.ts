import { planImport, type SkippedFile } from './planImport';
import type { Probe } from './probe';
import { addUpload, type UploadMeta } from './uploadStore';

export interface ImportResult {
  added: UploadMeta[];
  skipped: SkippedFile[];
}

type NamedBlob = Blob & { name: string; webkitRelativePath?: string };

function isQuotaError(err: unknown): boolean {
  return err instanceof DOMException && (err.name === 'QuotaExceededError' || err.code === 22);
}

/** Plan, probe and store files one by one. One bad file never stops the others. */
export async function importFiles(
  files: readonly NamedBlob[],
  probe: Probe,
  store: typeof addUpload = addUpload,
): Promise<ImportResult> {
  const plan = planImport(files);
  const added: UploadMeta[] = [];
  const skipped = [...plan.skipped];
  let full = false;
  for (const clip of plan.accepted) {
    const name = clip.file.webkitRelativePath || clip.file.name;
    if (full) {
      skipped.push({ name, reason: 'the crypt is full (browser storage limit)' });
      continue;
    }
    let ok: boolean;
    try {
      ok = await probe(clip.file, clip.kind);
    } catch {
      ok = false;
    }
    if (!ok) {
      skipped.push({ name, reason: "couldn't be played by this browser" });
      continue;
    }
    try {
      added.push(await store(clip.file, clip.kind, clip.audio));
    } catch (err) {
      if (isQuotaError(err)) {
        full = true;
        skipped.push({ name, reason: 'the crypt is full (browser storage limit)' });
      } else {
        skipped.push({ name, reason: 'could not be saved' });
      }
    }
  }
  return { added, skipped };
}
