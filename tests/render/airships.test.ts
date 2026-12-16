import { expect, it } from 'vitest';
import { Kit } from '../../src/world/kit';
import { packDetails } from '../../src/world/artDistance';
import { envelope } from '../../src/world/kitewick/envelope';
import { Vector3 } from 'three';

it('cuts the bag and its trim from one outward-facing skin at both resolutions', () => {
  for (const cut of ['pear', 'long'] as const) {
    const k = new Kit();
    const point = envelope(k, 10.5, 4.2, 5, 4.2, 0xcf4032, 0xffe7b0, cut);
    for (let i = -9; i < 10; i++) {
      expect(point(0, i / 10).distanceTo(point(16, i / 10))).toBeLessThan(1e-9);
    }
    const g = k.b.build();
    const set = packDetails(k.b, g);
    const pos = g.getAttribute('position'), mat = g.getAttribute('aMat');
    const at = (i: number) => new Vector3().fromBufferAttribute(pos, g.index!.getX(i));
    const center = new Vector3(0, 10.5, 0);
    for (const tier of [0, 2] as const) {
      set(tier);
      let cloth = 0, outward = 0;
      const { start, count } = g.drawRange;
      for (let i = start; i < start + count; i += 3) {
        if (Math.round(mat.getX(g.index!.getX(i)) * 255) !== 16) continue;
        const a = at(i), n = at(i + 1).sub(a).cross(at(i + 2).sub(a)).normalize();
        if (n.dot(a.sub(center)) > 0) outward++;
        cloth++;
      }
      expect(outward).toBe(cloth);
      expect(cloth).toBeGreaterThan(tier === 0 ? 3500 : 600);
      expect(cloth).toBeLessThan(tier === 0 ? 4900 : 800);
    }
    g.dispose();
  }
});
