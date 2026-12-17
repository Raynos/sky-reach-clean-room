/**
 * Continuous beds: wind rush, hoverboard hum, free-fall roar. The game sets
 * targets every frame; params are glided (setTargetAtTime) at ~30 Hz and a
 * bed's nodes only exist while it is audible (built on demand, torn down
 * after a few silent seconds). No allocation per frame.
 */
import type { Engine } from './engine';
import { clamp01, gustNoise } from './util';

const PARAM_RATE = 1 / 30;
const IDLE_STOP = 3;

function loopNoise(eng: Engine, kind: 'white' | 'pink' | 'brown', rate = 1): AudioBufferSourceNode {
  const s = eng.ctx.createBufferSource();
  s.buffer = eng.lib.noise[kind];
  s.loop = true;
  s.playbackRate.value = rate;
  return s;
}

function filt(eng: Engine, type: BiquadFilterType, f: number, q: number): BiquadFilterNode {
  const n = eng.ctx.createBiquadFilter();
  n.type = type;
  n.frequency.value = f;
  n.Q.value = q;
  return n;
}

function gain(eng: Engine, v: number): GainNode {
  const g = eng.ctx.createGain();
  g.gain.value = v;
  return g;
}

/** glide a param towards v (skips tiny changes to avoid piling automation events) */
function glide(p: AudioParam, v: number, t: number, tc: number): void {
  if (Math.abs(p.value - v) < Math.abs(v) * 0.004 + 1e-5) return;
  p.setTargetAtTime(v, t, tc);
}

abstract class Bed {
  protected alive = false;
  private quietSince = 0;
  protected srcs: AudioScheduledSourceNode[] = [];
  protected nodes: AudioNode[] = [];
  protected out!: GainNode;

  constructor(protected eng: Engine) {}

  protected abstract build(): void;
  protected abstract apply(now: number): void;
  /** loudness the bed wants right now (0 = silent) */
  protected abstract level(): number;

  protected src<T extends AudioScheduledSourceNode>(s: T): T {
    this.srcs.push(s);
    return s;
  }

  protected node<T extends AudioNode>(n: T): T {
    this.nodes.push(n);
    return n;
  }

  update(now: number): void {
    const lv = this.level();
    if (!this.alive) {
      if (lv < 0.002) return;
      this.alive = true;
      this.quietSince = now;
      this.out = this.node(gain(this.eng, 0));
      this.out.connect(this.eng.bedBus);
      this.build();
      for (const s of this.srcs) {
        if (s instanceof AudioBufferSourceNode) s.start(now, Math.random() * 2);
        else s.start(now);
      }
      this.out.gain.setTargetAtTime(1, now, 0.05);
    }
    if (lv >= 0.002) this.quietSince = now;
    else if (now - this.quietSince > IDLE_STOP) {
      this.stop();
      return;
    }
    this.apply(now);
  }

  stop(): void {
    if (!this.alive) return;
    this.alive = false;
    for (const s of this.srcs) {
      try {
        s.stop();
      } catch {
        /* ignore */
      }
      s.disconnect();
    }
    for (const n of this.nodes) n.disconnect();
    this.srcs.length = 0;
    this.nodes.length = 0;
  }
}

/** Air rush that grows with speed; thinner, whistling air at altitude. */
export class WindBed extends Bed {
  speed = 0;
  alt = 0;
  strength = 1;
  sheltered = false;
  /** set once the game starts driving the wind (no wind on the title screen) */
  engaged = false;
  private rushLP!: BiquadFilterNode;
  private rushG!: GainNode;
  private bp1!: BiquadFilterNode;
  private bp2!: BiquadFilterNode;
  private wg1!: GainNode;
  private wg2!: GainNode;

  protected level(): number {
    return this.engaged ? (0.03 + this.speed * this.speed + this.alt * 0.1) * this.strength : 0;
  }

  protected build(): void {
    const e = this.eng;
    const rush = this.src(loopNoise(e, 'pink'));
    this.rushLP = this.node(filt(e, 'lowpass', 500, 0.6));
    this.rushG = this.node(gain(e, 0));
    rush.connect(this.rushLP).connect(this.rushG).connect(this.out);
    const air = this.src(loopNoise(e, 'white', 0.9));
    this.bp1 = this.node(filt(e, 'bandpass', 900, 7));
    this.bp2 = this.node(filt(e, 'bandpass', 1700, 11));
    this.wg1 = this.node(gain(e, 0));
    this.wg2 = this.node(gain(e, 0));
    air.connect(this.bp1).connect(this.wg1).connect(this.out);
    air.connect(this.bp2).connect(this.wg2).connect(this.out);
  }

  protected apply(now: number): void {
    const s = this.speed, a = this.alt;
    const open = this.sheltered ? 0.45 : 1;
    glide(this.out.gain, this.strength, now, 0.18);
    const g1 = gustNoise(now, 1.3), g2 = gustNoise(now * 1.7, 4.1);
    const gust = 0.7 + 0.6 * g1;
    glide(this.rushG.gain, (0.018 + 0.35 * s * s) * (1 - 0.35 * a) * gust * open, now, 0.12);
    glide(this.rushLP.frequency, (350 + 2400 * s + 500 * a + 300 * g2) * open, now, 0.15);
    glide(this.wg1.gain, (0.012 + 0.07 * a + 0.05 * s * a) * (0.5 + g2) * open ** 2, now, 0.2);
    glide(this.bp1.frequency, 700 + 900 * a + 600 * s + 250 * g1, now, 0.25);
    glide(this.wg2.gain, (0.006 + 0.04 * a) * g1 * (0.4 + s) * open ** 2, now, 0.25);
    glide(this.bp2.frequency, 1500 + 1100 * a + 700 * s + 300 * g2, now, 0.3);
  }
}

