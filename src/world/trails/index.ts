import { Rng } from '../../util/rng';
import { detail } from '../artDistance';
import type { Zone } from '../zone';
import { contact } from './contact';
import { roads } from './routes';
import { pavement } from './stones';

export function layRoads(zone: Zone): void {
  for (const [id, paths] of Object.entries(roads)) {
    if (!paths?.some(path => path.cart)) continue;
    const island = zone.isl(id), { x, z, seed } = island.def;
    const b = zone.kit(id).at(x, 0, z).b;
    const ground = contact(island);
    const rng = new Rng(seed * 5791 + 149);
    const close = detail(b, 'near');
    pavement(b, ground, rng, id);
    close();
  }
}
