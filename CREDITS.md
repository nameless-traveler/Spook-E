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

## The house (room art, the spirit, omens, prologue)

The parlour (damask wallpaper, wainscot, candles, the rainy window and the figure that appears
behind it, the portrait of "the first owner", the doorway), the cellar and crypt walls, the
antique chess table, its candlelight and the opponent's faint green light, the Watcher, the
possessed piece and the opening doors are all original CSS and inline SVG written for this
project, in `src/components/`, `src/styles/room.css`, `src/styles/prologue.css` and
`src/games/chess/`. The clock tick in the prologue is synthesised with the Web Audio API.
No image, video or audio files are involved. MIT (this repository).

## README media

`docs/media/hero.png`, `docs/media/gameplay.gif` and `docs/media/scare.png` are screenshots and a
screen recording of this app, made by `scripts/capture-media.mjs`. MIT (this repository).

## Fonts

| Font | Use | Licence |
| --- | --- | --- |
| [Creepster](https://fonts.google.com/specimen/Creepster) by Sideshow, via `@fontsource/creepster` | Headings | SIL Open Font License 1.1 |
| DejaVu Sans Bold | Text rendered into `signal-lost.mp4` | Bitstream Vera / DejaVu licence (free to redistribute) |

Chess pieces are Unicode symbols drawn with the visitor's own system font.

## Libraries

See the "Built with" section of the README.
