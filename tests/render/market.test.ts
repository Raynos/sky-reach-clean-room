import { expect, it } from 'vitest';
import { packDetails } from '../../src/world/artDistance';
import { MeshBuilder } from '../../src/util/meshBuilder';
import { stockCounter } from '../../src/world/kitewick/goods';
import { SIDES } from '../../src/world/kitewick/craft';

it('leaves the mortar and the customer lanes clear and drops small wares at distance', () => {
  let close = 0, middle = 0, far = 0;
  for (const s of SIDES) for (const d of SIDES) {
    const stock = new MeshBuilder();
    stockCounter(stock, s, d);
    const g = stock.build();
    const p = g.getAttribute('position');
    const { min, max } = g.boundingBox!;
    expect(Math.max(-min.x, max.x)).toBeLessThan(2.13);
    expect(Math.max(-min.z, max.z)).toBeLessThan(.58);
    expect(min.y).toBeGreaterThan(0);
    if (s === -1 && d === 1) {
      let radius = Infinity;
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > .93) radius = Math.min(radius, Math.hypot(p.getX(i) + .69, p.getZ(i) - .35));
      }
      expect(radius).toBeGreaterThan(.244);
    }
    const view = packDetails(stock, g);
    view(0); close += g.drawRange.count / 3;
    view(1); middle += g.drawRange.count / 3;
    view(2); far += g.drawRange.count / 3;
    g.dispose();
  }
  expect(close).toBeLessThan(13500);
  expect(middle).toBeLessThan(340);
  expect(far).toBe(0);
});
