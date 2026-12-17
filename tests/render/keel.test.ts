import { BufferAttribute, Group, Mesh, Vector3 } from 'three';
import { expect, it } from 'vitest';
import type { TierSwitch } from '../../src/world/artDistance';
import { keel } from '../../src/world/kitewick/keel';
import { KITEWICK_HOME } from '../../src/world/kitewickRoutes';

it('stows the chime and leeboards on the way back without clipping the grippers', () => {
  const deck = new Group();
  const levels: TierSwitch[] = [];
  const rig = keel(deck, levels);
  expect(deck.children.length).toBe(1);
  const mesh = deck.children[0] as Mesh;
  const g = mesh.geometry;
  const pos = g.getAttribute('position') as BufferAttribute;
  const bounds = () => {
    g.computeBoundingBox();
    return g.boundingBox!;
  };
  for (let i = 0; i <= 32; i++) {
    const f = Math.sin(i / 32 * Math.PI);
    deck.position.copy(KITEWICK_HOME);
    deck.position.y += 12 * f;
    deck.rotation.set(.08 * f, 0, -.115 * f);
    rig.animate(i * .18, 1);
    expect(pos.array.every(Number.isFinite)).toBe(true);
    const { min, max } = bounds();
    let reach = 0;
    for (let j = 0; j < pos.updateRanges[0].count / 3; j++) reach = Math.max(reach, Math.abs(pos.getZ(j)));
    if (i === 0 || i === 32) expect(reach).toBeLessThan(6.11);
    if (i === 16) expect(reach).toBeGreaterThan(6.8);
    expect(min.y).toBeGreaterThan(-6.1);
    expect(min.y + 12 * f).toBeGreaterThan(-2.86);
    expect(Math.max(max.z, -min.z)).toBeLessThan(18);
    expect(Math.max(max.x, -min.x)).toBeLessThan(24);
    if (f > .97) expect(min.y).toBeLessThan(-5.56);
  }
  expect(g.getAttribute('position')).toBe(pos);
  for (const s of [-1, 1]) for (const d of [-1, 1]) {
    let gap = Infinity;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < -.77) gap = Math.min(gap, Math.hypot(pos.getX(i) - s * 18.55, pos.getZ(i) - d * 11.5));
    }
    expect(gap).toBeGreaterThan(1.52);
  }
  g.dispose();
});

it('only streams the moving parts, and sleeps under the main street', () => {
  const levels: TierSwitch[] = [];
  const deck = new Group();
  const rig = keel(deck, levels);
  const mesh = deck.children[0] as Mesh;
  const g = mesh.geometry;
  const pos = g.getAttribute('position') as BufferAttribute;
  deck.position.copy(KITEWICK_HOME);
  rig.animate(0, 0);
  const start = pos.version;
  rig.animate(1, 0);
  expect(pos.version).toBe(start);
  rig.view(new Vector3(12, 2, 0));
  deck.position.y += 30;
  rig.animate(2, .91);
  expect(mesh.visible).toBe(false);
  expect(pos.version).toBe(start);
  rig.view(new Vector3(12, -4, 2));
  expect(mesh.visible).toBe(true);
  expect(pos.version).toBe(start + 1);
  expect(pos.updateRanges.length).toBe(1);
  expect(pos.updateRanges[0].count).toBeLessThan(pos.array.length);
  for (const t of [0, 1, 2] as const) {
    for (const use of levels) use(t);
    expect(g.drawRange.count / 3).toBeLessThan([12000, 7200, 2300][t]);
  }
  g.dispose();
});
