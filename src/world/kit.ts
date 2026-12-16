/**
 * The building kit: everything people have made in the Reach, drawn from
 * coloured primitives. Each piece is placed at (x, y, z) facing `yaw`
 * (its front looks along +Z at yaw 0) and records the boxes you bump into.
 */
import { Vector3 } from 'three';
import { KIND, MeshBuilder, type Paint } from '../util/meshBuilder';
import type { Rng } from '../util/rng';

export interface Solid {
  x: number;
  y: number;
  z: number;
  hx: number;
  hy: number;
  hz: number;
  yaw: number;
  /** Local rotations for moving ramps and pitched landings, in YXZ order. */
  pitch?: number;
  roll?: number;
  surface: string;
}

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// ── palette: warm storybook, nothing black, nothing grey ──
export const C = {
  plaster: [0xe9cfa6, 0xfff0d0] as [number, number],
  plasterRose: [0xe8b79c, 0xffe0c8] as [number, number],
  stone: [0xb98f80, 0xe6c4a8] as [number, number],
  stoneCool: [0xa48a94, 0xdcc4c0] as [number, number],
  stoneDark: [0x8a6670, 0xc09a94] as [number, number],
  timber: 0x7a4e38,
  timberDark: 0x5e3a30,
  wood: [0x9a6a48, 0xc89a68] as [number, number],
  woodPale: [0xc09a70, 0xe8cc9a] as [number, number],
  plank: [0xa87a52, 0xd4a878] as [number, number],
  rope: 0xd8b888,
  thatch: [0xc89a4a, 0xf0cc70] as [number, number],
  brass: 0xf0b84a,
  iron: 0x7a6474,
  glowWarm: 0xffd890,
  glowCyan: 0x8af4ff,
  canvas: [0xe8d8b8, 0xfff4dc] as [number, number],
  red: 0xd9553f,
  teal: 0x3f9aa0,
  plum: 0x94608e,
  mustard: 0xe6ae3c,
  rose: 0xe88a8a,
  sky: 0x6fb6d8,
  leaf: [0x5e9a3c, 0xb8d658] as [number, number],
};

export const ROOFS: [number, number][] = [
  [0x2f7f8a, 0x57b4b0], // teal
  [0xc25a3c, 0xee9460], // terracotta
  [0x7c4e7c, 0xb880a8], // plum
  [0xcf9432, 0xf2c860], // mustard
  [0xb8505a, 0xe88a84], // rose
];
const DOORS = [0x3f9aa0, 0xd9553f, 0xe6ae3c, 0x6a8f4a, 0x94608e];

export class Kit {
  /** Opaque props. */
  readonly b = new MeshBuilder();
  /** Thin two-sided things: cloth, sails, flags, kites. */
  readonly cloth = new MeshBuilder();
  /** Walkable extras that need exact shapes (stairs, ramps, decks). */
  readonly walk = new MeshBuilder();
  readonly solids: Solid[] = [];
  /** Warm light points for the glow pass (lanterns, windows): x,y,z,size. */
  readonly lights: { pos: Vector3; size: number; color: number }[] = [];

  private yaw = 0;
  private ox = 0;
  private oy = 0;
  private oz = 0;

  /** Start a piece at a spot. */
  at(x: number, y: number, z: number, yaw = 0): this {
    this.ox = x;
    this.oy = y;
    this.oz = z;
    this.yaw = yaw;
    for (const b of [this.b, this.cloth, this.walk]) b.reset().translate(x, y, z).rotateY(yaw);
    return this;
  }

  /** Local point → world. */
  world(lx: number, ly: number, lz: number, out = new Vector3()): Vector3 {
    const c = Math.cos(this.yaw);
    const s = Math.sin(this.yaw);
    return out.set(this.ox + lx * c + lz * s, this.oy + ly, this.oz - lx * s + lz * c);
  }

  /** A collision box in the piece's local space (centre + half extents). */
  solid(lx: number, ly: number, lz: number, hx: number, hy: number, hz: number, surface = 'wood', yaw = 0): void {
    const p = this.world(lx, ly, lz);
    this.solids.push({ x: p.x, y: p.y, z: p.z, hx, hy, hz, yaw: this.yaw + yaw, surface });
  }

  light(lx: number, ly: number, lz: number, size = 1, color = C.glowWarm): void {
    this.lights.push({ pos: this.world(lx, ly, lz), size, color });
  }

  // ───────────────────────── small things ─────────────────────────

  /** Hanging lantern body at a local point. */
  lantern(lx: number, ly: number, lz: number, s = 1, color = C.glowWarm): void {
    const b = this.b;
    b.cyl(0.13 * s, 0.13 * s, 0.05 * s, 6, { color: C.iron }, lx, ly + 0.14 * s, lz);
    b.cyl(0.1 * s, 0.12 * s, 0.26 * s, 6, { color, kind: KIND.glow, emissive: 2.6 }, lx, ly - 0.12 * s, lz);
    b.cyl(0.14 * s, 0.14 * s, 0.04 * s, 6, { color: C.iron }, lx, ly - 0.16 * s, lz);
    b.cone(0.15 * s, 0.14 * s, 6, { color: C.iron }, lx, ly + 0.19 * s, lz);
    this.light(lx, ly, lz, 0.9 * s, color);
  }

  lampPost(h = 3.2): this {
    const b = this.b;
    b.cyl(0.07, 0.1, h, 6, { color: [C.timberDark, C.timber], ao: [0.7, 1] });
    b.cyl(0.16, 0.2, 0.3, 6, { color: C.stone, kind: KIND.rock });
    b.beam(V(0, h - 0.1, 0), V(0.55, h + 0.12, 0), 0.07, { color: C.timber });
    b.beam(V(0.55, h + 0.12, 0), V(0.55, h - 0.1, 0), 0.03, { color: C.iron });
    this.lantern(0.55, h - 0.3, 0, 1.15);
    this.solid(0, h / 2, 0, 0.12, h / 2, 0.12);
    return this;
  }

