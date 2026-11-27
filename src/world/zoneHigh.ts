/**
 * The Gale Heights: Heights Dock where Mossback rests, the three wind
 * shrines and the Gale Ring that carries you between them, the kite
 * pirates' camp and Crow's Perch.
 */
import { Vector3 } from 'three';
import { bus } from '../core/events';
import { C, ROOFS, type Kit } from './kit';
import { leviathanPath } from './layout';
import { softLights } from './skyways';
import { STOP_DOCK } from './zoneMovers';
import { TAU, V, type Zone } from './zone';

export function buildHeights(z: Zone): void {
  heightsDock(z);
  beacon(z, 'shrine_ember', 'Shrine of Embers', 0xff9a3a, 0);
  beacon(z, 'shrine_gale', 'Shrine of Gales', 0x6ae8ff, 1);
  beacon(z, 'shrine_echo', 'Shrine of Echoes', 0xffe08a, 2);
  galeRing(z);
  kiteCamp(z);
  crowsPerch(z);
}

// ───────────────────────── Heights Dock ─────────────────────────

function heightsDock(z: Zone): void {
  const id = 'heights_dock';
  const rng = z.rng;
  const d = z.isl(id).def;
  z.shrine(id, 5, -6, 'heights_dock', 24, -2.4, 'Heights Dock Shrine');
  // Brother Hesk's hermitage
  z.put(id, -5.5, -7, 0.7, 4.6).cottage(rng, { w: 4.8, d: 4.2, floors: 1, roof: ROOFS[2], sign: C.mustard, chimney: true });
  z.npc('hesk', id, -1.5, -2.5, 0.5);
  z.put(id, 6.5, 5, 0, 1.4).campfire();
  z.put(id, -8, 4, 0.4).lampPost();
  z.put(id, 9, -1, 2).lampPost();
  // prayer flags from a tall mast to the rim
  const mast = z.pt(id, 0, 0);
  const mk = z.kit(id).at(mast.x, mast.y, mast.z, 0);
  mk.b.cyl(0.14, 0.24, 11, 6, { color: [C.timberDark, C.timber] }, 0, -0.3, 0);
  mk.b.sphere(0.34, 8, 6, { color: C.brass, kind: 7 }, 0, 10.9, 0);
  mk.solid(0, 3, 0, 0.25, 3.2, 0.25);
  mk.at(0, 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    const p = z.pt(id, Math.cos(a) * 15, Math.sin(a) * 15);
    mk.bunting(V(mast.x, mast.y + 10.4, mast.z), V(p.x, p.y + 2.6, p.z), 12, 1.6);
    mk.b.cyl(0.07, 0.1, 2.9, 5, { color: C.timber }, p.x, p.y - 0.2, p.z);
  }
  // the landing: a pier reaching toward where Old Mossback rests
  const stop = leviathanPath(STOP_DOCK, new Vector3());
  const edge = z.rim(id, stop.x, stop.z, 0.92);
  const yaw = Math.atan2(stop.x - edge.x, stop.z - edge.z);
  z.h.world.addClearing(id, edge.x, edge.z, 5);
  const pk = z.kit(id).at(edge.x - Math.sin(yaw) * 2, edge.y + 0.25, edge.z - Math.cos(yaw) * 2, yaw);
  pk.pier(7, 4.4);
  pk.lantern(-2.4, 2.4, 6.4, 1.4, C.glowCyan);
  pk.lantern(2.4, 2.4, 6.4, 1.4, C.glowCyan);
  pk.b.cyl(0.06, 0.08, 2.4, 5, { color: C.timber }, -2.4, 0, 6.4).cyl(0.06, 0.08, 2.4, 5, { color: C.timber }, 2.4, 0, 6.4);
  z.site('heights_landing', V(edge.x, edge.y + 0.4, edge.z), 0, yaw + Math.PI);
  void d;
}

// ───────────────────────── the three wind shrines ─────────────────────────

