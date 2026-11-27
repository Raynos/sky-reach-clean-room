/**
 * The top of the sky: the Cinder Gull (a pirate sky ship fought from the
 * rigging down to the hold), the Ember Wake that lets you drop onto her,
 * the Stormwall, the Gale Road and the Storm Crown itself.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3 } from 'three';
import { GLSL_NOISE, GLSL_UNIFORMS, withShared } from '../render/shared';
import { C, type Kit } from './kit';
import { gullPath } from './layout';
import { softLights } from './skyways';
import { chimeNode } from './zoneDeep';
import { TAU, V, type Zone } from './zone';

const _p = new Vector3();
const _q = new Vector3();

export function buildCrown(z: Zone): void {
  cinderGull(z);
  stormCrown(z);
  stormwall(z);
}

// ───────────────────────── the Cinder Gull ─────────────────────────

const HULL: [number, number] = [0x4c3246, 0x9a5c50];
const PLANK: [number, number] = [0x8e6048, 0xc09068];
const EMBER = { color: [0xff6a2a, 0xffc060] as [number, number], kind: 4 as const, emissive: 1.8 };
const SAIL = { color: [0xc83c28, 0xffa040] as [number, number], kind: 3 as const, sway: 0.35, sss: 0.9, ao: [0.8, 1] as [number, number] };

/** Deck heights, stern to bow. */
const HOLD_Y = -11;
const GUN_Y = -5.5;
const MAIN_Y = 0;
const RIG_Y = 13;

/** Hull half-width along the ship (bow at +z). */
const HW_Z = [-72, -62, -30, -24, 30, 42, 54];
const HW_W = [8, 13.4, 13.4, 9.8, 9.8, 6, 0.6];
function halfW(zz: number): number {
  let i = 0;
  while (i < HW_Z.length - 2 && zz > HW_Z[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (zz - HW_Z[i]) / (HW_Z[i + 1] - HW_Z[i])));
  return HW_W[i] + (HW_W[i + 1] - HW_W[i]) * t;
}
/** Top of the hull's side (the gunwale) along the ship. */
function sheer(zz: number): number {
  const deck = zz < -30 ? HOLD_Y : zz < -8 ? GUN_Y : MAIN_Y;
  const lift = zz > 30 ? ((zz - 30) / 24) ** 2 * 5 : 0;
  // the sides step down with the decks, each step eased over a few metres
  const e = (a: number, b: number, at: number) => a + (b - a) * Math.min(1, Math.max(0, (zz - at + 2) / 4));
  const y = zz < -19 ? e(HOLD_Y, GUN_Y, -30) : e(GUN_Y, MAIN_Y, -8);
  void deck;
  return y + 1.25 + lift;
}
function hullLoft(rings: number, seg: number): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const zz = -72 + (126 * i) / rings;
    const w = halfW(zz);
    const top = sheer(zz);
    const t = (zz + 72) / 126;
    // keel line: deep amidships, sweeping up to the prow
    const keel = -21 + Math.max(0, t - 0.62) ** 2 * 90 + Math.max(0, 0.12 - t) ** 2 * 300;
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI;
      const sx = -Math.cos(a);
      const sy = Math.sin(a);
      // a full round belly with a little tumblehome near the rail
      const bulge = 1 + 0.12 * Math.sin(a * 2) * Math.sign(-sx) * 0 + 0.1 * Math.sin(a) * (1 - Math.abs(sx));
      pos.push(sx * w * bulge * (0.9 + 0.1 * Math.abs(sx)), top - (top - keel) * Math.pow(sy, 0.75), zz);
    }
  }
  const row = seg + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * row + j;
      idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  // stern plate
  const n0 = pos.length / 3;
  pos.push(0, sheer(-72) - 3, -72.2);
  for (let j = 0; j < seg; j++) idx.push(n0, j + 1, j);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A bulwark along one straight run of the side, both sides of the ship. */
function rails(k: Kit, z0: number, z1: number, y: number, h = 1.15): void {
  for (const s of [-1, 1]) {
    const x0 = s * (halfW(z0) - 0.35);
    const x1 = s * (halfW(z1) - 0.35);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    k.b.push().translate((x0 + x1) / 2, y, (z0 + z1) / 2).rotateY(yaw);
    k.b.box(0.5, h, len, { color: HULL, ao: [0.7, 1] }, 0, h / 2, 0);
    k.b.box(0.7, 0.16, len, { color: [0xb07850, 0xd8a070] }, 0, h + 0.04, 0);
    k.b.box(0.12, 0.14, len * 0.98, EMBER, -s * 0.26, h * 0.55, 0);
    k.b.pop();
    k.walk.push().translate((x0 + x1) / 2, y, (z0 + z1) / 2).rotateY(yaw);
    k.walk.box(0.5, h, len, { color: 0 }, 0, h / 2, 0);
    k.walk.pop();
  }
}

