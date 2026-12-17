import { Group, Vector3, type BufferGeometry } from 'three';
import { Kit } from '../../src/world/kit';
import { carronade, DECK_GUNS } from '../../src/world/gull/battery';
import { halfW } from '../../src/world/gull/body';
import { spars } from '../../src/world/gull/spars';
import { forecastle } from '../../src/world/gull/forecastle';
import { canvasPose, sails } from '../../src/world/gull/canvas';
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


test('keeps clear sky above the compass and a lane across the drifting wake', () => {
  const p = new Vector3();
  const inspect = (mesh: BufferGeometry, node: Group) => {
    const pos = mesh.getAttribute('position');
    const index = mesh.index!;
    node.updateMatrix();
    for (let j = 0; j < index.count; j += 3) {
      let low = Infinity, near = Infinity, left = Infinity, high = -Infinity, far = -Infinity, right = -Infinity;
      for (let i = 0; i < 3; i++) {
        p.fromBufferAttribute(pos, index.getX(j + i)).applyMatrix4(node.matrix);
        left = Math.min(left, p.x);
        right = Math.max(right, p.x);
        low = Math.min(low, p.y);
        high = Math.max(high, p.y);
        near = Math.min(near, p.z);
        far = Math.max(far, p.z);
      }
      if (high < 14.02) continue;
      if (low < 19.21 && far > 19.1 && near < 30.412) return false;
      if (far > 24.5 && near < 29.5 && left < 2.5 && right > -2.5) return false;
    }
    return true;
  };
  const k = new Kit();
  forecastle(k);
  spars(k);
  const node = new Group();
  const rig = k.b.build();
  expect(inspect(rig, node)).toBe(true);
  rig.dispose();
  const jib = k.cloth.build();
  expect(inspect(jib, node)).toBe(true);
  jib.dispose();
  for (const cut of sails) {
    const b = new MeshBuilder();
    sail(b, cut);
    const cloth = b.build();
    node.position.set(0, cut.top, cut.z);
    node.rotation.set(0, 0, 0);
    for (let i = 0; i <= 8; i++) {
      for (let j = 0; j < 12; j++) {
        canvasPose(cut, node, j * 0.917, Math.min(1, i / 4), Math.max(0, (i - 4) / 4));
        expect(inspect(cloth, node), cut.shape + ' at trim ' + i).toBe(true);
      }
    }
    cloth.dispose();
  }
});

test('the forward carriages stay inboard and the barrels clear the rail and its copper cap', () => {
  for (const s of [-1, 1]) for (const z of DECK_GUNS) {
    const kit = new Kit();
    carronade(kit, s, 0, z);
    const { x, hx, hz } = kit.solids[0];
    // The physical rail is offset .35m and its .25m half breadth rotates at the bow.
    expect(s * x + hx).toBeLessThan(halfW(z + hz) - 0.613);
    const geo = kit.b.build();
    const p = geo.getAttribute('position');
    let over = 0, clearance = Infinity;
    for (let j = 0; j < p.count; j++) {
      const outboard = s * p.getX(j) - halfW(p.getZ(j));
      over = Math.max(over, outboard);
      if (outboard > -0.75) clearance = Math.min(clearance, p.getY(j));
    }
    expect(over).toBeGreaterThan(0.25);
    expect(clearance).toBeGreaterThan(1.19);
    geo.dispose();
  }
});
