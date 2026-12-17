/**
 * Never stuck (docs/SAVES.md; Jake, 2026-12-08: "we should never be stuck in the terrain. It should
 * be an unstuck facility ... find a permanent fix"). The holes an adversarial review found in the
 * first fix, each held here on the real Player and real Rapier:
 *  - a moving deck carried her into rock and the watch was off while carried (0.13 m moved in 32 s);
 *  - the no-progress watch: a trap no geometric test sees is freed once the stick tries another way
 *    (or a jump rises nowhere), and a push into a wall or a corner never moves her;
 *  - the one open-ground check: the feet ball and the feet under the land;
 *  - a rescue never crosses a wall; the last safe spot is open ground walked off, cleared by a
 *    teleport, never the origin;
 *  - every teleport, respawn, craft exit and gust's end goes through open ground.
 * The ground is a 40 x 40 m slab with its top at y = 0 (x, z in [-20, 20]); the cloud sea 40 m down.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BoxGeometry, Object3D, Vector3 } from 'three';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { NO_PROGRESS } from '../../src/core/unstuck-shared';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player, type Vehicle } from '../../src/player/player';
import { CARRIED_SECONDS } from '../../src/player/unstuck';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;
const RESPAWN = new Vector3(-17, 0.02, 17);

class Pad {
  readonly move = { x: 0, y: 0 };
  readonly look = { x: 0, y: 0 };
  readonly scheme = 'keyboard';
  jump = false;
  pressed = (a: string): boolean => a === 'jump' && this.jump;
  held = (a: string): boolean => a === 'jump' && this.jump;
}
// (the camera looks down +x: the stick's up is +x, its right is +z)
const rig = {
  yaw: Math.PI / 2, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
  look() {}, shake() {}, dip() {}, recoil() {}, snapBehind() {},
};

/** A closed box mesh (outward faces): hollow to an overlap test, like an island's rock. */
function boxMesh(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number): { v: Float32Array; i: Uint32Array } {
  const v: number[] = [];
  for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) v.push(cx + x * hx, cy + y * hy, cz + z * hz);
  const i = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5];
  return { v: new Float32Array(v), i: new Uint32Array(i) };
}

interface Rig {
  physics: Physics;
  player: Player;
  rpg: Rpg;
  pad: Pad;
  events: string[];
  frames(seconds: number, each?: () => void, until?: () => boolean): number;
  off(): void;
}

async function makeRig(o: { half?: number; respawn?: boolean } = {}): Promise<Rig> {
  const physics = await Physics.create(-40);
  const half = o.half ?? 20;
  physics.bounds.half = half + 40;
  physics.bounds.top = 100;
  physics.addBox(0, -1, 0, half, 1, half);
  physics.step(DT);
  const rpg = createRpg({ storage: memoryStorage(), rng: seeded(3), now: () => 0, autoload: false });
  rpg.dev.setLevel(10);
  const pad = new Pad();
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  if (o.respawn !== false) {
    player.respawnPoint = (out) => {
      out.copy(RESPAWN);
      return 0;
    };
  }
  const events: string[] = [];
  const off = bus.on('playerUnstuck', (e) => events.push(`${e.reason}:${e.how}`));
  const frames = (seconds: number, each?: () => void, until?: () => boolean): number => {
    const n = Math.round(seconds / DT);
    for (let i = 0; i < n; i++) {
      each?.();
      physics.step(DT);
      player.update(DT);
      const safe = player.safeSpot;
      if (safe) expect(physics.isOpenGround(safe), `last safe spot ${safe.toArray()}`).toBe(true);
      if (until?.()) return (i + 1) * DT;
    }
    return seconds;
  };
  return { physics, player, rpg, pad, events, frames, off: () => { off(); rpg.dispose(); } };
}

const xz = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

