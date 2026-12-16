import { BufferAttribute, BufferGeometry } from 'three';
import { C, type Kit } from '../kit';
import { V } from '../kitewick/craft';
import { hatchFrame } from './louvers';
import { louverRing } from './vent';
import { yardCatch } from './yard';
import type { Zone } from '../zone';

const HULL: [number, number] = [0x4c3246, 0x9a5c50];
const PLANK: [number, number] = [0x8e6048, 0xc09068];
const EMBER = { color: [0xff6a2a, 0xffc060] as [number, number], kind: 4 as const, emissive: 1.8 };
const SAIL = { color: [0xc83c28, 0xffa040] as [number, number], kind: 3 as const, sway: 0.35, sss: 0.9, ao: [0.8, 1] as [number, number] };

/** Deck heights, stern to bow. */
export const HOLD_Y = -11;
export const GUN_Y = -5.5;
export const MAIN_Y = 0;
export const RIG_Y = 13;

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
  const lift = zz > 30 ? ((zz - 30) / 24) ** 2 * 5 : 0;
  // she rises a little toward the stern castle, like every galleon should
  const aft = zz < -30 ? ((-30 - zz) / 42) ** 2 * 2.2 : 0;
  return MAIN_Y + 1.25 + lift + aft;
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

const PLANKS = [0xa88468, 0xb8926f, 0x9a785c, 0xae8866, 0x94705a];
const PLANKS_DARK = [0x8a6450, 0x986e58, 0x7c5844, 0x8e6650, 0x745040];
/** A plank floor with its collider. */
function floor(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, dark = false, thick = 1): void {
  const w = x1 - x0;
  const d = z1 - z0;
  const cz = (z0 + z1) / 2;
  const pal = dark ? PLANKS_DARK : PLANKS;
  k.b.box(w, 0.4, d, { color: [0x5e3a30, 0x7a4e38], ao: 0.95 }, (x0 + x1) / 2, y - 0.24, cz);
  let i = 0;
  for (let x = x0; x < x1 - 0.01; x += 0.7, i++) {
    const pw = Math.min(0.7, x1 - x);
    k.b.box(pw - 0.04, 0.05, d, { color: pal[(i * 7 + 3) % pal.length], jitter: 0.05 }, x + pw / 2, y - 0.025, cz);
  }
  k.walk.box(w, thick, d, { color: 0 }, (x0 + x1) / 2, y - thick / 2, cz);
}

