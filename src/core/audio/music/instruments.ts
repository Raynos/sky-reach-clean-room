/**
 * Synthesised orchestral-folk instruments. Each call schedules one note on
 * the audio clock and cleans itself up when it ends.
 */
import type { Lib } from '../engine';
import { midiToFreq } from '../util';
import type { DrumKind, LeadInst, PadInst } from './score';

export interface MusicOut {
  ctx: BaseAudioContext;
  lib: Lib;
  /** dry destination */
  out: AudioNode;
  /** destination that also feeds the echo */
  wet: AudioNode;
}

const rnd = Math.random;

function gainAt(c: MusicOut, dest: AudioNode, v = 0): GainNode {
  const g = c.ctx.createGain();
  g.gain.value = v;
  g.connect(dest);
  return g;
}

function cleanup(src: AudioScheduledSourceNode, last: AudioNode): void {
  src.onended = () => {
    try {
      last.disconnect();
    } catch {
      /* ignore */
    }
  };
}

function osc(c: MusicOut, type: OscillatorType | 'string' | 'flute' | 'ocarina' | 'reed', f: number, dest: AudioNode, t: number, end: number, detune = 0): OscillatorNode {
  const o = c.ctx.createOscillator();
  if (type === 'string' || type === 'flute' || type === 'ocarina' || type === 'reed') o.setPeriodicWave(c.lib.waves[type]);
  else o.type = type;
  o.frequency.value = f;
  if (detune) o.detune.value = detune;
  o.connect(dest);
  o.start(t);
  o.stop(end);
  return o;
}

/** Sustained chord: bowed strings, glassy pad or soft brass section. */
export function playPad(c: MusicOut, t: number, dur: number, notes: readonly number[], inst: PadInst, gain: number, cutoff: number, attack: number): void {
  const rel = inst === 'brass' ? 0.5 : 1.4;
  const end = t + dur + rel * 2.5;
  const lp = c.ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = inst === 'brass' ? 1.2 : 0.5;
  const g = gainAt(c, c.out);
  lp.connect(g);
  const level = (gain * 2.2) / Math.max(2, notes.length);
  const atk = Math.min(attack, dur * 0.6);
  const p = g.gain;
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(level, t + atk);
  p.setValueAtTime(level, t + dur);
  p.setTargetAtTime(0, t + dur, rel / 3);
  const fp = lp.frequency;
  if (inst === 'brass') {
    fp.setValueAtTime(cutoff * 0.25, t);
    fp.exponentialRampToValueAtTime(cutoff, t + atk + 0.15);
    fp.setTargetAtTime(cutoff * 0.6, t + atk + 0.2, 0.6);
  } else {
    fp.setValueAtTime(cutoff * 0.55, t);
    fp.exponentialRampToValueAtTime(cutoff, t + atk + 0.3);
  }
  let first: OscillatorNode | null = null;
  for (const m of notes) {
    const f = midiToFreq(m);
    const d = 5 + rnd() * 4;
    if (inst === 'glass') {
      const a = osc(c, 'sine', f, lp, t, end, -d);
      osc(c, 'triangle', f * 2, gainAt(c, lp, 0.35), t, end, d);
      first ??= a;
    } else {
      const ty = inst === 'brass' ? 'sawtooth' : 'string';
      const a = osc(c, ty, f, lp, t, end, -d);
      osc(c, ty, f, lp, t, end, d);
      first ??= a;
    }
  }
  if (first) cleanup(first, g);
}

/** Plucked / struck sample (harp, kalimba, pizzicato, bass pluck). */
export function playPluck(c: MusicOut, t: number, midi: number, kind: 'harp' | 'tine' | 'pizz' | 'bass', gain: number, dest: AudioNode, maxDur = 4): void {
  const src = c.ctx.createBufferSource();
  src.buffer = c.lib.pluck(midi, kind);
  src.playbackRate.value = Math.pow(2, (rnd() - 0.5) * 0.004);
  const g = gainAt(c, dest, gain);
  src.connect(g);
  const len = src.buffer.duration;
  if (len > maxDur) {
    g.gain.setValueAtTime(gain, t + maxDur - 0.1);
    g.gain.linearRampToValueAtTime(0, t + maxDur);
  }
  src.start(t);
  src.stop(t + Math.min(len, maxDur) + 0.02);
  cleanup(src, g);
}