/** Hoverboard: whirring hum whose pitch follows speed; boost opens it up. */
export class BoardBed extends Bed {
  active = false;
  speed = 0;
  boost = false;
  descent = 0;
  private saw!: OscillatorNode;
  private sub!: OscillatorNode;
  private whirr!: OscillatorNode;
  private lp!: BiquadFilterNode;
  private hum!: GainNode;
  private trem!: OscillatorNode;
  private tremG!: GainNode;
  private hissBP!: BiquadFilterNode;
  private hiss!: GainNode;

  protected level(): number {
    return this.active ? 0.2 + this.speed : 0;
  }

  protected build(): void {
    const e = this.eng, ctx = e.ctx;
    this.lp = this.node(filt(e, 'lowpass', 600, 4));
    this.hum = this.node(gain(e, 0));
    const am = this.node(gain(e, 0.85));
    this.lp.connect(am).connect(this.hum).connect(this.out);
    this.saw = this.src(ctx.createOscillator());
    this.saw.setPeriodicWave(e.lib.waves.reed);
    this.saw.connect(this.lp);
    this.whirr = this.src(ctx.createOscillator());
    this.whirr.type = 'triangle';
    const wg = this.node(gain(e, 0.18));
    this.whirr.connect(wg).connect(this.lp);
    this.sub = this.src(ctx.createOscillator());
    const sg = this.node(gain(e, 0.9));
    this.sub.connect(sg).connect(this.hum);
    this.trem = this.src(ctx.createOscillator());
    this.tremG = this.node(gain(e, 0.15));
    this.trem.connect(this.tremG).connect(am.gain);
    const n = this.src(loopNoise(e, 'pink'));
    this.hissBP = this.node(filt(e, 'bandpass', 1500, 1.5));
    this.hiss = this.node(gain(e, 0));
    n.connect(this.hissBP).connect(this.hiss).connect(this.out);
    this.saw.frequency.value = 70;
    this.sub.frequency.value = 35;
    this.whirr.frequency.value = 210;
    this.trem.frequency.value = 10;
  }

  protected apply(now: number): void {
    const on = this.active ? 1 : 0;
    const s = this.speed;
    const b = this.boost && this.active ? 1 : 0;
    const drop = this.descent;
    const f = 62 + 75 * s + 20 * b - 8 * drop;
    glide(this.saw.frequency, f, now, 0.1);
    glide(this.sub.frequency, f * 0.5, now, 0.1);
    glide(this.whirr.frequency, f * 3.013, now, 0.1);
    glide(this.lp.frequency, 380 + 1800 * s + 1500 * b, now, 0.12);
    glide(this.trem.frequency, 9 + 14 * s, now, 0.2);
    glide(this.hum.gain, on * (0.044 + 0.09 * s + 0.075 * b), now, on ? 0.08 : 0.12);
    glide(this.hissBP.frequency, 1100 + 2600 * s + 1000 * b - 440 * drop, now, 0.12);
    glide(this.hiss.gain, on * (0.02 + 0.12 * s * s + 0.16 * b + 0.15 * drop), now, 0.1);
  }
}

/** Free-fall roar with buffeting. */
export class DiveBed extends Bed {
  amount = 0;
  private lp!: BiquadFilterNode;
  private g1!: GainNode;
  private bp!: BiquadFilterNode;
  private g2!: GainNode;
  private flutter!: GainNode;

  protected level(): number {
    return this.amount;
  }

  protected build(): void {
    const e = this.eng, ctx = e.ctx;
    const am = this.node(gain(e, 0.8));
    am.connect(this.out);
    const lfo = this.src(ctx.createOscillator());
    lfo.frequency.value = 7.3;
    this.flutter = this.node(gain(e, 0));
    lfo.connect(this.flutter).connect(am.gain);
    const roar = this.src(loopNoise(e, 'brown', 0.8));
    this.lp = this.node(filt(e, 'lowpass', 300, 0.8));
    this.g1 = this.node(gain(e, 0));
    roar.connect(this.lp).connect(this.g1).connect(am);
    const hiss = this.src(loopNoise(e, 'pink'));
    this.bp = this.node(filt(e, 'bandpass', 900, 0.7));
    this.g2 = this.node(gain(e, 0));
    hiss.connect(this.bp).connect(this.g2).connect(am);
  }

  protected apply(now: number): void {
    const a = clamp01(this.amount);
    const k = Math.pow(a, 1.4);
    const gust = gustNoise(now * 2.3, 7.7);
    glide(this.g1.gain, 0.7 * k, now, 0.1);
    glide(this.lp.frequency, 280 + 2200 * a + 400 * gust, now, 0.12);
    glide(this.g2.gain, 0.3 * k * (0.6 + 0.6 * gust), now, 0.1);
    glide(this.bp.frequency, 700 + 1600 * a, now, 0.15);
    glide(this.flutter.gain, 0.25 * a, now, 0.2);
  }
}

export class Beds {
  readonly wind: WindBed;
  readonly board: BoardBed;
  readonly dive: DiveBed;
  private last = -1;

  constructor(eng: Engine) {
    this.wind = new WindBed(eng);
    this.board = new BoardBed(eng);
    this.dive = new DiveBed(eng);
  }

  update(now: number): void {
    if (now - this.last < PARAM_RATE) return;
    this.last = now;
    this.wind.update(now);
    this.board.update(now);
    this.dive.update(now);
  }

  stopAll(): void {
    this.wind.stop();
    this.board.stop();
    this.dive.stop();
  }
}
