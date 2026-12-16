/**
 * Below the road: the Rootvault (the dungeon in Anchorhold's keel) and the
 * Underglow (Fisher's Cove, the Sunken Belfry and the Great Updraft,
 * Smugglers' Hollow) with the low winds that tie them together.
 */
import { Vector3 } from 'three';
import { GREAT_UPDRAFT } from './layout';
import { C, ROOFS, type Kit } from './kit';
import { TAU, V, type Zone } from './zone';

const ROOT: [number, number] = [0x6e4a3a, 0xa87a58];
const GALLERY_NAMES = ['the Root Gallery', 'the Lantern Gallery', 'the Keel Gallery'];

export function buildDeep(z: Zone): void {
  rootvault(z);
  fisherCove(z);
  belfry(z);
  hollow(z);
  lowWinds(z);
}

// ───────────────────────── the Rootvault ─────────────────────────

/** A hanging stone floor: rune rings, lamp pods round the edge, roots tying it to the wall. */
function vaultFloor(k: Kit, r: number, wallR: number, rng: Zone['rng'], warm: boolean, pools: Zone['pools']): void {
  const b = k.b;
  b.cyl(r, r - 1.2, 1.6, 28, { color: C.stoneCool, kind: 2, ao: [0.5, 1], jitter: 0.05 }, 0, -1.6, 0);
  b.cyl(r - 0.3, r - 0.3, 0.06, 28, { color: [0x9a7c80, 0xb89a98], kind: 6, jitter: 0.05 }, 0, -0.02, 0);
  const glow = warm ? 0xffb860 : 0x4ad8f0;
  b.ring(r - 1.4, 0.16, 5, 40, { color: glow, kind: 4, emissive: 0.9 }, 0, 0.0, 0);
  b.ring(r * 0.5, 0.13, 5, 30, { color: glow, kind: 4, emissive: 0.8 }, 0, 0.0, 0);
  b.cyl(1.5, 1.5, 0.05, 14, { color: [0x6a5068, 0x8a6c80], kind: 2 }, 0, 0.03, 0);
  b.ring(1.5, 0.1, 5, 18, { color: glow, kind: 4, emissive: 0.9 }, 0, 0.03, 0);
  pools.push({ pos: k.world(0, 0.1, 0), r: r * 0.95, color: glow, power: 0.3 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    b.push().translate(Math.cos(a) * r * 0.75, 0.06, Math.sin(a) * r * 0.75).rotateY(-a);
    b.box(r * 0.42, 0.05, 0.12, { color: glow, kind: 4, emissive: 0.8 });
    b.pop();
  }
  // lamp pods and stubs of old pillars round the rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.2;
    const x = Math.cos(a) * (r - 0.7);
    const zz = Math.sin(a) * (r - 0.7);
    if (i % 2 === 0) {
      b.cyl(0.3, 0.42, rng.range(0.8, 2.6), 6, { color: C.stoneCool, kind: 2, ao: [0.6, 1] }, x, 0, zz);
    } else {
      b.cyl(0.07, 0.1, 1.5, 5, { color: ROOT }, x, 0, zz);
      b.blob(0.34, 0.42, 0.34, 1, { color: [glow, 0xffffff], kind: 4, emissive: 2.8 }, x, 1.75, zz);
      k.light(x, 1.8, zz, 2.4, glow);
      pools.push({ pos: k.world(x, 0.09, zz), r: 5.5, color: glow, power: 0.5 });
    }
  }
  // roots: thick, twisting, from the floor's underside up into the wall
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rng.range(-0.3, 0.3);
    const p0 = V(Math.cos(a) * (r - 1), -1.0, Math.sin(a) * (r - 1));
    const p1 = V(Math.cos(a + 0.2) * (wallR - 1), 2.5 + rng.range(0, 2), Math.sin(a + 0.2) * (wallR - 1));
    const p2 = V(Math.cos(a + 0.35) * (wallR + 2.5), 9 + rng.range(0, 5), Math.sin(a + 0.35) * (wallR + 2.5));
    b.pole(p0, p1, 0.5, 6, { color: ROOT, ao: [0.6, 1], lump: [0.12, 0.8] }, 0.42);
    b.pole(p1, p2, 0.42, 6, { color: ROOT, ao: [0.7, 1], lump: [0.12, 0.8] }, 0.26);
    // glowing sap beads on the roots
    const m = p0.clone().lerp(p1, 0.6);
    b.sphere(0.2, 6, 5, { color: glow, kind: 4, emissive: 2.4 }, m.x, m.y + 0.5, m.z);
  }
}

