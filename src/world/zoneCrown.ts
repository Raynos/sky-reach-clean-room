/**
 * The top of the sky: the Cinder Gull (a pirate sky ship fought from the
 * rigging down to the hold), the Ember Wake that lets you drop onto her,
 * the Stormwall, the Gale Road and the Storm Crown itself.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3 } from 'three';
import { GLSL_NOISE, GLSL_UNIFORMS, withShared } from '../render/shared';
import { C, type Kit } from './kit';
import { bus } from '../core/events';
import { galeRoad, gullPath } from './layout';
import { GULL_BROADSIDE_U, GULL_PORT_SHIFT } from './kitewickRoutes';
import { softLights } from './skyways';
import { chimeNode } from './zoneDeep';
import { TAU, V, type Zone } from './zone';

const SCUD: [number, number, number] = [0.46, 0.34, 0.5];
const GULL_SITES = ['gull_rigging', 'gull_deck', 'gull_gundeck', 'gull_hold'] as const;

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
const STAGE_Z0 = 10.03;
const STAGE_Z1 = 12.3;
const STAGE_X0 = 7;
const STAGE_TOP = MAIN_Y + 1.32;
const STAGE_OUT = 13.2;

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
  grating(k, 0, HOLD_Y, -44, 5, 5);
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
  node.rotation.order = 'YXZ';

  // forge light spilling over the hold, warm pools under the lanterns
  const glow = softLights(z.h.scene, [
    { pos: V(0, HOLD_Y + 0.12, -52), r: 13, color: 0xff7a2a, power: 0.6 },
    { pos: V(0, GUN_Y + 0.12, -19), r: 9, color: 0xffb060, power: 0.3 },
    { pos: V(0, MAIN_Y + 0.12, 10), r: 11, color: 0xffb060, power: 0.25 },
  ], []);
  if (glow) node.add(glow);

  const sites = z.h.sites;
  const gs = sites.set('cinder_gull', V(0, 4, -10), { radius: 70, halfHeight: 40, anchor: node, platform: plat });
  // you leave her on a board off a jump stage (the gun deck and the hold sit deep inside their bulwarks)
  const off = [-1, 1].map(
    (s) =>
      sites.set(`gull_off_${s < 0 ? 'port' : 'starboard'}`, V(s * (STAGE_OUT - 0.9), STAGE_TOP, (STAGE_Z0 + STAGE_Z1) / 2), { anchor: node, platform: plat })
        .pos,
  );
  z.ways.addMover('cinder_gull', 'The Cinder Gull', gs, () => shown, off);
  sites.set('gull_rigging', V(0, RIG_Y, 27), { radius: 9, halfHeight: 5, anchor: node, platform: plat });
  sites.set('gull_deck', V(0, MAIN_Y, 8), { radius: 11, halfHeight: 4.5, anchor: node, platform: plat });
  sites.set('gull_gundeck', V(0, GUN_Y, -20), { radius: 9.5, halfHeight: 3.5, anchor: node, platform: plat });
  sites.set('gull_hold', V(0, HOLD_Y, -46), { radius: 12, halfHeight: 5, anchor: node, platform: plat });
  // the way down to each deck (half way down its ramp): the quest marker stands there while you are on the deck above
  sites.set('gull_deck_way', V(5.2, (RIG_Y + MAIN_Y) / 2, 8.5), { anchor: node, platform: plat });
  sites.set('gull_gundeck_way', V(0, (MAIN_Y + GUN_Y) / 2, -11.75), { anchor: node, platform: plat });
  sites.set('gull_hold_way', V(0, (GUN_Y + HOLD_Y) / 2, -33.75), { anchor: node, platform: plat });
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
  // a loop round her patrol: it joins nothing by itself, you ride it in from the Shrine of Echoes
  z.river('ember_wake', wake, 8, 26, false, { gate: 'cinder_gull' });
  // a feeder up from the Shrine of Echoes
  const echo = z.isl('shrine_echo').def;
  const e0 = z.rim('shrine_echo', 0, -10, 0.94);
  let join = wake[0];
  for (const w of wake) if (w.distanceToSquared(e0) < join.distanceToSquared(e0)) join = w;
  const ji = wake.indexOf(join);
  const next = wake[(ji + 2) % 24];
  z.river('wake_rise', [V(e0.x - (e0.x - echo.x) * 0.1, e0.y + 1.6, e0.z - (e0.z - echo.z) * 0.1), V(e0.x, e0.y + 4, e0.z), e0.clone().lerp(join, 0.5).add(V(0, 8, 0)), join.clone().add(V(0, -2, 0)), next.clone()], 6.5, 26, false, { from: 'shrine_echo', to: 'cinder_gull', gate: 'cinder_gull' });
  for (const s of [-1, 1]) {
    const gk = z.kit('shrine_echo').at(e0.x, e0.y, e0.z, Math.atan2(join.x - e0.x, join.z - e0.z));
    gk.b.cyl(0.1, 0.16, 6.2, 6, { color: [C.timberDark, C.timber] }, s * 3, -0.3, 0);
    gk.banner(s * 2.4, 5.6, 0, 0.5, 2.4, C.red, C.mustard, 0);
    gk.lantern(s * 3.4, 5.4, 0, 1.3, C.glowWarm);
  }
  z.h.world.addClearing('shrine_echo', e0.x, e0.z, 3.4);

  let shown = false;
  let u = 0.3;
  let wasMeeting = false;
  let meetingVelocity = 0;
  let portBlend = 0;
  const place = (t: number, dt = 0) => {
    const town = z.kitewick;
    const meeting = town?.meetingGull ?? false;
    const port = meeting && town?.state.side === 'port';
    const stationed = town?.state.phase === 'broadside';
    if (meeting) {
      const step = ((GULL_BROADSIDE_U - u + 1.5) % 1) - 0.5;
      const wish = Math.sign(step) * Math.min(0.045, Math.abs(step) * 0.4);
      meetingVelocity += (wish - meetingVelocity) * Math.min(1, dt * 2.4);
      u = Math.abs(step) < 0.0008 || (Math.sign(step) === Math.sign(meetingVelocity) && Math.abs(step) < Math.abs(meetingVelocity * dt))
        ? GULL_BROADSIDE_U : (u + meetingVelocity * dt + 1) % 1;
    } else {
      meetingVelocity = 0;
      if (portBlend < 0.001) u = (u + dt / PERIOD) % 1;
    }
    if (stationed) u = GULL_BROADSIDE_U;
    const portTarget = port && Math.abs(u - GULL_BROADSIDE_U) < 0.02 ? 1 : 0;
    if (stationed) portBlend = portTarget;
    else portBlend += Math.max(-dt * 0.1, Math.min(dt * 0.1, portTarget - portBlend));
    gullPath(u, _p);
    gullPath(u + 0.004, _q);
    node.rotation.y = Math.atan2(_q.x - _p.x, _q.z - _p.z);
    node.position.set(_p.x, _p.y + Math.sin(t * 0.4) * 0.5 - (shown || meeting ? 0 : 3000), _p.z);
    node.position.addScaledVector(GULL_PORT_SHIFT, portBlend);
    if (meeting && town && Math.abs(u - GULL_BROADSIDE_U) < 0.02) node.position.add(town.broadsideDrift(_q));
    if (meeting !== wasMeeting) node.visible = shown || meeting;
    wasMeeting = meeting;
  };
  place(0);
  node.visible = false;
  plat.sync(1 / 60, false);
  const reveal = (open: boolean) => {
    shown = open;
    place(z.time);
    plat.sync(1 / 60, false);
    node.visible = open || wasMeeting;
    z.setWind('ember_wake', open);
    z.setWind('wake_rise', open);
  };
  z.whenUnlocked('cinder_gull', reveal);
  let smoke = 0;
  let drop = false;
  let cue = 0;
  let beacon = 0;
  bus.on('playerMode', (e) => {
    if (e.prev === 'board' && (e.mode === 'foot' || e.mode === 'dive')) drop = true;
  });
  z.ticks.push((dt, ctx) => {
    place(z.time, dt);
    plat.sync(Math.max(dt, 1e-3));
    if (!shown && !wasMeeting) return;
    // forge smoke from her stack, cinders off the pods
    smoke -= dt;
    if (smoke <= 0 && ctx.player.pos.distanceToSquared(node.position) < 220 * 220) {
      smoke = 0.5;
      node.localToWorld(_p.set(6, HOLD_Y + 25, -67));
      ctx.fx.poof(_p, 2.2, [0.5, 0.36, 0.42]);
      node.localToWorld(_p.set(0, HOLD_Y + 3, -61));
      ctx.fx.burst(_p, 3, [3, 1.2, 0.3], 3, 0.08, 1.2, -2);
    }
    // the drop: step off the board anywhere above her and the wind sets you down in her rigging
    // (a rider's own speed would carry them sixty metres past a moving ship)
    const pl = ctx.player;
    const rig = sites.get('gull_rigging')?.pos;
    if (!rig) return;
    const d = Math.hypot(rig.x - pl.pos.x, rig.z - pl.pos.z);
    const above = pl.pos.y - rig.y;
    const over = above > 14 && above < 60;
    if (drop) {
      drop = false;
      if (over && d < 52 && pl.mode !== 'board') {
        ctx.fx.ring(pl.pos, 0.5, 4, 0.5, [0.6, 2.2, 2.6], 0.4);
        pl.rideGust(_p.set(rig.x, rig.y + 0.4, rig.z), 3, 1.1 + d * 0.02);
      }
    }
    cue = Math.max(0, cue - dt);
    // only while the story wants her boarded: afterwards the Gale Road passes over her in peace
    if (pl.mode === 'board' && over && d < 170 && ctx.rpg.quests.isActive('mq09')) {
      // a beacon in her rigging while you circle overhead, and a shout when she is under you
      beacon -= dt;
      if (beacon <= 0) {
        beacon = 0.35;
        ctx.fx.pillar(_p.set(rig.x, rig.y, rig.z), [3, 2.2, 0.8], 16, 12);
      }
      if (d < 46 && cue <= 0) {
        cue = 9;
        ctx.rpg.core.toast('Step off: drop into her rigging!', 'quest');
      }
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
  for (let i = 0; i < 3; i++) b.cyl(29.4 - i * 9, 29.4 - i * 9, 0.03, 48, { color: i % 2 ? [0x5a5074, 0x8478a0] : [0x463c5e, 0x6e6088], kind: 6, jitter: 0.05 }, 0, 0.16 + i * 0.004, 0);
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
  wb.cyl(5.4, 6, 1.0, 16, { color: [0x5a4c72, 0x8a7c9c], kind: 2, ao: [0.6, 1] }, 0, -0.3, 0);
  wb.cyl(3.6, 4, 0.6, 14, { color: [0x6a5c84, 0x9c8eae], kind: 2 }, 0, 0.7, 0);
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
      // the Windheart's first breath throws you clear, out onto the open floor where Harrow is waiting
      z.ctx?.player.rideGust(V(wp.x, wp.y + 0.3, wp.z + 16), 5, 1.0);
    },
  });
  z.pools.push({ pos: V(wp.x, wp.y + 1.4, wp.z), r: 9, color: 0x6ae8ff, power: 0.4 });
  z.site('storm_crown_arena', V(c.x, c.y + 0.1, c.z), 28, 0, 14);
  // where you land, and wake if you fall: the south lip
  z.shrine(id, 0, 33.5, 'storm_crown', 44, Math.PI, 'Storm Crown Shrine');

  // ── the Gale Road: from the Shrine of Gales, round and up through the wall ──
  const g0 = z.rim('shrine_gale', 0, -10, 0.94);
  const land = z.pt(id, 0, 30);
  // the run-up already points the way the spiral goes, so the current never has to throw you round a corner
  const ta = Math.atan2(g0.z + 10, g0.x);
  const tx = Math.sin(ta);
  const tz = -Math.cos(ta);
  const pts: Vector3[] = [V(g0.x - tx * 9, g0.y + 1.6, g0.z - tz * 9), V(g0.x - tx * 3, g0.y + 3, g0.z - tz * 3)];
  // round the outside of the wall, climbing, then through it and down onto the south lip
  const a0 = Math.atan2(g0.z + 10, g0.x);
  const r0 = Math.hypot(g0.x, g0.z + 10);
  const N = 22;
  for (let i = 1; i <= N; i++) pts.push(galeRoad(i / N, a0, r0, g0.y + 3, land.y + 7, new Vector3()));
  pts.push(V(land.x, land.y + 5, land.z + 6), V(land.x, land.y + 3, land.z - 4));
  z.river('gale_road', pts, 7, 30, false, { from: 'shrine_gale', to: id, gate: 'quest:mq09' });
  z.site('stormwall', V(g0.x, g0.y + 1, g0.z), 0);
  // the gate stands square across the current, one pylon either side of it
  const gk = z.kit('shrine_gale').at(g0.x - tx * 2, g0.y, g0.z - tz * 2, Math.atan2(tx, tz));
  z.h.world.addClearing('shrine_gale', g0.x - tx * 3, g0.z - tz * 3, 6);
  for (const s of [-1, 1]) {
    gk.b.cyl(0.3, 0.5, 8, 6, { color: [0x8a7c98, 0xd0c0cc], kind: 2 }, s * 5.2, -0.6, 0);
    gk.b.box(0.14, 3, 0.5, { color: 0x6ae8ff, kind: 4, emissive: 1.8 }, s * 4.8, 3.6, 0);
    gk.banner(s * 4.4, 7.2, 0, 0.6, 3, C.glowCyan, 0xfff0d8, 0);
    gk.solid(s * 5.2, 3, 0, 0.4, 3.4, 0.4, 'stone');
  }
  const open = () => z.setWind('gale_road', true);
  z.onBind.push((ctx) => {
    if (ctx.rpg.quests.isComplete('mq09') || ctx.rpg.quests.isActive('mq10')) open();
    // the road sets you down on your feet at the Crown's lip: no skating on across the arena and off the far side
    bus.on('playerFlow', (e) => {
      if (e.id !== 'gale_road' || e.enter) return;
      const p = ctx.player;
      if (p.mode === 'board' && Math.hypot(p.pos.x - land.x, p.pos.z - land.z) < 26 && Math.abs(p.pos.y - land.y) < 14) {
        p.toggleBoard();
        p.vel.multiplyScalar(0.35);
      }
    });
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
  uniform float uGone;
  uniform float uLayer;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    float a = atan(vWorld.z + 10.0, vWorld.x) + uLayer * 1.7;
    // great slow rolls of cloud dragged round the Crown
    vec3 q = vec3(cos(a) * 5.5, vWorld.y * 0.045, sin(a) * 5.5);
    float n = fbm3(q + vec3(uTime * 0.03, -uTime * 0.012, 0.0));
    float n2 = fbm3(q * 2.7 - vec3(0.0, uTime * 0.02, uTime * 0.05));
    // fine torn detail in world space, so it still reads as cloud from inside it
    float n3 = fbm3(vWorld * 0.09 + vec3(uTime * 0.12, uLayer * 7.0, -uTime * 0.09));
    float cloud = smoothstep(0.28, 0.72, n * 0.55 + n2 * 0.27 + n3 * 0.18);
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
    float alpha = edge * mix(0.9, 0.5, uThin) * (0.55 + 0.45 * cloud) * (0.75 + 0.25 * step(uLayer, 0.5));
    alpha *= 0.55 + 0.45 * smoothstep(0.3, 0.62, n3);
    // when thinned, tears open up in the wall
    alpha *= mix(1.0, smoothstep(0.34, 0.6, n), uThin);
    gl_FragColor = vec4(col, alpha * (1.0 - uGone));
  }
`;

function stormwall(z: Zone): void {
  // three shells of cloud, so the wall has depth and parallax when you ride through it
  const mats: ShaderMaterial[] = [];
  [[70, 74], [76, 80], [82, 86]].forEach(([rt, rb], i) => {
    const m = new ShaderMaterial({
      vertexShader: WALL_VERT,
      fragmentShader: WALL_FRAG,
      uniforms: withShared({ uThin: { value: 0 }, uGone: { value: 0 }, uLayer: { value: i } }),
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    mats.push(m);
    const shell = new Mesh(new CylinderGeometry(rt, rb, 96 + i * 6, 64, 6, true), m);
    shell.position.set(0, 466, -10);
    shell.renderOrder = 1700 + i;
    shell.frustumCulled = false;
    z.h.scene.add(shell);
  });
  const mat = mats[1];
  // a floor of cloud under it, so nothing shows from below
  const lid = new Mesh(new CylinderGeometry(86, 30, 24, 48, 3, true), mat);
  lid.position.set(0, 408, -10);
  lid.renderOrder = 1700;
  lid.frustumCulled = false;
  z.h.scene.add(lid);
  void AdditiveBlending;
  let tear = 0;
  let thin = 0;
  let want = 0;
  let gone = 0;
  bus.on('enemyKilled', (e) => {
    if (e.enemy.defId !== 'boss_vane') return;
    const fx = z.ctx?.fx;
    const wh = z.h.sites.get('storm_crown_arena');
    if (!fx || !wh) return;
    // the Windheart answers: a column of light and ring after ring of wind rolling out over the whole Reach
    const p = V(wh.pos.x, wh.pos.y + 2, wh.pos.z - 33);
    fx.pillar(p, [0.8, 2.6, 3.0], 120, 220);
    for (let i = 0; i < 6; i++) fx.ring(p, 2 + i * 3, 40 + i * 30, 1.6 + i * 0.5, [0.7, 2.4, 2.8], 0.9);
    for (let i = 0; i < 4; i++) fx.ring(V(wh.pos.x, wh.pos.y + 0.4, wh.pos.z), 1 + i * 2, 30 + i * 6, 1.2 + i * 0.3, [3, 2.4, 1.2], 0.6);
  });
  z.whenUnlocked('cinder_gull', (open) => {
    want = open ? 1 : 0;
  });
  z.ticks.push((dt) => {
    thin += (want - thin) * Math.min(1, dt * 0.35);
    for (const m of mats) m.uniforms.uThin.value = thin;
    // Harrow is beaten: the storm lets go of the Crown
    gone = z.ctx?.rpg.flag('boss_defeated:vane') ? Math.min(1, gone + dt * 0.25) : 0;
    for (const m of mats) m.uniforms.uGone.value = gone;
    lid.visible = thin < 0.6;
    // inside the wall: rain and torn cloud whip past, and now and then the whole sky cracks white
    const ctx = z.ctx;
    if (!ctx) return;
    const p = ctx.player.pos;
    const r = Math.hypot(p.x, p.z + 10);
    if (r < 66 || r > 92 || p.y < 420 || p.y > 516) return;
    // aboard the Gull the weather stays outside her hull (her stern rides in the wall): a fight below decks must read
    for (const id of GULL_SITES) {
      const gs = z.h.sites.get(id);
      if (gs && Math.abs(p.y - gs.pos.y) < 14 && Math.hypot(gs.pos.x - p.x, gs.pos.z - p.z) < 18) return;
    }
    const a = Math.atan2(p.z + 10, p.x);
    const wx = Math.sin(a) * 30;
    const wz = -Math.cos(a) * 30;
    // rain: thin bright streaks driven round the wall, never a flash in the face
    for (let i = 0; i < 4; i++) {
      ctx.fx.rain(p.x + (Math.random() - 0.5) * 24 - wx * 0.2, p.y + (Math.random() - 0.2) * 14, p.z + (Math.random() - 0.5) * 24 - wz * 0.2, wx, -17, wz);
    }
    // torn cloud whipping past, dusk-coloured, well off the lens
    tear -= dt;
    if (tear <= 0) {
      tear = 0.14;
      const side = Math.random() < 0.5 ? -1 : 1;
      const off = 7 + Math.random() * 9;
      ctx.fx.scud(p.x - wx * 0.5 + Math.cos(a) * off * side, p.y + (Math.random() - 0.4) * 10, p.z - wz * 0.5 + Math.sin(a) * off * side, wx * 0.8, -1.5, wz * 0.8, SCUD);
    }
    // now and then the sky cracks: one sheet of light, off to the side
    if (Math.random() < dt * 0.5) {
      _p.set(p.x - Math.cos(a) * 14 + (Math.random() - 0.5) * 12, p.y + 3 + Math.random() * 8, p.z - Math.sin(a) * 14 + (Math.random() - 0.5) * 12);
      ctx.fx.ring(_p, 0.5, 8, 0.2, [1.0, 1.7, 2.2], 0.35);
    }
  });
}
