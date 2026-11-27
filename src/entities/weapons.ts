/**
 * Things held and ridden: fans, glaives, mauls, the bellows crossbow, the
 * hawk-kite launcher, flintlocks, hoverboards — and the pirates' own tools.
 *
 * Melee weapons: grip at the origin, blade along +Y, flat in the XY plane.
 * Ranged weapons: grip at the origin, barrel along +Z.
 */
import { Group, Mesh, Object3D, Vector3 } from 'three';
import { KIND, MeshBuilder } from '../util/meshBuilder';
import { makePropMaterial } from '../render/materials';
import { LAYER_SHADOW } from '../render/engine';
import { DoubleSide } from 'three';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function finish(b: MeshBuilder, shadow = true): Mesh {
  const m = new Mesh(b.build(), makePropMaterial({ side: DoubleSide }));
  if (shadow) m.layers.enable(LAYER_SHADOW);
  m.frustumCulled = false;
  return m;
}

export interface FanStyle {
  cloth: [number, number];
  rib: number;
  edge: number;
  glow: number;
}
export const FAN_STYLES: Record<string, FanStyle> = {
  fan_reed: { cloth: [0xb9c46a, 0xf2e6a8], rib: 0x8a6a3c, edge: 0x6f8f3a, glow: 0 },
  fan_gale: { cloth: [0x3f9fae, 0xf4fbf2], rib: 0x8a5a3c, edge: 0x7ff4ff, glow: 2.2 },
  fan_storm: { cloth: [0x4a3f8c, 0xb7a6f2], rib: 0x3c3350, edge: 0x9ff0ff, glow: 3 },
  fan_dawn: { cloth: [0xf08a4a, 0xfff0b8], rib: 0xd9a441, edge: 0xffe9a0, glow: 3.2 },
  default: { cloth: [0xc8443c, 0xf6d98a], rib: 0x7a4a34, edge: 0xf2c75c, glow: 0.6 },
};

/** War fan, opened. `spread` in radians (full arc). */
export function makeFan(style: FanStyle = FAN_STYLES.default, radius = 0.66, spread = 2.5): Mesh {
  const b = new MeshBuilder();
  const ribs = 9;
  b.cyl(0.03, 0.026, 0.2, 7, { color: style.rib }, 0, -0.14, 0);
  b.sphere(0.036, 8, 6, { color: 0xf2c75c, kind: KIND.metal }, 0, 0, 0);
  for (let i = 0; i < ribs; i++) {
    const a = -spread / 2 + (i / (ribs - 1)) * spread;
    const dx = Math.sin(a);
    const dy = Math.cos(a);
    b.beam(V(0, 0, 0), V(dx * radius, dy * radius, 0), 0.016, { color: style.rib }, 0.012);
    if (i < ribs - 1) {
      const a2 = -spread / 2 + ((i + 1) / (ribs - 1)) * spread;
      const ex = Math.sin(a2);
      const ey = Math.cos(a2);
      const r0 = radius * 0.3;
      const r1 = radius * 0.94;
      const r2 = radius * 1.02;
      // pleat: alternate the fold so the cloth catches light
      const z = i % 2 === 0 ? 0.012 : -0.012;
      b.quad(V(dx * r0, dy * r0, z), V(ex * r0, ey * r0, -z), V(ex * r1, ey * r1, -z), V(dx * r1, dy * r1, z), { color: [style.cloth[0], style.cloth[1]], sss: 0.7, sway: 0.02 }, true);
      b.quad(V(dx * r1, dy * r1, z), V(ex * r1, ey * r1, -z), V(ex * r2, ey * r2, -z), V(dx * r2, dy * r2, z), { color: style.edge, kind: style.glow > 0 ? KIND.glow : KIND.plain, emissive: style.glow }, true);
    }
  }
  // tassel
  b.cyl(0.006, 0.006, 0.16, 4, { color: 0xe8503c, sway: 0.25 }, 0, -0.32, 0);
  b.cone(0.03, 0.09, 6, { color: 0xe8503c, sway: 0.35 }, 0, -0.4, 0);
  return finish(b);
}

