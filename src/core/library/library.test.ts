import fc from 'fast-check';
import { planImport, type FileLike } from './planImport';
import { buildPool } from './pool';
import { parseManifest, scareUrl } from './manifest';
import { parseDisabled } from './prefs';
import { GENERATED_SCARES } from '../scare/generated/variants';
import { classifyName } from '../scare/fileTypes';

const nameArb = fc.tuple(
  fc.stringMatching(/^[a-zA-Z0-9 _-]{0,12}$/),
  fc.constantFrom('mp4', 'webm', 'mov', 'png', 'jpg', 'gif', 'mp3', 'wav', 'txt', 'pdf', 'exe', 'MP4', ''),
).map(([base, ext]) => (ext ? `${base}.${ext}` : base));

const fileArb: fc.Arbitrary<FileLike> = fc.record({
  name: nameArb,
  size: fc.oneof(fc.integer({ min: 0, max: 5_000_000 }), fc.constant(300 * 1024 * 1024)),
  type: fc.constantFrom('', 'video/mp4', 'image/png', 'audio/mpeg', 'text/plain', 'image/svg+xml'),
  webkitRelativePath: fc.option(fc.constantFrom('crypt/', 'crypt/sub/'), { nil: undefined }).map((p) => p),
}).map((f) => ({ ...f, webkitRelativePath: f.webkitRelativePath ? f.webkitRelativePath + f.name : undefined }));

describe('planImport', () => {
  it('never throws; every file is accepted, paired as audio, skipped, or a hidden file', () => {
    fc.assert(
      fc.property(fc.array(fileArb, { maxLength: 40 }), (files) => {
        const plan = planImport(files);
        const used = plan.accepted.length + plan.accepted.filter((a) => a.audio).length + plan.skipped.length;
        const hidden = files.filter((f) => f.name.startsWith('.')).length;
        expect(used + hidden).toBe(files.length);
        for (const a of plan.accepted) {
          expect(['video', 'image']).toContain(a.kind);
          expect(a.file.size).toBeGreaterThan(0);
          if (a.audio) expect(a.kind).toBe('image');
        }
      }),
    );
  });

  it('imports only the usable files from a messy folder and pairs sounds with images', () => {
    const plan = planImport([
      { name: 'ghoul.png', size: 10, type: 'image/png', webkitRelativePath: 'crypt/ghoul.png' },
      { name: 'ghoul.mp3', size: 10, type: 'audio/mpeg', webkitRelativePath: 'crypt/ghoul.mp3' },
      { name: 'lady.mp4', size: 10, type: 'video/mp4', webkitRelativePath: 'crypt/lady.mp4' },
      { name: 'notes.txt', size: 10, type: 'text/plain', webkitRelativePath: 'crypt/notes.txt' },
      { name: 'lonely.wav', size: 10, type: 'audio/wav', webkitRelativePath: 'crypt/lonely.wav' },
      { name: 'empty.mp4', size: 0, type: 'video/mp4', webkitRelativePath: 'crypt/empty.mp4' },
      { name: '.DS_Store', size: 10, type: '', webkitRelativePath: 'crypt/.DS_Store' },
    ]);
    expect(plan.accepted.map((a) => [a.file.name, a.audio?.name])).toEqual([
      ['ghoul.png', 'ghoul.mp3'],
      ['lady.mp4', undefined],
    ]);
    expect(plan.skipped.map((s) => s.name).sort()).toEqual(['crypt/empty.mp4', 'crypt/lonely.wav', 'crypt/notes.txt']);
  });
});

describe('pool', () => {
  it('count shown equals what the picker can draw from, and never includes disabled scares', () => {
    const bundledArb = fc.uniqueArray(fc.stringMatching(/^[a-z]{1,6}\.mp4$/), { maxLength: 8 });
    fc.assert(
      fc.property(bundledArb, fc.array(fc.boolean(), { maxLength: 30 }), (files, flags) => {
        const bundled = parseManifest({ clips: files.map((file) => ({ file })) }).map((c) => ({
          id: c.id,
          title: c.title,
          source: 'bundled' as const,
          kind: c.kind,
          media: { type: 'url' as const, url: scareUrl(c.file, '/') },
        }));
        const all = [...GENERATED_SCARES, ...bundled];
        const disabled = new Set(all.filter((_, i) => flags[i]).map((s) => s.id));
        const pool = buildPool(GENERATED_SCARES, bundled, [], disabled);
        expect(pool.length).toBe(all.length - disabled.size);
        for (const s of pool) expect(disabled.has(s.id)).toBe(false);
      }),
    );
  });
});

describe('manifest and prefs parsing', () => {
  it('drops anything unsafe or unsupported and never throws', () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        for (const c of parseManifest(raw)) {
          expect(['video', 'image']).toContain(classifyName(c.file));
          expect(c.file.split('/')).not.toContain('..');
        }
        expect(parseDisabled(raw)).toBeInstanceOf(Set);
      }),
    );
    expect(parseManifest({ clips: [{ file: '../secret.mp4' }, { file: 'ok.mp4' }, { file: 'x.txt' }] })).toHaveLength(1);
  });

  it('builds URLs under the Pages base path', () => {
    expect(scareUrl('my clip.mp4', '/Spook-E/')).toBe('/Spook-E/scares/my%20clip.mp4');
  });
});
