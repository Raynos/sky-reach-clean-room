/**
 * Landing on round colliders (Physics.addCylinder: vault floors, tree trunks,
 * mushroom caps). With a true Rapier cylinder the character controller could
 * come to rest a few decimetres inside it after landing with sideways speed (a
 * knock-up), then creep down through it and fall out the bottom. addCylinder
 * builds a faceted convex prism instead; these drive Physics.movePlayer the
 * way the player's on-foot update does (src/player/player.ts updateFoot:
 * gravity, snap only while grounded and not rising) and check the feet never
 * end up inside one.
 */
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { G, Physics, RAPIER } from '../../src/core/physics';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;
/** src/player/player.ts GRAV, and its 1.12 on the way down and 46 m/s terminal speed. */
const GRAV = 29;
const FALL_MUL = 1.12;
const TERMINAL = 46;
/** player.ts JUMP_V and BOARD_CRUISE. */
const JUMP_V = 9.8;
const BOARD_SPEED = 14.5;
/** How far below a top the feet may sit (the controller's 0.03 offset plus slack). */
const SINK_TOL = 0.05;

interface Disc {
  x: number;
  z: number;
  /** Top of the collider. */
  top: number;
  r: number;
  h: number;
}

let P: Physics;
const discs: Record<'floor' | 'trunk' | 'cap', Disc> = {
  // the Rootvault heart (src/world/zoneDeep.ts: addCylinder(cx, heartY - 2.4, cz, HR, 2.4))
  floor: { x: 0, z: 0, top: 100, r: 17, h: 2.4 },
  // a tree trunk (src/world/flora.ts roundTree), well away from everything else
  trunk: { x: 200, z: 0, top: 104, r: 0.4, h: 4 },
  // a mushroom cap (src/world/flora.ts mushroom: r = R * 0.8, h = R * 0.42)
  cap: { x: -200, z: 0, top: 103, r: 2, h: 1.05 },
};

beforeAll(async () => {
  P = await Physics.create(12);
  for (const d of Object.values(discs)) P.addCylinder(d.x, d.top - d.h, d.z, d.r, d.h);
  P.step(DT);
});

interface Body {
  pos: Vector3;
  vel: Vector3;
  grounded: boolean;
}

const _delta = new Vector3();

/** One on-foot frame: player.ts updateFoot's gravity and move, with `walk` as the wanted ground velocity. */
function frame(b: Body, walk: Vector3 | null, dt = DT): void {
  if (!b.grounded) {
    b.vel.y -= (b.vel.y < 0 ? GRAV * FALL_MUL : GRAV) * dt;
    if (b.vel.y < -TERMINAL) b.vel.y = -TERMINAL;
  } else {
    b.vel.y = -3;
    // on the ground the hero brakes towards what the stick asks for
    const k = 1 - Math.exp(-12 * dt);
    b.vel.x += ((walk?.x ?? 0) - b.vel.x) * k;
    b.vel.z += ((walk?.z ?? 0) - b.vel.z) * k;
  }
  const was = b.grounded;
  _delta.copy(b.vel).multiplyScalar(dt);
  const res = P.movePlayer(b.pos, _delta, { snap: was && b.vel.y <= 0 });
  b.grounded = res.grounded && b.vel.y <= 0.01;
  if (res.hitCeiling && b.vel.y > 0) b.vel.y = 0;
  if (!b.grounded && was && b.vel.y <= 0) b.vel.y = 0;
}

/** Feet inside the disc's body: within its radius and more than SINK_TOL under its top (above its bottom). */
function depthInside(d: Disc, p: Vector3): number {
  if (Math.hypot(p.x - d.x, p.z - d.z) >= d.r) return 0;
  if (p.y < d.top - d.h - 1.7) return 0; // wholly under it
  return Math.max(0, d.top - p.y);
}

interface Worst {
  depth: number;
  what: string;
}

