# Credits

Everything Spook-E ships is original work or used under a licence that allows redistribution.
The `scare-clip-added` Kiro hook warns when a file in `public/scares/` is not listed here.

## Bundled scare clips (`public/scares/`)

| File | Source | Licence |
| --- | --- | --- |
| `signal-lost.mp4` | Original. Generated with ffmpeg by `scripts/make-signal-lost.sh` (synthetic static, synthesised screech, text set in DejaVu Sans Bold). | MIT (this repository) |

## Built-in scares

The four built-in scares (The Lunge, Red Eyes, Static Ghoul, Behind You) are drawn on a canvas
and their screams are synthesised with the Web Audio API at runtime, by code in
`src/core/scare/generated/`. No image or audio files are involved. MIT (this repository).

## Logo

`public/logo.svg` and `public/favicon.svg` (the ghost) are original hand-written SVG made for this
project. MIT (this repository).

## Fonts

| Font | Use | Licence |
| --- | --- | --- |
| [Creepster](https://fonts.google.com/specimen/Creepster) by Sideshow, via `@fontsource/creepster` | Headings | SIL Open Font License 1.1 |
| DejaVu Sans Bold | Text rendered into `signal-lost.mp4` | Bitstream Vera / DejaVu licence (free to redistribute) |

Chess pieces are Unicode symbols drawn with the visitor's own system font.

## Libraries

See the "Built with" section of the README.