/** A ramp of planks from (y0 at z0) to (y1 at z1), centred on x. */
function ramp(k: Kit, x: number, w: number, z0: number, y0: number, z1: number, y1: number): void {
  // built toward +z, so its top stays its top (run toward -z it turned over: the collider stood 0.6 m proud of the
  // decks, a lip too high to step, and the treads hung underneath)
  if (z1 < z0) return ramp(k, x, w, z1, y1, z0, y0);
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

/**
 * The jump stage each side of the main deck: where it stands along her, how high (just over the
 * gunwale), and how far it runs out over the side.
 */
export const STAGE_Z0 = 10.03;
export const STAGE_Z1 = 12.3;
const STAGE_X0 = 7;
export const STAGE_TOP = MAIN_Y + 1.32;
export const STAGE_OUT = 13.2;

/**
 * The jump stage on side `s`: a gangway up the inside of the bulwark to a staging that runs out
 * over the side. It is how you leave her on a board. (Built as wide as her other gangways: the
 * character controller will not start up a ramp barely wider than she is.)
 */
function jumpStage(k: Kit, s: number): void {
  const b = k.b;
  const wood: [number, number] = [0x7a5040, 0xb07850];
  const zc = (STAGE_Z0 + STAGE_Z1) / 2;
  const d = STAGE_Z1 - STAGE_Z0;
  const xin = s * STAGE_X0;
  const xout = s * STAGE_OUT;
  const len = STAGE_OUT - STAGE_X0;
  // up from the deck, at the pitch of the stairs between her decks
  ramp(k, s * 8.1, 2.2, STAGE_Z0 - 1.8, MAIN_Y, STAGE_Z0, STAGE_TOP);
  // the staging: planks laid athwart, a frame under them, trestle legs inboard
  const n = 6;
  for (let i = 0; i < n; i++) {
    b.box(len, 0.12, d / n - 0.04, { color: PLANKS[(i * 3 + 1) % PLANKS.length], ao: 0.95, jitter: 0.06 }, (xin + xout) / 2, STAGE_TOP - 0.06, STAGE_Z0 + (i + 0.5) * (d / n));
  }
  for (const zz of [STAGE_Z0 + 0.12, STAGE_Z1 - 0.12]) b.box(len, 0.2, 0.2, { color: wood }, (xin + xout) / 2, STAGE_TOP - 0.22, zz);
  for (let x = STAGE_X0 + 0.5; x < STAGE_OUT; x += 1.4) b.box(0.2, 0.16, d, { color: [0x5e3a30, 0x8a5a44] }, s * x, STAGE_TOP - 0.2, zc);
  for (const zz of [STAGE_Z0 + 0.14, STAGE_Z1 - 0.14]) b.box(0.2, STAGE_TOP - 0.3, 0.2, { color: wood, ao: [0.7, 1] }, s * (STAGE_X0 + 0.14), (STAGE_TOP - 0.3) / 2, zz);
  b.box(0.16, 0.22, d + 0.08, { color: [0xd8a23a, 0xffe090], kind: 7 }, s * (STAGE_OUT - 0.04), STAGE_TOP - 0.07, zc);
  k.walk.box(len, 0.3, d, { color: 0 }, (xin + xout) / 2, STAGE_TOP - 0.15, zc);
  // braces from the hull under it; iron stanchions and a rope along its forward edge
  for (const zz of [STAGE_Z0 + 0.3, STAGE_Z1 - 0.3]) {
    b.beam(V(s * 9.9, STAGE_TOP - 2.4, zz), V(s * (STAGE_OUT - 0.7), STAGE_TOP - 0.3, zz), 0.16, { color: wood });
  }
  for (const x of [9.6, 11.3, STAGE_OUT - 0.12]) {
    b.cyl(0.05, 0.07, 1.05, 5, { color: C.iron, kind: 7 }, s * x, STAGE_TOP, STAGE_Z1 - 0.1);
    b.sphere(0.09, 6, 5, { color: [0xd8a23a, 0xffe090], kind: 7 }, s * x, STAGE_TOP + 1.08, STAGE_Z1 - 0.1);
  }
  b.beam(V(s * 9.6, STAGE_TOP + 0.95, STAGE_Z1 - 0.1), V(s * (STAGE_OUT - 0.12), STAGE_TOP + 0.95, STAGE_Z1 - 0.1), 0.05, { color: C.rope });
  // an ember pennant on the outer post so it reads from across the deck
  b.cyl(0.04, 0.05, 1.3, 5, { color: C.iron, kind: 7 }, s * (STAGE_OUT - 0.12), STAGE_TOP + 1.05, STAGE_Z1 - 0.1);
  b.tri(
    V(s * (STAGE_OUT - 0.12), STAGE_TOP + 2.3, STAGE_Z1 - 0.1),
    V(s * (STAGE_OUT - 0.12), STAGE_TOP + 1.7, STAGE_Z1 - 0.1),
    V(s * (STAGE_OUT - 0.12), STAGE_TOP + 2.0, STAGE_Z1 + 1.0),
    { color: [0xff7a2a, 0xffc060], kind: 4, emissive: 1.4 },
    true,
  );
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

/** Iron-banded mast furniture: bands, a crow's nest and shrouds down to the rails. */
function rigging(k: Kit, zz: number, y: number, h: number, railY: number, reach: number): void {
  const b = k.b;
  for (let i = 1; i < 6; i++) b.cyl(0.5 - i * 0.03, 0.52 - i * 0.03, 0.3, 8, { color: [0x5a4450, 0x8a7078], kind: 7 }, 0, y + (h * i) / 6.4, zz);
  b.cyl(0.9, 0.7, 0.9, 8, { color: [0x5e3a30, 0x7a4e38] }, 0, y, zz);
  // crow's nest
  const ny = y + h * 0.74;
  b.cyl(1.9, 1.4, 0.3, 10, { color: [0x6a4434, 0xa87850] }, 0, ny, zz);
  b.cyl(2.0, 1.9, 1.1, 10, { color: [0x7a5040, 0xb07850] }, 0, ny + 0.3, zz, true);
  b.ring(2.0, 0.09, 5, 14, EMBER, 0, ny + 1.4, zz);
  // shrouds: four ropes a side, laddered with ratlines
  for (const s of [-1, 1]) {
    const foot = (j: number) => V(s * reach, railY, zz - 3 + j * 2);
    const head = V(s * 1.2, ny, zz);
    for (let j = 0; j < 4; j++) b.beam(foot(j), head, 0.07, { color: C.rope });
    for (let r = 1; r < 10; r++) {
      const t = r / 10.5;
      const a = foot(0).lerp(head, t);
      const c = foot(3).lerp(head, t);
      b.beam(a, c, 0.045, { color: C.rope });
    }
  }
}

/** A coil of rope lying on the deck. */
function coil(k: Kit, x: number, y: number, zz: number, r = 0.5): void {
  for (let i = 0; i < 3; i++) k.b.ring(r - i * 0.06, 0.07, 5, 12, { color: [0xb89868, 0xe0c090] }, x, y + 0.07 + i * 0.12, zz);
}

/** A pyramid of round shot. */
function shot(k: Kit, x: number, y: number, zz: number): void {
  const p = { color: [0x4a3c48, 0x8a7480] as [number, number], kind: 7 as const };
  for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) k.b.sphere(0.2, 7, 5, p, x + dx, y + 0.2, zz + dz);
  k.b.sphere(0.2, 7, 5, p, x, y + 0.5, zz);
}

/** A grating in the deck with the forge's glow coming up through it. */
function grating(k: Kit, x: number, y: number, zz: number, w: number, d: number): void {
  const b = k.b;
  b.box(w, 0.03, d, { color: [0xd8481a, 0xf07a2a], kind: 4, emissive: 0.7 }, x, y + 0.03, zz);
  for (let i = 0; i <= 6; i++) b.box(0.14, 0.09, d, { color: 0x4a3030 }, x - w / 2 + (i * w) / 6, y + 0.07, zz);
  for (let i = 0; i <= 6; i++) b.box(w, 0.09, 0.14, { color: 0x4a3030 }, x, y + 0.07, zz - d / 2 + (i * d) / 6);
  for (const s of [-1, 1]) {
    b.box(0.3, 0.16, d + 0.5, { color: [0x5e3a30, 0x7a4e38] }, x + (s * (w + 0.3)) / 2, y + 0.08, zz);
    b.box(w + 0.5, 0.16, 0.3, { color: [0x5e3a30, 0x7a4e38] }, x, y + 0.08, zz + (s * (d + 0.3)) / 2);
  }
}

/** A heap of plunder: coin, a chest, a few things that catch the light. */
function plunder(k: Kit, x: number, y: number, zz: number, sc = 1): void {
  const b = k.b;
  const gold = { color: [0xb8700a, 0xffc030] as [number, number], kind: 7 as const, emissive: 0.5, lump: [0.12, 5] as [number, number] };
  b.blob(1.5 * sc, 0.6 * sc, 1.3 * sc, 2, gold, x, y + 0.2 * sc, zz);
  b.blob(0.8 * sc, 0.4 * sc, 0.9 * sc, 2, gold, x + 1.1 * sc, y + 0.12 * sc, zz + 0.5 * sc);
  b.box(0.9 * sc, 0.55 * sc, 0.6 * sc, { color: [0x6a3c30, 0x9a5c40] }, x - 0.3 * sc, y + 0.75 * sc, zz - 0.1 * sc);
  b.box(0.94 * sc, 0.1 * sc, 0.64 * sc, { color: [0xd8a23a, 0xffe090], kind: 7 }, x - 0.3 * sc, y + 1.04 * sc, zz - 0.1 * sc);
  for (let i = 0; i < 5; i++) b.sphere(0.09 * sc, 6, 4, { color: [[0x6ae8ff, 0xff7a9a, 0x8aff8a][i % 3], 0xffffff], kind: 4, emissive: 2.4 }, x + Math.cos(i * 2.3) * 0.9 * sc, y + 0.55 * sc + (i % 2) * 0.12, zz + Math.sin(i * 2.3) * 0.8 * sc);
}

/** Everything that makes her a working pirate ship and not a stage. */
function dressGull(k: Kit): void {
  const b = k.b;
  const wood: [number, number] = [0x6a4434, 0xa87850];
  const dark: [number, number] = [0x5e3a30, 0x7a4e38];
  const wall: [number, number] = [0x4c3246, 0x8a5650];

  // ── the gangways: the main deck carries on aft down both sides, over the guns ──
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 6.4 : -9.5;
    floor(k, x0, x0 + 3.1, -24, -8, MAIN_Y, false, 0.4);
    const x1 = s > 0 ? 6.4 : -13;
    floor(k, x1, x1 + 6.6, -32.5, -24, MAIN_Y, false, 0.4);
    // the gallery round the hold
    const x2 = s > 0 ? 10 : -13;
    floor(k, x2, x2 + 3, -62, -32.5, MAIN_Y, false, 0.4);
    // knees under them, off the wall
    for (let zz = -10; zz >= -60; zz -= 4) {
      const wx = s * (halfW(zz) - 0.7);
      const ix = s * (zz > -24 ? 6.6 : zz > -32.5 ? 6.6 : 10.2);
      b.beam(V(wx, MAIN_Y - 3.2, zz), V(ix, MAIN_Y - 0.5, zz), 0.3, { color: wood });
      b.box(Math.abs(wx - ix), 0.34, 0.34, { color: dark }, (wx + ix) / 2, MAIN_Y - 0.42, zz);
      // a lantern slung under every other knee
      if (((zz / 4) | 0) % 2 === 0) k.lantern(ix + s * 0.5, MAIN_Y - 1.0, zz, 1.5);
    }
    // gallery rail round the hold, with gaps to drop through
    for (const [za, zb] of [[-62, -50], [-46, -36]]) {
      b.box(0.14, 0.12, zb - za, { color: wood }, s * 10.1, MAIN_Y + 1.0, (za + zb) / 2);
      for (let zz = za; zz <= zb; zz += 2) b.box(0.16, 1.0, 0.16, { color: dark }, s * 10.1, MAIN_Y + 0.5, zz);
      k.walk.box(0.2, 1.0, zb - za, { color: 0 }, s * 10.1, MAIN_Y + 0.5, (za + zb) / 2);
    }
    // ribs up the inside of the hull, in the wells
    for (let zz = -60; zz <= -10; zz += 3.2) {
      const y0 = zz < -30 ? HOLD_Y : GUN_Y;
      b.box(0.36, MAIN_Y - y0, 0.5, { color: wall }, s * (halfW(zz) - 0.72), (MAIN_Y + y0) / 2, zz);
    }
    // a second row of ember-lit ports low on the hull, for the hold
    for (let zz = -58; zz <= -34; zz += 6) {
      b.box(0.3, 1.0, 1.3, { color: [0xff9a3a, 0xffe0a0], kind: 4, emissive: 2.2 }, s * (halfW(zz) * 0.975), HOLD_Y + 3, zz);
      b.box(0.3, 1.3, 1.6, { color: [0xff8a30, 0xffd890], kind: 4, emissive: 1.4 }, s * (halfW(zz) - 0.64), HOLD_Y + 3, zz);
      b.box(0.34, 1.6, 0.14, { color: 0x4a3030 }, s * (halfW(zz) - 0.66), HOLD_Y + 3, zz);
    }
  }
  // the bridge across the head of the hold
  floor(k, -6.4, 6.4, -32.5, -30, MAIN_Y, false, 0.4);
  for (const zz of [-30, -32.5]) {
    if (zz === -32.5) {
      b.box(12.8, 0.12, 0.14, { color: wood }, 0, MAIN_Y + 1.0, zz);
      for (let x = -6; x <= 6; x += 2) b.box(0.16, 1.0, 0.16, { color: dark }, x, MAIN_Y + 0.5, zz);
      k.walk.box(12.8, 1.0, 0.2, { color: 0 }, 0, MAIN_Y + 0.5, zz);
    }
  }
  // deck beams over the gun deck: the waist is open to the sky between them
  for (const zz of [-13.5, -18, -27]) {
    b.box(12.8, 0.5, 0.55, { color: dark }, 0, MAIN_Y - 0.25, zz);
    k.walk.box(12.8, 0.5, 0.55, { color: 0 }, 0, MAIN_Y - 0.25, zz);
  }
  for (const s of [-1, 1]) b.box(0.4, 0.4, 8, { color: dark }, s * 3, MAIN_Y - 0.25, -22.5);
  // chains and hooks hanging off the bridge into the hold
  for (const x of [-4.5, 4.5]) {
    for (let i = 0; i < 9; i++) b.box(0.12, 0.3, 0.12, { color: [0x4a3c48, 0x8a7480], kind: 7 }, x, MAIN_Y - 0.6 - i * 0.36, -32);
    b.torus(0.3, 0.06, 5, 10, { color: [0x4a3c48, 0x8a7480], kind: 7 }, x, MAIN_Y - 4.1, -32, Math.PI * 1.3);
  }

  // ── main deck ──
  grating(k, 0, MAIN_Y, 15.5, 4.4, 4.4);
  grating(k, 0, MAIN_Y, 0.2, 3.4, 2.6);
  // capstan forward
  b.cyl(0.9, 1.1, 0.4, 10, { color: dark }, 0, MAIN_Y, 38.5);
  b.cyl(0.6, 0.75, 1.1, 10, { color: wood }, 0, MAIN_Y + 0.4, 38.5);
  b.cyl(0.85, 0.85, 0.3, 10, { color: [0xd8a23a, 0xffe090], kind: 7 }, 0, MAIN_Y + 1.5, 38.5);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.beam(V(Math.cos(a) * 0.5, MAIN_Y + 1.3, 38.5 + Math.sin(a) * 0.5), V(Math.cos(a) * 2.1, MAIN_Y + 1.3, 38.5 + Math.sin(a) * 2.1), 0.12, { color: wood });
  }
  k.solid(0, MAIN_Y + 0.8, 38.5, 0.8, 0.8, 0.8);
  coil(k, 3.2, MAIN_Y, 41, 0.6);
  coil(k, -7.6, MAIN_Y, 22, 0.55);
  coil(k, 7.4, MAIN_Y, 44, 0.5);
  coil(k, -2.6, MAIN_Y, -5.4, 0.55);
  // rail lanterns on short iron posts
  for (const s of [-1, 1]) {
    for (const zz of [-4, 13.6, 24, 38]) {
      const x = s * (halfW(zz) - 0.35);
      b.cyl(0.06, 0.08, 1.9, 5, { color: C.iron, kind: 7 }, x, MAIN_Y + 1.15, zz);
      b.beam(V(x, MAIN_Y + 3.0, zz), V(x - s * 0.7, MAIN_Y + 3.0, zz), 0.07, { color: C.iron, kind: 7 });
      k.lantern(x - s * 0.7, MAIN_Y + 2.8, zz, 1.5);
    }
    // belaying racks with pins by the mast shrouds
    b.box(0.2, 0.9, 3.2, { color: dark }, s * 8.7, MAIN_Y + 0.6, 3.6);
    for (let i = 0; i < 6; i++) b.cyl(0.05, 0.05, 0.5, 5, { color: [0xb89868, 0xe0c090] }, s * 8.7, MAIN_Y + 0.9, 2.3 + i * 0.52);
    shot(k, s * 6.6, MAIN_Y, 15.4);
    shot(k, s * 6.6, MAIN_Y, 37.2);
  }
  rigging(k, 6, MAIN_Y, 34, MAIN_Y + 1.2, 9.2);
  rigging(k, -22.5, GUN_Y, 30, MAIN_Y + 1.2, 9.2);
  // the black flag
  k.banner(-1.8, MAIN_Y + 31.5, 6, 3.6, 2.6, 0x3a2a34, C.red);
  // more cargo lashed down
  k.at(7, MAIN_Y, 30.5, 0.2).crate(1.1).crate(0.8, 0.1, 1.1, 0.1, 0.5).barrel(-1.1, 0, 0.3);
  k.at(-6.8, MAIN_Y, -1.5, 1.3).crate(1.0).sack(0.9, 0, 0.5, 1.1).sack(0.7, 0.35, 0.3, 1.0);
  k.at(0, 0, 0, 0);

  // ── gun deck ──
  for (const s of [-1, 1]) {
    for (const zz of [-23.8, -19.2, -14.8]) shot(k, s * 5.9, GUN_Y, zz);
    k.at(s * 11.2, GUN_Y, -27, s * 0.3).barrel().barrel(0.9, 0, 0.3).barrel(0.4, 0.95, 0.15, 0.85).crate(0.9, -0.3, 0, 1.4, 0.3);
    // powder kegs marked in red
    for (let i = 0; i < 3; i++) {
      b.cyl(0.3, 0.3, 0.6, 8, { color: [0x7a3030, 0xc85040] }, s * (8.6 - i * 0.1), GUN_Y, -10.2 - i * 0.7);
      b.cyl(0.32, 0.32, 0.08, 8, { color: C.iron, kind: 7 }, s * (8.6 - i * 0.1), GUN_Y + 0.5, -10.2 - i * 0.7);
    }
    // hammocks slung under the gangway
    b.blob(0.5, 0.22, 1.5, 1, { color: [0xb89c78, 0xe8d0a8] }, s * 8.4, GUN_Y + 2.4, -21.4);
  }
  k.at(0, 0, 0, 0);
  grating(k, 0, GUN_Y, -26.2, 3, 2.2);
  coil(k, 4.2, GUN_Y, -28.4, 0.5);

  // ── the hold: cargo down the aisles under the gallery, plunder by the forge ──
  for (const s of [-1, 1]) {
    k.at(s * 11.4, HOLD_Y, -40, s * 0.2).crate(1.4).crate(1.1, 0.1, 1.4, 0.1, 0.4).crate(1.0, 1.5, 0, 0.3, 0.2).barrel(-1.3, 0, 0.6).sack(0.3, 0, 1.6, 1.2);
    k.at(s * 11.3, HOLD_Y, -46.5, -s * 0.3).barrel().barrel(0.9, 0, 0.2).barrel(0.45, 0.95, 0.1, 0.85).crate(1.2, 0.2, 0, 1.6, 0.6).crate(0.9, 0.3, 1.2, 1.6, 0.2);
    k.at(s * 11.5, HOLD_Y, -52.5, s * 0.5).crate(1.5).crate(1.2, 0.1, 1.5, 0.2, 0.7).sack(-1.2, 0, 0.4, 1.3).sack(-1.0, 0, -0.6, 1.1);
    k.at(0, 0, 0, 0);
    k.solid(s * 11.6, HOLD_Y + 1, -46, 1.4, 1.2, 8, 'wood');
    plunder(k, s * 9.2, HOLD_Y, -58.6, 1.15);
    // an iron cage or two: the Gull takes prisoners (and goats)
    b.box(1.8, 0.14, 1.8, { color: C.iron, kind: 7 }, s * 11.6, HOLD_Y + 0.07, -34.4);
    b.box(1.8, 0.14, 1.8, { color: C.iron, kind: 7 }, s * 11.6, HOLD_Y + 2.0, -34.4);
    for (let i = 0; i < 5; i++) for (const e of [-0.85, 0.85]) {
      b.box(0.07, 2, 0.07, { color: [0x4a3c48, 0x8a7480], kind: 7 }, s * 11.6 - 0.85 + i * 0.425, HOLD_Y + 1, -34.4 + e);
      b.box(0.07, 2, 0.07, { color: [0x4a3c48, 0x8a7480], kind: 7 }, s * 11.6 + e, HOLD_Y + 1, -34.4 - 0.85 + i * 0.425);
    }
  }
  louverRing(k);
  hatchFrame(k);
  // the forge: hood, anvil, bellows, quench trough, a rack of half-made blades
  b.box(8.4, 0.5, 2.4, { color: [0x5a3c40, 0x8a5a50] }, 0, HOLD_Y + 5.6, -60.9);
  for (const s of [-1, 1]) b.beam(V(s * 4, HOLD_Y + 5.4, -59.8), V(s * 4, HOLD_Y + 3.6, -61.6), 0.3, { color: [0x5a3c40, 0x8a5a50] });
  b.box(1.5, 0.6, 0.7, { color: [0x4a3c48, 0x8a7480], kind: 7 }, -4.6, HOLD_Y + 0.9, -57.4);
  b.box(0.7, 0.6, 0.5, { color: [0x4a3c48, 0x7a6470], kind: 7 }, -4.6, HOLD_Y + 0.3, -57.4);
  b.cone(0.3, 0.9, 6, { color: [0x4a3c48, 0x8a7480], kind: 7 }, -5.6, HOLD_Y + 0.75, -57.4);
  k.solid(-4.6, HOLD_Y + 0.6, -57.4, 0.8, 0.6, 0.5);
  b.box(2.4, 0.7, 1.0, { color: dark }, 4.8, HOLD_Y + 0.35, -57.8);
  b.box(2.1, 0.06, 0.7, { color: [0x3fb0c0, 0xa0f0ff], kind: 5 }, 4.8, HOLD_Y + 0.68, -57.8);
  k.solid(4.8, HOLD_Y + 0.35, -57.8, 1.2, 0.4, 0.5);
  b.blob(1.0, 0.7, 1.5, 2, { color: [0x8a5a40, 0xc89060] }, 7.2, HOLD_Y + 1.0, -60);
  b.cone(0.3, 1.4, 6, { color: C.iron, kind: 7 }, 5.6, HOLD_Y + 1.0, -60.6);
  for (let i = 0; i < 5; i++) {
    b.box(0.12, 1.8, 0.05, { color: [0xff6a2a, 0xffd890], kind: 4, emissive: 1.2 + i * 0.3 }, -8 + i * 0.4, HOLD_Y + 1.3, -61.2);
    b.box(0.4, 0.08, 0.1, { color: C.brass, kind: 7 }, -8 + i * 0.4, HOLD_Y + 0.5, -61.2);
  }
  b.box(2.4, 0.14, 0.3, { color: dark }, -7.2, HOLD_Y + 0.3, -61.2).box(2.4, 0.14, 0.3, { color: dark }, -7.2, HOLD_Y + 2.1, -61.2);

  // ── the stern castle's upper works: great cabin, balcony, tiled roof, the helm ──
  const cy = HOLD_Y + 15.5; // the castle's flat top
  b.box(18, 6.6, 7.4, { color: [0x5a3a4c, 0xa86858], ao: [0.7, 1], jitter: 0.04 }, 0, cy + 3.3, -67.2);
  k.walk.box(18, 6.6, 7.4, { color: 0 }, 0, cy + 3.3, -67.2);
  for (let i = -3; i <= 3; i++) {
    for (const zf of [-63.45, -70.95]) {
      b.box(1.4, 2.4, 0.2, { color: [0xff9a3a, 0xffe8a8], kind: 4, emissive: 2.4 }, i * 2.4, cy + 3.3, zf);
      b.box(1.7, 0.2, 0.3, { color: [0xd8a23a, 0xffe090], kind: 7 }, i * 2.4, cy + 4.6, zf);
      b.box(0.12, 2.4, 0.26, { color: 0x4a3030 }, i * 2.4, cy + 3.3, zf);
    }
  }
  for (const s of [-1, 1]) for (const zz of [-65.4, -69]) b.box(0.2, 2.2, 1.3, { color: [0xff9a3a, 0xffe8a8], kind: 4, emissive: 2.2 }, s * 9.05, cy + 3.3, zz);
  // balcony rail round the castle top
  for (const s of [-1, 1]) {
    b.box(0.16, 0.14, 11.4, { color: [0xd8a23a, 0xffe090], kind: 7 }, s * 11.6, cy + 1.25, -67);
    for (let zz = -72.6; zz <= -61.4; zz += 1.4) b.box(0.14, 1.1, 0.14, { color: wood }, s * 11.6, cy + 0.7, zz);
  }
  b.box(23.2, 0.14, 0.16, { color: [0xd8a23a, 0xffe090], kind: 7 }, 0, cy + 1.25, -61.4);
  for (let x = -11.6; x <= 11.6; x += 1.45) b.box(0.14, 1.1, 0.14, { color: wood }, x, cy + 0.7, -61.4);
  // roof: two tiled slopes and gables
  const ry = cy + 6.6;
  const tile = { color: [0x8a3038, 0xd86a48] as [number, number], ao: [0.8, 1] as [number, number], jitter: 0.06 };
  b.quad(V(-9.8, ry - 0.3, -62.9), V(9.8, ry - 0.3, -62.9), V(9.8, ry + 3.4, -67.2), V(-9.8, ry + 3.4, -67.2), tile, true);
  b.quad(V(9.8, ry - 0.3, -71.5), V(-9.8, ry - 0.3, -71.5), V(-9.8, ry + 3.4, -67.2), V(9.8, ry + 3.4, -67.2), tile, true);
  for (const s of [-1, 1]) b.tri(V(s * 9.4, ry, -63.5), V(s * 9.4, ry, -70.9), V(s * 9.4, ry + 3.3, -67.2), { color: [0x5a3a4c, 0xa86858] }, true);
  b.box(20, 0.3, 0.4, { color: [0xd8a23a, 0xffe090], kind: 7 }, 0, ry + 3.45, -67.2);
  for (let i = 0; i < 5; i++) {
    b.box(19.8, 0.1, 0.12, { color: 0x6a2830 }, 0, ry + 0.3 + i * 0.66, -63.25 - i * 0.77);
    b.box(19.8, 0.1, 0.12, { color: 0x6a2830 }, 0, ry + 0.3 + i * 0.66, -71.15 + i * 0.77);
  }
  // the helm, out on the balcony over the hold
  b.box(0.4, 1.3, 0.4, { color: dark }, 0, cy + 0.65, -62.2);
  b.push().translate(0, cy + 1.5, -61.9);
  b.torus(0.9, 0.08, 5, 16, { color: wood });
  b.torus(0.3, 0.1, 5, 10, { color: [0xd8a23a, 0xffe090], kind: 7 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.beam(V(0, 0, 0), V(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0), 0.07, { color: wood });
  }
  b.pop();
  // carved brass down the castle's corners
  for (const s of [-1, 1]) {
    b.box(0.5, 15.4, 0.5, { color: [0xb07030, 0xf0c060], kind: 7 }, s * 10.9, HOLD_Y + 7.8, -61.9);
    b.box(0.4, 6.6, 0.4, { color: [0xb07030, 0xf0c060], kind: 7 }, s * 8.9, cy + 3.3, -63.4);
  }
}