/** Run `seconds` of `dt` frames, recording the deepest the feet went inside `d`. */
function track(d: Disc, b: Body, seconds: number, worst: Worst, what: string, walk?: () => Vector3 | null, dt = DT): void {
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    frame(b, walk ? walk() : null, dt);
    const dep = depthInside(d, b.pos);
    if (dep > worst.depth) {
      worst.depth = dep;
      worst.what = `${what} at frame ${i}: feet (${b.pos.x.toFixed(2)}, ${b.pos.y.toFixed(3)}, ${b.pos.z.toFixed(2)}), top ${d.top}`;
    }
  }
}

/** Walking a loop of radius `r0` round the disc's middle at `speed`: tangential, steered back onto the loop. */
function loop(d: Disc, b: Body, r0: number, speed: number): () => Vector3 {
  return () => {
    const ang = Math.atan2(b.pos.z - d.z, b.pos.x - d.x);
    const out = r0 - Math.hypot(b.pos.x - d.x, b.pos.z - d.z);
    return new Vector3(-Math.sin(ang) * speed + Math.cos(ang) * out, 0, Math.cos(ang) * speed + Math.sin(ang) * out).setLength(speed);
  };
}

const f2 = (n: number) => n.toFixed(2);

describe('addCylinder', () => {
  it('is a faceted convex prism, not a Rapier cylinder, filling the round footprint up to its top', () => {
    const d = discs.floor;
    const shapes: number[] = [];
    P.world.intersectionsWithPoint({ x: d.x, y: d.top - 0.1, z: d.z }, (c) => {
      shapes.push(c.shapeType());
      return true;
    });
    expect(shapes).toEqual([RAPIER.ShapeType.ConvexPolyhedron]);
    const down = new Vector3(0, -1, 0);
    for (let i = 0; i < 24; i++) {
      // anywhere inside the radius, the top is flat at d.top
      const a = (i / 24) * Math.PI * 2;
      const o = new Vector3(d.x + Math.cos(a) * (d.r - 0.05), d.top + 1, d.z + Math.sin(a) * (d.r - 0.05));
      expect(P.cast(o, down, 2), `top at angle ${f2(a)}`).toBeCloseTo(1, 3);
    }
  });
});

describe('landing on a big disc floor (addCylinder r 17, h 2.4)', () => {
  it('knock-ups with sideways speed land on the floor, not in it, and walking about afterwards never sinks', () => {
    const d = discs.floor;
    const rng = seeded(11);
    const worst: Worst = { depth: 0, what: '' };
    let landed = 0;
    for (let k = 0; k < 120; k++) {
      // a knock-up from standing: up 4-15 m/s, sideways 0-14 m/s in any direction
      const up = 4 + rng() * 11;
      const hs = rng() * 14;
      const a = rng() * Math.PI * 2;
      const air = (up / GRAV) * 2.1;
      // start so the arc comes down near the middle, give or take a few metres
      const sx = d.x - Math.cos(a) * hs * air * 0.5 + (rng() - 0.5) * 6;
      const sz = d.z - Math.sin(a) * hs * air * 0.5 + (rng() - 0.5) * 6;
      if (Math.hypot(sx - d.x, sz - d.z) > d.r - 1.5) continue;
      const b: Body = { pos: new Vector3(sx, d.top, sz), vel: new Vector3(Math.cos(a) * hs, up, Math.sin(a) * hs), grounded: false };
      const what = `knock-up #${k} up ${f2(up)} side ${f2(hs)}`;
      track(d, b, air + 1.5, worst, what);
      if (Math.hypot(b.pos.x - d.x, b.pos.z - d.z) > d.r - 0.5) continue; // flew off the edge
      expect(b.grounded, `${what}: not standing 1.5 s after landing (feet y ${b.pos.y.toFixed(3)})`).toBe(true);
      expect(b.pos.y, `${what}: rests below the floor top`).toBeGreaterThan(d.top - SINK_TOL);
      landed++;
      // then walk a loop around the middle for 3 s
      track(d, b, 3, worst, `${what}, walking after`, loop(d, b, 4 + rng() * 8, 3 + rng() * 6));
      expect(b.pos.y, `${what}: sank while walking afterwards`).toBeGreaterThan(d.top - SINK_TOL);
    }
    expect(landed, 'knock-ups that came down on the floor').toBeGreaterThan(60);
    expect(worst.depth, worst.what).toBeLessThan(SINK_TOL);
  });

  it('falls from a height (up to terminal speed) with sideways speed land on top', () => {
    const d = discs.floor;
    const rng = seeded(23);
    const worst: Worst = { depth: 0, what: '' };
    for (let k = 0; k < 60; k++) {
      const drop = 1 + rng() * 60;
      const hs = rng() * 12;
      const a = rng() * Math.PI * 2;
      const fall = -rng() * 30;
      const r = rng() * (d.r - 4);
      const ra = rng() * Math.PI * 2;
      const b: Body = {
        pos: new Vector3(d.x + Math.cos(ra) * r, d.top + drop, d.z + Math.sin(ra) * r),
        vel: new Vector3(Math.cos(a) * hs, fall, Math.sin(a) * hs),
        grounded: false,
      };
      // keep the sideways speed short of the rim: aim it at the middle when it would carry her off
      if (Math.cos(a) * Math.cos(ra) + Math.sin(a) * Math.sin(ra) > 0) b.vel.setX(-b.vel.x).setZ(-b.vel.z);
      const what = `fall #${k} drop ${f2(drop)} vy ${f2(fall)} side ${f2(hs)}`;
      track(d, b, 4.5, worst, what);
      if (Math.hypot(b.pos.x - d.x, b.pos.z - d.z) > d.r - 0.5) continue;
      expect(b.pos.y, `${what}: rests below the floor top`).toBeGreaterThan(d.top - SINK_TOL);
    }
    expect(worst.depth, worst.what).toBeLessThan(SINK_TOL);
  });
});

