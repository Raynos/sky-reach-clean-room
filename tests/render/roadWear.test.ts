import { describe, expect, it } from 'vitest';
import { Island } from '../../src/world/island';
import { buildLayout } from '../../src/world/layout';
import { contact } from '../../src/world/trails/contact';
import { roads } from '../../src/world/trails/routes';
import { tread } from '../../src/world/trails/ruts';

const { islands } = buildLayout();

describe('Hauliers’ road', () => {
  it('follows the rendered hill between vertices, with no paving projected over the edge', () => {
    for (const def of islands.filter(d => roads[d.id])) {
      const isl = new Island(def);
      isl.build();
      const surface = contact(isl);
      expect(surface(isl.def.r * 3, 0)).toBeNull();
      const pos = isl.colliderVerts, index = isl.colliderIndices;
      let checked = 0, delta = 0;
      for (let i = 0; i < index.length; i += 57) {
        const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
        if (Math.max(a, b, c) >= isl.flank.rings[0] * 3) continue;
        const x = (pos[a] + pos[b] + pos[c]) / 3 - def.x;
        const y = (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3;
        const z = (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3 - def.z;
        delta = Math.max(delta, Math.abs((surface(x, z) ?? 0) - y));
        checked++;
      }
      expect(checked).toBeGreaterThan(5);
      expect(delta).toBeLessThan(.0001);
    }
  });

  it('keeps tree placement separate and paints the new steps to Oda’s office', () => {
    const island = new Island(islands.find(d => d.id === 'westgate')!);
    expect(island.pathMask(-7, -5)).toBe(0);
    expect(island.pathMask(-7, -5, true)).toBe(1);
    const ordinary = islands.find(d => d.id === 'windfall')!;
    expect(tread(ordinary)).toBeUndefined();
  });

  it('crops every imprint tightly without marks bleeding onto adjacent hillsides', () => {
    let total = 0;
    for (const def of islands.filter(d => roads[d.id]?.some(path => path.cart))) {
      const { plate } = tread(def)!;
      const { width, height, data } = plate.image;
      if (!data) throw new Error("Missing track pixels on " + def.id);
      expect(Math.max(width, height)).toBeLessThanOrEqual(2048);
      expect(data.byteLength).toEqual(width * height);
      total += data.byteLength;
      let boundary = 0, fresh = 0;
      for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
        const value = data[j * width + i];
        if (value > 100) fresh++;
        if (i === 0 || j === 0 || i === width - 1 || j === height - 1) boundary += value;
      }
      expect(boundary).toBe(0);
      expect(fresh).toBeGreaterThan(200);
    }
    expect(total).toBeLessThan(2 * 1024 ** 2);
  });
});