export function makeGlaive(tint: [number, number] = [0xcfd6dc, 0xf6fbff], glow = 0, shaft = 0x7a5238): Mesh {
  const b = new MeshBuilder();
  b.cyl(0.024, 0.028, 2.0, 7, { color: [shaft, shaft + 0x101008] }, 0, -0.75, 0);
  b.cyl(0.04, 0.03, 0.08, 8, { color: 0xf2c75c, kind: KIND.metal }, 0, 1.2, 0);
  // blade: a long leaf, edge toward +X
  const pts: [number, number][] = [
    [0, 1.26], [0.11, 1.4], [0.15, 1.62], [0.1, 1.9], [0, 2.08], [-0.035, 1.8], [-0.03, 1.45],
  ];
  for (let i = 1; i < pts.length - 1; i++) {
    for (const z of [0.012, -0.012]) {
      b.tri(V(pts[0][0], pts[0][1], 0), V(pts[i][0], pts[i][1], z), V(pts[i + 1][0], pts[i + 1][1], z), { color: tint, kind: KIND.metal }, true);
    }
  }
  if (glow > 0) b.beam(V(0.12, 1.4, 0), V(0.02, 2.06, 0), 0.02, { color: 0x8ff6ff, kind: KIND.glow, emissive: glow }, 0.03);
  b.cone(0.03, 0.12, 6, { color: 0xf2c75c, kind: KIND.metal }, 0, -0.87, 0);
  // ribbon under the blade
  b.quad(V(0, 1.2, 0.02), V(0.0, 1.16, 0.02), V(-0.22, 0.86, 0.06), V(-0.26, 0.92, 0.06), { color: 0xe8503c, sway: 0.4, sss: 0.5 }, true);
  return finish(b);
}

export function makeMaul(): Mesh {
  const b = new MeshBuilder();
  b.cyl(0.03, 0.034, 1.5, 7, { color: [0x6a4634, 0x8a6044] }, 0, -0.45, 0);
  // anchor head
  b.cyl(0.05, 0.05, 0.5, 8, { color: [0x6d6f80, 0xaab0c0], kind: KIND.metal }, 0, 1.0, 0);
  b.push().translate(0, 1.08, 0);
  b.torus(0.3, 0.05, 6, 12, { color: [0x5d5f70, 0x9aa0b0], kind: KIND.metal }, 0, 0, 0, Math.PI);
  b.pop();
  b.push().translate(0, 1.08, 0).rotateZ(Math.PI);
  b.torus(0.3, 0.055, 6, 12, { color: [0x5d5f70, 0x9aa0b0], kind: KIND.metal }, 0, 0, 0, Math.PI);
  b.pop();
  for (const s of [-1, 1]) b.cone(0.09, 0.2, 6, { color: 0xaab0c0, kind: KIND.metal }, s * 0.3, 1.1, 0);
  b.torus(0.07, 0.02, 5, 10, { color: 0xf2c75c, kind: KIND.metal }, 0, 1.55, 0);
  return finish(b);
}

export function makeCutlass(): Mesh {
  const b = new MeshBuilder();
  b.cyl(0.022, 0.024, 0.16, 6, { color: 0x4a3028 }, 0, -0.1, 0);
  b.torus(0.07, 0.014, 5, 10, { color: 0xd9a441, kind: KIND.metal }, 0.03, 0.02, 0, Math.PI);
  const pts: [number, number][] = [[-0.02, 0.06], [0.05, 0.06], [0.085, 0.45], [0.06, 0.78], [-0.03, 0.92], [-0.035, 0.5]];
  for (let i = 1; i < pts.length - 1; i++) {
    for (const z of [0.008, -0.008]) b.tri(V(pts[0][0], pts[0][1], 0), V(pts[i][0], pts[i][1], z), V(pts[i + 1][0], pts[i + 1][1], z), { color: [0xb8bec8, 0xf2f6fa], kind: KIND.metal }, true);
  }
  return finish(b);
}

