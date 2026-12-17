/**
 * Sound-effect recipes. Every effect is layered: a transient (click/crack),
 * a body (pitched thump or resonant tone) and a tail (filtered noise, reverb
 * send). `vol` is the mix level of the whole effect relative to the others.
 */
import { CHIME_NOTES } from './music/chimes';
import type { SfxName } from './types';
import { midiToFreq as mf } from './util';
import { pick, rand, type Voice } from './voice';

export interface Recipe {
  /** mix level */
  vol: number;
  /** random pitch variation per play (fraction), default 0.04 */
  vary?: number;
  /** reverb send */
  rev?: number;
  /** echo send */
  dly?: number;
  /** minimum seconds between two plays of this effect (extra plays are skipped) */
  cool?: number;
  fn: (v: Voice, p: number) => void;
}

const PENTA = [0, 2, 4, 7, 9];
/** D-major pentatonic note at/above `base` + step */
const penta = (base: number, step: number): number => base + Math.floor(step / 5) * 12 + PENTA[((step % 5) + 5) % 5];

// ───────────────────────── shared building blocks ─────────────────────────

function thump(v: Voice, f0: number, f1: number, d: number, g: number, at = 0): void {
  v.tone({ f: f0, f2: f1, glide: d * 0.6, d, g, at, a: 0.002 });
}

function click(v: Voice, f: number, d: number, g: number, at = 0, q = 0.8): void {
  v.noise({ kind: 'white', ft: 'highpass', f, q, d, g, at, a: 0.001 });
}

function snap(v: Voice, f: number, d: number, g: number, at = 0, q = 2): void {
  v.noise({ kind: 'white', ft: 'bandpass', f, q, d, g, at, a: 0.001 });
}

/** Band-passed pink-noise whoosh rising from f0 to f1 then falling to f2. */
function whoosh(v: Voice, f0: number, f1: number, f2: number, rise: number, fall: number, g: number, q = 1.3, at = 0): void {
  v.noise({ kind: 'pink', ft: 'bandpass', f: f0, f2: f1, glide: rise, sweep: [fall, f2], q, at, g, env: [rise, 1, fall, 0] });
}

function debris(v: Voice, f: number, d: number, g: number, at = 0): void {
  v.noise({ kind: 'crackle', ft: 'bandpass', f, q: 0.6, d, g, at, a: 0.005 });
}

function boom(v: Voice, fTop: number, fEnd: number, d: number, g: number, at = 0, drive = 0): void {
  const dest = drive > 0 ? v.drive(drive, v.out, 0.8) : v.out;
  v.noise({ kind: 'brown', ft: 'lowpass', f: fTop, f2: fEnd, glide: d * 0.7, q: 0.7, d, g, at, a: 0.003, dest });
}

function sparkle(v: Voice, base: number, steps: number[], spacing: number, g: number, at = 0): void {
  for (let i = 0; i < steps.length; i++) v.pluck(penta(base, steps[i]), 'tine', { g: g * (1 - i * 0.06), d: 2, at: at + i * spacing });
}

function hitBody(v: Voice, p: number, f0 = 160): void {
  click(v, 2600, 0.02, 0.6 + 0.3 * p);
  thump(v, f0 * (1 + 0.2 * p), 60, 0.12 + 0.06 * p, 0.9);
  v.noise({ kind: 'pink', ft: 'bandpass', f: 1100, q: 1.2, d: 0.08, g: 0.55, a: 0.002 });
  snap(v, 3000, 0.04, 0.35, 0.002, 0.8);
  v.noise({ kind: 'pink', ft: 'bandpass', f: 2000, f2: 700, q: 1, d: 0.2, g: 0.18, at: 0.01, a: 0.01 });
}

function fanSwing(v: Voice, c: number, up: boolean, big: boolean): void {
  const rise = big ? 0.07 : 0.045;
  const fall = big ? 0.25 : 0.14;
  whoosh(v, up ? c * 0.5 : c * 1.5, up ? c * 1.6 : c * 0.9, up ? c * 0.8 : c * 0.45, rise, fall, 0.85, 1.6);
  click(v, 3800, 0.03, big ? 0.35 : 0.22, 0.01);
  v.noise({ kind: 'white', ft: 'bandpass', f: 6000, q: 3, a: 0.02, d: 0.08, g: 0.12, at: 0.01 });
  if (big) {
    thump(v, 120, 60, 0.15, 0.35, 0.04);
    v.noise({ kind: 'pink', ft: 'bandpass', f: 400, f2: 900, glide: 0.1, q: 1, a: 0.05, d: 0.2, g: 0.4 });
  }
}

/** Vocal-ish source through three formant band-passes. */
function formants(v: Voice, fs: [number, number][], g = 1): GainNode {
  const first = v.filter('bandpass', fs[0][0], fs[0][1]);
  const bus = v.gainNode(g, first);
  for (let i = 1; i < fs.length; i++) bus.connect(v.filter('bandpass', fs[i][0], fs[i][1]));
  return bus;
}

// ───────────────────────── the table ─────────────────────────

// The three phrases are heard first as objects, then inside the collars.
// Stone keeps the downbeat. The shell answers just behind it. Brass lands
// the rising figure on D with the existing victory theme.
function chime(v: Voice, band: number, at: number, gain = 1): void {
  const notes = CHIME_NOTES[band];
  for (let i = 0; i < notes.length; i++) {
    const t = at + i * [.27, .188, .127][band];
    const f = mf(notes[i]);
    if (band === 0) {
      v.bell(f, [.5,.221,1.7, 1,1,1.6, 2.03,.263,.9, 2.74,.11,.23, 4.06,.07,.13], .168 * gain, t);
      v.noise({kind:'pink',ft:'bandpass',f:f*3.23,q:4,at:t,d:.24,g:.24*gain});
    } else if (band === 1) {
      v.tone({f:f*.963,f2:f,glide:.102,at:t,a:.084,hold:.053,d:.518,g:.16*gain,vib:[4.9,8]});
      v.tone({f:f*2.01,f2:f*2,glide:.108,at:t+.063,a:.151,d:.535,g:.03*gain});
      v.noise({kind:'pink',ft:'bandpass',f:f*2.31,f2:f,q:5,at:t,a:.046,d:.34,g:.17*gain});
    } else {
      v.bell(f,[1,1,1.08,1.002,.38,1.31, 2,.39,.47, 3.014,.12,.36, 4.327,.073,.087],.102*gain,t);
      v.pluck(notes[i]-12,'tine',{at:t+.01,g:.101*gain,d:.59});
    }
  }
}

