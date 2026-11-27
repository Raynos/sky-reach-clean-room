/**
 * The hand-made zone: every gate, village, bridge, shrine and person,
 * placed on the islands the layout grew. Build before the world is dressed
 * so flora keeps clear of what stands here.
 */
import { Mesh, Vector3, type Scene } from 'three';
import type { Physics } from '../core/physics';
import { G } from '../core/physics';
import { LAYER_SHADOW } from '../render/engine';
import { propMaterial, propMaterialDouble } from '../render/materials';
import { Rng } from '../util/rng';
import type { Flows } from './flow';
import type { Island } from './island';
import { C, Kit, ROOFS } from './kit';
import { NpcActors } from './npcs';
import type { Sites } from './sites';
import { glowBridge, haloMesh, ropeBridge, updateWind, updraftVisual, windRiverVisual, type WindVisual } from './skyways';
import type { World } from './world';

export interface ZoneHost {
  scene: Scene;
  world: World;
  physics: Physics;
  sites: Sites;
  flows: Flows;
}

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const TAU = Math.PI * 2;

export class Zone {
  readonly npcs: NpcActors;
  readonly winds = new Map<string, WindVisual>();
  private kits = new Map<string, Kit>();
  private rng = new Rng(90210);
  /** Start point of a new game. */
  readonly start = new Vector3();
  startYaw = Math.PI / 2;

  constructor(private h: ZoneHost) {
    this.npcs = new NpcActors(h.scene, h.sites);
  }

  // ───────────────────────── helpers ─────────────────────────

  private isl(id: string): Island {
    const i = this.h.world.byId.get(id);
    if (!i) throw new Error(`no island ${id}`);
    return i;
  }

  /** Kit for an island's structures (one mesh per island, so it culls). */
  private kit(id: string): Kit {
    let k = this.kits.get(id);
    if (!k) this.kits.set(id, (k = new Kit()));
    return k;
  }

  /** World point on an island from local coords (y on the ground). */
  private pt(id: string, lx: number, lz: number, lift = 0): Vector3 {
    const i = this.isl(id);
    const x = i.def.x + lx;
    const z = i.def.z + lz;
    return V(x, (i.topY(x, z) ?? i.def.y) + lift, z);
  }

  /** Begin a piece on an island at local coords; keeps flora `clear` metres away. */
  private put(id: string, lx: number, lz: number, yaw = 0, clear = 0, lift = 0): Kit {
    const p = this.pt(id, lx, lz, lift);
    if (clear > 0) this.h.world.addClearing(id, p.x, p.z, clear);
    return this.kit(id).at(p.x, p.y, p.z, yaw);
  }

  /** Yaw that makes a piece at (lx,lz) face the local point (tx,tz). */
  private face(lx: number, lz: number, tx = 0, tz = 0): number {
    return Math.atan2(tx - lx, tz - lz);
  }

  /** The walkable edge of an island toward a world point. */
  private rim(id: string, tx: number, tz: number, inset = 0.9): Vector3 {
    const i = this.isl(id);
    const d = i.def;
    const dx = tx - d.x;
    const dz = tz - d.z;
    const l = Math.hypot(dx, dz) || 1;
    let best = 0;
    for (let s = 0; s < d.r * 2.4; s += 0.25) {
      if (i.r01((dx / l) * s, (dz / l) * s) <= inset) best = s;
      else if (s > d.r * 0.5) break;
    }
    const x = d.x + (dx / l) * best;
    const z = d.z + (dz / l) * best;
    return V(x, i.topY(x, z) ?? d.y, z);
  }

  private site(id: string, pos: Vector3, radius: number, yaw = 0, halfHeight = 30): void {
    this.h.sites.set(id, pos, { radius, halfHeight, yaw });
  }

  private npc(id: string, isl: string, lx: number, lz: number, yaw: number): void {
    this.npcs.add(id, this.pt(isl, lx, lz), yaw);
  }

