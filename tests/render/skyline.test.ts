import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { KIND } from '../../src/util/meshBuilder';
import { detail, packDetails } from '../../src/world/artDistance';
import { SceneryBuilder } from '../../src/world/skyline';

function indices(g: BufferGeometry) {
  const { start, count } = g.drawRange;
  return Array.from(g.index!.array.subarray(start, start + count));
}

function exposed(edges: number[]) {
  const balance = new Map<string, number>();
  const edge = (a: number, b: number) => {
    const key = a < b ? a + '/' + b : b + '/' + a;
    balance.set(key, (balance.get(key) ?? 0) + (a < b ? 1 : -1));
  };
  for (let i = 0; i < edges.length; i += 3) {
    const a = edges[i],
      b = edges[i + 1],
      c = edges[i + 2];
    edge(a, b);
    edge(b, c);
    edge(c, a);
  }
  return [...balance.entries()]
    .filter(([, n]) => n !== 0)
    .map(([key]) => key)
    .sort();
}

describe('The skyline seen from the first rope', () => {
  it('keeps caps and seams paired and restores all nearby faces', () => {
    const b = new SceneryBuilder();
    const wood = { color: 0xca9a68 };
    b.cyl(0.424, 0.489, 2.23, 13, wood);
    b.ring(0.793, 0.098, 7, 25, wood, 2, 0, 1);
    const g = b.build();
    const before = indices(g);
    const choose = packDetails(b, g);
    choose(2);
    const far = indices(g);
    expect(far.length).toBeGreaterThan(30);
    expect(far.length).toBeLessThan(before.length * 0.52);
    const p = g.getAttribute('position');
    const ids = new Map<string, number>();
    const welded = far.map((v) => {
      const key = [p.getX(v), p.getY(v), p.getZ(v)].map((x) => Math.round(x * 1e5)).join('/');
      if (!ids.has(key)) ids.set(key, ids.size);
      return ids.get(key)!;
    });
    expect(exposed(welded)).toEqual([]);
    for (let i = 0; i < welded.length; i += 3) expect(new Set(welded.slice(i, i + 3)).size).toBe(3);
    choose(0);
    expect(indices(g)).toEqual(before);
    choose(2);
    expect(indices(g)).toEqual(far);
    g.dispose();
  });

  it('retains glowing lanterns and explicit silhouettes at all distances', () => {
    const b = new SceneryBuilder();
    const iron = { color: 0x230818 };
    b.box(0.11, 0.05, 0.15, iron);
    const start = b.vertexCount;
    b.box(0.121, 0.04, 0.08, { color: 0xfda62f, kind: KIND.glow });
    const always = detail(b, 'always');
    b.cyl(0.041, 0.049, 0.167, 10, iron);
    always();
    const g = b.build();
    const initial = indices(g),
      far = initial.filter((x) => x >= start);
    const choose = packDetails(b, g);
    choose(2);
    expect(indices(g)).toEqual(far);
    choose(1);
    expect(indices(g)).toEqual(initial);
    g.dispose();
  });
});