it('keeps a light uphill walk moving while still holding the slope at rest and on the descent', async () => {
  const { physics, player, pad, frames, off } = await makeRig();
  try {
    const slopes = [0, 30, 38];
    for (const [index, degrees] of slopes.entries()) {
      const slope = Math.tan(degrees * Math.PI / 180);
      const z = -12 + 12 * index;
      const low = 15 - 10 * slope;
      const high = 15 + 10 * slope;
      physics.addTrimesh(new Float32Array([-10, low, z - 4, -10, low, z + 4, 10, high, z + 4, 10, high, z - 4]),
        new Uint32Array([0, 1, 2, 0, 2, 3]));
    }
    const walk = (index: number, stick: number) => {
      pad.move.y = 0;
      rig.yaw = Math.PI / 2;
      player.resetRide(new Vector3(0, 15.48, -12 + 12 * index), rig.yaw);
      frames(0.7);
      expect(player.grounded).toBe(true);
      const from = player.pos.x;
      let airFrames = 0;
      pad.move.y = stick;
      frames(1.8, () => { if (!player.grounded) airFrames++; });
      expect(airFrames, `${slopes[index]}° at ${stick}`).toBe(0);
      return player.pos.x - from;
    };
    const flat = walk(0, 0.37);
    for (const index of [1, 2]) {
      const height = slopes[index];
      expect(walk(index, 0.37), `${height}° uphill`).toBeGreaterThan(flat * 0.5);
      expect(walk(index, -0.37), `${height}° downhill`).toBeLessThan(-flat * 0.7);
      pad.move.y = 0;
      frames(0.3);
      const stopped = player.pos.clone();
      frames(1.3);
      expect(player.pos.distanceTo(stopped), `${height}° stopped`).toBeLessThan(0.02);
      expect(player.grounded).toBe(true);
    }
  } finally {
    off();
    player.dispose();
    physics.dispose();
  }
});

describe('carried into rock by a moving deck (the review: Mossback held her in island rock, 0.13 m moved in 32 s)', () => {
  let R: Rig;
  let node: Object3D;
  let plat: ReturnType<Physics['addPlatform']>;
  let deckX = 0, deckTarget = 0, deckZ = 20, deckY = 1.75;
  const frame = () => {
    if (deckTarget !== deckX) deckX += Math.sign(deckTarget - deckX) * Math.min(Math.abs(deckTarget - deckX), 2 * DT);
    node.position.set(deckX, deckY, deckZ);
    plat.sync(DT);
  };
  beforeAll(async () => {
    // the reviewer's carry probe: a solid block and a hollow rock on 80 x 80 m of ground, a 6 x 6 m deck at 2 m/s
    R = await makeRig({ half: 40 });
    R.physics.addBox(-8, 2, 8, 2, 2, 2); // x [-10, -6], y [0, 4], z [6, 10]
    const rock = boxMesh(8, 3, -8, 3, 3, 3); // x [5, 11], y [0, 6], z [-11, -5]
    R.physics.addTrimesh(rock.v, rock.i);
    node = new Object3D();
    const g = new BoxGeometry(6, 0.5, 6);
    node.position.set(0, deckY, deckZ);
    plat = R.physics.addPlatform('deck', node, new Float32Array(g.getAttribute('position').array), new Uint32Array(g.getIndex()!.array));
    plat.sync(DT);
    R.physics.step(DT);
  });
  afterAll(() => R.off());
  beforeEach(() => {
    R.events.length = 0;
    R.pad.move.x = R.pad.move.y = 0;
  });

  for (const [name, lane, xEnd] of [
    ['into the solid block, the deck stops inside', 8, -8],
    ['into the hollow rock, the deck stops inside (the old watch never freed her)', -8, 8],
    ['through the solid block, the deck passes on', 8, -20],
    ['through the hollow rock, the deck passes on', -8, 20],
  ] as const) {
    it(`${name}: out onto open ground within about a second`, () => {
      deckX = deckTarget = 0;
      deckZ = lane;
      deckY = 1.75; // the deck's top at y = 2: her body from 2 m up, inside the block (to 4 m) and the rock (to 6 m)
      frame();
      R.physics.step(DT);
      R.player.teleport(new Vector3(0, 2.02, lane), 0);
      R.frames(0.5, frame);
      expect(R.player.platform).toBe(plat);
      deckTarget = xEnd;
      // the longest she is in rock, carried or not
      let inRock = 0, longest = 0, firstIn = -1, t = 0;
      R.frames(14, () => {
        frame();
        t += DT;
        if (R.physics.embedded(R.player.pos)) {
          if (firstIn < 0) firstIn = t;
          inRock += DT;
          longest = Math.max(longest, inRock);
        } else inRock = 0;
      });
      expect(firstIn, 'the deck did carry her into it').toBeGreaterThan(0);
      expect(R.events[0]).toMatch(/^(buried|sunk):nearest$/);
      expect(longest, `in rock ${longest.toFixed(2)} s at most`).toBeLessThan(CARRIED_SECONDS + 0.25);
      expect(R.physics.embedded(R.player.pos)).toBe(false);
      expect(R.physics.isOpenGround(R.player.pos) || R.player.grounded).toBe(true);
    });
  }
});

