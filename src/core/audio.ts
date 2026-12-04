/**
 * One shared AudioContext for the whole app. Browsers only allow sound after a user gesture,
 * so the warning gate calls unlockAudio() from its click handler.
 */
let ctx: AudioContext | null = null;

type AudioContextCtor = typeof AudioContext;

function ctor(): AudioContextCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { AudioContext?: AudioContextCtor; webkitAudioContext?: AudioContextCtor };
  return w.AudioContext ?? w.webkitAudioContext;
}

export function getAudioContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = ctor();
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** Call from a click/keydown handler. Safe to call many times. */
export function unlockAudio(): void {
  const audio = getAudioContext();
  if (!audio) return;
  if (audio.state === 'suspended') void audio.resume().catch(() => {});
  try {
    // A one-sample silent buffer fully unlocks output on older Safari.
    const buffer = audio.createBuffer(1, 1, 22050);
    const src = audio.createBufferSource();
    src.buffer = buffer;
    src.connect(audio.destination);
    src.start(0);
  } catch {
    // ignore
  }
}