/** Parts of a ranged weapon the view animates. */
export interface RangedModel {
  root: Group;
  /** Scale z / move to show pumping, recoil, reload. */
  pump: Object3D;
  /** Material whose emissive tint shows the charge. */
  charge: Mesh | null;
  /** Muzzle position in the model's local space. */
  muzzle: Vector3;
  kind: 'crossbow' | 'hawk' | 'flintlock';
}

export function makeCrossbow(thunder = false): RangedModel {
  const root = new Group();
  const wood: [number, number] = thunder ? [0x4a3a56, 0x7a6490] : [0x7a4e34, 0xb07a4c];
  const b = new MeshBuilder();
  // stock and tiller
  b.box(0.07, 0.085, 0.62, { color: wood }, 0, 0, 0.12);
  b.box(0.06, 0.14, 0.18, { color: wood }, 0, -0.06, -0.2);
  b.box(0.05, 0.16, 0.06, { color: wood[0] }, 0, -0.11, 0.02); // grip
  // bow limbs: a recurve of short beams
  for (const s of [-1, 1]) {
    let px = 0.03 * s;
    let pz = 0.42;
    for (let i = 0; i < 5; i++) {
      const nx = px + s * 0.095;
      const nz = pz - 0.012 - i * 0.022;
      b.beam(V(px, 0.02, pz), V(nx, 0.02, nz), 0.03 - i * 0.003, { color: [0xd9a441, 0xf6d98a], kind: KIND.metal }, 0.022);
      px = nx;
      pz = nz;
    }
    b.beam(V(px, 0.02, pz), V(0, 0.03, 0.1), 0.006, { color: 0xf6f0e0 });
    b.sphere(0.022, 6, 5, { color: 0xf2c75c, kind: KIND.metal }, px, 0.02, pz);
  }
  // brass rail and sights
  b.box(0.022, 0.012, 0.56, { color: 0xe7b84c, kind: KIND.metal }, 0, 0.048, 0.14);
  b.box(0.012, 0.05, 0.012, { color: 0xe7b84c, kind: KIND.metal }, 0, 0.075, 0.4);
  b.torus(0.022, 0.006, 4, 10, { color: 0xe7b84c, kind: KIND.metal }, 0, 0.085, -0.08);
  // the bolt
  b.push().translate(0, 0.062, 0.2).rotateX(Math.PI / 2);
  b.cyl(0.008, 0.008, 0.42, 5, { color: 0xf2e6c8 }, 0, -0.21, 0);
  b.cone(0.018, 0.06, 5, { color: 0xcfd6dc, kind: KIND.metal }, 0, 0.21, 0);
  b.pop();
  const body = finish(b, false);
  root.add(body);

  // the bellows: an accordion under the stock that the left hand pumps
  const pump = new Group();
  const pb = new MeshBuilder();
  for (let i = 0; i < 5; i++) {
    const z = -0.1 + i * 0.05;
    pb.push().translate(0, 0, z).rotateX(Math.PI / 2);
    pb.cyl(i % 2 ? 0.05 : 0.068, i % 2 ? 0.068 : 0.05, 0.05, 8, { color: i % 2 ? 0x9a5a3c : 0xc8744a });
    pb.pop();
  }
  pb.box(0.15, 0.02, 0.03, { color: 0xe7b84c, kind: KIND.metal }, 0, 0, 0.17);
  pb.box(0.03, 0.08, 0.03, { color: wood[0] }, 0, -0.04, 0.17);
  const pumpMesh = finish(pb, false);
  pump.add(pumpMesh);
  pump.position.set(0, -0.085, 0.2);
  root.add(pump);

  // wind phial: fills cyan as the bellows charge it
  const cb = new MeshBuilder();
  cb.push().translate(0.055, 0.03, -0.02).rotateX(Math.PI / 2);
  cb.cyl(0.024, 0.024, 0.16, 8, { color: 0x8ff6ff, kind: KIND.glow, emissive: 3 });
  cb.pop();
  cb.push().translate(-0.055, 0.03, -0.02).rotateX(Math.PI / 2);
  cb.cyl(0.024, 0.024, 0.16, 8, { color: 0x8ff6ff, kind: KIND.glow, emissive: 3 });
  cb.pop();
  const charge = finish(cb, false);
  root.add(charge);
  return { root, pump, charge, muzzle: new Vector3(0, 0.062, 0.48), kind: 'crossbow' };
}

