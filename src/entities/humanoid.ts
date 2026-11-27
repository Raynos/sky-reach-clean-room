/**
 * The people of the Reach: one parametric storybook figure used for the
 * hero, every villager and every pirate, with a procedural animator.
 */
import { Object3D, Vector3 } from 'three';
import { KIND, type MeshBuilder } from '../util/meshBuilder';
import { Pose, Rig, kf, type BoneSpec } from './rig';
import { clamp, damp, lerp, smoothstep } from '../util/noise';

export type Hat = 'none' | 'aviator' | 'straw' | 'tricorn' | 'bandana' | 'hood' | 'cap' | 'helm';
export type Hair = 'short' | 'tuft' | 'long' | 'bun' | 'bald' | 'tail';

export interface HumanLook {
  height?: number;
  /** 1 = slim, 1.5 = brute. */
  bulk?: number;
  skin: number;
  hair: number;
  hairStyle?: Hair;
  top: number;
  trim: number;
  pants: number;
  boots: number;
  scarf?: number;
  cape?: number;
  hat?: Hat;
  hatColor?: number;
  beard?: number;
  apron?: number;
  eyepatch?: boolean;
  /** Long coat tails (captains). */
  coat?: number;
  pauldron?: number;
  belly?: number;
  gloves?: number;
  goggles?: boolean;
  bandolier?: number;
}

export const B = {
  ROOT: 0, HIPS: 1, SPINE: 2, CHEST: 3, HEAD: 4,
  ARML: 5, FOREL: 6, HANDL: 7, ARMR: 8, FORER: 9, HANDR: 10,
  LEGL: 11, SHINL: 12, FOOTL: 13, LEGR: 14, SHINR: 15, FOOTR: 16,
  SC1: 17, SC2: 18, SC3: 19, CP1: 20, CP2: 21, HAIR: 22,
} as const;
const N_BONES = 23;

const SPECS: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'hips', parent: 'root', pos: [0, 0.93, 0] },
  { name: 'spine', parent: 'hips', pos: [0, 1.06, 0] },
  { name: 'chest', parent: 'spine', pos: [0, 1.22, 0] },
  { name: 'head', parent: 'chest', pos: [0, 1.47, 0] },
  { name: 'armL', parent: 'chest', pos: [0.215, 1.4, 0] },
  { name: 'foreL', parent: 'armL', pos: [0.235, 1.14, 0] },
  { name: 'handL', parent: 'foreL', pos: [0.245, 0.9, 0] },
  { name: 'armR', parent: 'chest', pos: [-0.215, 1.4, 0] },
  { name: 'foreR', parent: 'armR', pos: [-0.235, 1.14, 0] },
  { name: 'handR', parent: 'foreR', pos: [-0.245, 0.9, 0] },
  { name: 'legL', parent: 'hips', pos: [0.1, 0.9, 0] },
  { name: 'shinL', parent: 'legL', pos: [0.105, 0.5, 0] },
  { name: 'footL', parent: 'shinL', pos: [0.105, 0.09, 0] },
  { name: 'legR', parent: 'hips', pos: [-0.1, 0.9, 0] },
  { name: 'shinR', parent: 'legR', pos: [-0.105, 0.5, 0] },
  { name: 'footR', parent: 'shinR', pos: [-0.105, 0.09, 0] },
  { name: 'sc1', parent: 'chest', pos: [0, 1.44, -0.13] },
  { name: 'sc2', parent: 'sc1', pos: [0, 1.4, -0.4] },
  { name: 'sc3', parent: 'sc2', pos: [0, 1.36, -0.68] },
  { name: 'cp1', parent: 'chest', pos: [0, 1.4, -0.14] },
  { name: 'cp2', parent: 'cp1', pos: [0, 1.0, -0.2] },
  { name: 'hair', parent: 'head', pos: [0, 1.66, -0.12] },
];

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const shade = (hex: number, k: number) => {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * k));
  const b = Math.min(255, Math.round((hex & 255) * k));
  return (r << 16) | (g << 8) | b;
};

