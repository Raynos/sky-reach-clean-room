/**
 * The Road Isles beyond Kitewick: Goatfell, Millstone, Lanternwood, the
 * Windfall, Anchorhold's ruins, the three far gates, and the first sky
 * roads between them (glow bridges, the Kite Run, gust vents).
 */
import { Vector3 } from 'three';
import { parapet, vaultSign } from './rootvault/gate';
import { C, ROOFS } from './kit';
import { buildKitewick, crew } from './kitewick';
import { installMillstone } from './mill';
import { orchardWorks } from './kitewick/orchard';
import { installKitewick } from './kitewickJourney';
import { haloMesh } from './skyways';
import { TAU, V, type Zone } from './zone';

export function buildRoadTier(z: Zone): void {
  orchardWorks(z);
  const rig = buildKitewick(z);
  crew(z, installKitewick(z, rig));
  const rng = z.rng;
  const kw = z.isl('kitewick').def;

  // ───────── sky roads out of Kitewick ─────────
  // practice kites off the dock
  const dock = z.h.sites.get('kitewick_dock')!.pos;
  const cols: [number, number][] = [[C.red, 0xfff0d8], [C.teal, C.mustard], [C.plum, C.rose], [C.mustard, C.red], [C.sky, 0xfff0d8], [C.rose, C.teal]];
  cols.forEach(([c1, c2], i) => {
    const a = -0.9 + i * 0.36;
    z.kiteTarget(V(dock.x + 30 + Math.cos(a) * 9 + (i % 2) * 6, dock.y + 5 + (i % 3) * 3.2, dock.z + Math.sin(a) * 24), c1, c2);
  });

  // glow bridge: Kitewick → Anchorhold, a low arc of light south of the dock,
  // well clear of the pier and the ferry's berth and crossing
  {
    const an = z.isl('anchorhold').def;
    const a = z.rim('kitewick', an.x, an.z + 54, 0.93);
    const b = z.rim('anchorhold', kw.x, kw.z + 70, 0.93);
    a.y += 0.25;
    b.y += 0.25;
    const m = a.clone().lerp(b, 0.5);
    m.y += 2.2;
    z.glow([a, m, b], 3.4, { from: 'kitewick', to: 'anchorhold', id: 'glow:kitewick-anchorhold' });
    // the lesson's marker stands a couple of strides onto the light, not on its very first edge
    z.site('hint_glowbridge_ridden', a.clone().lerp(m, 0.1), 0);
    glowGate(z, 'kitewick', a, b);
    glowGate(z, 'anchorhold', b, a);
  }
  // glow bridge: Kitewick → Lanternwood, dipping south
  {
    const lw = z.isl('lanternwood').def;
    const a = z.rim('kitewick', lw.x + 8, lw.z, 0.93);
    const b = z.rim('lanternwood', kw.x - 8, kw.z, 0.93);
    a.y += 0.25;
    b.y += 0.25;
    const m = a.clone().lerp(b, 0.5);
    m.y += 1.2;
    z.glow([a, m, b], 3.4, { from: 'kitewick', to: 'lanternwood', id: 'glow:kitewick-lanternwood' });
    glowGate(z, 'kitewick', a, b);
    glowGate(z, 'lanternwood', b, a);
  }
  // the Kite Run: a river of wind from Kitewick's north-east shore up to the Windfall
  {
    const wf = z.isl('windfall').def;
    const a = z.rim('kitewick', wf.x - 20, wf.z + 10, 1.0);
    const b = z.rim('windfall', kw.x + 30, kw.z - 30, 0.8);
    const p0 = V(a.x + 3, a.y + 2.2, a.z - 3);
    const p3 = V(b.x, b.y + 5, b.z);
    const p1 = p0.clone().lerp(p3, 0.33).add(V(6, 5, 4));
    const p2 = p0.clone().lerp(p3, 0.7).add(V(-4, 7, -3));
    z.river('kite_run', [V(a.x - 3, a.y + 1.4, a.z + 3), p0, p1, p2, p3, V(p3.x + 8, p3.y - 2, p3.z - 6)], 6.5, 24, true, { from: 'kitewick', to: 'windfall' });
    z.site('hint_windriver_ridden', V(a.x - 2, a.y, a.z + 2), 0);
    const k = z.kit('kitewick').at(a.x - 4, a.y, a.z + 4, Math.atan2(p1.x - a.x, p1.z - a.z));
    z.h.world.addClearing('kitewick', a.x - 4, a.z + 4, 3);
    windArch(k);
  }
  // and the way back: a river from the Windfall's west shore down to the Kitewick square hill
  {
    const wf = z.isl('windfall').def;
    const a = z.rim('windfall', kw.x, kw.z + 20, 1.0);
    const b = z.pt('kitewick', -4, -22);
    z.river('kite_return', [V(a.x + 4, a.y + 2, a.z), V(a.x - 4, a.y + 1.5, a.z + 4), a.clone().lerp(b, 0.5).add(V(-10, 4, 0)), V(b.x, b.y + 6, b.z - 8), V(b.x, b.y + 3, b.z + 4)], 6, 22, true, { from: 'windfall', to: 'kitewick' });
    void wf;
  }

  // gust vents: Kitewick ⇄ Goatfell (the way up before you own a board)
  {
    const land = z.rim('goatfell', kw.x - 10, kw.z, 0.62);
    land.y += 0.3;
    z.vent('kitewick', -14, -41, land, 9, 2.3, { to: 'goatfell', id: 'vent:kitewick-goatfell' });
    const back = z.pt('kitewick', -9, -36, 0.3);
    // Leave the southern arrival street open all the way to the broken lines and the wisp meadow.
    z.vent('goatfell', 12.5, 21.2, back, 5, 2.1, { to: 'kitewick', id: 'vent:goatfell-kitewick' });
  }

  // ───────── Goatfell: high meadows, standing stones, a shepherd's steading ─────────
  {
    const id = 'goatfell';
    z.put(id, 6, 4, 2.2, 5).cottage(rng, { thatch: true, floors: 1, w: 5.2, d: 4.4 });
    const pen = z.put(id, 12.5, 9.5, 0.4, 5);
    pen.fence(-4, -3, 4, -3).fence(4, -3, 4, 3).fence(4, 3, -1.5, 3).fence(-4, 3, -4, -3);
    pen.b.blob(0.9, 0.6, 0.9, 1, { color: C.thatch, lump: [0.15, 2], ao: [0.7, 1] }, -2.2, 0.4, -1.2);
    z.put(id, 2, 9.5, 0.9, 1.6).cart();
    z.put(id, 8, -1.5, 0).lampPost();
    // the stone circle on the crown of the fell
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      z.put(id, -12 + Math.cos(a) * 6.5, -8 + Math.sin(a) * 6.5, -a, 1.4).pillar(rng, rng.range(2.6, 4.2), i === 4);
    }
    z.put(id, -12, -8, 0, 2).campfire();
    z.bridge('goatfell', 'millstone');
  }

  // ───────── Millstone: the farm ─────────
  {
    const id = 'millstone';
    const hub = z.put(id, -8, -6, 0.5, 6.5).windmill();
    z.windmills.push(makeSails(z, hub, 0.5));
    z.put(id, 4, -9, -0.3, 5.5).cottage(rng, { roof: ROOFS[1], floors: 2, porch: true });
    z.put(id, 12, 2, 1.2, 5).cottage(rng, { thatch: true, floors: 1, w: 6.4, d: 4.6, chimney: false });
    // fields
    for (let f = 0; f < 2; f++) {
      const fk = z.put(id, -4 + f * 13, 11 + f * 2, 0.2 + f * 0.3, 6.5);
      fk.fence(-5, -3.6, 5, -3.6).fence(5, -3.6, 5, 3.6).fence(5, 3.6, -5, 3.6).fence(-5, 3.6, -5, -1);
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 8; c++) {
          const col = f === 0 ? [0xf2c84a, 0xfff0a0] : [0x6aa84a, 0xc8e070];
          fk.b.blob(0.3, f === 0 ? 0.55 : 0.3, 0.3, 0, { color: col as [number, number], kind: 3, sway: 0.3, sss: 0.5, ao: [0.7, 1] }, -4.2 + c * 1.2, 0.25, -2.8 + r * 1.4);
        }
      }
    }
    z.put(id, 1.5, -1.5, 0.3, 1.6).cart();
    z.put(id, -1, 3.2, 0).lampPost();
    const cl = z.put(id, 7.5, -3.5, 0.6, 1.5);
    cl.barrel().barrel(0.8, 0, 0.3).sack(-0.6, 0, 0.5).sack(-0.2, 0, -0.6);
    z.npc('dell', id, 0.5, 1.2, 2.4);
    installMillstone(z);
  }

  // ───────── Lanternwood: the lamplit forest ─────────
  {
    const id = 'lanternwood';
    z.put(id, 0, 0, 0.6, 5.5).cottage(rng, { roof: ROOFS[3], floors: 1, w: 5, d: 4.4, porch: true });
    z.npc('fenn', id, 2.2, 4.2, 0.8);
    z.shrine(id, -9, 8, 'lanternwood', 44, 1.0, 'Lanternwood Shrine');
    const spots: [number, number][] = [[10, -14], [-16, -10], [18, 10], [-6, 22], [-24, 12]];
    spots.forEach(([lx, lz], i) => lanternPost(z, id, lx, lz, `lantern_${i + 1}`));
    // paper lamps strung through the trees near the hut
    const lk = z.kit(id).at(0, 0, 0, 0);
    const c = z.pt(id, 0, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.5;
      const p = z.pt(id, Math.cos(a) * 9, Math.sin(a) * 9);
      lk.bunting(V(c.x, c.y + 5.2, c.z), V(p.x, p.y + 4.2, p.z), 6, 0.9, [C.mustard, 0xfff0d8, C.rose]);
      lk.b.cyl(0.07, 0.1, 4.3, 5, { color: C.timber }, p.x, p.y - 0.1, p.z);
      lk.lantern(p.x, p.y + 3.9, p.z, 1.1);
    }
  }

  // ───────── the Windfall: lake, lookout, the first raid ─────────
  {
    const id = 'windfall';
    // the mound's crown is the lookout
    z.put(id, 29, -19.5, 0, 4.4).lookoutTower(8, 2.2);
    z.site('windfall_lookout', z.pt(id, 24.5, -14), 9, 0, 9);
    z.npc('pim', id, 24.5, -13, 2.5);
    z.put(id, 21.5, -17.5, 0, 1).signpost([
      ['LOOKOUT', 7.5, -2, 0x774047], ['SHRINE', -45.5, 9.5, 0x34666e],
    ]);
    z.put(id, 27, -10.5, 0.3).lampPost();
    const sp = z.put(id, 22, -11, 0.4, 1.2);
    sp.crate(0.7).barrel(0.9, 0, -0.2);
    z.shrine(id, -24, -8, 'windfall', 50, 1.4, 'Windfall Shrine');
    // an updraft off the lake shore lifts you to the lookout's hill
    const up = z.pt(id, 15, -5);
    z.updraft('windfall_updraft', up.x, up.z, up.y - 1, up.y + 17, 4.6, 15, true, { from: 'windfall', to: 'windfall' });
    z.site('hint_updraft_ridden', up, 0);
    // a fisher's jetty and a rowboat on the lake
    const jy = z.pt(id, 9, 12);
    const jk = z.kit(id).at(jy.x, jy.y + 0.5, jy.z, z.face(9, 12, -4, 2));
    z.h.world.addClearing(id, jy.x, jy.z, 2.5);
    jk.pier(7, 1.8, false);
    // Quill's unmarked crate, tucked behind rocks on the far shore
    const qc = z.pt(id, -30, 20);
    const qk = z.put(id, -30, 20, 0.7, 1.5);
    qk.crate(0.9).crate(0.6, 0.9, 0, 0.3, 0.4);
    qk.b.box(0.5, 0.3, 0.02, { color: C.plum }, 0, 0.5, 0.46);
    z.questObject('quill_crate', V(qc.x, qc.y + 0.6, qc.z), "Quill's Crate", 'Take');
    // a broken glow-road gate of the old builders, pointing at the Heights
    z.put(id, -8, -30, 0.4, 3).ruinArch(rng, 6, 4, true);
    z.put(id, -14, -27, 1.1, 1.5).pillar(rng, 3.6);
    z.put(id, -3, -33, 0.2, 1.5).pillar(rng, 3, true);
  }

  // ───────── Anchorhold: the builders' ruin and its open heart ─────────
  {
    const id = 'anchorhold';
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.2;
      const r = 22.5;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      const k = z.put(id, lx, lz, -a + Math.PI / 2, 2.6);
      if (i % 3 === 0) k.ruinArch(rng, 6.5, 4.2, i % 6 === 0);
      else k.pillar(rng, rng.range(3.2, 6), i % 5 === 2);
    }
    // low wall round the shaft's lip, with gaps
    for (let i = 0; i < 20; i++) {
      if (i % 5 === 0) continue;
      const a = (i / 20) * TAU;
      const k = z.put(id, Math.cos(a) * 18.4, Math.sin(a) * 18.4, -a, 0);
      parapet(k.b, rng.range(0.6, 1.3), i);
      k.solid(0, 0.6, 0, 0.45, 0.8, 2.8, 'stone');
    }
    // the zone is centred on the west-side shrine: 48 m covers the shrine, the landings and the
    // Rootvault gate, but stops short of Kitewick's dock (~59 m west), or "Fly to Anchorhold" fires there
    z.shrine(id, -34, 4, 'anchorhold', 40, -1.3, 'Anchorhold Shrine');
    z.site('rootvault_entrance', z.pt(id, 0, 20.5), 7, 0, 8);
    // the old gatehouse over the way down
    vaultSign(z.put(id, 0, 25, Math.PI, 4).ruinArch(rng, 7.5, 5, true));
    z.put(id, -5, 24.5, 0).lampPost(3.6);
    z.put(id, 5, 24.5, Math.PI).lampPost(3.6);
    // a pirate picket camp on the north-east lawn
    const cp = z.put(id, 31, -11, 0.4, 7);
    cp.tent(C.red, 1.1);
    z.put(id, 36, -6, 1.6, 3).tent(C.plum, 0.9);
    z.put(id, 33, -6.5, 0, 1.4).campfire();
    const cc = z.put(id, 28.5, -6, 0.5, 1.4);
    cc.crate(0.8).barrel(1, 0, 0.2).crate(0.6, -0.3, 0, 0.9, 0.3);
    const fl = z.put(id, 34.5, -12.5, 0);
    fl.b.cyl(0.07, 0.1, 6, 5, { color: C.timber });
    fl.banner(0.7, 5.8, 0, 1.3, 1.5, C.red, 0x3a2a34);
    // ferry landing on the west shore
    const edge = z.rim(id, kw.x, kw.z + 6, 0.9);
    const yaw = Math.atan2(kw.x - edge.x, kw.z + 6 - edge.z);
    const dk = z.kit(id).at(edge.x - Math.sin(yaw) * 1.5, edge.y + 0.25, edge.z - Math.cos(yaw) * 1.5, yaw);
    z.h.world.addClearing(id, edge.x, edge.z, 5);
    dk.pier(9, 4.4);
    z.site('anchorhold_landing', V(edge.x, edge.y + 0.3, edge.z), 0, yaw + Math.PI);
  }

  // ───────── the far gates ─────────
  gate(z, 'northgate', 0, -1, C.sky);
  gate(z, 'southgate', 0, 1, C.mustard);
  gate(z, 'eastgate', 1, 0, C.red);
  {
    const id = 'eastgate';
    z.shrine(id, -8, 8, 'eastgate', 30, -1.6, 'Eastgate Shrine');
    z.put(id, -6, -9, 0.3, 5).cottage(rng, { w: 5.2, d: 4.4, floors: 1, roof: ROOFS[1], sign: C.red });
    z.npc('brisa', id, -2, -4.5, -1.2);
    z.put(id, 2, 5, 0.5, 1.5).cart();
    z.put(id, -12, 0, 0).lampPost();
  }
  z.put('northgate', -4, 7, 0.4, 1.4).campfire();
  z.put('northgate', 3, 8, 1, 4).tent(C.teal, 1);
  z.put('southgate', 5, -7, 2.4, 5).cottage(rng, { thatch: true, floors: 1 });

  // rope bridges that stitch the middle of the Reach
  z.bridge('lanternwood', 'sunnock');
  z.bridge('anchorhold', 'harrowmere');
}