function rootvault(z: Zone): void {
  const id = 'anchorhold';
  const isl = z.isl(id);
  const d = isl.def;
  const rng = z.rng;
  let minR = Infinity;
  for (let i = 0; i < 64; i++) minR = Math.min(minR, isl.rimR((i / 64) * TAU) * (d.hole! / d.r));
  const R = minR - 3.8;
  const top = d.y;
  const heartY = isl.bottomY - 7;
  const step = (top - 26 - heartY) / 3.2;
  const levels = [top - 26, top - 26 - step, top - 26 - step * 2];
  const cx = d.x;
  const cz = d.z;
  const k = z.kit('rootvault');

  // the way in: a vent on the lip, just inside the old gatehouse
  const lip = z.pt(id, 0, d.hole! + 3.2);
  const first = V(cx + 2, levels[0] + 0.3, cz + R * 0.45);
  z.ventAt(z.put(id, 0, d.hole! + 3.2, 0, 2.2), lip, first, 6, 2.6, { from: id, to: 'rootvault_g1', id: 'vent:anchorhold-rootvault_g1' });

  z.shafts.push({ top: V(cx + 3, top + 2, cz - 2), height: 34, rTop: minR * 0.8, rBot: R * 0.75, color: 0xffd8a0, power: 0.3 });
  z.shafts.push({ top: V(cx, isl.bottomY + 4, cz), height: 12, rTop: 7, rBot: 13, color: 0x8af0ff, power: 0.16 });
  z.pools.push({ pos: V(cx, heartY + 0.1, cz), r: 16, color: 0x8af0ff, power: 0.2 });
  const names = ['rootvault_g1', 'rootvault_g2', 'rootvault_g3'];
  levels.forEach((y, i) => {
    k.at(cx, y, cz, i * 1.1);
    vaultFloor(k, R, minR, rng, i === 1, z.pools);
    wallRing(z, k, cx, y, cz, (a) => isl.rimR(a) * (d.hole! / d.r), i);
    z.h.physics.addCylinder(cx, y - 1.6, cz, R, 1.6);
    z.site(names[i], V(cx, y, cz), R, 0, 7);
    // the floor and its diving board, which reaches 2.7 m past the edge
    z.ways.addFloor(names[i], GALLERY_NAMES[i], V(cx, y, cz), R + 2.8);
    // a few crates of the old builders, a broken arch
    k.at(cx + Math.cos(i * 2.1) * (R - 3.5), y, cz + Math.sin(i * 2.1) * (R - 3.5), i * 0.9);
    k.ruinArch(rng, 4.4, 3.2, false);
    k.at(cx + Math.cos(i * 2.1 + 2.6) * (R - 2.6), y, cz + Math.sin(i * 2.1 + 2.6) * (R - 2.6), i);
    k.crate(0.8).barrel(1.0, 0, 0.2);
    // the diving board and its vent, alternating sides
    const a = i * Math.PI + 0.6;
    const ox = Math.cos(a);
    const oz = Math.sin(a);
    const yaw = Math.atan2(ox, oz);
    k.at(cx + ox * (R - 0.6), y, cz + oz * (R - 0.6), yaw);
    k.b.box(2.6, 0.35, 3.6, { color: C.plank, ao: 0.9, jitter: 0.06 }, 0, -0.18, 1.5);
    k.b.box(2.9, 0.3, 0.3, { color: C.timber }, 0, -0.4, 0.2).box(0.3, 0.3, 3.4, { color: C.timber }, -1.1, -0.45, 1.5).box(0.3, 0.3, 3.4, { color: C.timber }, 1.1, -0.45, 1.5);
    z.h.physics.addBox(cx + ox * (R + 0.9), y - 0.18, cz + oz * (R + 0.9), 1.3, 0.18, 1.8, yaw, { surface: 'wood' });
    const vp = V(cx + ox * (R + 1.5), y, cz + oz * (R + 1.5));
    const nextY = i < 2 ? levels[i + 1] : heartY;
    const nr = i < 2 ? R : 17;
    // land on the far side of the next floor, well clear of this one's edge
    const to = V(cx + ox * (nr - 2.5) * (i < 2 ? 0.2 : 0.3) + ox * 4.2, nextY + 0.3, cz + oz * (nr - 2.5) * (i < 2 ? 0.2 : 0.3) + oz * 4.2);
    k.at(vp.x, vp.y, vp.z, 0);
    const next = i < 2 ? names[i + 1] : 'rootvault_heart';
    z.ventAt(k, vp, to, 5, i < 2 ? 2.5 : 3.2, {
      from: names[i], to: next, id: `vent:${names[i]}-${next}`,
      open: () => !z.ctx?.rpg.quests.isActive('mq05') || !!z.ctx.rpg.flag(names[i]),
    });
  });

  // the heart: a great disc hanging in open air under the keel
  k.at(cx, heartY, cz, 0.4);
  const b = k.b;
  const HR = 17;
  b.cyl(HR, HR - 2.5, 2.4, 32, { color: C.stoneDark, kind: 2, ao: [0.45, 1], jitter: 0.05 }, 0, -2.4, 0);
  b.cyl(HR - 0.4, HR - 0.4, 0.06, 32, { color: [0x7e6470, 0x9e8088], kind: 6, jitter: 0.05 }, 0, -0.02, 0);
  // the keel under it: a ragged cluster of hanging rock
  const rock = { color: [0x7a5a64, 0xc09a8c] as [number, number], kind: 2 as const, ao: [0.45, 0.95] as [number, number], lump: [0.22, 0.35] as [number, number], jitter: 0.08 };
  b.push().translate(0, -2.4, 0).rotateX(Math.PI);
  b.cone(HR - 2.6, 15, 14, rock);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.3;
    const rr = HR * (0.42 + (i % 3) * 0.14);
    b.cone(3.2 + (i % 4) * 0.9, 6 + ((i * 7) % 5) * 2.2, 7, rock, Math.cos(a) * rr, 0, Math.sin(a) * rr);
  }
  b.pop();
  // crystals of bound wind grow out of the underside
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.8;
    b.push().translate(Math.cos(a) * (HR - 4), -3.2, Math.sin(a) * (HR - 4)).rotateX(Math.PI).rotateZ(0.3);
    b.cone(0.5, 3.4, 5, { color: [0xffffff, 0x7ae8ff], kind: 4, emissive: 2.2 });
    b.pop();
  }
  for (const [rr, e] of [[HR - 1.6, 2.4], [HR * 0.62, 1.8], [HR * 0.3, 1.6]] as const) b.ring(rr, 0.2, 5, 44, { color: 0x4ad8f0, kind: 4, emissive: e * 0.5 }, 0, 0.0, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.push().translate(Math.cos(a) * HR * 0.8, 0.06, Math.sin(a) * HR * 0.8).rotateY(-a);
    b.box(HR * 0.34, 0.05, 0.2, { color: 0x4ad8f0, kind: 4, emissive: 0.9 });
    b.pop();
  }
  // great roots hold it up: from the rim up into the keel's mouth
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    const p0 = V(Math.cos(a) * (HR - 0.6), -1, Math.sin(a) * (HR - 0.6));
    const p1 = V(Math.cos(a + 0.25) * (HR + 3), 9, Math.sin(a + 0.25) * (HR + 3));
    const p2 = V(Math.cos(a + 0.5) * (minR + 4), 22, Math.sin(a + 0.5) * (minR + 4));
    b.pole(p0, p1, 0.75, 7, { color: ROOT, ao: [0.55, 1], lump: [0.16, 0.6] }, 0.6);
    b.pole(p1, p2, 0.6, 7, { color: ROOT, ao: [0.7, 1], lump: [0.16, 0.6] }, 0.4);
    const m = p0.clone().lerp(p1, 0.5);
    b.blob(0.4, 0.5, 0.4, 1, { color: [0xffc870, 0xfff4c0], kind: 4, emissive: 2.8 }, m.x, m.y - 0.9, m.z);
    k.light(m.x, m.y - 0.9, m.z, 3, 0xffc870);
    // a standing stone at each root's foot
    b.cyl(0.5, 0.7, 3 + (i % 3), 6, { color: C.stoneCool, kind: 2, ao: [0.5, 1] }, Math.cos(a) * (HR - 1.6), 0, Math.sin(a) * (HR - 1.6));
    k.solid(Math.cos(a) * (HR - 1.6), 1.6, Math.sin(a) * (HR - 1.6), 0.6, 1.8, 0.6, 'stone');
  }
  z.h.physics.addCylinder(cx, heartY - 2.4, cz, HR, 2.4);
  z.site('rootvault_heart', V(cx, heartY, cz), 16, 0, 9);
  z.ways.addFloor('rootvault_heart', 'the Heart of the Keel', V(cx, heartY, cz), HR);

  // the Chime of Depths on its plinth
  b.cyl(1.1, 1.4, 0.9, 10, { color: C.stone, kind: 2, ao: [0.6, 1] });
  k.solid(0, 0.45, 0, 1.0, 0.45, 1.0, 'stone');
  const chime = chimeNode(z, 0x8af4ff);
  chime.position.set(cx, heartY + 2.0, cz);
  z.spin.push(chime);
  z.questObject('chime_depths', V(cx, heartY + 1.0, cz + 1.6), 'Chime of Depths', 'Take', { node: chime, radius: 3.4 });

  // the way out: a current of wind from under the keel to Fisher's Cove
  const fc = z.isl('fisher_cove').def;
  const land = z.rim('fisher_cove', cx, cz, 0.7);
  z.river('keel_current', [V(cx - HR + 2, heartY + 1.5, cz + 2), V(cx - HR - 6, heartY + 1, cz + 3), V((cx + fc.x) / 2, heartY - 4, (cz + fc.z) / 2 + 12), V(land.x + 14, land.y + 6, land.z), V(land.x - 2, land.y + 3, land.z)], 6.5, 26, true, { from: 'rootvault_heart', to: 'fisher_cove' });
  k.at(cx - HR + 1.2, heartY, cz + 2, -Math.PI / 2);
  for (const s of [-1, 1]) {
    k.b.cyl(0.12, 0.2, 5, 6, { color: C.stoneCool, kind: 2 }, s * 3, 0, 0);
    k.banner(s * 2.5, 4.6, 0, 0.5, 2.2, C.glowCyan, 0xfff0d8, 0);
    k.lantern(s * 3, 5.2, 0, 1.3, C.glowCyan);
  }
}

