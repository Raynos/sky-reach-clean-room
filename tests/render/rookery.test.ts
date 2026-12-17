import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { packDetails } from '../../src/world/artDistance';
import { cliffNests, highCradle } from '../../src/world/heights/rookery';
import { Kit } from '../../src/world/kit';
import type { Zone } from '../../src/world/zone';

it('keeps the eight landable nests and their willow roots together at all distances', () => {
  const kit = new Kit(),
    home = new Vector3(208, 402.875, 206);
  const put = () => kit.at(home.x, home.y, home.z);
  const pads = [
    [26.94, 2.147 - 1.44 * 0.254, -35.5],
    [22.02, -7.008 - 1.21 * 0.254, -38.69],
    [-7.391, -10.823 - 1.091 * 0.254, -25.227],
  ];
  cliffNests({ put } as unknown as Zone);
  for (let i = 0; i < 5; i++) {
    const phase = i * Math.PI * 0.4 + 0.5,
      d = i ? 13 : 0,
      h = i ? 5 + i * 0.67 : 11;
    const x = 2 + d * Math.cos(phase),
      z = -2 + d * Math.sin(phase);
    highCradle(kit.at(home.x + x, home.y, home.z + z, phase), i, h);
    pads.push([x, h - 0.284, z]);
  }
  const g = kit.b.build(),
    tier = packDetails(kit.b, g);
  // A repeated world transform of a branch would inflate the sphere enough
  // to switch the whole island to its far mesh while the rider is on it.
  expect(g.boundingSphere!.radius).toBeLessThan(59);
  expect(g.boundingSphere!.center.distanceTo(home)).toBeLessThan(32);
  const counts = ([0, 1, 2] as const).map((level) => {
    tier(level);
    return g.drawRange.count / 3;
  });
  expect(counts[0]).toBeLessThan(80000);
  expect(counts[1]).toBeLessThan(60000);
  expect(counts[2]).toBeLessThan(21000);
  const { indices, vertices } = kit.walk.collider();
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    hit = new Vector3();
  for (const [x, y, z] of pads) {
    const ray = new Ray(home.clone().add(new Vector3(x + 0.574, 30, z + 0.911)), new Vector3(0, -1, 0));
    let top = -Infinity;
    for (let j = 0; j < indices.length; j += 3) {
      a.fromArray(vertices, 3 * indices[j]);
      b.fromArray(vertices, 3 * indices[j + 1]);
      c.fromArray(vertices, 3 * indices[j + 2]);
      if (ray.intersectTriangle(a, b, c, true, hit)) top = Math.max(top, hit.y - home.y);
    }
    expect(top).toBeCloseTo(y, 4);
  }
  g.dispose();
});
