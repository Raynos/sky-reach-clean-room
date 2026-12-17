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
    departure: 'Starfall’s on the Highmeadow ridge. We need two pieces, from the roots or from the return wind.',
    welcome: 'Lift two pieces of glass from the grass, or catch them on your board in the wind back to Kitewick.',
    home: 'There’s the old wharf. We’ll give Ilse first pick of the glass.',
    sites: [
      { id: 'crew_salvage_drop_1', label: 'Lift the windglass caught in the lower meadow' },
      { id: 'crew_salvage_drop_2', label: 'Lift the windglass along the higher meadow' },
    ],
  },
  song: {
    title: 'Hear Mossback with Suli', berth: 'kitewick_voyage_song',
    departure: 'The wind pipes hear him before I do. Come out to Echo. There’s one where we can listen together.',
    welcome: 'Hear the low note at the leeward pipe. Stay still to listen, or face the pipe and answer with Gust.',
    home: 'I heard Mossback’s note again when we passed the square. Could be the little kites learning it.',
    sites: [{ id: 'crew_song_pipe', label: 'Stand quietly at the listening pipe' }],
  },
} as const;

export type CrewVoyage = keyof typeof CREW_JOBS;

export const CREW_VOYAGES = ['mail', 'salvage', 'song'] as const;
export const SALVAGE_RETURN_WIND = `${CREW_JOBS.salvage.berth}:return`;

export function isCrewVoyage(id: string | undefined): id is CrewVoyage {
  return CREW_VOYAGES.some((voyage) => voyage === id);
}