/** Two glowing pylons where a glow bridge leaves the ground. */
function glowGate(z: Zone, isl: string, at: Vector3, toward: Vector3): void {
  const yaw = Math.atan2(toward.x - at.x, toward.z - at.z);
  const k = z.kit(isl).at(at.x - Math.sin(yaw) * 0.6, at.y - 0.3, at.z - Math.cos(yaw) * 0.6, yaw);
  z.h.world.addClearing(isl, at.x, at.z, 3.2);
  for (const s of [-1, 1]) {
    k.b.cyl(0.26, 0.42, 3.4, 6, { color: C.stoneCool, kind: 2, ao: [0.6, 1] }, s * 2.2, -0.3, 0);
    k.b.box(0.14, 2.0, 0.3, { color: C.glowCyan, kind: 4, emissive: 2.2 }, s * 1.94, 1.6, 0);
    k.b.cone(0.3, 0.7, 5, { color: [0x9af4ff, 0xffffff], kind: 4, emissive: 3 }, s * 2.2, 3.3, 0);
    k.light(s * 2.2, 3.5, 0, 2, C.glowCyan);
    k.solid(s * 2.2, 1.5, 0, 0.35, 1.8, 0.35, 'stone');
  }
}

/** A leaning arch of ribbons marking where a wind river can be caught. */
function windArch(k: import('./kit').Kit): void {
  for (const s of [-1, 1]) {
    k.b.push().translate(s * 3, -0.3, 0).rotateZ(-s * 0.12);
    k.b.cyl(0.1, 0.16, 6.2, 6, { color: [C.timberDark, C.timber] });
    k.b.pop();
    k.banner(s * 2.4, 5.6, 0, 0.5, 2.4, C.glowCyan, 0xfff0d8, 0);
    k.banner(s * 2.9, 4.4, 0.1, 0.4, 1.8, 0xfff0d8, C.sky, 0);
    k.lantern(s * 3.4, 5.4, 0, 1.3, C.glowCyan);
    k.solid(s * 3, 2.5, 0, 0.2, 3, 0.2);
  }
}

