# Project structure

```
src/
  main.tsx, App.tsx          app entry and screen router (warning → menu → game / crypt / settings)
  config/                    brand.ts (name), scare.config.ts (all scare numbers live here)
  core/
    audio.ts                 shared AudioContext, unlocked by the warning-gate click
    settings.ts              load/validate/save user settings (localStorage)
    scare/                   scheduler, picker, file types, generated scares, overlay, director hook
    library/                 bundled manifest loader, IndexedDB upload store, bundled toggles
  games/
    types.ts                 the game contract (see game-contract.md)
    registry.ts              auto-discovers src/games/*/index.ts
    <game-id>/               one folder per game, self-contained
  screens/                   full-screen views (WarningGate, MainMenu, GameScreen, CryptScreen, Settings)
  components/                shared spooky UI pieces (Fog, buttons, modal)
  styles/theme.css           palette, fonts, fog, flicker, reduced-motion rules
public/scares/               bundled scare clips + generated manifest.json (git-ignored)
scripts/                     node helpers: manifest, credits check, new-game scaffold, smoke, submission check
.kiro/                       steering, specs, hooks, agents, settings (always committed)
```

- A game folder must not import from another game folder.
- `core/` must not import from `games/<id>/`; games talk to the app only through `GameProps`.