/** Dress the shaft wall round a floor: root curtains, shelf mushrooms, wind crystals, old banners. */
function wallRing(z: Zone, k: Kit, cx: number, y: number, cz: number, wallR: (a: number) => number, seed: number): void {
  const rng = z.rng;
  const b = k.b;
  k.at(cx, y, cz, 0);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + seed * 0.37 + rng.range(-0.08, 0.08);
    const wr = wallR(a) - 0.25;
    const x = Math.cos(a) * wr;
    const zz = Math.sin(a) * wr;
    const kind = (i + seed) % 4;
    if (kind === 0) {
      // a curtain of roots hanging down the wall
      for (let j = 0; j < 4; j++) {
        const da = (j - 1.5) * 0.07;
        const x1 = Math.cos(a + da) * (wr - 0.1);
        const z1 = Math.sin(a + da) * (wr - 0.1);
        const len = rng.range(5, 12);
        b.pole(V(x1, 13 + rng.range(0, 3), z1), V(Math.cos(a + da) * (wr - 0.7), 13 - len, Math.sin(a + da) * (wr - 0.7)), 0.16, 5, { color: ROOT, ao: [1, 0.6] }, 0.05);
      }
    } else if (kind === 1) {
      // shelf mushrooms, glowing, stepped up the wall
      for (let j = 0; j < 4; j++) {
        const hy = 1.2 + j * 1.5 + rng.range(-0.3, 0.3);
        const da = (j % 2 ? 0.06 : -0.05) + rng.range(-0.03, 0.03);
        const xr = Math.cos(a + da) * (wr - 0.5);
        const zr = Math.sin(a + da) * (wr - 0.5);
        const sr = rng.range(0.7, 1.3);
        b.cyl(sr, sr * 0.7, 0.18, 8, { color: [0xffb060, 0xffe0a0], kind: 4, emissive: 1.6 }, xr, hy, zr);
        b.cyl(sr * 1.05, sr, 0.1, 8, { color: [0xc86a5a, 0xf2a37c], sss: 0.4 }, xr, hy + 0.18, zr);
        if (j === 1) {
          k.light(xr, hy + 0.3, zr, 2.2, 0xffb060);
          z.pools.push({ pos: k.world(Math.cos(a) * (wr - 2.6), 0.1, Math.sin(a) * (wr - 2.6)), r: 3.6, color: 0xffb060, power: 0.4 });
        }
      }
    } else if (kind === 2) {
      // wind crystals growing out of the rock
      for (let j = 0; j < 5; j++) {
        const hy = rng.range(0.5, 7);
        b.push().translate(Math.cos(a + (j - 2) * 0.04) * wr, hy, Math.sin(a + (j - 2) * 0.04) * wr).rotateY(-a).rotateZ(Math.PI / 2 + rng.range(-0.5, 0.5)).rotateX(rng.range(-0.5, 0.5));
        b.cone(rng.range(0.3, 0.6), rng.range(1.6, 3.4), 5, { color: [0x2ab8e0, 0x9af4ff], kind: 4, emissive: 0.9 });
        b.pop();
      }
      k.light(Math.cos(a) * (wr - 0.8), 3.5, Math.sin(a) * (wr - 0.8), 2.6, C.glowCyan);
    } else {
      // a carved niche of the old builders with a lit rune and a faded banner
      b.push().translate(x, 0, zz).rotateY(-a + Math.PI / 2);
      b.box(2.6, 5.4, 0.7, { color: [0x9a7c88, 0xc4a8a8], kind: 2, ao: [0.6, 1], jitter: 0.05 }, 0, 0, 0.1);
      b.box(1.5, 3.6, 0.2, { color: 0x5c4458, kind: 2 }, 0, 0.9, -0.3);
      b.box(0.16, 2.0, 0.1, { color: C.glowCyan, kind: 4, emissive: 2 }, 0, 1.6, -0.42).box(0.9, 0.16, 0.1, { color: C.glowCyan, kind: 4, emissive: 2 }, 0, 3.0, -0.42);
      b.pop();
      k.banner(Math.cos(a - 0.11) * (wr - 0.9), 5.0, Math.sin(a - 0.11) * (wr - 0.9), 0.8, 2.6, [C.teal, C.plum, C.mustard][seed % 3], C.mustard, -a + Math.PI / 2);
    }
  }
}