/** Melodic lead: breathy flute, round ocarina, or a soft brass horn. */
export function playLead(c: MusicOut, t: number, dur: number, midi: number, inst: LeadInst, gain: number, fromMidi = -1): void {
  const f = midiToFreq(midi);
  const ctx = c.ctx;
  const rel = inst === 'brass' ? 0.12 : 0.2;
  const end = t + dur + rel * 4;
  const g = gainAt(c, c.wet);
  const p = g.gain;
  const atk = inst === 'brass' ? 0.05 : inst === 'flute' ? 0.07 : 0.09;
  const legato = fromMidi > 0;
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(gain, t + (legato ? 0.03 : atk));
  p.setTargetAtTime(gain * 0.82, t + atk, 0.25);
  p.setValueAtTime(gain * 0.82, t + dur);
  p.setTargetAtTime(0, t + dur, rel / 2.5);

  // vibrato: fades in after the attack, like a player leaning into the note
  const lfo = ctx.createOscillator();
  lfo.frequency.value = inst === 'brass' ? 5.2 : 4.8 + rnd() * 0.6;
  const lg = ctx.createGain();
  lg.gain.setValueAtTime(0, t);
  lg.gain.linearRampToValueAtTime(0, t + Math.min(0.25, dur * 0.4));
  lg.gain.linearRampToValueAtTime(inst === 'brass' ? 7 : 11, t + Math.min(0.7, dur * 0.8) + 0.01);
  lfo.connect(lg);
  lfo.start(t);
  lfo.stop(end);

  const setFreq = (o: OscillatorNode, k: number): void => {
    if (legato) {
      o.frequency.setValueAtTime(midiToFreq(fromMidi) * k, t);
      o.frequency.exponentialRampToValueAtTime(f * k, t + 0.06);
    } else o.frequency.setValueAtTime(f * k, t);
    lg.connect(o.detune);
  };

  if (inst === 'brass') {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 1.4;
    lp.frequency.setValueAtTime(f * 1.2, t);
    lp.frequency.exponentialRampToValueAtTime(Math.min(9000, f * 6), t + 0.07);
    lp.frequency.setTargetAtTime(Math.min(6000, f * 3.2), t + 0.08, 0.2);
    lp.connect(g);
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = det;
      setFreq(o, 1);
      o.connect(lp);
      o.start(t);
      o.stop(end);
    }
  } else {
    const o = ctx.createOscillator();
    o.setPeriodicWave(c.lib.waves[inst === 'flute' ? 'flute' : 'ocarina']);
    setFreq(o, 1);
    o.connect(g);
    o.start(t);
    o.stop(end);
    // breath: a chiff on the attack, then a soft airy bed
    const n = ctx.createBufferSource();
    n.buffer = c.lib.noise.pink;
    n.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 2.2;
    bp.Q.value = 1.6;
    const ng = ctx.createGain();
    const b = inst === 'flute' ? 0.5 : 0.3;
    ng.gain.setValueAtTime(0, t);
    ng.gain.linearRampToValueAtTime(b * (legato ? 0.3 : 1), t + 0.02);
    ng.gain.setTargetAtTime(b * 0.25, t + 0.03, 0.08);
    ng.gain.setValueAtTime(b * 0.25, t + dur);
    ng.gain.setTargetAtTime(0, t + dur, 0.05);
    n.connect(bp).connect(ng).connect(g);
    n.start(t, rnd() * 2);
    n.stop(end);
  }
  cleanup(lfo, g);
}

/** Bass: warm sub (sine + soft octave) or a plucked upright. */
export function playBass(c: MusicOut, t: number, dur: number, midi: number, gain: number, pluck: boolean, slow = false): void {
  if (pluck) {
    playPluck(c, t, midi, 'bass', gain * 1.6, c.out, Math.max(0.3, dur));
    return;
  }
  const f = midiToFreq(midi);
  const end = t + dur + 0.8;
  const lp = c.ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 420;
  const g = gainAt(c, c.out);
  lp.connect(g);
  const p = g.gain;
  const atk = slow ? Math.min(1.5, dur * 0.4) : 0.03;
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(gain, t + atk);
  p.setTargetAtTime(gain * 0.75, t + atk, 0.4);
  p.setValueAtTime(gain * 0.75, t + dur);
  p.setTargetAtTime(0, t + dur, slow ? 0.4 : 0.08);
  const a = osc(c, 'sine', f, lp, t, end);
  osc(c, 'triangle', f * 2, gainAt(c, lp, 0.25), t, end);
  cleanup(a, g);
}

