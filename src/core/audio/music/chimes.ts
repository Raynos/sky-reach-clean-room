import type { NoteEv } from './score';

export const CAMPAIGN_CHIMES = ['chime_depths', 'chime_tides', 'chime_gale'] as const;
export type CampaignChime = typeof CAMPAIGN_CHIMES[number];

/** The same pitches appear in each found instrument and in the repaired score. */
export const CHIME_NOTES = [[50, 57, 62], [69, 66, 71, 69], [74, 76, 81, 86]] as const;

export function chimeMask(items: readonly CampaignChime[]): number {
  return items.reduce((mask, item) => mask | (1 << CAMPAIGN_CHIMES.indexOf(item)), 0);
}

const ANSWERS = [
  { bar: 1, notes: CHIME_NOTES[0].map((midi, t) => ({ midi: midi + 12, t, d: t === 2 ? 2 : 1 })) },
  { bar: 3, notes: CHIME_NOTES[1].map((midi, t) => ({ midi, t, d: 1 })) },
  { bar: 7, notes: CHIME_NOTES[2].map((midi, t) => ({ midi, t: t * 0.75, d: t === 3 ? 1.75 : 0.75 })) },
];

export function chimeAnswer(bar: number, mask: number): readonly NoteEv[] | undefined {
  return ANSWERS.find((answer, i) => answer.bar === bar && (mask & (1 << i)))?.notes;
}
