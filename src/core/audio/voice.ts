/**
 * Voice: a tiny synthesis toolkit used by sfx recipes. A voice owns one
 * output gain; every source it starts is tracked so the voice can be stolen
 * (fast fade + stop) or disposed (disconnected) when it has finished.
 */
import type { Lib, NoiseKind } from './engine';

export interface VoiceHost {
  readonly ctx: BaseAudioContext;
  readonly lib: Lib;
  readonly revIn: AudioNode;
  readonly dlyIn: AudioNode;
  duck(level: number, hold: number, release?: number): void;
}

export type Wave = OscillatorType | 'flute' | 'reed' | 'string' | 'ocarina';

export interface EnvOpts {
  /** start offset (s) relative to voice start */
  at?: number;
  /** attack (s) */
  a?: number;
  /** hold at peak (s) */
  hold?: number;
  /** decay to silence (s); default 0.2 */
  d?: number;
  /** peak gain */
  g: number;
  /** custom envelope [dt, level, dt, level ...] (linear ramps from 0); overrides a/hold/d shape */
  env?: number[];
  dest?: AudioNode;
}

export interface ToneOpts extends EnvOpts {
  type?: Wave;
  f: number;
  /** glide target and time; time defaults to the whole note */
  f2?: number;
  glide?: number;
  /** extra frequency points [dt, f, dt, f ...] (exponential) */
  sweep?: number[];
  detune?: number;
  /** vibrato [rateHz, cents] */
  vib?: [number, number];
  /** do not scale with voice pitch */
  fixed?: boolean;
}

export interface NoiseOpts extends EnvOpts {
  kind?: NoiseKind;
  ft?: BiquadFilterType | 'none';
  f?: number;
  f2?: number;
  glide?: number;
  sweep?: number[];
  q?: number;
  /** playback rate of the noise buffer */
  rate?: number;
  fixed?: boolean;
}

const rnd = Math.random;

export class Voice {
  readonly out: GainNode;
  readonly t: number;
  readonly born: number;
  end: number;
  rate = 1;
  power = 0;
  dead = false;
  private srcs: AudioScheduledSourceNode[] = [];
  private extra: AudioNode[] = [];
  private revSend: GainNode | null = null;
  private dlySend: GainNode | null = null;

  constructor(readonly host: VoiceHost, readonly ctx: BaseAudioContext, t: number) {
    this.out = ctx.createGain();
    this.t = t;
    this.born = t;
    this.end = t + 0.05;
  }

  /** Register a node chained after `out` (panner, distance filter) for disposal. */
  own(n: AudioNode): void {
    this.extra.push(n);
  }

  private mark(t: number): void {
    if (t > this.end) this.end = t;
  }

  /** Gain node carrying an envelope; returns [gain, absolute end time]. */
  private envGain(o: EnvOpts): [GainNode, number] {
    const g = this.ctx.createGain();
    const p = g.gain;
    const t0 = this.t + (o.at ?? 0);
    let end: number;
    p.setValueAtTime(0, t0);
    if (o.env && o.env.length >= 2) {
      let tt = t0;
      for (let i = 0; i + 1 < o.env.length; i += 2) {
        tt += Math.max(0.001, o.env[i]);
        p.linearRampToValueAtTime(o.env[i + 1] * o.g, tt);
      }
      end = tt;
    } else {
      const a = Math.max(0.001, o.a ?? 0.004);
      const hold = o.hold ?? 0;
      p.linearRampToValueAtTime(o.g, t0 + a);
      if (hold > 0) p.setValueAtTime(o.g, t0 + a + hold);
      end = t0 + a + hold + Math.max(0.01, o.d ?? 0.2);
      p.exponentialRampToValueAtTime(0.0001, end);
      p.linearRampToValueAtTime(0, end + 0.01);
    }
    g.connect(o.dest ?? this.out);
    this.mark(end + 0.03);
    return [g, end + 0.03];
  }

