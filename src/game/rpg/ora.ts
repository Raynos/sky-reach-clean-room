import { CHIME_REGIONS, CHIME_RUMOURS, type ChimeRegion } from '../data/chimeRumours';
import type { RpgState } from './state';

export const CHIME_QUEST = 'sq_chimes';
export const CHIME_NOTE = 'ora_chime_note';

const hasChime = (state: RpgState, n: number) => state.collectibles.chime.includes(`chime_${n}`);

function regionOpen(state: RpgState, region: ChimeRegion): boolean {
  const done = state.quests.completed;
  switch (region) {
    case 'village':
    case 'gates': return true;
    case 'low': return done.includes('mq05') ||
      ['fisher_cove', 'sunken_belfry', 'smugglers_hollow'].some(id => state.shrines.includes(id));
    case 'heights': return done.includes('mq07') ||
      ['heights_dock', 'shrine_ember', 'shrine_gale', 'shrine_echo'].some(id => state.shrines.includes(id));
    case 'rim': return done.includes('mq09') || state.shrines.includes('storm_crown');
  }
}

function leads(state: RpgState, region: ChimeRegion) {
  if (!regionOpen(state, region)) return [];
  const fitted = state.quests.completed.includes('mq02');
  return CHIME_RUMOURS.filter(r => r.region === region && (!r.board || fitted) && !hasChime(state, r.chime));
}

export function rumourRegions(state: RpgState): typeof CHIME_REGIONS[number][] {
  if (!state.quests.completed.includes(CHIME_QUEST) && !state.quests.active.some(q => q.id === CHIME_QUEST)) return [];
  return CHIME_REGIONS.filter(({ id }) => leads(state, id).length > 0);
}

export function nextChimeRumour(state: RpgState, region: ChimeRegion, another = false) {
  const options = leads(state, region);
  const noted = options.findIndex(r => r.chime === state.flags[CHIME_NOTE]);
  if (!options.length || (another && options.length < 2)) return undefined;
  return options[noted < 0 ? 0 : (noted + Number(another)) % options.length];
}

/** Read the latest note directly from the save. A collected post retires its lead. */
export function chimeNote(state: RpgState) {
  const note = state.flags[CHIME_NOTE];
  if (!note || hasChime(state, note)) return null;
  return CHIME_RUMOURS.find(r => r.chime === note) ?? null;
}
