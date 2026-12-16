import { expect, test } from 'vitest';
import { MeshBuilder } from '../../src/util/meshBuilder';
import { insignia, patchwork, type Point } from '../../src/world/gull/insignia';
import { sail } from '../../src/world/gull/vela';

function area(p: Point[]) {
  return p.reduce((sum, a, i) => {
    const b = p[(i + 1) % p.length];
    return sum + a[0] * b[1] - b[0] * a[1];
  }, 0) * 0.5;
}

test('the Gull emblem divides a single layer of sailcloth with no missing area', () => {
  const divide = patchwork(insignia());
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 16; j++) {
      const x = -1 + i / 12, y = -0.5 + j / 16;
      for (const [dx, dy] of [[0, 0], [1 / 12, 1 / 16]]) {
        const edge: Point[] = [[x, y + 1 / 16], [x + dx, y + dy], [x + 1 / 12, y]];
        const scraps = divide({ dye: 0x111111, edge });
        expect(scraps.reduce((sum, part) => sum + Math.abs(area(part.edge)), 0)).toBeCloseTo(Math.abs(area(edge)), 8);
      }
    }
  }
});

test('the sails face forward, including at the most ragged cuts', () => {
  const b = new MeshBuilder();
  for (const shape of ['main', 'aft', 'fore'] as const) {
    sail(b, { shape, half: 15, drop: 18, port: -0.017, starboard: 0.093 });
  }
  const mesh = b.build();
  const n = mesh.getAttribute('normal');
  const p = mesh.getAttribute('position');
  let min = 1;
  for (let j = 0; j < p.count; j++) min = Math.min(min, n.getZ(j));
  expect(min).toBeGreaterThan(0);
  expect(mesh.index!.count / 3).toBeLessThan(6500);
  mesh.dispose();
});
