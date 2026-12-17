import { expect, it } from 'vitest';
import { HERO_LOOK } from '../../src/entities/humanoid';
import { hairAndHeadwear } from '../../src/entities/people/hair';
import { fitLook } from '../../src/entities/people/profile';
import { HAIR } from '../../src/entities/people/shape';
import { MeshBuilder } from '../../src/util/meshBuilder';
import { NPC_LOOKS } from '../../src/world/npcs';

const cuts = ['oda', 'maren', 'brisa', 'tam', 'wick', 'corwin', 'fenn', 'pim', 'bartleby', 'warden'];
it('keeps the eyes clear and the crown under each cap at both distances', () => {
  let street = 0;
  for (const id of cuts) {
    const look = { ...(id === 'warden' ? HERO_LOOK : NPC_LOOKS[id]), id };
    const features = fitLook(look);
    const sizes = [];
    for (const near of [true, false]) {
      const b = new MeshBuilder();
      hairAndHeadwear(b, (name) => (name === 'hair' ? 22 : 4), look, features, near);
      const g = b.build(true);
      const pos = g.getAttribute('position'),
        paint = g.getAttribute('aMat');
      const count = (g.index?.count ?? 0) / 3;
      sizes.push(count);
      if (!near) street += count;
      expect(pos.array.every(Number.isFinite), id).toBe(true);
      let lid = Infinity,
        crown = 0;
      for (let i = 0; i < pos.count; i++) {
        if ((paint.array[4 * i] & 31) !== HAIR) continue;
        const x = Math.abs(pos.getX(i)) / features.broad,
          y = pos.getY(i),
          z = pos.getZ(i);
        // Eye centre and forward plane from portrait(). The brow and lashes
        // can overlap hair, but leave the central iris and lower lid clear.
        if (z > 0.093) lid = Math.min(lid, Math.hypot((x - 0.041) / 0.021, (y - 1.609) / 0.011));
        if (look.hat === 'cap' && y > 1.661) crown = Math.max(crown, Math.hypot(x / 0.112, z / 0.128));
      }
      expect(lid, id).toBeGreaterThan(1);
      expect(crown, id).toBeLessThanOrEqual(1);
      g.dispose();
    }
    expect(sizes[1], id).toBeLessThan(sizes[0]);
  }
  // Includes moving braids, headsets, facial hair and both hats.
  expect(street).toBeLessThan(33072);
});
