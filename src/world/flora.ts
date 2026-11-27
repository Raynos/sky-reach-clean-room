/**
 * Everything that grows: trees, bushes, mushrooms, boulders and flowers,
 * baked per island into one mesh.
 */
import { Vector3 } from 'three';
import { KIND, MeshBuilder } from '../util/meshBuilder';
import type { Rng } from '../util/rng';
import type { Biome, Island } from './island';
import { noise2 } from '../util/noise';

export interface TrunkCollider {
  x: number;
  y: number;
  z: number;
  r: number;
  h: number;
  /** A solid crown (a giant mushroom's cap): you can land on it and the camera stays out of it. */
  cap?: { x: number; y: number; z: number; r: number; h: number };
}

/** Circles on an island that must stay clear of flora (buildings, paths, arenas). */
export interface Clearing {
  x: number;
  z: number;
  r: number;
}

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

interface LeafPal {
  lo: number;
  hi: number;
}
const LEAF: Record<string, LeafPal> = {
  green: { lo: 0x3f8436, hi: 0xa6cf4c },
  deep: { lo: 0x357538, hi: 0x86bd48 },
  lime: { lo: 0x5d9a38, hi: 0xc6dc58 },
  gold: { lo: 0xc98a2c, hi: 0xf6d256 },
  amber: { lo: 0xb8642a, hi: 0xf0a444 },
  red: { lo: 0xa8422e, hi: 0xee8146 },
  blossom: { lo: 0xd9768e, hi: 0xffd2d8 },
  cream: { lo: 0xdcb88a, hi: 0xfff0cc },
  pine: { lo: 0x2f6a40, hi: 0x79ac50 },
  olive: { lo: 0x8f8a36, hi: 0xdfcd5e },
  willow: { lo: 0x5a9644, hi: 0xc2da5c },
  storm: { lo: 0x7c7a66, hi: 0xc0b684 },
};
const BARK = { lo: 0x5e3f34, hi: 0x9a6c4e };
const BARK_PALE = { lo: 0x8a7468, hi: 0xd2bca4 };

/** A plump storybook tree: bent trunk, canopy of lumpy clouds of leaf. */
export function roundTree(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, leaf: LeafPal, bark = BARK): TrunkCollider {
  const lean = rng.range(0, Math.PI * 2);
  const bend = rng.range(0.15, 0.55) * s;
  const h = rng.range(3.2, 4.8) * s;
  const p0 = V(x, y - 0.3, z);
  const p1 = V(x + Math.cos(lean) * bend * 0.4, y + h * 0.45, z + Math.sin(lean) * bend * 0.4);
  const p2 = V(x + Math.cos(lean) * bend, y + h, z + Math.sin(lean) * bend);
  const r0 = 0.3 * s;
  b.reset();
  b.pole(p0, p1, r0, 7, { color: [bark.lo, bark.hi], ao: [0.6, 0.9] }, r0 * 0.72);
  b.pole(p1, p2, r0 * 0.72, 7, { color: bark.hi, ao: 0.8, sway: 0.03 }, r0 * 0.5);
  // root flare
  b.cone(r0 * 1.9, 0.9 * s, 7, { color: bark.lo, ao: 0.6 }, x, y - 0.25, z);
  // a couple of boughs
  const boughs = rng.int(1, 2);
  for (let i = 0; i < boughs; i++) {
    const a = lean + rng.range(1.2, 5);
    const e = V(p1.x + Math.cos(a) * 1.3 * s, p1.y + rng.range(0.8, 1.6) * s, p1.z + Math.sin(a) * 1.3 * s);
    b.pole(p1.clone().lerp(p2, rng.range(0.1, 0.5)), e, r0 * 0.42, 5, { color: bark.hi, ao: 0.75, sway: 0.05 }, r0 * 0.2);
  }
  const R = rng.range(1.7, 2.4) * s;
  const n = rng.int(3, 5);
  const paint = (ao0: number) => ({ color: [leaf.lo, leaf.hi] as [number, number], kind: KIND.foliage, sway: 0.34, sss: 0.6, ao: [ao0, 1] as [number, number], lump: [0.2, 1.25] as [number, number], jitter: 0.05 });
  b.blob(R, R * 0.82, R, 2, paint(0.5), p2.x, p2.y + R * 0.35, p2.z);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const d = R * rng.range(0.55, 0.95);
    const rr = R * rng.range(0.5, 0.75);
    b.blob(rr, rr * 0.85, rr, 1, paint(0.55), p2.x + Math.cos(a) * d, p2.y + R * rng.range(-0.15, 0.55), p2.z + Math.sin(a) * d);
  }
  return { x, y, z, r: r0 * 1.1, h: h * 0.9 };
}

