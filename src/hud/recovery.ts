import type { EnemyKind } from '../game/contracts';
import { PLACE_NAMES } from '../world/names';

/** A short answer to the last hit. No menu or extra wait on a return. */
const counters: Record<EnemyKind, string> = {
  goat: 'Step across the charge. Strike on the turn.',
  wisp: 'Move sideways when the wisp flashes.',
  kiteRaider: 'Step across the dash, then attack.',
  deckhand: 'Dodge the cut and hit the opening.',
  gunner: 'Move across the line of fire.',
  bombardier: 'Leave the circle before the fuse burns out.',
  brute: 'Dodge past the swing and hit from behind.',
  skyray: 'Move across the dive and follow its landing.',
  gloomwing: 'Sidestep the dive and hit it on the ground.',
  rootling: 'Move aside as it jumps.',
  sentinel: 'Dodge across the lane of light.',
  stormcrow: 'Sidestep the dive. Shoot as it turns.',
  keelwarden: 'Turn the vane as the fist rises.',
  grask: 'Lure the anchor through the ring.',
  vane: 'Cross her path as she dashes.',
  zephra: 'Shoot the open collar.',
};

export function returnNote(source: unknown, lost: number, site: string, caught: boolean) {
  const destination = site === 'rootvault_g3' ? 'Third Gallery' : PLACE_NAMES[site]?.name ?? 'Wind shrine';
  const cost = lost === 0 ? 'No marks lost' : `${lost} ${lost === 1 ? 'mark' : 'marks'} lost`;
  const heading = `Back to ${destination}  ·  ${cost}`;
  if (caught) return { heading, cause: 'The clouds caught you', tip: '' };
  if (source === 'fall') return { heading, cause: 'A hard landing', tip: 'Open the fan before you touch down.' };
  if (source && typeof source === 'object' && 'name' in source && typeof source.name === 'string'
    && 'kind' in source && typeof source.kind === 'string' && Object.hasOwn(counters, source.kind)) {
    const tip = 'defId' in source && source.defId === 'elite_gale'
      ? 'Dodge into the ring as it reaches you.' : counters[source.kind as EnemyKind];
    const name = source.name.replace(/^The /, 'the ');
    return { heading, cause: `Fell to ${name}`, tip };
  }
  return { heading, cause: 'You fell in battle', tip: 'Dodge as the red wings close.' };
}

// A little return current carries the broken kite. The crest is also the
// clock, from first loss to control restored.
export const returnCrest = `<div>
  <svg viewBox="0 0 248 56" aria-hidden="true" fill="none">
    <g stroke="currentColor" stroke-linejoin="round">
      <path d="M0 13Q33 4 70 22T112 30M44 24Q75 41 106 37M239 11Q215 8 178 23T136 30M202 24Q173 41 142 37"/>
      <path stroke-width=".7" d="M26 8Q56 6 93 22M222 8Q192 6 155 22M69 38L78 40M178 38L169 40"/>
      <path d="M124 4L141 23 124 47 107 23Z"/>
      <path fill="currentColor" d="M124 12L134 23 124 37 114 23Z"/>
      <path fill="#71384a" stroke="none" d="M124 20L131 23 124 32 117 23Z"/>
    </g>
    <g fill="currentColor"><path d="M37 14l17 3 44 17Q76 32 37 14M211 14l-17 3-44 17Q172 32 211 14"/>
      <path d="M124 48l3 3-3 4-3-4ZM97 19l3 2-3 3-3-3ZM151 19l-3 2 3 3 3-3Z"/>
    </g>
  </svg>
  <small></small><b></b><span></span><i></i>
</div>`;
