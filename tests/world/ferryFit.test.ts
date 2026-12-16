import { beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { Input } from '../../src/core/input';
import type { MovingPlatform } from '../../src/core/physics';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { buildRealWorld, type BuiltWorld } from './harness';

const DT = 1 / 60;
let world: BuiltWorld;
beforeAll(async () => { world = await buildRealWorld(); }, 15_000);

describe('the Kitewick ferry deck', () => {
  it('keeps the dispatch board within reading distance from both ends of the pier', () => {
    const { physics, sites } = world;
    const foot = sites.pos('kitewick_ferry')!;
    const notice = foot.clone().add(new Vector3(-2.5, 0.05, 1.5));
    for (const sign of [-1, 1]) {
      const player = foot.clone().add(new Vector3(-2.5 - 2.25 * sign, 0.06, 0.31));
      const delta = new Vector3(0.067 * sign, -0.048, 0);
      for (let step = 0; step < 73; step++) {
        physics.step(DT);
        physics.movePlayer(player, delta);
        if (step === 18 || step === 51) expect(player.distanceTo(notice)).toBeLessThan(2.6);
      }
      expect((player.x - notice.x) * sign).toBeGreaterThan(2);
      expect(Math.abs(player.y - foot.y)).toBeLessThan(0.16);
      expect(physics.embeddedSpot(player)).toBe(false);
    }
  });

  it('leaves both rails after turning inward, with and without a bench underfoot', () => {
    const { physics, sites } = world;
    physics.step(DT);
    sites.update();
    const deck = sites.get('ferry_deck')!.anchor!;
    const frame = (p: Vector3, dx: number, dz: number) => {
      const delta = new Vector3(dx, -0.048, dz).applyQuaternion(deck.quaternion);
      physics.step(DT);
      physics.movePlayer(p, delta);
      return deck.worldToLocal(p.clone());
    };
    const crossings = [[-2, 1], [-2, -1], [0, 1], [2, -1], [1, 1], [1, -1]];
    for (const [z, sign] of crossings) {
      const feet = deck.localToWorld(new Vector3(0, 0.06, z));
      let local = new Vector3();
      for (let i = 0; i < 84; i++) local = frame(feet, 0.072 * sign, 0);
      expect(sign * local.x, `rail at z=${z}`).toBeGreaterThan(3.3);
      expect(sign * local.x).toBeLessThan(3.74);
      expect(physics.embeddedSpot(feet)).toBe(false);
      let reverseFrames = 0;
      do {
        local = frame(feet, -0.072 * sign, 0);
        reverseFrames++;
      } while (local.x * sign > 0.08 && reverseFrames < 67);
      expect(Math.abs(local.x), `return from z=${z}, side=${sign}`).toBeLessThan(0.15);
      expect(Math.abs(local.z - z)).toBeLessThan(0.25);
      expect(physics.embeddedSpot(feet)).toBe(false);
    }
  });

  it('retains the through route in the aisle and along both benches', () => {
    const { physics, sites } = world;
    const deck = sites.get('ferry_deck')!.anchor!;
    const paths = [
      { x: 0, z: 6, steps: 175, distance: 11 },
      { x: -3.39, z: 4, steps: 135, distance: 7.5 },
      { x: 3.39, z: 4, steps: 135, distance: 7.5 },
    ];
    for (const path of paths) {
      const feet = deck.localToWorld(new Vector3(path.x, 0.06, path.z));
      const delta = new Vector3(0, -0.048, -0.072).applyQuaternion(deck.quaternion);
      for (let i = 0; i < path.steps; i++) {
        physics.step(DT);
        physics.movePlayer(feet, delta);
      }
      const turn = deck.worldToLocal(feet.clone());
      expect(turn.z).toBeLessThan(path.z - path.distance);
      expect(Math.abs(turn.x - path.x)).toBeLessThan(0.25);
      delta.x *= -1;
      delta.z *= -1;
      for (let i = 0; i < path.steps; i++) {
        physics.step(DT);
        physics.movePlayer(feet, delta);
      }
      const returned = deck.worldToLocal(feet.clone());
      expect(Math.abs(returned.x - path.x)).toBeLessThan(0.25);
      expect(Math.abs(returned.z - path.z)).toBeLessThan(0.9);
      expect(physics.embeddedSpot(feet)).toBe(false);
    }
  });

  it('lets the real player slide along a turning rail then walk backwards into the aisle', () => {
    const { physics, sites } = world;
    const site = sites.get('ferry_deck')!;
    const deck = site.anchor!;
    const platform = site.platform as MovingPlatform;
    const originalPos = deck.position.clone();
    const originalRotation = deck.quaternion.clone();
    const rpg = createRpg({ storage: memoryStorage(), autoload: false });
    const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm', pressed: () => false, held: () => false };
    const rig = {
      yaw: 0, pitch: 0, ads: 0, adsTarget: 0,
      position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
      look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
    };
    const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
    try {
      deck.position.y += 24;
      platform.sync(DT, false);
      physics.step(DT);
      player.resetRide(deck.localToWorld(new Vector3(0, 0.06, -2)), deck.rotation.y);
      const local = new Vector3();
      const step = () => {
        deck.position.x += 0.045;
        deck.position.z += 0.036;
        deck.rotation.y += 0.0028;
        platform.sync(DT);
        physics.step(DT);
        player.update(DT);
        return deck.worldToLocal(local.copy(player.pos));
      };
      for (let i = 0; i < 12; i++) step();
      expect(player.platform).toBe(platform);

      rig.yaw = deck.rotation.y;
      pad.move.x = -1;
      for (let i = 0; i < 62; i++) step();
      expect(local.x).toBeGreaterThan(3.3);
      expect(local.x).toBeLessThan(3.74);
      const zAtRail = local.z;

      pad.move.x = 0;
      pad.move.y = 1;
      for (let i = 0; i < 24; i++) step();
      expect(local.z).toBeGreaterThan(zAtRail + 0.8);
      expect(player.platform).toBe(platform);

      rig.yaw = deck.rotation.y + Math.PI / 2;
      pad.move.y = -1;
      for (let i = 0; i < 65 && local.x > 0.12; i++) step();
      expect(Math.abs(local.x)).toBeLessThan(0.2);
      expect(player.platform).toBe(platform);
      expect(physics.embeddedSpot(player.pos)).toBe(false);
    } finally {
      rpg.dispose();
      deck.position.copy(originalPos);
      deck.quaternion.copy(originalRotation);
      platform.sync(DT, false);
      physics.step(DT);
    }
  });
});
