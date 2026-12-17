import { beforeAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { Input } from '../../src/core/input';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { buildRealWorld, type BuiltWorld } from './harness';

const DT = 1 / 60;
let world: BuiltWorld;

beforeAll(async () => { world = await buildRealWorld(); });

it('finishes a short hop interrupted by the outside lift rail without taking fall damage', () => {
  const { physics, flows } = world;
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'touch',
    pressed: () => false, held: () => false,
  };
  const rig = {
    yaw: 0, pitch: 0, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(0, -1e4, 0),
    camera: { fov: 60, aspect: 1 }, look() {}, shake() {}, dip() {}, recoil() {},
    snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const rpg = createRpg({ storage: memoryStorage(), autoload: false });
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = flows;
  const tick = () => {
    physics.step(DT);
    player.update(DT);
  };
  try {
    // The sampled pose and velocity just after a regular touch hop at the rail.
    player.placeUnchecked(new Vector3(16.38115457871868, 135.7680624237226, 52.083840244410105));
    player.vel.set(-1.7419557487873032, -10.192077999999174, 6.018558610746946);
    const hp = rpg.hp;
    let framesInAir = 0;
    for (let i = 0; i < 90; i++) {
      tick();
      if (!player.grounded) framesInAir++;
    }
    rig.yaw = Math.atan2(0.285, -0.958);
    pad.move.y = 0.72;
    for (let i = 0; i < 18; i++) tick();
    expect(rpg.hp).toBe(hp);
    expect(framesInAir).toBeLessThan(12);
    expect(player.grounded).toBe(true);

    // A genuine drop from twenty metres up still hurts on the same floor.
    pad.move.y = 0;
    player.resetRide(new Vector3(22, player.pos.y + 20, 52), 0);
    for (let i = 0; i < 90; i++) tick();
    expect(player.grounded).toBe(true);
    expect(rpg.hp).toBeLessThan(hp);
  } finally {
    player.dispose();
    rpg.dispose();
  }
});

it('walks around the lift corner on the floor with a light downward grounding push', () => {
  const { physics } = world;
  const feet = new Vector3(16.38115457871868, 135.7680624237226, 52.083840244410105);
  const target = new Vector3(20.98, 0, 52.48);
  const delta = new Vector3();
  for (let i = 0; i < 105; i++) {
    delta.copy(target).sub(feet).setY(0).normalize().multiplyScalar(0.052);
    delta.y = -0.05;
    physics.movePlayer(feet, delta);
  }
  expect(Math.hypot(feet.x - target.x, feet.z - target.z)).toBeLessThan(0.15);
  expect(physics.result.grounded).toBe(true);
  expect(feet.y).toBeCloseTo(135.69, 2);
});

it('keeps an uninterrupted push against the lift rail outside and at floor height', () => {
  const { physics, sites } = world;
  const cage = sites.get('rootvault_lift_car')!.anchor!;
  const feet = cage.localToWorld(new Vector3(-1.56, -0.16, 0));
  const delta = cage.localToWorld(new Vector3(1, 0, 0)).sub(cage.position).multiplyScalar(0.07);
  delta.y = -0.05;
  let high = feet.y;
  for (let i = 0; i < 120; i++) {
    physics.movePlayer(feet, delta);
    high = Math.max(high, feet.y);
  }
  expect(high).toBeCloseTo(135.69, 2);
  expect(cage.worldToLocal(feet).x).toBeLessThan(-1.5);
});