/** A shrine the quest lights: dark until used, then a beacon seen across the Heights. */
function beacon(z: Zone, id: string, name: string, color: number, style: number): void {
  const rng = z.rng;
  const c = z.pt(id, 0, 0);
  const k = z.put(id, 0, 0, style * 0.7, 12.5);
  const b = k.b;
  // a broad stepped dais ringed by tall old stones, lamp-posts and flag lines beyond
  b.cyl(10.4, 11.2, 0.5, 26, { color: C.stoneCool, kind: 2, ao: [0.55, 1], jitter: 0.05 }, 0, -0.3, 0);
  b.cyl(7.2, 7.8, 0.45, 22, { color: [0xb8a0a4, 0xdccac0], kind: 2, ao: [0.7, 1], jitter: 0.04 }, 0, 0.2, 0);
  b.cyl(4.2, 4.6, 0.4, 18, { color: C.stone, kind: 2, ao: [0.7, 1], jitter: 0.04 }, 0, 0.65, 0);
  b.torus(6.9, 0.12, 5, 36, { color: C.glowCyan, kind: 4, emissive: 1.1 }, 0, 0.66, 0);
  b.torus(3.9, 0.1, 5, 28, { color: C.glowCyan, kind: 4, emissive: 1.1 }, 0, 1.06, 0);
  k.walk.cyl(10.4, 11.2, 0.5, 16, { color: 0 }, 0, -0.3, 0).cyl(7.2, 7.8, 0.45, 14, { color: 0 }, 0, 0.2, 0).cyl(4.2, 4.6, 0.4, 12, { color: 0 }, 0, 0.65, 0);
  const tops: Vector3[] = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const x = Math.cos(a) * 10.6;
    const zz = Math.sin(a) * 10.6;
    const h = 8 + (i % 3) * 2.2;
    b.push().translate(x, -0.3, zz).rotateY(-a).rotateZ(0.05);
    b.cyl(0.6, 0.95, h, 6, { color: [0xa08a94, 0xd8c4bc], kind: 2, ao: [0.5, 1], jitter: 0.05 });
    b.cyl(1.0, 0.7, 0.5, 6, { color: C.stoneCool, kind: 2 }, 0, h, 0);
    b.box(0.14, h * 0.4, 0.7, { color: C.glowCyan, kind: 4, emissive: 1.3 }, -0.72, h * 0.5, 0);
    b.pop();
    k.solid(x, 3.4, zz, 0.75, 3.8, 0.75, 'stone');
    k.banner(Math.cos(a) * 9.7, h - 0.8, Math.sin(a) * 9.7, 0.9, 3.4, i % 2 ? 0xfff0d8 : color, i % 2 ? color : 0xfff0d8, -a + Math.PI / 2);
    tops.push(k.world(x, h - 0.2, zz));
  }
  // lintels between alternate stones
  for (let i = 0; i < 9; i += 3) {
    const a0 = (i / 9) * TAU;
    const a1 = ((i + 1) / 9) * TAU;
    b.beam(V(Math.cos(a0) * 10.6, 8, Math.sin(a0) * 10.6), V(Math.cos(a1) * 10.6, 8, Math.sin(a1) * 10.6), 0.8, { color: [0xa08a94, 0xd8c4bc], kind: 2 });
  }
  // an outer ring of lamps, with prayer flags strung up to the stones
  const isl = z.isl(id);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + style * 0.7 + 0.35;
    const lx = Math.cos(a) * 17.5;
    const lz = Math.sin(a) * 17.5;
    const p = z.pt(id, lx, lz);
    if (isl.topY(p.x, p.z) === null) continue;
    z.h.world.addClearing(id, p.x, p.z, 1.2);
    const lk = z.kit(id).at(p.x, p.y, p.z, 0);
    lk.b.cyl(0.08, 0.12, 4.2, 5, { color: [C.timberDark, C.timber] }, 0, -0.2, 0);
    lk.lantern(0, 3.9, 0.3, 1.4, i % 2 ? C.glowWarm : color);
    lk.solid(0, 2, 0, 0.14, 2, 0.14);
    lk.at(0, 0, 0, 0).bunting(V(p.x, p.y + 4, p.z), tops[i], 9, 1.2, [color, 0xfff0d8, C.mustard, C.rose]);
  }
  k.at(c.x, c.y, c.z, style * 0.7);
  // the heart of it
  const flame = z.piece((kk) => {
    const fb = kk.b;
    if (style === 0) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        fb.cone(0.5 - (i % 2) * 0.12, 2.0 + (i % 3) * 0.6, 5, { color: [0xff8a2a, 0xfff0a0], kind: 4, emissive: 3 }, Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      }
      fb.cone(0.7, 3.4, 6, { color: [0xffb040, 0xffffff], kind: 4, emissive: 3.4 });
    } else if (style === 1) {
      fb.sphere(0.8, 10, 8, { color: [0x6ae8ff, 0xffffff], kind: 4, emissive: 3.2 }, 0, 1.2, 0);
      for (let i = 0; i < 3; i++) fb.torus(1.3 + i * 0.5, 0.07, 5, 24, { color: 0x9af4ff, kind: 4, emissive: 2.4 }, 0, 1.2, 0);
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        fb.cyl(0.09, 0.09, 1.6 + (i % 3) * 0.5, 6, { color: [0xffe08a, 0xffffff], kind: 4, emissive: 3 }, Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8);
      }
      fb.sphere(0.4, 8, 6, { color: 0xffffff, kind: 4, emissive: 3.4 }, 0, 1.4, 0);
    }
  }, false);
  flame.position.set(c.x, c.y + 3.0, c.z);
  if (style !== 0) z.spin.push(flame);
  if (style === 0) {
    // a brazier bowl on three legs
    b.lathe([[0.01, 1.8], [0.9, 1.8], [1.9, 2.8], [1.8, 2.9], [0.01, 2.2]], 12, { color: [0xc8862f, 0xffd878], kind: 7 });
    for (let i = 0; i < 3; i++) b.beam(V(Math.cos(i * 2.1) * 1.6, 1.0, Math.sin(i * 2.1) * 1.6), V(Math.cos(i * 2.1) * 0.7, 2.0, Math.sin(i * 2.1) * 0.7), 0.2, { color: C.iron });
  } else if (style === 1) {
    // a wind-spire: a needle with a ring of vanes
    b.cyl(0.14, 0.6, 7.4, 6, { color: [0xa08a94, 0xe8d8cc], kind: 2 }, 0, 1.0, 0);
    for (let i = 0; i < 4; i++) {
      b.push().translate(0, 6.2, 0).rotateY((i / 4) * TAU);
      b.box(1.6, 0.06, 0.5, { color: [0xd8f4f8, 0xffffff] }, 1.0, 0, 0);
      b.pop();
    }
  } else {
    // a ring of hanging chime-pipes under a stone lintel
    for (const s of [-1, 1]) b.cyl(0.34, 0.5, 5.6, 6, { color: [0xa08a94, 0xd8c4bc], kind: 2 }, s * 2.1, 1.0, 0);
    b.box(5.2, 0.6, 0.9, { color: C.stoneCool, kind: 2 }, 0, 6.6, 0);
  }
  k.solid(0, 1.8, 0, 1.2, 1.6, 1.2, 'stone');
  const beam = softLights(z.h.scene, [{ pos: V(c.x, c.y + 0.8, c.z), r: 13, color, power: 0.55 }], [{ top: V(c.x, c.y + 150, c.z), height: 148, rTop: 2.4, rBot: 1.6, color, power: 0.9 }]);
  let lit = false;
  const show = () => {
    flame.visible = lit;
    if (beam) beam.visible = lit;
  };
  show();
  const flag = `lit:${id}`;
  z.questObject(id, V(c.x + Math.sin(style * 0.7) * 2.8, c.y + 1.9, c.z + Math.cos(style * 0.7) * 2.8), name, 'Light', {
    radius: 4,
    onUse: () => {
      lit = true;
      show();
      bus.emit('questFlag', { flag });
      const fx = z.ctx?.fx;
      if (!fx) return;
      const rgb: [number, number, number] = [((color >> 16) & 255) / 80, ((color >> 8) & 255) / 80, (color & 255) / 80];
      fx.pillar(V(c.x, c.y + 1, c.z), rgb, 60, 120);
      for (let i = 0; i < 3; i++) fx.ring(V(c.x, c.y + 1, c.z), 1 + i * 2, 16 + i * 12, 1 + i * 0.4, rgb, 0.6);
    },
  });
  z.onBind.push((ctx) => {
    if (ctx.rpg.flag(flag) > 0 || ctx.rpg.unlocked('cinder_gull')) {
      lit = true;
      show();
    }
  });
  // pirate clutter: they have been camping on holy ground
  const cl = z.put(id, 15, 7, 0.4, 2);
  cl.crate(0.8).barrel(1, 0, 0.3).crate(0.6, -0.2, 0, 0.9, 0.5);
  z.put(id, -15, 9, 2.2, 3.4).tent(C.red, 1.2);
  z.put(id, -12.5, 13.5, 0, 1.3).campfire();
  void rng;
}