  /** A rope bridge between two islands (rim to rim), optionally aimed at local points. */
  private bridge(a: string, b: string, aimA?: [number, number], aimB?: [number, number]): void {
    const ia = this.isl(a).def;
    const ib = this.isl(b).def;
    const ta = aimB ? [ib.x + aimB[0], ib.z + aimB[1]] : [ib.x, ib.z];
    const tb = aimA ? [ia.x + aimA[0], ia.z + aimA[1]] : [ia.x, ia.z];
    const pa = this.rim(a, ta[0], ta[1], 0.86);
    const pb = this.rim(b, tb[0], tb[1], 0.86);
    this.h.world.addClearing(a, pa.x, pa.z, 2.6);
    this.h.world.addClearing(b, pb.x, pb.z, 2.6);
    const span = ropeBridge(this.kit(a), pa, pb);
    this.h.physics.addTrimesh(span.vertices, span.indices, { surface: 'wood' });
    for (const r of span.rails) this.h.physics.addBox(r.x, r.y, r.z, r.hx, r.hy, r.hz, r.yaw, { surface: 'wood' });
  }

  /** A glow bridge through world points. */
  private glow(points: Vector3[], width = 3.4): void {
    const gb = glowBridge(this.h.scene, points, width);
    this.h.physics.addTrimesh(gb.vertices, gb.indices, { group: G.GLOW, surface: 'glow' });
  }

  private river(id: string, pts: Vector3[], radius = 7, speed = 26, active = true): void {
    const r = this.h.flows.addRiver(id, pts, radius, speed, active);
    const v = windRiverVisual(this.h.scene, r.curve, radius, speed, this.winds.size + 1);
    v.on = v.target = active ? 1 : 0;
    v.mat.uniforms.uOn.value = v.on;
    v.mesh.visible = active;
    this.winds.set(id, v);
  }

  private updraft(id: string, x: number, z: number, y0: number, y1: number, radius: number, speed = 16, active = true): void {
    this.h.flows.addUpdraft(id, x, z, y0, y1, radius, speed, active);
    const v = updraftVisual(this.h.scene, x, z, y0, y1, radius, speed, this.winds.size + 1);
    v.on = v.target = active ? 1 : 0;
    v.mat.uniforms.uOn.value = v.on;
    v.mesh.visible = active;
    this.winds.set(id, v);
  }

  /** Switch a wind on or off (story gating); it fades. */
  setWind(id: string, on: boolean): void {
    const v = this.winds.get(id);
    if (v) v.target = on ? 1 : 0;
    const r = this.h.flows.river(id);
    if (r) r.active = on;
    const u = this.h.flows.updraft(id);
    if (u) u.active = on;
  }

  private shrine(isl: string, lx: number, lz: number, siteId: string, radius: number, yawOut: number, name: string): void {
    const k = this.put(isl, lx, lz, 0, 3.4);
    k.windShrine();
    const p = this.pt(isl, lx, lz);
    // you wake a few steps in front of the crystal
    const wake = V(p.x + Math.sin(yawOut) * 3.2, p.y, p.z + Math.cos(yawOut) * 3.2);
    const i = this.isl(isl);
    wake.y = (i.topY(wake.x, wake.z) ?? p.y) + 0.05;
    this.site(siteId, wake, radius, yawOut);
    this.h.sites.addInteractable({ id: `windshrine_${siteId}`, kind: 'shrine', pos: V(p.x, p.y + 1, p.z), name, verb: 'Attune', radius: 3.6, markerY: 2.2 });
  }

  // ───────────────────────── build ─────────────────────────

  build(): void {
    this.westgate();
    this.orchards();
    this.kitewick();
    this.finish();
  }

  private westgate(): void {
    const id = 'westgate';
    const rng = this.rng;
    // the west road comes in through the great arch
    this.put(id, -18.5, 0, Math.PI / 2, 6).gateArch(C.teal);
    // the road beyond: a causeway out into the haze, barred a little way along
    const k = this.kit(id);
    const edge = this.rim(id, -400, this.isl(id).def.z, 0.9);
    const far = V(edge.x - 46, edge.y - 3, edge.z);
    const span = ropeBridge(k, edge, far, { width: 2.6, sag: 2.4, lanterns: true });
    this.h.physics.addTrimesh(span.vertices, span.indices, { surface: 'wood' });
    for (const r of span.rails) this.h.physics.addBox(r.x, r.y, r.z, r.hx, r.hy, r.hz, r.yaw);
    // the bar across it
    k.at(edge.x - 7, edge.y - 0.75, edge.z, Math.PI / 2);
    k.fence(-1.4, 0, 1.4, 0, 1.2, false);
    k.banner(0, 1.9, 0, 1.1, 0.9, C.red, C.mustard, 0);
    k.b.boxOn(0.1, 2.0, 0.1, { color: C.timber }, 0, 0, 0);
    this.h.physics.addBox(edge.x - 7, edge.y + 1, edge.z, 0.3, 3, 2.2, 0);

    this.shrine(id, -8.5, 5.5, 'westgate', 26, 1.2, 'Westgate Shrine');
    // the warden's post: a little guardhouse, a fire, crates off the last cart
    this.put(id, -6, -8.5, 0, 5).cottage(rng, { w: 5.2, d: 4.4, floors: 1, roof: ROOFS[0], sign: C.teal });
    this.put(id, 1.5, -6.5, 0.4, 1.5).cart();
    this.put(id, 0.5, 5.5, 0, 1.4).campfire();
    const c = this.put(id, 3.2, -3.6, 0, 1.2);
    c.crate(0.8).crate(0.6, 0.85, 0, 0.1, 0.5).barrel(-0.9, 0, 0.3);
    this.put(id, 5.5, 4.2, 1.9, 0.8).signpost(3);
    this.put(id, -13, 3.2, 0).lampPost();
    this.put(id, -13, -3.2, Math.PI).lampPost();
    this.put(id, 13, 5.5, 0).lampPost();
    this.npc('oda', id, -2.5, -3.2, 0.5);
    // where a new warden first stands: just inside the arch, looking east
    this.start.copy(this.pt(id, -14.5, 0, 0.05));
    this.startYaw = Math.PI / 2;
  }

