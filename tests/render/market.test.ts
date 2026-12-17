import { frontage, rear } from '../../src/world/kitewick/homes';
import { expect, it } from 'vitest';
import { packDetails } from '../../src/world/artDistance';
import { MeshBuilder } from '../../src/util/meshBuilder';
import { stockCounter } from '../../src/world/kitewick/goods';
import { SIDES } from '../../src/world/kitewick/craft';

it('leaves the mortar and the customer lanes clear and drops small wares at distance', () => {
  let close = 0,
    middle = 0,
    far = 0;
  for (const s of SIDES)
    for (const d of SIDES) {
      const stock = new MeshBuilder();
      stockCounter(stock, s, d);
      const g = stock.build();
      const p = g.getAttribute('position');
      const { min, max } = g.boundingBox!;
      expect(Math.max(-min.x, max.x)).toBeLessThan(2.13);
      expect(Math.max(-min.z, max.z)).toBeLessThan(0.58);
      expect(min.y).toBeGreaterThan(0);
      if (s === -1 && d === 1) {
        let radius = Infinity;
        for (let i = 0; i < p.count; i++) {
          if (p.getY(i) > 0.93) radius = Math.min(radius, Math.hypot(p.getX(i) + 0.69, p.getZ(i) - 0.35));
        }
        expect(radius).toBeGreaterThan(0.244);
      }
      const view = packDetails(stock, g);
      view(0);
      close += g.drawRange.count / 3;
      view(1);
      middle += g.drawRange.count / 3;
      view(2);
      far += g.drawRange.count / 3;
      g.dispose();
    }
  expect(close).toBeLessThan(13500);
  expect(middle).toBeLessThan(340);
  expect(far).toBe(0);
});

it('keeps pigeonholes and the copper sorting hatch below both sloping eaves', () => {
  const width = 5.54,
    height = 3.51,
    rise = 1.66;
  for (const d of SIDES) {
    const b = new MeshBuilder();
    (d === -1 ? frontage : rear)(b, 'post', width, height, rise);
    const pos = b.collider().vertices;
    let gap = Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const roofY = height + rise * (0.5 + (d * pos[i]) / width);
      gap = Math.min(gap, roofY - pos[i + 1]);
    }
    // The projecting roof bears a 0.18 m fascia.
    expect(gap, d < 0 ? 'pigeon loft' : 'sorting hatch').toBeGreaterThan(0.194);
  }
});

it('holds both faces of a length of silk to the same cord in a gust', () => {
  const b = new MeshBuilder();
  frontage(b, 'loom', 5.79, 6.21, 2.19);
  const g = b.build();
  const pos = g.getAttribute('position'),
    finish = g.getAttribute('aMat');
  const pinned = new Map<string, number>();
  let moving = 0;
  for (let i = 0; i < pos.count; i++) {
    if (Math.round(255 * finish.getX(i)) !== 16) continue;
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].join(',');
    const sway = finish.getY(i);
    if (pinned.has(key)) expect(pinned.get(key)).toBe(sway);
    if (pos.getY(i) >= 5.72) expect(sway).toBe(0);
    if (sway > 0.19) moving++;
    pinned.set(key, sway);
  }
  expect(pinned.size).toBeGreaterThan(60);
  expect(moving).toBeGreaterThan(100);
  g.dispose();
});
