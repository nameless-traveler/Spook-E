# Requirements: Crypt of Clips (scare library)

### R1 Sources
1. Generated scares (built in code) SHALL always be available and MAY be switched off individually.
2. Bundled clips in `public/scares/` SHALL be listed in a manifest generated at dev/build time and MAY be switched off.
3. Supported media: video `.mp4 .m4v .webm .ogv .mov`; image `.png .jpg .jpeg .gif .webp .avif`.
   An image MAY be paired with an audio file of the same base name (`.mp3 .wav .ogg .oga .m4a .aac .opus .flac`);
   otherwise a generated scream plays with it.

### R2 Managing uploads
**User story:** As the creator, I want to add my own scares at any time without breaking anything.
1. The user SHALL be able to upload multiple files, import a whole folder, or drag and drop.
2. Uploads SHALL be stored in IndexedDB and survive reloads; the app SHALL request persistent storage.
3. Unsupported, unreadable or oversized (> 250 MB) files SHALL be skipped with a message naming them.
4. The user SHALL be able to preview any scare (at 75 % volume) and remove any upload.
5. The screen SHALL always show the total number of scares that can currently play.
6. IF storage is nearly full or a write fails THEN the user SHALL see a clear message and nothing else SHALL break.

### R3 Consistency
1. The displayed count SHALL equal the size of the pool the picker draws from.
2. Changes SHALL take effect for the next scare without a reload.