/** A floating chime: three bright bars under a little roof. */
export function chimeNode(z: Zone, color: number): import('three').Object3D {
  return z.piece((k) => {
    k.b.cone(0.5, 0.36, 8, { color: [0xf0c060, 0xfff0b0], kind: 7 }, 0, 0.3, 0);
    k.b.sphere(0.1, 6, 5, { color: 0xfff0b0, kind: 7 }, 0, 0.72, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      k.b.cyl(0.05, 0.05, 0.7 + (i % 3) * 0.2, 6, { color: [color, 0xffffff], kind: 4, emissive: 3.2 }, Math.cos(a) * 0.3, -0.6 - (i % 3) * 0.2, Math.sin(a) * 0.3);
    }
    k.b.sphere(0.13, 6, 5, { color: 0xffffff, kind: 4, emissive: 3.6 }, 0, -0.5, 0);
  }, false);
}

// ───────────────────────── Fisher's Cove ─────────────────────────

function fisherCove(z: Zone): void {
  const id = 'fisher_cove';
  const rng = z.rng;
  z.shrine(id, -6, -6, 'fisher_cove', 34, 0.6, "Fisher's Cove Shrine");
  // Nan's hut and the drying racks
  z.put(id, 6, -2, -0.9, 5).cottage(rng, { w: 4.8, d: 4.2, floors: 1, roof: ROOFS[0], thatch: false, sign: C.sky });
  z.npc('nan', id, 2.4, 3.2, -0.4);
  const rk = z.put(id, -2, 7.5, 0.3, 2.5);
  for (const s of [-1, 1]) rk.b.cyl(0.07, 0.09, 2.6, 5, { color: C.timber }, s * 2.2, 0, 0);
  rk.b.box(4.5, 0.07, 0.07, { color: C.timber }, 0, 2.5, 0).box(4.5, 0.07, 0.07, { color: C.timber }, 0, 1.6, 0);
  for (let i = 0; i < 6; i++) rk.cloth.quad(V(-2 + i * 0.7, 2.5, 0), V(-2 + i * 0.7, 1.3, 0.1), V(-1.5 + i * 0.7, 1.3, 0.1), V(-1.5 + i * 0.7, 2.5, 0), { color: i % 2 ? 0xd8c8a0 : 0xa8c8c0, sway: 0.2, kind: 3, sss: 0.6, ao: 1 }, true);
  // a pier out over the cloud, lamps on poles, a net boom
  const edge = z.rim(id, z.isl(id).def.x + 300, z.isl(id).def.z + 60, 0.9);
  const yaw = Math.atan2(300, 60);
  const pk = z.kit(id).at(edge.x - Math.sin(yaw) * 1.5, edge.y + 0.25, edge.z - Math.cos(yaw) * 1.5, yaw);
  z.h.world.addClearing(id, edge.x, edge.z, 5);
  pk.pier(14, 3.4);
  pk.b.beam(V(0, 0, 13), V(0.5, 5, 18), 0.14, { color: C.timber });
  pk.b.beam(V(0.5, 5, 18), V(0.5, 1.0, 18.2), 0.03, { color: C.rope });
  pk.b.blob(0.9, 0.5, 0.9, 1, { color: [0xc8b890, 0xf0e4c0], ao: 0.9 }, 0.5, 0.8, 18.2);
  pk.lantern(-1.5, 2.2, 13.6, 1.4);
  pk.b.cyl(0.05, 0.05, 2.2, 5, { color: C.timber }, -1.5, 0, 13.6);
  for (let i = 0; i < 4; i++) z.put(id, rng.range(-14, 14), rng.range(-14, 14), rng.range(0, 6)).lampPost(3);
  const cl = z.put(id, 10.5, 4, 0.5, 1.6);
  cl.barrel().barrel(0.8, 0, 0.4, 0.85).crate(0.7, -0.9, 0, 0.2, 0.4);
  // the lift back to the road: an updraft off the north shore up Kitewick's cliff
  const kw = z.isl('kitewick');
  const south = z.rim('kitewick', kw.def.x - 6, kw.def.z + 300, 1.0);
  const base = z.pt(id, south.x - z.isl(id).def.x, Math.min(south.z + 5.5 - z.isl(id).def.z, 26));
  z.updraft('fisher_lift', base.x, base.z, base.y - 1, south.y + 9, 5.5, 20, true, { from: id, to: 'kitewick' });
  const ak = z.put(id, base.x - z.isl(id).def.x, base.z - z.isl(id).def.z, 0, 3);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    ak.b.cyl(0.22, 0.34, 2.6 + (i % 2), 5, { color: C.stoneCool, kind: 2, ao: [0.6, 1] }, Math.cos(a) * 5.6, -0.2, Math.sin(a) * 5.6);
    ak.b.box(0.1, 0.7, 0.3, { color: C.glowCyan, kind: 4, emissive: 2 }, Math.cos(a) * 5.4, 1.6, Math.sin(a) * 5.4);
  }
}