/** A dark lamp that a quest lights; glows from then on. */
function lanternPost(z: Zone, isl: string, lx: number, lz: number, id: string): void {
  const k = z.put(isl, lx, lz, 0, 1.6);
  k.b.cyl(0.08, 0.12, 3.4, 6, { color: [C.timberDark, C.timber], ao: [0.7, 1] });
  k.b.cyl(0.22, 0.28, 0.4, 6, { color: C.stone, kind: 2 });
  k.b.beam(V(0, 3.3, 0), V(0.6, 3.5, 0), 0.07, { color: C.timber });
  k.b.cyl(0.2, 0.2, 0.05, 6, { color: C.iron }, 0.6, 3.25, 0).cone(0.24, 0.2, 6, { color: C.iron }, 0.6, 3.3, 0);
  k.b.cyl(0.16, 0.19, 0.4, 6, { color: 0xb8a088 }, 0.6, 2.85, 0);
  k.solid(0, 1.7, 0, 0.14, 1.7, 0.14);
  const p = z.pt(isl, lx, lz);
  const flame = z.piece((kk) => {
    kk.b.cyl(0.17, 0.2, 0.42, 6, { color: C.glowWarm, kind: 4, emissive: 3.2 }, 0, 0, 0);
  }, false);
  flame.position.set(p.x + 0.6, p.y + 2.84, p.z);
  const halo = haloMesh(z.h.scene, [{ pos: V(p.x + 0.6, p.y + 3.05, p.z), size: 2.6, color: C.glowWarm }]);
  let lit = false;
  const show = () => {
    flame.visible = lit;
    if (halo) halo.visible = lit;
  };
  show();
  z.questObject(id, V(p.x, p.y + 1, p.z), 'Old Lamp', 'Light', {
    onUse: () => {
      z.ctx?.rpg.flagEvent(`lit:${id}`);
      lit = true;
      show();
      z.ctx?.fx.burst(V(p.x + 0.6, p.y + 3, p.z), 16, [3, 2.2, 1.0], 3, 0.07, 0.6, -1);
    },
  });
  z.ticks.push((_dt, { rpg }) => {
    const next = rpg.flag(`lit:${id}`) > 0 || rpg.quests.isComplete('sq_lanterns');
    if (next === lit) return;
    lit = next;
    show();
  });
}