/** Tall layered conifer. */
export function pineTree(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, leaf: LeafPal): TrunkCollider {
  const h = rng.range(6, 9.5) * s;
  b.reset();
  b.cyl(0.12 * s, 0.3 * s, h * 0.55, 6, { color: [BARK.lo, BARK.hi], ao: [0.6, 0.85] }, x, y - 0.3, z);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = (2.0 - t * 1.25) * s;
    const ch = (2.6 - t * 0.6) * s;
    const cy = y + h * (0.22 + t * 0.56);
    b.push().translate(x + rng.range(-0.08, 0.08) * s, cy, z + rng.range(-0.08, 0.08) * s).rotateY(rng.range(0, 3));
    b.cone(r, ch, 8, { color: [leaf.lo, leaf.hi], kind: KIND.foliage, sway: 0.16 + t * 0.2, sss: 0.45, ao: [0.5, 1], jitter: 0.06 });
    b.pop();
  }
  return { x, y, z, r: 0.34 * s, h: h * 0.5 };
}

/** Wind-carved tree of the heights: trunk thrown sideways, leaf in flat pads. */
export function windTree(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, leaf: LeafPal, windX: number, windZ: number): TrunkCollider {
  const h = rng.range(2.4, 3.8) * s;
  const reach = rng.range(1.6, 2.8) * s;
  const p0 = V(x, y - 0.3, z);
  const p1 = V(x + windX * reach * 0.25, y + h * 0.6, z + windZ * reach * 0.25);
  const p2 = V(x + windX * reach, y + h, z + windZ * reach);
  const r0 = 0.26 * s;
  b.reset();
  b.pole(p0, p1, r0, 6, { color: [BARK.lo, BARK.hi], ao: [0.6, 0.9] }, r0 * 0.7);
  b.pole(p1, p2, r0 * 0.7, 6, { color: BARK.hi, ao: 0.85, sway: 0.04 }, r0 * 0.4);
  const pads = rng.int(3, 5);
  for (let i = 0; i < pads; i++) {
    const t = i / pads;
    const px = p1.x + (p2.x - p1.x) * (0.5 + t * 0.9) + rng.range(-0.5, 0.5) * s;
    const pz = p1.z + (p2.z - p1.z) * (0.5 + t * 0.9) + rng.range(-0.5, 0.5) * s;
    const py = p2.y + rng.range(-0.5, 0.5) * s;
    const rr = rng.range(1.0, 1.7) * s;
    b.blob(rr * 1.25, rr * 0.42, rr, 1, { color: [leaf.lo, leaf.hi], kind: KIND.foliage, sway: 0.42, sss: 0.6, ao: [0.55, 1], lump: [0.16, 1.4], jitter: 0.05 }, px, py, pz);
  }
  return { x, y, z, r: r0, h: h * 0.7 };
}

/** Willow: a dome of hanging strands. */
export function willowTree(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, leaf: LeafPal): TrunkCollider {
  const h = rng.range(4, 5.5) * s;
  b.reset();
  b.cyl(0.2 * s, 0.38 * s, h, 7, { color: [BARK.lo, BARK.hi], ao: [0.6, 0.9] }, x, y - 0.3, z);
  const R = 2.5 * s;
  b.blob(R, R * 0.6, R, 2, { color: [leaf.lo, leaf.hi], kind: KIND.foliage, sway: 0.3, sss: 0.6, ao: [0.5, 1], lump: [0.2, 1.1] }, x, y + h + R * 0.1, z);
  const strands = 11;
  for (let i = 0; i < strands; i++) {
    const a = (i / strands) * Math.PI * 2 + rng.range(-0.2, 0.2);
    const d = R * rng.range(0.7, 0.98);
    const len = rng.range(2.2, 3.8) * s;
    b.push().translate(x + Math.cos(a) * d, y + h + R * 0.05, z + Math.sin(a) * d).rotateX(Math.PI);
    b.cone(0.42 * s, len, 5, { color: [leaf.hi, leaf.lo], kind: KIND.foliage, sway: 0.8, sss: 0.7, ao: [1, 0.6] });
    b.pop();
  }
  return { x, y, z, r: 0.4 * s, h: h * 0.9 };
}

