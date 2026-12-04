# Product: Spook-E

Spook-E is a small collection of light browser games (Haunted Chess and Flashlight Maze so far) that is
haunted. While you play, full-screen jump scares strike at random, unpredictable moments.
When a scare ends, the game resumes exactly where it was.

- Hackathon: Kiroween 2026, category **Costume Contest** ("a haunting user interface that's
  polished and unforgettable"). Design quality is judged as heavily as function.
- Audience: anyone who wants a quick game with a thrill: friends daring each other, streamers,
  Halloween parties. A player does not need to know chess (Flashlight Maze needs no chess at all).
- Judges must be able to open a public URL and play with nothing to install.
- Name "Spook-E" is a working title. Keep it in one place (`src/config/brand.ts`) so it can change.

## Non-negotiables

1. Scares are unpredictable: random gaps, no fixed interval, never in the first 15 s of a round.
2. Scares always play at 75 % of the app's maximum output, whatever the game volume slider says.
3. The scare library can never be "empty": built-in generated scares always exist as a fallback.
4. Adding a clip or a game must never break anything that already works.
5. A content warning appears before anything can play.
6. Everything shipped must be ours or properly licensed and credited in `CREDITS.md`.