  private orchards(): void {
    this.bridge('westgate', 'orchard1', [20, 2], [-6, 0]);
    this.bridge('orchard1', 'kitewick', [6, 0], [-58, -8]);
    this.bridge('orchard1', 'orchard2');
    this.bridge('orchard2', 'kitewick');
    this.site('orchard_steps', this.pt('orchard1', 0, 0), 22, 0, 20);
    this.put('orchard1', 2, -3.4, 0.4).lampPost();
    const k = this.put('orchard2', -1.5, 1, 0.8, 1.2);
    k.crate(0.7).barrel(1.0, 0, 0.2);
  }

  private kitewick(): void {
    const id = 'kitewick';
    const rng = this.rng;
    const face = (lx: number, lz: number, tx = 0, tz = 0) => this.face(lx, lz, tx, tz);

    // ── the square ──
    this.put(id, 0, 0, 0, 3.4).fountain();
    this.shrine(id, -9.5, 8.5, 'kitewick', 60, 2.2, 'Kitewick Shrine');
    this.site('kitewick_square', this.pt(id, 0, 0), 15, 0, 12);
    this.put(id, -5.5, -7.5, face(-5.5, -7.5), 2.6).stall(C.red, 'tonics');
    this.put(id, 8.2, -5.6, face(8.2, -5.6), 2.6).stall(C.teal, 'fruit');
    this.put(id, 8.6, 6.2, face(8.6, 6.2), 2.6).stall(C.mustard, 'cloth');
    this.npc('ora', id, -4.4, -5.4, face(-4.4, -5.4));
    this.npc('maren', id, 2.6, 3.4, face(2.6, 3.4, 12, 12) + Math.PI);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.26;
      this.put(id, Math.cos(a) * 12.5, Math.sin(a) * 12.5, -a + Math.PI / 2).lampPost(3.4);
    }
    // bunting from the fountain's crown to the lamp posts
    const sq = this.kit(id);
    const c0 = this.pt(id, 0, 0);
    sq.at(0, 0, 0, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.26;
      const p = this.pt(id, Math.cos(a) * 12.5, Math.sin(a) * 12.5);
      sq.bunting(V(c0.x, c0.y + 3.4, c0.z), V(p.x, p.y + 3.5, p.z), 9, 1.1);
    }

    // ── houses round the square ──
    const ring: [number, number, number][] = [
      [-140, 20.5, 0],
      [-75, 20, 1],
      [-20, 20, 2],
      [77, 20.5, 3],
      [150, 20, 4],
    ];
    for (const [deg, r, roof] of ring) {
      const a = (deg * Math.PI) / 180;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      this.put(id, lx, lz, face(lx, lz), 5.2).cottage(rng, { roof: ROOFS[roof], porch: roof % 2 === 0 });
    }

    // ── the board-wright ──
    this.put(id, -31, -11.5, 0, 6.5).workshop(ROOFS[3]);
    this.site('kitewick_boardwright', this.pt(id, -31, -8), 9, 0, 10);
    this.npc('tam', id, -29.6, -7.4, 0.2);

