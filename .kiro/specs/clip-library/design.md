# Design: Crypt of Clips

- `core/scare/fileTypes.ts` – pure `classifyName(name)` → `'video' | 'image' | 'audio' | null`, `baseName()`.
  Shared with `scripts/build-scare-manifest.mjs` (Node type stripping).
- `core/library/manifest.ts` – fetch + validate `${BASE_URL}scares/manifest.json`; invalid entries dropped.
- `core/library/uploadStore.ts` – `idb` database `spook-e` v1 with stores `clips` (metadata) and `blobs`
  (`{ media, audio? }`). API: `listUploads`, `addUploads(files, probe)`, `removeUpload`, `getMedia`.
  `planImport(files)` is pure: pairs images with audio, returns `{ accepted, skipped[] }`.
- `core/library/prefs.ts` – disabled ids (generated + bundled) in localStorage, validated.
- `core/library/ScareLibraryContext.tsx` – combines sources into `pool: ScareItem[]`, exposes actions.
- `screens/CryptScreen.tsx` – drop zone, file + folder pickers, sections per source, toggles, preview, delete, count.

Testing: `planImport` property test (never throws, accepted ⊆ supported), store round-trip on
fake-indexeddb, count == pool length.