/** An edge gate: arch, a road off the edge barred a little way out. */
function gate(z: Zone, id: string, dx: number, dz: number, color: number): void {
  const d = z.isl(id).def;
  const edge = z.rim(id, d.x + dx * 400, d.z + dz * 400, 0.9);
  const yaw = Math.atan2(dx, dz);
  const ax = edge.x - dx * 5.5;
  const az = edge.z - dz * 5.5;
  const gy = z.isl(id).topY(ax, az) ?? d.y;
  z.h.world.addClearing(id, ax, az, 6);
  z.kit(id).at(ax, gy, az, yaw).gateArch(color);
  z.roadOut(id, edge, dx, dz);
}

/** Windmill sails: four cloth vanes on a hub that turns. */
function makeSails(z: Zone, hub: Vector3, yaw: number): import('three').Object3D {
  const g = z.piece((k) => {
    for (let i = 0; i < 4; i++) {
      k.b.push().rotateZ((i * Math.PI) / 2);
      k.cloth.push().rotateZ((i * Math.PI) / 2);
      k.b.box(0.14, 6.4, 0.14, { color: C.timber }, 0, 3.2, 0);
      for (let r = 0; r < 5; r++) k.b.box(1.5, 0.07, 0.07, { color: C.timber }, 0.75, 1.5 + r * 1.1, 0);
      k.cloth.quad(V(0.1, 1.2, 0.02), V(1.5, 1.2, 0.02), V(1.5, 6.2, 0.02), V(0.1, 6.2, 0.02), { color: [0xf0dcb8, 0xfff4dc], sss: 0.6, ao: 1 }, true);
      k.b.pop();
      k.cloth.pop();
    }
    k.b.sphere(0.34, 8, 6, { color: C.brass, kind: 7 });
  });
  g.position.copy(hub);
  g.rotation.order = 'YXZ';
  g.rotation.y = yaw;
  return g;
}
