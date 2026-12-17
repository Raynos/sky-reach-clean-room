import type { LanternTideArrangement, MusicMood } from '../types';
import { type MusicOut, playLead, playPluck } from './instruments';
import type { ChordEv } from './score';

type TideVoice = 'bell' | 'string' | 'breath';
type TideNote = readonly [voice: TideVoice, at: number, pitch: number, length?: number];
type Phrase = readonly (readonly TideNote[])[];

// Fractions of a bar let the same question and answer breathe in Kitewick's
// waltz and in the four-beat open sky. The string call is the Reach's A–D–E–F#.
const ECLIPSE: Phrase = [
  [['bell', 0, 81], ['string', 0.24, 69], ['string', 0.48, 74], ['string', 0.69, 76]],
  [['string', 0, 62], ['breath', 0.24, 78, 0.36], ['breath', 0.62, 76, 0.24]],
  [['bell', 0.04, 83], ['string', 0.32, 66], ['string', 0.53, 71], ['string', 0.78, 74]],
  [['string', 0.19, 69], ['breath', 0.50, 74, 0.40]],
  [['bell', 0, 81], ['string', 0.24, 74], ['string', 0.48, 78], ['string', 0.73, 76]],
  [['string', 0.08, 64], ['breath', 0.29, 79, 0.31], ['breath', 0.62, 76, 0.28]],
  [['bell', 0.05, 78], ['string', 0.32, 76], ['string', 0.55, 74], ['string', 0.76, 69]],
  [['breath', 0.08, 74, 0.68]],
];

const VOYAGE: Phrase = [
  [['bell', 0, 81], ['string', 0, 69], ['string', 0.18, 74], ['string', 0.34, 76], ['string', 0.55, 78], ['breath', 0.73, 81, 0.22]],
  [['string', 0.08, 69], ['string', 0.26, 71], ['breath', 0.38, 83, 0.25], ['breath', 0.65, 81, 0.29]],
  [['bell', 0, 78], ['string', 0.12, 66], ['string', 0.35, 71], ['string', 0.48, 74], ['string', 0.70, 78], ['string', 0.84, 81]],
  [['breath', 0.18, 81, 0.33], ['string', 0.55, 69], ['string', 0.73, 74]],
  [['bell', 0, 86], ['string', 0, 74], ['string', 0.18, 76], ['string', 0.36, 78], ['string', 0.57, 81], ['breath', 0.75, 83, 0.22]],
  [['string', 0.05, 67], ['string', 0.29, 74], ['breath', 0.42, 79, 0.27], ['breath', 0.71, 76, 0.24]],
  [['bell', 0.09, 81], ['string', 0.22, 78], ['string', 0.39, 76], ['string', 0.68, 74], ['string', 0.83, 69]],
  [['string', 0, 62], ['breath', 0.13, 74, 0.59], ['bell', 0.74, 86]],
];

export function lanternArrangement(mood: MusicMood, mode: LanternTideArrangement): LanternTideArrangement {
  switch (mood) {
    case 'explore':
    case 'village':
    case 'flight':
    case 'underglow':
    case 'heights':
    case 'crown': return mode;
    default: return 'off';
  }
}

/** Retain the phrase's register and resolve its voice against the current chord. */
function fitPitch(pitch: number, chord: ChordEv): number {
  let fitted = pitch;
  let distance = Infinity;
  for (const member of chord.notes) {
    const interval = ((((member - pitch) % 12) + 18) % 12) - 6;
    const diff = Math.abs(interval);
    if (diff >= distance) continue;
    distance = diff;
    fitted = pitch + interval;
  }
  return fitted;
}

export function playLanternPhrase(
  out: MusicOut, mode: Exclude<LanternTideArrangement, 'off'>,
  t0: number, bar: number, beats: number, spb: number, chords: readonly ChordEv[],
): void {
  const sailing = mode === 'voyage';
  const score = sailing ? VOYAGE : ECLIPSE;
  const seconds = spb * beats;
  let chordIndex = 0;
  let priorPitch = -1;
  let priorEnd = -1;
  for (const [voice, at, written, length = 0] of score[bar % score.length]) {
    while (chordIndex + 1 < chords.length && chords[chordIndex + 1].t <= at * beats) chordIndex++;
    const pitch = fitPitch(written, chords[chordIndex]);
    const t = t0 + at * seconds;
    if (voice === 'bell') playPluck(out, t, pitch, 'tine', sailing ? 0.145 : 0.12, out.wet, 1.2);
    else if (voice === 'string') playPluck(out, t, pitch, 'zither', sailing ? 0.26 : 0.21, out.out);
    else {
      playLead(out, t, length * seconds, pitch, 'flute', sailing ? 0.16 : 0.125,
        t - priorEnd < 0.09 ? priorPitch : -1);
      priorEnd = t + length * seconds;
      priorPitch = pitch;
    }
  }
}