describe('landing at the longest frame the game steps (50 ms: Game.start caps dt at 0.05)', () => {
  // With 50 ms frames a knock-up that comes down while the hero is walking used to end ~12 cm
  // inside the floor (2 of 600 landings, deepest 0.120 m), and the controller never lifted her
  // back out (it does not depenetrate; a true Rapier cylinder did the same). movePlayer now lifts
  // her onto any ground found on her own axis between chest and feet.
  it('knock-ups landing mid-walk end on the floor, not in it', () => {
    const d = discs.floor;
    const dt = 0.05;
    const rng = seeded(5);
    const worst: Worst = { depth: 0, what: '' };
    let deepEnds = 0;
    for (let k = 0; k < 600; k++) {
      const up = rng() * 16;
      const hs = rng() * 20;
      const a = rng() * Math.PI * 2;
      const r = rng() * 8;
      const ra = rng() * Math.PI * 2;
      const b: Body = {
        pos: new Vector3(d.x + Math.cos(ra) * r, d.top, d.z + Math.sin(ra) * r),
        vel: new Vector3(Math.cos(a) * hs, up, Math.sin(a) * hs),
        grounded: false,
      };
      const what = `50 ms knock-up #${k} up ${f2(up)} side ${f2(hs)}`;
      track(d, b, 3, worst, what, loop(d, b, 6, 5), dt);
      if (depthInside(d, b.pos) > SINK_TOL) deepEnds++;
    }
    expect(deepEnds, `landings that ended inside the floor (deepest: ${worst.what})`).toBe(0);
    expect(worst.depth, worst.what).toBeLessThan(SINK_TOL);
  });
});