// ───────────────────────── the Gale Ring ─────────────────────────

/** A ribboned arch where a wind river can be caught. */
function windGate(k: Kit): void {
  for (const s of [-1, 1]) {
    k.b.push().translate(s * 3, -0.3, 0).rotateZ(-s * 0.12);
    k.b.cyl(0.1, 0.16, 6.2, 6, { color: [C.timberDark, C.timber] });
    k.b.pop();
    k.banner(s * 2.4, 5.6, 0, 0.5, 2.4, C.glowCyan, 0xfff0d8, 0);
    k.lantern(s * 3.4, 5.4, 0, 1.3, C.glowCyan);
    k.solid(s * 3, 2.5, 0, 0.2, 3, 0.2);
  }
}

/** A wind river from island `a`'s rim to island `b`'s rim, arcing through `mid` offset. */
function leg(z: Zone, id: string, a: string, b: string, bow: Vector3, active = true): void {
  const A = z.isl(a).def;
  const B = z.isl(b).def;
  const p0 = z.rim(a, B.x + bow.x * 0.6, B.z + bow.z * 0.6, 0.96);
  const p3 = z.rim(b, A.x + bow.x * 0.6, A.z + bow.z * 0.6, 0.8);
  const dir = p3.clone().sub(p0).setY(0).normalize();
  const start = V(p0.x - dir.x * 2, p0.y + 1.6, p0.z - dir.z * 2);
  const m = p0.clone().lerp(p3, 0.5).add(bow);
  z.river(id, [start, V(p0.x + dir.x * 5, p0.y + 3, p0.z + dir.z * 5), p0.clone().lerp(m, 0.6).setY(p0.y + (m.y - p0.y) * 0.7 + 3), m, p3.clone().lerp(m, 0.45).setY(Math.max(p3.y + 9, m.y - 4)), V(p3.x - dir.x * 6, p3.y + 7, p3.z - dir.z * 6), V(p3.x + dir.x * 4, p3.y + 3.2, p3.z + dir.z * 4)], 6.5, 28, active);
  const yaw = Math.atan2(dir.x, dir.z);
  z.h.world.addClearing(a, p0.x - dir.x * 3.5, p0.z - dir.z * 3.5, 3.4);
  windGate(z.kit(a).at(p0.x - dir.x * 3.5, p0.y, p0.z - dir.z * 3.5, yaw));
}

