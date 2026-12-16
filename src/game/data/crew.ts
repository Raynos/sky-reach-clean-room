export const CREW_JOBS = {
  mail: {
    title: 'Run the low mail with Brisa', berth: 'kitewick_voyage_mail',
    departure: 'I’ll take the low turn. There’s a sack for Nan waiting by the fishers’ post.',
    welcome: 'There’s Nan’s cove. Take the sack down on foot so it still looks like mail when it arrives.',
    home: 'That turn by the fishers? Good. Do it with a full bag next time.',
    sites: [{ id: 'crew_mail_post', label: 'Deliver Brisa’s sack at the fishers’ post' }],
  },
  salvage: {
    title: 'Salvage Starfall with Corwin', berth: 'kitewick_voyage_salvage',
    departure: 'Starfall left glass caught along the Highmeadow ridge. Come help me lift it before the grass grows over.',
    welcome: 'Two bright catches in the grass. Ease the glass out from the roots. Leave the meadow where you found it.',
    home: 'There’s the old wharf. We’ll give Ilse first pick of the glass.',
    sites: [
      { id: 'crew_salvage_drop_1', label: 'Lift the windglass caught in the lower meadow' },
      { id: 'crew_salvage_drop_2', label: 'Lift the windglass along the higher meadow' },
    ],
  },
  song: {
    title: 'Hear Mossback with Suli', berth: 'kitewick_voyage_song',
    departure: 'The wind pipes hear him before I do. Come out to Echo. There’s one where we can listen together.',
    welcome: 'The leeward pipe carries a lower note than the Chime. Go still when you hear it.',
    home: 'I heard Mossback’s note again when we passed the square. Could be the little kites learning it.',
    sites: [{ id: 'crew_song_pipe', label: 'Stand quietly at the listening pipe' }],
  },
} as const;

export type CrewVoyage = keyof typeof CREW_JOBS;

export const CREW_VOYAGES = ['mail', 'salvage', 'song'] as const;

export function isCrewVoyage(id: string | undefined): id is CrewVoyage {
  return CREW_VOYAGES.some((voyage) => voyage === id);
}