// ───────────────────────── the Sunken Belfry ─────────────────────────

function belfry(z: Zone): void {
  const id = 'sunken_belfry';
  const rng = z.rng;
  const g = GREAT_UPDRAFT;
  z.shrine(id, -17, 10, 'sunken_belfry', 38, 2.0, 'Belfry Shrine');
  // the drowned tower: four leaning legs, the great bell hung low between them
  const k = z.put(id, 0, 0, 0.3, 9);
  const b = k.b;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const x = Math.cos(a) * 5.2;
    const zz = Math.sin(a) * 5.2;
    const h = [15, 11, 17, 8][i];
    b.push().translate(x, -0.6, zz).rotateY(-a).rotateZ(0.07);
    b.cyl(1.0, 1.35, h, 7, { color: C.stoneCool, kind: 2, ao: [0.45, 1], jitter: 0.06 });
    b.cyl(1.5, 1.2, 0.7, 7, { color: C.stoneDark, kind: 2 }, 0, h, 0);
    b.box(0.2, 2.2, 0.5, { color: C.glowCyan, kind: 4, emissive: 1.5 }, -1.0, h * 0.45, 0);
    b.pop();
    k.solid(x, 5, zz, 1.0, 6, 1.0, 'stone');
  }
  // the beam ring that carries the bell
  for (let i = 0; i < 4; i++) {
    const a0 = (i / 4) * TAU + Math.PI / 4;
    const a1 = ((i + 1) / 4) * TAU + Math.PI / 4;
    b.beam(V(Math.cos(a0) * 5, 7.6, Math.sin(a0) * 5), V(Math.cos(a1) * 5, 7.6, Math.sin(a1) * 5), 0.5, { color: [C.timberDark, C.timber] });
  }
  b.beam(V(-3.6, 7.8, -3.6), V(3.6, 7.8, 3.6), 0.45, { color: C.timber });
  b.cyl(0.08, 0.08, 2.2, 5, { color: C.iron }, 0, 5.5, 0);
  // the bell itself: big, bronze, humming with light
  b.lathe([[0.01, 2.2], [1.9, 0.0], [2.1, 0.0], [1.55, 1.2], [1.3, 2.8], [0.7, 3.6], [0.01, 3.6]], 16, { color: [0xc8862f, 0xffd878], kind: 7, ao: [0.7, 1] }, 0, 2.0, 0);
  b.ring(2.05, 0.1, 6, 28, { color: C.glowCyan, kind: 4, emissive: 2.2 }, 0, 2.05, 0);
  b.sphere(0.34, 8, 6, { color: C.iron }, 0, 1.9, 0);
  b.cyl(3.2, 3.6, 0.5, 16, { color: C.stone, kind: 2, ao: [0.6, 1] }, 0, -0.1, 0);
  b.ring(3.0, 0.08, 5, 30, { color: C.glowCyan, kind: 4, emissive: 1.8 }, 0, 0.42, 0);
  k.light(0, 3.4, 0, 4, C.glowCyan);
  // fallen blocks and a second, broken arch
  for (let i = 0; i < 7; i++) {
    const a = rng.range(0, TAU);
    const r = rng.range(9, 20);
    z.put(id, Math.cos(a) * r, Math.sin(a) * r, rng.range(0, 6), 1.5).pillar(rng, rng.range(2, 5), rng.chance(0.5));
  }
  z.put(id, 14, -9, 0.8, 3).ruinArch(rng, 6, 4, false);
  z.put(id, -10, -14, 2.2, 3).ruinArch(rng, 5, 3.6, true);
  const c = z.pt(id, 0, 0);
  z.questObject('belfry_bell', V(c.x + 2.9, c.y + 1.0, c.z + 1.6), 'The Belfry Bell', 'Ring', {
    radius: 4,
    onUse: () => {
      const ctx = z.ctx;
      if (!ctx) return;
      const p = V(c.x, c.y + 3, c.z);
      for (let i = 0; i < 4; i++) ctx.fx.ring(p, 1 + i * 2, 14 + i * 10, 1.2 + i * 0.4, [0.6, 2.4, 2.8], 0.6);
      ctx.fx.pillar(p, [0.6, 2.4, 2.8], 40, 90);
    },
  });
  // the Great Updraft wakes when the bell rings
  // it lifts you to where Old Mossback comes to the bell (he waits over it until caught)
  z.updraft('great_updraft', g.x, g.z, g.y0, g.y1, g.r, 30, false, { from: id, to: 'mossback', gate: 'great_updraft' });
  z.whenUnlocked('great_updraft', (open) => z.setWind('great_updraft', open));
  // awake, it roars: rings of wind climb the column and the ruin's dust goes up with them
  let roar = 0;
  const _u = V(0, 0, 0);
  const up = V(0, 26, 0);
  z.ticks.push((dt, ctx) => {
    if (!z.h.flows.updraft('great_updraft')?.active) return;
    const p = ctx.player.pos;
    const d = Math.hypot(p.x - g.x, p.z - g.z);
    if (d > 160) return;
    roar -= dt;
    if (roar > 0) return;
    roar = 0.22;
    // one ring at the foot, one near the rider so the climb never goes quiet
    const y = d < g.r + 6 ? Math.max(g.y0 + 1, Math.min(g.y1 - 20, p.y + 9 + Math.random() * 30)) : g.y0 + 1 + Math.random() * 40;
    ctx.fx.ring(_u.set(g.x, y, g.z), g.r * 0.5, g.r * 1.05, 1.1, [0.45, 1.7, 2.0], 0.4, up);
    const a = Math.random() * TAU;
    const r = g.r * (0.3 + Math.random() * 0.7);
    ctx.fx.burst(_u.set(g.x + Math.cos(a) * r, g.y0 + 0.5 + (d < g.r + 6 ? Math.max(0, p.y - g.y0 - 8) : 0), g.z + Math.sin(a) * r), 3, [2.6, 2.3, 1.8], 2.5, 0.09, 1.4, -14);
  });
}

