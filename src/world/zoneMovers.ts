/**
 * Things that move through the sky and carry you: Old Mossback the
 * leviathan with an island on his back, and (below) the ferries.
 */
import { BufferAttribute, BufferGeometry, Vector3, type Group } from 'three';
import { bus } from '../core/events';
import { COL } from '../fx/fx';
import { Rng } from '../util/rng';
import { bush, roundTree, willowTree } from './flora';
import { C } from './kit';
import { shrineCrown } from './kitewick/shrine';
import { GREAT_UPDRAFT, leviathanPath } from './layout';
import { TAU, V, type Zone } from './zone';

const _p = new Vector3();
const _q = new Vector3();

export function buildMovers(z: Zone): void {
  mossback(z);
}

// ───────────────────────── Old Mossback ─────────────────────────

/**
 * Lap fractions where Mossback rests: by the Great Updraft, and beside Heights Dock.
 * By the updraft he lies just past it, so the column climbs clear of his tail stock (it used to
 * end against his belly) and comes out 25 m above the back of his island, a short glide away.
 */
export const STOP_UP = 0.2;
export const STOP_DOCK = Math.atan2(110 * 165, 185 * 158) / (Math.PI * 2); // (no TAU here: zone.ts imports this module)
const LAP = 1015; // metres round the loop, near enough
const CRUISE = 9; // m/s

/**
 * Past Heights Dock his lap runs beside Kite Camp, and his left flank used to pass into its rock:
 * 2.7% of his back was inside it for the 26 s he rests by the Great Updraft, and a rider stood
 * in it with nothing to free her. He rises SWIM_LIFT m from u LIFT_UP[0] to LIFT_UP[1] (6.5 m of
 * it before the dock, so the climb is gentle) and sinks back from LIFT_DOWN[0] to LIFT_DOWN[1]:
 * no walkable spot of his back meets static rock anywhere round his lap
 * (tests/world/mossback.test.ts sweeps it).
 */
export const SWIM_LIFT = 16;
const LIFT_UP = [0.06, 0.125] as const;
const LIFT_DOWN = [0.2175, 0.28] as const;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Where his node swims at lap fraction u (before his slow bob): the leviathan's loop, lifted past Kite Camp. */
export function swimPath(u: number, out: Vector3): Vector3 {
  const w = ((u % 1) + 1) % 1;
  leviathanPath(w, out);
  out.y += SWIM_LIFT * smooth(LIFT_UP[0], LIFT_UP[1], w) * (1 - smooth(LIFT_DOWN[0], LIFT_DOWN[1], w));
  return out;
}

/** The back-island is an ellipsoid cap; the collider is the same shape. */
const BACK = { rx: 24, ry: 5, rz: 32, cy: -5, cz: -2 };
function backY(x: number, zz: number): number {
  const u = 1 - (x / BACK.rx) ** 2 - ((zz - BACK.cz) / BACK.rz) ** 2;
  return BACK.cy + BACK.ry * Math.sqrt(Math.max(u, 0));
}

