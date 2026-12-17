/**
 * The score: original themes for Sky Reach written as note data, plus a tiny
 * parser. Pure data/logic (no WebAudio), unit-tested.
 *
 * Melody syntax:  `A4:1.5 F#4:0.5 r:2 | ...`  (note:beats, `r` = rest, `|` = bar line)
 * Chord syntax:   `D3 A3 E4 F#4 | G2 D3 B3 / A2 E3 C#4 | ...`  (`/` splits a bar evenly)
 *
 * Everything sits in one harmonic world centred on D: D major / lydian for
 * the open sky, D dorian for the Underglow, D minor for combat, D phrygian
 * colour for the boss. That keeps crossfades between moods seamless.
 */
import type { MusicMood } from '../types';
import { noteToMidi } from '../util';

export interface NoteEv {
  /** beats from the start of the bar */
  t: number;
  /** beats */
  d: number;
  midi: number;
}

export interface ChordEv {
  t: number;
  d: number;
  notes: number[];
  /** lowest note, folded into bass range */
  bass: number;
  /** same chord as the previous event: pads keep ringing instead of re-bowing */
  tie: boolean;
  /** beats this chord rings including following tied events */
  run: number;
  /** chord notes above the bass, over three octaves (for harp arpeggios) */
  upper: number[];
  /** all chord notes, over two octaves (for ostinati) */
  all: number[];
}

export type LeadInst = 'flute' | 'ocarina' | 'brass';
export type PadInst = 'strings' | 'glass' | 'brass';
export type ArpInst = 'harp' | 'tine' | 'stacc' | 'pizz';
export type DrumKind = 'taiko' | 'tom' | 'frame' | 'snare' | 'shaker' | 'click' | 'swell' | 'crash';
export type BassStyle = 'hold' | 'drone' | 'root' | 'pulse' | 'waltz';

export interface ArpSpec {
  inst: ArpInst;
  /** space separated steps: index into the ladder, `-` rest, `0+2` = several notes */
  steps: string;
  /** steps per bar */
  per: number;
  gain: number;
  /** octave shift */
  oct?: number;
  /** use all chord notes (incl. bass) instead of the upper notes */
  all?: boolean;
  /** send to echo */
  wet?: boolean;
}

export interface SongDef {
  bpm: number;
  beats: number;
  chords: string;
  melody?: string;
  counter?: string;
  /** The Westgate tune's three empty bars admit the instruments found on the journey. */
  chimeAnswers?: boolean;
  /** bar the loop returns to (bars before it are an intro) */
  loopFrom?: number;
  lead?: { inst: LeadInst; gain: number; oct?: number; plan: string };
  pad?: { inst: PadInst; gain: number; cutoff: number; attack: number };
  bass?: { style: BassStyle; gain: number; pluck?: boolean };
  arps?: ArpSpec[];
  drums?: Partial<Record<DrumKind, string>>;
  /** replaces `drums` on the last bar of every 4-bar phrase */
  fill?: Partial<Record<DrumKind, string>>;
  drumGain?: number;
  /** drums only before this bar */
  drumsUntil?: number;
  /** chance per beat of a high kalimba sparkle */
  sparkle?: number;
  reverb: number;
  delay: number;
  /** echo time in beats */
  delayBeats: number;
}

export interface Song {
  id: string;
  def: SongDef;
  bars: number;
  spb: number;
  chords: ChordEv[][];
  melody: NoteEv[][] | null;
  counter: NoteEv[][] | null;
  melodyMax: number;
}

export function parseLine(src: string): { bars: NoteEv[][]; sums: number[] } {
  const bars: NoteEv[][] = [];
  const sums: number[] = [];
  for (const barSrc of src.split('|')) {
    const toks = barSrc.trim().split(/\s+/).filter(Boolean);
    if (!toks.length) continue;
    const bar: NoteEv[] = [];
    let t = 0;
    for (const tok of toks) {
      const [n, ds] = tok.split(':');
      const d = Number(ds);
      if (!(d > 0)) throw new Error(`bad duration in "${tok}"`);
      if (n !== 'r') {
        const midi = noteToMidi(n);
        if (Number.isNaN(midi)) throw new Error(`bad note "${tok}"`);
        bar.push({ t, d, midi });
      }
      t += d;
    }
    bars.push(bar);
    sums.push(t);
  }
  return { bars, sums };
}

