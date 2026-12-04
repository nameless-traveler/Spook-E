import { getAudioContext } from '../audio';

/**
 * A distant chess clock: a soft tick-tock synthesised with WebAudio, at the game volume
 * (it is a game sound, not a scare). Returns a function that stops it.
 */
export function startClockTicks(volume: number, count: number, startInSec = 0, everySec = 0.9): () => void {
  const ac = getAudioContext();
  const v = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0));
  if (!ac || v === 0 || count <= 0) return () => {};
  try {
    const out = ac.createGain();
    out.gain.value = v * 0.35;
    out.connect(ac.destination);
    const t0 = ac.currentTime + Math.max(0, startInSec);
    const nodes: OscillatorNode[] = [];
    for (let i = 0; i < count; i++) {
      const t = t0 + i * everySec;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.value = i % 2 === 0 ? 1250 : 980;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.08);
      nodes.push(osc);
    }
    return () => {
      for (const n of nodes) {
        try {
          n.stop();
        } catch {
          // already stopped
        }
      }
      window.setTimeout(() => out.disconnect(), 100);
    };
  } catch {
    return () => {};
  }
}