/** Giant mushroom with glowing gills (the Underglow's lamps). */
export function mushroom(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, cap: LeafPal, glow = 0xffb45a): TrunkCollider {
  const h = rng.range(2.2, 5.5) * s;
  const lean = rng.range(0, Math.PI * 2);
  const tip = V(x + Math.cos(lean) * h * 0.14, y + h, z + Math.sin(lean) * h * 0.14);
  const r0 = (0.22 + h * 0.035) * s;
  b.reset();
  b.pole(V(x, y - 0.3, z), tip, r0, 7, { color: [0xbfa58e, 0xf2e2c8], ao: [0.6, 1] }, r0 * 0.7);
  const R = (0.9 + h * 0.34) * s;
  b.push().translate(tip.x, tip.y - R * 0.08, tip.z).rotateZ(Math.cos(lean) * -0.16).rotateX(Math.sin(lean) * 0.16);
  // cap: a squashed dome with a paler rim, gills glowing underneath
  b.lathe(
    [
      [R * 0.9, -0.05 * R],
      [R * 1.0, 0],
      [R * 0.96, R * 0.1],
      [R * 0.72, R * 0.32],
      [R * 0.35, R * 0.48],
      [0.001, R * 0.52],
    ],
    12,
    { color: [cap.lo, cap.hi], kind: KIND.foliage, sss: 0.35, ao: [0.8, 1], jitter: 0.04 },
  );
  b.cyl(R * 0.9, r0 * 0.8, R * 0.16, 12, { color: glow, kind: KIND.glow, emissive: 2.2 }, 0, -0.2 * R, 0, true);
  // spots
  const spots = rng.int(3, 6);
  for (let i = 0; i < spots; i++) {
    const a = rng.range(0, Math.PI * 2);
    const d = R * rng.range(0.2, 0.75);
    const sy = R * (0.5 - (d / R) * (d / R) * 0.38);
    b.blob(R * 0.1, R * 0.04, R * 0.1, 0, { color: 0xfff0d8, ao: 1 }, Math.cos(a) * d, sy, Math.sin(a) * d);
  }
  b.pop();
  return { x, y, z, r: r0 * 1.1, h: h * 0.9, cap: { x: tip.x, y: tip.y - R * 0.12, z: tip.z, r: R * 0.8, h: R * 0.42 } };
}

/** Dead, lightning-bitten tree of the storm heights. */
export function bareTree(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number): TrunkCollider {
  const h = rng.range(3, 5) * s;
  b.reset();
  const top = V(x + rng.range(-0.5, 0.5), y + h, z + rng.range(-0.5, 0.5));
  b.pole(V(x, y - 0.3, z), top, 0.24 * s, 6, { color: [BARK_PALE.lo, BARK_PALE.hi], ao: [0.6, 1] }, 0.08 * s);
  for (let i = 0; i < 4; i++) {
    const t = rng.range(0.4, 0.9);
    const a = rng.range(0, Math.PI * 2);
    const st = V(x, y, z).lerp(top, t);
    const len = rng.range(0.8, 1.8) * s;
    b.pole(st, V(st.x + Math.cos(a) * len, st.y + len * 0.7, st.z + Math.sin(a) * len), 0.09 * s, 4, { color: BARK_PALE.hi, ao: 0.9 }, 0.03 * s);
  }
  return { x, y, z, r: 0.26 * s, h: h * 0.8 };
}

export function bush(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, leaf: LeafPal): void {
  b.reset();
  const n = rng.int(2, 3);
  for (let i = 0; i < n; i++) {
    const r = rng.range(0.5, 0.9) * s;
    b.blob(r * 1.15, r * 0.8, r, 1, { color: [leaf.lo, leaf.hi], kind: KIND.foliage, sway: 0.22, sss: 0.5, ao: [0.5, 1], lump: [0.18, 1.6] }, x + rng.range(-0.5, 0.5) * s, y + r * 0.45, z + rng.range(-0.5, 0.5) * s);
  }
}

