import { describe, expect, it } from 'vitest';
import { Kit } from '../../src/world/kit';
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