describe('the no-progress watch: a trap no test sees, and a wall', () => {
  let R: Rig;
  beforeAll(async () => {
    R = await makeRig();
  });
  afterAll(() => R.off());
  beforeEach(() => {
    R.events.length = 0;
    R.pad.move.x = R.pad.move.y = 0;
    R.pad.jump = false;
  });

  /** A cage of twelve thin posts round (x, z): the body cannot pass them, no geometric test sees them (the boxed rays pass between). */
  function cage(x: number, z: number): ReturnType<Physics['addBox']>[] {
    const out: ReturnType<Physics['addBox']>[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + 0.26;
      out.push(R.physics.addBox(x + 0.55 * Math.sin(a), 2, z + 0.55 * Math.cos(a), 0.08, 2.5, 0.08));
    }
    R.physics.step(DT);
    return out;
  }

  it('a trap no test sees: pushed one way it waits; pushed back the other way (or a jump under its lid) it is freed', () => {
    const X = 10, Z = -10;
    const solids = cage(X, Z);
    try {
      for (const second of ['back', 'jump'] as const) {
        if (second === 'jump') {
          // a lid just over her head: in the open a jump rises, and is no proof of a trap
          solids.push(R.physics.addBox(X, 1.74 + 0.2, Z, 0.7, 0.2, 0.7));
          R.physics.step(DT);
        }
        R.events.length = 0;
        R.player.teleport(new Vector3(X, 0.02, Z), Math.PI / 2);
        R.frames(0.5);
        const at = R.player.pos;
        // every geometric test calls this open ground
        expect(R.physics.isOpenGround(at)).toBe(true);
        expect(R.physics.embedded(at) || R.physics.boxed(at) || R.physics.feetSunk(at)).toBe(false);
        // one way only, 4 s: a wall to the watch, so nothing
        R.pad.move.y = 1;
        R.frames(4);
        expect(xz(at, new Vector3(X, 0, Z))).toBeLessThan(0.3);
        expect(R.events).toEqual([]);
        expect(R.player.suspect).toBe(true);
        expect(R.player.safeSpot).toBeNull();
        if (second === 'back') R.pad.move.y = -1;
        else R.pad.jump = true;
        const t = R.frames(2, undefined, () => R.events.length > 0);
        R.pad.jump = false;
        R.pad.move.y = 0;
        expect(R.events, second).toEqual(['trapped:nearest']);
        expect(t, `${second}: freed after ${t.toFixed(2)} s`).toBeLessThan(0.5);
        expect(xz(R.player.pos, new Vector3(X, 0, Z))).toBeGreaterThan(0.6);
      }
    } finally {
      for (const c of solids) R.physics.removeCollider(c);
      R.physics.step(DT);
    }
  });

  it('pushing into a wall for 10 s never moves her; nor into a corner, each wall in turn; nor a jump at it', () => {
    // a corner at (-12, -12): a wall across +x and one across +z
    const walls = [R.physics.addBox(-11.7, 1.5, -14, 0.3, 1.5, 3), R.physics.addBox(-14, 1.5, -11.7, 3, 1.5, 0.3)];
    R.physics.step(DT);
    try {
      R.player.teleport(new Vector3(-13, 0.02, -13), Math.PI / 2);
      R.frames(0.5);
      R.pad.move.y = 1; // +x, into the wall
      R.frames(10);
      expect(R.events).toEqual([]);
      R.pad.move.y = 0;
      R.pad.move.x = 1; // +z, the other wall
      R.frames(4);
      R.pad.move.y = 0.7;
      R.pad.move.x = 0.7; // into the corner
      R.frames(4);
      R.pad.move.x = 0;
      R.pad.move.y = 1;
      R.frames(4);
      expect(R.events).toEqual([]);
      // the stick swung away: she walks off, never moved by the watch
      const at = R.player.pos.clone();
      R.pad.move.y = -1;
      R.frames(1);
      expect(xz(R.player.pos, at)).toBeGreaterThan(2);
      // a jump at the wall rises and falls: she moved, so she was never going nowhere
      R.pad.move.y = 1;
      R.frames(1);
      R.pad.jump = true;
      R.frames(3);
      expect(R.events).toEqual([]);
      expect(NO_PROGRESS.spread).toBeGreaterThan(Math.PI / 2 + 0.3);
    } finally {
      for (const w of walls) R.physics.removeCollider(w);
      R.physics.step(DT);
    }
  });
});

