/** A rumour, a poster and a roaming pack must agree on the same animal.
 * Each page holds four leads, in rough order of travel. */
import { ENEMY_DEFS } from './enemies';

function sighting(key: string, kind: string, island: string, levels: [number, number], level: number,
  off: readonly [number, number], radius: number, leash: number, marks: number, lead: string, lift?: number) {
  const defId = kind + '_rare';
  const name = ENEMY_DEFS[defId].name;
  return { id: 'r_' + key, spawn: 'hunt_' + key, defId, name, island, minLevel: levels[0],
    maxLevel: levels[1], level, off, radius, leash, marks, lead, lift };
}

export const SIGHTINGS = [
  sighting('goldhorn', 'goat', 'goatfell', [1, 5], 1, [-.64, .27], 4, 13, 25,
    'Dell counted four horns on the west edge of Goatfell. I said he’d counted two goats. He brought me a drawing.'),
  sighting('gleamling', 'wisp', 'lanternwood', [1, 6], 2, [.28, .52], 4, 13, 28,
    'Fenn saw a light with a fork in each fin in Lanternwood. If it blows a kiss, send it right back with your fan.'),
  sighting('crimson', 'kite_raider', 'windfall', [3, 9], 3, [.39, -.5], 5, 15, 40,
    'Look above Windfall. Even on foot the scoundrel wears six red vanes. Says they make him faster.'),
  sighting('bloomling', 'rootling', 'mushroom_terraces', [4, 7], 4, [.54, -.32], 3, 11, 45,
    'Someone picked the last pink flower on Mushroom Terraces. It picked him right back. Wait for the petals to surface.'),

  sighting('sunray', 'skyray', 'fisher_cove', [4, 8], 5, [-.59, -.31], 5, 14, 50,
    'Two gold sails off Fisher’s Cove. No hull. Bring a ranged weapon and mind the edge while you aim.', 3),
  sighting('scarred', 'deckhand', 'anchorhold', [4, 9], 5, [-.33, -.5], 4, 13, 52,
    'Anchorhold. Five teeth on one shoulder. The crew say the shark got the better end of the bargain.'),
  sighting('emberwing', 'gloomwing', 'sunken_belfry', [5, 8], 6, [.45, -.41], 4, 13, 59,
    'At the Sunken Belfry look for a second pair of wings. Those gold eyes are on the back. The teeth are at the other end.'),
  sighting('deadeye', 'gunner', 'smugglers_hollow', [6, 10], 6, [-.41, .39], 4, 12, 62,
    'Two pale feathers at Smugglers’ Hollow. I spotted the flash of a brass lens just before I lost the top of my hat.'),

  sighting('runed', 'sentinel', 'lowmere', [7, 10], 7, [-.34, -.46], 3, 12, 70,
    'There’s a pair of stones at Lowmere with my name on them. I thought I’d go read the rest. Then they stood up.'),
  sighting('thunderhead', 'stormcrow', 'crows_perch', [8, 12], 8, [-.5, -.35], 6, 17, 90,
    'Two forks of lightning and a long tail over Crow’s Perch. Pack your crossbow and leave your good boots at home.'),
  sighting('fuse', 'bombardier', 'kite_camp', [9, 12], 9, [-.41, .44], 4, 12, 96,
    'At Kite Camp there’s a fool carrying three lit rockets on his back. Keep moving when the powder lands.'),
  sighting('iron', 'brute', 'skyfold', [9, 12], 9, [.39, -.47], 4, 13, 100,
    'The iron jaw at Skyfold likes to hang a hook on each shoulder. Wait for that heavy swing to pass. Then get in close.'),
] as const;

export const HUNT_REWARD = 'charm_watch';