/** A folded paper hawk: also the projectile. Nose along +Z. */
export function makePaperHawk(scale = 1, gilded = false): Mesh {
  const b = new MeshBuilder();
  const paper: [number, number] = gilded ? [0xf2c75c, 0xfff2c0] : [0xf0e4d0, 0xffffff];
  const accent = gilded ? 0xe8503c : 0xe8503c;
  b.scale(scale);
  // body keel
  b.tri(V(0, 0.02, 0.34), V(0, -0.06, -0.1), V(0, 0.03, -0.26), { color: paper, sss: 0.6 }, true);
  for (const s of [-1, 1]) {
    // wings, creased
    b.tri(V(0, 0.02, 0.3), V(s * 0.42, 0.1, -0.12), V(0, 0.02, -0.2), { color: paper, sss: 0.7 }, true);
    b.tri(V(s * 0.42, 0.1, -0.12), V(s * 0.56, 0.06, -0.3), V(0, 0.02, -0.2), { color: [paper[0], accent], sss: 0.7 }, true);
    // tail
    b.tri(V(0, 0.02, -0.2), V(s * 0.12, 0.04, -0.42), V(0, 0.03, -0.34), { color: accent, sss: 0.7 }, true);
  }
  b.sphere(0.018, 6, 5, { color: 0x8ff6ff, kind: KIND.glow, emissive: 4 }, 0, 0.03, 0.18);
  return finish(b, false);
}

export function makeHawkLauncher(gilded = false): RangedModel {
  const root = new Group();
  const b = new MeshBuilder();
  const wood: [number, number] = [0x8a5a3c, 0xc08a58];
  b.box(0.06, 0.07, 0.5, { color: wood }, 0, 0, 0.1);
  b.box(0.05, 0.15, 0.06, { color: wood[0] }, 0, -0.1, 0.0);
  // launch rail: two brass rods and a spring
  for (const s of [-1, 1]) {
    b.push().translate(s * 0.04, 0.05, 0.12).rotateX(Math.PI / 2);
    b.cyl(0.008, 0.008, 0.6, 5, { color: 0xe7b84c, kind: KIND.metal }, 0, -0.3, 0);
    b.pop();
  }
  // kite spool on the side
  b.push().translate(0.07, 0, -0.06).rotateZ(Math.PI / 2);
  b.cyl(0.07, 0.07, 0.05, 10, { color: gilded ? 0xf2c75c : 0xe8503c });
  b.cyl(0.085, 0.085, 0.008, 10, { color: 0xe7b84c, kind: KIND.metal }, 0, 0.05, 0);
  b.cyl(0.085, 0.085, 0.008, 10, { color: 0xe7b84c, kind: KIND.metal });
  b.pop();
  b.torus(0.03, 0.006, 4, 10, { color: 0xe7b84c, kind: KIND.metal }, 0, 0.09, -0.1);
  root.add(finish(b, false));
  const pump = new Group();
  const hawk = makePaperHawk(0.42, gilded);
  hawk.position.set(0, 0.075, 0.22);
  pump.add(hawk);
  root.add(pump);
  return { root, pump, charge: null, muzzle: new Vector3(0, 0.08, 0.46), kind: 'hawk' };
}