function buildBody(b: MeshBuilder, bone: (n: string) => number, L: HumanLook): void {
  const bulk = L.bulk ?? 1;
  const w = 0.85 + bulk * 0.15;
  const skin = { color: [shade(L.skin, 0.88), L.skin] as [number, number], sss: 0.25 };
  const top = { color: [shade(L.top, 0.8), L.top] as [number, number], ao: [0.75, 1] as [number, number] };
  const trim = { color: L.trim };
  const pants = { color: [shade(L.pants, 0.82), L.pants] as [number, number], ao: [0.8, 1] as [number, number] };
  const boots = { color: [shade(L.boots, 0.75), L.boots] as [number, number] };

  // hips + skirt of the tunic
  bone('hips');
  b.blob(0.165 * w, 0.125, 0.135 * w, 2, pants, 0, 0.94, 0);
  b.lathe(
    [
      [0.17 * w, 1.04],
      [0.19 * w, 0.92],
      [0.215 * w, 0.8],
      [0.2 * w, 0.79],
    ],
    12,
    { color: [shade(L.top, 0.72), L.top], ao: [0.7, 1] },
  );
  if (L.coat !== undefined) {
    // coat tails
    for (const s of [-1, 1]) {
      b.quad(V(s * 0.02, 1.0, -0.13), V(s * 0.19, 1.0, -0.08), V(s * 0.24, 0.42, -0.2), V(s * 0.03, 0.4, -0.26), { color: [shade(L.coat, 0.7), L.coat], sway: 0.25 }, true);
    }
  }

  bone('spine');
  b.cyl(0.165 * w, 0.158 * w, 0.2, 12, top, 0, 1.0, 0);
  b.push().translate(0, 1.03, 0).rotateX(Math.PI / 2);
  b.torus(0.17 * w, 0.026, 6, 16, { color: shade(L.boots, 0.9) });
  b.pop();
  b.box(0.06, 0.06, 0.03, { color: 0xf2c75c, kind: KIND.metal }, 0, 1.03, 0.165 * w);
  if (L.belly) b.blob(0.17 * w * L.belly, 0.16, 0.16 * L.belly, 2, top, 0, 1.1, 0.05);
  if (L.apron !== undefined) b.quad(V(-0.13, 1.28, 0.15), V(0.13, 1.28, 0.15), V(0.16, 0.72, 0.19), V(-0.16, 0.72, 0.19), { color: [shade(L.apron, 0.8), L.apron] }, true);

  bone('chest');
  b.blob(0.2 * w, 0.175, 0.15 * w, 2, top, 0, 1.3, 0);
  // collar
  b.push().translate(0, 1.45, 0).rotateX(Math.PI / 2);
  b.torus(0.085, 0.03, 6, 12, trim);
  b.pop();
  // lapel stripe
  b.box(0.035, 0.26, 0.02, trim, 0, 1.3, 0.148 * w);
  for (const s of [-1, 1]) b.sphere(0.086 * w, 10, 8, top, s * 0.212 * w, 1.4, 0);
  if (L.pauldron !== undefined) for (const s of [-1, 1]) b.blob(0.12, 0.07, 0.12, 1, { color: L.pauldron, kind: KIND.metal }, s * 0.23, 1.45, 0);
  if (L.bandolier !== undefined) {
    b.push().translate(0, 1.26, 0).rotateZ(0.75).rotateX(Math.PI / 2);
    b.torus(0.2 * w, 0.022, 5, 14, { color: L.bandolier });
    b.pop();
  }
  if (L.scarf !== undefined) {
    b.push().translate(0, 1.44, 0).rotateX(Math.PI / 2);
    b.torus(0.105, 0.05, 7, 12, { color: [shade(L.scarf, 0.82), L.scarf] });
    b.pop();
    b.blob(0.055, 0.045, 0.045, 1, { color: shade(L.scarf, 0.9) }, 0.055, 1.43, -0.11);
  }

  // head
  bone('head');
  b.cyl(0.05, 0.058, 0.09, 8, skin, 0, 1.43, 0);
  b.blob(0.162, 0.156, 0.158, 3, skin, 0, 1.61, 0);
  for (const s of [-1, 1]) {
    b.blob(0.03, 0.04, 0.02, 1, skin, s * 0.16, 1.6, -0.005); // ears
    b.blob(0.024, 0.034, 0.012, 1, { color: 0x3a2a30 }, s * 0.062, 1.615, 0.146); // eyes
    b.blob(0.008, 0.01, 0.006, 0, { color: 0xffffff, emissive: 0.4 }, s * 0.062 + 0.008, 1.628, 0.157);
    b.blob(0.036, 0.022, 0.01, 1, { color: 0xf09c8c, sss: 0.4 }, s * 0.098, 1.565, 0.128); // blush
    b.push().translate(s * 0.062, 1.665, 0.148).rotateZ(s * -0.12);
    b.box(0.05, 0.012, 0.012, { color: shade(L.hair, 0.7) });
    b.pop();
  }
  b.blob(0.017, 0.017, 0.02, 1, { color: shade(L.skin, 0.94) }, 0, 1.585, 0.16);
  b.box(0.036, 0.008, 0.008, { color: 0x8a4a48 }, 0, 1.535, 0.152);
  if (L.eyepatch) {
    b.blob(0.036, 0.04, 0.014, 1, { color: 0x2c2430 }, -0.062, 1.615, 0.15);
    b.push().translate(0, 1.64, 0).rotateZ(0.35).rotateX(Math.PI / 2);
    b.torus(0.165, 0.008, 4, 16, { color: 0x2c2430 });
    b.pop();
  }
  if (L.beard !== undefined) {
    b.blob(0.11, 0.09, 0.07, 1, { color: [shade(L.beard, 0.8), L.beard], lump: [0.02, 9] }, 0, 1.51, 0.09);
  }
  const hairP = { color: [shade(L.hair, 0.72), L.hair] as [number, number], lump: [0.012, 7] as [number, number] };
  const style = L.hairStyle ?? 'short';
  const hat = L.hat ?? 'none';
  if (style !== 'bald') {
    b.blob(0.172, 0.14, 0.176, 2, hairP, 0, 1.655, -0.022);
    if (hat === 'none' || hat === 'aviator' || hat === 'bandana') {
      // fringe
      b.blob(0.1, 0.045, 0.06, 1, hairP, 0.05, 1.725, 0.11);
      b.blob(0.08, 0.04, 0.055, 1, hairP, -0.07, 1.72, 0.115);
    }
    for (const s of [-1, 1]) b.blob(0.04, 0.085, 0.075, 1, hairP, s * 0.152, 1.62, -0.03);
    if (style === 'long') b.blob(0.15, 0.2, 0.09, 2, hairP, 0, 1.5, -0.12);
    if (style === 'bun') b.blob(0.075, 0.075, 0.075, 1, hairP, 0, 1.79, -0.08);
    if (style === 'tuft') {
      b.push().translate(0.02, 1.78, 0.02).rotateZ(-0.3);
      b.cone(0.05, 0.14, 6, hairP);
      b.pop();
    }
  }
  if (hat === 'aviator') {
    const hc = L.hatColor ?? 0x8a5a3c;
    b.blob(0.178, 0.135, 0.182, 2, { color: [shade(hc, 0.75), hc] }, 0, 1.672, -0.03);
    for (const s of [-1, 1]) b.blob(0.05, 0.11, 0.08, 1, { color: shade(hc, 0.85) }, s * 0.158, 1.6, -0.02);
    b.box(0.3, 0.035, 0.02, { color: shade(hc, 0.6) }, 0, 1.7, 0.135);
  }
  if (L.goggles) {
    for (const s of [-1, 1]) {
      b.push().translate(s * 0.062, 1.735, 0.135).rotateX(-0.5);
      b.cyl(0.042, 0.046, 0.03, 10, { color: 0xd9a441, kind: KIND.metal });
      b.cyl(0.032, 0.032, 0.034, 10, { color: 0x9ff0ff, kind: KIND.glow, emissive: 0.7 });
      b.pop();
    }
    b.push().translate(0, 1.71, -0.01).rotateX(Math.PI / 2 - 0.15);
    b.torus(0.176, 0.014, 4, 16, { color: 0x5a3a2c });
    b.pop();
  }
  if (hat === 'straw') {
    const hc = L.hatColor ?? 0xe8c878;
    b.lathe(
      [
        [0.001, 1.86],
        [0.1, 1.83],
        [0.15, 1.75],
        [0.34, 1.7],
        [0.36, 1.69],
        [0.15, 1.73],
      ],
      14,
      { color: [shade(hc, 0.8), hc], sss: 0.5 },
    );
  } else if (hat === 'tricorn') {
    const hc = L.hatColor ?? 0x3c2f3a;
    b.blob(0.16, 0.09, 0.16, 2, { color: hc }, 0, 1.76, -0.01);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI;
      b.push().translate(Math.sin(a) * 0.13, 1.735, Math.cos(a) * 0.13 - 0.01).rotateY(a).rotateX(-0.75);
      b.box(0.34, 0.012, 0.15, { color: [shade(hc, 0.8), hc] });
      b.box(0.34, 0.016, 0.02, { color: 0xe7b84c, kind: KIND.metal }, 0, 0, 0.07);
      b.pop();
    }
  } else if (hat === 'bandana') {
    const hc = L.hatColor ?? 0xc8443c;
    b.blob(0.175, 0.105, 0.18, 2, { color: [shade(hc, 0.8), hc] }, 0, 1.69, -0.02);
    b.blob(0.05, 0.03, 0.04, 1, { color: hc }, 0.1, 1.64, -0.16);
  } else if (hat === 'hood') {
    const hc = L.hatColor ?? L.top;
    b.blob(0.19, 0.185, 0.2, 2, { color: [shade(hc, 0.7), hc] }, 0, 1.64, -0.04);
  } else if (hat === 'cap') {
    const hc = L.hatColor ?? 0x4a6a8a;
    b.blob(0.176, 0.11, 0.18, 2, { color: [shade(hc, 0.8), hc] }, 0, 1.7, -0.02);
    b.box(0.2, 0.014, 0.12, { color: shade(hc, 0.7) }, 0, 1.69, 0.19);
  } else if (hat === 'helm') {
    const hc = L.hatColor ?? 0x8a8f9c;
    b.blob(0.185, 0.15, 0.19, 2, { color: hc, kind: KIND.metal }, 0, 1.68, -0.01);
    b.cone(0.03, 0.16, 6, { color: 0xc8443c }, 0, 1.8, 0);
  }

  bone('hair');
  if (style === 'tail') {
    b.push().translate(0, 1.68, -0.15).rotateX(-2.1);
    b.cone(0.055, 0.4, 7, { color: [L.hair, shade(L.hair, 0.75)], sway: 0.25 });
    b.pop();
  }

  // arms
  for (const s of [1, -1]) {
    const n = s === 1 ? 'L' : 'R';
    bone('arm' + n);
    b.pole(V(s * 0.215, 1.4, 0), V(s * 0.235, 1.14, 0), 0.066 * w, 8, top, 0.056 * w);
    bone('fore' + n);
    b.sphere(0.057 * w, 8, 6, top, s * 0.235, 1.14, 0);
    b.pole(V(s * 0.235, 1.14, 0), V(s * 0.245, 0.93, 0), 0.054 * w, 8, L.gloves !== undefined ? { color: L.gloves } : skin, 0.044 * w);
    b.pole(V(s * 0.24, 1.0, 0), V(s * 0.245, 0.92, 0), 0.058 * w, 8, trim, 0.054 * w);
    bone('hand' + n);
    b.blob(0.05 * w, 0.058 * w, 0.045 * w, 1, L.gloves !== undefined ? { color: L.gloves } : skin, s * 0.245, 0.875, 0);
    b.blob(0.02, 0.03, 0.022, 0, L.gloves !== undefined ? { color: L.gloves } : skin, s * 0.245 - s * 0.035, 0.88, 0.03);
  }
  // legs
  for (const s of [1, -1]) {
    const n = s === 1 ? 'L' : 'R';
    bone('leg' + n);
    b.pole(V(s * 0.1, 0.92, 0), V(s * 0.105, 0.5, 0), 0.09 * w, 8, pants, 0.066 * w);
    bone('shin' + n);
    b.sphere(0.068 * w, 8, 6, pants, s * 0.105, 0.5, 0);
    b.pole(V(s * 0.105, 0.5, 0), V(s * 0.105, 0.3, 0), 0.066 * w, 8, pants, 0.058 * w);
    b.pole(V(s * 0.105, 0.34, 0), V(s * 0.105, 0.08, 0), 0.07 * w, 8, boots, 0.06 * w);
    b.push().translate(s * 0.105, 0.34, 0).rotateX(Math.PI / 2);
    b.torus(0.07 * w, 0.02, 5, 10, { color: shade(L.boots, 1.25) });
    b.pop();
    bone('foot' + n);
    b.blob(0.066 * w, 0.052, 0.125, 1, boots, s * 0.105, 0.052, 0.035);
  }

  // scarf tails: two ribbons that the wind takes
  if (L.scarf !== undefined) {
    const c0 = L.scarf;
    const seg = [
      ['sc1', -0.13, -0.4, 1.44, 1.4],
      ['sc2', -0.4, -0.68, 1.4, 1.36],
      ['sc3', -0.68, -0.98, 1.36, 1.3],
    ] as const;
    // two slim tails from a knot behind the left shoulder, each tapering to a point
    for (let r = 0; r < 2; r++) {
      const xo = r === 0 ? 0.075 : 0.03;
      const yo = r === 0 ? 0 : -0.03;
      const wd = r === 0 ? 0.036 : 0.028;
      for (let i = 0; i < seg.length; i++) {
        const [bn, z0, z1, y0, y1] = seg[i];
        bone(bn);
        const len = r === 0 ? 0.92 : 0.62;
        const za = -0.13 + (z0 + 0.13) * len;
        const zb = -0.13 + (z1 + 0.13) * len;
        const w0 = wd * (1 - i * 0.16);
        const w1 = i === 2 ? wd * 0.12 : wd * (1 - (i + 1) * 0.16);
        // a slight twist along the ribbon catches the light
        const tw = (r === 0 ? 0.012 : -0.01) * (i + 1);
        b.quad(V(xo - w0, y0 + yo - tw + 0.012, za), V(xo + w0, y0 + yo + tw - 0.012, za), V(xo + w1, y1 + yo + tw, zb), V(xo - w1, y1 + yo - tw, zb), { color: [shade(c0, 0.86 + i * 0.1), shade(c0, 1.0 + i * 0.08)], sway: 0.12 + i * 0.1, sss: 0.5 }, true);
      }
    }
  }
  if (L.cape !== undefined) {
    const c0 = L.cape;
    bone('cp1');
    b.quad(V(-0.2, 1.42, -0.13), V(0.2, 1.42, -0.13), V(0.25, 1.0, -0.2), V(-0.25, 1.0, -0.2), { color: [shade(c0, 0.75), c0], sss: 0.3 }, true);
    bone('cp2');
    b.quad(V(-0.25, 1.0, -0.2), V(0.25, 1.0, -0.2), V(0.29, 0.5, -0.24), V(-0.29, 0.5, -0.24), { color: [shade(c0, 0.7), shade(c0, 0.9)], sway: 0.18, sss: 0.3 }, true);
  }
}

