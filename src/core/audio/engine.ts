/**
 * WebAudio graph: buses, master chain, shared reverb/delay, and the shared
 * library of pre-rendered buffers. Only constructed after unlock().
 *
 *   voices ─► sfxBus ───────────────┐
 *   beds ───► bedBus ─► sfxBus ─────┤
 *   tracks ─► scoreBus(duck) ─► musicBus ─► preComp ─► shelf ─► comp ─► master ─► limiter ─► out
 *   stings ─────────────────────┘                ▲
 *   sends  ─► sfxRevIn / musicRevIn ─► convolver ┘ (+ two feedback delays)
 */
import { makeDriveCurve, makeRng, renderCrackle, renderImpulse, renderNoise, renderPluck, renderTine } from './dsp';
import { midiToFreq } from './util';

export type NoiseKind = 'white' | 'pink' | 'brown' | 'crackle';
export type PluckKind = 'harp' | 'tine' | 'bass' | 'pizz' | 'zither';

function bufferFrom(ctx: BaseAudioContext, data: Float32Array[]): AudioBuffer {
  const b = ctx.createBuffer(data.length, data[0].length, ctx.sampleRate);
  for (let c = 0; c < data.length; c++) b.getChannelData(c).set(data[c]);
  return b;
}

/** Pre-rendered buffers, waveshaper curves and periodic waves, built once. */
export class Lib {
  readonly noise: Record<NoiseKind, AudioBuffer>;
  readonly waves: { flute: PeriodicWave; ocarina: PeriodicWave; reed: PeriodicWave; string: PeriodicWave };
  private curves = new Map<number, Float32Array>();
  private plucks = new Map<number, AudioBuffer>();

  constructor(private ctx: BaseAudioContext) {
    const sr = ctx.sampleRate;
    const rnd = makeRng(0x5ca1ab1e);
    const n = Math.floor(sr * 2.5);
    this.noise = {
      white: bufferFrom(ctx, [renderNoise('white', n, rnd)]),
      pink: bufferFrom(ctx, [renderNoise('pink', n, rnd)]),
      brown: bufferFrom(ctx, [renderNoise('brown', n, rnd)]),
      crackle: bufferFrom(ctx, [renderCrackle(sr, 2, rnd)]),
    };
    const wave = (amps: number[]): PeriodicWave => {
      const re = new Float32Array(amps.length + 1);
      const im = new Float32Array(amps.length + 1);
      for (let i = 0; i < amps.length; i++) im[i + 1] = amps[i];
      return ctx.createPeriodicWave(re, im);
    };
    this.waves = {
      flute: wave([1, 0.32, 0.12, 0.05, 0.025, 0.01]),
      ocarina: wave([1, 0.06, 0.03, 0.01]),
      reed: wave([1, 0.5, 0.42, 0.2, 0.18, 0.08, 0.06, 0.03]),
      // soft bowed-string spectrum: gentler than a saw (1/n^1.25)
      string: wave(Array.from({ length: 24 }, (_, i) => 1 / Math.pow(i + 1, 1.25))),
    };
  }

  curve(amount: number): Float32Array {
    const k = Math.round(amount * 10);
    let c = this.curves.get(k);
    if (!c) this.curves.set(k, (c = makeDriveCurve(k / 10)));
    return c;
  }