// ───────────────────────── Smugglers' Hollow ─────────────────────────

function hollow(z: Zone): void {
  const id = 'smugglers_hollow';
  const rng = z.rng;
  z.shrine(id, -14, -6, 'smugglers_hollow', 34, 0.8, "Smugglers' Shrine");
  z.put(id, -3, 2, 0.6, 4).tent(C.plum, 1.3);
  z.put(id, 4, 6, -0.5, 4).tent(C.teal, 1.1);
  z.put(id, 1.5, -3, 0, 1.6).campfire();
  z.npc('jory', id, -0.5, -1.6, 0.8);
  const cc = z.put(id, -6.5, -2.5, 0.3, 2.4);
  cc.crate(1.0).crate(0.8, 1.1, 0, 0.2, 0.3).crate(0.7, 0.2, 1.0, 0.1, 0.6).barrel(-1.2, 0, 0.6).barrel(-1.3, 0, -0.5, 0.85).sack(0.9, 0, -1.0);
  z.put(id, -8, 5, 1.3).lampPost(3.2);
  z.put(id, 6, -2, 2.6).lampPost(3.2);
  const fl = z.put(id, -5, 7, 0);
  fl.b.cyl(0.07, 0.1, 6.5, 5, { color: C.timber });
  fl.banner(0.7, 6.3, 0, 1.3, 1.6, C.plum, C.mustard);
  for (let i = 0; i < 3; i++) z.put(id, rng.range(-18, -2), rng.range(-16, 14), rng.range(0, 6), 1.2).crate(rng.range(0.6, 1));
}