/** A plank floor with its collider. */
function floor(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const w = x1 - x0;
  const d = z1 - z0;
  k.b.box(w, 0.5, d, { color: PLANK, ao: 0.95, jitter: 0.05 }, (x0 + x1) / 2, y - 0.25, (z0 + z1) / 2);
  // seams
  for (let x = x0 + 1.2; x < x1; x += 1.2) k.b.box(0.05, 0.02, d, { color: 0x6a4838 }, x, y + 0.005, (z0 + z1) / 2);
  k.walk.box(w, 1, d, { color: 0 }, (x0 + x1) / 2, y - 0.5, (z0 + z1) / 2);
}

/** A ramp of planks from (y0 at z0) to (y1 at z1), centred on x. */
function ramp(k: Kit, x: number, w: number, z0: number, y0: number, z1: number, y1: number): void {
  const len = Math.hypot(z1 - z0, y1 - y0);
  const pitch = -Math.atan2(y1 - y0, z1 - z0);
  for (const bb of [k.b, k.walk]) {
    bb.push().translate(x, (y0 + y1) / 2, (z0 + z1) / 2).rotateX(pitch);
    if (bb === k.b) {
      bb.box(w, 0.3, len, { color: PLANK, ao: 0.9, jitter: 0.06 }, 0, -0.15, 0);
      const n = Math.floor(len / 0.9);
      for (let i = 0; i < n; i++) bb.box(w, 0.07, 0.14, { color: 0x6a4838 }, 0, 0.03, -len / 2 + (i + 0.5) * (len / n));
      for (const s of [-1, 1]) bb.box(0.14, 0.9, len, { color: [0x7a5040, 0xb07850] }, s * (w / 2 + 0.07), 0.3, 0);
    } else {
      bb.box(w, 0.6, len, { color: 0 }, 0, -0.3, 0);
    }
    bb.pop();
  }
}

function mast(k: Kit, x: number, zz: number, y: number, h: number, sails: number, w: number): void {
  const b = k.b;
  b.cyl(0.36, 0.6, h, 8, { color: [0x6a4434, 0xa87850], ao: [0.7, 1] }, x, y, zz);
  b.cone(0.5, 1.2, 6, { color: C.brass, kind: 7 }, x, y + h, zz);
  k.solid(x, y + 2.5, zz, 0.55, 2.6, 0.55);
  for (let i = 0; i < sails; i++) {
    const sy = y + h - 3 - i * (w * 0.62);
    const sw = w * (1 - i * 0.12);
    b.box(sw * 2 + 0.8, 0.26, 0.26, { color: [0x6a4434, 0xa87850] }, x, sy, zz + 0.4);
    // the sail billows forward; cut into strips so the wind can work it
    const n = 6;
    const dropH = w * 0.54;
    for (let c = 0; c < n; c++) {
      for (let r = 0; r < 3; r++) {
        const u0 = c / n;
        const u1 = (c + 1) / n;
        const v0 = r / 3;
        const v1 = (r + 1) / 3;
        const P = (u: number, v: number) => V(x + (u - 0.5) * 2 * sw * (1 - v * 0.08), sy - v * dropH, zz + 0.5 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.8 + 0.3) * sw * 0.32);
        k.cloth.quad(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), SAIL, true);
      }
    }
    // ember trim along the foot of the sail
    b.box(sw * 1.7, 0.1, 0.1, EMBER, x, sy - dropH, zz + 0.56);
  }
  // crow's lantern
  k.lantern(x + 0.6, y + h - 1, zz, 1.6, C.glowWarm);
}

function cannon(k: Kit, x: number, y: number, zz: number, side: number): void {
  const b = k.b;
  b.push().translate(x, y, zz).rotateY(side > 0 ? Math.PI / 2 : -Math.PI / 2);
  b.box(1.0, 0.5, 1.6, { color: [0x6a4434, 0x9a6c4c] }, 0, 0.35, 0);
  for (const s of [-1, 1]) for (const e of [-0.5, 0.5]) b.cyl(0.26, 0.26, 0.14, 8, { color: 0x5a3c30 }, s * 0.56, 0.26, e).rotateZ(0);
  b.push().translate(0, 0.78, 0.2).rotateX(Math.PI / 2 - 0.08);
  b.cyl(0.2, 0.3, 2.3, 8, { color: [0x8a6a5a, 0xc8a078], kind: 7 });
  b.pop();
  b.torus(0.24, 0.05, 5, 10, EMBER, 0, 0.86, 1.3);
  b.pop();
  k.solid(x, y + 0.5, zz, 0.8, 0.6, 0.8);
}