  /** Lazily rendered, cached pluck sample for a midi note. */
  pluck(midi: number, kind: PluckKind): AudioBuffer {
    const m = Math.round(midi);
    const key = kind === 'zither' ? -m - 1 : m * 4 + (kind === 'harp' ? 0 : kind === 'tine' ? 1 : kind === 'bass' ? 2 : 3);
    let b = this.plucks.get(key);
    if (b) return b;
    const sr = this.ctx.sampleRate;
    const f = midiToFreq(m);
    const rnd = makeRng(key * 7919 + 17);
    let data: Float32Array;
    if (kind === 'tine') data = renderTine(f, sr, Math.min(2.6, 1.2 + 200 / f));
    else if (kind === 'bass') data = renderPluck(f, sr, 1.6, 0.25, 1.4, rnd);
    else if (kind === 'pizz') data = renderPluck(f, sr, 0.7, 0.45, 0.35, rnd);
    else if (kind === 'zither') data = renderPluck(f, sr, 0.66, 0.83, 0.55, rnd);
    else {
      const dec = Math.max(0.9, Math.min(4, 900 / f));
      data = renderPluck(f, sr, Math.min(4, dec + 0.3), 0.55, dec, rnd);
    }
    b = bufferFrom(this.ctx, [data]);
    this.plucks.set(key, b);
    return b;
  }
}

/** fixed mix trims (score vs effects), measured with offline renders */
export const MUSIC_TRIM = 0.17;
export const SFX_TRIM = 1;

/** Overlapping cues own their holds and releases independently. */
export class DuckEnvelope {
  private readonly cues: { level: number; end: number; release: number }[] = [];

  add(now: number, level: number, hold: number, release: number): void {
    const end = now + hold;
    if (this.cues.some(cue => cue.level <= level && cue.end >= end && cue.release >= release)) return;
    this.cues.push({ level, end, release });
  }

  gainAt(now: number): number {
    let gain = 1;
    for (let i = this.cues.length - 1; i >= 0; i--) {
      const cue = this.cues[i];
      const after = now - cue.end;
      if (after >= cue.release) {
        this.cues.splice(i, 1);
        continue;
      }
      const remaining = 1 - Math.max(0, after) / cue.release;
      gain = Math.min(gain, 1 - (1 - cue.level) * remaining ** 2);
    }
    return gain;
  }
}

export class Engine {
  readonly lib: Lib;
  readonly bedBus: GainNode;
  readonly sfxBus: GainNode;
  readonly sfxRevIn: GainNode;
  readonly sfxDlyIn: GainNode;
  readonly musicBus: GainNode;
  readonly musicRevIn: GainNode;
  readonly musicDlyIn: GainNode;
  /** music tracks connect here (ducked) */
  readonly scoreBus: GainNode;
  readonly scoreRev: GainNode;
  readonly scoreDly: GainNode;
  /** stingers connect here (not ducked) */
  readonly stingBus: GainNode;
  readonly master: GainNode;
  readonly musicDelay: DelayNode;
  private readonly scoreDuck = new DuckEnvelope();
  private readonly bedDuck = new DuckEnvelope();
  private lastMix = -1;
  private scoreLevel = 1;
  private bedLevel = 1;