export type HumanMode = 'foot' | 'board' | 'dive' | 'glide' | 'sit' | 'dead' | 'pilot';

export interface HumanAnim {
  /** Horizontal speed m/s. */
  speed: number;
  grounded: boolean;
  vy: number;
  mode: HumanMode;
  /** Current action overlay id ('' = none) and its 0..1 progress. */
  action: string;
  actionT: number;
  /** Sideways lean for turns / board carving, -1..1. */
  lean: number;
  /** Board/dive pitch, -1..1. */
  pitch: number;
  /** Head look yaw/pitch offsets (radians). */
  lookYaw: number;
  lookPitch: number;
  /** 0..1: weapon raised and ready. */
  guard: number;
  /** Seconds since last hurt; small = flinch. */
  hurt: number;
  /** Wind speed felt by cloth, 0..1+. */
  wind: number;
  /** 0..1 strafing sideways (-1 left, 1 right) relative to facing. */
  strafe: number;
  talking: boolean;
  /** Stride length scale. */
  stride: number;
}

export function defaultAnim(): HumanAnim {
  return { speed: 0, grounded: true, vy: 0, mode: 'foot', action: '', actionT: 0, lean: 0, pitch: 0, lookYaw: 0, lookPitch: 0, guard: 0, hurt: 9, wind: 0.3, strafe: 0, talking: false, stride: 1 };
}