/** Short bowed string stab for ostinati. */
export function playStacc(c: MusicOut, t: number, midi: number, gain: number, len: number): void {
  const f = midiToFreq(midi);
  const end = t + len + 0.2;
  const lp = c.ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(8000, f * 7), t);
  lp.frequency.exponentialRampToValueAtTime(Math.min(4000, f * 3), t + len);
  const g = gainAt(c, c.out);
  lp.connect(g);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.setTargetAtTime(gain * 0.5, t + 0.01, len * 0.4);
  g.gain.setTargetAtTime(0, t + len, 0.03);
  const a = osc(c, 'string', f, lp, t, end, -7);
  osc(c, 'sawtooth', f, gainAt(c, lp, 0.5), t, end, 7);
  cleanup(a, g);
}

function noiseHit(c: MusicOut, t: number, kind: 'white' | 'pink' | 'brown', ft: BiquadFilterType, f: number, q: number, a: number, d: number, gain: number, dest: AudioNode, f2 = 0): void {
  const src = c.ctx.createBufferSource();
  src.buffer = c.lib.noise[kind];
  src.loop = true;
  const bf = c.ctx.createBiquadFilter();
  bf.type = ft;
  bf.frequency.setValueAtTime(f, t);
  if (f2) bf.frequency.exponentialRampToValueAtTime(f2, t + a + d);
  bf.Q.value = q;
  const g = gainAt(c, dest);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  src.connect(bf).connect(g);
  src.start(t, rnd() * 2);
  src.stop(t + a + d + 0.02);
  cleanup(src, g);
}

function toneHit(c: MusicOut, t: number, type: OscillatorType, f0: number, f1: number, drop: number, d: number, gain: number, dest: AudioNode): void {
  const g = gainAt(c, dest);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  const o = c.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + drop);
  o.connect(g);
  o.start(t);
  o.stop(t + d + 0.02);
  cleanup(o, g);
}

/** Hand percussion and big drums. `len` is used by `swell` (seconds to peak). */
export function playDrum(c: MusicOut, t: number, kind: DrumKind, vel: number, len = 1): void {
  const o = c.out;
  switch (kind) {
    case 'taiko':
      toneHit(c, t, 'sine', 115, 52, 0.12, 0.75, 0.9 * vel, o);
      toneHit(c, t, 'triangle', 72, 40, 0.15, 0.5, 0.35 * vel, o);
      noiseHit(c, t, 'brown', 'lowpass', 900, 0.7, 0.002, 0.09, 0.5 * vel, o);
      noiseHit(c, t, 'white', 'bandpass', 1100, 1, 0.001, 0.025, 0.12 * vel, o);
      break;
    case 'tom':
      toneHit(c, t, 'sine', 200, 125, 0.1, 0.35, 0.55 * vel, o);
      noiseHit(c, t, 'pink', 'bandpass', 700, 1, 0.001, 0.05, 0.2 * vel, o);
      break;
    case 'frame':
      toneHit(c, t, 'sine', 210, 150, 0.06, 0.28, 0.45 * vel, o);
      noiseHit(c, t, 'pink', 'bandpass', 1200, 1, 0.002, 0.1, 0.22 * vel, o);
      break;
    case 'snare':
      noiseHit(c, t, 'white', 'bandpass', 1900, 0.7, 0.001, 0.16, 0.42 * vel, o);
      toneHit(c, t, 'triangle', 240, 180, 0.05, 0.09, 0.3 * vel, o);
      break;
    case 'shaker':
      noiseHit(c, t, 'white', 'highpass', 5500, 0.7, 0.012, 0.06, 0.16 * vel, o);
      break;
    case 'click':
      toneHit(c, t, 'sine', 1250, 1150, 0.02, 0.05, 0.2 * vel, o);
      noiseHit(c, t, 'white', 'bandpass', 2600, 3, 0.001, 0.02, 0.12 * vel, o);
      break;
    case 'crash':
      noiseHit(c, t, 'white', 'highpass', 4500, 0.6, 0.002, 1.8, 0.22 * vel, c.wet, 7000);
      noiseHit(c, t, 'pink', 'bandpass', 3000, 0.8, 0.002, 0.8, 0.15 * vel, o);
      break;
    case 'swell': {
      // reversed-cymbal swell peaking `len` seconds later
      const src = c.ctx.createBufferSource();
      src.buffer = c.lib.noise.white;
      src.loop = true;
      const bf = c.ctx.createBiquadFilter();
      bf.type = 'highpass';
      bf.frequency.setValueAtTime(2500, t);
      bf.frequency.exponentialRampToValueAtTime(7000, t + len);
      const g = gainAt(c, o);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2 * vel, t + len);
      g.gain.linearRampToValueAtTime(0, t + len + 0.03);
      src.connect(bf).connect(g);
      src.start(t, rnd());
      src.stop(t + len + 0.05);
      cleanup(src, g);
      break;
    }
  }
}
