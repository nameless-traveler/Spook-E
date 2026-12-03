# Spooky design language

The Costume Contest is judged on a haunting, polished, *functional* interface. Spooky elements
should support the function (e.g. legal moves glow like will-o'-wisps, the clip count is "scares lurking").

- **Palette (CSS variables in `theme.css`):** void `#07060a`, crypt `#14111a`, bone `#e8e2d0`,
  blood `#b3001b`, ember `#ff4d3d`, wisp `#8fffd0`, fog `rgba(200,200,220,.06)`.
- **Type:** headings in Creepster (`@fontsource/creepster`), body in a serif stack
  (`'Iowan Old Style', Georgia, serif`). Never use Creepster for long text.
- **Atmosphere:** drifting fog layers, faint film grain, vignette, occasional title flicker.
  All ambient motion is disabled under `prefers-reduced-motion: reduce` (scares still play, but
  without strobe flashes).
- **Voice:** short, eerie copy. "Your soul is forfeit", "The spirits ponder…", "13 scares lurking".
  Keep instructions plain enough to be understood on first read.
- **Accessibility:** every control is a real `<button>`/`<input>`, visible focus ring (wisp glow),
  contrast ≥ 4.5:1 for body text, layouts work down to 360 px wide.
- **Chess set:** bone-white vs blood-red pieces, dark stone squares, wisp glow for legal targets,
  ember ring for check.
