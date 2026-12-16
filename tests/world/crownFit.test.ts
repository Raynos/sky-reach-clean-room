import { Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { buildRealWorld, type BuiltWorld } from './harness';

const DT = 1 / 60;
let world: BuiltWorld;
let rpg: Rpg;
beforeAll(async () => {
  world = await buildRealWorld();
  rpg = createRpg({ storage: memoryStorage(), autoload: false });
  rpg.dev.setLevel(12);
  rpg.dev.give('board_plank');
  rpg.equip('board_plank');
  rpg.core.unlock('board');
}, 15_000);
afterAll(() => rpg?.dispose());

function rider() {
  const { physics, flows } = world;
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm', dodge: false,
    pressed(action: string) { return action === 'dodge' && this.dodge; },
    held() { return false; },
  };
  const rig = {
    yaw: 0, pitch: -0.1, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = flows;
  const step = (dt = DT) => {
    physics.step(dt);
    player.update(dt);
  };
  const start = (x: number, z: number, yaw: number, dt = DT) => {
    const y = physics.groundY(x, z, 467, 12)!;
    pad.move.y = 0;
    player.revive(new Vector3(x, y + 0.045, z), yaw);
    rig.snapBehind(yaw);
    for (let i = 0; i < 8; i++) step(dt);
  };
  return { player, pad, rig, step, start };
}

describe('the solid Crown floor', () => {
  const crossings = [
    { x: -3.5, direction: 1, angle: -0.36 },
    { x: -14, direction: -1, angle: 0 },
    { x: 14, direction: -1, angle: 0 },
    { x: 14, direction: -1, angle: 0.36 },
  ];

  it.each(['foot', 'board', 'dodge'] as const)('crosses the reported floor seam with %s movement', (mode) => {
    const { player, pad, step, start } = rider();
    for (const { x, direction, angle } of crossings) {
      for (const dt of [DT, 2 * DT]) {
        const z = 11 - 5.5 * direction;
        const yaw = (direction === 1 ? 0 : Math.PI) + angle;
        start(x, z, yaw, dt);
        if (mode === 'board') {
          player.toggleBoard();
          expect(player.mode).toBe('board');
        }
        pad.move.y = 1;
        let noProgress = 0;
        let longestStop = 0;
        for (let i = 0; i < Math.round(3 / dt) && direction * (player.pos.z - 11) < 5; i++) {
          const before = player.pos.z;
          pad.dodge = mode === 'dodge' && i === Math.round(0.28 / dt);
          step(dt);
          noProgress = i > Math.ceil(0.4 / dt) && direction * (player.pos.z - before) < 0.005 ? noProgress + dt : 0;
          longestStop = Math.max(longestStop, noProgress);
        }
        pad.dodge = false;
        const where = `x ${x}, direction ${direction}, angle ${angle}, step ${dt}`;
        expect(direction * (player.pos.z - 11), where).toBeGreaterThanOrEqual(5);
        expect(longestStop, where).toBeLessThan(0.2);
        expect(world.physics.embeddedSpot(player.pos), where).toBe(false);
      }
    }
  });

  it.each(['foot', 'board'] as const)('orbits inside the arena pillars using %s movement', (mode) => {
    const { player, pad, rig, step, start } = rider();
    const center = world.sites.get('storm_crown_arena')!.pos;
    const radius = 25.5;
    for (const direction of [-1, 1]) {
      start(center.x + radius, center.z, direction === 1 ? 0 : Math.PI);
      if (mode === 'board') player.toggleBoard();
      pad.move.y = mode === 'board' ? 0.35 : 1;
      let angle = 0;
      let travelled = 0;
      let closest = Infinity;
      let farthest = 0;
      for (let i = 0; i < 2700 && direction * travelled < Math.PI * 2; i++) {
        const x = player.pos.x - center.x;
        const z = player.pos.z - center.z;
        const r = Math.hypot(x, z);
        const error = Math.max(-0.65, Math.min(0.65, (r - radius) * 0.38));
        rig.yaw = Math.atan2(-direction * z - x * error, direction * x - z * error);
        step();
        const next = Math.atan2(player.pos.z - center.z, player.pos.x - center.x);
        travelled += Math.atan2(Math.sin(next - angle), Math.cos(next - angle));
        angle = next;
        closest = Math.min(closest, r);
        farthest = Math.max(farthest, r);
      }
      expect(direction * travelled, `orbit direction ${direction}`).toBeGreaterThanOrEqual(Math.PI * 2);
      expect(closest).toBeGreaterThan(23);
      expect(farthest).toBeLessThan(28.5);
      expect(player.pos.y).toBeGreaterThan(center.y - 0.15);
      expect(player.mode).toBe(mode);
    }
  });
});