describe('landing on top of small round colliders', () => {
  for (const [name, key, maxSide] of [['a tree trunk (r 0.4)', 'trunk', 1.5], ['a mushroom cap (r 2)', 'cap', 4]] as const) {
    it(`${name}: dropping onto it never leaves the feet inside it`, () => {
      const d = discs[key];
      const rng = seeded(key.length * 7);
      const worst: Worst = { depth: 0, what: '' };
      let stood = 0;
      for (let k = 0; k < 80; k++) {
        const r = rng() * d.r * 0.9;
        const ra = rng() * Math.PI * 2;
        const hs = rng() * maxSide;
        const a = rng() * Math.PI * 2;
        const b: Body = {
          pos: new Vector3(d.x + Math.cos(ra) * r, d.top + 0.5 + rng() * 6, d.z + Math.sin(ra) * r),
          vel: new Vector3(Math.cos(a) * hs, -rng() * 10, Math.sin(a) * hs),
          grounded: false,
        };
        const what = `drop #${k} at r ${f2(r)} side ${f2(hs)}`;
        track(d, b, 2.5, worst, what);
        if (b.grounded && Math.hypot(b.pos.x - d.x, b.pos.z - d.z) < d.r) {
          stood++;
          expect(b.pos.y, `${what}: stands below the top`).toBeGreaterThan(d.top - SINK_TOL);
        }
      }
      // a knock-up from standing on it, with a little sideways speed
      for (let k = 0; k < 40; k++) {
        const hs = rng() * maxSide;
        const a = rng() * Math.PI * 2;
        const b: Body = { pos: new Vector3(d.x, d.top, d.z), vel: new Vector3(Math.cos(a) * hs, 4 + rng() * 8, Math.sin(a) * hs), grounded: false };
        track(d, b, 2.5, worst, `knock-up #${k} side ${f2(hs)}`);
      }
      expect(stood, `drops that ended standing on ${name}`).toBeGreaterThan(10);
      expect(worst.depth, worst.what).toBeLessThan(SINK_TOL);
    });
  }
});

// ───────────────────────── the lift-out safety net ─────────────────────────
//
// movePlayer, after the controller's move, casts down her own axis from feet + 0.9 over 0.88 m
// and lifts her onto anything solid it finds (src/core/physics.ts). It must put a hero who is in
// a floor back on top, and leave her alone when the solid thing is merely near.

/** Collision groups word for a collider in `member` that hits everything (physics.ts `groups`). */
const grp = (member: number) => ((member & 0xffff) << 16) | 0xffff;

/** A flat or tilted trimesh quad of half-size `s` centred at (x, y, z), rising `tilt` radians towards +x. */
function quad(x: number, y: number, z: number, s: number, tilt = 0): { v: Float32Array; i: Uint32Array } {
  const c = Math.cos(tilt) * s;
  const h = Math.sin(tilt) * s;
  const v = new Float32Array([x - c, y - h, z - s, x + c, y + h, z - s, x + c, y + h, z + s, x - c, y - h, z + s]);
  return { v, i: new Uint32Array([0, 2, 1, 0, 3, 2]) };
}

/** Floors to be stuck in: a thick box slab and a trimesh sheet (plus the prism disc above). */
const stuckIn: Record<'box' | 'mesh', Disc> = {
  box: { x: 400, z: 0, top: 100, r: 6, h: 1.2 },
  mesh: { x: -400, z: 0, top: 100, r: 6, h: 0 },
};
/** Slopes under the climb angle (52°): trimesh at 30° and 45°, a pitched cuboid at 35°. */
const SLOPES = [
  { name: 'trimesh 30°', x: 0, z: 400, tilt: Math.PI / 6 },
  { name: 'trimesh 45°', x: 0, z: -400, tilt: Math.PI / 4 },
  { name: 'tilted box 35°', x: 400, z: 400, tilt: (35 * Math.PI) / 180 },
] as const;
/** A floor with knee-high boxes and a low ceiling on it, and a glow sheet over open sky. */
const YARD = { x: -400, z: 400, top: 100 };
const KNEE = [0.5, 0.85];
const CEIL = { x: YARD.x + 10, z: YARD.z, bottom: YARD.top + 1.9 };
const GLOW = { x: 400, z: -400, top: 100 };