function foldBass(m: number): number {
  while (m > 50) m -= 12;
  while (m < 36) m += 12;
  return m;
}

export function parseChords(src: string, beats: number): ChordEv[][] {
  const out: ChordEv[][] = [];
  let prev: ChordEv | null = null;
  let runHead: ChordEv | null = null;
  for (const barSrc of src.split('|')) {
    if (!barSrc.trim()) continue;
    const segs = barSrc.split('/');
    const d = beats / segs.length;
    const bar: ChordEv[] = [];
    segs.forEach((seg, i) => {
      const notes = seg.trim().split(/\s+/).filter(Boolean).map(noteToMidi);
      if (!notes.length || notes.some(Number.isNaN)) throw new Error(`bad chord "${seg}"`);
      notes.sort((a, b) => a - b);
      const tie = !!prev && prev.notes.length === notes.length && prev.notes.every((n, k) => n === notes[k]);
      const upperBase = notes.slice(1);
      const upper: number[] = [];
      for (let o = 0; o < 3; o++) for (const n of upperBase) upper.push(n + 12 * o);
      const all: number[] = [];
      for (let o = 0; o < 2; o++) for (const n of notes) all.push(n + 12 * o);
      const ev: ChordEv = { t: i * d, d, notes, bass: foldBass(notes[0]), tie, run: d, upper, all };
      if (tie && runHead) runHead.run += d;
      else runHead = ev;
      bar.push(ev);
      prev = ev;
    });
    out.push(bar);
  }
  return out;
}

// ───────────────────────── themes ─────────────────────────

/** "Sky Reach" main theme, D major with a lydian lift (E/D) and a borrowed Gm6 sigh. */
const SKY_CHORDS = `
  D3 A3 E4 F#4 | D3 B3 E4 G#4 | B2 F#3 A3 D4 | G2 D3 F#3 B3 |
  F#2 A3 D4 E4 | E2 B2 G3 D4 | G2 B3 D4 F#4 | A2 D4 E4 / A2 C#4 E4 |
  B2 F#3 B3 D4 | F#2 A3 C#4 E4 | G2 D3 F#3 B3 | F#2 A3 D4 |
  E2 B3 D4 F#4 | G2 D3 F#3 B3 / A2 C#4 E4 G4 | G2 Bb3 D4 E4 | D3 A3 E4 F#4`;

const SKY_MELODY = `
  r:1 A4:1 D5:1 E5:1 | r:4 | D5:1.5 C#5:0.5 B4:2 | r:4 |
  A4:1 D5:1 E5:1 F#5:1 | G5:2 F#5:1 E5:1 | F#5:1.5 D5:0.5 B4:2 | r:4 |
  r:1 F#5:1 B5:1 A5:1 | A5:2 E5:1 C#5:1 | D5:1.5 E5:0.5 F#5:2 | A4:2 r:0.5 A4:0.5 B4:0.5 C#5:0.5 |
  D5:1 E5:1 F#5:1 G5:1 | A5:2 G5:1 E5:1 | D5:1.5 E5:0.5 Bb4:2 | A4:4`;

/** Long-note counter line over the same changes (alternate passes). */
const SKY_COUNTER = `
  F#5:4 | G#5:2 E5:2 | F#5:3 D5:1 | D5:4 |
  E5:2 F#5:2 | G5:3 B4:1 | D5:4 | D5:2 C#5:2 |
  D5:4 | C#5:2 E5:2 | F#5:2 D5:2 | A4:4 |
  B4:2 D5:2 | D5:2 C#5:2 | Bb4:4 | A4:4`;

/** Kitewick: a lilting 3/4 variation built on the same rising A–D–E–F# motif. */
const VILLAGE_CHORDS = `
  D3 A3 F#4 | G2 D3 B3 | F#2 A3 D4 | A2 E3 C#4 |
  B2 F#3 D4 | G2 D3 B3 | E2 D3 G3 | A2 G3 C#4 |
  D3 A3 F#4 | G2 D3 B3 | F#2 A3 D4 | B2 F#3 D4 |
  G2 D3 B3 | A2 E3 C#4 | A2 G3 C#4 | D3 A3 F#4`;

