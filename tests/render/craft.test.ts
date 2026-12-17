import { describe, expect, it } from 'vitest';
import type { BoardPatch } from '../../src/game/data/journey';
import { Group, Mesh, Vector3 } from 'three';
import { canopy } from '../../src/world/kitewick/sail';
import { KIND, MeshBuilder } from '../../src/util/meshBuilder';
import { boards } from '../../src/world/kitewick/craft';
import { CREW_VOYAGES, KITEWICK_HOME } from '../../src/world/kitewickRoutes';

describe('surface finishes', () => {
  it('keeps flat stones and rim vertices joined when the faces have different normals', () => {
    const m = new MeshBuilder();
    const rock = { color: 0x838166, flat: true, lump: [.22, 1.73] as [number, number] };
    m.blob(.27, .16, .31, 0, rock);
    m.cyl(.34, .42, .28, 7, rock, 2);
    const geo = m.build();
    const p = geo.getAttribute('position');
    const positions = new Set<string>();
    for (let j = 0; j < p.count; j++) {
      positions.add([p.getX(j), p.getY(j), p.getZ(j)].map((x) => Math.round(x * 1e5)).join(','));
    }
    // Twelve stone corners, two rings of seven and two cap centres.
    expect(positions.size).toBe(12 + 2 * 7 + 2);
    geo.dispose();
  });

  it('packs a chosen finish in the low five bits for both mesh entry points', () => {
    const b = new MeshBuilder();
    b.box(1, 1, 4, { color: 0xfcc081, grain: true, kind: KIND.glow, finish: 16 });
    const i = b.rawVertex(0, 0, 0, 0, 1, 0, 1, 1, 1, 1, KIND.metal, 0, 0, 0, 'z', 31);
    const a = b.build().getAttribute('aMat');
    expect(Math.round(a.getX(0) * 255)).toBe(32 * KIND.glow + 16);
    expect(Math.round(a.getX(i) * 255)).toBe(255);
  });

  it('retains each original surface kind under the encoded wood direction', () => {
    const b = new MeshBuilder();
    const tags = [undefined, 'x', 'y', 'z'] as const;
    for (const kind of Object.values(KIND)) {
      for (const grain of tags) b.rawVertex(0, 0, 0, 0, 1, 0, 1, 1, 1, 1, kind, 0, 0, 0, grain);
    }
    const a = b.build().getAttribute('aMat');
    for (let i = 0; i < a.count; i++) {
      expect(Math.floor(a.getX(i) * 7.97 + 0.5)).toBe(i >> 2);
      expect(Math.round(a.getX(i) * 255) % 32).toBe((i % 4) * 4);
    }
  });

  it('keeps the grain along the batched timber when the building turns', () => {
    const b = new MeshBuilder();
    const grain = { color: 0xfcc081, grain: true };
    b.rotateY(Math.PI / 2).box(3, 0.19, 0.3, grain);
    const next = b.vertexCount;
    b.beam(new Vector3(), new Vector3(0, 4, 1), 0.2, grain);
    const a = b.build().getAttribute('aMat');
    expect(Math.round(a.getX(0) * 255)).toBe(12);
    expect(Math.round(a.getX(next) * 255)).toBe(8);
  });

  it('leaves less than a tenth of the landing open between the boards', () => {
    const b = new MeshBuilder();
    boards(b, 12, 6, 745);
    const { vertices, indices } = b.collider();
    let top = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, c, d] = [0, 1, 2].map((j) => new Vector3().fromArray(vertices, 3 * indices[i + j]));
      if (a.y < -0.03 || c.y < -0.03 || d.y < -0.03) continue;
      top += c.sub(a).cross(d.sub(a)).y / 2;
    }
    expect(top / 72).toBeGreaterThan(0.9);
    expect(top / 72).toBeLessThan(1);
  });
});

