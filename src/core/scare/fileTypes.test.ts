import fc from 'fast-check';
import { classifyName, extensionOf, titleFromName, baseName } from './fileTypes';

describe('fileTypes', () => {
  it('classifies known media by extension, case-insensitively', () => {
    expect(classifyName('Pale Lady.MP4')).toBe('video');
    expect(classifyName('crawl.webm')).toBe('video');
    expect(classifyName('ghoul.jpeg')).toBe('image');
    expect(classifyName('ghoul.mp3')).toBe('audio');
    expect(classifyName('notes.txt')).toBeNull();
    expect(classifyName('.DS_Store')).toBeNull();
    expect(classifyName('folder/sub/face.png')).toBe('image');
    expect(classifyName('noextension')).toBeNull();
  });

  it('never throws and only returns a known kind or null, for any name', () => {
    fc.assert(
      fc.property(fc.string(), (name) => {
        const kind = classifyName(name);
        expect([null, 'video', 'image', 'audio']).toContain(kind);
        expect(typeof extensionOf(name)).toBe('string');
        expect(typeof baseName(name)).toBe('string');
        expect(titleFromName(name).length).toBeGreaterThan(0);
      }),
    );
  });

  it('makes readable titles', () => {
    expect(titleFromName('pale_lady-02.mp4')).toBe('Pale Lady 02');
    expect(titleFromName('___.mp4')).toBe('Nameless Horror');
  });
});