const VILLAGE_MELODY = `
  A4:1 D5:1 E5:1 | F#5:1.5 E5:0.5 D5:1 | A4:2 F#4:1 | E4:1 A4:1 C#5:1 |
  B4:1 D5:1 F#5:1 | G5:1.5 F#5:0.5 E5:1 | E5:1 D5:1 B4:1 | C#5:2 A4:1 |
  A4:1 D5:1 E5:1 | F#5:1 G5:1 D5:1 | A5:2 F#5:1 | F#5:1 E5:1 D5:1 |
  B4:1 D5:1 G5:1 | E5:2 C#5:1 | G5:1 E5:1 C#5:1 | D5:3`;

const VILLAGE_COUNTER = `
  F#5:3 | D5:3 | D5:2 A4:1 | C#5:3 |
  D5:3 | B4:2 D5:1 | G5:2 E5:1 | E5:3 |
  F#5:3 | G5:2 B4:1 | A4:3 | B4:2 D5:1 |
  D5:3 | C#5:2 E5:1 | E5:2 C#5:1 | D5:3`;

/** Gale Heights: thin, high lydian air (D – E/D shimmer). */
const HEIGHTS_CHORDS = `
  D3 A3 E4 F#4 | D3 B3 E4 G#4 | D3 A3 E4 F#4 | D3 B3 E4 G#4 |
  B2 A3 D4 F#4 | C#3 G#3 B3 E4 | F#2 A3 C#4 E4 | D3 B3 E4 G#4`;

const HEIGHTS_MELODY = `
  r:2 A5:2 | B5:3 G#5:1 | F#5:4 | E5:2 G#5:2 |
  F#5:3 D5:1 | E5:2 B4:2 | C#5:4 | r:1 E5:1 F#5:1 G#5:1`;

/** The bare stone of the Crown keeps a low D with an uneasy E-flat. */
const CROWN_CHORDS = `
  D3 A3 D4 Eb4 | D3 Ab3 C4 F4 | Bb2 F3 A3 D4 | D3 A3 Eb4 F4 |
  G2 D3 F3 Bb3 | Eb3 Bb3 D4 G4 | C3 G3 Bb3 E4 | A2 E3 G3 C#4`;

const CROWN_MELODY = `
  r:1 A4:1 Eb5:1 D5:1 | r:1.5 Ab4:2.5 | F4:2 r:1 D5:1 | Eb5:3 r:1 |
  r:2 Bb4:1 A4:1 | G4:2.5 D5:1.5 | E5:3 D5:1 | C#5:1.5 A4:2.5`;

/** The Underglow: D dorian, bioluminescent and slow. */
const UNDERGLOW_CHORDS = `
  D3 A3 E4 F4 | D3 G3 B3 E4 | Bb2 F3 A3 D4 | C3 G3 A3 E4 |
  D3 A3 E4 F4 | G2 F3 A3 B3 | Bb2 F3 A3 D4 | A2 D3 E3 A3`;

const UNDERGLOW_MELODY = `
  r:2 A4:1 D5:1 | E5:3 r:1 | F5:2 E5:1 D5:1 | C5:3 r:1 |
  r:1 D5:1 E5:1 F5:1 | G5:2 F5:1 E5:1 | D5:3 A4:1 | E5:4`;

/** Dungeons (Rootvault, the Gull's hold): D minor with a phrygian shadow. */
const DUNGEON_CHORDS = `
  D3 A3 F4 | Bb2 F3 A3 D4 | G2 D3 Bb3 | A2 E3 D4 / A2 E3 C#4 |
  D3 A3 F4 | D3 G3 Bb3 Eb4 | G2 E3 Bb3 D4 | A2 G3 C#4 E4`;

const DUNGEON_MELODY = `
  r:4 | A4:2 F4:2 | G4:3 D4:1 | E4:4 |
  r:4 | Bb4:2 G4:2 | E4:3 D4:1 | C#4:4`;

/** Combat: the main motif turned minor and driven. */
const COMBAT_CHORDS = `
  D3 A3 D4 F4 | Bb2 F3 Bb3 D4 | C3 G3 C4 E4 | D3 A3 D4 F4 / A2 E3 A3 C#4 |
  D3 A3 D4 F4 | F2 C3 A3 C4 | C3 G3 E4 G4 / B2 G3 D4 G4 | Bb2 F3 D4 / A2 E3 C#4`;

