import type { Zone } from '../../world/zone';
import type { Rpg } from '../rpg';
import type { DirectorOptions } from './types';

/** Persist the live voyage and windroads. Older progress supplies an authored berth. */
export function createJourneySaveAdapter(zone: Zone, rpg: Rpg): NonNullable<DirectorOptions['journey']> {
  return {
    snapshot: () => ({ roads: zone.windRoads.export(), voyage: zone.kitewick?.export() }),
    restore: ({ roads, voyage }) => {
      zone.windRoads.restore(roads);
      const phase = rpg.flag('kitewick_home') ? 'moored' : rpg.flag('kitewick_broadside') ? 'broadside'
        : rpg.flag('kitewick_launched') ? 'berth' : 'moored';
      const side = rpg.shrineOrder.at(-1) === 'gale' ? 'port' : 'starboard';
      zone.kitewick?.restore(voyage ?? { phase, side });
      zone.h.physics.syncColliders();
    },
  };
}