describe('the one open-ground check: the feet', () => {
  let R: Rig;
  beforeAll(async () => {
    R = await makeRig();
    R.physics.addBox(-8, 2, 8, 2, 2, 2); // a solid block, top y = 4
    const rock = boxMesh(8, 3, -8, 3, 3, 3); // a hollow rock (an island's land is one), top y = 6
    R.physics.addTrimesh(rock.v, rock.i);
    R.physics.addBox(-12, 0.25, -12, 3, 0.75, 3); // a low plinth, top y = 1
    R.physics.step(DT);
  });
  afterAll(() => R.off());

  it('feet sunk into a solid, the chest clear, is not open ground; so is the land over the feet', () => {
    // (0.1 m: the body's own test, lifted 0.2 m off the feet, never saw it)
    expect(R.physics.spotProblem(new Vector3(-8, 4 - 0.1, 8))).toBe('sunk');
    expect(R.physics.spotProblem(new Vector3(-12, 1 - 0.1, -12))).toBe('sunk');
    for (const d of [0.25, 0.4]) {
      expect(R.physics.spotProblem(new Vector3(-8, 4 - d, 8)), `block, ${d} m`).not.toBeNull();
      expect(R.physics.spotProblem(new Vector3(-12, 1 - d, -12)), `plinth, ${d} m`).not.toBeNull();
    }
    // a closed mesh: the feet ball sees its skin to 0.45 m, the inside test the land deeper
    for (const d of [0.1, 0.25, 0.4, 0.6, 0.9]) expect(R.physics.spotProblem(new Vector3(9.5, 6 - d, -8)), `hollow rock, ${d} m`).not.toBeNull();
    // and on top, open ground
    expect(R.physics.spotProblem(new Vector3(-8, 4.02, 8))).toBeNull();
    expect(R.physics.spotProblem(new Vector3(9.5, 6.02, -8))).toBeNull();
  });

  it('feet in a post the controller does not see, standing still: freed within 0.7 s', () => {
    // a knee-high post through her feet, off her axis (the controller's down ray misses it, too tall to
    // step onto), her chest clear: no body test sees it
    const post = R.physics.addBox(3.25, 0.5, 3, 0.1, 0.5, 0.1);
    R.physics.step(DT);
    try {
      R.events.length = 0;
      R.player.teleport(new Vector3(0, 0.02, 0), Math.PI / 2);
      R.frames(0.3);
      R.player.placeUnchecked(new Vector3(3, 0.02, 3));
      expect(R.physics.feetSunk(R.player.pos)).toBe(true);
      expect(R.physics.embedded(R.player.pos)).toBe(false);
      const t = R.frames(1.5, undefined, () => R.events.length > 0);
      expect(R.events).toEqual(['sunk:nearest']);
      expect(t).toBeLessThan(0.7);
      expect(R.physics.isOpenGround(R.player.pos)).toBe(true);
    } finally {
      R.physics.removeCollider(post);
      R.physics.step(DT);
    }
  });
});