  private sweepParam(p: AudioParam, t0: number, f: number, f2: number | undefined, glide: number, sweep: number[] | undefined, k: number): void {
    p.setValueAtTime(f * k, t0);
    if (f2 !== undefined) p.exponentialRampToValueAtTime(Math.max(1, f2 * k), t0 + Math.max(0.005, glide));
    if (sweep) {
      let tt = t0 + (f2 !== undefined ? glide : 0);
      for (let i = 0; i + 1 < sweep.length; i += 2) {
        tt += Math.max(0.001, sweep[i]);
        p.exponentialRampToValueAtTime(Math.max(1, sweep[i + 1] * k), tt);
      }
    }
  }

  tone(o: ToneOpts): OscillatorNode {
    const [g, end] = this.envGain(o);
    const osc = this.ctx.createOscillator();
    const ty = o.type ?? 'sine';
    if (ty === 'flute' || ty === 'reed' || ty === 'string' || ty === 'ocarina') osc.setPeriodicWave(this.host.lib.waves[ty]);
    else osc.type = ty;
    const t0 = this.t + (o.at ?? 0);
    const k = o.fixed ? 1 : this.rate;
    this.sweepParam(osc.frequency, t0, o.f, o.f2, o.glide ?? end - t0, o.sweep, k);
    if (o.detune) osc.detune.value = o.detune;
    if (o.vib) this.lfo(osc.detune, o.vib[0], o.vib[1], o.at ?? 0, end - t0);
    osc.connect(g);
    osc.start(t0);
    osc.stop(end);
    this.srcs.push(osc);
    return osc;
  }

  noise(o: NoiseOpts): AudioBufferSourceNode {
    const [g, end] = this.envGain(o);
    const src = this.ctx.createBufferSource();
    const buf = this.host.lib.noise[o.kind ?? 'white'];
    src.buffer = buf;
    src.loop = true;
    if (o.rate) src.playbackRate.value = o.rate;
    const t0 = this.t + (o.at ?? 0);
    const ft = o.ft ?? 'bandpass';
    if (ft !== 'none') {
      const f = this.ctx.createBiquadFilter();
      f.type = ft;
      f.Q.value = o.q ?? 1;
      const k = o.fixed ? 1 : this.rate;
      this.sweepParam(f.frequency, t0, o.f ?? 1000, o.f2, o.glide ?? end - t0, o.sweep, k);
      src.connect(f).connect(g);
    } else src.connect(g);
    src.start(t0, rnd() * (buf.duration - 0.1));
    src.stop(end);
    this.srcs.push(src);
    return src;
  }

  /** Play a library buffer (pluck/tine) at a midi note. */
  pluck(midi: number, kind: 'harp' | 'tine' | 'bass' | 'pizz', o: EnvOpts & { cents?: number }): void {
    const src = this.ctx.createBufferSource();
    const buf = this.host.lib.pluck(midi, kind);
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = o.g;
    src.playbackRate.value = this.rate * Math.pow(2, (o.cents ?? 0) / 1200);
    const t0 = this.t + (o.at ?? 0);
    const end = t0 + Math.min(buf.duration / src.playbackRate.value, Math.max(0.05, o.d ?? 4));
    if (end < t0 + buf.duration / src.playbackRate.value) {
      g.gain.setValueAtTime(o.g, end - 0.04);
      g.gain.linearRampToValueAtTime(0, end);
    }
    src.connect(g).connect(o.dest ?? this.out);
    src.start(t0);
    src.stop(end + 0.01);
    this.srcs.push(src);
    this.mark(end + 0.02);
  }

  filter(type: BiquadFilterType, f: number, q = 1, dest: AudioNode = this.out, f2?: number, glide = 0.3, at = 0): BiquadFilterNode {
    const n = this.ctx.createBiquadFilter();
    n.type = type;
    n.Q.value = q;
    const t0 = this.t + at;
    n.frequency.setValueAtTime(f * this.rate, t0);
    if (f2 !== undefined) n.frequency.exponentialRampToValueAtTime(Math.max(10, f2 * this.rate), t0 + glide);
    n.connect(dest);
    return n;
  }

