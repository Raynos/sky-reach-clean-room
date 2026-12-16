import { Group, Mesh } from 'three';
import { expect, it } from 'vitest';
import { createOdaKite } from '../../src/world/kitewick/odaKite';

it('keeps the bridle fixed through the whole gust and dyes just the repair', () => {
  const kite = createOdaKite(new Group());
  const mesh = kite.node.children[0] as Mesh;
  const points = mesh.geometry.getAttribute('position');
  const colors = mesh.geometry.getAttribute('color');
  const base = colors.array.slice();
  const start = points.array.slice();
  let animated = 0;
  for (let j = 0; j < 19; j++) {
    kite.pose(j * 0.093, 1, 'gull');
    let left = 0, right = 0, knots = 0, patch = 0, max = 0;
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
      left = Math.min(left, x);
      right = Math.max(right, x);
      max = Math.max(max, Math.abs(x), Math.abs(y), Math.abs(z));
      if (x * x + y * y + z * z < 1e-10) knots++;
      if (base[4 * i] !== colors.array[4 * i]) patch++;
      if (z !== start[3 * i + 2]) animated++;
    }
    expect(knots).toBeGreaterThan(0);
    expect(patch).toBe(16);
    expect(left).toBeLessThan(-2.2);
    expect(right).toBeGreaterThan(2.2);
    expect(max).toBeLessThan(3.21);
  }
  expect(animated).toBeGreaterThan(points.count);
  kite.pose(0, 0.8, null);
  expect(colors.array).toEqual(base);
  expect(points.array).toEqual(start);
  mesh.geometry.dispose();
});