export function boulder(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, color: [number, number]): void {
  b.reset();
  b.push().translate(x, y + s * 0.25, z).rotateY(rng.range(0, 6)).rotateX(rng.range(-0.3, 0.3));
  b.blob(s * rng.range(0.8, 1.3), s * rng.range(0.55, 0.9), s * rng.range(0.8, 1.2), 1, { color, kind: KIND.rock, ao: [0.6, 1], lump: [0.22, 0.9] });
  b.pop();
}

/** Standing stone / ruin shard. */
export function menhir(b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number, color: [number, number]): void {
  b.reset();
  b.push().translate(x, y - 0.3, z).rotateY(rng.range(0, 6)).rotateZ(rng.range(-0.12, 0.12));
  b.cyl(0.35 * s, 0.6 * s, rng.range(2.2, 4.2) * s, 5, { color, kind: KIND.rock, ao: [0.6, 1] });
  b.pop();
}

function flowerPatch(b: MeshBuilder, rng: Rng, isl: Island, cx: number, cz: number, radius: number, count: number, color: number, center = 0xffe27a): void {
  b.reset();
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2);
    const d = radius * Math.sqrt(rng.next());
    const x = cx + Math.cos(a) * d;
    const z = cz + Math.sin(a) * d;
    const y = isl.topY(x, z, 0.04);
    if (y === null) continue;
    const s = rng.range(0.1, 0.17);
    const h = rng.range(0.3, 0.55);
    b.push().translate(x, y + h, z).rotateY(rng.range(0, 3));
    b.blob(s, s * 0.45, s, 0, { color, kind: KIND.foliage, sway: 0.7, sss: 0.8, ao: 1 });
    b.blob(s * 0.4, s * 0.4, s * 0.4, 0, { color: center, kind: KIND.foliage, sway: 0.7, ao: 1 }, 0, s * 0.3, 0);
    b.pop();
  }
}

const FLOWER_COLORS = [0xfff4e0, 0xffd95a, 0xff8f6a, 0xf7a8c4, 0xffc27a, 0xe8607a];

interface BiomeFlora {
  /** trees per 1000 m² */
  trees: number;
  bushes: number;
  boulders: number;
  flowers: number;
  tree: (b: MeshBuilder, rng: Rng, x: number, y: number, z: number, s: number) => TrunkCollider;
  bushLeaf: LeafPal;
  rock: [number, number];
}

const WIND = { x: 0.86, z: 0.5 };
const pick = (rng: Rng, ...names: string[]) => LEAF[rng.pick(names)];