export function makeFlintlock(): RangedModel {
  const root = new Group();
  const b = new MeshBuilder();
  b.box(0.045, 0.06, 0.2, { color: [0x6a4634, 0x9a6a48] }, 0, 0, 0.02);
  b.push().translate(0, -0.07, -0.07).rotateX(0.5);
  b.box(0.042, 0.15, 0.055, { color: [0x5a3a2c, 0x8a5a40] });
  b.pop();
  b.push().translate(0, 0.03, 0.2).rotateX(Math.PI / 2);
  b.cyl(0.02, 0.024, 0.34, 8, { color: [0xb08a3c, 0xf2c75c], kind: KIND.metal }, 0, -0.17, 0);
  b.cyl(0.03, 0.022, 0.05, 8, { color: 0xf2c75c, kind: KIND.metal }, 0, 0.14, 0);
  b.pop();
  b.box(0.012, 0.05, 0.03, { color: 0xcfd6dc, kind: KIND.metal }, 0, 0.06, -0.03);
  root.add(finish(b, false));
  const cb = new MeshBuilder();
  cb.sphere(0.02, 6, 5, { color: 0xffc46a, kind: KIND.glow, emissive: 3 }, 0, 0.055, 0.02);
  const charge = finish(cb, false);
  root.add(charge);
  const pump = new Group();
  root.add(pump);
  return { root, pump, charge, muzzle: new Vector3(0, 0.03, 0.4), kind: 'flintlock' };
}

export interface BoardStyle {
  deck: [number, number];
  trim: number;
  glow: number;
  sail: number;
}
export const BOARD_STYLES: Record<string, BoardStyle> = {
  board_plank: { deck: [0x9a6a44, 0xd9a868], trim: 0xe7b84c, glow: 0x7ff4ff, sail: 0xf2e6c8 },
  board_swift: { deck: [0x3f7f8c, 0x9fd8d0], trim: 0xf2c75c, glow: 0x9ffaff, sail: 0xe8503c },
  board_gale: { deck: [0x4a3f8c, 0xc0b0f6], trim: 0xffe9a0, glow: 0xb8fbff, sail: 0xfff0b8 },
};

/** Hoverboard: length along Z, rider stands at the origin. */
export function makeBoard(style: BoardStyle = BOARD_STYLES.board_plank): Group {
  const g = new Group();
  const b = new MeshBuilder();
  const L = 0.86;
  const W = 0.23;
  const N = 9;
  // deck: a leaf with an upswept nose and a kicked tail
  const prof = (t: number): [number, number, number] => {
    const z = -L + t * 2 * L;
    const w = W * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, 0.06 + t * 0.9))), 0.55);
    const y = Math.pow(Math.max(0, t - 0.72) / 0.28, 2) * 0.17 + Math.pow(Math.max(0, 0.16 - t) / 0.16, 2) * 0.07;
    return [z, w, y];
  };
  for (let i = 0; i < N; i++) {
    const [z0, w0, y0] = prof(i / N);
    const [z1, w1, y1] = prof((i + 1) / N);
    b.quad(V(-w0, y0 + 0.03, z0), V(w0, y0 + 0.03, z0), V(w1, y1 + 0.03, z1), V(-w1, y1 + 0.03, z1), { color: style.deck, jitter: 0.03 }, true);
    b.quad(V(-w1 * 0.92, y1 - 0.02, z1), V(w1 * 0.92, y1 - 0.02, z1), V(w0 * 0.92, y0 - 0.02, z0), V(-w0 * 0.92, y0 - 0.02, z0), { color: style.deck[0] });
    for (const s of [-1, 1]) {
      b.quad(V(s * w0, y0 + 0.03, z0), V(s * w0 * 0.92, y0 - 0.02, z0), V(s * w1 * 0.92, y1 - 0.02, z1), V(s * w1, y1 + 0.03, z1), { color: style.trim, kind: KIND.metal }, true);
    }
  }
  // foot pads
  b.box(0.2, 0.012, 0.16, { color: 0x5a3a2c }, 0, 0.04, 0.3);
  b.box(0.2, 0.012, 0.16, { color: 0x5a3a2c }, 0, 0.04, -0.32);
  // wind crystal housing under the deck
  b.push().translate(0, -0.06, -0.05).rotateX(Math.PI / 2);
  b.cyl(0.07, 0.07, 0.5, 8, { color: style.trim, kind: KIND.metal }, 0, -0.25, 0);
  b.pop();
  // tail fin
  b.tri(V(0, 0.03, -0.5), V(0, 0.03, -0.86), V(0, 0.3, -0.92), { color: style.sail, sss: 0.7, sway: 0.04 }, true);
  g.add(finish(b));
  const gb = new MeshBuilder();
  gb.push().translate(0, -0.075, -0.05).rotateX(Math.PI / 2);
  gb.cyl(0.05, 0.05, 0.44, 8, { color: style.glow, kind: KIND.glow, emissive: 4 }, 0, -0.22, 0);
  gb.pop();
  gb.box(0.2, 0.012, 1.1, { color: style.glow, kind: KIND.glow, emissive: 2.4 }, 0, -0.03, 0);
  g.add(finish(gb, false));
  return g;
}