    // ── the fan-maker ──
    const fy = face(21, -24, 13, -13);
    this.put(id, 21, -24, fy, 6).cottage(rng, { w: 6.2, d: 5.2, floors: 2, roof: ROOFS[2], sign: C.plum, porch: true, plaster: C.plasterRose });
    this.site('kitewick_fanmaker', this.pt(id, 17, -18), 9, 0, 10);
    this.npc('ilse', id, 15.6, -17.4, fy);
    // display fans drying on a rack
    const fr = this.put(id, 13.5, -21.5, fy + 0.5, 1.6);
    fr.b.boxOn(0.1, 2.3, 0.1, { color: C.timber }, -1.2, 0, 0).boxOn(0.1, 2.3, 0.1, { color: C.timber }, 1.2, 0, 0);
    fr.b.box(2.6, 0.08, 0.08, { color: C.timber }, 0, 2.2, 0);
    [C.red, C.teal, C.mustard].forEach((col, i) => {
      for (let s = 0; s < 6; s++) {
        const a0 = Math.PI * (0.12 + (s / 6) * 0.76);
        const a1 = Math.PI * (0.12 + ((s + 1) / 6) * 0.76);
        const cx = -0.85 + i * 0.85;
        fr.cloth.tri(V(cx, 1.2, 0.02), V(cx + Math.cos(a0) * 0.62, 1.2 + Math.sin(a0) * 0.62, 0.02), V(cx + Math.cos(a1) * 0.62, 1.2 + Math.sin(a1) * 0.62, 0.02), { color: s % 2 ? col : 0xfff0d8, sss: 0.6, ao: 1 }, true);
      }
    });

    // ── the bounty hall ──
    const by = face(25, 19);
    this.put(id, 27.5, 21.5, by, 5.5).cottage(rng, { w: 5.6, d: 4.6, floors: 1, roof: ROOFS[1], sign: C.red });
    this.put(id, 21.4, 15.4, by, 2.4).noticeBoard();
    this.site('kitewick_bounty', this.pt(id, 21, 15), 8, 0, 10);
    this.npc('wick', id, 23.4, 14.2, by);
    this.h.sites.addInteractable({ id: 'bounty_board', kind: 'object', pos: this.pt(id, 21, 15, 1.4), name: 'Bounty Board', verb: 'Read', radius: 2.6 });

    // ── cottages and gardens ──
    this.put(id, -13, 29.5, face(-13, 29.5, -8, 15), 5).cottage(rng, { thatch: true, floors: 1 });
    this.put(id, -23, 23, face(-23, 23, -8, 15), 5).cottage(rng, { roof: ROOFS[4], floors: 1 });
    const gk = this.put(id, -17.5, 20.5, 0.3, 3);
    gk.fence(-3, -1.6, 3, -1.6).fence(3, -1.6, 3, 1.6).fence(-3, 1.6, -3, -1.6);
    for (let i = 0; i < 8; i++) gk.b.blob(0.28, 0.24, 0.28, 0, { color: i % 2 ? 0xe88a3a : 0x8ac85a, ao: 0.9 }, -2.3 + (i % 4) * 1.5, 0.12, -0.7 + Math.floor(i / 4) * 1.3);

    // ── the kite mast on the hill: Kitewick's sign to the whole sky ──
    const mk = this.put(id, -6, -33, 0, 3.2);
    mk.b.cyl(0.16, 0.34, 15, 8, { color: [C.timberDark, C.timber], ao: [0.6, 1] });
    mk.b.cyl(1.5, 1.8, 0.5, 10, { color: C.stone, kind: 2 }, 0, -0.2, 0);
    for (let i = 0; i < 4; i++) mk.b.beam(V(Math.cos(i * 1.57) * 2.6, 0, Math.sin(i * 1.57) * 2.6), V(0, 9, 0), 0.05, { color: C.rope });
    mk.solid(0, 4, 0, 0.35, 4.5, 0.35);
    const kcols = [[C.red, C.mustard], [C.teal, 0xfff0d8], [C.plum, C.rose], [C.mustard, C.teal], [C.sky, 0xfff0d8], [C.red, 0xfff0d8], [C.rose, C.mustard]];
    kcols.forEach(([c1, c2], i) => {
      const h = 9 + i * 0.9;
      const out = 10 + i * 4.2 + rng.range(-1, 1);
      const sw = rng.range(-0.5, 0.5) + (i - 3) * 0.16;
      mk.kite(0, h, 0, Math.cos(0.53 + sw) * out, h + 5 + i * 2.6 + rng.range(-1, 2), Math.sin(0.53 + sw) * out, c1, c2, 1.3 + rng.range(0, 0.6));
    });
    mk.lantern(0, 15.3, 0, 2.2, C.glowCyan);
    // kites flown from the rooftops and the square
    const fly = this.put(id, 0, 0, 0);
    for (let i = 0; i < 7; i++) {
      const a = rng.range(0, TAU);
      const r = rng.range(14, 36);
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r;
      const base = this.pt(id, lx, lz);
      const [c1, c2] = kcols[i % kcols.length];
      const out = rng.range(7, 13);
      fly.kite(lx, base.y - c0.y + 5.5, lz, lx + out * 0.86, base.y - c0.y + rng.range(13, 22), lz + out * 0.5, c1, c2, rng.range(0.9, 1.4));
    }