  crate(s = 0.8, lx = 0, ly = 0, lz = 0, rot = 0): this {
    const b = this.b;
    b.push().translate(lx, ly, lz).rotateY(rot);
    b.boxOn(s, s, s, { color: C.wood, ao: [0.7, 1] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.boxOn(0.08, s + 0.04, 0.08, { color: C.timber }, (sx * s) / 2, 0, (sz * s) / 2);
    b.boxOn(s + 0.05, 0.07, s + 0.05, { color: C.timber }, 0, s - 0.03, 0);
    b.pop();
    this.solid(lx, ly + s / 2, lz, s / 2, s / 2, s / 2, 'wood', rot);
    return this;
  }

  barrel(lx = 0, ly = 0, lz = 0, s = 1): this {
    const b = this.b;
    b.lathe([[0.01, 0], [0.3 * s, 0], [0.37 * s, 0.4 * s], [0.3 * s, 0.85 * s], [0.01, 0.85 * s]], 9, { color: C.wood, ao: [0.7, 1] }, lx, ly, lz);
    b.cyl(0.345 * s, 0.345 * s, 0.05 * s, 9, { color: C.iron }, lx, ly + 0.18 * s, lz);
    b.cyl(0.345 * s, 0.345 * s, 0.05 * s, 9, { color: C.iron }, lx, ly + 0.62 * s, lz);
    this.solid(lx, ly + 0.42 * s, lz, 0.3 * s, 0.42 * s, 0.3 * s);
    return this;
  }

  sack(lx: number, ly: number, lz: number, s = 1, color = 0xd8b884): this {
    this.b.blob(0.32 * s, 0.26 * s, 0.26 * s, 1, { color: [0xb89868, color], ao: [0.7, 1], lump: [0.05, 2] }, lx, ly + 0.22 * s, lz);
    return this;
  }

  /** Fence from local a to local b (posts + two rails); blocks walking. */
  fence(ax: number, az: number, bx: number, bz: number, h = 0.95, solid = true): this {
    const b = this.b;
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / 1.7));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      b.boxOn(0.13, h + 0.12, 0.13, { color: [C.timberDark, C.timber], ao: [0.7, 1] }, ax + (bx - ax) * t, -0.1, az + (bz - az) * t);
    }
    for (const yy of [h * 0.45, h * 0.86]) b.beam(V(ax, yy, az), V(bx, yy, bz), 0.07, { color: C.wood }, 0.1);
    if (solid) this.solid((ax + bx) / 2, h / 2, (az + bz) / 2, 0.1, h / 2, len / 2, 'wood', Math.atan2(bx - ax, bz - az));
    return this;
  }

  /** A pennant string between two local points. */
  bunting(a: Vector3, bb: Vector3, n = 7, sag = 0.5, colors = [C.red, C.mustard, C.teal, C.rose, C.plum]): this {
    const pts: Vector3[] = [];
    for (let i = 0; i <= n * 2; i++) {
      const t = i / (n * 2);
      const p = a.clone().lerp(bb, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      pts.push(p);
    }
    for (let i = 0; i < pts.length - 1; i++) this.b.beam(pts[i], pts[i + 1], 0.025, { color: C.rope });
    const dir = bb.clone().sub(a).setY(0).normalize();
    for (let i = 0; i < n; i++) {
      const p0 = pts[i * 2];
      const p2 = pts[i * 2 + 2] ?? pts[pts.length - 1];
      const mid = p0.clone().lerp(p2, 0.5);
      const tip = mid.clone().add(V(0, -0.5, 0));
      const w = 0.22;
      this.cloth.tri(mid.clone().addScaledVector(dir, -w), mid.clone().addScaledVector(dir, w), tip, { color: colors[i % colors.length], sway: 0.5, kind: KIND.foliage, sss: 0.5 }, true);
    }
    return this;
  }

  /** A cloth banner hanging from a local point. */
  banner(lx: number, ly: number, lz: number, w: number, h: number, color: number, trim = C.mustard, rot = 0): this {
    const c = this.cloth;
    c.push().translate(lx, ly, lz).rotateY(rot);
    const seg = 4;
    for (let i = 0; i < seg; i++) {
      const y0 = (-h * i) / seg;
      const y1 = (-h * (i + 1)) / seg;
      const paint: Paint = { color: i === seg - 1 ? trim : color, kind: KIND.foliage, sway: 0.12 + i * 0.16, sss: 0.4, ao: 1 };
      if (i === seg - 1) {
        c.tri(V(-w / 2, y0, 0), V(0, y1 - h * 0.08, 0), V(w / 2, y0, 0), paint, true);
      } else c.quad(V(-w / 2, y0, 0), V(-w / 2, y1, 0), V(w / 2, y1, 0), V(w / 2, y0, 0), paint, true);
    }
    c.pop();
    this.b.beam(V(lx - w / 2 - 0.1, ly + 0.03, lz), V(lx + w / 2 + 0.1, ly + 0.03, lz), 0.06, { color: C.timber });
    return this;
  }

  signpost(labels = 2): this {
    const b = this.b;
    b.cyl(0.07, 0.1, 2.6, 6, { color: [C.timberDark, C.timber] });
    for (let i = 0; i < labels; i++) {
      b.push().translate(0, 2.25 - i * 0.42, 0).rotateY(i * 2.2 + 0.4);
      b.box(1.1, 0.26, 0.06, { color: C.woodPale }, 0.5, 0, 0);
      b.cone(0.16, 0.26, 4, { color: C.woodPale }, 1.13, -0.13, 0);
      b.pop();
    }
    this.solid(0, 1.3, 0, 0.1, 1.3, 0.1);
    return this;
  }

  /** A kite aloft on a long string from a local anchor. */
  kite(ax: number, ay: number, az: number, kx: number, ky: number, kz: number, color: number, color2: number, s = 1): this {
    const a = V(ax, ay, az);
    const k = V(kx, ky, kz);
    // the string sags
    let prev = a;
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const p = a.clone().lerp(k, t);
      p.y -= Math.sin(t * Math.PI) * 1.4 * (1 - t * 0.5);
      this.b.beam(prev, p, 0.02, { color: 0xfff0d8, sway: 0.1 * t, kind: KIND.foliage });
      prev = p;
    }
    const c = this.cloth;
    c.push().translate(kx, ky, kz).rotateY(Math.atan2(kx - ax, kz - az)).rotateX(-0.6);
    const p = (col: number): Paint => ({ color: col, kind: KIND.foliage, sway: 0.5, sss: 0.9, ao: 1 });
    c.tri(V(0, 0.9 * s, 0), V(-0.6 * s, 0.2 * s, 0), V(0, 0.2 * s, 0), p(color), true);
    c.tri(V(0, 0.9 * s, 0), V(0, 0.2 * s, 0), V(0.6 * s, 0.2 * s, 0), p(color2), true);
    c.tri(V(-0.6 * s, 0.2 * s, 0), V(0, -0.9 * s, 0), V(0, 0.2 * s, 0), p(color2), true);
    c.tri(V(0, 0.2 * s, 0), V(0, -0.9 * s, 0), V(0.6 * s, 0.2 * s, 0), p(color), true);
    for (let i = 0; i < 4; i++) c.tri(V(-0.1 * s, (-1.1 - i * 0.42) * s, 0), V(0.1 * s, (-1.1 - i * 0.42) * s, 0), V(0, (-1.36 - i * 0.42) * s, 0), { ...p(i % 2 ? color : color2), sway: 0.9 }, true);
    c.pop();
    return this;
  }

  // ───────────────────────── buildings ─────────────────────────

  /**
   * A timber-framed cottage. w along local x, d along local z, door on +z.
   * Returns the roof ridge height.
   */
  cottage(rng: Rng, o: { w?: number; d?: number; floors?: number; roof?: [number, number]; plaster?: [number, number]; chimney?: boolean; sign?: number; porch?: boolean; thatch?: boolean } = {}): number {
    const b = this.b;
    const w = o.w ?? rng.range(5, 6.6);
    const d = o.d ?? rng.range(4.4, 5.6);
    const floors = o.floors ?? (rng.chance(0.4) ? 2 : 1);
    const roof = o.thatch ? C.thatch : (o.roof ?? rng.pick(ROOFS));
    const plaster = o.plaster ?? (rng.chance(0.3) ? C.plasterRose : C.plaster);
    const h1 = 2.7;
    const wallH = h1 * floors + (floors > 1 ? 0.1 : 0);
    const jet = floors > 1 ? 0.28 : 0;
    const door = rng.pick(DOORS);

    // footing
    b.boxOn(w + 0.4, 0.9, d + 0.4, { color: C.stone, kind: KIND.rock, ao: [0.55, 0.9], jitter: 0.05 }, 0, -0.55, 0);
    // ground floor
    b.boxOn(w, h1, d, { color: plaster, ao: [0.72, 1] }, 0, 0.3, 0);
    if (floors > 1) {
      b.boxOn(w + jet * 2, h1, d + jet * 2, { color: plaster, ao: [0.8, 1] }, 0, 0.3 + h1, 0);
      b.boxOn(w + jet * 2 + 0.1, 0.2, d + jet * 2 + 0.1, { color: C.timber }, 0, 0.3 + h1 - 0.1, 0);
    }
    const top = 0.3 + wallH;
    const ww = w + jet * 2;
    const dd = d + jet * 2;
    // timber frame
    const tp: Paint = { color: [C.timberDark, C.timber], ao: [0.75, 1] };
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        b.boxOn(0.24, h1, 0.24, tp, (sx * w) / 2, 0.3, (sz * d) / 2);
        if (floors > 1) b.boxOn(0.22, h1, 0.22, tp, (sx * ww) / 2, 0.3 + h1, (sz * dd) / 2);
      }
    }
    b.boxOn(ww + 0.16, 0.2, dd + 0.16, { color: C.timber }, 0, top - 0.12, 0);
    // front braces
    const zf = d / 2 + 0.02;
    b.beam(V(-w / 2 + 0.1, 0.4, zf), V(-w / 2 + 1.0, h1 + 0.1, zf), 0.13, tp, 0.08);
    b.beam(V(w / 2 - 0.1, 0.4, zf), V(w / 2 - 1.0, h1 + 0.1, zf), 0.13, tp, 0.08);

    // roof: gable along x
    const over = 0.55;
    const rh = dd * 0.62;
    const half = dd / 2 + over;
    const slope = Math.hypot(half, rh * (half / (dd / 2)));
    const ang = Math.atan2(rh * (half / (dd / 2)), half);
    const rp: Paint = { color: roof, ao: [0.75, 1], jitter: 0.04 };
    for (const s of [-1, 1]) {
      b.push().translate(0, top + rh, 0).rotateX(s * ang);
      b.box(ww + over * 2, 0.2, slope, rp, 0, -0.02, (s * slope) / 2);
      // tile rows
      for (let i = 1; i < 4; i++) b.box(ww + over * 2 + 0.06, 0.07, 0.12, { color: roof[0] }, 0, 0.1, (s * slope * i) / 4);
      b.pop();
    }
    b.beam(V(-ww / 2 - over - 0.1, top + rh + 0.08, 0), V(ww / 2 + over + 0.1, top + rh + 0.08, 0), 0.22, { color: o.thatch ? 0xb8863c : C.timber });
    // gables
    for (const s of [-1, 1]) {
      const x = (s * ww) / 2;
      const a = V(x, top, -dd / 2);
      const c = V(x, top, dd / 2);
      const p = V(x, top + rh, 0);
      if (s > 0) b.tri(a, p, c, { color: plaster, ao: 0.9 });
      else b.tri(c, p, a, { color: plaster, ao: 0.9 });
      b.beam(V(x + s * 0.02, top, 0), V(x + s * 0.02, top + rh - 0.2, 0), 0.14, tp, 0.06);
      // attic window
      b.box(0.08, 0.5, 0.5, { color: C.glowWarm, kind: KIND.glow, emissive: 1.5 }, x + s * 0.03, top + rh * 0.36, 0);
    }
    // chimney
    if (o.chimney ?? true) {
      const cx = (rng.chance(0.5) ? -1 : 1) * ww * 0.26;
      b.boxOn(0.62, rh + 1.0, 0.62, { color: C.stone, kind: KIND.rock, ao: [0.7, 1], jitter: 0.06 }, cx, top + 0.1, -dd * 0.22);
      b.boxOn(0.78, 0.16, 0.78, { color: C.stoneDark }, cx, top + rh + 1.0, -dd * 0.22);
    }
    // door
    const dx = floors > 1 ? -w * 0.18 : rng.range(-0.2, 0.2) * w;
    b.boxOn(1.0, 1.95, 0.12, { color: [door, door], ao: [0.7, 1] }, dx, 0.3, zf);
    b.boxOn(1.22, 0.16, 0.2, { color: C.timber }, dx, 2.25, zf);
    for (const s of [-1, 1]) b.boxOn(0.13, 1.98, 0.18, { color: C.timber }, dx + s * 0.56, 0.3, zf);
    b.sphere(0.05, 6, 4, { color: C.brass, kind: KIND.metal }, dx + 0.32, 1.3, zf + 0.09);
    b.boxOn(1.5, 0.3, 0.7, { color: C.stone, kind: KIND.rock }, dx, 0.0, zf + 0.35);
    this.lantern(dx + 0.95, 2.2, zf + 0.25, 0.9);
    b.beam(V(dx + 0.95, 2.5, zf), V(dx + 0.95, 2.5, zf + 0.25), 0.04, { color: C.iron });
    // windows
    const win = (lx: number, ly: number, lz: number, rotY: number, big = false) => {
      b.push().translate(lx, ly, lz).rotateY(rotY);
      const wx = big ? 1.1 : 0.8;
      b.box(wx, 0.95, 0.1, { color: C.glowWarm, kind: KIND.glow, emissive: 1.7 });
      b.box(wx + 0.16, 0.1, 0.16, { color: C.timber }, 0, 0.52, 0);
      b.box(wx + 0.24, 0.12, 0.22, { color: C.timber }, 0, -0.53, 0.03);
      b.box(0.06, 0.95, 0.13, { color: C.timber });
      b.box(wx, 0.06, 0.13, { color: C.timber });
      const sh = rng.pick(DOORS);
      for (const s of [-1, 1]) b.box(0.3, 0.98, 0.06, { color: sh }, s * (wx / 2 + 0.17), 0, 0.02);
      // flower box
      if (rng.chance(0.7)) {
        b.box(wx + 0.1, 0.18, 0.24, { color: C.wood }, 0, -0.68, 0.16);
        const fc = rng.pick([0xff8a9a, 0xffd25a, 0xff7a5a, 0xf8f0ff]);
        for (let i = 0; i < 4; i++) b.blob(0.13, 0.11, 0.12, 0, { color: i % 2 ? fc : 0x6aa84a, kind: KIND.foliage, sway: 0.2, ao: 1 }, -wx / 2 + 0.12 + (i * (wx - 0.2)) / 3, -0.52, 0.18);
      }
      b.pop();
      const p = this.world(lx, ly, lz);
      this.lights.push({ pos: p, size: 1.3, color: C.glowWarm });
    };
    const fx = dx > 0 ? -w * 0.26 : w * 0.26;
    win(fx, 1.75, zf, 0, true);
    win(-w / 2 - 0.02, 1.75, rng.range(-0.2, 0.2) * d, -Math.PI / 2);
    win(w / 2 + 0.02, 1.75, rng.range(-0.2, 0.2) * d, Math.PI / 2);
    if (floors > 1) {
      win(-ww * 0.22, 0.3 + h1 + 1.45, dd / 2 + 0.02, 0);
      win(ww * 0.22, 0.3 + h1 + 1.45, dd / 2 + 0.02, 0);
      win(0, 0.3 + h1 + 1.45, -dd / 2 - 0.02, Math.PI);
    } else win(rng.range(-0.2, 0.2) * w, 1.75, -d / 2 - 0.02, Math.PI);
    // hanging shop sign
    if (o.sign !== undefined) {
      const sx = dx > 0 ? dx - 1.4 : dx + 1.4;
      b.beam(V(sx, 2.75, zf), V(sx, 2.75, zf + 0.95), 0.07, { color: C.iron });
      b.box(0.08, 0.62, 0.62, { color: o.sign }, sx, 2.32, zf + 0.6);
      b.box(0.1, 0.72, 0.1, { color: C.brass, kind: KIND.metal }, sx, 2.32, zf + 0.93);
    }
    if (o.porch) {
      // awning over the door
      const col = rng.pick([C.red, C.teal, C.mustard]);
      for (let i = 0; i < 5; i++) {
        const x0 = dx - 1.5 + i * 0.6;
        this.cloth.quad(V(x0, 2.7, zf), V(x0, 2.3, zf + 1.5), V(x0 + 0.6, 2.3, zf + 1.5), V(x0 + 0.6, 2.7, zf), { color: i % 2 ? col : 0xfff0d8, kind: KIND.foliage, sway: 0.05, sss: 0.5, ao: 1 }, true);
      }
      for (const s of [-1, 1]) b.boxOn(0.09, 2.3, 0.09, { color: C.timber }, dx + s * 1.5, 0, zf + 1.5);
    }
    this.solid(0, top / 2, 0, w / 2 + 0.05, top / 2 + 0.2, d / 2 + 0.05, 'wood');
    return top + rh;
  }

  /** Market stall with a striped awning; counter faces +z. */
  stall(color: number, goods: 'tonics' | 'fruit' | 'cloth' | 'none' = 'fruit'): this {
    const b = this.b;
    const w = 3.2;
    const d = 1.8;
    b.boxOn(w, 0.95, 0.8, { color: C.wood, ao: [0.7, 1] }, 0, 0, 0.3);
    b.boxOn(w + 0.2, 0.08, 1.0, { color: C.woodPale }, 0, 0.95, 0.3);
    for (const sx of [-1, 1]) {
      b.boxOn(0.1, 2.5, 0.1, { color: C.timber }, (sx * w) / 2, 0, d / 2 - 0.1);
      b.boxOn(0.1, 2.9, 0.1, { color: C.timber }, (sx * w) / 2, 0, -d / 2);
    }
    const n = 6;
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 - 0.15 + (i * (w + 0.3)) / n;
      const x1 = x0 + (w + 0.3) / n;
      const p: Paint = { color: i % 2 ? color : 0xfff2dc, kind: KIND.foliage, sway: 0.04, sss: 0.6, ao: 1 };
      this.cloth.quad(V(x0, 2.95, -d / 2 - 0.2), V(x0, 2.4, d / 2 + 0.5), V(x1, 2.4, d / 2 + 0.5), V(x1, 2.95, -d / 2 - 0.2), p, true);
      this.cloth.tri(V(x0, 2.4, d / 2 + 0.5), V((x0 + x1) / 2, 2.12, d / 2 + 0.52), V(x1, 2.4, d / 2 + 0.5), p, true);
    }
    if (goods === 'fruit') {
      for (let i = 0; i < 9; i++) b.sphere(0.11, 6, 5, { color: [0xff7a5a, 0xffc24a, 0x9ad65a, 0xc86ae0][i % 4] }, -1.2 + (i % 5) * 0.55 + (i > 4 ? 0.27 : 0), 1.1 + (i > 4 ? 0.02 : 0), 0.2 + (i > 4 ? 0.3 : 0));
      b.boxOn(0.9, 0.3, 0.6, { color: C.woodPale }, 0.9, 1.0, 0.25);
    } else if (goods === 'tonics') {
      for (let i = 0; i < 7; i++) {
        const x = -1.25 + i * 0.42;
        const c = [0xff6a6a, 0x6ae0ff, 0xffd25a, 0x9aee7a][i % 4];
        b.cyl(0.07, 0.11, 0.22, 6, { color: c, kind: KIND.glow, emissive: 0.9 }, x, 1.03, 0.3 + (i % 2) * 0.2);
        b.cyl(0.035, 0.035, 0.1, 5, { color: C.woodPale }, x, 1.25, 0.3 + (i % 2) * 0.2);
      }
    } else if (goods === 'cloth') {
      for (let i = 0; i < 4; i++) b.cyl(0.14, 0.14, 0.9, 7, { color: [C.red, C.teal, C.mustard, C.plum][i] }, -1.1 + i * 0.7, 1.05, 0.3);
    }
    this.lantern(-w / 2 + 0.3, 2.25, d / 2 + 0.3, 0.8);
    this.solid(0, 0.5, 0.3, w / 2, 0.5, 0.45);
    return this;
  }

  /** A wind shrine: ring of stones, a floating crystal that glows cyan. Fast-travel and respawn point. */
  windShrine(): this {
    const b = this.b;
    b.cyl(2.3, 2.6, 0.35, 12, { color: C.stoneCool, kind: KIND.rock, ao: [0.6, 1], jitter: 0.05 }, 0, -0.1, 0);
    b.cyl(1.5, 1.7, 0.3, 12, { color: C.stone, kind: KIND.rock, ao: [0.7, 1] }, 0, 0.25, 0);
    b.ring(1.25, 0.06, 6, 24, { color: C.glowCyan, kind: KIND.glow, emissive: 2.2 }, 0, 0.56, 0);
    // three leaning pillars, tied with prayer ribbons
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      const x = Math.cos(a) * 1.95;
      const z = Math.sin(a) * 1.95;
      b.push().translate(x, 0.2, z).rotateY(-a).rotateZ(0.14);
      b.cyl(0.2, 0.3, 3.4, 5, { color: C.stoneCool, kind: KIND.rock, ao: [0.6, 1] });
      b.box(0.1, 0.5, 0.36, { color: C.glowCyan, kind: KIND.glow, emissive: 1.8 }, -0.2, 2.0, 0);
      b.pop();
      this.banner(Math.cos(a) * 1.75, 3.2, Math.sin(a) * 1.75, 0.34, 1.3, [C.glowCyan, 0xfff0d8, C.mustard][i], 0xfff0d8, -a + Math.PI / 2);
    }
    // the crystal
    b.push().translate(0, 2.0, 0);
    b.cone(0.38, 0.9, 5, { color: [0xbafcff, 0xffffff], kind: KIND.glow, emissive: 3.2 });
    b.rotateX(Math.PI);
    b.cone(0.38, 0.55, 5, { color: [0x7ae8ff, 0xbafcff], kind: KIND.glow, emissive: 3.2 });
    b.pop();
    this.light(0, 2.0, 0, 3.2, C.glowCyan);
    this.solid(0, 0.2, 0, 1.5, 0.35, 1.5, 'stone');
    return this;
  }

  /** The great arch of an edge gate; the road passes through along local z. */
  gateArch(color: number): this {
    const b = this.b;
    const sp: Paint = { color: C.stone, kind: KIND.rock, ao: [0.55, 1], jitter: 0.06 };
    for (const s of [-1, 1]) {
      b.boxOn(2.4, 7.2, 2.6, sp, s * 4.2, -0.6, 0);
      b.boxOn(2.9, 0.5, 3.1, { color: C.stoneDark, kind: KIND.rock }, s * 4.2, 6.6, 0);
      b.boxOn(2.8, 0.8, 3.0, { color: C.stoneDark, kind: KIND.rock }, s * 4.2, -0.6, 0);
      // watch-fire bowls
      b.lathe([[0.01, 0], [0.5, 0.1], [0.7, 0.5], [0.6, 0.55], [0.01, 0.3]], 8, { color: C.brass, kind: KIND.metal }, s * 4.2, 7.1, 0);
      b.blob(0.42, 0.5, 0.42, 1, { color: [0xffb04a, 0xfff0a0], kind: KIND.glow, emissive: 3 }, s * 4.2, 7.75, 0);
      this.light(s * 4.2, 7.8, 0, 2.6);
      this.banner(s * 4.2, 6.2, 1.36, 1.5, 3.6, color, C.mustard);
      this.banner(s * 4.2, 6.2, -1.36, 1.5, 3.6, color, C.mustard);
      this.solid(s * 4.2, 3.3, 0, 1.2, 4, 1.3, 'stone');
    }
    // the arch: stones on a half circle
    const n = 11;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI;
      b.push().translate(Math.cos(a) * 3.6, 7.0 + Math.sin(a) * 2.5, 0).rotateZ(a - Math.PI / 2);
      b.box(1.25, 1.1, 2.2 - (i % 2) * 0.2, { color: i === Math.round(n / 2) ? C.stoneDark : C.stone, kind: KIND.rock, ao: 0.9, jitter: 0.06 });
      b.pop();
    }
    // keystone emblem
    b.cyl(0.55, 0.55, 0.3, 10, { color: C.brass, kind: KIND.metal }, 0, 9.3, 0);
    b.push().translate(0, 9.45, 1.15).rotateX(Math.PI / 2);
    b.torus(0.5, 0.09, 6, 16, { color: C.glowCyan, kind: KIND.glow, emissive: 2 });
    b.pop();
    return this;
  }

  /**
   * A timber pier running out along local +z from the origin: `len` metres
   * long, `w` wide; deck top at local y = 0.
   */
  pier(len: number, w = 4, rails = true): this {
    const b = this.b;
    const n = Math.ceil(len / 0.5);
    for (let i = 0; i < n; i++) {
      const z = (i + 0.5) * (len / n);
      b.box(w + (i % 3 === 0 ? 0.14 : 0), 0.12, len / n - 0.04, { color: C.plank, ao: 0.95, jitter: 0.08 }, 0, -0.06, z);
    }
    for (const s of [-1, 1]) b.box(0.22, 0.26, len, { color: C.timber }, s * (w / 2 - 0.2), -0.25, len / 2);
    const posts = Math.max(2, Math.round(len / 4));
    for (let i = 0; i <= posts; i++) {
      const z = (i / posts) * len;
      for (const s of [-1, 1]) {
        b.cyl(0.16, 0.2, 5.4, 6, { color: [C.timberDark, C.timber], ao: [0.5, 1] }, s * (w / 2 - 0.1), -5.0, z);
        if (rails) {
          b.cyl(0.11, 0.11, 1.3, 6, { color: C.timber }, s * (w / 2 - 0.1), 0, z);
          b.cyl(0.15, 0.15, 0.1, 6, { color: C.rope }, s * (w / 2 - 0.1), 1.0, z);
        }
      }
      if (i > 0) b.beam(V(-w / 2 + 0.1, -3.6, z), V(w / 2 - 0.1, -1.0, z - len / posts), 0.1, { color: C.timberDark });
    }
    if (rails) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < posts; i++) {
          const z0 = (i / posts) * len;
          const z1 = ((i + 1) / posts) * len;
          const x = s * (w / 2 - 0.1);
          const mid = V(x, 0.82, (z0 + z1) / 2);
          b.beam(V(x, 1.05, z0), mid, 0.045, { color: C.rope });
          b.beam(mid, V(x, 1.05, z1), 0.045, { color: C.rope });
        }
        this.solid(s * (w / 2 - 0.1), 0.6, len / 2, 0.08, 0.6, len / 2, 'wood');
      }
    }
    this.solid(0, -0.2, len / 2, w / 2, 0.2, len / 2, 'wood');
    return this;
  }

  /** Stone well / fountain basin with a glowing bowl. */
  fountain(): this {
    const b = this.b;
    b.cyl(2.2, 2.4, 0.7, 14, { color: C.stone, kind: KIND.rock, ao: [0.6, 1], jitter: 0.05 });
    b.cyl(1.9, 1.9, 0.1, 14, { color: [0x6fd6e0, 0xbaf6ff], kind: KIND.water }, 0, 0.56, 0);
    b.cyl(0.35, 0.5, 1.9, 8, { color: C.stoneCool, kind: KIND.rock, ao: [0.6, 1] }, 0, 0.3, 0);
    b.lathe([[0.01, 0], [0.5, 0.05], [1.0, 0.4], [0.92, 0.46], [0.01, 0.2]], 12, { color: C.stone, kind: KIND.rock }, 0, 2.1, 0);
    b.blob(0.3, 0.42, 0.3, 1, { color: [0x9af0ff, 0xffffff], kind: KIND.glow, emissive: 2.6 }, 0, 2.75, 0);
    this.light(0, 2.8, 0, 2.4, C.glowCyan);
    this.solid(0, 0.4, 0, 1.6, 0.5, 1.6, 'stone');
    return this;
  }

  /** A notice board; the face looks along +z. */
  noticeBoard(): this {
    const b = this.b;
    for (const s of [-1, 1]) b.boxOn(0.18, 3.0, 0.18, { color: [C.timberDark, C.timber] }, s * 1.5, -0.2, 0);
    b.box(3.0, 1.7, 0.12, { color: C.woodPale, ao: 0.95 }, 0, 1.7, 0);
    b.box(3.3, 0.16, 0.5, { color: C.timber }, 0, 2.75, 0.05);
    for (const s of [-1, 1]) {
      b.push().translate(0, 2.85, 0.05).rotateX(s * 0.5);
      b.box(3.4, 0.07, 0.6, { color: ROOFS[1] }, 0, 0, s * 0.3);
      b.pop();
    }
    const papers = [[-1.0, 2.0, 0.5, 0.66, 0xfff0d0], [-0.3, 1.6, 0.55, 0.7, 0xf8dca8], [0.45, 2.05, 0.5, 0.6, 0xfff0d0], [1.05, 1.55, 0.5, 0.66, 0xf0d0a0], [0.4, 1.3, 0.45, 0.5, 0xfff4e0]] as const;
    papers.forEach(([x, y, pw, ph, col], i) => {
      b.push().translate(x, y, 0.08).rotateZ((i % 2 ? 1 : -1) * 0.07);
      b.box(pw, ph, 0.02, { color: col });
      b.box(pw * 0.5, ph * 0.3, 0.025, { color: [C.red, C.plum, C.teal, C.red, C.mustard][i] }, 0, ph * 0.12, 0.005);
      b.sphere(0.035, 5, 4, { color: C.red }, 0, ph / 2 - 0.05, 0.03);
      b.pop();
    });
    this.lantern(1.75, 2.5, 0.2, 0.9);
    this.solid(0, 1.4, 0, 1.6, 1.5, 0.14);
    return this;
  }

  /** Open-fronted workshop (the board-wright's): roof on posts, bench, boards on a rack. */
  workshop(roof: [number, number]): this {
    const b = this.b;
    const w = 7;
    const d = 5;
    b.boxOn(w + 0.4, 0.5, d + 0.4, { color: C.stone, kind: KIND.rock, ao: [0.6, 0.9] }, 0, -0.3, 0);
    b.boxOn(w, 0.1, d, { color: C.plank, jitter: 0.06 }, 0, 0.2, 0);
    // back and side walls
    b.boxOn(w, 2.8, 0.25, { color: C.plaster, ao: [0.7, 1] }, 0, 0.3, -d / 2 + 0.12);
    b.boxOn(0.25, 2.8, d * 0.55, { color: C.plaster, ao: [0.7, 1] }, -w / 2 + 0.12, 0.3, -d * 0.22);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.boxOn(0.26, 3.0, 0.26, { color: [C.timberDark, C.timber] }, (sx * w) / 2, 0.2, (sz * d) / 2);
    b.boxOn(w + 0.3, 0.22, d + 0.3, { color: C.timber }, 0, 3.05, 0);
    const rh = 2.4;
    const half = d / 2 + 0.7;
    const ang = Math.atan2(rh * (half / (d / 2)), half);
    const slope = Math.hypot(half, rh * (half / (d / 2)));
    for (const s of [-1, 1]) {
      b.push().translate(0, 3.2 + rh, 0).rotateX(s * ang);
      b.box(w + 1.4, 0.2, slope, { color: roof, ao: [0.75, 1], jitter: 0.04 }, 0, 0, (s * slope) / 2);
      for (let i = 1; i < 4; i++) b.box(w + 1.46, 0.07, 0.12, { color: roof[0] }, 0, 0.12, (s * slope * i) / 4);
      b.pop();
    }
    for (const s of [-1, 1]) {
      const x = (s * w) / 2;
      const a = V(x, 3.2, -d / 2);
      const c = V(x, 3.2, d / 2);
      const p = V(x, 3.2 + rh, 0);
      if (s > 0) b.tri(a, p, c, { color: C.woodPale });
      else b.tri(c, p, a, { color: C.woodPale });
    }
    // workbench with a half-made board
    b.boxOn(2.6, 0.12, 0.9, { color: C.woodPale }, 1.4, 1.0, -1.2);
    for (const sx of [-1, 1]) b.boxOn(0.12, 0.8, 0.8, { color: C.timber }, 1.4 + sx * 1.1, 0.25, -1.2);
    b.push().translate(1.4, 1.2, -1.2).rotateY(0.2);
    b.blob(1.0, 0.06, 0.3, 1, { color: [0xd8a868, 0xf4d498] });
    b.pop();
    // boards on the back wall
    const cols = [C.teal, C.red, C.mustard, C.plum, C.sky];
    for (let i = 0; i < 5; i++) {
      b.push().translate(-2.6 + i * 0.95, 1.75, -d / 2 + 0.34).rotateZ(0.06 * (i - 2)).rotateX(-0.08);
      b.blob(0.3, 1.05, 0.05, 1, { color: [cols[i], 0xfff0d0], ao: 0.95 });
      b.box(0.5, 0.06, 0.06, { color: C.glowCyan, kind: KIND.glow, emissive: 1.6 }, 0, -0.5, 0.05);
      b.pop();
    }
    this.barrel(-2.8, 0.3, 1.6);
    this.crate(0.8, -1.9, 0.3, 1.8, 0.3);
    this.lantern(0, 2.75, d / 2 - 0.2, 1.2);
    this.lantern(2.6, 2.75, -1.0, 1.0);
    this.solid(0, 1.6, -d / 2 + 0.12, w / 2, 1.5, 0.15);
    this.solid(-w / 2 + 0.12, 1.6, -d * 0.22, 0.15, 1.5, d * 0.28);
    this.solid(1.4, 0.7, -1.2, 1.3, 0.5, 0.45);
    for (const sx of [-1, 1]) this.solid((sx * w) / 2, 1.6, d / 2, 0.14, 1.5, 0.14);
    return this;
  }

  /** A round lookout tower with a spiral ramp; platform top at local y = h. */
  lookoutTower(h = 9, r = 2.6): this {
    const b = this.b;
    b.cyl(r * 0.82, r, h, 12, { color: C.stone, kind: KIND.rock, ao: [0.55, 1], jitter: 0.06 }, 0, -0.5, 0);
    b.cyl(r + 1.5, r * 0.84, 0.5, 12, { color: C.stoneDark, kind: KIND.rock }, 0, h - 0.5, 0);
    b.cyl(r + 1.5, r + 1.5, 0.14, 12, { color: C.plank }, 0, h, 0);
    this.walk.cyl(r + 1.5, r + 1.5, 0.3, 12, { color: 0 }, 0, h - 0.16, 0);
    // battlement posts and rope
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (i === 0) continue; // the ramp arrives here
      b.boxOn(0.24, 1.15, 0.24, { color: C.timber }, Math.cos(a) * (r + 1.3), h + 0.1, Math.sin(a) * (r + 1.3));
      const a2 = ((i + 1) / n) * Math.PI * 2;
      if (i < n - 1) b.beam(V(Math.cos(a) * (r + 1.3), h + 1.1, Math.sin(a) * (r + 1.3)), V(Math.cos(a2) * (r + 1.3), h + 1.1, Math.sin(a2) * (r + 1.3)), 0.07, { color: C.rope });
    }
    // conical roof on posts
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      b.boxOn(0.2, 3.0, 0.2, { color: C.timber }, Math.cos(a) * r * 0.9, h + 0.1, Math.sin(a) * r * 0.9);
    }
    b.cone(r + 1.2, 2.6, 10, { color: ROOFS[0], ao: [0.75, 1] }, 0, h + 3.0, 0);
    b.sphere(0.2, 6, 5, { color: C.brass, kind: KIND.metal }, 0, h + 5.65, 0);
    this.banner(0, h + 7.2, 0, 0.9, 1.6, C.red, C.mustard);
    b.cyl(0.04, 0.04, 1.6, 4, { color: C.timber }, 0, h + 5.7, 0);
    this.lantern(0, h + 2.6, 0, 1.6);
    // spiral ramp: wedge steps around the drum
    const turns = 1.25;
    const steps = Math.round(h / 0.3);
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const a = -t * turns * Math.PI * 2;
      const y = t * h;
      for (const bb of [b, this.walk]) {
        bb.push().translate(Math.cos(a) * (r + 0.55), y, Math.sin(a) * (r + 0.55)).rotateY(-a);
        bb.box(1.5, 0.3, 1.25, { color: i % 2 ? C.plank : C.woodPale, ao: 0.9 }, 0.1, -0.05, 0);
        bb.pop();
      }
      if (i % 4 === 0) {
        b.boxOn(0.12, 1.0, 0.12, { color: C.timber }, Math.cos(a) * (r + 1.25), y + 0.1, Math.sin(a) * (r + 1.25));
        b.beam(V(Math.cos(a) * (r + 1.25), y - 0.3, Math.sin(a) * (r + 1.25)), V(Math.cos(a) * r * 0.9, y - 1.3, Math.sin(a) * r * 0.9), 0.1, { color: C.timberDark });
      }
    }
    this.solid(0, h / 2, 0, r * 0.66, h / 2, r * 0.66, 'stone');
    return this;
  }

  /** A windmill tower; the sails are a separate spinning object (see returned hub point). */
  windmill(): Vector3 {
    const b = this.b;
    b.cyl(1.9, 2.9, 8.5, 10, { color: C.plaster, ao: [0.6, 1] }, 0, -0.5, 0);
    b.cyl(3.0, 3.1, 0.6, 10, { color: C.stone, kind: KIND.rock }, 0, -0.5, 0);
    b.cone(2.5, 2.6, 10, { color: ROOFS[1], ao: [0.75, 1] }, 0, 8.0, 0);
    b.boxOn(1.0, 1.9, 0.14, { color: C.teal }, 0, 0.0, 2.72);
    b.box(0.7, 0.8, 0.12, { color: C.glowWarm, kind: KIND.glow, emissive: 1.6 }, 0, 4.6, 2.3);
    b.box(0.7, 0.8, 0.12, { color: C.glowWarm, kind: KIND.glow, emissive: 1.6 }, 0, 6.6, 2.02);
    b.cyl(0.22, 0.22, 1.6, 6, { color: C.timber }, 0, 0, 0);
    b.push().translate(0, 8.3, 1.4).rotateX(Math.PI / 2);
    b.cyl(0.24, 0.24, 1.6, 8, { color: C.timber });
    b.pop();
    this.solid(0, 4, 0, 2.2, 4.5, 2.2, 'stone');
    return this.world(0, 8.3, 3.05);
  }

  /** A pirate / traveller tent. */
  tent(color: number, s = 1): this {
    const c = this.cloth;
    const w = 2.2 * s;
    const l = 3.2 * s;
    const h = 2.2 * s;
    const p = (col: number): Paint => ({ color: col, kind: KIND.foliage, sway: 0.04, sss: 0.5, ao: 1 });
    for (const sx of [-1, 1]) {
      c.quad(V(0, h, -l / 2), V(sx * w, 0, -l / 2), V(sx * w, 0, l / 2), V(0, h, l / 2), p(sx > 0 ? color : 0xf2dcb8), true);
    }
    c.tri(V(-w, 0, -l / 2), V(0, h, -l / 2), V(w, 0, -l / 2), p(0xe8d0a8), true);
    this.b.beam(V(0, 0, -l / 2), V(0, h + 0.3, -l / 2), 0.09, { color: C.timber });
    this.b.beam(V(0, 0, l / 2), V(0, h + 0.3, l / 2), 0.09, { color: C.timber });
    this.b.beam(V(0, h, -l / 2 - 0.2), V(0, h, l / 2 + 0.2), 0.07, { color: C.timber });
    this.solid(0, h / 2, 0, w * 0.6, h / 2, l / 2, 'cloth');
    return this;
  }

  /** A campfire with a cookpot glow. */
  campfire(): this {
    const b = this.b;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.blob(0.22, 0.16, 0.2, 0, { color: C.stoneCool, kind: KIND.rock }, Math.cos(a) * 0.6, 0.08, Math.sin(a) * 0.6);
    }
    for (let i = 0; i < 3; i++) b.beam(V(Math.cos(i * 2.1) * 0.5, 0.05, Math.sin(i * 2.1) * 0.5), V(-Math.cos(i * 2.1) * 0.3, 0.3, -Math.sin(i * 2.1) * 0.3), 0.12, { color: C.timberDark });
    b.cone(0.3, 0.8, 6, { color: [0xff8a3a, 0xfff0a0], kind: KIND.glow, emissive: 3.4 }, 0, 0.15, 0);
    this.light(0, 0.6, 0, 3, 0xffb060);
    return this;
  }

  /** A broken stone arch of the old Reach-builders. */
  ruinArch(rng: Rng, h = 5, w = 3.4, whole = true): this {
    const b = this.b;
    const sp: Paint = { color: C.stoneCool, kind: KIND.rock, ao: [0.55, 1], jitter: 0.07 };
    const hl = h;
    const hr = whole ? h : h * rng.range(0.45, 0.75);
    b.boxOn(1.0, hl, 1.0, sp, -w / 2, -0.4, 0);
    b.boxOn(1.0, hr, 1.0, sp, w / 2, -0.4, 0);
    b.boxOn(1.3, 0.4, 1.3, { color: C.stoneDark, kind: KIND.rock }, -w / 2, hl - 0.6, 0);
    this.solid(-w / 2, hl / 2, 0, 0.5, hl / 2, 0.5, 'stone');
    this.solid(w / 2, hr / 2, 0, 0.5, hr / 2, 0.5, 'stone');
    const n = 7;
    const upTo = whole ? n : rng.int(2, 4);
    for (let i = 0; i <= upTo; i++) {
      const a = Math.PI - (i / n) * Math.PI;
      b.push().translate(Math.cos(a) * (w / 2), hl - 0.3 + Math.sin(a) * (w * 0.42), 0).rotateZ(a - Math.PI / 2);
      b.box(0.95, 0.8, 0.95, sp);
      b.pop();
    }
    // old glow runes
    b.box(0.12, 1.2, 0.3, { color: C.glowCyan, kind: KIND.glow, emissive: 1.3 }, -w / 2 + 0.5, hl * 0.5, 0);
    return this;
  }

  /** A fallen or standing ruin pillar. */
  pillar(rng: Rng, h = 4, fallen = false): this {
    const b = this.b;
    const sp: Paint = { color: C.stoneCool, kind: KIND.rock, ao: [0.6, 1], jitter: 0.07 };
    if (fallen) {
      b.push().translate(0, 0.45, 0).rotateZ(Math.PI / 2 - 0.08).rotateX(rng.range(0, 3));
      b.cyl(0.5, 0.55, h, 8, sp, 0, -h / 2, 0);
      b.pop();
      this.solid(0, 0.4, 0, h / 2, 0.45, 0.5, 'stone');
    } else {
      b.cyl(0.75, 0.85, 0.5, 8, { color: C.stoneDark, kind: KIND.rock }, 0, -0.3, 0);
      b.cyl(0.5, 0.58, h, 8, sp, 0, 0.1, 0);
      if (rng.chance(0.6)) b.cyl(0.78, 0.6, 0.45, 8, { color: C.stoneDark, kind: KIND.rock }, 0, h + 0.05, 0);
      b.ring(0.56, 0.05, 5, 12, { color: C.glowCyan, kind: KIND.glow, emissive: 1.2 }, 0, h * 0.62, 0);
      this.solid(0, h / 2, 0, 0.5, h / 2 + 0.2, 0.5, 'stone');
    }
    return this;
  }

  /** A hay cart. */
  cart(): this {
    const b = this.b;
    b.boxOn(1.5, 0.14, 2.6, { color: C.plank }, 0, 0.75, 0);
    for (const s of [-1, 1]) {
      b.boxOn(0.08, 0.6, 2.6, { color: C.wood }, s * 0.74, 0.85, 0);
      for (const z of [-0.8, 0.8]) {
        b.push().translate(s * 0.9, 0.55, z).rotateZ(Math.PI / 2);
        b.torus(0.5, 0.07, 5, 12, { color: C.timber });
        b.cyl(0.1, 0.1, 0.16, 6, { color: C.iron }, 0, -0.08, 0);
        b.pop();
      }
      b.beam(V(s * 0.5, 0.8, 1.3), V(s * 0.35, 0.5, 3.0), 0.08, { color: C.timber });
    }
    b.blob(0.7, 0.55, 1.15, 1, { color: C.thatch, lump: [0.12, 2], ao: [0.7, 1] }, 0, 1.25, 0);
    this.solid(0, 0.8, 0, 0.8, 0.8, 1.35);
    return this;
  }

  /** A small bell on a frame (belfry, alarm bell). `s` scales it up. */
  bell(s = 1, glow = false): this {
    const b = this.b;
    for (const sx of [-1, 1]) b.boxOn(0.22 * s, 3.4 * s, 0.22 * s, { color: [C.timberDark, C.timber] }, sx * 1.1 * s, -0.2, 0);
    b.box(2.7 * s, 0.24 * s, 0.3 * s, { color: C.timber }, 0, 3.2 * s, 0);
    b.lathe([[0.01, 0.6], [0.7, 0.0], [0.8, 0.0], [0.62, 0.3], [0.5, 0.75], [0.25, 1.0], [0.01, 1.0]].map(([r, y]) => [r * s, y * s] as [number, number]), 12, { color: glow ? [0xffd070, 0xfff0b0] : [0xd89a3a, 0xf8d070], kind: glow ? KIND.glow : KIND.metal, emissive: glow ? 1.4 : 0 }, 0, 1.9 * s, 0);
    b.sphere(0.13 * s, 6, 5, { color: C.iron }, 0, 1.85 * s, 0);
    this.solid(0, 1.6 * s, 0, 1.2 * s, 1.7 * s, 0.3 * s);
    return this;
  }
}