export function buildGull(z: Zone) {
  return z.mover('cinder_gull', (k) => {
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
    floor(k, -13, 13, -62, -30, HOLD_Y, true);
    floor(k, -9.5, 9.5, -24, -8, GUN_Y, true);
    floor(k, -13, 13, -30, -24, GUN_Y, true);
    floor(k, -9.5, 9.5, -8, 44, MAIN_Y);
    // risers where one deck drops to the next
    b.box(19, 5.5, 0.5, { color: HULL, jitter: 0.04 }, 0, GUN_Y + 2.75, -8.2);
    b.box(26.5, 5.5, 0.5, { color: HULL, jitter: 0.04 }, 0, HOLD_Y + 2.75, -30.2);
    k.walk.box(19, 5.5, 0.5, { color: 0 }, 0, GUN_Y + 2.75, -8.2).box(26.5, 5.5, 0.5, { color: 0 }, 0, HOLD_Y + 2.75, -30.2);
    // stairs down, deck to deck
    ramp(k, 0, 4.6, -8, MAIN_Y, -15.5, GUN_Y);
    ramp(k, 0, 4.6, -30, GUN_Y, -37.5, HOLD_Y);
    // bulwarks
    rails(k, -62, -30, HOLD_Y, MAIN_Y - HOLD_Y + 1.15);
    rails(k, -30, -24, GUN_Y, MAIN_Y - GUN_Y + 1.15);
    rails(k, -24, -8, GUN_Y, MAIN_Y - GUN_Y + 1.15);
    rails(k, -8, 30, MAIN_Y);
    rails(k, 30, 42, MAIN_Y);
    rails(k, 42, 53, MAIN_Y);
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

    yardCatch(k);

    // the jump stages, one each side of the main deck
    for (const s of [-1, 1]) jumpStage(k, s);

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
    dressGull(k);
    // the Chime's plinth by the forge
    b.cyl(1.0, 1.3, 1.0, 10, { color: [0x8a6a5a, 0xc8a078], kind: 7 }, 0, HOLD_Y, -57);
    k.solid(0, HOLD_Y + 0.5, -57, 0.9, 0.5, 0.9);
  }, 'wood');
}