  constructor(readonly ctx: BaseAudioContext) {
    this.lib = new Lib(ctx);
    const g = (v = 1): GainNode => {
      const n = ctx.createGain();
      n.gain.value = v;
      return n;
    };

    // master chain
    const preComp = g(0.85);
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 8500;
    shelf.gain.value = -2; // golden, not harsh
    const warm = ctx.createBiquadFilter();
    warm.type = 'lowshelf';
    warm.frequency.value = 160;
    warm.gain.value = 1.5;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 10;
    comp.ratio.value = 3;
    comp.attack.value = 0.006;
    comp.release.value = 0.22;
    this.master = g(0);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -2.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.08;
    preComp.connect(warm).connect(shelf).connect(comp).connect(this.master).connect(limiter).connect(ctx.destination);

    // reverb
    const reverb = ctx.createConvolver();
    const [l, r] = renderImpulse(ctx.sampleRate, 2.8, makeRng(0xbeef));
    reverb.buffer = bufferFrom(ctx, [l, r]);
    const revRet = g(0.9);
    reverb.connect(revRet).connect(preComp);

    // delays (feedback through a lowpass so repeats get warmer)
    const mkDelay = (time: number, fb: number, ret: number): DelayNode => {
      const d = ctx.createDelay(2);
      d.delayTime.value = time;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      const fbg = g(fb);
      d.connect(lp).connect(fbg).connect(d);
      const out = g(ret);
      lp.connect(out);
      out.connect(preComp);
      const toRev = g(0.35);
      out.connect(toRev).connect(reverb);
      return d;
    };
    const sfxDelay = mkDelay(0.27, 0.32, 0.55);
    this.musicDelay = mkDelay(0.536, 0.38, 0.6);

    this.sfxBus = g();
    this.sfxBus.connect(preComp);
    this.sfxRevIn = g();
    this.sfxRevIn.connect(reverb);
    this.sfxDlyIn = g();
    this.sfxDlyIn.connect(sfxDelay);
    this.bedBus = g();
    this.bedBus.connect(this.sfxBus);
    this.bedBus.connect(g(0.12)).connect(this.sfxRevIn);

    // The first volume ramp starts at silence, including a saved zero slider.
    this.musicBus = g(0);
    this.musicBus.connect(preComp);
    this.musicRevIn = g(0);
    this.musicRevIn.connect(reverb);
    this.musicDlyIn = g(0);
    this.musicDlyIn.connect(this.musicDelay);

    this.scoreBus = g();
    this.scoreBus.connect(this.musicBus);
    this.scoreRev = g();
    this.scoreRev.connect(this.musicRevIn);
    this.scoreDly = g();
    this.scoreDly.connect(this.musicDlyIn);
    this.stingBus = g();
    this.stingBus.connect(this.musicBus);
  }

  setVolumes(master: number, musicVol: number, sfxVol: number): void {
    const t = this.ctx.currentTime;
    // fixed trims: the score sits well under the effects at equal slider settings
    const music = musicVol * MUSIC_TRIM;
    const sfx = sfxVol * SFX_TRIM;
    const set = (p: AudioParam, v: number): void => {
      const from = p.value;
      p.cancelScheduledValues(t);
      p.setValueAtTime(from, t);
      p.setTargetAtTime(v, t, 0.08);
    };
    set(this.master.gain, master);
    set(this.musicBus.gain, music);
    set(this.musicRevIn.gain, music);
    set(this.musicDlyIn.gain, music);
    set(this.sfxBus.gain, sfx);
    set(this.sfxRevIn.gain, sfx);
    set(this.sfxDlyIn.gain, sfx);
  }

  /** Give a foreground sound room under the running score. Stingers keep their own gain. */
  duck(level: number, hold: number, release = 0.8): void {
    this.scoreDuck.add(this.ctx.currentTime, level, hold, release);
  }

  duckBeds(level: number, hold: number, release = 0.6): void {
    this.bedDuck.add(this.ctx.currentTime, level, hold, release);
  }

  updateMix(now: number, dialogue: boolean, stillness: number): void {
    if (now - this.lastMix < 1 / 30) return;
    this.lastMix = now;
    const score = this.scoreDuck.gainAt(now) * (dialogue ? 0.55 : 1) * (1 - stillness * 0.93);
    const beds = this.bedDuck.gainAt(now) * (dialogue ? 0.43 : 1) * (1 - stillness * 0.65);
    if (Math.abs(score - this.scoreLevel) > 0.001) {
      const glide = score < this.scoreLevel ? 0.032 : 0.11;
      this.scoreBus.gain.setTargetAtTime(score, now, glide);
      this.scoreRev.gain.setTargetAtTime(score, now, glide);
      this.scoreDly.gain.setTargetAtTime(score, now, glide);
      this.scoreLevel = score;
    }
    if (Math.abs(beds - this.bedLevel) > 0.001) {
      this.bedBus.gain.setTargetAtTime(beds, now, beds < this.bedLevel ? 0.026 : 0.14);
      this.bedLevel = beds;
    }
  }

  setMusicDelay(seconds: number): void {
    const t = this.ctx.currentTime;
    this.musicDelay.delayTime.setTargetAtTime(Math.min(1.9, Math.max(0.1, seconds)), t, 0.5);
  }
}