const COMBAT_MELODY = `
  A4:0.5 D5:0.5 E5:0.5 F5:1.5 E5:0.5 D5:0.5 | D5:1.5 F5:0.5 Bb4:2 | C5:1 E5:1 G5:1.5 E5:0.5 | F5:2 E5:1 C#5:1 |
  A4:0.5 D5:0.5 E5:0.5 F5:1.5 G5:0.5 A5:0.5 | A5:2 F5:1 C5:1 | E5:1 G5:1 D5:2 | D5:1 F5:1 E5:2`;

const COMBAT_COUNTER = `
  D5:4 | D5:2 F5:2 | E5:4 | F5:2 E5:2 |
  A5:4 | F5:2 A5:2 | G5:2 D5:2 | F5:2 E5:2`;

/** Boss: bigger and darker (phrygian Eb), still singing. */
const BOSS_CHORDS = `
  D3 A3 D4 F4 | Eb3 Bb3 Eb4 G4 | D3 A3 D4 F4 | Bb2 F3 Bb3 D4 / C3 G3 C4 E4 |
  G2 D3 G3 Bb3 | Eb3 Bb3 Eb4 G4 | Bb2 F3 D4 / C3 G3 E4 | A2 E3 A3 C#4`;

const BOSS_MELODY = `
  D5:1.5 A4:0.5 D5:1 F5:1 | Eb5:2 D5:1 Bb4:1 | A4:2.5 D5:0.5 F5:0.5 A5:0.5 | Bb5:1 A5:0.5 F5:0.5 G5:1 E5:1 |
  G5:1.5 F5:0.5 D5:2 | Eb5:1 G5:1 Bb5:2 | A5:1 F5:1 G5:1 E5:1 | E5:1 C#5:1 A4:2`;

/** Victory: a 4-bar fanfare, then the second half of the main theme, calm. */
const VICTORY_CHORDS = `
  D3 A3 D4 F#4 | G2 D3 B3 G4 / A2 E3 C#4 A4 | B2 F#3 D4 B4 / G2 D3 B3 G4 | D3 A3 F#4 D5 |
  B2 F#3 B3 D4 | F#2 A3 C#4 E4 | G2 D3 F#3 B3 | F#2 A3 D4 |
  E2 B3 D4 F#4 | G2 D3 F#3 B3 / A2 C#4 E4 G4 | G2 Bb3 D4 E4 | D3 A3 E4 F#4`;

const VICTORY_MELODY = `
  A4:0.5 D5:0.5 F#5:1 A5:2 | G5:1 B5:1 A5:1 E5:1 | F#5:1 D5:1 B4:1 D5:1 | F#5:4 |
  r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4 | r:4`;

const SKY_HARP = '0 1 2 3 4 3 2 1';

