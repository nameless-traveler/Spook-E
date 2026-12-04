import { SCARE_VOLUME } from '../../config/scare.config';

/**
 * Force a media element to the fixed scare loudness. Called right before play().
 * Deliberately takes no settings: the game volume must never affect scares.
 */
export function applyScareVolume(el: HTMLMediaElement): void {
  el.muted = false;
  el.volume = SCARE_VOLUME;
}

/** Re-pin the volume if something (media keys, an extension) changed it mid-scare. */
export function keepScareVolume(el: HTMLMediaElement): void {
  if (el.muted || Math.abs(el.volume - SCARE_VOLUME) > 0.001) applyScareVolume(el);
}