const BIOME_FLORA: Record<Biome, BiomeFlora> = {
  meadow: {
    trees: 2.2, bushes: 3, boulders: 1.6, flowers: 9,
    tree: (b, r, x, y, z, s) => (r.chance(0.2) ? pineTree(b, r, x, y, z, s * 0.9, LEAF.pine) : roundTree(b, r, x, y, z, s, pick(r, 'green', 'green', 'lime', 'gold'))),
    bushLeaf: LEAF.lime, rock: [0xb99676, 0xe8d2b0],
  },
  village: {
    trees: 1.6, bushes: 2.5, boulders: 0.6, flowers: 10,
    tree: (b, r, x, y, z, s) => roundTree(b, r, x, y, z, s, pick(r, 'green', 'lime', 'blossom', 'gold')),
    bushLeaf: LEAF.lime, rock: [0xbd9a7a, 0xecd6b4],
  },
  forest: {
    trees: 9, bushes: 5, boulders: 1.4, flowers: 4,
    tree: (b, r, x, y, z, s) => (r.chance(0.45) ? pineTree(b, r, x, y, z, s, LEAF.pine) : roundTree(b, r, x, y, z, s * 1.15, pick(r, 'deep', 'green', 'deep', 'amber'))),
    bushLeaf: LEAF.deep, rock: [0xa88a72, 0xd8c2a2],
  },
  farm: {
    trees: 1.0, bushes: 2, boulders: 0.5, flowers: 6,
    tree: (b, r, x, y, z, s) => roundTree(b, r, x, y, z, s * 0.9, pick(r, 'lime', 'gold', 'green')),
    bushLeaf: LEAF.gold, rock: [0xb99676, 0xe8d2b0],
  },
  lake: {
    trees: 2.6, bushes: 3.5, boulders: 2, flowers: 8,
    tree: (b, r, x, y, z, s) => (r.chance(0.5) ? willowTree(b, r, x, y, z, s, LEAF.willow) : roundTree(b, r, x, y, z, s, pick(r, 'green', 'lime'))),
    bushLeaf: LEAF.willow, rock: [0xb49a80, 0xe2d0b4],
  },
  orchard: {
    trees: 5, bushes: 2, boulders: 0.6, flowers: 12,
    tree: (b, r, x, y, z, s) => roundTree(b, r, x, y, z, s * 0.85, pick(r, 'blossom', 'blossom', 'cream', 'lime')),
    bushLeaf: LEAF.lime, rock: [0xbd9a7a, 0xecd6b4],
  },
  ruin: {
    trees: 1.8, bushes: 3, boulders: 2.4, flowers: 6,
    tree: (b, r, x, y, z, s) => roundTree(b, r, x, y, z, s, pick(r, 'green', 'gold', 'lime')),
    bushLeaf: LEAF.green, rock: [0xbfa890, 0xf0e2c8],
  },
  underglow: {
    trees: 4.5, bushes: 3, boulders: 2.5, flowers: 2,
    tree: (b, r, x, y, z, s) => (r.chance(0.7) ? mushroom(b, r, x, y, z, s, r.chance(0.5) ? { lo: 0xa85a78, hi: 0xf2a37c } : { lo: 0xb8805a, hi: 0xf6d8a0 }) : willowTree(b, r, x, y, z, s * 0.8, LEAF.olive)),
    bushLeaf: LEAF.olive, rock: [0x8a6878, 0xc4a0a0],
  },
  mushroom: {
    trees: 8, bushes: 2, boulders: 2, flowers: 2,
    tree: (b, r, x, y, z, s) => mushroom(b, r, x, y, z, s * r.range(0.8, 1.5), r.chance(0.5) ? { lo: 0xb05a70, hi: 0xf7a877 } : { lo: 0xc08a50, hi: 0xffe2a6 }),
    bushLeaf: LEAF.olive, rock: [0x8e6a7c, 0xc8a4a4],
  },
  heights: {
    trees: 4.5, bushes: 4, boulders: 3.5, flowers: 10,
    tree: (b, r, x, y, z, s) => (r.chance(0.45) ? roundTree(b, r, x, y, z, s * 0.9, pick(r, 'red', 'gold', 'amber')) : windTree(b, r, x, y, z, s * 1.2, pick(r, 'olive', 'gold', 'red'), WIND.x, WIND.z)),
    bushLeaf: LEAF.olive, rock: [0xc4a288, 0xf0dcc0],
  },
  shrine: {
    trees: 4.2, bushes: 3.5, boulders: 2.4, flowers: 14,
    tree: (b, r, x, y, z, s) => (r.chance(0.6) ? roundTree(b, r, x, y, z, s * 0.95, pick(r, 'blossom', 'blossom', 'cream', 'red')) : windTree(b, r, x, y, z, s * 1.2, pick(r, 'blossom', 'cream', 'red'), WIND.x, WIND.z)),
    bushLeaf: LEAF.gold, rock: [0xd0bca4, 0xf6ead4],
  },
  crag: {
    trees: 2.6, bushes: 3, boulders: 5, flowers: 5,
    tree: (b, r, x, y, z, s) => (r.chance(0.4) ? pineTree(b, r, x, y, z, s * 0.75, LEAF.olive) : windTree(b, r, x, y, z, s, pick(r, 'red', 'olive'), WIND.x, WIND.z)),
    bushLeaf: LEAF.olive, rock: [0xb8947c, 0xe6ccb0],
  },
  storm: {
    trees: 0.8, bushes: 0.8, boulders: 4, flowers: 0,
    tree: (b, r, x, y, z, s) => bareTree(b, r, x, y, z, s),
    bushLeaf: LEAF.storm, rock: [0x8c7a98, 0xc6b4c4],
  },
  pirate: {
    trees: 2.8, bushes: 3.5, boulders: 3, flowers: 3,
    tree: (b, r, x, y, z, s) => (r.chance(0.5) ? bareTree(b, r, x, y, z, s) : windTree(b, r, x, y, z, s, LEAF.olive, WIND.x, WIND.z)),
    bushLeaf: LEAF.olive, rock: [0xa88672, 0xd8bea4],
  },
};

