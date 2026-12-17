/**
 * Things held and ridden: fans, glaives, mauls, the bellows crossbow, the
 * hawk-kite launcher, flintlocks, hoverboards — and the pirates' own tools.
 *
 * Melee weapons: grip at the origin, blade along +Y, flat in the XY plane.
 * Ranged weapons: grip at the origin, barrel along +Z.
 */
import { Group, Mesh, Object3D, Vector3 } from 'three';
import { foldHawk } from './silkHawk';
import { fanSilk, hingeFan } from './foldingFan';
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
  print?:'reed'|'orchard'|'gale'|'horn'|'lantern'|'moss'|'bellsong'|'feather'|'moth'|'crow'|'heights'|'dawn';
}
export const FAN_STYLES: Record<string, FanStyle> = {
  fan_reed: { print:'reed', cloth: [0xb9c46a, 0xf2e6a8], rib: 0x8a6a3c, edge: 0x6f8f3a, glow: 0 },
  fan_paper: { print:'orchard', cloth:[0xdb5445,0xffedbe], rib:0x95452e, edge:0x609568, glow:0 },
  fan_gale: { print:'gale', cloth: [0x3f9fae, 0xf4fbf2], rib: 0x8a5a3c, edge: 0x7ff4ff, glow: 2.2 },
  fan_hornrib: { print:'horn', cloth:[0x8f4829,0xffc463], rib:0xebe0a3, edge:0xdd9934, glow:.45 },
  fan_lantern: { print:'lantern', cloth:[0x971c30,0xffb642], rib:0x491631, edge:0xff9241, glow:2.05 },
  fan_mossleaf: { print:'moss', cloth:[0x147560,0xaed747], rib:0x224738, edge:0xe2f664, glow:.96 },
  fan_bellsong: { print:'bellsong', cloth:[0x106a87,0x57e4dd], rib:0x986b40, edge:0x92ffdc, glow:1.9 },
  fan_storm: { print:'feather', cloth: [0x4a3f8c, 0xb7a6f2], rib: 0x3c3350, edge: 0x9ff0ff, glow: 3 },
  fan_moonmoth: { print:'moth', cloth:[0x4d2659,0xe497c7], rib:0x441e42, edge:0xfee6ff, glow:2.2 },
  fan_crowquill: { print:'crow', cloth:[0x101d35,0x3d4284], rib:0x0d1023, edge:0x829fff, glow:2.78 },
  fan_heights: { print:'heights', cloth:[0xb71b36,0xffe2b6], rib:0x6c3124, edge:0xffb42e, glow:1.63 },
  fan_dawn: { print:'dawn', cloth: [0xf08a4a, 0xfff0b8], rib: 0xd9a441, edge: 0xffe9a0, glow: 3.2 },
  default: { cloth: [0xc8443c, 0xf6d98a], rib: 0x7a4a34, edge: 0xf2c75c, glow: 0.6 },
};

/** War fan, opened. `spread` in radians (full arc). */
export function makeFan(style: FanStyle = FAN_STYLES.default, radius = 0.66, spread = 2.5): Mesh {
  const b = new MeshBuilder();
  fanSilk(b,style,radius,spread);
  const fan=finish(b);
  hingeFan(fan);
  return fan;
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
export type RangedModel=import('./armament/bench').RangedModel|Launcher;

interface Launcher {
  root: Group;
  /** Scale z / move to show pumping, recoil, reload. */
  pump: Object3D;
  /** Material whose emissive tint shows the charge. */
  charge: Mesh | null;
  /** Muzzle position in the model's local space. */
  muzzle: Vector3;
  kind: 'hawk' | 'flintlock';
}

export { makeCrossbow } from './armament/crossbows';

/** A folded paper hawk: also the projectile. Nose along +Z. */
export function makePaperHawk(scale = 1, weave: number | boolean = 0): Mesh {
  const b = new MeshBuilder();
  b.scale(scale);
  foldHawk(b,weave===true?2:weave||0);
  return finish(b, false);
}

export function makeHawkLauncher(item: boolean | string = false): RangedModel {
  const gilded=item===true||item==='hawk_gilded';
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
  const hawk = makePaperHawk(0.42, gilded?2:item==='hawk_silkwing'?1:0);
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

export { BOARD_STYLES, makeBoard, turnBoard, type BoardStyle } from './board';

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