type ActionFn = (p: Pose, t: number) => void;
const UPPER = [B.SPINE, B.CHEST, B.HEAD, B.ARML, B.FOREL, B.HANDL, B.ARMR, B.FORER, B.HANDR];
const ALL = Array.from({ length: 17 }, (_, i) => i);

interface ActionDef {
  fn: ActionFn;
  bones: readonly number[];
}

/** Right arm raised to the side and swept around the body. */
function sweep(p: Pose, t: number, from: number, to: number, hit0: number, hit1: number, tilt = 0): void {
  const y = kf(t, [[0, from * 0.5], [hit0, from], [hit1, to], [1, to * 0.6]]);
  const tw = kf(t, [[0, 0], [hit0, from * 0.45], [hit1, to * 0.5], [1, 0.1 * to]]);
  p.set(B.HIPS, 0, tw * 0.45, 0);
  p.set(B.SPINE, 0.12, tw * 0.5, tilt * 0.3);
  p.set(B.CHEST, 0.1, tw * 0.7, tilt * 0.4);
  p.set(B.HEAD, -0.1, -tw * 0.8, 0);
  p.set(B.ARMR, 0, y, -1.3 + tilt);
  p.set(B.FORER, kf(t, [[0, -0.9], [hit0, -1.1], [hit1, -0.15], [1, -0.5]]), 0, 0);
  p.set(B.HANDR, 0, 0, kf(t, [[0, 0], [hit0, -0.3], [hit1, 0.3], [1, 0]]));
  p.set(B.ARML, 0.3, 0, 0.5 + Math.abs(tw) * 0.3);
  p.set(B.FOREL, -0.9, 0, 0);
  p.off.set(0, -0.06 - 0.05 * Math.sin(t * Math.PI), kf(t, [[0, 0], [hit1, 0.12], [1, 0.04]]));
  p.set(B.LEGL, -0.45, 0, 0.1);
  p.set(B.SHINL, 0.6, 0, 0);
  p.set(B.LEGR, 0.4, 0, -0.1);
  p.set(B.SHINR, 0.35, 0, 0);
}

function overhead(p: Pose, t: number, hit0: number, hit1: number, twoHand: boolean): void {
  const a = kf(t, [[0, -0.6], [hit0, -3.0], [hit1, -0.9], [1, -0.5]]);
  const lean = kf(t, [[0, 0], [hit0, -0.35], [hit1, 0.55], [1, 0.15]]);
  p.set(B.SPINE, lean * 0.6, 0, 0);
  p.set(B.CHEST, lean * 0.6, 0, 0);
  p.set(B.HEAD, -lean * 0.5, 0, 0);
  p.set(B.ARMR, a, 0, -0.15);
  p.set(B.FORER, kf(t, [[0, -1.2], [hit0, -1.5], [hit1, -0.2], [1, -0.6]]), 0, 0);
  if (twoHand) {
    p.set(B.ARML, a, 0, 0.15);
    p.set(B.FOREL, kf(t, [[0, -1.2], [hit0, -1.5], [hit1, -0.3], [1, -0.6]]), 0, 0);
  } else {
    p.set(B.ARML, 0.5, 0, 0.6);
    p.set(B.FOREL, -0.7, 0, 0);
  }
  p.off.set(0, kf(t, [[0, 0], [hit0, 0.06], [hit1, -0.2], [1, -0.05]]), kf(t, [[0, 0], [hit1, 0.16], [1, 0.05]]));
  p.set(B.LEGL, -0.6, 0, 0.08);
  p.set(B.SHINL, 0.9, 0, 0);
  p.set(B.LEGR, 0.35, 0, -0.08);
  p.set(B.SHINR, 0.6, 0, 0);
}

function spin(p: Pose, t: number, turns: number, low: number): void {
  const a = kf(t, [[0, 0], [0.12, -0.5], [0.8, Math.PI * 2 * turns], [1, Math.PI * 2 * turns]]);
  p.set(B.ROOT, 0, a, 0);
  p.set(B.SPINE, 0.2, 0.3, 0);
  p.set(B.CHEST, 0.1, 0.4, 0);
  p.set(B.ARMR, 0, 0.5, -1.45);
  p.set(B.FORER, -0.1, 0, 0);
  p.set(B.ARML, 0, -0.3, 1.2);
  p.set(B.FOREL, -0.4, 0, 0);
  p.off.set(0, -low * Math.sin(Math.min(1, t * 1.2) * Math.PI), 0);
  p.set(B.LEGL, -0.5, 0, 0.25);
  p.set(B.SHINL, 0.8, 0, 0);
  p.set(B.LEGR, 0.2, 0, -0.25);
  p.set(B.SHINR, 0.5, 0, 0);
}