/** Pirate glider kite: a bar to hang from under a patched delta wing. */
export function makeKite(color = 0xc8443c): Mesh {
  const b = new MeshBuilder();
  const y = 1.05;
  b.beam(V(-0.45, 0, 0), V(0.45, 0, 0), 0.03, { color: 0x6a4634 });
  b.beam(V(0, 0, 0), V(0, y, 0.2), 0.02, { color: 0x6a4634 });
  b.beam(V(-0.4, 0, 0), V(-0.9, y, -0.2), 0.008, { color: 0xf2e6c8 });
  b.beam(V(0.4, 0, 0), V(0.9, y, -0.2), 0.008, { color: 0xf2e6c8 });
  const dark = ((color >> 1) & 0x7f7f7f) + 0x202020;
  for (const s of [-1, 1]) {
    b.tri(V(0, y + 0.05, 1.3), V(s * 2.3, y - 0.05, -0.9), V(0, y + 0.12, -0.5), { color: [dark, color], sss: 0.7, sway: 0.05 }, true);
    b.tri(V(0, y + 0.12, -0.5), V(s * 2.3, y - 0.05, -0.9), V(s * 0.9, y, -1.3), { color: [color, 0xf2e6c8], sss: 0.7, sway: 0.1 }, true);
    b.beam(V(0, y + 0.05, 1.3), V(s * 2.3, y - 0.05, -0.9), 0.025, { color: 0x6a4634 });
  }
  b.beam(V(0, y + 0.05, 1.3), V(0, y + 0.12, -0.9), 0.03, { color: 0x6a4634 });
  return finish(b);
}

export function makeBomb(): Mesh {
  const b = new MeshBuilder();
  b.sphere(0.2, 10, 8, { color: [0x2c2a3a, 0x5a566e], kind: KIND.metal });
  b.cyl(0.05, 0.06, 0.06, 6, { color: 0x8a8090 }, 0, 0.17, 0);
  b.cyl(0.012, 0.012, 0.12, 4, { color: 0xd9c8a0 }, 0, 0.22, 0);
  b.sphere(0.04, 6, 5, { color: 0xffc46a, kind: KIND.glow, emissive: 6 }, 0, 0.36, 0);
  return finish(b, false);
}

export function makeBolt(): Mesh {
  const b = new MeshBuilder();
  b.push().rotateX(Math.PI / 2);
  b.cyl(0.012, 0.012, 0.7, 5, { color: 0xf2e6c8 }, 0, -0.35, 0);
  b.cone(0.03, 0.1, 5, { color: 0xcfd6dc, kind: KIND.metal }, 0, 0.35, 0);
  b.pop();
  for (let i = 0; i < 3; i++) {
    b.push().rotateZ((i / 3) * Math.PI * 2);
    b.tri(V(0, 0, -0.35), V(0, 0.06, -0.38), V(0, 0, -0.2), { color: 0xe8503c }, true);
    b.pop();
  }
  return finish(b, false);
}