export const SONGS: Record<Exclude<MusicMood, 'none'>, SongDef> = {
  title: {
    bpm: 72, beats: 4, chords: SKY_CHORDS, melody: SKY_MELODY, counter: SKY_COUNTER, chimeAnswers: true,
    lead: { inst: 'flute', gain: 0.16, plan: 'mc' },
    pad: { inst: 'strings', gain: 0.13, cutoff: 1300, attack: 1.6 },
    bass: { style: 'hold', gain: 0.2 },
    arps: [{ inst: 'harp', steps: '0 1 2 4 3 2 1 2', per: 8, gain: 0.2 }],
    sparkle: 0.25, reverb: 0.55, delay: 0.22, delayBeats: 0.75,
  },
  explore: {
    bpm: 84, beats: 4, chords: SKY_CHORDS, melody: SKY_MELODY, counter: SKY_COUNTER, chimeAnswers: true,
    lead: { inst: 'flute', gain: 0.15, plan: 'mcr?' },
    pad: { inst: 'strings', gain: 0.12, cutoff: 1500, attack: 1.0 },
    bass: { style: 'hold', gain: 0.2 },
    arps: [{ inst: 'harp', steps: SKY_HARP, per: 8, gain: 0.2 }],
    drums: { shaker: '..o...o...o...o.', frame: 'o.......o.......' },
    drumGain: 0.45, sparkle: 0.15, reverb: 0.45, delay: 0.18, delayBeats: 0.75,
  },
  village: {
    bpm: 108, beats: 3, chords: VILLAGE_CHORDS, melody: VILLAGE_MELODY, counter: VILLAGE_COUNTER,
    lead: { inst: 'ocarina', gain: 0.17, plan: 'mmc?' },
    pad: { inst: 'strings', gain: 0.11, cutoff: 1600, attack: 0.5 },
    bass: { style: 'waltz', gain: 0.24, pluck: true },
    arps: [
      { inst: 'harp', steps: '- - 0+1 - 0+1 -', per: 6, gain: 0.16 },
      { inst: 'tine', steps: '- 3 - 4 - 5', per: 6, gain: 0.08, wet: true },
    ],
    drums: { frame: 'x.....', shaker: '..o.o.', click: '...o..' },
    drumGain: 0.5, sparkle: 0.08, reverb: 0.35, delay: 0.12, delayBeats: 1,
  },
  heights: {
    bpm: 76, beats: 4, chords: HEIGHTS_CHORDS, melody: HEIGHTS_MELODY,
    lead: { inst: 'ocarina', gain: 0.12, plan: 'rm' },
    pad: { inst: 'glass', gain: 0.13, cutoff: 3200, attack: 1.4 },
    bass: { style: 'drone', gain: 0.12 },
    arps: [{ inst: 'tine', steps: '0 2 4 6 5 3 1 -', per: 8, gain: 0.15, oct: 1, wet: true }],
    sparkle: 0.3, reverb: 0.6, delay: 0.3, delayBeats: 0.75,
  },
  crown: {
    bpm: 62, beats: 4, chords: CROWN_CHORDS, melody: CROWN_MELODY,
    lead: { inst: 'ocarina', gain: 0.145, plan: 'mmr' },
    pad: { inst: 'glass', gain: 0.11, cutoff: 1560, attack: 1.65 },
    bass: { style: 'drone', gain: 0.16 },
    arps: [{ inst: 'pizz', steps: '- 2 - - 0 - - 3', per: 8, gain: 0.125, wet: true }],
    drums: { frame: 'x.........o.....', swell: '............o...' },
    drumGain: 0.38, reverb: 0.49, delay: 0.15, delayBeats: 0.75,
  },
  flight: {
    bpm: 104, beats: 4, chords: SKY_CHORDS, melody: SKY_MELODY, counter: SKY_COUNTER, chimeAnswers: true,
    lead: { inst: 'flute', gain: 0.15, plan: 'mmcu' },
    pad: { inst: 'strings', gain: 0.13, cutoff: 2200, attack: 0.5 },
    bass: { style: 'pulse', gain: 0.17, pluck: true },
    arps: [{ inst: 'harp', steps: '0 1 2 3 4 5 4 3 2 3 4 5 6 5 4 3', per: 16, gain: 0.15 }],
    drums: { taiko: 'x.....x.x.......', frame: '....o.......o...', shaker: 'oxoxoxoxoxoxoxox' },
    fill: { taiko: 'x.....x.x...x.x.', tom: '..........o.x.xx', shaker: 'oxoxoxoxoxoxoxox' },
    drumGain: 0.5, sparkle: 0.1, reverb: 0.35, delay: 0.14, delayBeats: 0.75,
  },
  underglow: {
    bpm: 66, beats: 4, chords: UNDERGLOW_CHORDS, melody: UNDERGLOW_MELODY,
    lead: { inst: 'ocarina', gain: 0.13, plan: 'rm' },
    pad: { inst: 'strings', gain: 0.12, cutoff: 750, attack: 1.8 },
    bass: { style: 'drone', gain: 0.15 },
    arps: [{ inst: 'tine', steps: '0 - - 2 - 4 - -', per: 8, gain: 0.17, wet: true }],
    sparkle: 0.2, reverb: 0.6, delay: 0.4, delayBeats: 0.75,
  },
  dungeon: {
    bpm: 60, beats: 4, chords: DUNGEON_CHORDS, melody: DUNGEON_MELODY,
    lead: { inst: 'ocarina', gain: 0.12, plan: 'rmr' },
    pad: { inst: 'strings', gain: 0.11, cutoff: 620, attack: 2.0 },
    bass: { style: 'drone', gain: 0.16 },
    arps: [{ inst: 'tine', steps: '- - 0 - - - 3 -', per: 8, gain: 0.11, wet: true }],
    drums: { taiko: 'x..o............' },
    drumGain: 0.4, sparkle: 0.06, reverb: 0.6, delay: 0.35, delayBeats: 1.5,
  },
  combat: {
    bpm: 132, beats: 4, chords: COMBAT_CHORDS, melody: COMBAT_MELODY, counter: COMBAT_COUNTER,
    lead: { inst: 'brass', gain: 0.12, plan: 'mrmc' },
    pad: { inst: 'strings', gain: 0.11, cutoff: 2000, attack: 0.15 },
    bass: { style: 'pulse', gain: 0.2 },
    arps: [{ inst: 'stacc', steps: '0 0 2 0 1 0 2 1', per: 8, gain: 0.13, all: true }],
    drums: { taiko: 'X..x..x.X...x...', snare: '....x.......x...', shaker: 'xoxoxoxoxoxoxoxo' },
    fill: { taiko: 'X..x..x.X.x.x.xx', snare: '....x...x.x.xxxx', tom: '........o.x.xxXX', shaker: 'xoxoxoxoxoxoxoxo' },
    drumGain: 0.7, reverb: 0.25, delay: 0.1, delayBeats: 0.5,
  },
  boss: {
    bpm: 140, beats: 4, chords: BOSS_CHORDS, melody: BOSS_MELODY,
    lead: { inst: 'brass', gain: 0.14, plan: 'mmmr' },
    pad: { inst: 'brass', gain: 0.1, cutoff: 1800, attack: 0.2 },
    bass: { style: 'pulse', gain: 0.22 },
    arps: [{ inst: 'stacc', steps: '0 0 1 0 0 2 0 1 0 0 1 0 0 3 2 1', per: 16, gain: 0.11, all: true }],
    drums: { taiko: 'X.x.X..xX.x.X.xx', tom: '..x...x...x..x..', snare: '....X.......X...', shaker: 'xoxoxoxoxoxoxoxo' },
    fill: { taiko: 'X.x.X.x.XxXxXXXX', tom: 'x.x.x.x.xxxxxxxx', snare: '....X...X.X.XXXX', swell: 'x...............' },
    drumGain: 0.75, reverb: 0.3, delay: 0.08, delayBeats: 0.5,
  },
  victory: {
    bpm: 88, beats: 4, chords: VICTORY_CHORDS, melody: VICTORY_MELODY, loopFrom: 4,
    lead: { inst: 'brass', gain: 0.14, plan: 'm' },
    pad: { inst: 'strings', gain: 0.15, cutoff: 1800, attack: 0.4 },
    bass: { style: 'hold', gain: 0.2 },
    arps: [{ inst: 'harp', steps: SKY_HARP, per: 8, gain: 0.2 }],
    drums: { taiko: 'X.......X.x.X...', crash: 'x...............' },
    drumsUntil: 4, drumGain: 0.6, sparkle: 0.2, reverb: 0.5, delay: 0.2, delayBeats: 0.75,
  },
};

export function buildSong(id: string, def: SongDef): Song {
  const chords = parseChords(def.chords, def.beats);
  const mel = def.melody ? parseLine(def.melody).bars : null;
  const ctr = def.counter ? parseLine(def.counter).bars : null;
  let melodyMax = 0;
  if (mel) for (const b of mel) for (const n of b) melodyMax = Math.max(melodyMax, n.midi);
  return { id, def, bars: chords.length, spb: 60 / def.bpm, chords, melody: mel, counter: ctr, melodyMax };
}

let cache: Map<string, Song> | null = null;

export function getSong(mood: Exclude<MusicMood, 'none'>): Song {
  if (!cache) cache = new Map();
  let s = cache.get(mood);
  if (!s) cache.set(mood, (s = buildSong(mood, SONGS[mood])));
  return s;
}

/** Velocity of a drum-pattern character. */
export function drumVel(ch: string): number {
  return ch === 'X' ? 1 : ch === 'x' ? 0.72 : ch === 'o' ? 0.42 : 0;
}