describe('Kitewick canvas', () => {
  it('lifts the keel out of the grippers and reefs the mail sail below Mossback', () => {
    const { path } = CREW_VOYAGES.mail;
    // The four outriggers have to lift first. A turn out over stone
    // before they do so drags a jaw through the starboard truss.
    const side = path.getSpacedPoints(500).find((p) =>
      Math.hypot(p.x - KITEWICK_HOME.x, p.z - KITEWICK_HOME.z) >= 1)!;
    expect(side.y - KITEWICK_HOME.y).toBeGreaterThan(4);
    const group = new Group();
    const pose = canopy(group);
    const g = (group.children[0] as Mesh).geometry;
    for (let i = 0; i < 10; i++) {
      pose(i * 0.37, 1, 0.5, 3.2);
      g.computeBoundingBox();
      expect(g.boundingBox!.max.y).toBeLessThan(27);
      expect(g.boundingBox!.max.x).toBeGreaterThan(32.9);
    }
    g.dispose();
  });

  it('keeps the offcut and the visible patch on the sail the same color after a reload', () => {
    const town = new Group();
    let choice: BoardPatch | null = null;
    const pose = canopy(town, () => choice);
    const mesh = town.children[0] as Mesh;
    const colors = mesh.geometry.getAttribute('color');
    const points = mesh.geometry.getAttribute('position');
    for (choice of ['orchard', 'courier', 'gull', null] as const) {
      pose(5, 1, 0.7);
      const dye = choice === 'orchard' ? 0x829633 : choice === 'courier' ? 0xdc3631 : choice === 'gull' ? 0xfff5d9 : 0xf2bd73;
      let patch = 0, keepsake = 0;
      for (let i = 0; i < colors.count; i++) {
        const [r, g, b] = [colors.getX(i), colors.getY(i), colors.getZ(i)].map((v) => Math.round(v * 255));
        if (r * 65536 + g * 256 + b !== dye) continue;
        if (points.getX(i) < -16 && points.getY(i) < 1.1) keepsake++;
        if (points.getX(i) < -21 && points.getY(i) > 12) patch++;
      }
      expect(keepsake).toBeGreaterThan(0);
      expect(patch).toBeGreaterThan(0);
    }
    mesh.geometry.dispose();
  });

  it('keeps the rig in one reusable mesh inside the swept volume', () => {
    const town = new Group();
    const pose = canopy(town);
    expect(town.children).toHaveLength(1);
    const mesh = town.children[0] as Mesh;
    const pos = mesh.geometry.getAttribute('position');
    const normals = mesh.geometry.getAttribute('normal');
    const bolts = mesh.geometry.getAttribute('aBolt');
    const cut = bolts.array.slice();
    expect(bolts.count).toBe(pos.count);
    const panels = new Set<number>();
    let valid = true;
    for (let i = 0; i < bolts.count; i++) {
      const u = bolts.getX(i), v = bolts.getY(i), panel = bolts.getZ(i);
      panels.add(panel);
      const x = u * (panel % 2 ? -1 : 1), y = v * (panel <= 2 ? -1 : 1);
      valid &&= panel === 0 ? !u && !v : x >= 0 && x <= 1 && y >= 0 && y <= 1;
    }
    // The four quarters share one draw with unprinted rope and trim.
    expect(panels).toEqual(new Set([0, 1, 2, 3, 4]));
    expect(valid).toBe(true);
    for (let i = 0; i <= 24; i++) {
      pose(i * 0.47, i / 24, 1);
      expect(mesh.geometry.getAttribute('position')).toBe(pos);
      expect(mesh.geometry.getAttribute('aBolt')).toBe(bolts);
      expect(pos.array.every(Number.isFinite)).toBe(true);
      expect(normals.array.every(Number.isFinite)).toBe(true);
      mesh.geometry.computeBoundingBox();
      const { min, max } = mesh.geometry.boundingBox!;
      expect(min.y).toBeGreaterThan(0.6);
      expect(max.y).toBeLessThan(33);
      expect(max.z).toBeLessThan(36);
      expect(Math.max(-min.x, max.x)).toBeLessThan(i === 0 ? 25 : 36);
    }
    expect(cut.every((v, i) => bolts.array[i] === v)).toBe(true);
    expect(mesh.geometry.boundingBox!.max.x).toBeGreaterThan(32.9);
    expect(mesh.geometry.boundingBox!.max.y).toBeGreaterThan(29);
    expect(mesh.geometry.boundingBox!.max.z).toBeGreaterThan(33);
    mesh.geometry.dispose();
  });
});

it('opens and recloses the market tear both beneath the awning and in flight', () => {
  const town = new Group();
  let state: import('../../src/world/kitewick/mending').Seam = 'whole';
  const pose = canopy(town, () => 'orchard', undefined, () => state);
  const mesh = town.children[0] as Mesh;
  const color = mesh.geometry.getAttribute('color');
  const position = mesh.geometry.getAttribute('position');
  for (const flight of [0, 0.5, 1]) {
    state = 'whole';
    pose(4, flight, 0.81);
    const neutral = position.array.slice(), undyed = color.array.slice();
    for (state of ['torn', 'darned', 'woven', 'saved', 'whole'] as const) {
      pose(4, flight, 0.81);
      let moved = 0, dyed = 0;
      for (let i = 0; i < neutral.length; i++) if (Math.abs(position.array[i] - neutral[i]) > 0.01) moved++;
      for (let i = 0; i < undyed.length; i++) if (color.array[i] !== undyed[i]) dyed++;
      if (state === 'torn') expect(moved).toBeGreaterThan(1000);
      else expect(moved).toBe(0);
      if (state === 'whole') expect(dyed).toBe(0);
      else expect(dyed).toBeGreaterThan(1000);
      expect(position.array.every(Number.isFinite)).toBe(true);
    }
  }
  expect(town.children).toHaveLength(1);
  mesh.geometry.dispose();
});
