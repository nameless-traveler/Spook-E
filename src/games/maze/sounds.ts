/**
 * Maze sounds at the game volume. The shared AudioContext is never suspended here, because
 * scares play through it too; pausing just fades the drone to silence.
 */
import { getAudioContext } from '../../core/audio';

export interface Ambience {
  setLevel: (volume: number) => void;
  stop: () => void;
}

const NOOP: Ambience = { setLevel: () => {}, stop: () => {} };
const DRONE_GAIN = 0.22;

let noise: AudioBuffer | null = null;
function noiseBuffer(ac: BaseAudioContext): AudioBuffer {
  if (noise && noise.sampleRate === ac.sampleRate) return noise;
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noise = buf;
  return buf;
}

/** A low, uneasy drone. Starts silent; call setLevel(volume). */
export function createAmbience(): Ambience {
  const ac = getAudioContext();
  if (!ac) return NOOP;
  try {
    const master = ac.createGain();
    master.gain.value = 0;
    master.connect(ac.destination);
    const sources: AudioScheduledSourceNode[] = [];
    for (const [freq, g] of [
      [55, 0.5],
      [58.3, 0.4],
      [110.5, 0.12],
    ] as const) {
      const osc = ac.createOscillator();
      osc.frequency.value = freq;
      const gain = ac.createGain();
      gain.gain.value = g;
      osc.connect(gain).connect(master);
      sources.push(osc);
    }
    const hiss = ac.createBufferSource();
    hiss.buffer = noiseBuffer(ac);
    hiss.loop = true;
    const band = ac.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.8;
    const hissGain = ac.createGain();
    hissGain.gain.value = 0.18;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoDepth = ac.createGain();
    lfoDepth.gain.value = 220;
    lfo.connect(lfoDepth).connect(band.frequency);
    hiss.connect(band).connect(hissGain).connect(master);
    sources.push(hiss, lfo);
    for (const s of sources) s.start();

    let stopped = false;
    return {
      setLevel(volume) {
        if (stopped) return;
        const v = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0));
        master.gain.setTargetAtTime(v * DRONE_GAIN, ac.currentTime, 0.2);
      },
      stop() {
        if (stopped) return;
        stopped = true;
        master.gain.setTargetAtTime(0, ac.currentTime, 0.1);
        const end = ac.currentTime + 0.6;
        for (const s of sources) {
          try {
            s.stop(end);
          } catch {
            // already stopped
          }
        }
        setTimeout(() => master.disconnect(), 800);
      },
    };
  } catch {
    return NOOP;
  }
}

export type MazeSound = 'step' | 'key' | 'unlock' | 'win' | 'whisper';

export function playMazeSound(kind: MazeSound, volume: number): void {
  if (!(volume > 0)) return;
  const ac = getAudioContext();
  if (!ac || ac.state !== 'running') return;
  try {
    const t = ac.currentTime;
    const out = ac.createGain();
    out.gain.value = Math.min(1, volume) * 0.6;
    out.connect(ac.destination);
    let end = t + 0.2;
    const tone = (type: OscillatorType, f0: number, f1: number, at: number, len: number, peak: number) => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, at);
      o.frequency.exponentialRampToValueAtTime(f1, at + len);
      const e = ac.createGain();
      e.gain.setValueAtTime(0.0001, at);
      e.gain.exponentialRampToValueAtTime(peak, at + 0.01);
      e.gain.exponentialRampToValueAtTime(0.0001, at + len);
      o.connect(e).connect(out);
      o.start(at);
      o.stop(at + len + 0.02);
      end = Math.max(end, at + len + 0.05);
    };
    const hiss = (freq: number, q: number, at: number, len: number, peak: number) => {
      const n = ac.createBufferSource();
      n.buffer = noiseBuffer(ac);
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q;
      const e = ac.createGain();
      e.gain.setValueAtTime(0.0001, at);
      e.gain.exponentialRampToValueAtTime(peak, at + len * 0.4);
      e.gain.exponentialRampToValueAtTime(0.0001, at + len);
      n.connect(f).connect(e).connect(out);
      n.start(at, Math.random());
      n.stop(at + len + 0.02);
      end = Math.max(end, at + len + 0.05);
    };
    switch (kind) {
      case 'step':
        hiss(300, 1.2, t, 0.09, 0.25);
        break;
      case 'key':
        tone('sine', 1320, 1300, t, 0.35, 0.5);
        tone('sine', 1980, 1960, t + 0.08, 0.4, 0.35);
        break;
      case 'unlock':
        tone('sawtooth', 95, 55, t, 0.7, 0.25);
        tone('sine', 660, 640, t + 0.35, 0.6, 0.3);
        break;
      case 'whisper':
        hiss(2300, 3, t, 0.9, 0.3);
        break;
      case 'win':
        tone('sine', 392, 392, t, 1.2, 0.35);
        tone('sine', 523, 523, t + 0.15, 1.2, 0.3);
        tone('sine', 784, 784, t + 0.3, 1.4, 0.25);
        break;
    }
    setTimeout(() => out.disconnect(), (end - t) * 1000 + 100);
  } catch {
    // sound is decoration only
  }
}
