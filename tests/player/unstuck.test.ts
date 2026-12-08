/**
 * The unstuck facility (src/player/unstuck.ts, Player.unstuck, docs/SAVES.md): the real Player
 * on real Rapier physics. The ground is a 40 x 40 m slab with its top at y = 0; on it a solid
 * block, a hollow closed mesh (an island's rock is one), and beside it a V-notch of two steep
 * slabs. The cloud sea is 40 m down.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Quaternion, Vector3 } from 'three';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { Physics, RAPIER } from '../../src/core/physics';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player, UNSTUCK_AGAIN } from '../../src/player/player';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;
const CLOUD_Y = -40;
/** Where she wakes when nothing nearer will do (the director's shrine point in the game). */
const RESPAWN = new Vector3(-15, 0.02, -15);

class Pad {
  readonly move = { x: 0, y: 0 };
  readonly look = { x: 0, y: 0 };
  readonly scheme = 'keyboard';
  pressed = (): boolean => false;
  held = (): boolean => false;
}

const rig = {
  yaw: Math.PI / 2, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
  look() {}, shake() {}, dip() {}, recoil() {}, snapBehind() {},
};

let physics: Physics;
let rpg: Rpg;
let player: Player;
const pad = new Pad();
const events: { reason: string; how: string }[] = [];
let fell = 0;
let offs: (() => void)[] = [];

/** A closed box mesh (outward faces) centred at (cx, cy, cz): hollow to an overlap test, like an island. */
function hollowBox(cx: number, cy: number, cz: number, h: number): void {
  const v: number[] = [];
  for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) v.push(cx + x * h, cy + y * h, cz + z * h);
  const i = [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5];
  physics.addTrimesh(new Float32Array(v), new Uint32Array(i));
}

/** A slab tilted `deg` about z (a steep face), its centre at (x, y, z). */
function tilted(x: number, y: number, z: number, deg: number): void {
  const q = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (deg * Math.PI) / 180);
  const body = physics.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  physics.world.createCollider(
    RAPIER.ColliderDesc.cuboid(3, 0.25, 4).setTranslation(x, y, z).setRotation(q).setCollisionGroups((1 << 16) | 0xffff),
    body,
  );
}

beforeAll(async () => {
  physics = await Physics.create(CLOUD_Y);
  physics.bounds.half = 60;
  physics.bounds.top = 100;
  physics.addBox(0, -1, 0, 20, 1, 20); // the ground: top at y = 0, x and z in [-20, 20]
  physics.addBox(-8, 2, 8, 2, 2, 2); // a solid block on it, x in [-10, -6], z in [6, 10]
  hollowBox(8, 3, -8, 3); // a hollow rock, x in [5, 11], y in [0, 6], z in [-11, -5]
  // the V-notch: two 60-degree faces meeting at x = 14, its throat 1.5 m up
  tilted(12.6, 3.6, 10, -60);
  tilted(15.4, 3.6, 10, 60);
  physics.step(DT);
  rpg = createRpg({ storage: memoryStorage(), rng: seeded(3), now: () => 0, autoload: false });
  rpg.dev.setLevel(10);
  player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.respawnPoint = (out) => {
    out.copy(RESPAWN);
    return 0;
  };
  offs = [bus.on('playerUnstuck', (e) => events.push(e)), bus.on('playerFell', () => fell++)];
});

afterAll(() => {
  for (const o of offs) o();
  rpg?.dispose();
});

/** Run frames; the last safe spot (when she has one) must be open ground on every one of them. */
function frames(seconds: number, each?: () => void): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    each?.();
    physics.step(DT);
    player.update(DT);
    const safe = player.safeSpot;
    if (safe) expect(physics.isOpenGround(safe), `last safe spot ${safe.toArray()}`).toBe(true);
  }
}

/** Stand her at (x, z) on the ground, settled. */
function standAt(x: number, z: number): void {
  pad.move.x = pad.move.y = 0;
  player.teleport(new Vector3(x, 0.02, z), Math.PI / 2);
  frames(1);
  expect(player.grounded).toBe(true);
}

beforeEach(() => {
  events.length = 0;
  fell = 0;
  pad.move.x = pad.move.y = 0;
});