beforeAll(() => {
  const { box, mesh } = stuckIn;
  P.addBox(box.x, box.top - box.h / 2, box.z, 8, box.h / 2, 8);
  const m = quad(mesh.x, mesh.top, mesh.z, 8);
  P.addTrimesh(m.v, m.i);
  for (const s of SLOPES) {
    if (s.name.startsWith('trimesh')) {
      const q = quad(s.x, 100, s.z, 8, s.tilt);
      P.addTrimesh(q.v, q.i);
    } else {
      // pitched about z so it rises towards +x; its top face passes through (x, 100, z)
      const rot = { x: 0, y: 0, z: Math.sin(s.tilt / 2), w: Math.cos(s.tilt / 2) };
      P.world.createCollider(
        RAPIER.ColliderDesc.cuboid(8, 0.5, 8)
          .setRotation(rot)
          .setTranslation(s.x + Math.sin(s.tilt) * 0.5, 100 - Math.cos(s.tilt) * 0.5, s.z)
          .setCollisionGroups(grp(G.WORLD)),
      );
    }
  }
  P.addBox(YARD.x, YARD.top - 0.5, YARD.z, 20, 0.5, 8);
  KNEE.forEach((h, i) => P.addBox(YARD.x - 10 + i * 6, YARD.top + h / 2, YARD.z, 0.5, h / 2, 4));
  P.addBox(CEIL.x, CEIL.bottom + 0.15, CEIL.z, 3, 0.15, 3);
  const g = quad(GLOW.x, GLOW.top, GLOW.z, 30);
  P.addTrimesh(g.v, g.i, { group: G.GLOW, surface: 'glow' });
  P.step(DT);
});

/** Height of a slope's surface at (x, z). */
const slopeY = (s: (typeof SLOPES)[number], x: number) => 100 + (x - s.x) * Math.tan(s.tilt);

/** Walk frames with a fixed wanted ground velocity, calling `each` after every frame. */
function walkFor(b: Body, seconds: number, walk: () => Vector3 | null, each: (prevY: number) => void, dt = DT): void {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    const y = b.pos.y;
    frame(b, walk(), dt);
    each(y);
  }
}

describe('the safety net lifts a hero out of a floor she is in', () => {
  const floors: [string, Disc][] = [['prism disc (addCylinder)', discs.floor], ['box slab', stuckIn.box], ['trimesh sheet', stuckIn.mesh]];
  for (const [name, d] of floors) {
    for (const depth of [0.1, 0.3, 0.8]) {
      it(`${name}, ${depth} m deep: on top after one step, and stays there walking`, () => {
        const b: Body = { pos: new Vector3(d.x + 1, d.top - depth, d.z - 2), vel: new Vector3(0, -3, 0), grounded: true };
        const res = P.movePlayer(b.pos, _delta.set(0, -3 * DT, 0), { snap: true });
        expect(res.grounded).toBe(true);
        expect(b.pos.y, 'after one step').toBeGreaterThan(d.top - SINK_TOL);
        expect(b.pos.y, 'after one step (not thrown above it)').toBeLessThan(d.top + 0.1);
        walkFor(b, 2, loop(d, b, 3, 5), () => {
          expect(b.pos.y, `walking at (${f2(b.pos.x)}, ${f2(b.pos.z)})`).toBeGreaterThan(d.top - SINK_TOL);
          expect(b.pos.y, `walking at (${f2(b.pos.x)}, ${f2(b.pos.z)})`).toBeLessThan(d.top + 0.1);
        });
        expect(b.grounded).toBe(true);
      });
    }
  }
});

describe('landing at 30 and 15 frames a second', () => {
  for (const [label, dt] of [['33 ms', 1 / 30], ['67 ms', 1 / 15]] as const) {
    it(`${label} frames: knock-ups landing mid-walk end on the floor, not in it`, () => {
      const d = discs.floor;
      const rng = seeded(9);
      const worst: Worst = { depth: 0, what: '' };
      let deepEnds = 0;
      for (let k = 0; k < 300; k++) {
        const up = rng() * 16;
        const hs = rng() * 20;
        const a = rng() * Math.PI * 2;
        const r = rng() * 8;
        const ra = rng() * Math.PI * 2;
        const b: Body = {
          pos: new Vector3(d.x + Math.cos(ra) * r, d.top, d.z + Math.sin(ra) * r),
          vel: new Vector3(Math.cos(a) * hs, up, Math.sin(a) * hs),
          grounded: false,
        };
        const what = `${label} knock-up #${k} up ${f2(up)} side ${f2(hs)}`;
        track(d, b, 3, worst, what, loop(d, b, 6, 5), dt);
        if (depthInside(d, b.pos) > SINK_TOL) deepEnds++;
      }
      expect(deepEnds, `landings that ended inside the floor (deepest: ${worst.what})`).toBe(0);
      expect(worst.depth, worst.what).toBeLessThan(SINK_TOL);
    });
  }
});

