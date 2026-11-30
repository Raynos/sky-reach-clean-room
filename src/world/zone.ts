/**
 * The hand-made zone: every gate, village, bridge, shrine and person,
 * placed on the islands the layout grew. Build before the world is dressed
 * so flora keeps clear of what stands here.
 */
import { Group, Mesh, Vector3, type BufferGeometry, type Object3D, type Scene } from 'three';
import { bus } from '../core/events';
import type { Combat } from '../game/combat';
import { QUESTS } from '../game/data/quests';
import type { Rpg } from '../game/rpg';
import { COL, type Fx } from '../fx/fx';
import type { Player } from '../player/player';
import type { MovingPlatform, Physics } from '../core/physics';
import { G } from '../core/physics';
import { LAYER_SHADOW } from '../render/engine';
import { propMaterial, propMaterialDouble } from '../render/materials';
import { Rng } from '../util/rng';
import type { Flows } from './flow';
import type { Island } from './island';
import { C, Kit, ROOFS } from './kit';
import { NpcActors } from './npcs';
import type { Sites } from './sites';
import { glowBridge, haloMesh, ropeBridge, updateWind, updraftVisual, windRiverVisual, type WindVisual, softLights } from './skyways';
import type { World } from './world';
import { buildCrown } from './zoneCrown';
import { buildDeep } from './zoneDeep';
import { buildExtras } from './zoneExtras';
import { buildHeights } from './zoneHigh';
import { buildMovers } from './zoneMovers';
import { buildRoadTier } from './zoneRoad';
import { Ways } from './ways';

export interface ZoneHost {
  scene: Scene;
  world: World;
  physics: Physics;
  sites: Sites;
  flows: Flows;
}

/** Live systems the zone talks to once the game exists. */
export interface ZoneCtx {
  player: Player;
  combat: Combat;
  rpg: Rpg;
  fx: Fx;
}

/** What a builder knows about a way's ends and gate (anything left out is found from the world). */
export interface WayOpts {
  /** Place of the entry end / the exit end (island, floor or mover id; null = open sky). */
  from?: string | null;
  to?: string | null;
  /** What opens it, when the story gates it (unlock id, or `quest:<id>`). */
  gate?: string;
  /** Way id (defaults to the wind's id, or one made from the ends). */
  id?: string;
  /** Label noun when the kind's own does not fit. */
  noun?: string;
}

interface Vent {
  pos: Vector3;
  to: Vector3;
  h: number;
  dur: number;
  cool: number;
}

interface Target {
  node: Object3D;
  pos: Vector3;
  base: Vector3;
  alive: boolean;
  t: number;
  phase: number;
}

export const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const TAU = Math.PI * 2;
const _a = new Vector3();

/**
 * Loose pieces move by their node's transform, so the usual frustum test works
 * on them; pad the bounds for the wind sway the prop shader adds to cloth and leaves.
 */
function padBounds(geo: BufferGeometry): BufferGeometry {
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  geo.boundingSphere!.radius += 3;
  return geo;
}

export class Zone {
  readonly npcs: NpcActors;
  readonly winds = new Map<string, WindVisual>();
  /** Every way across, recorded by the builders below (see ways.ts). */
  readonly ways: Ways;
  private kits = new Map<string, Kit>();
  readonly rng = new Rng(90210);
  readonly windmills: Object3D[] = [];
  /** Loose things that turn slowly and bob (chimes, relics). */
  readonly spin: Object3D[] = [];
  /** Fake local light (see softLights). */
  readonly pools: { pos: Vector3; r: number; color: number; power?: number }[] = [];
  readonly shafts: { top: Vector3; height: number; rTop: number; rBot: number; color: number; power?: number }[] = [];
  readonly onBind: ((ctx: ZoneCtx) => void)[] = [];
  /** Start point of a new game. */
  readonly start = new Vector3();
  startYaw = Math.PI / 2;
  ctx: ZoneCtx | null = null;
  private vents: Vent[] = [];
  private targets: Target[] = [];
  /** Per-frame hooks from the bigger pieces (movers, dungeons). */
  readonly ticks: ((dt: number, ctx: ZoneCtx) => void)[] = [];
  time = 0;

  constructor(readonly h: ZoneHost) {
    this.npcs = new NpcActors(h.scene, h.sites);
    this.ways = new Ways(h.world.islands);
  }

  // ───────────────────────── helpers ─────────────────────────

  isl(id: string): Island {
    const i = this.h.world.byId.get(id);
    if (!i) throw new Error(`no island ${id}`);
    return i;
  }