describe('the unstuck watch', () => {
  it('leaves her alone walking into a wall for two seconds', () => {
    standAt(-12, 8); // 2 m west of the block, facing it (+x)
    pad.move.y = 1;
    frames(2);
    expect(events).toEqual([]);
    expect(player.pos.x).toBeLessThan(-10.3);
  });

  it('buried in a solid block: out onto the nearest open ground within 0.7 s', () => {
    standAt(-12, 0);
    player.pos.set(-8, 1, 8); // knocked into the block
    frames(0.7);
    expect(events).toEqual([{ reason: 'buried', how: 'nearest' }]);
    expect(physics.isOpenGround(player.pos)).toBe(true);
    expect(player.pos.distanceTo(new Vector3(-8, 0, 8))).toBeLessThan(5);
  });

  it('buried, pushing the stick: she ends on open ground either way (walks out of it, or is put out)', () => {
    standAt(-12, 0);
    player.pos.set(-8, 1.5, 8);
    pad.move.y = 1;
    frames(0.7);
    pad.move.y = 0;
    frames(0.3);
    expect(physics.embedded(player.pos)).toBe(false);
    expect(physics.isOpenGround(player.pos)).toBe(true);
  });

  it('inside a hollow rock (no overlap to see): out onto open ground outside it', () => {
    standAt(0, 0);
    player.pos.set(8, 0.5, -8); // inside the closed mesh, standing on its inner floor
    frames(0.8);
    expect(events.map((e) => e.reason)).toEqual(['buried']);
    expect(physics.isOpenGround(player.pos)).toBe(true);
    const out = player.pos.x < 5 || player.pos.x > 11 || player.pos.z < -11 || player.pos.z > -5 || player.pos.y > 6;
    expect(out).toBe(true);
  });

  it('wedged in a V-notch, pushing and not moving: out onto open ground', () => {
    standAt(0, 10);
    player.teleport(new Vector3(14, 3, 10), Math.PI / 2);
    pad.move.y = 1;
    let at: Vector3 | null = null;
    frames(2, () => {
      if (events.length && !at) {
        at = player.pos.clone(); // where the watch put her
        pad.move.y = 0;
      }
    });
    expect(events.map((e) => e.reason)).toEqual(['wedged']);
    expect(events[0].how).toBe('nearest');
    expect(physics.isOpenGround(at!)).toBe(true);
    expect(Math.abs(at!.x - 14)).toBeGreaterThan(1);
  });

  it('out of the world bounds: back to her last safe spot', () => {
    standAt(3, 3);
    // (a spot becomes the safe one once she walks off it: a teleport starts it over)
    expect(player.safeSpot).toBeNull();
    pad.move.y = 1;
    frames(0.5);
    pad.move.y = 0;
    frames(0.5);
    const safe = player.safeSpot!.clone();
    expect(physics.isOpenGround(safe)).toBe(true);
    player.pos.set(80, 5, 3); // flung far past the edge
    frames(DT);
    expect(events).toEqual([{ reason: 'out', how: 'safe' }]);
    expect(player.pos.distanceTo(safe)).toBeLessThan(0.01);
  });

  it('a NaN position: to her respawn', () => {
    standAt(3, 3);
    player.pos.x = NaN;
    frames(DT);
    expect(events).toEqual([{ reason: 'nan', how: 'respawn' }]);
    expect(player.pos.distanceTo(RESPAWN)).toBeLessThan(0.05);
    frames(0.5);
    expect(Number.isFinite(player.pos.x + player.pos.y + player.pos.z)).toBe(true);
  });

  it('a NaN velocity: to her respawn', () => {
    standAt(3, 3);
    player.vel.x = NaN;
    frames(DT);
    expect(events).toEqual([{ reason: 'nan', how: 'respawn' }]);
  });

  it('fallen through the ground: the cloud sea catches her (the director wakes her at her shrine)', () => {
    standAt(3, 3);
    player.pos.set(30, -5, 30); // below the slab, off its edge
    frames(3);
    expect(fell).toBe(1);
  });

  it('never records a last safe spot while buried', () => {
    standAt(-12, 0);
    pad.move.y = -1;
    frames(0.5);
    pad.move.y = 0;
    frames(0.3);
    player.pos.set(-8, 1, 8);
    frames(0.45); // not yet rescued
    expect(events).toEqual([]);
    // (the open ground she stood on before is kept, she left it; the spot in the block never is)
    expect(Math.hypot(player.safeSpot!.x + 8, player.safeSpot!.z - 8)).toBeGreaterThan(2.5);
    frames(0.3);
    expect(events.map((e) => e.reason)).toEqual(['buried']);
  });
});

describe('the Unstuck button', () => {
  it('steps her to open ground nearby; pressed again soon, to her respawn', () => {
    standAt(0, 0);
    const from = player.pos.clone();
    expect(player.unstuck()).toBe('nearest');
    expect(physics.isOpenGround(player.pos)).toBe(true);
    const d = player.pos.distanceTo(from);
    expect(d).toBeGreaterThanOrEqual(0.9);
    expect(d).toBeLessThan(3);
    frames(1);
    expect(player.unstuck()).toBe('respawn');
    expect(player.pos.distanceTo(RESPAWN)).toBeLessThan(0.05);
    expect(events.map((e) => `${e.reason}:${e.how}`)).toEqual(['button:nearest', 'button:respawn']);
  });

  it('pressed long after the last press, nudges again; from inside a block, out of it', () => {
    standAt(-12, 0);
    frames(UNSTUCK_AGAIN + 0.5);
    player.pos.set(-8, 1, 8);
    expect(player.unstuck()).toBe('nearest');
    expect(physics.isOpenGround(player.pos)).toBe(true);
  });
});
