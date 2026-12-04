/**
 * Synthesised screams. Everything goes through createScareOutput(): a limiter followed by a
 * gain of exactly SCARE_VOLUME, so generated scares peak at 75 % of the app's maximum output.
 */
import { SCARE_VOLUME } from '../../../config/scare.config';

export interface ScareOutput {
  input: AudioNode;
  master: GainNode;
  dispose: () => void;
}

export function createScareOutput(ac: BaseAudioContext): ScareOutput {
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.15;
  const master = ac.createGain();
  master.gain.value = SCARE_VOLUME;
  limiter.connect(master);
  master.connect(ac.destination);
  return {
    input: limiter,
    master,
    dispose: () => {
      try {
        limiter.disconnect();
        master.disconnect();
      } catch {
        // already disconnected
      }
    },
  };
}

export interface ScreamParams {
  durationSec: number;
  startHz: number;
  peakHz: number;
  endHz: number;
  /** 0–1 amount of hissing noise. */
  noise: number;
  /** 0–1 amount of low growl. */
  growl: number;
  /** Low impact thump at the start. */
  boom: boolean;
}

let noiseBuffer: AudioBuffer | null = null;
function getNoise(ac: BaseAudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer;
  const len = Math.floor(ac.sampleRate * 2);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buf;
  return buf;
}

function distortionCurve(k: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

/** Schedule a scream into `out`. Returns a function that stops it early. */
export function playScream(ac: BaseAudioContext, out: AudioNode, p: ScreamParams, when = ac.currentTime): () => void {
  const end = when + p.durationSec;
  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [];
  const track = <T extends AudioNode>(n: T) => (nodes.push(n), n);

  const env = track(ac.createGain());
  env.gain.setValueAtTime(0, when);
  env.gain.linearRampToValueAtTime(1, when + 0.015);
  env.gain.setTargetAtTime(0.75, when + 0.3, 0.4);
  env.gain.setValueAtTime(0.75, Math.max(when + 0.31, end - 0.35));
  env.gain.linearRampToValueAtTime(0, end);
  env.connect(out);

  // Voice: detuned saws → distortion → two vowel formants.
  const shaper = track(ac.createWaveShaper());
  shaper.curve = distortionCurve(30);
  const lowpass = track(ac.createBiquadFilter());
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 5200;
  const f1 = track(ac.createBiquadFilter());
  f1.type = 'bandpass';
  f1.frequency.value = 850;
  f1.Q.value = 3;
  const f2 = track(ac.createBiquadFilter());
  f2.type = 'bandpass';
  f2.frequency.value = 1350;
  f2.Q.value = 4;
  const direct = track(ac.createGain());
  direct.gain.value = 0.35;
  const formantGain = track(ac.createGain());
  formantGain.gain.value = 1.4;
  shaper.connect(lowpass);
  lowpass.connect(f1).connect(formantGain);
  lowpass.connect(f2).connect(formantGain);
  lowpass.connect(direct);
  formantGain.connect(env);
  direct.connect(env);

  const vibrato = ac.createOscillator();
  vibrato.frequency.value = 6.5;
  const vibratoDepth = track(ac.createGain());
  vibratoDepth.gain.value = p.peakHz * 0.05;
  vibrato.connect(vibratoDepth);
  sources.push(vibrato);

  for (const detune of [-16, 0, 12]) {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.detune.value = detune;
    osc.frequency.setValueAtTime(p.startHz, when);
    osc.frequency.exponentialRampToValueAtTime(p.peakHz, when + 0.16);
    osc.frequency.exponentialRampToValueAtTime(p.peakHz * 0.92, when + p.durationSec * 0.6);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, p.endHz), end);
    vibratoDepth.connect(osc.frequency);
    const g = track(ac.createGain());
    g.gain.value = 0.22;
    osc.connect(g).connect(shaper);
    sources.push(osc);
  }

  if (p.noise > 0) {
    const noise = ac.createBufferSource();
    noise.buffer = getNoise(ac);
    noise.loop = true;
    const bp = track(ac.createBiquadFilter());
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(1200, when);
    bp.frequency.exponentialRampToValueAtTime(3200, when + 0.2);
    bp.frequency.exponentialRampToValueAtTime(1600, end);
    const g = track(ac.createGain());
    g.gain.value = p.noise * 0.7;
    noise.connect(bp).connect(g).connect(env);
    sources.push(noise);
  }

  if (p.growl > 0) {
    const growl = ac.createOscillator();
    growl.type = 'sawtooth';
    growl.frequency.value = 68;
    const am = ac.createOscillator();
    am.frequency.value = 23;
    const amDepth = track(ac.createGain());
    amDepth.gain.value = 0.5;
    const g = track(ac.createGain());
    g.gain.value = p.growl * 0.5;
    am.connect(amDepth).connect(g.gain);
    growl.connect(g).connect(env);
    sources.push(growl, am);
  }

  if (p.boom) {
    const boom = ac.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, when);
    boom.frequency.exponentialRampToValueAtTime(32, when + 0.45);
    const g = track(ac.createGain());
    g.gain.setValueAtTime(1, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.5);
    boom.connect(g).connect(out);
    sources.push(boom);
  }

  for (const s of sources) {
    s.start(when);
    s.stop(end + 0.05);
  }

  let stopped = false;
  return () => {
    if (stopped) return;
    stopped = true;
    for (const s of sources) {
      try {
        s.stop();
      } catch {
        // not started or already stopped
      }
      s.disconnect();
    }
    for (const n of nodes) n.disconnect();
  };
}
