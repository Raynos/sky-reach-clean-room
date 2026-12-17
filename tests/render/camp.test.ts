import { describe, expect, it } from 'vitest';
import { kiteMast, rack, tentWing } from '../../src/world/heights/kites';
import { stakes } from '../../src/world/heights/stockade';
import { bareTree } from '../../src/world/flora';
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

it('clears the straight board run between the tent and signal kite through all three thresholds', () => {
  const k = new Kit();
  kiteMast(k.at(12, -1, -2));
  tentWing(k.at(7, .3, 6, -.8), 1.2);
  for (let j = 0; j < 3; j++) rack(k.at(-12 + j * 5, -1, -11, .2), j);
  for (let i = 0; i < 22; i++) {
    const a = .7 + i * (2 * Math.PI - 1.4) / 21;
    stakes(k.at(Math.cos(a) * 20, -1, Math.sin(a) * 20, -a), i, 3.8);
  }
  // The drying wing is attached to an existing hoop. Only the mast,
  // three racks and original line of 22 stockade solids are new here.
  expect(k.solids.length).toBe(26);
  const totals = [0, 0, 0];
  for (const b of [k.b, k.cloth]) {
    const g = b.build(), pos = g.getAttribute('position');
    const switchTo = packDetails(b, g);
    expect(pos.array.every(Number.isFinite)).toBe(true);
    for (const tier of [0, 1, 2] as const) {
      switchTo(tier);
      const { start, count } = g.drawRange;
      totals[tier] += count / 3;
      let nearest = Infinity;
      for (let i = start; i < start + count; i++) {
        const v = g.index!.getX(i), x = pos.getX(v);
        if (x < 5 || pos.getY(v) > 3) continue;
        nearest = Math.min(nearest, Math.abs(pos.getZ(v) - (1.9 + .08 * x)));
      }
      expect(nearest).toBeGreaterThan(.65);
    }
    g.dispose();
  }
  expect(totals[0]).toBeLessThan(26500);
  expect(totals[1]).toBeLessThan(totals[0]);
  expect(totals[2]).toBeLessThan(7300);
});

it('grows the lightning forks without moving the next tree or changing the trunk collider', () => {
  const r = new Rng(3283), old = new Rng(3283);
  const k = new Kit();
  for (const scale of [.57, .99, 1.61]) {
    const h = old.range(3, 5) * scale;
    for (let j = 0; j < 14; j++) old.next();
    const trunk = bareTree(k.b, r, 7, -1, -15, scale);
    expect(trunk).toEqual({ x: 7, y: -1, z: -15, r: .26 * scale, h: .8 * h });
    expect(r.next()).toBe(old.next());
  }
  const mesh = k.b.build();
  expect(mesh.getAttribute('position').array.every(Number.isFinite)).toBe(true);
  expect(mesh.index!.count / 3).toBeLessThan(1250);
  mesh.dispose();
});