describe('the safety net leaves her alone when solid things are merely near', () => {
  for (const s of SLOPES) {
    it(`standing and walking on a slope (${s.name}): never lifted onto the slope under her axis, no hops`, () => {
      const b: Body = { pos: new Vector3(s.x, slopeY(s, s.x) + 0.3, s.z), vel: new Vector3(), grounded: false };
      walkFor(b, 1, () => null, () => {});
      expect(b.grounded, `settled on ${s.name}`).toBe(true);
      // resting on a slope the capsule's round bottom sits above the surface on its axis:
      // (radius + skin) / cos(tilt) - radius; the net would put her feet on it (gap 0)
      const gap = () => b.pos.y - slopeY(s, b.pos.x);
      const rest = (P.playerRadius + 0.03) / Math.cos(s.tilt) - P.playerRadius;
      expect(gap(), `rest gap on ${s.name} (round bottom: ${rest.toFixed(3)})`).toBeGreaterThan(0.025);
      expect(gap(), `rest gap on ${s.name}`).toBeCloseTo(rest, 2);
      // standing still the controller creeps downhill (well under a millimetre a second); it never rises
      const y0 = b.pos.y;
      walkFor(b, 1, () => null, () => {
        expect(b.pos.y - y0, `standing still on ${s.name} rose`).toBeLessThan(1e-3);
        expect(gap(), `gap standing on ${s.name}`).toBeCloseTo(rest, 2);
      });
      // up, down and across the slope at a walk, then a run
      for (const [vx, vz] of [[4, 0], [-4, 0], [0, 4], [3, -3], [8, 0], [-8, 0]]) {
        let px = b.pos.x;
        walkFor(b, 0.6, () => new Vector3(vx, 0, vz), (prevY) => {
          const dx = b.pos.x - px;
          px = b.pos.x;
          expect(gap(), `gap walking (${vx}, ${vz}) on ${s.name} at x ${f2(b.pos.x)}`).toBeGreaterThan(0.02);
          // rise no more than the slope's own rise for the step taken (plus slack): no hop
          expect(b.pos.y - prevY, `rise walking (${vx}, ${vz}) on ${s.name}`).toBeLessThan(Math.max(0, dx * Math.tan(s.tilt)) + 0.03);
        });
      }
    });
  }

  for (const h of KNEE) {
    it(`walking into and along a ${h} m box: stays on the floor beside it, never lifted onto it`, () => {
      const bx = YARD.x - 10 + KNEE.indexOf(h) * 6;
      const b: Body = { pos: new Vector3(bx - 2, YARD.top, YARD.z), vel: new Vector3(), grounded: true };
      // scraping the face the controller rides up to ~6 cm on the box's foot (it did before the net
      // too); lifted onto the box would be a full h m
      const onFloor = () => expect(b.pos.y, `feet at (${f2(b.pos.x)}, ${f2(b.pos.z)}) beside the ${h} m box`).toBeLessThan(YARD.top + 0.1);
      walkFor(b, 1, () => new Vector3(5, 0, 0), onFloor);
      // pressed against its side
      expect(b.pos.x).toBeGreaterThan(bx - 0.5 - P.playerRadius - 0.1);
      // scraping along its long face, still leaning in
      walkFor(b, 0.8, () => new Vector3(1.5, 0, 4), onFloor);
      walkFor(b, 1.6, () => new Vector3(1.5, 0, -4), onFloor);
      expect(b.pos.x, 'still beside the box').toBeLessThan(bx - 0.5);
      expect(b.grounded).toBe(true);
    });
  }

  it('under a low ceiling 1.9 m up: walking and jumping never lift her through it', () => {
    const b: Body = { pos: new Vector3(CEIL.x - 1, YARD.top, CEIL.z), vel: new Vector3(), grounded: true };
    const mid: Disc = { x: CEIL.x, z: CEIL.z, top: YARD.top, r: 3, h: 1 };
    const round = loop(mid, b, 1.2, 3);
    const jumping = (dt: number) => {
      let t = 0;
      return () => {
        t += dt;
        // jump every half second, walking a small loop under the slab
        if (b.grounded && t > 0.5) {
          b.vel.y = JUMP_V;
          b.grounded = false;
          t = 0;
        }
        return round();
      };
    };
    let bumped = 0;
    const under = () => {
      expect(Math.hypot(b.pos.x - CEIL.x, b.pos.z - CEIL.z), 'stayed under the slab').toBeLessThan(2.5);
      expect(b.pos.y, `feet at (${f2(b.pos.x)}, ${f2(b.pos.y)}, ${f2(b.pos.z)})`).toBeLessThan(CEIL.bottom - P.playerHeight + 0.05);
      expect(b.pos.y).toBeGreaterThan(YARD.top - SINK_TOL);
      if (b.pos.y > CEIL.bottom - P.playerHeight - 0.05) bumped++;
    };
    walkFor(b, 4, jumping(DT), under);
    // and with 15 fps frames
    walkFor(b, 3, jumping(1 / 15), under, 1 / 15);
    // she did reach the slab (the jumps are 1.6 m high, the gap over her head 0.2 m)
    expect(bumped).toBeGreaterThan(5);
    expect(b.pos.y).toBeLessThan(YARD.top + 0.25);
  });

  it('riding the board (glow: true) over a glow sheet: the hover is untouched, nothing pops her up', () => {
    // the board's hover spring (src/player/player.ts updateBoard): HOVER 0.55 m over the ground under her
    const HOVER = 0.55;
    const pos = new Vector3(GLOW.x - 25, GLOW.top + 1.2, GLOW.z);
    const vel = new Vector3(BOARD_SPEED, 0, 0);
    const o = new Vector3();
    for (let i = 0; i < 120; i++) {
      const gd = P.cast(o.set(pos.x, pos.y + 0.6, pos.z), new Vector3(0, -1, 0), 5.5, G.WORLD | G.PLATFORM | G.GLOW) - 0.6;
      const want = Math.min(14, Math.max(-9, (HOVER - gd) * 16));
      vel.y += (want - vel.y) * (1 - Math.exp(-16 * DT));
      vel.z = Math.sin(i * 0.1) * 6;
      _delta.copy(vel).multiplyScalar(DT);
      const y = pos.y;
      P.movePlayer(pos, _delta, { glow: true, snap: false });
      // free flight: she moves exactly as asked, the net adds nothing
      expect(pos.y - y, `frame ${i}: vertical move vs asked (hover ${f2(pos.y - GLOW.top)} m)`).toBeCloseTo(_delta.y, 4);
      if (i > 40) expect(pos.y - GLOW.top, `frame ${i} hover height`).toBeGreaterThan(0.4);
    }
    // skimming just over the light, sinking into it: stopped on it, not hopped up
    pos.set(GLOW.x, GLOW.top + 0.08, GLOW.z);
    for (let i = 0; i < 20; i++) {
      P.movePlayer(pos, _delta.set(BOARD_SPEED * DT, -3 * DT, 0), { glow: true, snap: false });
      expect(pos.y - GLOW.top, `skim frame ${i}`).toBeGreaterThan(-SINK_TOL);
      expect(pos.y - GLOW.top, `skim frame ${i}`).toBeLessThan(0.1);
    }
  });

  it('on foot (glow off) a glow sheet through her legs is not ground: no lift onto it', () => {
    // at a bridge's end the light runs 0.25 m over the island; on foot she walks through it
    const pos = new Vector3(GLOW.x, GLOW.top - 0.25, GLOW.z);
    for (let i = 0; i < 30; i++) {
      const res = P.movePlayer(pos, _delta.set(4 * DT, -3 * DT, 0), { snap: true });
      expect(pos.y, `frame ${i}`).toBeLessThan(GLOW.top - 0.25);
      expect(res.grounded).toBe(false);
    }
  });
});