const ACTIONS: Record<string, ActionDef> = {
  // war fan
  fan1: { bones: ALL, fn: (p, t) => sweep(p, t, -0.7, 1.9, 0.28, 0.5) },
  fan2: { bones: ALL, fn: (p, t) => sweep(p, t, 2.0, -0.8, 0.26, 0.48, 0.25) },
  fan3: {
    bones: ALL,
    fn: (p, t) => {
      // rising diagonal that lifts off the toes
      const a = kf(t, [[0, 0.5], [0.3, 0.9], [0.5, -2.7], [1, -1.6]]);
      p.set(B.ARMR, a, 0.3, -0.35);
      p.set(B.FORER, kf(t, [[0, -0.8], [0.3, -0.6], [0.5, -0.1], [1, -0.6]]), 0, 0);
      p.set(B.SPINE, kf(t, [[0, 0.2], [0.3, 0.45], [0.5, -0.25], [1, 0]]), -0.2, 0);
      p.set(B.CHEST, kf(t, [[0, 0.1], [0.3, 0.3], [0.5, -0.3], [1, 0]]), -0.3, 0);
      p.set(B.ARML, 0.6, 0, 0.7);
      p.set(B.FOREL, -0.6, 0, 0);
      p.off.set(0, kf(t, [[0, -0.1], [0.3, -0.2], [0.55, 0.1], [1, 0]]), 0.1);
      p.set(B.LEGL, -0.3, 0, 0.1);
      p.set(B.SHINL, kf(t, [[0, 0.5], [0.3, 0.9], [0.55, 0.1], [1, 0.3]]), 0, 0);
      p.set(B.LEGR, 0.3, 0, -0.1);
      p.set(B.SHINR, kf(t, [[0, 0.4], [0.3, 0.8], [0.55, 0.1], [1, 0.3]]), 0, 0);
    },
  },
  fan4: { bones: ALL, fn: (p, t) => spin(p, t, 1, 0.14) },
  gust: {
    bones: ALL,
    fn: (p, t) => {
      // draw the fan back across the body, then throw the whole wind forward
      const a = kf(t, [[0, 0.2], [0.3, 0.9], [0.48, -1.75], [1, -1.3]]);
      const tw = kf(t, [[0, 0], [0.3, -0.8], [0.48, 0.5], [1, 0.1]]);
      p.set(B.HIPS, 0, tw * 0.4, 0);
      p.set(B.SPINE, kf(t, [[0, 0], [0.3, -0.2], [0.5, 0.45], [1, 0.1]]), tw * 0.5, 0);
      p.set(B.CHEST, 0.1, tw * 0.6, 0);
      p.set(B.HEAD, -0.15, -tw, 0);
      p.set(B.ARMR, a, kf(t, [[0, 0], [0.3, -0.6], [0.48, 0.25], [1, 0.1]]), -0.5);
      p.set(B.FORER, kf(t, [[0, -1], [0.3, -1.6], [0.48, -0.05], [1, -0.4]]), 0, 0);
      p.set(B.ARML, kf(t, [[0, 0], [0.3, 0.3], [0.48, -1.5], [1, -0.8]]), 0, 0.35);
      p.set(B.FOREL, kf(t, [[0, -0.6], [0.48, -0.2], [1, -0.5]]), 0, 0);
      p.off.set(0, kf(t, [[0, 0], [0.3, -0.16], [0.5, -0.08], [1, 0]]), kf(t, [[0, 0], [0.3, -0.1], [0.5, 0.22], [1, 0.06]]));
      p.set(B.LEGL, -0.7, 0, 0.1);
      p.set(B.SHINL, 0.95, 0, 0);
      p.set(B.LEGR, 0.5, 0, -0.1);
      p.set(B.SHINR, 0.5, 0, 0);
    },
  },
  // glaive
  glaive1: { bones: ALL, fn: (p, t) => { sweep(p, t, -1.0, 2.1, 0.36, 0.58); p.set(B.ARML, -0.9, 0.6, 0.2); p.set(B.FOREL, -1.3, 0, 0); } },
  glaive2: { bones: ALL, fn: (p, t) => { sweep(p, t, 2.2, -1.0, 0.34, 0.56, 0.2); p.set(B.ARML, -0.9, 0.2, 0.3); p.set(B.FOREL, -1.2, 0, 0); } },
  glaive3: { bones: ALL, fn: (p, t) => overhead(p, t, 0.42, 0.6, true) },
  whirl: { bones: ALL, fn: (p, t) => spin(p, t, 2, 0.2) },
  maul1: { bones: ALL, fn: (p, t) => overhead(p, t, 0.5, 0.66, true) },
  maul2: { bones: ALL, fn: (p, t) => { sweep(p, t, -1.2, 2.2, 0.45, 0.66, -0.3); p.set(B.ARML, -1.0, 0.5, 0.2); p.set(B.FOREL, -1.2, 0, 0); } },
  // pirates
  slash1: { bones: UPPER, fn: (p, t) => sweep(p, t, -0.6, 1.7, 0.45, 0.62) },
  slash2: { bones: UPPER, fn: (p, t) => sweep(p, t, 1.8, -0.6, 0.4, 0.6, 0.2) },
  slash3: { bones: UPPER, fn: (p, t) => overhead(p, t, 0.45, 0.62, false) },
  slam: { bones: ALL, fn: (p, t) => overhead(p, t, 0.6, 0.74, true) },
  aim: {
    bones: UPPER,
    fn: (p) => {
      p.set(B.SPINE, 0, -0.5, 0);
      p.set(B.CHEST, 0, -0.5, 0);
      p.set(B.HEAD, 0, 0.9, 0);
      p.set(B.ARMR, -1.45, 0.95, -0.1);
      p.set(B.FORER, -0.1, 0, 0);
      p.set(B.ARML, -1.2, -0.2, 0.3);
      p.set(B.FOREL, -1.0, 0, 0);
    },
  },
  shoot: {
    bones: UPPER,
    fn: (p, t) => {
      const k = kf(t, [[0, 0], [0.12, 1], [1, 0]]);
      p.set(B.SPINE, -0.1 * k, -0.5, 0);
      p.set(B.CHEST, -0.1 * k, -0.5, 0);
      p.set(B.HEAD, 0, 0.9, 0);
      p.set(B.ARMR, -1.45 - 0.5 * k, 0.95, -0.1);
      p.set(B.FORER, -0.1 - 0.4 * k, 0, 0);
      p.set(B.ARML, -1.2, -0.2, 0.3);
      p.set(B.FOREL, -1.0, 0, 0);
    },
  },
  throw: {
    bones: UPPER,
    fn: (p, t) => {
      const a = kf(t, [[0, -0.5], [0.45, -3.3], [0.65, -1.0], [1, -0.4]]);
      p.set(B.SPINE, kf(t, [[0, 0], [0.45, -0.3], [0.65, 0.35], [1, 0]]), 0, 0);
      p.set(B.CHEST, 0, kf(t, [[0, 0], [0.45, -0.5], [0.65, 0.4], [1, 0]]), 0);
      p.set(B.ARMR, a, 0, -0.3);
      p.set(B.FORER, kf(t, [[0, -1], [0.45, -1.9], [0.65, -0.1], [1, -0.5]]), 0, 0);
      p.set(B.ARML, -0.6, 0, 0.5);
      p.set(B.FOREL, -0.5, 0, 0);
    },
  },
  dodge: {
    bones: ALL,
    fn: (p, t) => {
      const k = Math.sin(Math.min(1, t * 1.15) * Math.PI);
      p.set(B.SPINE, 0.75 * k, 0, 0);
      p.set(B.CHEST, 0.35 * k, 0, 0);
      p.set(B.HEAD, -0.6 * k, 0, 0);
      p.set(B.ARML, 0.9 * k, 0, 0.4);
      p.set(B.ARMR, 0.9 * k, 0, -0.4);
      p.set(B.FOREL, -0.6, 0, 0);
      p.set(B.FORER, -0.6, 0, 0);
      p.set(B.LEGL, -1.1 * k, 0, 0.05);
      p.set(B.SHINL, 1.2 * k, 0, 0);
      p.set(B.LEGR, 0.5 * k, 0, -0.05);
      p.set(B.SHINR, 0.9 * k, 0, 0);
      p.off.set(0, -0.3 * k, 0);
    },
  },
  hurt: {
    bones: UPPER,
    fn: (p, t) => {
      const k = kf(t, [[0, 0], [0.2, 1], [1, 0]]);
      p.set(B.SPINE, -0.35 * k, 0.2 * k, 0);
      p.set(B.CHEST, -0.3 * k, 0.3 * k, 0);
      p.set(B.HEAD, 0.4 * k, 0, 0.2 * k);
      p.set(B.ARML, 0.2, 0, 0.9 * k + 0.1);
      p.set(B.ARMR, 0.2, 0, -0.9 * k - 0.1);
      p.set(B.FOREL, -0.8 * k, 0, 0);
      p.set(B.FORER, -0.8 * k, 0, 0);
    },
  },
  interact: {
    bones: UPPER,
    fn: (p, t) => {
      const k = Math.sin(t * Math.PI);
      p.set(B.SPINE, 0.25 * k, 0, 0);
      p.set(B.ARMR, -1.2 * k, 0, -0.1);
      p.set(B.FORER, -0.5 * k, 0, 0);
    },
  },
  cheer: {
    bones: UPPER,
    fn: (p, t) => {
      const k = Math.sin(Math.min(1, t * 1.3) * Math.PI);
      p.set(B.SPINE, -0.2 * k, 0, 0);
      p.set(B.HEAD, -0.3 * k, 0, 0);
      p.set(B.ARML, -0.3 * k, 0, 2.6 * k);
      p.set(B.ARMR, -0.3 * k, 0, -2.6 * k);
      p.set(B.FOREL, -0.3, 0, 0);
      p.set(B.FORER, -0.3, 0, 0);
    },
  },
  wave: {
    bones: [B.ARMR, B.FORER, B.HANDR],
    fn: (p, t) => {
      const k = Math.sin(Math.min(1, t * 1.2) * Math.PI);
      p.set(B.ARMR, 0, 0, -2.5 * k);
      p.set(B.FORER, -0.4 * k, 0, Math.sin(t * 22) * 0.4 * k);
    },
  },
  /** Mounting the board: a hop and a twist. */
  mount: {
    bones: ALL,
    fn: (p, t) => {
      const k = Math.sin(t * Math.PI);
      p.off.set(0, 0.25 * k, 0);
      p.set(B.LEGL, -0.9 * k, 0, 0.2);
      p.set(B.SHINL, 1.3 * k, 0, 0);
      p.set(B.LEGR, -0.6 * k, 0, -0.2);
      p.set(B.SHINR, 1.2 * k, 0, 0);
      p.set(B.ARML, 0, 0, 1.3 * k);
      p.set(B.ARMR, 0, 0, -1.3 * k);
    },
  },
};