/** Mossback's outline, nose (s=0) to tail stock (s=1): half-width, height above and below the midline, midline height. */
const SPINE_S = [0, 0.03, 0.1, 0.22, 0.4, 0.58, 0.74, 0.88, 1];
const SPINE_W = [0.6, 11, 19.5, 24, 25.5, 22, 14, 7, 3.2];
const SPINE_T = [0.5, 6.5, 10.5, 13, 14, 12, 8, 4.5, 2.4];
const SPINE_B = [0.5, 7.5, 12.5, 15, 16, 13, 8, 4, 2.2];
const SPINE_C = [-17, -17, -17.5, -18, -18.5, -18, -16.5, -15, -14.5];
const NOSE_Z = 72;
const BODY_LEN = 166;
function curve(ys: number[], s: number): number {
  let i = 0;
  while (i < SPINE_S.length - 2 && s > SPINE_S[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (s - SPINE_S[i]) / (SPINE_S[i + 1] - SPINE_S[i])));
  // rounded at the nose, smooth elsewhere
  const k = i === 0 ? Math.sqrt(t) : t * t * (3 - 2 * t);
  return ys[i] + (ys[i + 1] - ys[i]) * k;
}
/** A point on his skin: s along the body, th round it (0 = flank, +π/2 = back), side ±1. */
function surf(s: number, th: number, side: number, out = 1): Vector3 {
  const w = curve(SPINE_W, s) * out;
  const h = (th >= 0 ? curve(SPINE_T, s) : curve(SPINE_B, s)) * out;
  return new Vector3(side * w * Math.cos(th), curve(SPINE_C, s) + h * Math.sin(th), NOSE_Z - BODY_LEN * s);
}
function bodyLoft(rings: number, seg: number): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rings; i++) {
    // more rings where the head curves
    const s = Math.pow(i / rings, 1.35);
    const w = curve(SPINE_W, s);
    const ht = curve(SPINE_T, s);
    const hb = curve(SPINE_B, s);
    const c = curve(SPINE_C, s);
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const sn = Math.sin(a);
      // a broad flat belly, a rounder back
      const y = sn >= 0 ? ht * Math.pow(sn, 0.9) : -hb * Math.pow(-sn, 0.8);
      pos.push(w * Math.cos(a), c + y, NOSE_Z - BODY_LEN * s);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j;
      const b2 = i * seg + ((j + 1) % seg);
      const c2 = a + seg;
      const d = b2 + seg;
      idx.push(a, c2, b2, b2, c2, d);
    }
  }
  // caps
  const n0 = pos.length / 3;
  pos.push(0, SPINE_C[0], NOSE_Z + 0.4, 0, SPINE_C[SPINE_C.length - 1], NOSE_Z - BODY_LEN - 0.4);
  for (let j = 0; j < seg; j++) {
    idx.push(n0, j, (j + 1) % seg);
    idx.push(n0 + 1, rings * seg + ((j + 1) % seg), rings * seg + j);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tufts, flowers and ferns so the back reads as meadow, not paint. */
function turf(k: { b: import('../util/meshBuilder').MeshBuilder }, rng: Rng): void {
  const b = k.b;
  for (let i = 0; i < 260; i++) {
    const a = rng.range(0, TAU);
    const r = Math.sqrt(rng.range(0, 1)) * 0.93;
    const x = Math.cos(a) * BACK.rx * r;
    const zz = BACK.cz + Math.sin(a) * BACK.rz * r;
    if (Math.hypot(x, zz - 4) < 4 || Math.abs(x) < 2.2) continue;
    const y = backY(x, zz) - 0.1;
    const kind = i % 5;
    if (kind < 3) {
      // a clump of long grass: a few thin leaning blades
      for (let j = 0; j < 5; j++) {
        const ba = rng.range(0, TAU);
        const h = rng.range(0.5, 1.0);
        const bx = x + Math.cos(ba) * 0.22;
        const bz = zz + Math.sin(ba) * 0.22;
        const w = 0.07;
        b.tri(V(bx - Math.sin(ba) * w, y, bz + Math.cos(ba) * w), V(bx + Math.sin(ba) * w, y, bz - Math.cos(ba) * w), V(bx + Math.cos(ba) * 0.3, y + h, bz + Math.sin(ba) * 0.3), { color: kind === 0 ? 0xc8e060 : 0x86c048, kind: 3, sway: 0.8, sss: 0.5, ao: 1 }, true);
      }
    } else if (kind === 3) {
      const col = [0xfff0a0, 0xffb0c0, 0xffffff, 0xa0e8ff][i % 4];
      b.cyl(0.02, 0.02, 0.5, 3, { color: 0x6aa040, kind: 3, sway: 0.6 }, x, y, zz);
      b.blob(0.16, 0.1, 0.16, 0, { color: col, kind: 3, sway: 0.6, sss: 0.6, ao: 1 }, x, y + 0.55, zz);
    } else {
      bush(b, rng, x, y, zz, rng.range(0.5, 0.9), rng.chance(0.3) ? { lo: 0xd9768e, hi: 0xffd2d8 } : { lo: 0x3f8436, hi: 0xa6cf4c });
      b.reset();
    }
  }
}

const SKIN = { color: [0xf6dcc0, 0x5a9a96] as [number, number], ao: [0.72, 1] as [number, number], lump: [0.9, 0.05] as [number, number] };
const SKIN_FIN = { color: [0xf0d0b4, 0x4f8c8e] as [number, number], ao: [0.75, 1] as [number, number], lump: [0.4, 0.08] as [number, number] };
const MARK = { color: [0x7ae8ff, 0xd8fbff] as [number, number], kind: 4 as const, emissive: 1.6 };

function mossback(z: Zone): void {
  const rng = new Rng(4477);
  const blow = V(0, backY(0, 17), 17);

  const { node, plat, kit } = z.mover('mossback', (k) => {
    const b = k.b;
    // ── the body: one long lofted shape, belly pale as cream, back the colour of deep lichen ──
    b.add(bodyLoft(34, 28), SKIN);
    // brow ridges and the great slow eyes
    for (const s of [-1, 1]) {
      const eye = surf(0.115, 0.2, s, 1.0);
      b.blob(4.2, 2.2, 7, 2, SKIN, eye.x * 0.93, eye.y + 3.4, eye.z);
      b.sphere(2.4, 12, 9, { color: [0xfff0d0, 0xfffaf0] }, eye.x - s * 0.9, eye.y, eye.z);
      b.sphere(1.55, 10, 8, { color: 0x4a3050 }, eye.x + s * 0.25, eye.y - 0.1, eye.z + 0.7);
      b.sphere(0.5, 6, 5, { color: 0xffffff, kind: 4, emissive: 2 }, eye.x + s * 1.35, eye.y + 0.7, eye.z + 1.3);
      b.torus(3.3, 0.24, 5, 22, MARK, eye.x - s * 0.5, eye.y, eye.z);
      // the long smile
      for (let i = 0; i < 16; i++) {
        const p0 = surf(0.012 + i * 0.013, -0.42 + Math.sin(i / 15 * Math.PI) * 0.16, s, 1.005);
        const p1 = surf(0.012 + (i + 1) * 0.013, -0.42 + Math.sin((i + 1) / 15 * Math.PI) * 0.16, s, 1.005);
        b.pole(p0, p1, 0.55, 5, { color: 0x7a5068 }, 0.55);
      }
      // old scars of light: the wind's own marks down each flank
      for (let i = 0; i < 12; i++) {
        const t = 0.2 + i * 0.058;
        const hi = surf(t, 0.42 + Math.sin(i * 0.9) * 0.08, s, 1.0);
        const lo = surf(t + 0.02, 0.2 + Math.sin(i * 0.9) * 0.08, s, 1.0);
        b.sphere(1.0 - i * 0.05, 7, 5, MARK, hi.x, hi.y, hi.z);
        b.sphere(0.5, 6, 4, MARK, lo.x, lo.y, lo.z);
      }
      // throat pleats
      for (let j = 1; j <= 4; j++) {
        for (let i = 0; i < 12; i++) {
          const th = -Math.PI / 2 + j * 0.2;
          b.pole(surf(0.04 + i * 0.034, th, s, 1.004), surf(0.04 + (i + 1) * 0.034, th, s, 1.004), 0.4, 4, { color: 0xdcb49c }, 0.4);
        }
      }
    }
    // baleen like a pale comb under the smile
    for (let i = 0; i < 60; i++) {
      const t = 0.016 + (i % 30) * 0.0062;
      const p0 = surf(t, -0.47 + Math.sin(((t - 0.012) / 0.195) * Math.PI) * 0.16, i < 30 ? -1 : 1, 0.985);
      b.box(0.5, 2.6, 0.7, { color: [0xf0c8a0, 0xfff0d8] }, p0.x, p0.y - 1.5, p0.z);
    }
    // barnacle rock crusted along the waterline of the island
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * TAU + rng.range(-0.05, 0.05);
      const x = Math.cos(a) * (BACK.rx + rng.range(-0.6, 1.4));
      const zz = BACK.cz + Math.sin(a) * (BACK.rz + rng.range(-0.6, 1.6));
      b.blob(rng.range(1.2, 2.8), rng.range(0.9, 2), rng.range(1.2, 2.8), 1, { color: [0x9a8088, 0xdcc4b4], kind: 2, ao: [0.6, 1], lump: [0.3, 0.5] }, x, -5.6 + rng.range(-0.8, 0.4), zz);
    }

    // ── the island he carries ──
    b.blob(BACK.rx, BACK.ry, BACK.rz, 4, { color: [0x4f8a36, 0x8fc04c], kind: 1, ao: [0.75, 1], jitter: 0.1 }, 0, BACK.cy, BACK.cz);
    turf(k, rng);
    k.walk.reset().blob(BACK.rx, BACK.ry, BACK.rz, 3, { color: 0 }, 0, BACK.cy, BACK.cz);
    k.walk.reset().add(bodyLoft(16, 12), { color: 0 });
    // a worn path down the spine
    for (let i = 0; i < 16; i++) {
      const zz = -24 + i * 3.1;
      b.cyl(1.5, 1.7, 0.12, 8, { color: [0xd8c098, 0xf0dcb4] }, Math.sin(i * 0.8) * 1.2, backY(Math.sin(i * 0.8) * 1.2, zz) - 0.06, zz);
    }
    // moss and vines trailing off the rim
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      const x = Math.cos(a) * (BACK.rx - 0.4);
      const zz = BACK.cz + Math.sin(a) * (BACK.rz - 0.4);
      const len = rng.range(3, 9);
      const nx = Math.cos(a) * 1.6;
      const nz = Math.sin(a) * 1.6;
      const tx = -Math.sin(a) * rng.range(0.5, 1.1);
      const tz = Math.cos(a) * rng.range(0.5, 1.1);
      k.cloth.quad(V(x - tx, -5.2, zz - tz), V(x + tx, -5.2, zz + tz), V(x + nx + tx * 0.4, -5.2 - len, zz + nz + tz * 0.4), V(x + nx - tx * 0.4, -5.2 - len, zz + nz - tz * 0.4), { color: [0x5a8c3c, 0xa8cc54], kind: 3, sway: 0.7, sss: 0.5, ao: [0.6, 1] }, true);
    }
    // trees that have never known ground
    const trees: [number, number, number][] = [[-14, -12, 1.2], [15, -16, 1.0], [-17, 6, 0.9], [16, 9, 1.1], [-8, -24, 0.9], [9, -27, 0.8], [-12, 20, 0.8]];
    for (const [x, zz, s] of trees) {
      const y = backY(x, zz) - 0.2;
      if (rng.chance(0.6)) roundTree(b, rng, x, y, zz, s, rng.chance(0.5) ? { lo: 0xd9768e, hi: 0xffd2d8 } : { lo: 0x5d9a38, hi: 0xc6dc58 });
      else willowTree(b, rng, x, y, zz, s, { lo: 0x5a9644, hi: 0xc2da5c });
      b.reset();
      k.solid(x, y + 1.5, zz, 0.35, 1.8, 0.35);
    }

    // ── the back-shrine and the Kite-mother's camp ──
    k.at(0, backY(0, 4), 4, 0).windShrine();
    k.at(-9, backY(-9, -5), -5, 0.9).tent(C.rose, 1.25);
    k.at(7.5, backY(7.5, -9), -9, -0.6).tent(C.mustard, 1.0);
    k.at(2, backY(2, -8), -8, 0).campfire();
    // prayer kites on tall poles in a ring round the shrine, strung with flags
    const poles: Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      const x = Math.cos(a) * 11.5;
      const zz = 3 + Math.sin(a) * 12.5;
      const y = backY(x, zz);
      k.at(x, y, zz, 0);
      k.b.cyl(0.1, 0.16, 7.5, 6, { color: [C.timberDark, C.timber] }, 0, -0.3, 0);
      k.lantern(0.5, 6.2, 0, 1.2, i % 2 ? C.glowCyan : C.glowWarm);
      const col = [C.red, C.teal, C.mustard, C.rose, C.sky, C.plum][i];
      k.kite(0, 7.1, 0, Math.cos(a) * 3, 14 + (i % 3) * 2.5, -9 - (i % 2) * 4, col, 0xfff0d8, 1.3);
      poles.push(V(x, y + 7, zz));
    }
    k.at(0, 0, 0, 0);
    for (let i = 0; i < 6; i++) k.bunting(poles[i], poles[(i + 1) % 6], 8, 1.3);
    // standing stones of the first kite-folk
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 1.1;
      const x = Math.cos(a) * 18;
      const zz = -4 + Math.sin(a) * 23;
      k.at(x, backY(x, zz) - 0.2, zz, a).pillar(rng, rng.range(2.4, 4), false);
    }
    // the blowhole: a ring of old stone round a well of light
    k.at(blow.x, blow.y, blow.z, 0);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      k.b.blob(0.6, 0.45, 0.6, 1, { color: [0x9a8088, 0xdcc4b4], kind: 2, lump: [0.12, 1] }, Math.cos(a) * 2.2, 0.1, Math.sin(a) * 2.2);
    }
    k.b.cyl(1.8, 1.8, 0.08, 16, { color: [0x4ad8f0, 0xd0fbff], kind: 4, emissive: 1.4 }, 0, 0.02, 0);
    k.b.ring(1.9, 0.12, 5, 20, MARK, 0, 0.1, 0);
  }, 'grass');
  void kit;
  node.rotation.order = 'YXZ';

  // ── fins and flukes, each on its own hinge ──
  const fins: { g: Group; side: number }[] = [];
  for (const s of [-1, 1]) {
    const g = z.piece((k) => {
      k.b.push().rotateY(s * 0.35);
      k.b.blob(15, 1.5, 7, 2, SKIN_FIN, s * 14, 0, -2);
      k.b.blob(9, 1.1, 5, 2, SKIN_FIN, s * 27, -0.4, -6);
      for (let i = 0; i < 4; i++) k.b.sphere(0.6, 6, 4, MARK, s * (8 + i * 6), 1.1 - i * 0.12, -1 - i * 1.4);
      k.b.pop();
    });
    g.position.set(s * 21, -25, 20);
    node.add(g);
    fins.push({ g, side: s });
  }
  const tail = z.piece((k) => {
    k.b.blob(3.6, 2.6, 9, 2, SKIN, 0, 0, -5);
    for (const s of [-1, 1]) {
      k.b.push().translate(0, 0, -11).rotateY(s * 0.5);
      k.b.blob(13, 1.3, 6.5, 2, SKIN_FIN, s * 11, 0, -3);
      k.b.pop();
      for (let i = 0; i < 3; i++) k.b.sphere(0.6, 6, 4, MARK, s * (6 + i * 5), 1.2, -13 - i * 2.2);
    }
  });
  tail.position.set(0, -14.5, NOSE_Z - BODY_LEN + 6);
  node.add(tail);

  // ── who lives here ──
  const suli = z.npcs.add('suli', V(3.2, backY(3.2, -1.5), -1.5), 0.4, node);
  void suli;
  const wake = V(0, backY(0, 8.6) + 0.05, 8.6);
  shrineCrown(z, node, V(0, backY(0, 4), 4), 'mossback_shrine');
  const shrine = z.h.sites.set('mossback_shrine', wake, { radius: 15, halfHeight: 12, yaw: 0, anchor: node, platform: plat });
  const back = z.h.sites.set('mossback', V(0, 0, 0), { radius: 36, halfHeight: 24, anchor: node, platform: plat });
  // the ways on and off: the Great Updraft lifts you to him (zoneDeep), his blowhole throws you ashore at Heights Dock
  z.ways.addMover('mossback', 'Old Mossback', back);
  z.ways.addShrine('mossback_shrine', shrine.pos, 'mossback');
  const landing = z.h.sites.get('heights_landing');
  if (landing) {
    const hole = z.h.sites.set('mossback_blowhole', blow, { anchor: node, platform: plat });
    z.ways.add({
      id: 'mossback:blowhole-heights_dock', kind: 'vent', noun: 'Blowhole', oneWay: true, speed: 8,
      from: { place: 'mossback', pos: hole.pos }, to: { place: 'heights_dock', pos: landing.pos },
    });
    z.ways.add({
      id: 'mossback:heights_dock-board', kind: 'mover', oneWay: true, label: 'Wait at the Heights Dock pier for Old Mossback',
      from: { place: 'heights_dock', pos: landing.pos }, to: { place: 'mossback', pos: shrine.pos },
    });
  }
  z.h.sites.addInteractable({ id: 'windshrine_mossback_shrine', kind: 'shrine', pos: V(0, backY(0, 4) + 1, 4), name: "Mossback's Shrine", verb: 'Attune', radius: 3.6, markerY: 2.2, anchor: node });
  // the waypoint for "catch him" rides on the back of his island, the end nearest the Great Updraft
  z.h.sites.set('hint_mossback_landed', V(-4, backY(-4, -16) + 1, -16), { anchor: node, platform: plat });

  // As he settles by the column, his wake rolls over the gap to the back meadow.
  // The bend starts outside the neutral spiral so it is an exit the rider chooses.
  const rest = swimPath(STOP_UP, new Vector3());
  const forward = swimPath(STOP_UP + 0.004, new Vector3()).sub(rest);
  const yaw = Math.atan2(forward.x, forward.z);
  const g = GREAT_UPDRAFT;
  const mouth = V(g.x - 11.6, g.y1 - 2.7, g.z + 9.2);
  const meadow = V(-4, backY(-4, -11) + 2.1, -11).applyAxisAngle(V(0, 1, 0), yaw).add(rest);
  const wakeLine = [
    mouth, mouth.clone().lerp(meadow, 0.35).add(V(0, 2, 3)),
    mouth.clone().lerp(meadow, 0.72).add(V(0, 1.2, 1)), meadow,
  ];
  const tow = z.h.flows.addRiver('great_updraft', wakeLine, 6.1, 18, false, { exitSpeed: 6.5 });
  z.h.world.clearFlyingRocks(tow.pts, 6);

  // ── the swim ──
  let u = 0.62; // lap fraction
  let dwell = 0;
  let landed = false;
  let puff = 0;
  let blowCool = 0;
  let pace = 1;
  const place = (t: number) => {
    swimPath(u, _p);
    swimPath(u + 0.004, _q);
    node.position.set(_p.x, _p.y + Math.sin(t * 0.33) * 1.6, _p.z);
    node.rotation.y = Math.atan2(_q.x - _p.x, _q.z - _p.z);
    for (const f of fins) {
      f.g.rotation.z = f.side * (0.12 + Math.sin(t * 0.7 + (f.side > 0 ? 0 : 0.5)) * 0.24);
      f.g.rotation.y = Math.sin(t * 0.7 + 1.2) * 0.1 * f.side;
    }
    tail.rotation.x = Math.sin(t * 0.7 + 2) * 0.2;
    tail.rotation.y = Math.sin(t * 0.35) * 0.12;
  };
  place(0);
  plat.sync(1 / 60, false);

  z.ticks.push((dt, ctx) => {
    const { rpg, player } = ctx;
    const called = rpg.flag('mossback_called') > 0;
    const everLanded = rpg.flag('mossback_landed') > 0;
    // he waits over the Great Updraft until the Warden has caught him once
    const holdUp = called && !everLanded;
    if (holdUp && dwell > 0 && Math.abs(u - STOP_UP) > 1e-6) dwell = 0;
    if (dwell > 0) {
      dwell -= dt;
    } else {
      const before = u;
      // he hurries to the updraft when called, and stretches out with a rider aboard who is not fighting (it is a long lap to the dock)
      const want = holdUp ? 2.2 : player.platform === plat && !rpg.inCombat ? 1.9 : 1;
      pace += (want - pace) * Math.min(1, dt * 0.6);
      const speed = CRUISE * pace;
      u = (u + (speed * dt) / LAP) % 1;
      for (const stop of [STOP_DOCK, STOP_UP]) {
        if (holdUp && stop === STOP_DOCK) continue;
        const crossed = before < stop ? u >= stop && u - before < 0.5 : before > 0.9 && u >= stop && u < 0.5;
        if (crossed) {
          u = stop;
          dwell = stop === STOP_UP ? 26 : 34;
        }
      }
    }
    if (holdUp && Math.abs(u - STOP_UP) < 1e-6) dwell = Math.max(dwell, 1);
    tow.active = dwell > 0 && Math.abs(u - STOP_UP) < 1e-6 && rpg.unlocked('great_updraft');
    place(z.time);
    plat.sync(Math.max(dt, 1e-3));

    // first landing
    const on = player.platform === plat;
    // he can swim over someone hanging in the air (a rider in the Great Updraft) and take her inside his hull:
    // found standing in his belly, she is set on his back
    if (on) {
      node.worldToLocal(_q.copy(player.pos));
      if (_q.y < -22) {
        const k = Math.min(1, 0.7 / Math.max(1e-3, Math.hypot(_q.x / BACK.rx, (_q.z - BACK.cz) / BACK.rz)));
        const lx = _q.x * k;
        const lz = BACK.cz + (_q.z - BACK.cz) * k;
        player.teleport(node.localToWorld(_q.set(lx, backY(lx, lz) + 0.3, lz)).clone(), player.yaw);
      }
    }
    if (on && !landed) {
      landed = true;
      if (!everLanded) bus.emit('questFlag', { flag: 'mossback_landed' });
      ctx.fx.ring(player.pos, 0.6, 7, 0.8, COL.cyan, 0.5);
    }
    if (!on && landed && player.pos.distanceToSquared(node.position) > 70 * 70) landed = false;

    // the blowhole breathes; beside the dock it will throw you ashore
    const atDock = dwell > 0 && Math.abs(u - STOP_DOCK) < 1e-6;
    puff -= dt;
    blowCool = Math.max(0, blowCool - dt);
    node.localToWorld(_p.copy(blow));
    if (player.pos.distanceToSquared(_p) < 120 * 120 && puff <= 0) {
      puff = atDock ? 0.35 : 3.2;
      ctx.fx.burst(_q.copy(_p).setY(_p.y + 0.4), atDock ? 10 : 30, COL.cyan, atDock ? 9 : 14, 0.12, 1.1, -6);
      if (!atDock) ctx.fx.poof(_q.setY(_p.y + 3), 2.4);
    }
    const dock = atDock ? z.h.sites.get('heights_landing')?.pos : undefined;
    if (atDock && dock && blowCool <= 0 && !player.launched && (player.mode === 'foot' || player.mode === 'board')) {
      const dx = player.pos.x - _p.x;
      const dz = player.pos.z - _p.z;
      if (dx * dx + dz * dz < 2.2 * 2.2 && Math.abs(player.pos.y - _p.y) < 2.4) {
        blowCool = 3;
        player.rideGust(dock, 12, 2.8);
        ctx.fx.ring(_p, 0.8, 7, 0.6, COL.cyan, 0.6);
        ctx.fx.burst(_p, 40, COL.cyan, 16, 0.12, 0.9, -8);
      }
    }
  });
}
