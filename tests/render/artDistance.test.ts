import { expect, it } from 'vitest';
import { MeshBuilder } from '../../src/util/meshBuilder';
import { detail, packDetails, tierAt } from '../../src/world/artDistance';

it('draws one contiguous run of complete triangles at each camera distance', () => {
  const b = new MeshBuilder();
  const box = (x: number) => b.box(1, 1, 1, { color: 0xffeeee }, x, 0, 0);
  const low = detail(b, 'beyondNear');
  box(30);
  low();
  const shared = detail(b, 'throughMid');
  box(10);
  const close = detail(b, 'near');
  box(0);
  close();
  shared();
  box(20);
  const last = detail(b, 'far');
  box(40);
  last();
  const g = b.build();
  const view = packDetails(b, g);
  for (const tier of [0, 1, 2, 1, 0] as const) {
    view(tier);
    const { start, count } = g.drawRange;
    expect(count).toBe(3 * 36);
    const x = new Set<number>();
    const pos = g.getAttribute('position');
    for (let i = start; i < start + count; i++) {
      const vx = pos.getX(g.index!.getX(i));
      x.add(Math.round(vx / 10));
    }
    expect([...x]).toEqual([tier, tier + 1, tier + 2]);
  }
  g.dispose();
});

it('keeps a bobbing camera on the same side of each transition', () => {
  expect(tierAt(0, 77, 76, 163)).toBe(0);
  expect(tierAt(0, 83, 76, 163)).toBe(1);
  expect(tierAt(1, 74, 76, 163)).toBe(1);
  expect(tierAt(1, 164, 76, 163)).toBe(1);
  expect(tierAt(2, 162, 76, 163)).toBe(2);
  expect(tierAt(2, 0, 76, 163)).toBe(0);
  expect(tierAt(0, 200, 76, 163)).toBe(2);
});