function galeRing(z: Zone): void {
  leg(z, 'gale_ring_1', 'heights_dock', 'shrine_ember', V(30, 18, 10));
  // north of the Cinder Gull's patrol
  leg(z, 'gale_ring_2', 'shrine_ember', 'shrine_gale', V(0, 20, -44));
  leg(z, 'gale_ring_3', 'shrine_gale', 'shrine_echo', V(-52, 18, 0));
  leg(z, 'gale_ring_4', 'shrine_echo', 'heights_dock', V(20, 6, 64));
  // and out to the far perch
  leg(z, 'perch_run', 'shrine_echo', 'crows_perch', V(-10, 14, 20));
  leg(z, 'perch_return', 'crows_perch', 'shrine_echo', V(24, 10, -12));
}

// ───────────────────────── Kite Camp ─────────────────────────

function kiteCamp(z: Zone): void {
  const id = 'kite_camp';
  const rng = z.rng;
  // a palisade horseshoe open to the east
  for (let i = 0; i < 22; i++) {
    const a = 0.7 + (i / 21) * (TAU - 1.4);
    const k = z.put(id, Math.cos(a) * 20, Math.sin(a) * 20, -a, 0);
    const h = rng.range(3.2, 4.4);
    k.b.cyl(0.26, 0.34, h, 6, { color: [C.timberDark, C.timber], ao: [0.6, 1] }, 0, -0.3, -1).cyl(0.26, 0.34, h * 0.9, 6, { color: [C.timberDark, C.timber], ao: [0.6, 1] }, 0, -0.3, 0).cyl(0.26, 0.34, h, 6, { color: [C.timberDark, C.timber], ao: [0.6, 1] }, 0, -0.3, 1);
    k.b.cone(0.3, 0.6, 6, { color: C.timber }, 0, h - 0.3, -1).cone(0.3, 0.6, 6, { color: C.timber }, 0, h - 0.3, 1);
    k.solid(0, 1.8, 0, 0.35, 2.2, 1.6);
  }
  z.put(id, -4, -3, 0.5, 7).tent(C.red, 1.6);
  z.put(id, 7, 6, -0.8, 5).tent(C.plum, 1.2);
  z.put(id, -9, 8, 1.9, 5).tent(C.red, 1.1);
  z.put(id, 5, -9, 2.6, 5).tent(C.mustard, 1.0);
  z.put(id, 1, 2, 0, 2).campfire();
  // kite racks: the raiders' wings drying on frames
  for (let i = 0; i < 3; i++) {
    const k = z.put(id, -12 + i * 5, -11, 0.2, 2.4);
    for (const s of [-1, 1]) k.b.cyl(0.07, 0.09, 3, 5, { color: C.timber }, s * 1.8, 0, 0);
    k.b.box(3.8, 0.08, 0.08, { color: C.timber }, 0, 2.9, 0);
    const col = [C.red, C.plum, C.mustard][i];
    k.cloth.tri(V(-1.7, 2.85, 0), V(1.7, 2.85, 0), V(0, 0.5, 0.25), { color: [0x3a2a34, col], kind: 3, sway: 0.25, sss: 0.7, ao: 1 }, true);
    k.solid(0, 1.4, 0, 1.9, 1.5, 0.2);
  }
  const mast = z.put(id, 12, -2, 0);
  mast.b.cyl(0.14, 0.22, 12, 6, { color: [C.timberDark, C.timber] }, 0, -0.3, 0);
  mast.banner(1.2, 11.4, 0, 2.2, 2.8, C.red, 0x3a2a34);
  mast.solid(0, 3, 0, 0.25, 3.2, 0.25);
  const cc = z.put(id, 9, 10, 0.3, 2.6);
  cc.crate(1).crate(0.8, 1.1, 0, 0.3, 0.4).barrel(-1.1, 0, 0.5).barrel(-1.2, 0, -0.5, 0.85).crate(0.7, 0.3, 1.0, 0.1, 0.2);
  // the way in: a glow bridge from Heights Dock, down across the gap
  const hd = z.isl('heights_dock').def;
  const kc = z.isl(id).def;
  const a = z.rim('heights_dock', kc.x, kc.z - 30, 0.93);
  const b = z.rim(id, hd.x, hd.z, 0.9);
  a.y += 0.25;
  b.y += 0.25;
  const m = a.clone().lerp(b, 0.5);
  m.y += 5;
  z.glow([a, a.clone().lerp(m, 0.5).setY(a.y + 1.5), m, b]);
}

