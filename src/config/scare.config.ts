/**
 * Every scare number lives here. See .kiro/steering/scare-rules.md.
 */

/** Scares always play at 75 % of the app's maximum output, independent of the game volume. */
export const SCARE_VOLUME = 0.75;

/** No scare during the first 15 s of a round. */
export const GRACE_MS = 15_000;

/** Hard cap on a single scare, whatever the clip length. */
export const MAX_SCARE_MS = 30_000;

/** Larger clock jumps between ticks (sleep, throttled tab) are clamped to this. */
export const MAX_TICK_MS = 1_000;

/** How often the director ticks the scheduler. */
export const TICK_INTERVAL_MS = 250;

/** Default and allowed range for the random gap between scares, in seconds. */
export const DEFAULT_MIN_GAP_SEC = 20;
export const DEFAULT_MAX_GAP_SEC = 240;
export const GAP_LIMIT_MIN_SEC = 5;
export const GAP_LIMIT_MAX_SEC = 1_800;

/** How long an image scare stays up when it has no audio of its own. */
export const IMAGE_SCARE_MS = 2_600;

/** Uploads bigger than this are skipped. */
export const MAX_UPLOAD_BYTES = 250 * 1024 * 1024;

/** Typing this during a game forces a scare (testing and the demo video). */
export const DEV_SCARE_WORD = 'boo';
