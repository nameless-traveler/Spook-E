# Spooky design language

The Costume Contest is judged on a haunting, polished, *functional* interface. Spooky elements
should support the function (e.g. legal moves glow like will-o'-wisps, the clip count is "scares lurking").

- **Palette (CSS variables in `theme.css`):** void `#07060a`, crypt `#14111a`, bone `#e8e2d0`,
  blood `#b3001b`, ember `#ff4d3d`, wisp `#8fffd0`, fog `rgba(200,200,220,.06)`.
  Candle light: `--candle #ffb45a`, `--candle-soft rgba(255,170,80,.14)`; wood `--wood #2a1810`,
  brass `--brass #b08a4a`. Candlelight is the one warm light source of the house; wisp green is
  the supernatural accent, blood red is danger.
- **Type:** the wordmark and titles in Creepster (`@fontsource/creepster`), body in a serif stack
  (`'Iowan Old Style', Georgia, serif`). Never use Creepster for long text.
- **The house is the interface:** every screen sits inside a room (`HauntedRoom`): the parlour
  (damask wallpaper, wainscot, candles, a portrait whose eyes follow the pointer, a doorway),
  the cellar (cold stone) and the crypt (low candles). Room art is original CSS/inline SVG,
  decorative (`aria-hidden`, `pointer-events: none`), and animates only `transform`/`opacity`.
- **Atmosphere:** candle flicker, faint fog and grain, vignette, occasional title flicker.
  All ambient motion is disabled under `prefers-reduced-motion: reduce` (scares still play, but
  without strobe flashes).
- **Voice:** short, eerie copy. "Your soul is forfeit", "The spirits ponder…", "13 scares lurking".
  Keep instructions plain enough to be understood on first read.
- **Accessibility:** every control is a real `<button>`/`<input>`, visible focus ring (wisp glow),
  contrast ≥ 4.5:1 for body text, layouts work down to 360 px wide.
- **Chess set:** bone-white vs blood-red pieces on an antique inlaid board in a mahogany frame,
  wisp glow for legal targets, ember ring for check. The board is set into a thick table and lit
  from one candle. The opponent is never seen; only its moves and a faint green light betray it.