// ───────────────────────── Crow's Perch ─────────────────────────

function crowsPerch(z: Zone): void {
  const id = 'crows_perch';
  const rng = z.rng;
  const c = z.pt(id, 0, 0);
  const k = z.put(id, 0, 0, 0.3, 5);
  // the old signal brazier on a stone drum
  k.b.cyl(2.2, 2.6, 1.4, 12, { color: C.stoneCool, kind: 2, ao: [0.55, 1], jitter: 0.05 }, 0, -0.2, 0);
  k.b.lathe([[0.01, 1.3], [0.8, 1.3], [1.5, 2.1], [1.4, 2.2], [0.01, 1.6]], 12, { color: [0xc8862f, 0xffd878], kind: 7 });
  k.solid(0, 0.6, 0, 1.9, 0.8, 1.9, 'stone');
  for (let i = 0; i < 4; i++) z.put(id, Math.cos(i * 1.6 + 0.4) * 8, Math.sin(i * 1.6 + 0.4) * 8, i, 1.5).pillar(rng, rng.range(3, 5), i === 2);
  const fire = z.piece((kk) => {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      kk.b.cone(0.45, 1.8 + (i % 3) * 0.5, 5, { color: [0xff8a2a, 0xfff0a0], kind: 4, emissive: 3 }, Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
    }
    kk.b.cone(0.6, 3, 6, { color: [0xffb040, 0xffffff], kind: 4, emissive: 3.4 });
  }, false);
  fire.position.set(c.x, c.y + 2.0, c.z);
  const beam = softLights(z.h.scene, [{ pos: V(c.x, c.y + 0.4, c.z), r: 12, color: 0xff9a3a, power: 0.55 }], [{ top: V(c.x, c.y + 120, c.z), height: 118, rTop: 2, rBot: 1.4, color: 0xffb060, power: 0.8 }]);
  let lit = false;
  const show = () => {
    fire.visible = lit;
    if (beam) beam.visible = lit;
  };
  show();
  z.questObject('crows_brazier', V(c.x + 2.6, c.y + 1, c.z), 'Signal Brazier', 'Light', {
    radius: 3.4,
    onUse: () => {
      lit = true;
      show();
      bus.emit('questFlag', { flag: 'lit:crows_brazier' });
      z.ctx?.fx.pillar(V(c.x, c.y + 2, c.z), [3, 1.6, 0.6], 50, 100);
    },
  });
  z.onBind.push((ctx) => {
    if (ctx.rpg.flag('lit:crows_brazier') > 0) {
      lit = true;
      show();
    }
  });
  z.shrine(id, -8, -6, 'crows_perch', 26, 0.7, "Crow's Perch Shrine");
}