function cinderGull(z: Zone): void {
  const { node, plat } = z.mover('cinder_gull', (k) => {
    const b = k.b;
    // ── the hull ──
    b.add(hullLoft(30, 12), { color: HULL, ao: [0.6, 1], jitter: 0.04 });
    k.walk.reset().add(hullLoft(12, 6), { color: 0 });
    // wales: long ember-lit strakes down each side, and lit ports
    for (const s of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const z0 = -68 + i * 5.8;
        const z1 = z0 + 5.8;
        const p0 = V(s * (halfW(z0) + 0.12), sheer(z0) - 1.9, z0);
        const p1 = V(s * (halfW(z1) + 0.12), sheer(z1) - 1.9, z1);
        b.beam(p0, p1, 0.5, { color: [0xb07850, 0xe0a870] }, 0.34);
        if (i > 1 && i < 17) {
          const zc = z0 + 2.9;
          const yy = sheer(zc) - 4.6;
          b.box(0.3, 1.0, 1.3, { color: [0xff9a3a, 0xffe0a0], kind: 4, emissive: 2.2 }, s * (halfW(zc) * 0.985), yy, zc);
          b.box(0.36, 1.3, 0.16, { color: 0x6a4434 }, s * (halfW(zc) * 0.99), yy, zc);
        }
      }
    }
    // keel fin and the cinder-pods that hold her up
    b.box(0.8, 5, 70, { color: HULL }, 0, -23, -8);
    for (const zz of [-44, -8, 26]) {
      for (const s of [-1, 1]) {
        b.push().translate(s * (halfW(zz) + 4.2), -15, zz);
        b.blob(2.4, 2.4, 5, 2, { color: [0x7a4a48, 0xb87858], ao: [0.7, 1] });
        b.cyl(1.9, 1.9, 0.5, 12, EMBER, 0, -0.2, -4.6).rotateX(0);
        b.torus(2.45, 0.2, 5, 16, EMBER, 0, 0, 0);
        b.pop();
        b.beam(V(s * (halfW(zz) - 0.5), -13, zz), V(s * (halfW(zz) + 3), -14.6, zz), 0.7, { color: [0x6a4434, 0xa87850] });
      }
    }

    // ── decks ──
    floor(k, -13, 13, -62, -30, HOLD_Y);
    floor(k, -9.5, 9.5, -30, -8, GUN_Y);
    floor(k, -9.5, 9.5, -8, 44, MAIN_Y);
    // risers where one deck drops to the next
    b.box(19, 5.5, 0.5, { color: HULL, jitter: 0.04 }, 0, GUN_Y + 2.75, -8.2);
    b.box(26.5, 5.5, 0.5, { color: HULL, jitter: 0.04 }, 0, HOLD_Y + 2.75, -30.2);
    k.walk.box(19, 5.5, 0.5, { color: 0 }, 0, GUN_Y + 2.75, -8.2).box(26.5, 5.5, 0.5, { color: 0 }, 0, HOLD_Y + 2.75, -30.2);
    // stairs down, deck to deck
    ramp(k, 0, 4.6, -8, MAIN_Y, -15.5, GUN_Y);
    ramp(k, 0, 4.6, -30, GUN_Y, -37.5, HOLD_Y);
    // bulwarks
    rails(k, -62, -30, HOLD_Y, 2.6);
    rails(k, -30, -24, GUN_Y);
    rails(k, -24, -8, GUN_Y);
    rails(k, -8, 30, MAIN_Y);
    rails(k, 30, 42, MAIN_Y);
    rails(k, 42, 53, MAIN_Y);
    // step-walls where the hold is wider than the gun deck
    for (const s of [-1, 1]) {
      b.box(3.6, 6.4, 0.5, { color: HULL }, s * 11.4, HOLD_Y + 3.2, -30.2);
      k.walk.box(3.6, 6.4, 0.5, { color: 0 }, s * 11.4, HOLD_Y + 3.2, -30.2);
    }

    // ── the stern castle: Grask's forge and the captain's lanterns ──
    b.box(22, 15, 10, { color: HULL, ao: [0.7, 1], jitter: 0.04 }, 0, HOLD_Y + 7.5, -67);
    k.walk.box(22, 15, 10, { color: 0 }, 0, HOLD_Y + 7.5, -67);
    b.box(23.4, 0.6, 11.4, { color: PLANK }, 0, HOLD_Y + 15.2, -67);
    for (let i = -3; i <= 3; i++) {
      b.box(1.5, 2.2, 0.3, { color: [0xff9a3a, 0xffe8a8], kind: 4, emissive: 2.4 }, i * 2.8, HOLD_Y + 9.5, -61.9);
      b.box(1.9, 2.6, 0.2, { color: 0x6a4434 }, i * 2.8, HOLD_Y + 9.5, -61.95);
      b.box(1.5, 2.2, 0.3, { color: [0xff9a3a, 0xffe8a8], kind: 4, emissive: 2.4 }, i * 2.8, HOLD_Y + 6, -72.1);
    }
    // the forge mouth, glowing behind where the bosun stands
    b.box(6, 4.4, 0.6, { color: [0xff5a1a, 0xffc060], kind: 4, emissive: 2.6 }, 0, HOLD_Y + 2.4, -61.8);
    b.box(7.2, 5.4, 0.5, { color: [0x5a3c40, 0x8a5a50] }, 0, HOLD_Y + 2.7, -61.95);
    for (let i = -2; i <= 2; i++) b.box(0.3, 4.4, 0.3, { color: 0x5a3c40 }, i * 1.2, HOLD_Y + 2.4, -61.4);
    b.cyl(1.2, 1.5, 9, 8, { color: [0x6a4a48, 0x9a6a58] }, 6, HOLD_Y + 15, -67).cyl(1.5, 1.2, 0.8, 8, { color: 0x5a3c40 }, 6, HOLD_Y + 24, -67);
    // stern lanterns, big as a man
    for (const s of [-1, 0, 1]) {
      b.cyl(0.08, 0.08, 2.4, 5, { color: C.iron }, s * 8, HOLD_Y + 15.4, -71.6);
      b.cyl(0.7, 0.9, 1.6, 8, { color: [0xff9a3a, 0xffe8a8], kind: 4, emissive: 2.8 }, s * 8, HOLD_Y + 17.8, -71.6);
      b.cone(1.0, 0.9, 8, { color: C.brass, kind: 7 }, s * 8, HOLD_Y + 19.4, -71.6);
    }

    // ── masts, sails, and the kite deck slung between the foremasts ──
    mast(k, 0, 6, MAIN_Y, 34, 3, 12);
    mast(k, 0, -22.5, GUN_Y, 30, 2, 10.5);
    for (const s of [-1, 1]) {
      b.cyl(0.4, 0.6, 24, 8, { color: [0x6a4434, 0xa87850], ao: [0.7, 1] }, s * 8.2, MAIN_Y, 27);
      b.cone(0.5, 1.2, 6, { color: C.brass, kind: 7 }, s * 8.2, MAIN_Y + 24, 27);
      k.solid(s * 8.2, MAIN_Y + 2.5, 27, 0.6, 2.6, 0.6);
      k.lantern(s * 8.2 - s * 0.7, RIG_Y + 9, 27, 1.6, C.glowWarm);
    }
    // a sail between the two foremasts, above the kite deck
    b.box(17, 0.26, 0.26, { color: [0x6a4434, 0xa87850] }, 0, MAIN_Y + 22.5, 27.4);
    for (let c = 0; c < 6; c++) {
      for (let r = 0; r < 2; r++) {
        const P = (u: number, v: number) => V((u - 0.5) * 15.6, MAIN_Y + 22.3 - v * 5.4, 27.5 + Math.sin(u * Math.PI) * Math.sin(v * 2.2 + 0.3) * 2.2);
        k.cloth.quad(P(c / 6, r / 2), P((c + 1) / 6, r / 2), P((c + 1) / 6, (r + 1) / 2), P(c / 6, (r + 1) / 2), SAIL, true);
      }
    }
    floor(k, -7.4, 7.4, 20, 34, RIG_Y);
    for (const s of [-1, 1]) {
      b.box(0.3, 0.9, 14, { color: [0x7a5040, 0xb07850] }, s * 7.4, RIG_Y + 0.45, 27);
      k.walk.box(0.3, 0.9, 14, { color: 0 }, s * 7.4, RIG_Y + 0.45, 27);
    }
    b.box(14.8, 0.9, 0.3, { color: [0x7a5040, 0xb07850] }, 0, RIG_Y + 0.45, 34);
    k.walk.box(14.8, 0.9, 0.3, { color: 0 }, 0, RIG_Y + 0.45, 34);
    // braces under it, and rope nets down to the rails
    for (const s of [-1, 1]) {
      b.beam(V(s * 7, RIG_Y - 0.5, 21), V(s * 8.2, RIG_Y - 5, 27), 0.3, { color: [0x6a4434, 0xa87850] });
      b.beam(V(s * 7, RIG_Y - 0.5, 33), V(s * 8.2, RIG_Y - 5, 27), 0.3, { color: [0x6a4434, 0xa87850] });
      for (let i = 0; i < 7; i++) b.beam(V(s * 7.4, RIG_Y, 21 + i * 2.1), V(s * 9.4, MAIN_Y + 1.2, 19 + i * 2.6), 0.06, { color: C.rope });
      for (let i = 1; i < 6; i++) b.beam(V(s * (7.4 + i * 0.33), RIG_Y - i * 2, 20.5), V(s * (7.4 + i * 0.33), RIG_Y - i * 2, 34.5), 0.05, { color: C.rope });
    }
    // two gangways down from the kite deck to the main deck, one each side
    ramp(k, -5.2, 2.4, 20, RIG_Y, -3, MAIN_Y);
    ramp(k, 5.2, 2.4, 20, RIG_Y, -3, MAIN_Y);

    // ── the prow: a gull's skull in brass, lit from within ──
    b.push().translate(0, sheer(54) + 0.6, 55).rotateX(-0.35);
    b.blob(1.8, 1.6, 3.4, 2, { color: [0xd89a3a, 0xffe090], kind: 7 });
    b.cone(0.7, 5.2, 6, { color: [0xe0b050, 0xfff0b0], kind: 7 }, 0, 0, 2.8).rotateX(0);
    for (const s of [-1, 1]) b.sphere(0.5, 8, 6, { color: [0xff7a2a, 0xffe0a0], kind: 4, emissive: 3 }, s * 1.1, 0.6, 1.6);
    b.pop();
    b.beam(V(0, sheer(52), 52), V(0, sheer(52) + 5, 66), 0.36, { color: [0x6a4434, 0xa87850] });

    // ── things on the decks ──
    for (const s of [-1, 1]) {
      for (const zz of [-26, -21.5, -17, -12.5]) cannon(k, s * 7.8, GUN_Y, zz, s);
      for (const zz of [14, 36]) cannon(k, s * 7.8, MAIN_Y, zz, s);
    }
    k.at(-6.4, MAIN_Y, 40, 0.4).crate(1).crate(0.8, 1.1, 0, 0.3, 0.3).barrel(-0.4, 0, 1.2);
    k.at(6.2, MAIN_Y, -5.6, 1.2).barrel().barrel(0.9, 0, 0.2, 0.85).crate(0.7, 0.2, 0, -1.0, 0.5);
    k.at(-7.2, GUN_Y, -9.6, 0).barrel().barrel(0.85, 0, 0.3).barrel(0.4, 0.95, 0.15, 0.8);
    k.at(10.4, HOLD_Y, -33, 0.3).crate(1.3).crate(1.0, 1.4, 0, 0.2, 0.5).crate(0.9, 0.3, 1.3, 0.3, 0.2).sack(-1.2, 0, 0.6, 1.2);
    k.at(-10.4, HOLD_Y, -34, -0.4).crate(1.2).crate(1.0, -1.3, 0, 0.5, 0.2).barrel(0.3, 0, 1.4).barrel(1.2, 0, 1.0, 0.9);
    k.at(-10.8, HOLD_Y, -56, 0.8).crate(1.1).crate(0.9, 0.2, 1.1, 0.2, 0.4);
    k.at(0, 0, 0, 0);
    // pennants down the stays
    k.bunting(V(0, MAIN_Y + 34, 6), V(0, GUN_Y + 30, -22.5), 14, 2.4, [C.red, 0x3a2a34, C.mustard]);
    k.bunting(V(0, GUN_Y + 30, -22.5), V(0, HOLD_Y + 24, -67), 12, 2.2, [C.red, 0x3a2a34, C.mustard]);
    k.banner(1.6, MAIN_Y + 33, 6, 3.4, 4.6, C.red, 0x3a2a34);
    // the Chime's plinth by the forge
    b.cyl(1.0, 1.3, 1.0, 10, { color: [0x8a6a5a, 0xc8a078], kind: 7 }, 0, HOLD_Y, -57);
    k.solid(0, HOLD_Y + 0.5, -57, 0.9, 0.5, 0.9);
  }, 'wood');
  node.rotation.order = 'YXZ';

  // forge light spilling over the hold, warm pools under the lanterns
  const glow = softLights(z.h.scene, [
    { pos: V(0, HOLD_Y + 0.12, -52), r: 13, color: 0xff7a2a, power: 0.6 },
    { pos: V(0, GUN_Y + 0.12, -19), r: 9, color: 0xffb060, power: 0.3 },
    { pos: V(0, MAIN_Y + 0.12, 10), r: 11, color: 0xffb060, power: 0.25 },
  ], []);
  if (glow) node.add(glow);

  const sites = z.h.sites;
  sites.set('cinder_gull', V(0, 4, -10), { radius: 70, halfHeight: 40, anchor: node, platform: plat });
  sites.set('gull_rigging', V(0, RIG_Y, 27), { radius: 9, halfHeight: 5, anchor: node, platform: plat });
  sites.set('gull_deck', V(0, MAIN_Y, 8), { radius: 11, halfHeight: 4.5, anchor: node, platform: plat });
  sites.set('gull_gundeck', V(0, GUN_Y, -20), { radius: 9.5, halfHeight: 3.5, anchor: node, platform: plat });
  sites.set('gull_hold', V(0, HOLD_Y, -46), { radius: 12, halfHeight: 5, anchor: node, platform: plat });
  const chime = chimeNode(z, 0xffb060);
  chime.position.set(0, HOLD_Y + 2.2, -57);
  node.add(chime);
  z.spin.push(chime);
  z.questObject('chime_gale', V(0, HOLD_Y + 1, -55), 'Chime of Gales', 'Take', { node: chime, radius: 3.4, anchor: node });

  // ── her patrol, and the Ember Wake above her ──
  const PERIOD = 300;
  const wake: Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    gullPath(i / 24, _p);
    // the river runs a little outside and well above her mastheads
    wake.push(V(_p.x * 1.06, _p.y + 44, (_p.z + 10) * 1.06 - 10));
  }
  z.river('ember_wake', wake, 8, 26, false);
  // a feeder up from the Shrine of Echoes
  const echo = z.isl('shrine_echo').def;
  const e0 = z.rim('shrine_echo', 0, -10, 0.94);
  let join = wake[0];
  for (const w of wake) if (w.distanceToSquared(e0) < join.distanceToSquared(e0)) join = w;
  const ji = wake.indexOf(join);
  const next = wake[(ji + 2) % 24];
  z.river('wake_rise', [V(e0.x - (e0.x - echo.x) * 0.1, e0.y + 1.6, e0.z - (e0.z - echo.z) * 0.1), V(e0.x, e0.y + 4, e0.z), e0.clone().lerp(join, 0.5).add(V(0, 8, 0)), join.clone().add(V(0, -2, 0)), next.clone()], 6.5, 26, false);
  for (const s of [-1, 1]) {
    const gk = z.kit('shrine_echo').at(e0.x, e0.y, e0.z, Math.atan2(join.x - e0.x, join.z - e0.z));
    gk.b.cyl(0.1, 0.16, 6.2, 6, { color: [C.timberDark, C.timber] }, s * 3, -0.3, 0);
    gk.banner(s * 2.4, 5.6, 0, 0.5, 2.4, C.red, C.mustard, 0);
    gk.lantern(s * 3.4, 5.4, 0, 1.3, C.glowWarm);
  }
  z.h.world.addClearing('shrine_echo', e0.x, e0.z, 3.4);

  let shown = false;
  const place = (t: number) => {
    const u = (t / PERIOD + 0.3) % 1;
    gullPath(u, _p);
    gullPath(u + 0.004, _q);
    node.position.set(_p.x, _p.y + Math.sin(t * 0.4) * 0.5 - (shown ? 0 : 3000), _p.z);
    node.rotation.y = Math.atan2(_q.x - _p.x, _q.z - _p.z);
  };
  place(0);
  node.visible = false;
  plat.sync(1 / 60);
  const reveal = () => {
    shown = true;
    node.visible = true;
    z.setWind('ember_wake', true);
    z.setWind('wake_rise', true);
  };
  z.whenUnlocked('cinder_gull', reveal);
  let smoke = 0;
  z.ticks.push((dt, ctx) => {
    place(z.time);
    plat.sync(Math.max(dt, 1e-3));
    if (!shown) return;
    // forge smoke from her stack, cinders off the pods
    smoke -= dt;
    if (smoke <= 0 && ctx.player.pos.distanceToSquared(node.position) < 220 * 220) {
      smoke = 0.5;
      node.localToWorld(_p.set(6, HOLD_Y + 25, -67));
      ctx.fx.poof(_p, 2.2, [0.5, 0.36, 0.42]);
      node.localToWorld(_p.set(0, HOLD_Y + 3, -61));
      ctx.fx.burst(_p, 3, [3, 1.2, 0.3], 3, 0.08, 1.2, -2);
    }
  });
}