export class Humanoid {
  readonly rig: Rig;
  readonly root: Object3D;
  /** Attach points. */
  readonly gripR = new Object3D();
  readonly gripL = new Object3D();
  readonly back = new Object3D();
  readonly hip = new Object3D();
  readonly anim = defaultAnim();
  readonly look: HumanLook;
  private base: Pose;
  private act: Pose;
  private phase = 0;
  private time = Math.random() * 10;
  private actW = 0;
  private lastAction = '';
  private airBlend = 0;
  private moveBlend = 0;
  private modeBlend: Record<HumanMode, number> = { foot: 1, board: 0, dive: 0, glide: 0, sit: 0, dead: 0, pilot: 0 };
  private lastPos = new Vector3();
  private velSmooth = new Vector3();
  private hasScarf: boolean;
  readonly scale: number;

  constructor(look: HumanLook) {
    this.look = look;
    this.rig = new Rig(SPECS, (b, bone) => buildBody(b, bone, look), { cacheKey: 'human:' + JSON.stringify(look) });
    this.root = this.rig.root;
    this.scale = look.height ?? 1;
    this.rig.mesh.scale.setScalar(this.scale);
    this.base = new Pose(N_BONES);
    this.act = new Pose(N_BONES);
    this.hasScarf = look.scarf !== undefined;
    // weapons are modelled with the blade along +Y and held with the blade pointing forward
    const hr = this.rig.bone('handR');
    this.gripR.position.set(0, -0.03, 0.01);
    this.gripR.rotation.set(Math.PI / 2, 0, 0);
    hr.add(this.gripR);
    const hl = this.rig.bone('handL');
    this.gripL.position.set(0, -0.03, 0.01);
    this.gripL.rotation.set(Math.PI / 2, 0, 0);
    hl.add(this.gripL);
    const chest = this.rig.bone('chest');
    this.back.position.set(0, 0.12, -0.17);
    this.back.rotation.set(0, 0, 0.6);
    chest.add(this.back);
    const hips = this.rig.bone('hips');
    this.hip.position.set(0.19, 0.08, -0.02);
    hips.add(this.hip);
  }

  /** Is the current action overlay playing? */
  hasAction(name: string): boolean {
    return name in ACTIONS;
  }

