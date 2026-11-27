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
import { Physics, RAPIER } from '../../src/core/physics';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;
/** src/player/player.ts GRAV, and its 1.12 on the way down and 46 m/s terminal speed. */
const GRAV = 29;
const FALL_MUL = 1.12;
const TERMINAL = 46;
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
  // KNOWN: with 50 ms frames a knock-up that comes down while the hero is walking can end
  // ~12 cm inside the floor (here: 2 of 600 landings, deepest 0.120 m), and the controller
  // never lifts her back out (it does not depenetrate). A true Rapier cylinder does the same,
  // so this is not what the prism fixed; she does not creep further down. Flip to `it` when fixed.
  it.fails('knock-ups landing mid-walk end on the floor, not in it', () => {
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