// ───────────────────────── the low winds ─────────────────────────

function lowWinds(z: Zone): void {
  const fc = z.isl('fisher_cove').def;
  const sb = z.isl('sunken_belfry').def;
  // the Low Road: from Fisher's Cove east under the islands to the Belfry
  const a = z.rim('fisher_cove', sb.x, sb.z, 1.0);
  const b = z.rim('sunken_belfry', fc.x, fc.z, 0.75);
  z.river('low_road', [
    V(a.x - 3, a.y + 1.6, a.z - 0.5),
    V(a.x + 4, a.y + 2.4, a.z + 0.6),
    V(a.x + 70, a.y - 6, a.z + 26),
    V(b.x - 70, b.y + 10, b.z + 2),
    V(b.x - 10, b.y + 7, b.z),
    V(b.x + 4, b.y + 3, b.z),
  ], 7, 28, true, { from: 'fisher_cove', to: 'sunken_belfry' });
  const k = z.kit('fisher_cove').at(a.x - 4, a.y, a.z - 0.6, Math.atan2(sb.x - fc.x, sb.z - fc.z));
  z.h.world.addClearing('fisher_cove', a.x - 4, a.z, 3);
  for (const s of [-1, 1]) {
    k.b.cyl(0.1, 0.16, 6, 6, { color: [C.timberDark, C.timber] }, s * 3, -0.3, 0);
    k.banner(s * 2.4, 5.4, 0, 0.5, 2.4, C.glowCyan, 0xfff0d8, 0);
    k.lantern(s * 3.4, 5.2, 0, 1.3, C.glowCyan);
  }
  // from the Belfry over to Smugglers' Hollow
  const sh = z.isl('smugglers_hollow').def;
  const c = z.rim('sunken_belfry', sh.x, sh.z, 1.0);
  const d = z.rim('smugglers_hollow', sb.x, sb.z, 0.75);
  z.river('hollow_run', [V(c.x - 2, c.y + 1.8, c.z + 2), V(c.x + 3, c.y + 3, c.z - 3), c.clone().lerp(d, 0.5).add(V(14, 30, 0)), V(d.x, d.y + 7, d.z + 6), V(d.x, d.y + 3, d.z - 3)], 6.5, 26, true, { from: 'sunken_belfry', to: 'smugglers_hollow' });
  void Vector3;
}