describe('rescues and the last safe spot', () => {
  let R: Rig;
  beforeAll(async () => {
    R = await makeRig();
  });
  afterAll(() => R.off());
  beforeEach(() => {
    R.events.length = 0;
    R.pad.move.x = R.pad.move.y = 0;
  });

  it('never cross a wall: buried in a walled yard she goes to her shrine, not over the wall (the button too)', () => {
    const x = 10, z = 10;
    // (walls 8 m tall: a rescue climbs 6 m, and the top of a wall it can reach is open ground)
    const solids = [
      R.physics.addBox(x, 4, z + 2.6, 2.9, 4, 0.3), R.physics.addBox(x, 4, z - 2.6, 2.9, 4, 0.3),
      R.physics.addBox(x + 2.6, 4, z, 0.3, 4, 2.9), R.physics.addBox(x - 2.6, 4, z, 0.3, 4, 2.9),
      // the yard filled with rock round her, taller than a rescue looks: the only open ground near is over the wall
      R.physics.addBox(x, 7, z, 2.3, 7, 2.3),
    ];
    R.physics.step(DT);
    try {
      R.player.teleport(new Vector3(-5, 0.02, -5), 0);
      R.frames(0.3);
      R.player.placeUnchecked(new Vector3(x, 0.02, z));
      R.frames(1.5, undefined, () => R.events.length > 0);
      expect(R.events).toEqual(['buried:respawn']);
      expect(R.player.pos.distanceTo(RESPAWN)).toBeLessThan(0.1);
      R.player.placeUnchecked(new Vector3(x, 0.02, z));
      expect(R.player.unstuck()).toBe('respawn');
    } finally {
      for (const c of solids) R.physics.removeCollider(c);
      R.physics.step(DT);
    }
  });

  it('a teleport clears the last safe spot; walked off, the open ground she landed on becomes it', () => {
    R.player.teleport(new Vector3(-10, 0.02, 0), Math.PI / 2);
    expect(R.player.safeSpot).toBeNull();
    R.frames(0.5);
    expect(R.player.safeSpot).toBeNull(); // standing on it is not leaving it
    R.pad.move.y = 1;
    R.frames(0.6);
    expect(R.player.safeSpot).not.toBeNull();
    expect(xz(R.player.safeSpot!, new Vector3(-10, 0, 0))).toBeLessThan(3);
    R.player.teleport(new Vector3(10, 0.02, -10), 0);
    expect(R.player.safeSpot).toBeNull();
  });

  it('never the origin: trapped with nothing near, no safe spot and no shrine, she stays put; a NaN comes back to her last place', async () => {
    const B = await makeRig({ respawn: false });
    try {
      B.player.teleport(new Vector3(6, 0.02, 6), 0);
      B.frames(0.3);
      // a rock wider than a rescue looks (20 m) and taller than it climbs
      B.physics.addBox(6, 9, 6, 24, 9, 24);
      B.physics.step(DT);
      B.frames(1.5, undefined, () => B.events.length > 0);
      expect(B.events).toEqual(['buried:stay']);
      expect(xz(B.player.pos, new Vector3(6, 0, 6))).toBeLessThan(0.5);
      B.player.pos.x = NaN;
      B.frames(DT);
      expect(B.events).toEqual(['buried:stay', 'nan:stay']);
      expect(xz(B.player.pos, new Vector3(6, 0, 6))).toBeLessThan(0.5);
      expect(B.player.pos.length()).toBeGreaterThan(5);
    } finally {
      B.off();
    }
  });
});

describe('every teleport and exit goes through open ground', () => {
  let R: Rig;
  beforeAll(async () => {
    R = await makeRig();
    R.physics.addBox(-8, 2, 8, 2, 2, 2); // a solid block, x [-10, -6], y [0, 4], z [6, 10]
    const rock = boxMesh(8, 3, -8, 3, 3, 3);
    R.physics.addTrimesh(rock.v, rock.i);
    R.physics.step(DT);
  });
  afterAll(() => R.off());
  beforeEach(() => {
    R.events.length = 0;
  });

  it('a teleport, a revive and the hollow rock: each lands on open ground near the spot', () => {
    for (const p of [new Vector3(-8, 1, 8), new Vector3(-8, 0.02, 8), new Vector3(8, 0.5, -8), new Vector3(8, 5.6, -8)]) {
      R.player.teleport(p, 0);
      expect(R.physics.isOpenGround(R.player.pos), `teleport to ${p.toArray()}`).toBe(true);
      expect(R.player.pos.distanceTo(p)).toBeLessThan(10);
      R.player.die();
      R.player.revive(p, 0);
      expect(R.physics.isOpenGround(R.player.pos), `revive at ${p.toArray()}`).toBe(true);
    }
    R.frames(0.5);
    expect(R.events).toEqual([]);
  });

  it('stepping off a craft inside a rock: she hops out onto open ground', () => {
    const node = new Object3D();
    const exits: number[] = [];
    const v: Vehicle = { node, seatY: 0.5, yaw: 0, speed: 0, vy: 0, turn: 0, cruise: 10, floor: -20, ceil: 90, exit: () => exits.push(1) };
    R.player.teleport(new Vector3(0, 0.02, 0), 0);
    R.player.pilot(v);
    R.player.pos.set(8, 2, -8); // the craft drifted into the hollow rock
    R.player.leaveVehicle();
    expect(exits).toEqual([1]);
    expect(R.physics.embeddedSpot(R.player.pos)).toBe(false);
    R.frames(1.5);
    expect(R.player.grounded).toBe(true);
    expect(R.physics.isOpenGround(R.player.pos)).toBe(true);
  });

  it('a gust whose arc ends inside a block: she comes down beside or on it, never in it', () => {
    R.player.teleport(new Vector3(-14, 0.02, 8), Math.PI / 2);
    R.frames(0.3);
    R.player.rideGust(new Vector3(-8, 1, 8), 2, 0.5);
    R.frames(0.6);
    expect(R.player.launched).toBe(false);
    expect(R.physics.embeddedSpot(R.player.pos)).toBe(false);
    R.frames(1);
    expect(R.physics.isOpenGround(R.player.pos)).toBe(true);
    expect(R.events).toEqual([]);
  });
});
