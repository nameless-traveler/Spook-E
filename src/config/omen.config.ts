/**
 * Every omen number lives here. Omens are the house's quiet voice (scare-rules.md 10–12).
 */

/** Random gap between omens, in seconds of active play. */
export const OMEN_MIN_GAP_SEC = 25;
export const OMEN_MAX_GAP_SEC = 75;

/** No omen in the first 10 s of a round. */
export const OMEN_GRACE_MS = 10_000;

/** No omen within 5 s after a scare ends. */
export const OMEN_AFTER_SCARE_MS = 5_000;

/** How long each omen may last at most. */
export const WATCHER_MAX_MS = 4_000;
export const DISTURBANCE_MS = 1_600;
export const POSSESSION_MS = 1_800;

/** The Watcher slips away when the pointer comes this close (px), or after this long on touch screens. */
export const WATCHER_FLEE_PX = 250;
export const WATCHER_TOUCH_MS = 2_500;

/** Typing this during a game forces an omen (testing and the demo video). */
export const DEV_OMEN_WORD = 'omen';