// ───────────────────────── the Storm Crown ─────────────────────────

function stormCrown(z: Zone): void {
  const id = 'storm_crown';
  const rng = z.rng;
  const c = z.pt(id, 0, 0);
  // the arena: a ring of shattered storm-pillars, chains between them
  const k = z.put(id, 0, 0, 0, 0);
  const b = k.b;
  // a paved floor of storm-slate, cut with rings of bound wind
  b.cyl(30, 30.6, 0.5, 48, { color: [0x4e4466, 0x7a6c90], kind: 2, ao: [0.6, 1], jitter: 0.06 }, 0, -0.34, 0);
  k.walk.cyl(30, 30.6, 0.5, 24, { color: 0 }, 0, -0.34, 0);
  for (let i = 0; i < 3; i++) b.cyl(29.4 - i * 9, 29.4 - i * 9, 0.03, 48, { color: i % 2 ? [0x5a5074, 0x8478a0] : [0x463c5e, 0x6e6088], kind: 2, jitter: 0.05 }, 0, 0.16 + i * 0.004, 0);
  b.ring(28.5, 0.3, 5, 64, { color: 0x4ad8f0, kind: 4, emissive: 1.0 }, 0, 0.16, 0);
  b.ring(20, 0.18, 5, 52, { color: 0x4ad8f0, kind: 4, emissive: 0.8 }, 0, 0.16, 0);
  b.ring(11, 0.22, 5, 40, { color: 0x4ad8f0, kind: 4, emissive: 0.9 }, 0, 0.16, 0);
  b.ring(3, 0.16, 5, 20, { color: 0x4ad8f0, kind: 4, emissive: 1.0 }, 0, 0.16, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.push().translate(Math.cos(a) * 19.7, 0.17, Math.sin(a) * 19.7).rotateY(-a);
    b.box(17, 0.06, 0.3, { color: 0x4ad8f0, kind: 4, emissive: 0.8 });
    b.pop();
  }
  const tops: Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.16;
    const x = Math.cos(a) * 31.5;
    const zz = Math.sin(a) * 31.5;
    const h = i % 3 === 1 ? rng.range(5, 8) : rng.range(11, 16);
    b.push().translate(x, -0.4, zz).rotateY(-a).rotateZ(rng.range(-0.06, 0.06));
    b.cyl(1.5, 2.3, h, 7, { color: [0x6a5c80, 0xb8a8c0], kind: 2, ao: [0.5, 1], jitter: 0.06 });
    b.box(0.2, h * 0.5, 1.5, { color: 0x6ae8ff, kind: 4, emissive: 1.4 }, -1.75, h * 0.5, 0);
    if (h > 10) b.cyl(2.5, 1.7, 1.1, 7, { color: [0x6a5c80, 0xb8a8c0], kind: 2 }, 0, h, 0);
    b.sphere(0.7, 8, 6, { color: [0x6ae8ff, 0xffffff], kind: 4, emissive: 2.6 }, 0, h + (h > 10 ? 2 : 0.8), 0);
    b.pop();
    k.solid(x, 4, zz, 1.9, 4.5, 1.9, 'stone');
    z.pools.push({ pos: V(c.x + x * 0.9, c.y + 0.3, c.z + zz * 0.9), r: 7, color: 0x6ae8ff, power: 0.3 });
    z.shafts.push({ top: V(c.x + x, c.y + 60, c.z + zz), height: 60 - h, rTop: 0.5, rBot: 1.1, color: 0x6ae8ff, power: 0.5 });
    tops.push(V(c.x + x, c.y + h - 0.6, c.z + zz));
  }
  for (let i = 0; i < 10; i++) {
    // chains sag between the pillars
    const p0 = tops[i];
    const p1 = tops[(i + 1) % 10];
    let prev = p0;
    for (let j = 1; j <= 8; j++) {
      const t = j / 8;
      const p = p0.clone().lerp(p1, t);
      p.y -= Math.sin(t * Math.PI) * 3.2;
      z.kit(id).at(0, 0, 0, 0).b.beam(prev, p, 0.2, { color: [0x8a7a70, 0xc8b098], kind: 7 });
      prev = p;
    }
  }
  // the Windheart: a great bronze bell-heart in a broken cage, on the north dais
  const wk = z.put(id, 0, -33, 0, 0);
  const wb = wk.b;
  wb.cyl(5.4, 6, 1.0, 16, { color: [0x8a7c98, 0xc8b8c4], kind: 2, ao: [0.6, 1] }, 0, -0.3, 0);
  wb.cyl(3.6, 4, 0.6, 14, { color: [0xa090a8, 0xd8c8d0], kind: 2 }, 0, 0.7, 0);
  wk.walk.cyl(5.4, 6, 1.0, 12, { color: 0 }, 0, -0.3, 0).cyl(3.6, 4, 0.6, 10, { color: 0 }, 0, 0.7, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    wb.push().translate(Math.cos(a) * 3.2, 1.2, Math.sin(a) * 3.2).rotateY(-a).rotateZ(-0.16);
    wb.cyl(0.2, 0.34, i === 3 ? 4 : 8.5, 6, { color: [0xc8862f, 0xffd878], kind: 7 });
    wb.pop();
  }
  wb.ring(2.5, 0.22, 6, 20, { color: [0xc8862f, 0xffd878], kind: 7 }, 0, 8.6, 0);
  wb.lathe([[0.01, 2.2], [1.6, 0.4], [1.9, 0.4], [1.5, 1.8], [1.2, 3.4], [0.6, 4.2], [0.01, 4.2]], 14, { color: [0xc8862f, 0xffe090], kind: 7 }, 0, 3.4, 0);
  wb.ring(1.85, 0.12, 6, 24, { color: 0x6ae8ff, kind: 4, emissive: 2.2 }, 0, 3.85, 0);
  wb.sphere(0.5, 8, 6, { color: [0x6ae8ff, 0xffffff], kind: 4, emissive: 3 }, 0, 4.4, 0);
  wk.solid(0, 2.2, 0, 1.6, 1.6, 1.6, 'stone');
  wk.light(0, 5, 0, 5, C.glowCyan);
  const wp = z.pt(id, 0, -33);
  z.questObject('windheart', V(wp.x, wp.y + 1.4, wp.z + 3.2), 'The Windheart', 'Set the Chimes', {
    radius: 4.2,
    onUse: () => {
      const fx = z.ctx?.fx;
      if (!fx) return;
      const p = V(wp.x, wp.y + 5, wp.z);
      fx.pillar(p, [0.6, 2.4, 2.8], 70, 140);
      for (let i = 0; i < 4; i++) fx.ring(p, 1 + i * 2, 18 + i * 12, 1.2 + i * 0.4, [0.6, 2.4, 2.8], 0.6);
    },
  });
  z.pools.push({ pos: V(wp.x, wp.y + 1.4, wp.z), r: 9, color: 0x6ae8ff, power: 0.4 });
  z.site('storm_crown_arena', V(c.x, c.y + 0.1, c.z), 28, 0, 14);
  // where you land, and wake if you fall: the south lip
  z.shrine(id, 0, 33.5, 'storm_crown', 44, Math.PI, 'Storm Crown Shrine');

  // ── the Gale Road: from the Shrine of Gales, round and up through the wall ──
  const g0 = z.rim('shrine_gale', 0, -10, 0.94);
  const land = z.pt(id, 0, 30);
  const pts: Vector3[] = [V(g0.x - 3, g0.y + 1.6, g0.z - 1), V(g0.x + 2, g0.y + 4, g0.z + 1)];
  // one sweeping turn round the Crown, climbing all the way
  // it climbs inside the wall itself, then turns in over the Gull's mastheads and down to the south lip
  const a0 = Math.atan2(g0.z + 10, g0.x);
  const r0 = Math.hypot(g0.x, g0.z + 10);
  let sweep = a0 - Math.PI / 2;
  while (sweep < Math.PI * 2) sweep += Math.PI * 2;
  const N = 16;
  for (let i = 1; i <= N; i++) {
    const t = i / N;
    const a = a0 - t * sweep;
    const up = Math.min(1, t / 0.72);
    const inn = Math.max(0, (t - 0.72) / 0.28);
    const r = r0 + (80 - r0) * Math.min(1, t * 6) + (36 - 80) * inn * inn * (3 - 2 * inn);
    const y = g0.y + 6 + (498 - g0.y - 6) * (up * up * (3 - 2 * up)) - (498 - land.y - 9) * inn * inn;
    pts.push(V(Math.cos(a) * r, y, -10 + Math.sin(a) * r));
  }
  pts.push(V(land.x, land.y + 5, land.z + 6), V(land.x, land.y + 3, land.z - 4));
  z.river('gale_road', pts, 7, 30, false);
  z.site('stormwall', V(g0.x, g0.y + 1, g0.z), 0);
  const gk = z.kit('shrine_gale').at(g0.x - 3.4, g0.y, g0.z - 1.2, Math.atan2(pts[2].x - g0.x, pts[2].z - g0.z));
  z.h.world.addClearing('shrine_gale', g0.x - 3, g0.z - 1, 3.6);
  for (const s of [-1, 1]) {
    gk.b.cyl(0.3, 0.5, 8, 6, { color: [0x8a7c98, 0xd0c0cc], kind: 2 }, s * 3.4, -0.3, 0);
    gk.b.box(0.14, 3, 0.5, { color: 0x6ae8ff, kind: 4, emissive: 1.8 }, s * 3.0, 3.6, 0);
    gk.banner(s * 2.6, 7.2, 0, 0.6, 3, C.glowCyan, 0xfff0d8, 0);
    gk.solid(s * 3.4, 3, 0, 0.4, 3.4, 0.4, 'stone');
  }
  const open = () => z.setWind('gale_road', true);
  z.onBind.push((ctx) => {
    if (ctx.rpg.quests.isComplete('mq09') || ctx.rpg.quests.isActive('mq10')) open();
  });
  z.ticks.push((_dt, ctx) => {
    if ((z.frame & 63) === 0 && (ctx.rpg.quests.isComplete('mq09') || ctx.rpg.quests.isActive('mq10'))) open();
  });
}