export const SFX: Record<SfxName, Recipe> = {
  captive_wind: {
    vol:.58,rev:.36,dly:.11,vary:0,cool:.51,
    fn(v,p){
      const f=mf([62,69,74][Math.round(2*p)]);
      for(let j=0;j<2;j++){
        const at=.37*j;
        v.tone({f:f*.937,f2:f*(j===0?1:1.12246),glide:.143,at,a:.079,hold:.087,d:.446,g:.133,vib:[6,14]});
        v.noise({kind:'pink',ft:'bandpass',f:f*1.619,f2:f*2,q:7,at,a:.092,d:.34,g:.21});
      }
    },
  },
  chime_depths:{vol:.705,rev:.602,dly:.081,vary:0,fn:v=>chime(v,0,.137)},
  chime_tides:{vol:.721,rev:.622,dly:.164,vary:0,fn:v=>chime(v,1,.163)},
  chime_gale:{vol:.603,rev:.554,dly:.118,vary:0,fn:v=>chime(v,2,.19)},
  three_winds:{
    vol:.634,rev:.48,dly:.091,vary:0,
    fn(v){
      v.duck(0.22, 4.45, 1.5);
      v.noise({kind:'pink',ft:'bandpass',f:420,f2:720,a:.18,d:.85,g:.12});
      chime(v,0,1.18);
      chime(v,1,1.49,.91);
      chime(v,2,1.971,.76);
      v.tone({f:mf(50),at:2.343,a:.163,d:2.44,g:.167});
      v.noise({kind:'pink',ft:'bandpass',f:610,f2:2680,at:1.46,a:.74,d:2.21,g:.18});
    },
  },
  gale_draw: {
    vol: 0.62, rev: 0.16, vary: 0.028,
    fn(v, p) {
      const low = 190 + p * 84;
      v.noise({ kind: 'pink', ft: 'bandpass', f: low, f2: 1260, glide: 0.44, q: 1, a: 0.15, hold: 0.18, d: 0.31, g: 0.47 });
      v.noise({ kind: 'crackle', ft: 'bandpass', f: 1750, f2: 820, q: 1.2, a: 0.025, d: 0.18, g: 0.2 });
      v.tone({ f: 165, f2: 222, glide: 0.37, type: 'triangle', a: 0.11, d: 0.45, g: 0.1 + 0.09 * p });
      v.duck(0.79, 0.63);
    },
  },
  gale_burst: {
    vol: 0.73, rev: 0.24, vary: 0.03,
    fn(v, p) {
      snap(v, 2080, 0.055, 0.65);
      thump(v, 132 + p * 16, 55, 0.35, 0.66);
      whoosh(v, 830, 2050, 330, 0.045, 0.64, 0.75, 0.85);
      v.noise({ kind: 'brown', ft: 'bandpass', f: 135, f2: 330, q: 0.8, a: 0.1, d: 0.77, g: 0.37 * p });
    },
  },
  // The first click is the pawl. The strain and stop of the rope follow it.
  rigging_latch: {
    vol: 0.52, rev: 0.1, vary: 0.025,
    fn(v, p) {
      click(v, 1850 + 460 * p, 0.034, 0.61);
      v.noise({ kind: 'crackle', ft: 'bandpass', f: 1220, f2: 460, q: 1.6, a: 0.028, d: 0.15, g: 0.44 });
      thump(v, 181, 68, 0.14, 0.48, 0.13);
      click(v, 2460 + p * 620, 0.03, 0.44, 0.16);
    },
  },
  rigging_pull: {
    vol: 0.55, rev: 0.13, vary: 0.035,
    fn(v, p) {
      for (let i = 0; i < 3; i++) {
        const at = i * (0.17 + 0.035 * i);
        click(v, 1770 + 410 * i, 0.033, 0.63 - i * 0.1, at);
        v.noise({ kind: 'crackle', ft: 'bandpass', f: 980 + i * 320, q: 1.4, a: 0.012, d: 0.075, g: 0.3, at });
      }
      v.noise({ kind: 'pink', ft: 'bandpass', f: 160, f2: 520, q: 2.1, a: 0.17, d: 0.42, g: 0.35 + 0.1 * p });
    },
  },
  kite_touchdown: {
    vol: 0.41, rev: 0.12, vary: 0.073,
    fn(v, p) {
      thump(v, 153 + p * 83, 67, 0.16, 0.54);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 740 + p * 640, f2: 720, q: 1.45, d: 0.13, g: 0.61 });
      whoosh(v, 1610, 970, 540, 0.04, 0.22, 0.44, 1, 0.05);
      click(v, 2700, 0.03, 0.27, 0.14);
    },
  },
  practice_kite_hit: {
    vol: 0.62, rev: 0.16, vary: 0.018,
    fn(v, p) {
      snap(v, 3200, 0.024, 0.26 + 0.12 * p);
      v.bell(740, [1, 0.87, 0.39, 2.012, 0.25, 0.18, 2.76, 0.13, 0.075], 0.33);
      whoosh(v, 1350, 2580, 780, 0.032, 0.21, 0.35, 1.1, 0.018);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1480, q: 1.4, a: 0.017, d: 0.14, g: 0.18, at: 0.085 });
    },
  },
  collar_impact: {
    vol: 0.51, rev: 0.18, vary: 0.035,
    fn(v, p) {
      click(v, 3480, 0.021, 0.54);
      v.bell(346 + p * 170, [1, 0.6, 0.19, 2.02, 0.45, 0.14, 3.17, 0.23, 0.087], 0.25);
      v.noise({ kind: 'crackle', ft: 'bandpass', f: 2230, q: 2.1, d: 0.08, g: 0.19 });
    },
  },
  // ── movement ──
  step_grass: {
    vol: 0.5, vary: 0.12, cool: 0.04,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'highpass', f: 2400, q: 0.7, a: 0.006, d: 0.07, g: 0.6 });
      v.noise({ kind: 'white', ft: 'bandpass', f: 5200, q: 1.5, d: 0.04, g: 0.3, at: 0.014 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, d: 0.05, g: 0.5 });
    },
  },
  step_wood: {
    vol: 0.2, vary: 0.1, cool: 0.04,
    fn: (v) => {
      thump(v, 200, 150, 0.09, 0.55);
      v.tone({ type: 'triangle', f: 430, f2: 380, d: 0.05, g: 0.18 });
      snap(v, 1400, 0.035, 0.45);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 260, d: 0.07, g: 0.4 });
    },
  },
  step_water: {
    vol: .29, vary: .113, cool: .04, rev: .091,
    fn: (v) => {
      // Heel breaks the water, then a little spray and rising bubbles.
      thump(v, 213, 89, .084, .384);
      v.noise({ kind:'brown', ft:'bandpass', f:633, f2:207, q:.72, a:.006, d:.154, g:.67 });
      v.noise({ kind:'white', ft:'bandpass', f:1343, f2:4778, q:1.713, at:.015, a:.027, d:.122, g:.246 });
      for (let n = 0; n < 4; n++) {
        const f = rand(436, 1230);
        v.tone({ f, f2:f*1.87, glide:.031, a:.004, d:.034, g:.092, at:.037+n*.034+rand(0,.024) });
      }
    },
  },
  step_stone: {
    vol: 0.26, vary: 0.1, cool: 0.04,
    fn: (v) => {
      click(v, 3000, 0.025, 0.5);
      v.noise({ kind: 'white', ft: 'bandpass', f: 900, q: 1.2, d: 0.05, g: 0.35 });
      thump(v, 130, 80, 0.05, 0.35);
      debris(v, 4000, 0.05, 0.25);
    },
  },
  jump: {
    vol: 0.5,
    fn: (v) => {
      v.noise({ kind: 'brown', ft: 'lowpass', f: 420, d: 0.08, g: 0.6 });
      v.noise({ kind: 'white', ft: 'bandpass', f: 1200, f2: 2600, q: 0.9, a: 0.02, d: 0.14, g: 0.3 });
      whoosh(v, 600, 1800, 1200, 0.05, 0.15, 0.35, 1.5);
    },
  },
  air_jump: {
    vol: 0.3, rev: 0.25, dly: 0.12,
    fn: (v) => {
      whoosh(v, 500, 2200, 900, 0.04, 0.2, 0.6, 1.2);
      v.tone({ f: 620, f2: 1240, a: 0.01, d: 0.25, g: 0.1 });
      v.tone({ f: 930, f2: 1860, a: 0.01, d: 0.2, g: 0.06, at: 0.03 });
      v.pluck(86, 'tine', { g: 0.15, d: 1, at: 0.02 });
    },
  },
  land: {
    vol: 0.4,
    fn: (v, p) => {
      thump(v, 95, 48, 0.12, 0.8);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 600, d: 0.09, g: 0.6 + 0.3 * p });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1800, q: 1, d: 0.06, g: 0.25 });
    },
  },
  land_hard: {
    vol: 0.5, rev: 0.15,
    fn: (v) => {
      thump(v, 80, 35, 0.3, 1);
      v.tone({ type: 'triangle', f: 55, f2: 30, d: 0.35, g: 0.5 });
      boom(v, 900, 200, 0.35, 0.8);
      debris(v, 2500, 0.25, 0.35, 0.03);
      v.duck(0.75, 0.15);
    },
  },
  dodge: {
    vol: 0.45, vary: 0.06,
    fn: (v) => {
      whoosh(v, 400, 2400, 700, 0.06, 0.16, 0.9, 1.3);
      snap(v, 3000, 0.05, 0.2);
      snap(v, 2600, 0.05, 0.15, 0.07);
    },
  },

  // ── board / flight ──
  board_land: {
    vol: 0.37, rev: 0.14, cool: 0.09,
    fn(v, p) {
      thump(v, 130 - 34 * p, 66 - 19 * p, 0.10 + 0.10 * p, 0.39 + 0.54 * p);
      v.tone({ type: 'triangle', f: 268 - 52 * p, f2: 81, glide: 0.12, a: 0.007, d: 0.15, g: 0.15 + 0.2 * p });
      whoosh(v, 1700, 770 + 620 * p, 420, 0.018, 0.12 + 0.08 * p, 0.37 + 0.25 * p, 1.7);
      if (p > 0.75) v.duck(0.86, 0.10);
    },
  },
  board_scrub: {
    vol: 0.30, rev: 0.1, cool: 0.14,
    fn(v, p) {
      click(v, 2420, 0.022, 0.48);
      v.noise({ kind: 'crackle', ft: 'bandpass', f: 2000 + p * 650, f2: 800, glide: 0.12, q: 1.2, d: 0.14, g: 0.68 });
      thump(v, 170, 78, 0.12, 0.42 + 0.31 * p);
    },
  },
  board_mount: {
    vol: 0.36, rev: 0.2,
    fn: (v) => {
      const lp = v.filter('lowpass', 300, 3, v.out, 1500, 0.35);
      v.tone({ type: 'sawtooth', f: 55, f2: 110, glide: 0.3, a: 0.05, d: 0.45, g: 0.25, dest: lp });
      v.tone({ f: 110, f2: 220, glide: 0.3, a: 0.05, d: 0.4, g: 0.3 });
      click(v, 4000, 0.02, 0.5);
      thump(v, 160, 90, 0.08, 0.5);
      whoosh(v, 400, 1600, 900, 0.08, 0.25, 0.4);
      v.pluck(81, 'tine', { g: 0.15, d: 1, at: 0.18 });
      v.pluck(88, 'tine', { g: 0.12, d: 1, at: 0.24 });
    },
  },
  board_dismount: {
    vol: 0.3,
    fn: (v) => {
      const lp = v.filter('lowpass', 1200, 2, v.out, 300, 0.35);
      v.tone({ type: 'sawtooth', f: 110, f2: 50, a: 0.01, d: 0.35, g: 0.25, dest: lp });
      thump(v, 140, 70, 0.1, 0.55, 0.05);
      whoosh(v, 1400, 900, 400, 0.04, 0.2, 0.35);
    },
  },
  board_boost: {
    vol: 0.48, rev: 0.2,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 600, f2: 3000, glide: 0.25, q: 0.8, a: 0.04, hold: 0.15, d: 0.5, g: 0.7 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 500, f2: 1500, glide: 0.2, a: 0.02, d: 0.5, g: 0.6 });
      const lp = v.filter('lowpass', 2000, 1);
      v.tone({ type: 'sawtooth', f: 90, f2: 240, glide: 0.4, a: 0.02, d: 0.5, g: 0.15, dest: lp });
      thump(v, 50, 80, 0.3, 0.4);
      v.tone({ f: 1200, f2: 2400, a: 0.02, d: 0.3, g: 0.05, at: 0.05 });
      v.duck(0.85, 0.2);
    },
  },
  glow_enter: {
    vol: 0.38, rev: 0.5, dly: 0.25,
    fn: (v) => {
      const notes = [74, 78, 81, 85, 88];
      for (let i = 0; i < notes.length; i++) {
        v.tone({ f: mf(notes[i]), a: 0.15, d: 1.4, g: 0.11, at: i * 0.03, vib: [5, 8] });
      }
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2000, f2: 5000, q: 2, a: 0.1, d: 0.6, g: 0.2 });
    },
  },
  windriver_enter: {
    vol: 0.52, rev: 0.4,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 300, f2: 2500, glide: 0.4, q: 0.7, a: 0.25, d: 1.1, g: 0.8 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, f2: 1200, glide: 0.4, a: 0.2, d: 1.0, g: 0.7 });
      for (const m of [62, 69, 76]) v.tone({ type: 'triangle', f: mf(m), a: 0.3, d: 1.5, g: 0.07 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1400, f2: 2100, q: 12, a: 0.2, d: 1.0, g: 0.3 });
      v.duck(0.8, 0.6);
    },
  },
  updraft: {
    vol: 0.42, rev: 0.3,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 250, f2: 2800, glide: 1.0, q: 1.2, a: 0.3, d: 0.9, g: 0.8 });
      v.tone({ f: 220, f2: 660, a: 0.2, d: 0.9, g: 0.07 });
      v.tone({ f: 330, f2: 990, a: 0.2, d: 0.85, g: 0.045, at: 0.05 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 200, f2: 800, a: 0.2, d: 0.9, g: 0.4 });
    },
  },
  dive_start: {
    vol: 0.42,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2500, f2: 600, q: 0.8, g: 0.7, env: [0.35, 1, 0.4, 0] });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 400, f2: 1200, g: 0.6, env: [0.4, 1, 0.4, 0] });
      v.tone({ f: 900, f2: 300, a: 0.1, d: 0.6, g: 0.05 });
    },
  },
  catch: {
    vol: 0.62, rev: 0.45, dly: 0.2,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 300, f2: 2600, glide: 0.35, sweep: [0.6, 500], q: 0.9, g: 0.9, env: [0.3, 1, 0.65, 0] });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 200, f2: 1500, glide: 0.3, sweep: [0.5, 400], g: 0.7, env: [0.25, 1, 0.6, 0] });
      const lp = v.filter('lowpass', 2000, 1.5);
      v.tone({ type: 'sawtooth', f: 60, f2: 140, glide: 0.4, a: 0.15, d: 0.8, g: 0.2, dest: lp });
      v.tone({ f: 40, f2: 70, glide: 0.3, a: 0.05, d: 0.6, g: 0.5 });
      for (const m of [62, 69, 74, 78]) {
        v.tone({ f: mf(m), a: 0.08, d: 1.2, g: 0.06, at: 0.25, vib: [5, 6] });
        v.tone({ type: 'triangle', f: mf(m), a: 0.08, d: 1.0, g: 0.04, at: 0.25, detune: 7 });
      }
      const harp = [74, 78, 81, 86];
      for (let i = 0; i < harp.length; i++) v.pluck(harp[i], 'harp', { g: 0.25, d: 2, at: 0.28 + i * 0.06 });
      v.duck(0.65, 0.8);
    },
  },
  cloud_catch: {
    vol: 0.5, rev: 0.5,
    fn: (v) => {
      v.noise({ kind: 'brown', ft: 'lowpass', f: 600, f2: 150, a: 0.02, d: 0.8, g: 0.9 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 900, q: 0.6, a: 0.03, d: 0.5, g: 0.3 });
      const down = [81, 78, 74, 69];
      for (let i = 0; i < down.length; i++) v.pluck(down[i], 'tine', { g: 0.25, d: 2, at: 0.25 + i * 0.15 });
      v.tone({ f: 50, a: 0.05, d: 0.6, g: 0.3 });
      v.duck(0.5, 1);
    },
  },

  // ── melee ──
  fan_swing1: { vol: 0.55, vary: 0.06, fn: (v) => fanSwing(v, 1300, true, false) },
  fan_swing2: { vol: 0.55, vary: 0.06, fn: (v) => fanSwing(v, 1550, false, false) },
  fan_swing3: { vol: 0.55, vary: 0.06, fn: (v) => fanSwing(v, 1150, true, false) },
  fan_swing4: { vol: 0.6, vary: 0.05, rev: 0.15, fn: (v) => fanSwing(v, 850, true, true) },
  fan_hit: {
    vol: 0.85, rev: 0.1, cool: 0.02,
    fn: (v, p) => hitBody(v, p, 160),
  },
  gust: {
    vol: 0.58, rev: 0.3,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 300, f2: 1800, glide: 0.08, sweep: [0.5, 400], q: 0.7, g: 1, env: [0.05, 1, 0.6, 0] });
      boom(v, 900, 200, 0.5, 0.8);
      thump(v, 90, 45, 0.2, 0.6);
      snap(v, 2500, 0.05, 0.3, 0, 1);
      snap(v, 2200, 0.05, 0.25, 0.05, 1);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1600, f2: 900, q: 10, d: 0.4, g: 0.3, a: 0.02 });
      v.duck(0.8, 0.2);
    },
  },
  glaive_swing: {
    vol: 0.45, vary: 0.05,
    fn: (v) => {
      whoosh(v, 350, 1100, 450, 0.07, 0.22, 0.9, 1.4);
      v.fm({ f: 2800, ratio: 1.41, index: 2, d: 0.25, g: 0.04, at: 0.03, a: 0.02 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, d: 0.15, g: 0.3, a: 0.03 });
    },
  },
  glaive_hit: {
    vol: 0.9, rev: 0.15, cool: 0.02,
    fn: (v, p) => {
      v.noise({ kind: 'white', ft: 'bandpass', f: 3500, f2: 1500, q: 1, d: 0.08, g: 0.6 });
      thump(v, 180 * (1 + 0.2 * p), 80, 0.12, 0.8);
      v.bell(1850, [1, 1, 0.35, 2.76, 0.5, 0.2, 5.4, 0.3, 0.1], 0.1);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 900, q: 1.2, d: 0.1, g: 0.5 });
    },
  },
  whirl: {
    vol: 0.5, rev: 0.25,
    fn: (v) => {
      const bp = v.filter('bandpass', 700, 1.6);
      const amp = v.gainNode(0.6, bp);
      v.noise({ kind: 'pink', ft: 'none', g: 1, env: [0.1, 1, 0.4, 0.9, 0.3, 0], dest: amp });
      v.lfo(bp.frequency, 6.5, 450, 0, 0.8);
      v.lfo(amp.gain, 6.5, 0.4, 0, 0.8);
      for (let i = 0; i < 3; i++) v.fm({ f: 2600 + i * 200, ratio: 1.41, index: 1.5, d: 0.2, g: 0.03, at: 0.08 + i * 0.15, a: 0.03 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, g: 0.4, env: [0.2, 1, 0.6, 0] });
    },
  },
  maul_swing: {
    vol: 0.5,
    fn: (v) => {
      whoosh(v, 180, 600, 220, 0.12, 0.3, 1, 1.2);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 250, g: 0.6, env: [0.12, 1, 0.3, 0] });
    },
  },
  maul_slam: {
    vol: 0.82, rev: 0.3,
    fn: (v, p) => {
      thump(v, 70, 28, 0.5, 1);
      v.tone({ type: 'triangle', f: 110, f2: 40, d: 0.3, g: 0.6 });
      click(v, 1800, 0.04, 0.8);
      boom(v, 1500, 120, 0.9, 1, 0, 2);
      debris(v, 1800, 0.5, 0.5, 0.04);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 160, a: 0.1, d: 1.2, g: 0.5 + 0.3 * p, rate: 0.7 });
      v.duck(0.55, 0.3);
    },
  },
  hit_crit: {
    vol: 0.58, rev: 0.3, dly: 0.15, cool: 0.03,
    fn: (v) => {
      thump(v, 200, 60, 0.18, 1);
      snap(v, 2500, 0.03, 0.8, 0, 1);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1000, q: 1, d: 0.12, g: 0.5 });
      v.bell(2637, [1, 1, 0.5, 2.01, 0.4, 0.3, 3.03, 0.25, 0.2], 0.12, 0.01);
      v.pluck(93, 'tine', { g: 0.2, d: 1.5, at: 0.02 });
      v.noise({ kind: 'white', ft: 'highpass', f: 7000, d: 0.15, g: 0.18, a: 0.005 });
      v.duck(0.8, 0.15);
    },
  },
  hit_stone: {
    vol: 0.65, cool: 0.02,
    fn: (v) => {
      snap(v, 2600, 0.04, 0.8);
      v.tone({ f: 340, f2: 260, d: 0.07, g: 0.4 });
      v.tone({ type: 'triangle', f: 900, d: 0.03, g: 0.15 });
      debris(v, 3000, 0.12, 0.4);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 200, d: 0.06, g: 0.4 });
    },
  },
  knock_off: {
    vol: 0.48, rev: 0.35, dly: 0.2,
    fn: (v) => {
      v.tone({ f: 300, f2: 700, d: 0.06, g: 0.4 });
      snap(v, 2000, 0.03, 0.3);
      v.tone({ f: 1900, f2: 260, glide: 1.5, a: 0.05, hold: 1.2, d: 0.4, g: 0.2, vib: [7, 25] });
      v.tone({ type: 'triangle', f: 2850, f2: 390, glide: 1.5, a: 0.05, hold: 1.2, d: 0.4, g: 0.03 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2400, f2: 500, q: 1, a: 0.2, d: 1.3, g: 0.25 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 400, d: 0.4, g: 0.5, at: 1.65 });
      v.pluck(86, 'tine', { g: 0.2, d: 1.5, at: 1.75 });
      v.pluck(90, 'tine', { g: 0.18, d: 1.5, at: 1.85 });
    },
  },

  // ── ranged ──
  xbow_pump: {
    vol: 0.38, vary: 0.03,
    fn: (v, p) => {
      const k = 1 + p * 0.5;
      v.noise({ kind: 'pink', ft: 'bandpass', f: 500 * k, f2: 1100 * k, glide: 0.15, q: 2, g: 0.7, env: [0.12, 1, 0.2, 0] });
      for (const t of [0.05, 0.09, 0.13]) click(v, 3000, 0.012, 0.5, t);
      v.tone({ type: 'triangle', f: 180 * (1 + p * 0.8), f2: 210 * (1 + p * 0.8), a: 0.05, d: 0.25, g: 0.12 });
      const bp = v.filter('bandpass', 900, 6);
      v.tone({ type: 'sawtooth', f: 70, f2: 90, d: 0.12, g: 0.1, dest: bp });
    },
  },
  xbow_fire: {
    vol: 0.55, rev: 0.2,
    fn: (v, p) => {
      v.pluck(45 + Math.round(p * 5), 'pizz', { g: 0.5, d: 0.6 });
      v.tone({ type: 'triangle', f: 220, f2: 110, d: 0.12, g: 0.4 });
      click(v, 2000, 0.03, 0.6);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1200, f2: 400, q: 1, d: 0.2, g: 0.3 + 0.4 * p });
      if (p > 0.66) {
        thump(v, 75, 30, 0.5, 1.1 * p);
        boom(v, 1200, 100, 0.7, p);
        v.noise({ kind: 'pink', ft: 'bandpass', f: 300, f2: 2000, glide: 0.06, sweep: [0.4, 300], q: 0.6, g: 0.8 * p, env: [0.04, 1, 0.45, 0] });
        v.duck(0.6, 0.25);
      }
    },
  },
  bolt_hit: {
    vol: 0.65, cool: 0.02,
    fn: (v, p) => {
      thump(v, 220, 90, 0.08, 0.8);
      snap(v, 2800, 0.03, 0.7, 0, 1.5);
      v.tone({ type: 'triangle', f: 520, d: 0.25, g: 0.08, vib: [28, 60] });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 700, d: 0.08, g: 0.4 + 0.3 * p });
    },
  },
  hawk_launch: {
    vol: 0.38, rev: 0.2,
    fn: (v) => {
      const fl = v.gainNode(0.5);
      v.noise({ kind: 'white', ft: 'bandpass', f: 2500, q: 1, d: 0.4, g: 0.5, a: 0.01, dest: fl });
      v.lfo(fl.gain, 22, 0.5, 0, 0.45, 'square');
      whoosh(v, 500, 2500, 1500, 0.05, 0.3, 0.6);
      v.tone({ type: 'triangle', f: 330, f2: 500, d: 0.1, g: 0.2 });
      v.tone({ f: 2400, f2: 1900, at: 0.15, d: 0.18, g: 0.05, vib: [30, 40] });
    },
  },
  hawk_cry: {
    vol: 0.22, vary: 0.06, rev: 0.4, dly: 0.25,
    fn: (v) => {
      const bp = v.filter('bandpass', 2600, 3);
      v.tone({ type: 'sawtooth', f: 2300, f2: 1700, glide: 0.5, a: 0.03, hold: 0.15, d: 0.3, g: 0.12, vib: [35, 45], dest: bp });
      v.tone({ f: 2300, f2: 1700, glide: 0.5, a: 0.03, hold: 0.15, d: 0.3, g: 0.25, vib: [35, 45] });
      v.tone({ type: 'sawtooth', f: 2500, f2: 2000, glide: 0.3, a: 0.02, d: 0.22, g: 0.08, at: 0.55, vib: [38, 40], dest: bp });
      v.tone({ f: 2500, f2: 2000, glide: 0.3, a: 0.02, d: 0.22, g: 0.16, at: 0.55, vib: [38, 40] });
    },
  },
  hawk_hit: {
    vol: 0.44, cool: 0.02,
    fn: (v) => {
      snap(v, 3000, 0.15, 0.6, 0, 0.8);
      debris(v, 3500, 0.2, 0.3);
      thump(v, 180, 80, 0.1, 0.7);
      v.noise({ kind: 'pink', ft: 'lowpass', f: 1200, d: 0.2, g: 0.4 });
    },
  },
  spark_fire: {
    vol: 0.55, rev: 0.25, cool: 0.04,
    fn: (v) => {
      click(v, 4500, 0.015, 0.6);
      v.noise({ kind: 'crackle', ft: 'highpass', f: 3000, d: 0.08, g: 0.6, at: 0.005 });
      v.noise({ kind: 'white', ft: 'bandpass', f: 1500, q: 0.5, d: 0.12, g: 1, at: 0.02, dest: v.drive(3, v.out, 0.7) });
      boom(v, 900, 150, 0.35, 0.9, 0.02);
      thump(v, 120, 45, 0.2, 0.7, 0.02);
      v.tone({ f: 3200, f2: 1400, d: 0.12, g: 0.05, at: 0.02 });
      v.duck(0.85, 0.1);
    },
  },
  reload: {
    vol: 0.55,
    fn: (v) => {
      snap(v, 3500, 0.02, 0.7, 0, 3);
      v.tone({ f: 1800, d: 0.02, g: 0.15 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2500, a: 0.06, d: 0.1, at: 0.12, g: 0.4 });
      v.noise({ kind: 'crackle', ft: 'highpass', f: 4000, at: 0.25, a: 0.03, d: 0.25, g: 0.2 });
      snap(v, 1800, 0.05, 0.5, 0.55, 4);
      snap(v, 3200, 0.02, 0.7, 0.75, 3);
      snap(v, 2800, 0.02, 0.6, 0.8, 3);
      v.bell(2900, [1, 1, 0.08, 2.4, 0.4, 0.05], 0.06, 0.8);
    },
  },
  draw: {
    vol: 0.36,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1500, f2: 3000, a: 0.05, d: 0.15, g: 0.5 });
      whoosh(v, 600, 1600, 1000, 0.05, 0.12, 0.3, 1.3, 0.03);
      snap(v, 3200, 0.02, 0.6, 0.18, 4);
      v.tone({ f: 2400, d: 0.06, g: 0.04, at: 0.18 });
    },
  },
  holster: {
    vol: 0.34,
    fn: (v) => {
      whoosh(v, 1600, 1200, 600, 0.04, 0.12, 0.3);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 3000, f2: 1500, a: 0.03, d: 0.12, g: 0.4 });
      thump(v, 200, 120, 0.06, 0.5, 0.14);
      snap(v, 3000, 0.02, 0.5, 0.16, 4);
    },
  },

  // ── player ──
  hurt: {
    vol: 0.7, cool: 0.08,
    fn: (v, p) => {
      thump(v, 140, 55, 0.15, 1);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 800, q: 0.8, d: 0.1, g: 0.6 });
      snap(v, 2200, 0.03, 0.4, 0, 1);
      v.tone({ f: 330, f2: 264, d: 0.22, g: 0.07 + 0.04 * p });
      v.tone({ f: 349, f2: 280, d: 0.22, g: 0.07 + 0.04 * p });
      v.duck(0.8, 0.15);
    },
  },
  death: {
    vol: 0.58, rev: 0.5, dly: 0.2,
    fn: (v) => {
      thump(v, 120, 40, 0.6, 1);
      boom(v, 800, 100, 1.2, 0.8);
      const fall = [74, 72, 69, 65];
      for (let i = 0; i < fall.length; i++) {
        v.tone({ type: 'flute', f: mf(fall[i]), a: 0.06, d: i === 3 ? 1.4 : 0.5, g: 0.12, at: 0.3 + i * 0.35, vib: [5, 10] });
      }
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1200, f2: 300, a: 0.4, d: 1.6, g: 0.3 });
      v.duck(0.3, 2.5, 1.5);
    },
  },
  tonic: {
    vol: 0.38, rev: 0.3,
    fn: (v) => {
      for (let i = 0; i < 5; i++) {
        const f = rand(300, 450);
        v.tone({ f, f2: f * 1.8, a: 0.005, d: 0.06, g: 0.4, at: i * 0.09 });
      }
      v.noise({ kind: 'pink', ft: 'bandpass', f: 800, q: 3, a: 0.05, d: 0.35, g: 0.15 });
      sparkle(v, 81, [0, 2, 4, 5], 0.07, 0.2, 0.45);
      v.tone({ f: 1760, f2: 2640, at: 0.45, a: 0.1, d: 0.6, g: 0.035, vib: [6, 15] });
    },
  },
  respawn: {
    vol: 0.38, rev: 0.5, dly: 0.25,
    fn: (v) => {
      const up = [62, 69, 74, 78, 81, 86];
      for (let i = 0; i < up.length; i++) v.tone({ f: mf(up[i]), a: 0.05, d: 1.1, g: 0.07, at: i * 0.08, vib: [5, 6] });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 400, f2: 4000, q: 1.5, a: 0.6, d: 0.6, g: 0.4 });
      v.pluck(93, 'tine', { g: 0.2, d: 2, at: 0.6 });
      v.tone({ f: 73.4, a: 0.4, d: 1, g: 0.3 });
    },
  },

  // ── enemies ──
  goat_bleat: {
    vol: 0.32, vary: 0.12, rev: 0.15, cool: 0.15,
    fn: (v) => {
      const fx = formants(v, [[750, 6], [1250, 7], [2600, 8]], 1);
      const trem = v.gainNode(0.7, fx);
      v.tone({ type: 'sawtooth', f: 420, f2: 370, a: 0.03, hold: 0.35, d: 0.15, g: 0.6, vib: [11, 70], dest: trem });
      v.lfo(trem.gain, 11, 0.3, 0, 0.55);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2500, a: 0.03, d: 0.4, g: 0.06 });
    },
  },
  apple_bite: {
    vol:.61,vary:.075,cool:.33,rev:.065,
    fn(v){
      // The skin pops before the bruised pulp gives way. Separate the
      // little cracks irregularly so successive bites don't ring.
      thump(v,282,127,.074,.34,.02);
      snap(v,2890,.034,.68,0,1.41);
      for(const [j,t] of [.011,.029,.054,.087,.14].entries()){
        const at=t+rand(-.004,.004);
        const gain=1-j*.136;
        snap(v,rand(3200,5840),.018+rand(.002,.015),.61*gain,at,1.5);
        v.noise({kind:'brown',ft:'bandpass',f:rand(780,1550),f2:400,d:.069,g:.84*gain,q:1.24,at});
      }
      v.noise({kind:'pink',ft:'bandpass',f:1920,f2:930,at:.127,a:.037,d:.154,g:.28,q:1.17});
      v.tone({f:434,f2:714,at:.166,a:.004,d:.03,g:.087});
    },
  },
  goat_charge: {
    vol: 0.48, rev: 0.1,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1500, f2: 800, q: 1, a: 0.01, d: 0.2, g: 0.6 });
      for (let k = 0; k < 6; k++) {
        const t = 0.25 + k * 0.11 + rand(-0.01, 0.01);
        thump(v, 130, 70, 0.07, 0.6 * (1 - k * 0.06), t);
        snap(v, 1800, 0.02, 0.25, t);
      }
      debris(v, 1500, 0.6, 0.2, 0.25);
    },
  },
  rail_split: {
    vol: .72, rev: .19, cool: .41, vary: .067,
    fn: (v) => {
      // Split, clatter, then the brass catch rings against the far post.
      thump(v,163,66,.19,.88);
      snap(v,1670,.052,.83);
      snap(v,2370,.031,.57,.047);
      debris(v,1730,.533,.43,.03);
      for(const at of [.167,.314,.672,.748]){
        thump(v,242,139,.096,.44,at);
        snap(v,1240,.058,.42,at+.006);
      }
      v.tone({f:1193,a:.002,d:.563,g:.092,at:.729});
      v.tone({f:2874,a:.001,d:.47,g:.033,at:.73});
    },
  },
  wind_return: {
    vol:.48,rev:.36,cool:.119,
    fn:(v)=>{
      thump(v,246,83,.119,.54);
      snap(v,2160,.062,.392);
      v.noise({kind:'pink',ft:'bandpass',f:535,f2:4200,q:1.1,a:.022,d:.235,g:.674});
      v.tone({f:739.99,f2:880,a:.012,d:.269,g:.12});
      v.tone({f:1108.73,at:.076,a:.007,d:.41,g:.09});
      v.tone({f:1760,at:.092,a:.018,d:.323,g:.032});
    },
  },
  wisp_chime: {
    vol: 0.24, rev: 0.5, dly: 0.35, cool: 0.1,
    fn: (v) => {
      const m = pick([86, 88, 90, 93]);
      v.bell(mf(m), [1, 1, 1.2, 2.76, 0.25, 0.4, 5.4, 0.12, 0.2], 0.25);
      v.bell(mf(m + pick([4, 5, 7])), [1, 1, 1.0, 2.76, 0.2, 0.3], 0.14, 0.12);
    },
  },
  wisp_puff: {
    vol: 0.6, rev: 0.25,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 700, f2: 1500, glide: 0.06, sweep: [0.25, 500], q: 1.2, a: 0.03, d: 0.3, g: 0.8 });
      v.tone({ f: 520, f2: 780, d: 0.2, g: 0.08 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 200, d: 0.1, g: 0.3 });
    },
  },
  pirate_shout: {
    vol: 0.36, vary: 0.12, rev: 0.2, cool: 0.25,
    fn: (v) => {
      const fx = formants(v, [[800, 5], [1250, 6], [2500, 7]], 1);
      const dr = v.drive(3, fx, 0.7);
      v.tone({ type: 'sawtooth', f: 180, f2: 245, glide: 0.08, sweep: [0.25, 150], a: 0.02, hold: 0.1, d: 0.3, g: 0.6, vib: [6, 20], dest: dr });
      v.noise({ kind: 'pink', ft: 'highpass', f: 1500, a: 0.005, d: 0.08, g: 0.35 });
    },
  },
  kitewright: {
    vol: .52, vary: 0, rev: .27,
    fn: v => {
      // An answering hammer, two pawls and the cloth filling overhead.
      for (const [i,at] of [0,.375,.563,1.125,1.875,2.25,2.625].entries()) {
        const n=[50,57,62,54,57,62,69][i];
        thump(v,228,86,.19,.32,at);
        v.noise({kind:'brown',ft:'bandpass',f:1080,q:1.3,d:.11,g:.38,at});
        v.bell(mf(n), [1,1,.29,2.018,.57,.14,3.2,.2,.07],.20,at);
      }
      v.noise({kind:'white',ft:'lowpass',f:430,f2:3100,env:[1.7,.32,.7,.53,.66,0],g:.26});
      v.tone({f:79,f2:147,at:1.18,a:.94,d:1.0,type:'string',vib:[7,10],g:.18});
      v.duck(.48,2.4,.7);
    },
  },
  village_lift: {
    vol:.57,vary:0,rev:.42,
    fn:v=>{
      thump(v,138,44,1.4,.61);
      v.noise({kind:'brown',ft:'bandpass',f:541,f2:93,q:.5,env:[.06,1,.36,.51,1.21,0],g:.86});
      for(const [i,n] of [38,45,62,66,69,74].entries()){
        v.tone({type:i<2?'string':'flute',f:mf(n),a:i<2?.18:.4,at:i*.093,d:3.18-i*.18,g:i<2?.19:.092,vib:[4.1+i*.28,6]});
      }
      v.bell(mf(74),[1,1,2.1,2.005,.65,1.7,2.99,.14,.8],.12,.56);
    },
  },
  thread_taut: {
    vol:.44,vary:0,rev:.32,
    fn:v=>{
      for(const [i,m] of [62,69,76,81].entries())v.bell(mf(m),[1,1,.73,2.018,.23,.41,2.98,.16,.22],.245,.056*i);
    },
  },
  // Taut silk strings sing very briefly on the diving turn.
  kite_line: {
    vol:.49,vary:.035,rev:.28,
    fn:v=>{
      v.noise({kind:'pink',ft:'bandpass',f:540,f2:2351,q:1.41,glide:.228,sweep:[.58,213],a:.103,d:.662,g:.31});
      for(const [i,f] of [564,1122,1713].entries()){
        v.tone({type:'triangle',f,sweep:[.242,f*1.247,.438,f*.851],env:[.12,1,.13,.74,.46,0],g:.15/(1+i),vib:[13,16]});
      }
    }
  },
  kite_flap: {
    vol: 0.32, vary: 0.1,
    fn: (v) => {
      const fl = v.gainNode(0.5);
      v.noise({ kind: 'white', ft: 'bandpass', f: 900, q: 0.8, g: 0.8, env: [0.05, 1, 0.35, 0], dest: fl });
      v.lfo(fl.gain, 13, 0.5, 0, 0.45);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, d: 0.06, g: 0.4 });
    },
  },
  gun_fire: {
    vol: 0.66, rev: 0.35, cool: 0.03,
    fn: (v) => {
      click(v, 4000, 0.012, 0.5);
      v.noise({ kind: 'crackle', ft: 'highpass', f: 2500, d: 0.05, g: 0.4 });
      v.noise({ kind: 'white', ft: 'bandpass', f: 2000, q: 0.5, d: 0.08, g: 1, at: 0.025, dest: v.drive(3, v.out, 0.7) });
      boom(v, 1200, 120, 0.6, 1, 0.025);
      thump(v, 100, 38, 0.3, 0.8, 0.025);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 600, d: 0.8, g: 0.2, at: 0.05, a: 0.02 });
      v.duck(0.85, 0.12);
    },
  },
  powder_lift: {
    vol: 0.43, rev: 0.12, vary: 0.05,
    fn(v) {
      thump(v, 157, 90, 0.13, 0.54);
      click(v, 1390, 0.033, 0.43, 0.045);
      v.noise({ kind: 'crackle', ft: 'bandpass', f: 742, f2: 1540, q: 1.7, a: 0.03, hold: 0.11, d: 0.25, g: 0.42 });
    },
  },
  bomb_fuse: {
    vol: 0.58, rev: 0.08,
    fn(v, p) {
      thump(v, 202 + p * 35, 81, 0.17, 0.73);
      click(v, 2070, 0.04, 0.54, 0.024);
      v.noise({ kind: 'crackle', ft: 'highpass', f: 2500, f2: 3900, at: 0.08, a: 0.06, hold: 0.47, d: 0.13, g: 0.72 });
      const fl = v.gainNode(0.7);
      v.noise({ kind: 'white', ft: 'bandpass', f: 3700, f2: 6100, q: 1.1, at: 0.11, a: 0.12, hold: 0.45, d: 0.1, g: 0.31, dest: fl });
      v.lfo(fl.gain, 23, 0.36, 0.1, 0.7);
    },
  },
  rifle_ready: {
    vol: 0.53, rev: 0.09, vary: 0.038,
    fn(v) {
      v.noise({ kind: 'crackle', ft: 'bandpass', f: 1850, f2: 3700, q: 1.65, a: 0.017, d: 0.14, g: 0.58 });
      click(v, 2290, 0.036, 0.52, 0.014);
      click(v, 3620, 0.044, 0.65, 0.25);
      thump(v, 242, 129, 0.104, 0.39, 0.24);
    },
  },
  explosion: {
    vol: 0.92, rev: 0.4, cool: 0.03,
    fn: (v, p) => {
      v.noise({ kind: 'white', ft: 'bandpass', f: 1500, q: 0.4, d: 0.06, g: 1, dest: v.drive(4, v.out, 0.6) });
      boom(v, 2500, 90, 1.6, 1.2, 0, 2);
      thump(v, 60, 25, 0.8, 1);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 500, f2: 150, d: 0.9, g: 0.6 });
      debris(v, 2200, 1.1, 0.5, 0.05);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 140, a: 0.2, hold: 0.3, d: 1.6, g: 0.6, rate: 0.6 });
      v.duck(0.45 + 0.2 * (1 - p), 0.4, 1.2);
    },
  },
  bat_squeak: {
    vol: 0.3, vary: 0.15, rev: 0.2, cool: 0.08,
    fn: (v) => {
      const n = Math.random() < 0.5 ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const at = i * 0.07 + rand(0, 0.015);
        v.tone({ f: 4200, f2: 3000, a: 0.003, d: 0.035, g: 0.5, at });
        v.tone({ type: 'triangle', f: 2100, f2: 1500, a: 0.003, d: 0.03, g: 0.1, at });
      }
    },
  },
  root_burst: {
    vol: 0.52, rev: 0.2,
    fn: (v) => {
      boom(v, 900, 150, 0.5, 1);
      debris(v, 1500, 0.45, 0.7);
      snap(v, 2200, 0.05, 0.6, 0.02);
      snap(v, 1900, 0.05, 0.5, 0.09);
      thump(v, 90, 45, 0.2, 0.8);
      v.noise({ kind: 'pink', ft: 'highpass', f: 2500, at: 0.1, d: 0.4, g: 0.15, a: 0.02 });
    },
  },
  golem_step: {
    vol: 0.52, rev: 0.2, cool: 0.1,
    fn: (v) => {
      thump(v, 60, 35, 0.35, 1);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 400, d: 0.3, g: 0.8 });
      debris(v, 900, 0.25, 0.35, 0.02);
      snap(v, 1800, 0.03, 0.3);
    },
  },
  golem_slam: {
    vol: 0.88, rev: 0.35,
    fn: (v) => {
      thump(v, 55, 22, 0.7, 1.1);
      boom(v, 1200, 80, 1.2, 1, 0, 2);
      snap(v, 1800, 0.05, 0.9, 0, 0.6);
      debris(v, 1200, 0.9, 0.6, 0.05);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 120, a: 0.2, hold: 0.4, d: 1.5, g: 0.6, rate: 0.6 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 400, f2: 150, at: 0.05, d: 0.8, g: 0.4 });
      v.duck(0.5, 0.35);
    },
  },
  // Two taps from inside, then a dry split. The cap comes loose on
  // the last stroke and rattles against the nearest woven branch.
  shell_crack: {
    vol: .52, vary: .076, rev: .18, cool: .8,
    fn: (v) => {
      for (const [at,g] of [[0,.51],[.124,.68],[.381,1],[.423,.76],[.489,.34],[.991,.45],[1.082,.16]]) {
        thump(v, 880, 546, .059, .29*g, at);
        snap(v, 2347, .033, .61*g, at, 2.41);
        click(v, 4816, .038, .31*g, at+.003);
      }
      v.noise({kind:'crackle',ft:'bandpass',f:5392,f2:2743,q:1.18,at:.371,a:.016,d:.219,g:.43});
      v.noise({kind:'pink',ft:'bandpass',f:2732,f2:1142,q:1.14,at:.723,a:.063,d:.422,g:.26});
    },
  },
  // Follow the three openings of the little bill in the high nest.
  hatchling: {
    vol: .433, vary: .043, rev: .29, cool: 1.85,
    fn: (v) => {
      for (const [at,f,t,g] of [[0,1480,.153,.78],[.216,1746,.224,1],[.578,1371,.319,.79]]) {
        const sweep = [t*.42,f*1.201,t*.21,f*1.061,t*.37,f*.77];
        v.tone({f:f*.721,sweep,at,a:.026,d:t,g:.37*g,vib:[23,16]});
        v.tone({f:f*1.43,sweep:[t*.417,f*2.445,t*.512,f*1.706],at:at+.003,a:.037,d:t*.76,g:.106*g});
        v.noise({kind:'pink',ft:'bandpass',f:f*2.3,f2:f*1.14,q:4.311,at,a:.042,d:t,g:.289*g});
      }
    },
  },
  crow_caw: {
    vol: 0.32, vary: 0.1, rev: 0.25, cool: 0.2,
    fn: (v) => {
      for (let i = 0; i < 2; i++) {
        const fx = formants(v, [[1100, 4], [1700, 5]], 1.2);
        const am = v.gainNode(0.6, fx);
        const dr = v.drive(4, am, 0.6);
        const at = i * 0.3;
        const k = i ? 0.92 : 1;
        v.tone({ type: 'sawtooth', f: 640 * k, f2: 520 * k, a: 0.02, hold: 0.12, d: 0.12, g: 0.8, at, dest: dr });
        v.lfo(am.gain, 70, 0.4, at, 0.28);
      }
    },
  },
  thunder: {
    vol: 0.82, rev: 0.5, cool: 0.5,
    fn: (v) => {
      v.noise({ kind: 'brown', ft: 'lowpass', f: 700, f2: 120, a: 0.08, d: 3.2, g: 1, rate: 0.5 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, at: 0.3, a: 0.3, hold: 0.5, d: 1.8, g: 0.8, rate: 0.6 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 200, at: 1.1, a: 0.4, d: 2, g: 0.6, rate: 0.5 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 900, d: 0.4, g: 0.4 });
      v.noise({ kind: 'crackle', ft: 'lowpass', f: 500, at: 0.1, a: 0.1, d: 2, g: 0.4 });
      v.duck(0.6, 0.8, 1.5);
    },
  },
  ray_whoosh: {
    vol: 0.42, vary: 0.08, rev: 0.25,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 300, f2: 1400, glide: 0.5, sweep: [0.6, 250], q: 1.2, g: 0.9, env: [0.5, 1, 0.6, 0] });
      v.tone({ f: 140, f2: 90, g: 0.15, env: [0.5, 1, 0.6, 0] });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, g: 0.4, env: [0.5, 1, 0.6, 0] });
    },
  },
  enemy_die: {
    vol: 0.48, rev: 0.4, dly: 0.15, cool: 0.03,
    fn: (v, p) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1200, f2: 400, a: 0.01, d: 0.45, g: 0.6 });
      v.noise({ kind: 'brown', ft: 'lowpass', f: 500, d: 0.3, g: 0.6 });
      thump(v, 110, 50, 0.15, 0.6 + 0.3 * p);
      const s = Math.floor(Math.random() * 3);
      sparkle(v, 81, [s, s + 1, s + 2], 0.07, 0.15, 0.08);
      v.noise({ kind: 'white', ft: 'highpass', f: 6000, a: 0.05, d: 0.5, g: 0.06 });
    },
  },
  elite_roar: {
    vol: 0.5, vary: 0.06, rev: 0.4, cool: 0.5,
    fn: (v) => {
      const lp = v.filter('lowpass', 1200, 1);
      const am = v.gainNode(0.7, lp);
      const dr = v.drive(5, am, 0.6);
      v.tone({ type: 'sawtooth', f: 95, f2: 120, glide: 0.3, sweep: [1.0, 80], a: 0.1, hold: 0.6, d: 0.6, g: 0.6, dest: dr });
      v.tone({ type: 'sawtooth', f: 97, f2: 123, glide: 0.3, sweep: [1.0, 82], a: 0.1, hold: 0.6, d: 0.6, g: 0.4, dest: dr });
      v.lfo(am.gain, 32, 0.3, 0, 1.3);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 800, f2: 1400, glide: 0.3, sweep: [1.0, 500], a: 0.1, d: 1.3, g: 0.5 });
      v.tone({ f: 48, a: 0.1, d: 1.2, g: 0.5 });
      v.duck(0.6, 1.0);
    },
  },
  boss_roar: {
    vol: 0.65, vary: 0.04, rev: 0.5, cool: 1,
    fn: (v) => {
      const lp = v.filter('lowpass', 400, 1.2, v.out, 1600, 0.6);
      const am = v.gainNode(0.7, lp);
      const dr = v.drive(6, am, 0.6);
      for (const [f, g] of [[70, 0.6], [71.5, 0.5], [105, 0.35]] as const) {
        v.tone({ type: 'sawtooth', f, f2: f * 1.36, glide: 0.5, sweep: [1.4, f * 0.85], a: 0.2, hold: 1.0, d: 1.0, g, dest: dr });
      }
      v.lfo(am.gain, 25, 0.3, 0, 2.2);
      v.tone({ f: 35, f2: 45, glide: 0.5, sweep: [1.5, 30], a: 0.2, d: 2, g: 0.8 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 600, f2: 1200, glide: 0.5, sweep: [1.4, 400], a: 0.2, d: 2, g: 0.5 });
      const bp = v.filter('bandpass', 1800, 3);
      v.tone({ type: 'sawtooth', f: 700, f2: 900, glide: 0.5, sweep: [1.2, 600], a: 0.3, hold: 0.6, d: 0.8, g: 0.08, dest: bp });
      v.duck(0.4, 1.6, 1.2);
    },
  },
  boss_slam: {
    vol: 0.95, rev: 0.45,
    fn: (v) => {
      thump(v, 48, 20, 0.9, 1.2);
      v.tone({ type: 'triangle', f: 90, f2: 35, d: 0.5, g: 0.7 });
      boom(v, 1800, 70, 1.5, 1.1, 0, 2.5);
      snap(v, 1500, 0.06, 1, 0, 0.5);
      debris(v, 1400, 1.2, 0.6, 0.04);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 110, a: 0.2, hold: 0.5, d: 1.8, g: 0.6, rate: 0.5 });
      v.duck(0.35, 0.5, 1.2);
    },
  },
  chain_break: {
    vol: 0.58, rev: 0.4,
    fn: (v) => {
      click(v, 3000, 0.03, 0.9);
      v.fm({ f: 620, ratio: 2.76, index: 5, index2: 0.3, d: 0.5, g: 0.5 });
      v.bell(1240, [1, 1, 0.8, 2.32, 0.6, 0.6, 4.25, 0.4, 0.4, 6.8, 0.2, 0.2], 0.15);
      for (let i = 0; i < 5; i++) {
        v.bell(rand(2500, 4500), [1, 1, 0.12, 2.7, 0.4, 0.06], 0.08, rand(0.08, 0.6));
      }
      v.noise({ kind: 'crackle', ft: 'highpass', f: 2000, d: 0.3, g: 0.3 });
      v.duck(0.7, 0.3);
    },
  },
  eel_cry: {
    vol: 0.45, rev: 0.7, dly: 0.35, cool: 1,
    fn: (v) => {
      v.tone({ f: 520, f2: 880, glide: 0.6, sweep: [0.8, 440, 0.7, 660], a: 0.3, hold: 0.8, d: 1.0, g: 0.3, vib: [5, 30] });
      v.tone({ type: 'triangle', f: 780, f2: 1320, glide: 0.6, sweep: [0.8, 660, 0.7, 990], a: 0.3, hold: 0.8, d: 1.0, g: 0.06, vib: [5, 30] });
      const bp = v.filter('bandpass', 1200, 8);
      v.tone({ type: 'sawtooth', f: 260, f2: 440, glide: 0.6, sweep: [0.8, 220], a: 0.3, hold: 0.8, d: 1.0, g: 0.05, dest: bp });
      v.noise({ kind: 'crackle', ft: 'highpass', f: 3000, a: 0.1, d: 1.5, g: 0.12 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2000, q: 3, a: 0.3, d: 2, g: 0.1 });
    },
  },

  // ── world ──
  // Air over the sail, flour on the runner, a cradle settling into its
  // seat. Each voice lives on its own part of the working mill.
  mill_sail: {
    vol: .568, vary: .017, rev: .271, cool: .423,
    fn(v,p) {
      whoosh(v,184,719+131*p,252,.273,.812,.359,.937);
      v.noise({kind:'pink',ft:'highpass',f:2328,a:.142,d:.319,g:.101,at:.197});
      snap(v,1074,.071,.214,.313,.849);
      v.tone({type:'triangle',f:118,f2:94,a:.117,d:.291,g:.131,at:.046});
    },
  },
  mill_roll: {
    vol: .468, vary: .021, rev: .181, cool: .211,
    fn(v,p) {
      v.noise({kind:'brown',ft:'bandpass',f:167,f2:317,a:.133,hold:.077,d:.711,g:.284});
      v.noise({kind:'crackle',ft:'lowpass',f:1855,a:.024,d:.944,g:.581});
      for(let i=0;i<3;i++){
        const t=i*.127;
        const g=i===0 ? .246 : .127;
        thump(v,218+p*18,103,.108,g,t);
        snap(v,846,.128,g,t+.021);
        v.tone({f:165,f2:152,d:.197,a:.023,at:t,g:.074});
      }
    },
  },
  mill_cradle: {
    vol:.536,vary:.009,rev:.362,cool:.267,
    fn(v,p) {
      const f=mf(p>.5?57:50);
      thump(v,129,76,.318,.414);
      snap(v,521,.198,.389,.027,.673);
      v.bell(f,[1,.92,1.519,2,.516,.817,3.04,.279,.212,5.917,.086,.138],.106,.05);
      snap(v,1371,.122,.261,.141,1.521);
      v.noise({kind:'pink',ft:'lowpass',f:1376,f2:472,a:.106,d:.514,g:.174});
    },
  },
  // D, E and A from the Heights tune. Each note has its own world
  // position so a player can follow a phrase across a courtyard.
  gale_strings: {
    vol: .607, vary: .001, rev: .46, dly: .08, cool: .081,
    fn(v, p) {
      const note = [62, 64, 69, 74, 81][Math.round(4*p)];
      v.pluck(note, 'harp', {g:.156, d:2.16});
      v.pluck(note, 'harp', {g:.066, d:1.83, at:.037, cents:6});
      v.noise({kind:'pink', ft:'bandpass', f:mf(note)*1.63, f2:mf(note)*2,
        q:9, a:.214, d:1.34, g:.159});
      v.tone({f:mf(note)*1.996, f2:mf(note)*2, a:.337, d:1.36, g:.028});
    },
  },
  // The longer wires of Galespine play the low end of the Heights tune.
  // No random pitch or shared cooldown. Two strings can sound in a step.
  galespine_note: {
    vol: .542, vary: 0, rev: .331, dly: .053,
    fn(v, p) {
      const note = [50, 52, 54, 57, 59, 62, 64, 66, 69][Math.round(8 * p)];
      const f = mf(note);
      v.pluck(note, 'harp', { g: .199, d: 2.93 });
      v.pluck(note + 12, 'harp', { g: .077, d: 1.22, at: .021, cents: 3 });
      v.tone({ f: f * 2.008, f2: f * 2, a: .128, d: 2.184, g: .027 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: f * 3.008, f2: f * 2.999, q: 11, a: .238, d: 1.19, g: .132 });
    },
  },
  // Nine harp pitches, one per animal. The lead voice cups a low D,
  // then slips up to the fifth and gives it back to the smaller rays.
  bellwing_answer: {
    vol: .728, vary: .002, rev: .468, dly: .106,
    fn(v, p) {
      const index = Math.round(p*8);
      const f = mf([38, 52, 54, 57, 59, 62, 64, 66, 69][index]);
      const c = index === 0 ? 1 : .606;
      const rise = index === 0 ? 1.5 : 1.12246;
      const breath = [c*.146, .46, c*.211, .16, c*.178, 1, c*.517, .69, c*.87, 0];
      for(const [partial,gain] of [[1,.174],[2.001,.091],[3.006,.043],[5.003,.019]]){
        const hz = f*partial;
        v.tone({ f: hz*.946, f2: hz, glide: c*.178,
          sweep: [c*.241,hz*.991,c*.35,hz*rise,c*.647,hz*rise*1.011,c*.447,hz*rise*.895],
          vib: [4.97, 11], env:breath, g:gain });
      }
      v.noise({ kind:'pink', ft:'bandpass', f:3.77*f, f2:4.53*f, q:6.1, g:.26, env:breath });
    },
  },
  bellwing_wash: {
    vol:.65, vary:.039, rev:.302, cool:.34,
    fn(v,p) {
      const rate = .78+.64*p;
      whoosh(v, 106*rate, 344*rate, 64*rate, .22, .658, .37, 1.16);
      whoosh(v, 634*rate, 2306*rate, 423*rate, .127, .55, .184, 1.29, .124);
      v.noise({kind:'brown',ft:'bandpass',f:72,f2:121,q:1.5,g:.203,a:.195,d:.404});
    },
  },
  ember_hush: {
    vol: .408, vary: .044, rev: .224, cool: .318,
    fn(v,p) {
      const f=231+160*p;
      v.noise({kind:'brown',ft:'bandpass',f,f2:f*1.72,glide:.618,
        sweep:[1.566,f*.88],q:.71,a:.182,d:2.17,g:.357});
      v.noise({kind:'crackle',ft:'highpass',f:1408,a:.143,d:2.83,g:.726});
      v.noise({kind:'pink',ft:'bandpass',f:1074,q:.93,at:.211,a:.238,d:1.64,g:.111});
      for(let i=0;i<3;i++)debris(v,1621+i*675,.132,.417,.309+i*.374+p*.137);
    },
  },
  echo_whisper: {
    vol: .468, vary: .001, rev: .59, dly: .226, cool: .216,
    fn(v,p) {
      const f=mf([62,69,74][Math.round(2*p)]);
      // Breath over the lip, then the fundamental catches. The
      // soft knock of a worn clapper leaves only a pair of partials.
      v.noise({kind:'pink',ft:'bandpass',f:2.4*f,f2:f,q:6.91,a:.169,d:.768,g:.194});
      v.tone({f:f*.977,f2:f,glide:.172,at:.029,a:.243,d:1.87,g:.089,vib:[3.45,4]});
      v.bell(f,[1,.727,2.79,1.004,.247,2.21,2.002,.338,1.37,3.14,.147,.271],.081,.192);
    },
  },
  bell_toll: {
    vol: 0.66, vary: 0.01, rev: 0.6, dly: 0.12, cool: 1,
    fn: (v) => {
      v.bell(146.8, [
        0.5, 0.6, 5, 1, 1, 4, 1.003, 0.5, 4, 1.19, 0.7, 3, 1.5, 0.5, 2.5,
        2, 0.6, 2.2, 2.52, 0.35, 1.6, 2.66, 0.3, 1.4, 3, 0.25, 1.2, 4.07, 0.15, 0.8, 5.4, 0.08, 0.5,
      ], 0.12);
      snap(v, 2500, 0.03, 0.5, 0, 1);
      thump(v, 147, 100, 0.15, 0.4);
      v.duck(0.7, 2);
    },
  },
  belfry_wake: {
    vol: 0.61, vary: 0, rev: 0.43, dly: 0.095, cool: 1.6,
    fn(v) {
      // The moving air catches the bell's D before finding a higher A.
      v.noise({ kind: 'pink', ft: 'bandpass', f: 260, f2: 1360, glide: 0.68, q: 2, a: 0.14, d: 1.38, g: 0.34 });
      v.tone({ type: 'triangle', f: 137, f2: 146.83, glide: 0.29, a: 0.15, hold: 0.43, d: 1.13, g: 0.26, vib: [3.6, 8] });
      v.tone({ f: 426, f2: 440, glide: 0.2, a: 0.25, d: 1.1, at: 0.29, g: 0.14, vib: [2.9, 7] });
      v.duck(0.62, 1.45, 0.7);
    },
  },
  shrine_light: {
    vol: 0.48, rev: 0.6, dly: 0.3, cool: 0.5,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 400, f2: 2000, a: 0.1, d: 0.6, g: 0.6 });
      v.noise({ kind: 'crackle', ft: 'highpass', f: 2000, at: 0.1, a: 0.1, d: 1, g: 0.2 });
      for (const m of [62, 69, 74, 76]) v.tone({ type: 'triangle', f: mf(m), a: 0.4, d: 2.0, g: 0.065, vib: [4.5, 6] });
      v.bell(1174.7, [1, 1, 1.5, 2.01, 0.3, 0.8, 3.0, 0.15, 0.5], 0.1, 0.3);
      v.tone({ f: 73.4, a: 0.3, d: 1.5, g: 0.2 });
    },
  },
  chime_collect: {
    vol: 0.44, rev: 0.5, dly: 0.35, cool: 0.1,
    fn: (v) => {
      const up = [74, 78, 81, 86, 90];
      for (let i = 0; i < up.length; i++) v.bell(mf(up[i]), [1, 1, 1.4, 2, 0.3, 0.6, 3.01, 0.2, 0.4, 5.2, 0.1, 0.2], 0.16, i * 0.07);
      v.pluck(93, 'tine', { g: 0.2, d: 2, at: 0.38 });
      v.noise({ kind: 'white', ft: 'highpass', f: 7000, a: 0.2, d: 0.8, g: 0.05 });
    },
  },
  chest_open: {
    vol: 0.48, rev: 0.3,
    fn: (v) => {
      snap(v, 3000, 0.02, 0.7, 0, 3);
      v.tone({ f: 1500, d: 0.03, g: 0.1 });
      const fx = formants(v, [[900, 8], [1600, 8]], 1);
      v.tone({ type: 'sawtooth', f: 70, sweep: [0.3, 110, 0.2, 85], at: 0.06, a: 0.05, hold: 0.2, d: 0.45, g: 0.5, dest: fx });
      thump(v, 150, 80, 0.12, 0.6, 0.6);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 300, d: 0.1, g: 0.4, at: 0.6 });
      sparkle(v, 81, [0, 1, 2, 4], 0.06, 0.18, 0.65);
      v.noise({ kind: 'white', ft: 'highpass', f: 7000, at: 0.65, a: 0.1, d: 0.8, g: 0.05 });
    },
  },
  ferry_bell: {
    vol: .53, vary: .004, rev: .4, dly: .11, cool: .5,
    fn: v => {
      // A warm bronze A with a beating fifth and a much quieter return strike.
      const bronze = [1, 1, 2.62, 1.504, .42, 1.57, 2.02, .63, 1.7, 2.75, .33, .91, 4.19, .19, .55, 5.42, .14, .3];
      v.bell(220, bronze, .41);
      v.bell(221.2, bronze, .12);
      v.bell(220, bronze, .084, .547);
      v.noise({ kind:'pink', ft:'bandpass', f:1570, q:1.7, d:.045, g:.22 });
    },
  },
  ferry_castoff: {
    vol: 0.42, rev: 0.17, cool: 1.4,
    fn(v) {
      // A wooden block takes weight, hemp draws through, and the bag pulls taut.
      thump(v, 193, 104, 0.15, 0.6);
      snap(v, 1630, 0.043, 0.34, 0.07);
      for (const [at, pitch] of [[0.11, 154], [0.48, 127]] as const) {
        v.tone({ type: 'triangle', f: pitch, f2: pitch * 0.83, glide: 0.19, at, a: 0.05, d: 0.27, g: 0.25 });
        v.noise({ kind: 'crackle', ft: 'bandpass', f: 1140, f2: 590, glide: 0.25, at, a: 0.036, d: 0.27, q: 2.4, g: 0.33 });
      }
      whoosh(v, 410, 1320, 630, 0.36, 0.72, 0.27, 0.9, 0.28);
    },
  },
  ferry_horn: {
    vol: 0.5, vary: 0.01, rev: 0.55, dly: 0.2, cool: 2,
    fn: (v) => {
      const blast = (at: number, hold: number, g: number): void => {
        const lp = v.filter('lowpass', 300, 1.5, v.out, 900, 0.4, at);
        for (const [f, gg] of [[110, 0.25], [110.6, 0.22], [165, 0.18]] as const) {
          v.tone({ type: 'sawtooth', f, a: 0.25, hold, d: 0.8, g: gg * g, at, vib: [4.5, 6], dest: lp });
        }
        v.noise({ kind: 'pink', ft: 'bandpass', f: 400, a: 0.2, hold, d: 0.6, g: 0.1 * g, at });
      };
      blast(0, 1.6, 1);
      blast(2.9, 0.5, 0.7);
    },
  },
  whale_song: {
    vol: 0.6, vary: 0.03, rev: 0.8, dly: 0.35, cool: 4,
    fn: (v) => {
      const env = [0.8, 1, 3.0, 0.9, 1.4, 0.6, 1.3, 0];
      const sweep = [1.2, 260, 1.5, 230, 1.2, 330, 1.6, 140];
      v.tone({ f: 180, sweep, env, g: 0.35, vib: [4, 18] });
      const bp = v.filter('bandpass', 300, 5, v.out, 700, 3);
      v.tone({ type: 'sawtooth', f: 180, sweep, env, g: 0.12, vib: [4, 18], dest: bp });
      v.tone({ type: 'triangle', f: 360, sweep: [1.2, 520, 1.5, 460, 1.2, 660, 1.6, 280], env, g: 0.06, vib: [4, 18] });
      v.tone({ f: 55, f2: 48, glide: 6, env: [1.2, 1, 3.5, 0.8, 2, 0], g: 0.4 });
      v.tone({ f: 1320, sweep: [1.2, 1480, 1.3, 1100], at: 2.0, a: 1.0, d: 2.5, g: 0.04, vib: [5, 15] });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 300, q: 0.5, a: 1.5, d: 4, g: 0.15 });
      v.duck(0.5, 6, 2);
    },
  },
  // A breath and two vowels in answer to the bridle's D major.
  // Leave room for the line, the board and the music in this bank.
  whale_answer: {
    vol: .74, vary: .008, rev: .69, dly: .19, cool: 5,
    fn: (v) => {
      const env = [.2, .97, .8, .74, .24, 1, .72, .71, .9, 0];
      const sweep = [.36, 149, .54, 147, .38, 222, .58, 220, .36, 196, .53, 147];
      v.tone({ f: 113, sweep, env, vib: [3, 15], g: .47 });
      const body = v.filter('bandpass', 420, 4, v.out, 710, 1.33);
      v.tone({ type: 'sawtooth', f: 113, sweep, env, vib: [3, 15], g: .18, dest: body });
      v.tone({ type: 'triangle', f: 226, sweep: [.36, 298, .54, 294, .38, 444, .58, 440, .89, 294],
        env, vib: [2.85, 14], g: .12 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 650, q: 1, a: .12, d: .76, g: .12 });
      v.tone({ f: 1065, sweep: [.37, 1319, .7, 1130], at: 1.03, a: .4, d: .84, g: .042, vib: [4, 12] });
    },
  },
  bridge_creak: {
    vol: 0.32, vary: 0.15, rev: 0.2, cool: 0.4,
    fn: (v) => {
      const fx = formants(v, [[750, 9], [1450, 10]], 1);
      v.tone({ type: 'sawtooth', f: 38, sweep: [0.25, 62, 0.3, 45, 0.25, 70], a: 0.05, hold: 0.6, d: 0.3, g: 0.6, dest: fx });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1800, q: 4, d: 0.6, g: 0.08, a: 0.1 });
      thump(v, 220, 170, 0.08, 0.2, 0.8);
    },
  },
  door_stone: {
    vol: 0.4, rev: 0.35, cool: 1,
    fn: (v) => {
      v.noise({ kind: 'brown', ft: 'lowpass', f: 350, a: 0.2, hold: 1.4, d: 0.4, g: 0.9 });
      v.noise({ kind: 'crackle', ft: 'bandpass', f: 700, q: 0.7, a: 0.2, hold: 1.4, d: 0.4, g: 0.5 });
      v.tone({ f: 45, a: 0.3, hold: 1.2, d: 0.5, g: 0.4 });
      thump(v, 80, 35, 0.4, 1, 2.0);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 600, d: 0.4, g: 0.8, at: 2.0 });
      v.noise({ kind: 'pink', ft: 'highpass', f: 2000, d: 0.6, g: 0.1, at: 2.0, a: 0.05 });
    },
  },
  lightning: {
    vol: 0.88, rev: 0.45, cool: 0.3,
    fn: (v) => {
      v.noise({ kind: 'white', ft: 'highpass', f: 1500, a: 0.001, d: 0.15, g: 1, dest: v.drive(6, v.out, 0.5) });
      v.noise({ kind: 'crackle', ft: 'highpass', f: 1500, d: 0.6, g: 0.8 });
      v.tone({ type: 'sawtooth', f: 2400, f2: 120, d: 0.25, g: 0.1 });
      boom(v, 2000, 150, 1.6, 1, 0.03, 2);
      thump(v, 70, 30, 0.6, 0.8);
      v.noise({ kind: 'brown', ft: 'lowpass', f: 250, at: 0.5, a: 0.4, hold: 0.5, d: 2, g: 0.7, rate: 0.6 });
      v.duck(0.55, 0.5, 1.2);
    },
  },

  // ── rpg / ui ──
  xp: {
    vol: 0.14, vary: 0.01, dly: 0.2, cool: 0.03,
    fn: (v, p) => {
      const m = penta(86, Math.round(p * 6));
      v.pluck(m, 'tine', { g: 0.6, d: 1 });
      v.tone({ f: mf(m) * 2, d: 0.08, g: 0.08 });
    },
  },
  level_up: {
    vol: 0.58, vary: 0, rev: 0.5, dly: 0.3,
    fn: (v) => {
      const lyd = [62, 64, 66, 68, 69, 71, 73, 74, 76, 78, 81, 86];
      for (let i = 0; i < lyd.length; i++) v.pluck(lyd[i], 'harp', { g: 0.3, d: 2, at: i * 0.035 });
      for (const m of [62, 66, 69, 74]) v.tone({ type: 'triangle', f: mf(m), a: 0.05, d: 1.6, g: 0.09, at: 0.45, vib: [5, 6] });
      const lp = v.filter('lowpass', 600, 1, v.out, 2400, 0.15, 0.45);
      v.tone({ type: 'sawtooth', f: mf(57), a: 0.05, d: 1.2, g: 0.08, at: 0.45, dest: lp });
      v.bell(1174.7, [1, 1, 1.5, 2.01, 0.3, 0.8, 3.0, 0.15, 0.5], 0.12, 0.45);
      v.noise({ kind: 'pink', ft: 'bandpass', f: 400, f2: 6000, a: 0.4, d: 0.8, g: 0.3 });
      v.tone({ f: 73.4, at: 0.45, d: 0.8, g: 0.5 });
      v.duck(0.4, 2);
    },
  },
  loot: {
    vol: 0.32, rev: 0.25, cool: 0.04,
    fn: (v) => {
      v.pluck(81, 'harp', { g: 0.6, d: 1.5 });
      v.pluck(86, 'harp', { g: 0.5, d: 1.5, at: 0.07 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2000, d: 0.08, g: 0.2 });
    },
  },
  loot_rare: {
    vol: 0.36, vary: 0, rev: 0.45, dly: 0.3,
    fn: (v) => {
      const up = [81, 85, 88, 92, 93];
      for (let i = 0; i < up.length; i++) v.pluck(up[i], 'tine', { g: 0.35, d: 2, at: i * 0.06 });
      v.bell(1760, [1, 1, 1.2, 2.01, 0.3, 0.6, 3.0, 0.15, 0.4], 0.12, 0.3);
      v.noise({ kind: 'white', ft: 'highpass', f: 6000, a: 0.1, d: 1, g: 0.08 });
      for (const m of [62, 69]) v.tone({ f: mf(m), a: 0.1, d: 1.2, g: 0.1 });
    },
  },
  coin: {
    vol: 0.4, vary: 0.06, cool: 0.03,
    fn: (v) => {
      const p = [1, 1, 0.25, 1.48, 0.6, 0.18, 2.32, 0.4, 0.12, 3.1, 0.25, 0.08];
      v.bell(2600, p, 0.25);
      v.bell(2600 * 1.33, p, 0.18, 0.06);
      click(v, 5000, 0.015, 0.3);
    },
  },
  quest_accept: {
    vol: 0.38, vary: 0, rev: 0.4, dly: 0.2,
    fn: (v) => {
      v.pluck(74, 'harp', { g: 0.6, d: 2 });
      v.pluck(81, 'harp', { g: 0.6, d: 2, at: 0.12 });
      for (const m of [62, 66, 69]) v.tone({ f: mf(m), a: 0.1, d: 0.9, g: 0.07, at: 0.12 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 3000, a: 0.02, d: 0.15, g: 0.2 });
    },
  },
  quest_update: {
    vol: 0.32, vary: 0, rev: 0.4, dly: 0.25,
    fn: (v) => {
      v.pluck(86, 'tine', { g: 0.5, d: 2 });
      v.pluck(81, 'harp', { g: 0.45, d: 2 });
    },
  },
  quest_complete: {
    vol: 0.52, vary: 0, rev: 0.5, dly: 0.25,
    fn: (v) => {
      const up = [62, 66, 69, 74, 78, 81];
      for (let i = 0; i < up.length; i++) v.pluck(up[i], 'harp', { g: 0.4, d: 2.5, at: i * 0.06 });
      for (const m of [50, 57, 62, 66]) v.tone({ type: 'triangle', f: mf(m), a: 0.15, d: 1.8, g: 0.08, at: 0.1 });
      const lp = v.filter('lowpass', 1500, 1);
      v.tone({ type: 'sawtooth', f: mf(69), a: 0.05, d: 1.2, g: 0.05, at: 0.3, dest: lp });
      v.bell(1174.7, [1, 1, 1.5, 2.01, 0.3, 0.8], 0.1, 0.35);
      v.duck(0.5, 1.5);
    },
  },
  ui_click: {
    vol: 0.33, vary: 0.05, cool: 0.02,
    fn: (v) => {
      v.tone({ f: 1400, f2: 1100, d: 0.025, g: 0.5 });
      snap(v, 3500, 0.012, 0.4, 0, 3);
    },
  },
  ui_open: {
    vol: 0.26, cool: 0.05,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 800, f2: 2400, a: 0.03, d: 0.12, g: 0.5 });
      snap(v, 4500, 0.06, 0.2, 0, 2);
      v.pluck(81, 'tine', { g: 0.2, d: 1, at: 0.05 });
    },
  },
  ui_close: {
    vol: 0.24, cool: 0.05,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 2200, f2: 700, a: 0.02, d: 0.12, g: 0.5 });
      v.tone({ f: 300, f2: 200, d: 0.04, g: 0.3, at: 0.08 });
    },
  },
  ui_equip: {
    vol: 0.28, cool: 0.05,
    fn: (v) => {
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1500, d: 0.08, g: 0.5 });
      v.bell(2200, [1, 1, 0.2, 2.4, 0.5, 0.1], 0.3, 0.05);
      snap(v, 3000, 0.02, 0.5, 0.1, 4);
    },
  },
  ui_error: {
    vol: 0.24, vary: 0, cool: 0.1,
    fn: (v) => {
      const lp = v.filter('lowpass', 1200, 0.7);
      v.tone({ type: 'triangle', f: 220, f2: 200, d: 0.08, g: 0.5, dest: lp });
      v.tone({ type: 'triangle', f: 185, f2: 170, d: 0.12, g: 0.5, at: 0.1, dest: lp });
    },
  },
  talk_blip: {
    vol: 0.21, vary: 0.035, cool: 0.06,
    fn: (v) => {
      v.tone({ type: 'triangle', f: 390, f2: 338, a: 0.007, d: 0.09, g: 0.47 });
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1150, f2: 750, a: 0.01, d: 0.095, g: 0.22 });
    },
  },
  reach_call: {
    vol: 0.29, vary: 0.005, rev: 0.09, cool: 0.8,
    fn: (v) => {
      // A small ceramic reed opening and closing, kept below field signals.
      for (const [at, midi, gain] of [[0, 76, 0.32], [0.13, 81, 0.21]] as const) {
        const f = mf(midi);
        v.pluck(midi, 'tine', { at, d: 0.24, g: gain });
        v.tone({ f: f * 0.99, f2: f, glide: 0.025, a: 0.015, at, d: 0.125, g: gain * 0.26 });
      }
      v.noise({ kind: 'pink', ft: 'bandpass', f: 1310, q: 1.6, a: 0.014, d: 0.105, g: 0.16 });
    },
  },
  discover: {
    vol: 0.48, vary: 0, rev: 0.6, dly: 0.3,
    fn: (v) => {
      for (const m of [62, 69, 76, 78, 80]) v.tone({ type: 'triangle', f: mf(m), a: 0.6, hold: 0.4, d: 1.5, g: 0.055, vib: [4.5, 7] });
      for (let i = 0; i < 6; i++) v.pluck(penta(74, i), 'harp', { g: 0.25, d: 2, at: i * 0.05 });
      v.noise({ kind: 'white', ft: 'highpass', f: 6500, a: 0.5, d: 1.2, g: 0.06 });
      v.tone({ f: 146.8, a: 0.5, d: 1.6, g: 0.2 });
      v.duck(0.55, 2.5);
    },
  },
};