  update(dt: number): void {
    const a = this.anim;
    this.time += dt;
    const t = this.time;
    const p = this.base.clear();

    // blend weights
    for (const k in this.modeBlend) {
      const m = k as HumanMode;
      this.modeBlend[m] = damp(this.modeBlend[m], a.mode === m ? 1 : 0, 12, dt);
    }
    const run = clamp(a.speed / 6.5, 0, 1.25);
    this.moveBlend = damp(this.moveBlend, a.grounded ? smoothstep(0.15, 1.4, a.speed) : 0, 14, dt);
    this.airBlend = damp(this.airBlend, a.grounded ? 0 : 1, a.grounded ? 18 : 9, dt);
    const stride = a.stride;
    this.phase += dt * (3.2 + Math.min(a.speed, 9) * 1.28) * (a.speed > 0.15 ? 1 : 0) / Math.max(0.6, stride);
    const ph = this.phase;
    const s = Math.sin(ph);
    const c = Math.cos(ph);

    // ── idle ──
    const br = Math.sin(t * 1.7);
    p.set(B.SPINE, 0.02 + br * 0.012, 0, 0);
    p.set(B.CHEST, 0.02 + br * 0.02, 0, 0);
    p.set(B.HEAD, -0.03 - br * 0.015, Math.sin(t * 0.37) * 0.12, 0);
    p.set(B.ARML, 0.04, 0, 0.13 + br * 0.012);
    p.set(B.ARMR, 0.04, 0, -0.13 - br * 0.012);
    p.set(B.FOREL, -0.22, 0, 0);
    p.set(B.FORER, -0.22, 0, 0);
    p.set(B.LEGL, -0.03, 0, 0.05);
    p.set(B.LEGR, 0.03, 0, -0.05);
    p.set(B.SHINL, 0.06, 0, 0);
    p.set(B.SHINR, 0.06, 0, 0);
    p.off.set(0, -0.012 + br * 0.006, 0);
    if (a.talking) {
      p.add(B.ARMR, -0.35 + Math.sin(t * 3.1) * 0.18, 0, -0.1);
      p.add(B.FORER, -0.9 + Math.sin(t * 4.3) * 0.25, 0, 0);
      p.add(B.HEAD, Math.sin(t * 2.6) * 0.05, 0, Math.sin(t * 1.9) * 0.05);
    }

    // ── run ──
    const mw = this.moveBlend;
    if (mw > 0.001) {
      const A = lerp(0.32, 1.02, Math.min(1, run)) * stride;
      const q = this.act.clear();
      q.set(B.LEGL, -s * A - 0.08, 0, 0.03);
      q.set(B.LEGR, s * A - 0.08, 0, -0.03);
      q.set(B.SHINL, Math.pow(Math.max(0, c), 0.7) * 1.55 * A + 0.12, 0, 0);
      q.set(B.SHINR, Math.pow(Math.max(0, -c), 0.7) * 1.55 * A + 0.12, 0, 0);
      q.set(B.FOOTL, s * 0.25 * A, 0, 0);
      q.set(B.FOOTR, -s * 0.25 * A, 0, 0);
      q.set(B.ARML, s * A * 0.85, 0, 0.16);
      q.set(B.ARMR, -s * A * 0.85, 0, -0.16);
      q.set(B.FOREL, -0.5 - 0.75 * A + s * 0.2, 0, 0);
      q.set(B.FORER, -0.5 - 0.75 * A - s * 0.2, 0, 0);
      q.set(B.HIPS, 0, -s * 0.12 * A, c * 0.03);
      q.set(B.SPINE, 0.06 + 0.14 * run, s * 0.1 * A, -a.lean * 0.2);
      q.set(B.CHEST, 0.04 + 0.08 * run, s * 0.16 * A, -a.lean * 0.15);
      q.set(B.HEAD, -0.08 * run - 0.04, -s * 0.2 * A, a.lean * 0.1);
      q.off.set(a.lean * 0.03, Math.sin(ph * 2 + 0.6) * 0.045 * A - 0.03 * A, 0);
      p.blend(q, mw);
    }

    // ── air ──
    if (this.airBlend > 0.001) {
      const q = this.act.clear();
      const up = smoothstep(-2, 5, a.vy);
      const fl = Math.sin(t * 11) * 0.06 * (1 - up);
      // falling: arms thrown up and wheeling, knees pumping; never a stiff T
      const wl = Math.sin(t * 8.5) * 0.3 * (1 - up);
      const wr = Math.sin(t * 8.5 + 2.2) * 0.3 * (1 - up);
      const kick = Math.sin(t * 7.5) * 0.28 * (1 - up);
      q.set(B.LEGL, lerp(-0.6 + kick, -0.95, up), 0, 0.12);
      q.set(B.SHINL, lerp(1.0 - kick * 0.8, 1.35, up), 0, 0);
      q.set(B.LEGR, lerp(0.15 - kick, 0.1, up), 0, -0.12);
      q.set(B.SHINR, lerp(0.75 + kick * 0.8, 0.6, up), 0, 0);
      q.set(B.ARML, lerp(-0.55 + wl, -0.5, up), 0, lerp(2.3, 0.8, up) + fl);
      q.set(B.ARMR, lerp(-0.35 + wr, -0.5, up), 0, -lerp(2.15, 0.8, up) - fl);
      q.set(B.FOREL, lerp(-0.95 - wl * 0.6, -0.35, up), 0, 0);
      q.set(B.FORER, lerp(-0.8 - wr * 0.6, -0.35, up), 0, 0);
      q.set(B.SPINE, lerp(-0.08, 0.14, up), 0, 0);
      q.set(B.CHEST, lerp(-0.1, 0.1, up), 0, 0);
      q.set(B.HEAD, lerp(0.2, -0.1, up), 0, 0);
      p.blend(q, this.airBlend * this.modeBlend.foot);
    }

    // ── board: side-on surf stance, weight forward ──
    const bw = this.modeBlend.board;
    if (bw > 0.001) {
      const q = this.act.clear();
      const crouch = 0.18 + Math.max(0, -a.pitch) * 0.1 + Math.abs(a.lean) * 0.08;
      const bob = Math.sin(t * 2.3) * 0.015;
      q.set(B.ROOT, 0, -1.15, 0);
      q.set(B.HIPS, 0, 0, a.lean * 0.28);
      q.set(B.SPINE, 0.12 + a.pitch * 0.18, 0.5, a.lean * 0.2);
      q.set(B.CHEST, 0.08, 0.45, a.lean * 0.14);
      q.set(B.HEAD, -0.12, 0.3, -a.lean * 0.25);
      q.set(B.LEGL, -0.75 - crouch, 0, 0.34);
      q.set(B.SHINL, 1.05 + crouch * 1.8, 0, 0);
      q.set(B.FOOTL, -0.3, 0, -0.2);
      q.set(B.LEGR, -0.35 - crouch * 0.6, 0, -0.36);
      q.set(B.SHINR, 0.75 + crouch * 1.5, 0, 0);
      q.set(B.FOOTR, -0.4, 0, 0.2);
      q.set(B.ARML, -0.3, 0, 1.25 + a.lean * 0.5 + bob);
      q.set(B.ARMR, 0.25, 0, -1.05 + a.lean * 0.5 - bob);
      q.set(B.FOREL, -0.35, 0, 0);
      q.set(B.FORER, -0.5, 0, 0);
      q.off.set(0, -0.2 - crouch * 0.45 + bob, 0);
      p.blend(q, bw);
    }

    // ── dive: arms swept back, the whole body an arrow (root is pitched by the controller) ──
    const dw = this.modeBlend.dive;
    if (dw > 0.001) {
      const q = this.act.clear();
      const fl = Math.sin(t * 17) * 0.035;
      const tuck = clamp(a.pitch, 0, 1); // 1 = head-down stoop
      q.set(B.SPINE, -0.18 + tuck * 0.1, 0, a.lean * 0.25);
      q.set(B.CHEST, -0.2 + tuck * 0.12, 0, a.lean * 0.2);
      q.set(B.HEAD, -0.55 + tuck * 0.2, 0, 0);
      // belly-to-earth: elbows bent and hands forward like a skydiver, knees up; stooping sweeps it all back
      q.set(B.ARML, lerp(-0.7, 0.9, tuck), 0, lerp(1.2, 0.32, tuck) + fl - a.lean * 0.5);
      q.set(B.ARMR, lerp(-0.7, 0.9, tuck), 0, -lerp(1.2, 0.32, tuck) - fl - a.lean * 0.5);
      q.set(B.FOREL, lerp(-1.35, -0.1, tuck), 0, 0);
      q.set(B.FORER, lerp(-1.35, -0.1, tuck), 0, 0);
      q.set(B.LEGL, lerp(0.3, 0.12, tuck), 0, lerp(0.4, 0.06, tuck) + fl);
      q.set(B.LEGR, lerp(0.3, 0.12, tuck), 0, -lerp(0.4, 0.06, tuck) - fl);
      q.set(B.SHINL, lerp(1.15, 0.15, tuck) + fl, 0, 0);
      q.set(B.SHINR, lerp(1.15, 0.15, tuck) - fl, 0, 0);
      q.set(B.FOOTL, 0.7, 0, 0);
      q.set(B.FOOTR, 0.7, 0, 0);
      p.blend(q, dw);
    }

    // ── glide: hanging from a kite bar ──
    const gw = this.modeBlend.glide;
    if (gw > 0.001) {
      const q = this.act.clear();
      const sw = Math.sin(t * 2.1) * 0.12;
      q.set(B.ARML, -2.9, 0, 0.25);
      q.set(B.ARMR, -2.9, 0, -0.25);
      q.set(B.FOREL, -0.2, 0, 0);
      q.set(B.FORER, -0.2, 0, 0);
      q.set(B.SPINE, 0.15, 0, a.lean * 0.3);
      q.set(B.LEGL, 0.35 + sw, 0, 0.08);
      q.set(B.LEGR, 0.15 - sw, 0, -0.08);
      q.set(B.SHINL, 0.7, 0, 0);
      q.set(B.SHINR, 0.4, 0, 0);
      q.set(B.HEAD, -0.3, 0, 0);
      p.blend(q, gw);
    }

    // ── sit / pilot: on a bench, hands on the tiller ──
    const sw2 = this.modeBlend.sit + this.modeBlend.pilot;
    if (sw2 > 0.001) {
      const q = this.act.clear();
      const pilot = this.modeBlend.pilot > this.modeBlend.sit;
      q.set(B.LEGL, -1.45, 0, 0.12);
      q.set(B.LEGR, -1.45, 0, -0.12);
      q.set(B.SHINL, 1.4, 0, 0);
      q.set(B.SHINR, 1.4, 0, 0);
      q.set(B.SPINE, 0.05, 0, -a.lean * 0.2);
      q.set(B.ARML, pilot ? -1.0 : -0.3, 0, 0.2 - a.lean * 0.3);
      q.set(B.ARMR, pilot ? -1.0 : -0.3, 0, -0.2 - a.lean * 0.3);
      q.set(B.FOREL, pilot ? -0.6 : -1.0, 0, 0);
      q.set(B.FORER, pilot ? -0.6 : -1.0, 0, 0);
      q.off.set(0, -0.42, 0);
      p.blend(q, Math.min(1, sw2));
    }

    // ── dead: crumpled ──
    const xw = this.modeBlend.dead;
    if (xw > 0.001) {
      const q = this.act.clear();
      q.set(B.ROOT, -1.45, 0, 0.15);
      q.set(B.ARML, 0.3, 0, 1.3);
      q.set(B.ARMR, -0.2, 0, -1.0);
      q.set(B.LEGL, 0.2, 0, 0.25);
      q.set(B.SHINL, 0.5, 0, 0);
      q.set(B.HEAD, 0.3, 0.5, 0);
      q.off.set(0, -0.78, 0);
      p.blend(q, xw);
    }

    // weapon held ready
    if (a.guard > 0.01 && bw < 0.5 && dw < 0.5) {
      const g = a.guard * (1 - this.airBlend * 0.6);
      p.rot[B.ARMR * 3] += (-0.55 - p.rot[B.ARMR * 3]) * g * 0.8;
      p.rot[B.ARMR * 3 + 2] += (-0.32 - p.rot[B.ARMR * 3 + 2]) * g * 0.8;
      p.rot[B.FORER * 3] += (-1.25 - p.rot[B.FORER * 3]) * g * 0.8;
    }

    // ── action overlay ──
    const def = ACTIONS[a.action];
    if (def) {
      this.lastAction = a.action;
      this.actW = damp(this.actW, 1, 30, dt);
    } else {
      this.actW = damp(this.actW, 0, 11, dt);
    }
    const ld = ACTIONS[this.lastAction];
    if (ld && this.actW > 0.002) {
      const q = this.act.clear();
      ld.fn(q, def ? clamp(a.actionT, 0, 1) : 1);
      const moving = this.moveBlend > 0.5 && ld.bones.length > 12 && a.action !== 'dodge' && a.action !== 'fan4' && a.action !== 'whirl';
      // keep the legs running under a swing when the player attacks on the move
      p.blendBones(q, this.actW, moving ? UPPER : ld.bones);
      if (ld.bones.length > 12) {
        p.rot[B.ROOT * 3 + 1] += (q.rot[B.ROOT * 3 + 1] - p.rot[B.ROOT * 3 + 1]) * this.actW;
        p.rot[B.HIPS * 3 + 1] += (q.rot[B.HIPS * 3 + 1] - p.rot[B.HIPS * 3 + 1]) * this.actW;
        if (!moving) p.off.lerp(q.off, this.actW);
      }
    }

    // flinch
    if (a.hurt < 0.3) {
      const k = Math.sin((a.hurt / 0.3) * Math.PI) * 0.5;
      p.add(B.SPINE, -0.3 * k, 0.15 * k, 0);
      p.add(B.HEAD, 0.35 * k, 0, 0.15 * k);
    }
    // head look
    p.add(B.HEAD, -a.lookPitch * 0.6, a.lookYaw, 0);
    p.add(B.CHEST, -a.lookPitch * 0.2, 0, 0);

    // ── cloth: the wind is always visible ──
    this.root.getWorldPosition(_wp);
    _vel.copy(_wp).sub(this.lastPos).multiplyScalar(1 / Math.max(dt, 1e-3));
    this.lastPos.copy(_wp);
    if (_vel.lengthSq() > 3600) _vel.set(0, 0, 0); // teleport
    this.velSmooth.lerp(_vel, 1 - Math.exp(-8 * dt));
    const sp = Math.min(1.6, this.velSmooth.length() / 9);
    const wind = a.wind + sp;
    const fl1 = Math.sin(t * (5 + wind * 5)) * (0.1 + wind * 0.18);
    const fl2 = Math.sin(t * (7.3 + wind * 6) + 1.3) * (0.14 + wind * 0.24);
    const fl3 = Math.sin(t * (9.1 + wind * 7) + 2.1) * (0.18 + wind * 0.3);
    // droop when still, stream out level when moving; rise when falling
    const droop = lerp(0.95, 0.06, clamp(wind * 0.75, 0, 1));
    const lift = clamp(-this.velSmooth.y / 18, -0.6, 1.3);
    const side = Math.sin(t * 2.2) * 0.25 * wind;
    if (this.hasScarf) {
      p.set(B.SC1, -droop * 0.75 + lift * 0.7 + fl1 * 0.5, side + fl1, 0);
      p.set(B.SC2, -droop * 0.5 + lift * 0.3 + fl2 * 0.6, fl2, 0);
      p.set(B.SC3, -droop * 0.3 + fl3 * 0.6, fl3, 0);
    }
    p.set(B.CP1, 0.12 + clamp(wind, 0, 1.3) * 0.7 + lift * 0.5 + fl1 * 0.25, side * 0.3, 0);
    p.set(B.CP2, clamp(wind, 0, 1.3) * 0.35 + fl2 * 0.35, 0, 0);
    p.set(B.HAIR, fl1 * 0.4 - clamp(wind, 0, 1) * 0.3, fl2 * 0.5, 0);

    p.apply(this.rig, B.HIPS);
  }
}
const _wp = new Vector3();
const _vel = new Vector3();

// ───────────── the cast ─────────────

export const HERO_LOOK: HumanLook = {
  skin: 0xf6c9a4,
  hair: 0x7a4a34,
  hairStyle: 'short',
  top: 0x2f8a96,
  trim: 0xf6dc8a,
  pants: 0x8a6650,
  boots: 0x5e3c2c,
  scarf: 0xe8503c,
  hat: 'aviator',
  hatColor: 0x9a6240,
  goggles: true,
  gloves: 0x8a5438,
  bandolier: 0x6e4630,
};