  gainNode(value: number, dest: AudioNode = this.out): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = value;
    g.connect(dest);
    return g;
  }

  drive(amount: number, dest: AudioNode = this.out, gain = 1): AudioNode {
    const ws = this.ctx.createWaveShaper();
    ws.curve = this.host.lib.curve(amount) as Float32Array<ArrayBuffer>;
    ws.oversample = 'none';
    if (gain !== 1) {
      const g = this.ctx.createGain();
      g.gain.value = gain;
      ws.connect(g).connect(dest);
    } else ws.connect(dest);
    return ws;
  }

  /** Modulate `param` with an LFO (depth in the param's units). */
  lfo(param: AudioParam, rate: number, depth: number, at = 0, dur = 1, type: OscillatorType = 'sine', depth2?: number): void {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = rate;
    const g = this.ctx.createGain();
    const t0 = this.t + at;
    g.gain.setValueAtTime(depth, t0);
    if (depth2 !== undefined) g.gain.linearRampToValueAtTime(depth2, t0 + dur);
    o.connect(g).connect(param);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
    this.srcs.push(o);
    this.mark(t0 + dur + 0.05);
  }

  /** Additive bell: partials as [ratio, amp, decay] triples (flattened). */
  bell(f: number, partials: number[], g: number, at = 0, dest?: AudioNode, a = 0.002): void {
    for (let i = 0; i + 2 < partials.length; i += 3) {
      this.tone({ f: f * partials[i], g: g * partials[i + 1], d: partials[i + 2], a, at, dest });
    }
  }

  /** Two-operator FM tone (metal, bells, growls). */
  fm(o: EnvOpts & { f: number; ratio: number; index: number; index2?: number; type?: OscillatorType; mtype?: OscillatorType }): void {
    const [g, end] = this.envGain(o);
    const t0 = this.t + (o.at ?? 0);
    const car = this.ctx.createOscillator();
    car.type = o.type ?? 'sine';
    const f = o.f * this.rate;
    car.frequency.value = f;
    const mod = this.ctx.createOscillator();
    mod.type = o.mtype ?? 'sine';
    mod.frequency.value = f * o.ratio;
    const mg = this.ctx.createGain();
    mg.gain.setValueAtTime(f * o.index, t0);
    mg.gain.exponentialRampToValueAtTime(Math.max(0.01, f * (o.index2 ?? o.index * 0.1)), end);
    mod.connect(mg).connect(car.frequency);
    car.connect(g);
    car.start(t0);
    mod.start(t0);
    car.stop(end);
    mod.stop(end);
    this.srcs.push(car, mod);
  }

  /** Send to the shared reverb (0..1). Call once per voice. */
  rev(amount: number): void {
    if (amount <= 0) return;
    if (!this.revSend) {
      this.revSend = this.ctx.createGain();
      this.out.connect(this.revSend).connect(this.host.revIn);
    }
    this.revSend.gain.value = amount;
  }

  /** Send to the shared echo (0..1). */
  dly(amount: number): void {
    if (amount <= 0) return;
    if (!this.dlySend) {
      this.dlySend = this.ctx.createGain();
      this.out.connect(this.dlySend).connect(this.host.dlyIn);
    }
    this.dlySend.gain.value = amount;
  }

  duck(level: number, hold: number, release?: number): void {
    this.host.duck(level, hold, release);
  }

  /** Fast fade and stop (voice stealing / shutdown). */
  steal(now: number): void {
    if (this.dead) return;
    const p = this.out.gain;
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.linearRampToValueAtTime(0, now + 0.03);
    for (const s of this.srcs) {
      try {
        s.stop(now + 0.04);
      } catch {
        /* already stopped */
      }
    }
    this.end = now + 0.05;
  }

  dispose(): void {
    if (this.dead) return;
    this.dead = true;
    for (const s of this.srcs) {
      try {
        s.disconnect();
      } catch {
        /* ignore */
      }
    }
    try {
      this.out.disconnect();
    } catch {
      /* ignore */
    }
    for (const n of this.extra) {
      try {
        n.disconnect();
      } catch {
        /* ignore */
      }
    }
    this.revSend?.disconnect();
    this.dlySend?.disconnect();
    this.srcs.length = 0;
    this.extra.length = 0;
  }
}

export const rand = (lo: number, hi: number): number => lo + rnd() * (hi - lo);
export const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
