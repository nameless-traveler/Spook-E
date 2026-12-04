// @vitest-environment node
// Node's native Blob/File survive structuredClone like a browser's do; jsdom's do not.
import 'fake-indexeddb/auto';
import { uploadToScare } from './pool';
import { importFiles } from './importFiles';
import { _resetDbForTests, addUpload, getUploadBlobs, listUploads, removeUpload } from './uploadStore';


describe('upload store (IndexedDB)', () => {
  beforeEach(async () => {
    _resetDbForTests();
    for (const u of await listUploads()) await removeUpload(u.id);
  });

  function file(name: string, type: string, text = 'x') {
    return new File([text], name, { type });
  }

  it('adds, lists, reads back and removes uploads', async () => {
    const a = await addUpload(file('pale.mp4', 'video/mp4'), 'video');
    const b = await addUpload(file('ghoul.png', 'image/png'), 'image', file('ghoul.mp3', 'audio/mpeg'));
    const list = await listUploads();
    expect(list.map((u) => u.id)).toEqual([a.id, b.id]);
    expect(list[1].audioName).toBe('ghoul.mp3');
    const blobs = await getUploadBlobs(b.id);
    expect(blobs?.media).toBeInstanceOf(Blob);
    expect(blobs?.audio).toBeInstanceOf(Blob);
    expect(uploadToScare(list[1])).toMatchObject({ kind: 'image', hasAudio: true, media: { type: 'upload', id: b.id } });
    await removeUpload(a.id);
    expect((await listUploads()).map((u) => u.id)).toEqual([b.id]);
    expect(await getUploadBlobs(a.id)).toBeUndefined();
  });

  it('importFiles keeps going when one file fails to decode or save', async () => {
    const files = [file('good.mp4', 'video/mp4'), file('broken.mp4', 'video/mp4'), file('readme.txt', 'text/plain'), file('fine.webm', 'video/webm')];
    const result = await importFiles(files, async (f) => (f as File).name !== 'broken.mp4');
    expect(result.added.map((u) => u.name)).toEqual(['good.mp4', 'fine.webm']);
    expect(result.skipped.map((s) => s.name).sort()).toEqual(['broken.mp4', 'readme.txt']);
    expect(await listUploads()).toHaveLength(2);
  });

  it('stops storing after a quota error but reports every file', async () => {
    let calls = 0;
    const store = async () => {
      calls++;
      throw new DOMException('full', 'QuotaExceededError');
    };
    const result = await importFiles([file('a.mp4', 'video/mp4'), file('b.mp4', 'video/mp4')], async () => true, store);
    expect(calls).toBe(1);
    expect(result.skipped.every((s) => s.reason.includes('full'))).toBe(true);
    expect(result.skipped).toHaveLength(2);
  });
});
