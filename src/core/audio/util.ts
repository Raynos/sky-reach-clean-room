/** Pure helpers (no WebAudio) shared by the audio layer. Unit-tested. */
import type { AudioSettings } from './types';

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** 'C4' → 60, 'F#5' → 78, 'Bb3' → 58. Returns NaN for anything else. */
export function noteToMidi(name: string): number {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) return NaN;
  let n = NOTE_INDEX[m[1]];
  if (m[2] === '#') n += 1;
  else if (m[2] === 'b') n -= 1;
  return n + (Number(m[3]) + 1) * 12;
}

/** Multiplicative random variation: base * (1 ± amount). */
export function vary(base: number, amount: number, rnd: () => number = Math.random): number {
  return base * (1 + (rnd() * 2 - 1) * amount);
}

export interface Spatial {
  /** linear gain 0..1 from distance (and a little for "behind") */
  gain: number;
  /** stereo pan -1..1 */
  pan: number;
  dist: number;
  /** 0 = in front, 1 = directly behind */
  behind: number;
}

const REF_DIST = 6;
const MAX_DIST = 120;

/**
 * Simple stereo pan + inverse-distance rolloff relative to a listener at L
 * looking along (fx, fz) on the xz plane. +x east, +z south, y up; right of
 * forward (0,-1) is (+1,0). Writes into `out` (no allocation).
 */
export function spatialize(
  lx: number, ly: number, lz: number, fx: number, fz: number,
  sx: number, sy: number, sz: number, out: Spatial,
): Spatial {
  const dx = sx - lx, dy = sy - ly, dz = sz - lz;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const h = Math.sqrt(dx * dx + dz * dz);
  let flen = Math.sqrt(fx * fx + fz * fz);
  if (flen < 1e-6) { fx = 0; fz = -1; flen = 1; }
  const nfx = fx / flen, nfz = fz / flen;
  const rx = -nfz, rz = nfx;
  let pan = 0, behind = 0;
  if (h > 1e-3) {
    const side = (dx * rx + dz * rz) / h;
    const front = (dx * nfx + dz * nfz) / h;
    // keep near sources centred, never fully hard-panned
    pan = clamp(side * Math.min(1, h / 4), -1, 1) * 0.8;
    behind = front < 0 ? -front * Math.min(1, h / 6) : 0;
  }
  let gain = 0;
  if (dist < MAX_DIST) {
    gain = dist <= REF_DIST ? 1 : REF_DIST / (REF_DIST + (dist - REF_DIST) * 0.9);
    // fade to exactly zero at the edge
    const edge = dist / MAX_DIST;
    if (edge > 0.7) gain *= (1 - edge) / 0.3;
    gain *= 1 - behind * 0.2;
  }
  out.gain = gain;
  out.pan = pan;
  out.dist = dist;
  out.behind = behind;
  return out;
}

export const DEFAULT_SETTINGS: AudioSettings = { master: 0.9, music: 0.7, sfx: 0.9, muted: false };

const num01 = (v: unknown, d: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? clamp01(v) : d;

/** Accepts anything (e.g. parsed localStorage JSON) and returns valid settings. */
export function sanitizeSettings(raw: unknown): AudioSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    master: num01(r.master, DEFAULT_SETTINGS.master),
    music: num01(r.music, DEFAULT_SETTINGS.music),
    sfx: num01(r.sfx, DEFAULT_SETTINGS.sfx),
    muted: typeof r.muted === 'boolean' ? r.muted : DEFAULT_SETTINGS.muted,
  };
}

/** Perceptual volume curve for a 0..1 slider. */
export function sliderGain(v: number): number {
  const c = clamp01(v);
  return c * c;
}

/** Cheap deterministic "gust" wobble in roughly 0..1 for a time in seconds. */
export function gustNoise(t: number, seed: number): number {
  const a = Math.sin(t * 0.43 + seed) * 0.5;
  const b = Math.sin(t * 1.13 + seed * 2.7) * 0.3;
  const c = Math.sin(t * 2.71 + seed * 5.1) * 0.2;
  return 0.5 + 0.5 * (a + b + c);
}