  /** Kit for an island's structures (one mesh per island, so it culls). */
  kit(id: string): Kit {
    let k = this.kits.get(id);
    if (!k) this.kits.set(id, (k = new Kit()));
    return k;
  }

  /** World point on an island from local coords (y on the ground). */
  pt(id: string, lx: number, lz: number, lift = 0): Vector3 {
    const i = this.isl(id);
    const x = i.def.x + lx;
    const z = i.def.z + lz;
    return V(x, (i.topY(x, z) ?? i.def.y) + lift, z);
  }

  /** Begin a piece on an island at local coords; keeps flora `clear` metres away. */
  put(id: string, lx: number, lz: number, yaw = 0, clear = 0, lift = 0): Kit {
    const p = this.pt(id, lx, lz, lift);
    if (clear > 0) this.h.world.addClearing(id, p.x, p.z, clear);
    return this.kit(id).at(p.x, p.y, p.z, yaw);
  }

  /** Yaw that makes a piece at (lx,lz) face the local point (tx,tz). */
  face(lx: number, lz: number, tx = 0, tz = 0): number {
    return Math.atan2(tx - lx, tz - lz);
  }

  /** The walkable edge of an island toward a world point. */
  rim(id: string, tx: number, tz: number, inset = 0.9): Vector3 {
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

  site(id: string, pos: Vector3, radius: number, yaw = 0, halfHeight = 30): void {
    this.h.sites.set(id, pos, { radius, halfHeight, yaw });
  }

  npc(id: string, isl: string, lx: number, lz: number, yaw: number): void {
    this.npcs.add(id, this.pt(isl, lx, lz), yaw);
  }

  /** A rope bridge between two islands (rim to rim), optionally aimed at local points. */
  bridge(a: string, b: string, aimA?: [number, number], aimB?: [number, number]): void {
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
    this.ways.add({ id: `rope:${a}-${b}`, kind: 'rope', from: { place: a, pos: pa }, to: { place: b, pos: pb }, speed: 5 });
  }

  /** A glow bridge through world points (only the board rides it). */
  glow(points: Vector3[], width = 3.4, o: WayOpts = {}): void {
    const gb = glowBridge(this.h.scene, points, width);
    this.h.physics.addTrimesh(gb.vertices, gb.indices, { group: G.GLOW, surface: 'glow' });
    const a = points[0];
    const b = points[points.length - 1];
    this.ways.add({
      id: o.id ?? `glow:${o.from ?? 'a'}-${o.to ?? 'b'}:${this.ways.ways.length}`, kind: 'glow',
      from: { place: o.from, pos: a }, to: { place: o.to, pos: b }, needs: 'board', path: points, speed: 14, width: width / 2 + 0.5,
    });
  }

  /** A wind river: carries the board one way along `pts` (a loop when it ends where it starts). */
  river(id: string, pts: Vector3[], radius = 7, speed = 26, active = true, o: WayOpts = {}): void {
    const r = this.h.flows.addRiver(id, pts, radius, speed, active);
    this.ways.add({
      id: o.id ?? id, kind: 'river', needs: 'board', oneWay: true, gate: o.gate, noun: o.noun, speed, width: radius,
      // a loop has no mouths: it joins nothing by itself
      from: { place: r.closed ? (o.from ?? null) : o.from, pos: r.pts[0] },
      to: { place: r.closed ? (o.to ?? null) : o.to, pos: r.pts[r.pts.length - 1] },
      path: r.pts, open: () => r.active,
    });
    const v = windRiverVisual(this.h.scene, r.curve, radius, speed, this.winds.size + 1);
    v.on = v.target = active ? 1 : 0;
    v.mat.uniforms.uOn.value = v.on;
    v.mesh.visible = active;
    this.winds.set(id, v);
  }

  /** An updraft: a column of wind from y0 up to y1 that throws you high (on foot or on the board). */
  updraft(id: string, x: number, z: number, y0: number, y1: number, radius: number, speed = 16, active = true, o: WayOpts = {}): void {
    const u = this.h.flows.addUpdraft(id, x, z, y0, y1, radius, speed, active);
    const foot = V(x, y0 + 1, z);
    const top = V(x, y1, z);
    this.ways.add({
      id: o.id ?? id, kind: 'updraft', oneWay: true, gate: o.gate, noun: o.noun, speed: speed * 0.6, width: radius,
      from: { place: o.from, pos: foot }, to: { place: o.to, pos: top }, path: [foot, top], open: () => u.active,
    });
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

  shrine(isl: string, lx: number, lz: number, siteId: string, radius: number, yawOut: number, name: string): void {
    const k = this.put(isl, lx, lz, 0, 3.4);
    k.windShrine();
    const p = this.pt(isl, lx, lz);
    // you wake a few steps in front of the crystal
    const wake = V(p.x + Math.sin(yawOut) * 4.4, p.y, p.z + Math.cos(yawOut) * 4.4);
    const i = this.isl(isl);
    wake.y = (i.topY(wake.x, wake.z) ?? p.y) + 0.05;
    this.site(siteId, wake, radius, yawOut);
    this.ways.addShrine(siteId, wake, isl);
    this.h.sites.addInteractable({ id: `windshrine_${siteId}`, kind: 'shrine', pos: V(p.x, p.y + 1, p.z), name, verb: 'Attune', radius: 3.6, markerY: 2.2 });
  }

  /** The road beyond a gate: a causeway out into the haze, barred a little way along. */
  roadOut(id: string, edge: Vector3, dx: number, dz: number): void {
    const k = this.kit(id);
    const far = V(edge.x + dx * 46, edge.y - 3, edge.z + dz * 46);
    // the road to the rest of the world: barred for now, it leads nowhere in the zone
    this.ways.add({ id: `road:${id}`, kind: 'road', from: { place: id, pos: edge.clone() }, to: { place: null, pos: far }, open: () => false });
    const span = ropeBridge(k, edge, far, { width: 2.6, sag: 2.4, lanterns: true });
    this.h.physics.addTrimesh(span.vertices, span.indices, { surface: 'wood' });
    for (const r of span.rails) this.h.physics.addBox(r.x, r.y, r.z, r.hx, r.hy, r.hz, r.yaw);
    const yaw = Math.atan2(dx, dz);
    k.at(edge.x + dx * 7, edge.y - 0.75, edge.z + dz * 7, yaw);
    k.fence(-1.4, 0, 1.4, 0, 1.2, false);
    k.banner(0, 1.9, 0, 1.1, 0.9, C.red, C.mustard, 0);
    k.b.boxOn(0.1, 2.0, 0.1, { color: C.timber }, 0, 0, 0);
    this.h.physics.addBox(edge.x + dx * 7, edge.y + 1, edge.z + dz * 7, 2.2, 3, 0.3, yaw);
  }

  // ───────────────────────── build ─────────────────────────

  build(): void {
    this.westgate();
    this.orchards();
    this.kitewick();
    buildRoadTier(this);
    buildDeep(this);
    buildHeights(this);
    buildMovers(this);
    buildCrown(this);
    buildExtras(this);
    this.finish();
    this.ways.resolve();
  }

  private westgate(): void {
    const id = 'westgate';
    const rng = this.rng;
    // the west road comes in through the great arch
    this.put(id, -18.5, 0, Math.PI / 2, 6).gateArch(C.teal);
    this.roadOut(id, this.rim(id, -400, this.isl(id).def.z, 0.9), -1, 0);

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
    this.site('kitewick_ferry', V(dockEdge.x + 17.5, dockEdge.y + 0.25, dockEdge.z), 0);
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
    softLights(this.h.scene, this.pools, this.shafts);
  }

  // ───────────────────────── interactive pieces ─────────────────────────

  /** Build a loose object (its own meshes) from a fresh kit at the origin. */
  piece(build: (k: Kit) => void, shadow = true): Group {
    return this.pieceKit(build, shadow).node;
  }

  pieceKit(build: (k: Kit) => void, shadow = true): { node: Group; kit: Kit } {
    const k = new Kit();
    k.at(0, 0, 0, 0);
    build(k);
    const g = new Group();
    if (!k.b.isEmpty()) {
      const m = new Mesh(padBounds(k.b.build()), propMaterial());
      if (shadow) m.layers.enable(LAYER_SHADOW);
      g.add(m);
    }
    if (!k.cloth.isEmpty()) {
      const m = new Mesh(padBounds(k.cloth.build()), propMaterialDouble());
      if (shadow) m.layers.enable(LAYER_SHADOW);
      g.add(m);
    }
    this.h.scene.add(g);
    return { node: g, kit: k };
  }

  /**
   * A loose piece that moves and can be stood on. What the build puts in the
   * kit's `walk` builder, plus its solids, becomes the collider.
   */
  mover(id: string, build: (k: Kit) => void, surface = 'wood'): { node: Group; plat: MovingPlatform; kit: Kit } {
    const { node, kit } = this.pieceKit(build);
    for (const s of kit.solids) {
      kit.walk.reset().translate(s.x, s.y, s.z).rotateY(s.yaw);
      kit.walk.box(s.hx * 2, s.hy * 2, s.hz * 2, { color: 0 });
    }
    const c = kit.walk.collider();
    const plat = this.h.physics.addPlatform(id, node, c.vertices, c.indices, surface);
    return { node, plat, kit };
  }

  /** Does an active quest step still want this interactable used? */
  wants(id: string): boolean {
    const rpg = this.ctx?.rpg;
    if (!rpg) return false;
    for (const qid in QUESTS) {
      const qp = rpg.quests.progress(qid);
      if (!qp) continue;
      const step = rpg.quests.currentStep(qp);
      if (!step) continue;
      for (let i = 0; i < step.objectives.length; i++) {
        const o = step.objectives[i];
        if (o.type !== 'interact') continue;
        const k = o.ids.indexOf(id);
        if (k >= 0 && !((qp.progress[i] ?? 0) & (1 << k))) return true;
      }
    }
    return false;
  }

  /**
   * A quest object: prompts only while a quest wants it. `node` (optional)
   * is shown while wanted and hidden once used.
   */
  questObject(id: string, pos: Vector3, name: string, verb: string, opts: { node?: Object3D; radius?: number; onUse?: () => void; anchor?: Object3D; keep?: boolean } = {}): void {
    const it = this.h.sites.addInteractable({ id, kind: 'object', pos, name, verb, radius: opts.radius ?? 2.8, markerY: 1.6, anchor: opts.anchor ?? null, canUse: () => this.wants(id), onUse: opts.onUse ?? null });
    if (opts.node && !opts.keep) {
      const node = opts.node;
      this.ticks.push(() => {
        if ((this.frame & 15) === 0) node.visible = it.canUse!();
      });
    }
  }
  frame = 0;

  /** A gust vent: step on it and the wind throws you to `to`. */
  vent(isl: string, lx: number, lz: number, to: Vector3, height: number, dur = 2.1, o: WayOpts = {}): void {
    this.ventAt(this.put(isl, lx, lz, 0, 2.2), this.pt(isl, lx, lz), to, height, dur, { from: isl, ...o });
  }

  /** A gust vent anywhere: `k` must already be placed at `p`. */
  ventAt(k: Kit, p: Vector3, to: Vector3, height: number, dur = 2.1, o: WayOpts = {}): void {
    const mid = p.clone().lerp(to, 0.5);
    mid.y = Math.max(p.y, to.y) + height;
    this.ways.add({
      id: o.id ?? `vent:${o.from ?? 'v'}:${this.vents.length}`, kind: 'vent', oneWay: true, noun: o.noun,
      from: { place: o.from, pos: p.clone() }, to: { place: o.to, pos: to.clone() }, path: [p.clone(), mid, to.clone()], speed: p.distanceTo(to) / dur,
    });
    const b = k.b;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      b.blob(0.42, 0.3, 0.36, 1, { color: C.stoneCool, kind: 2, ao: [0.6, 1], lump: [0.1, 1] }, Math.cos(a) * 1.45, 0.12, Math.sin(a) * 1.45);
    }
    b.cyl(1.2, 1.2, 0.06, 16, { color: [0x7ae8ff, 0xd0fbff], kind: 4, emissive: 2.4 }, 0, 0.05, 0);
    b.ring(1.3, 0.07, 6, 20, { color: C.glowCyan, kind: 4, emissive: 3 }, 0, 0.12, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4;
      b.cyl(0.035, 0.05, 2.2, 5, { color: C.timber }, Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5);
      k.banner(Math.cos(a) * 1.5, 2.2, Math.sin(a) * 1.5, 0.3, 1.2, [C.glowCyan, 0xfff0d8, C.sky][i], 0xfff0d8, -a);
    }
    k.light(0, 0.6, 0, 2.2, C.glowCyan);
    updraftVisual(this.h.scene, p.x, p.z, p.y + 0.2, p.y + 7, 1.25, 9, this.vents.length + 3);
    this.vents.push({ pos: p, to, h: height, dur, cool: 0 });
  }

  /** A paper kite to shoot for practice; pops and comes back. */
  kiteTarget(pos: Vector3, c1: number, c2: number): void {
    const node = this.piece((k) => {
      const c = k.cloth;
      const pa = (col: number) => ({ color: col, kind: 3 as const, sway: 0.2, sss: 0.9, ao: 1 });
      c.tri(V(0, 1.1, 0), V(-0.75, 0.2, 0), V(0, 0.2, 0), pa(c1), true);
      c.tri(V(0, 1.1, 0), V(0, 0.2, 0), V(0.75, 0.2, 0), pa(c2), true);
      c.tri(V(-0.75, 0.2, 0), V(0, -1.1, 0), V(0, 0.2, 0), pa(c2), true);
      c.tri(V(0, 0.2, 0), V(0, -1.1, 0), V(0.75, 0.2, 0), pa(c1), true);
      k.b.cyl(0.26, 0.26, 0.05, 10, { color: 0xfff4e0 }, 0, 0.2, 0.03).cyl(0.14, 0.14, 0.06, 10, { color: C.red, kind: 4, emissive: 1.2 }, 0, 0.2, 0.05);
      for (let i = 0; i < 4; i++) c.tri(V(-0.12, -1.3 - i * 0.45, 0), V(0.12, -1.3 - i * 0.45, 0), V(0, -1.6 - i * 0.45, 0), { ...pa(i % 2 ? c1 : c2), sway: 0.9 }, true);
    }, false);
    // face the dock (west)
    node.rotation.y = -Math.PI / 2;
    node.position.copy(pos);
    this.targets.push({ node, pos: pos.clone(), base: pos.clone(), alive: true, t: 0, phase: this.targets.length * 1.7 });
  }

  /** Bind the live game systems. */
  bind(ctx: ZoneCtx): void {
    this.ctx = ctx;
    for (const f of this.onBind) f(ctx);
    bus.on('unlocked', (e) => this.onUnlock(e.id));
    for (const id of ['great_updraft', 'cinder_gull']) if (ctx.rpg.unlocked(id)) this.onUnlock(id);
  }

  /** Story switches: winds that wake, ships that appear. */
  readonly unlockHooks = new Map<string, (() => void)[]>();
  onUnlock(id: string): void {
    for (const f of this.unlockHooks.get(id) ?? []) f();
  }
  whenUnlocked(id: string, f: () => void): void {
    let l = this.unlockHooks.get(id);
    if (!l) this.unlockHooks.set(id, (l = []));
    l.push(f);
  }

  update(dt: number): void {
    this.time += dt;
    this.frame++;
    for (const v of this.winds.values()) updateWind(v, dt);
    for (const w of this.windmills) w.rotation.z += dt * 0.55;
    for (const o of this.spin) o.rotation.y += dt * 0.9;
    const ctx = this.ctx;
    if (!ctx) return;
    const p = ctx.player;
    // gust vents
    for (const v of this.vents) {
      v.cool = Math.max(0, v.cool - dt);
      if (v.cool > 0 || p.launched) continue;
      const dx = p.pos.x - v.pos.x;
      const dz = p.pos.z - v.pos.z;
      if (dx * dx + dz * dz < 1.5 * 1.5 && Math.abs(p.pos.y - v.pos.y) < 2.2 && (p.mode === 'foot' || p.mode === 'board')) {
        v.cool = 2.5;
        p.rideGust(v.to, v.h, v.dur);
        ctx.fx.ring(v.pos, 0.6, 4.5, 0.5, COL.cyan, 0.5);
        ctx.fx.burst(_a.copy(v.pos).setY(v.pos.y + 0.6), 26, COL.cyan, 9, 0.09, 0.7, -4);
      }
    }
    // practice kites bob on the wind; a bolt pops them
    for (const t of this.targets) {
      if (!t.alive) {
        t.t -= dt;
        if (t.t <= 0) {
          t.alive = true;
          t.node.visible = true;
          ctx.fx.burst(t.pos, 10, COL.white, 3, 0.06, 0.4);
        }
        continue;
      }
      t.pos.set(t.base.x + Math.sin(this.time * 0.5 + t.phase) * 1.6, t.base.y + Math.sin(this.time * 0.8 + t.phase * 2) * 1.0, t.base.z + Math.cos(this.time * 0.37 + t.phase) * 2.2);
      t.node.position.copy(t.pos);
      t.node.rotation.z = Math.sin(this.time * 1.1 + t.phase) * 0.2;
      if (p.pos.distanceToSquared(t.pos) > 90 * 90) continue;
      for (const pr of ctx.combat.projectiles) {
        if (!pr.fromPlayer || !pr.alive) continue;
        if (pr.pos.distanceToSquared(t.pos) < 1.5 * 1.5) {
          t.alive = false;
          t.t = 7;
          t.node.visible = false;
          ctx.fx.burst(t.pos, 30, COL.gold, 8, 0.1, 0.8, 6);
          ctx.fx.flutter(t.pos, 14, COL.petal, 4, 0.8);
          ctx.fx.ring(t.pos, 0.3, 2.6, 0.35, COL.warm, 0.4);
          bus.emit('questFlag', { flag: 'kite_target_shot' });
          break;
        }
      }
    }
    for (const f of this.ticks) f(dt, ctx);
  }
}
