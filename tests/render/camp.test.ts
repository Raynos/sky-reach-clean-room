import { describe, expect, it } from 'vitest';
import { Kit } from '../../src/world/kit';
import { Rng } from '../../src/util/rng';
import { backTrees } from '../../src/world/leviathan/grove';
import { breath } from '../../src/world/leviathan/blowhole';
import { packDetails } from '../../src/world/artDistance';
import type { Tent } from '../../src/world/kitewick/camp';

const pitches: Tent[] = ['keeper', 'porter', 'smuggler', 'trader', 'lookout'];

describe('travelling camps', () => {
  it.each(pitches)('keeps the %s silhouette cheap beyond the home island', (pitch) => {
    const k = new Kit().at(-14, 3, 7, .417).tent(pitch, 1.12);
    const totals = [0, 0, 0];
    for (const b of [k.b, k.cloth]) {
      const geo = b.build();
      const setTier = packDetails(b, geo);
      expect(geo.getAttribute('position').array.every(Number.isFinite)).toBe(true);
      for (const tier of [0, 1, 2] as const) {
        setTier(tier);
        totals[tier] += geo.drawRange.count / 3;
      }
      geo.dispose();
    }
    expect(totals[0]).toBeGreaterThan(totals[1]);
    expect(totals[1]).toBeGreaterThan(totals[2]);
    expect(totals[2]).toBeGreaterThan(0);
    expect(totals[2]).toBeLessThan(192);
    expect(k.lights.length).toBe(1);
  });
});

it('buries every living trunk in the same slope as its solid base', () => {
  const k = new Kit();
  const cap = (x: number, z: number) =>
    -5 + 5 * Math.sqrt(Math.max(0, 1 - (x / 24) ** 2 - ((z + 2) / 32) ** 2));
  backTrees(k, new Rng(4477), cap);
  expect(k.solids.length).toBe(7);
  const geo = k.b.build();
  const p = geo.getAttribute('position');
  for (const trunk of k.solids) {
    let top = -Infinity, bottom = Infinity;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.hypot(x - trunk.x, z - trunk.z) > .61) continue;
      const h = p.getY(i) - cap(x, z);
      top = Math.max(top, h);
      bottom = Math.min(bottom, h);
    }
    expect(top).toBeGreaterThan(.89);
    expect(bottom).toBeLessThan(-.276);
  }
  geo.dispose();
});

it('opens the throat on a sea puff and holds it open through the push ashore', () => {
  expect(breath(false, 3.2, 0)).toBeGreaterThan(.86);
  expect(breath(false, 1.5, 0)).toBeLessThan(.13);
  expect(breath(true, .35, 0)).toBeGreaterThan(breath(true, 0, 0));
  expect(breath(true, .11, 0)).toBeGreaterThan(.61);
  expect(breath(true, 0, 3)).toBe(1);
});