    // ── the sky dock ──
    const dockEdge = this.rim(id, 400, this.isl(id).def.z + 3, 0.9);
    const dk = this.kit(id).at(dockEdge.x - 1.5, dockEdge.y + 0.25, dockEdge.z, Math.PI / 2);
    this.h.world.addClearing(id, dockEdge.x - 4, dockEdge.z, 7);
    dk.pier(19, 5);
    // a cross pier at the end: the ferry berth
    dk.b.push().translate(0, 0, 19);
    dk.b.pop();
    const dk2 = this.kit(id).at(dockEdge.x - 1.5 + 19, dockEdge.y + 0.25, dockEdge.z - 6, 0);
    dk2.pier(12, 4.2, false);
    // dock clutter and the dockmaster's hut
    this.put(id, 43.5, -5.5, face(43.5, -5.5, 46, 3), 4).cottage(rng, { w: 4.4, d: 3.8, floors: 1, roof: ROOFS[0], sign: C.sky, chimney: false });
    const cl = this.put(id, 47, 8.5, 0.3, 2.4);
    cl.crate(0.9).crate(0.7, 1.0, 0, 0.3, 0.4).crate(0.6, 0.15, 0.9, 0.1, 0.2).barrel(-1.1, 0, 0.5).barrel(-1.5, 0, -0.4, 0.85).sack(0.6, 0, -0.9);
    this.put(id, 41, 6.5, 2.4).lampPost(3.6);
    this.put(id, 48.5, -1.2, 0.4).signpost(2);
    this.site('kitewick_dock', V(dockEdge.x - 3, dockEdge.y + 0.3, dockEdge.z), 13, Math.PI / 2, 10);
    this.npc('corwin', id, 45.2, 1.2, face(45.2, 1.2, 30, 2));
    // mooring flags along the pier
    const fl = this.kit(id).at(dockEdge.x - 1.5, dockEdge.y + 0.25, dockEdge.z, Math.PI / 2);
    for (let i = 0; i < 4; i++) fl.banner(2.4, 2.6, 3 + i * 4.6, 0.5, 1.1, [C.red, C.mustard, C.teal, C.rose][i], 0xfff0d8, Math.PI / 2);
    for (let i = 0; i < 4; i++) fl.b.cyl(0.03, 0.03, 1.5, 4, { color: C.timber }, 2.4, 1.2, 3 + i * 4.6);
  }

  // ───────────────────────── finish ─────────────────────────

  /** Turn the kits into meshes and colliders. */
  private finish(): void {
    const lights: { pos: Vector3; size: number; color: number }[] = [];
    for (const k of this.kits.values()) {
      if (!k.b.isEmpty()) {
        const m = new Mesh(k.b.build(), propMaterial());
        m.layers.enable(LAYER_SHADOW);
        m.matrixAutoUpdate = false;
        this.h.scene.add(m);
      }
      if (!k.cloth.isEmpty()) {
        const m = new Mesh(k.cloth.build(), propMaterialDouble());
        m.layers.enable(LAYER_SHADOW);
        m.matrixAutoUpdate = false;
        this.h.scene.add(m);
      }
      if (!k.walk.isEmpty()) {
        const c = k.walk.collider();
        this.h.physics.addTrimesh(c.vertices, c.indices, { surface: 'wood' });
      }
      for (const s of k.solids) this.h.physics.addBox(s.x, s.y, s.z, s.hx, s.hy, s.hz, s.yaw, { surface: s.surface });
      for (const l of k.lights) lights.push(l);
    }
    haloMesh(this.h.scene, lights);
  }

  update(dt: number): void {
    for (const v of this.winds.values()) updateWind(v, dt);
  }
}