// ───────────────────────── the Stormwall ─────────────────────────

const WALL_VERT = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const WALL_FRAG = /* glsl */ `
  ${GLSL_UNIFORMS}
  ${GLSL_NOISE}
  uniform float uThin;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    float a = atan(vWorld.z + 10.0, vWorld.x);
    // great slow rolls of cloud dragged round the Crown
    vec3 q = vec3(cos(a) * 5.5, vWorld.y * 0.045, sin(a) * 5.5);
    float n = fbm3(q + vec3(uTime * 0.03, -uTime * 0.012, 0.0));
    float n2 = fbm3(q * 2.7 - vec3(0.0, uTime * 0.02, uTime * 0.05));
    float cloud = smoothstep(0.28, 0.72, n * 0.65 + n2 * 0.35);
    // soft top and bottom
    float edge = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
    // lightning: brief sheets of light inside the wall
    float cell = floor(a * 2.2 + 3.0);
    float tick = floor(uTime * 1.3 + cell * 3.7);
    float strike = step(0.93, fract(sin(tick * 12.9898 + cell * 78.233) * 43758.5453));
    float flash = strike * pow(max(0.0, 1.0 - fract(uTime * 1.3 + cell * 3.7) * 2.2), 2.0) * smoothstep(0.35, 0.8, n2);
    vec3 dusk = mix(vec3(0.1, 0.055, 0.17), vec3(0.36, 0.2, 0.34), cloud);
    // rain-streaks hanging in the wall
    dusk *= 0.82 + 0.18 * vnoise(vec2(a * 60.0, vWorld.y * 0.05 + uTime * 0.6));
    // the low sun catches the east face
    float sun = max(0.0, cos(a)) * 0.5 + 0.2;
    vec3 col = dusk + vec3(1.0, 0.5, 0.26) * sun * cloud * 0.42 + vec3(0.55, 0.9, 1.0) * flash * 2.4;
    float alpha = edge * mix(0.98, 0.62, uThin) * (0.7 + 0.3 * cloud);
    // when thinned, tears open up in the wall
    alpha *= mix(1.0, smoothstep(0.34, 0.6, n), uThin);
    gl_FragColor = vec4(col, alpha);
  }
`;

function stormwall(z: Zone): void {
  const geo = new CylinderGeometry(76, 80, 96, 64, 6, true);
  const mat = new ShaderMaterial({
    vertexShader: WALL_VERT,
    fragmentShader: WALL_FRAG,
    uniforms: withShared({ uThin: { value: 0 } }),
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const wall = new Mesh(geo, mat);
  wall.position.set(0, 466, -10);
  wall.renderOrder = 1700;
  wall.frustumCulled = false;
  z.h.scene.add(wall);
  // a floor of cloud under it, so nothing shows from below
  const lid = new Mesh(new CylinderGeometry(80, 30, 22, 48, 3, true), mat);
  lid.position.set(0, 408, -10);
  lid.renderOrder = 1700;
  lid.frustumCulled = false;
  z.h.scene.add(lid);
  void AdditiveBlending;
  let thin = 0;
  let want = 0;
  z.whenUnlocked('cinder_gull', () => {
    want = 1;
  });
  z.ticks.push((dt) => {
    thin += (want - thin) * Math.min(1, dt * 0.35);
    mat.uniforms.uThin.value = thin;
    lid.visible = thin < 0.6;
  });
}
