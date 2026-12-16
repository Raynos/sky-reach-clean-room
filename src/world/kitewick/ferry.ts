import { C } from '../kit';
import type { Zone } from '../zone';
import { V } from './craft';
import { ferryRails } from './ferryRails';
import { ferryHull } from './ferryHull';
import { envelope } from './envelope';
import { bellShelter, hangClapper } from './ferryBell';
export { ringFerryBell } from './ferryBell';

/** Local +Z and −Z are both boarding ends. Keep the original walk deck
 * 8.4 × 16.6 m and both rails aligned with the route docking point. */
export function makeEastFerry(z: Zone) {
  const L = 8.3; // half length
  const W = 4.2; // half beam
  const { node, plat } = z.mover('ferry', (k) => {
    const b = k.b;
    bellShelter(k);
    ferryHull(k);
    ferryRails(k);
    for (const s of [-1, 1]) {
      // lift fans
      b.push().translate(s * (W + 1.3), -0.6, -L + 2.5);
      b.cyl(1.0, 1.0, 0.3, 12, { color: [0xd8a23a, 0xffe090], kind: 7 });
      b.cyl(0.8, 0.8, 0.34, 12, { color: [0x7ae8ff, 0xd0fbff], kind: 4, emissive: 1.6 });
      b.pop();
      b.beam(V(s * W, -0.6, -L + 2.5), V(s * (W + 0.6), -0.6, -L + 2.5), 0.3, { color: C.timber });
    }
    k.at(-2.28, 0, -4.8, 0.3).crate(0.9).crate(0.7, 1.0, 0, 0.2, 0.3).barrel(0.2, 0, 1.2);
    k.at(0, 0, 0, 0);
    // the bag that carries her, on four stays
    envelope(k, 11.5, 4.6, 3.6, 8.6, 0xe8a23a, 0xc8482a, 'long');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.beam(V(sx * (W - 0.2), 1.1, sz * (L - 1.2)), V(sx * 2.6, 9.2, sz * 5.6), 0.07, { color: C.rope });
    for (const sz of [-1, 1]) {
      b.cyl(0.07, 0.09, 3.2, 5, { color: C.timber }, W - 0.4, 0, sz * (L - 0.6));
      k.lantern(W - 0.4, 3.1, sz * (L - 0.6) + 0.3, 1.4);
    }
    k.bunting(V(-W + 0.2, 1.2, -L + 1), V(-2.6, 9.2, -5.6), 6, 0.6);
    k.bunting(V(-W + 0.2, 1.2, L - 1), V(-2.6, 9.2, 5.6), 6, 0.6);
  }, 'wood');
  hangClapper(z, node);
  return { node, plat };
}
