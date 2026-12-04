/**
 * Collect files from a drop, including whole folders (Chrome, Edge, Firefox, Safari support
 * webkitGetAsEntry). Folder files get a webkitRelativePath-like `relativePath` for pairing.
 */
type NamedFile = File & { webkitRelativePath: string };

function withPath(file: File, path: string): NamedFile {
  try {
    Object.defineProperty(file, 'webkitRelativePath', { value: path, configurable: true });
  } catch {
    // read-only in some browsers; pairing then falls back to same-name matching without folders
  }
  return file as NamedFile;
}

function readAllEntries(dir: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = dir.createReader();
  const all: FileSystemEntry[] = [];
  return new Promise((resolve) => {
    const next = () =>
      reader.readEntries(
        (batch) => {
          if (batch.length === 0) resolve(all);
          else {
            all.push(...batch);
            next();
          }
        },
        () => resolve(all),
      );
    next();
  });
}

async function walk(entry: FileSystemEntry, out: NamedFile[], depth = 0): Promise<void> {
  if (depth > 8) return;
  if (entry.isFile) {
    const file = await new Promise<File | null>((res) => (entry as FileSystemFileEntry).file(res, () => res(null)));
    if (file) out.push(withPath(file, entry.fullPath.replace(/^\//, '')));
  } else if (entry.isDirectory) {
    for (const child of await readAllEntries(entry as FileSystemDirectoryEntry)) await walk(child, out, depth + 1);
  }
}

export async function filesFromDrop(dt: DataTransfer): Promise<File[]> {
  const items = dt.items ? Array.from(dt.items) : [];
  const entries = items
    .filter((i) => i.kind === 'file')
    .map((i) => (typeof i.webkitGetAsEntry === 'function' ? i.webkitGetAsEntry() : null));
  if (entries.length > 0 && entries.every((e) => e !== null)) {
    const out: NamedFile[] = [];
    for (const e of entries) await walk(e as FileSystemEntry, out);
    return out;
  }
  return Array.from(dt.files ?? []);
}