/** Scatter biome flora over an island, avoiding clearings and paths. */
export function dressIsland(isl: Island, b: MeshBuilder, rng: Rng, clearings: Clearing[], colliders: TrunkCollider[], densityMul = 1): void {
  const d = isl.def;
  const f = BIOME_FLORA[d.biome];
  const area = Math.PI * d.r * d.r * 0.82;
  const k = (area / 1000) * densityMul;
  const blocked = (x: number, z: number, pad: number): boolean => {
    for (const c of clearings) if (Math.hypot(c.x - x, c.z - z) < c.r + pad) return true;
    if (isl.pathMask(x - d.x, z - d.z) > 0.15) return true;
    if (d.ponds) for (const p of d.ponds) if (Math.hypot(d.x + p.x - x, d.z + p.z - z) < p.r * 1.05 + pad) return true;
    return false;
  };
  const placed: { x: number; z: number; r: number }[] = [];
  const far = (x: number, z: number, r: number) => {
    for (const p of placed) if (Math.hypot(p.x - x, p.z - z) < p.r + r) return false;
    return true;
  };

  // trees clump: noise field decides where the groves are
  const treeN = Math.round(f.trees * k);
  for (let i = 0, tries = 0; i < treeN && tries < treeN * 14; tries++) {
    const p = isl.randomPoint(rng, 0.86);
    if (blocked(p.x, p.z, 2.2)) continue;
    const grove = noise2(p.x * 0.06 + d.seed, p.z * 0.06, d.seed + 3);
    if (grove < -0.15 && rng.chance(0.75)) continue;
    const s = rng.range(0.8, 1.35) * (d.r < 12 ? 0.75 : 1);
    if (!far(p.x, p.z, 2.4 * s)) continue;
    placed.push({ x: p.x, z: p.z, r: 2.4 * s });
    colliders.push(f.tree(b, rng, p.x, p.y, p.z, s));
    i++;
  }
  const bushN = Math.round(f.bushes * k);
  for (let i = 0; i < bushN; i++) {
    const p = isl.randomPoint(rng, 0.93);
    if (blocked(p.x, p.z, 0.8)) continue;
    bush(b, rng, p.x, p.y, p.z, rng.range(0.7, 1.3), f.bushLeaf);
  }
  const rockN = Math.round(f.boulders * k);
  for (let i = 0; i < rockN; i++) {
    const p = isl.randomPoint(rng, 0.97, 0.2);
    if (blocked(p.x, p.z, 1)) continue;
    const s = rng.range(0.35, 1.5) * (rng.chance(0.12) ? 1.8 : 1);
    boulder(b, rng, p.x, p.y, p.z, s, f.rock);
    if (s > 1.1) colliders.push({ x: p.x, y: p.y, z: p.z, r: s * 0.85, h: s * 0.9 });
  }
  if (d.biome === 'ruin' || d.biome === 'shrine' || d.biome === 'crag' || d.biome === 'storm') {
    const n = Math.round(k * 1.8);
    for (let i = 0; i < n; i++) {
      const p = isl.randomPoint(rng, 0.9, 0.3);
      if (blocked(p.x, p.z, 1.2)) continue;
      menhir(b, rng, p.x, p.y, p.z, rng.range(0.7, 1.4), f.rock);
      colliders.push({ x: p.x, y: p.y, z: p.z, r: 0.6, h: 2.5 });
    }
  }
  // flowers in drifts of one colour
  const patches = Math.round((f.flowers * k) / 3);
  for (let i = 0; i < patches; i++) {
    const p = isl.randomPoint(rng, 0.9);
    if (blocked(p.x, p.z, 0.5)) continue;
    flowerPatch(b, rng, isl, p.x, p.z, rng.range(1.2, 3.4), rng.int(9, 22), rng.pick(FLOWER_COLORS));
  }
}
