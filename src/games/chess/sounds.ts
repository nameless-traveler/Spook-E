/** Tiny synthesised board sounds at the game volume (never used for scares). */
import { getAudioContext } from '../../core/audio';

export type BoardSound = 'move' | 'capture' | 'check' | 'end';

export function playBoardSound(kind: BoardSound, volume: number): void {
  if (volume <= 0) return;
  const ac = getAudioContext();
  if (!ac || ac.state !== 'running') return;
  try {
    const t = ac.currentTime;
    const out = ac.createGain();
    out.gain.value = Math.min(1, Math.max(0, volume)) * 0.5;
    out.connect(ac.destination);
    const osc = ac.createOscillator();
    const env = ac.createGain();
    osc.connect(env).connect(out);
    const len = kind === 'end' ? 1.6 : kind === 'check' ? 0.6 : 0.12;
    if (kind === 'move' || kind === 'capture') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'capture' ? 140 : 220, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + len);
    } else if (kind === 'check') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(330, t);
      osc.frequency.linearRampToValueAtTime(311, t + len);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(196, t);
      osc.frequency.exponentialRampToValueAtTime(98, t + len);
    }
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(kind === 'capture' ? 1 : 0.7, t + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, t + len);
    osc.start(t);
    osc.stop(t + len + 0.05);
    osc.onended = () => out.disconnect();
  } catch {
    // sound is decoration only
  }
}
