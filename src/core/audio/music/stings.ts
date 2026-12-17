/** One-shot musical stingers, in the score's key (D), played over the music. */
import type { StingKind } from '../types';
import { CHIME_NOTES } from './chimes';
import { type MusicOut, playBass, playDrum, playLead, playPad, playPluck } from './instruments';

export interface StingDef {
  /** duck the score to this level ... */
  duck: number;
  /** ... for this long (s) */
  hold: number;
  play: (c: MusicOut, t: number) => void;
}

const D_LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const lyd = (base: number, step: number): number => base + Math.floor(step / 7) * 12 + D_LYDIAN[step % 7];

function line(c: MusicOut, t: number, notes: [number, number, number][], inst: 'flute' | 'ocarina' | 'brass', gain: number, legato = true): void {
  let prev = -1;
  for (const [m, at, d] of notes) {
    playLead(c, t + at, d, m, inst, gain, legato ? prev : -1);
    prev = m;
  }
}

export const STINGS: Record<StingKind, StingDef> = {
  homecoming: {
    duck: 0.24, hold: 5.6,
    play: (c, t) => {
      playPad(c, t, 2.8, [50, 57, 64, 66], 'strings', 0.18, 1640, 0.75);
      playPad(c, t + 2.7, 2.7, [50, 57, 62, 66, 74], 'strings', 0.15, 1700, 0.55);
      line(c, t, [[69, 0.38, 0.59], [74, 1.05, 0.61], [76, 1.72, 0.85], [74, 3.23, 1.9]], 'flute', 0.17);
      CHIME_NOTES[0].forEach((m, i) => playPluck(c, t + 0.21 + i * 0.8, m, 'harp', 0.17, c.out));
      CHIME_NOTES[1].forEach((m, i) => playPluck(c, t + 2.58 + i * 0.18, m, 'harp', 0.125, c.wet));
      CHIME_NOTES[2].forEach((m, i) => playPluck(c, t + 3.54 + i * 0.16, m, 'tine', 0.13, c.wet));
    },
  },
  discover: {
    duck: 0.45, hold: 3,
    play: (c, t) => {
      [74, 78, 81, 85, 88].forEach((m, i) => playPluck(c, t + i * 0.09, m, 'tine', 0.22, c.wet));
      playPad(c, t, 2.5, [62, 69, 76, 78], 'glass', 0.16, 3500, 0.6);
      playLead(c, t + 0.5, 1.6, 81, 'flute', 0.12);
      playDrum(c, t, 'swell', 0.5, 0.45);
    },
  },
  vista: {
    duck: 0.3, hold: 6,
    play: (c, t) => {
      playPad(c, t, 2.6, [50, 57, 64, 66], 'strings', 0.2, 1800, 1.2);
      playPad(c, t + 2.6, 3.2, [50, 59, 64, 68], 'strings', 0.2, 2000, 1.0);
      for (let i = 0; i < 15; i++) playPluck(c, t + i * 0.045, lyd(62, i), 'harp', 0.18, c.wet);
      line(c, t, [[81, 0.6, 1.35], [83, 2.0, 0.6], [80, 2.6, 1.0], [81, 3.6, 2.2]], 'flute', 0.13);
      playBass(c, t, 5.5, 38, 0.2, false, true);
    },
  },
  questComplete: {
    duck: 0.4, hold: 2.5,
    play: (c, t) => {
      playPad(c, t, 0.28, [55, 59, 62, 67], 'brass', 0.2, 2600, 0.03);
      playPad(c, t + 0.32, 0.28, [57, 61, 64, 69], 'brass', 0.2, 2600, 0.03);
      playPad(c, t + 0.64, 1.8, [50, 62, 66, 69, 74], 'brass', 0.22, 2800, 0.05);
      [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => playPluck(c, t + 0.64 + i * 0.05, m, 'harp', 0.18, c.wet));
      playDrum(c, t + 0.64, 'taiko', 0.8);
      playDrum(c, t + 0.64, 'crash', 0.6);
      playBass(c, t + 0.64, 1.6, 38, 0.22, false);
    },
  },
  levelUp: {
    duck: 0.35, hold: 3,
    play: (c, t) => {
      for (let i = 0; i < 16; i++) playPluck(c, t + i * 0.038, lyd(50, i), 'harp', 0.16, c.wet);
      playDrum(c, t, 'swell', 0.8, 0.6);
      const h = t + 0.62;
      playPad(c, h, 2, [50, 57, 62, 66, 69], 'brass', 0.24, 3000, 0.06);
      playPad(c, h, 2.4, [62, 69, 74, 78], 'strings', 0.12, 2400, 0.3);
      line(c, h, [[78, 0, 0.35], [81, 0.35, 1.6]], 'brass', 0.1);
      [86, 90, 93].forEach((m, i) => playPluck(c, h + 0.1 + i * 0.08, m, 'tine', 0.16, c.wet));
      playDrum(c, h, 'taiko', 1);
      playDrum(c, h, 'crash', 0.7);
      playBass(c, h, 1.8, 38, 0.25, false);
    },
  },
  bossIntro: {
    duck: 0.2, hold: 2.6,
    play: (c, t) => {
      [0, 0.5, 0.85, 1.1, 1.3, 1.45].forEach((at, i) => playDrum(c, t + at, 'taiko', 0.55 + i * 0.07));
      playDrum(c, t, 'swell', 0.9, 1.6);
      playPad(c, t, 2.6, [38, 45, 51, 57], 'brass', 0.26, 900, 1.2);
      playDrum(c, t + 1.6, 'taiko', 1);
      playDrum(c, t + 1.6, 'tom', 1);
      playDrum(c, t + 1.6, 'crash', 0.9);
      line(c, t + 1.6, [[62, 0, 0.3], [63, 0.3, 1.2]], 'brass', 0.12, false);
      playBass(c, t + 1.6, 1.5, 38, 0.3, false);
    },
  },
  death: {
    duck: 0.15, hold: 4.5,
    play: (c, t) => {
      playPad(c, t, 2, [50, 57, 62, 65], 'strings', 0.18, 900, 0.8);
      playPad(c, t + 2, 3, [46, 53, 62, 65], 'strings', 0.18, 800, 0.8);
      line(c, t + 0.2, [[69, 0, 0.6], [67, 0.6, 0.4], [65, 1.0, 0.6], [64, 1.6, 0.4], [62, 2.0, 2.2]], 'flute', 0.12);
      playDrum(c, t, 'taiko', 0.5);
      playBass(c, t, 4.5, 38, 0.18, false, true);
    },
  },
  victory: {
    duck: 0.2, hold: 3,
    play: (c, t) => {
      line(c, t, [[74, 0, 0.11], [74, 0.13, 0.11], [74, 0.26, 0.11], [78, 0.39, 0.28], [81, 0.7, 1.2]], 'brass', 0.13, false);
      playPad(c, t + 0.7, 2, [50, 62, 66, 69, 74], 'brass', 0.22, 3000, 0.05);
      for (const at of [0, 0.39]) playDrum(c, t + at, 'taiko', 0.7);
      playDrum(c, t + 0.7, 'taiko', 1);
      playDrum(c, t + 0.7, 'crash', 0.8);
      for (let i = 0; i < 12; i++) playPluck(c, t + 0.7 + i * 0.04, lyd(62, i), 'harp', 0.15, c.wet);
      playBass(c, t + 0.7, 2, 38, 0.25, false);
    },
  },
};
