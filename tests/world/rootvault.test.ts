import { afterAll, beforeAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { Input } from '../../src/core/input';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { createCombat } from '../../src/game/combat';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld, type BuiltWorld } from './harness';

let world: BuiltWorld;
let player: Player;
let rpg: ReturnType<typeof createRpg>;
beforeAll(async () => {
  world = await buildRealWorld();
  const { physics, zone, sites, flows } = world;
  rpg = createRpg({ storage: memoryStorage(), autoload: false });
  const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm', pressed: () => false, held: () => false };
  const rig = {
    yaw: 0, pitch: 0, ads: 0, adsTarget: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats(), rng: seeded(86) });
  player.combat = combat;
  player.flow = flows;
  zone.bind({ player, rpg, combat, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  physics.step(1 / 60);
  sites.update();
}, 30_000);
afterAll(() => rpg.dispose());

it('sweeps a full rider down all four Rootvault vents without going through a gallery', () => {
  const { zone, physics } = world;
  const vents = zone.ways.ways.filter(w => w.kind === 'vent' && w.to.place?.startsWith('rootvault_'));
  expect(vents).toHaveLength(4);
  const collisions: string[] = [];
  for (const vent of vents) {
    const takeoff = vent.from.pos;
    const target = vent.to.pos;
    const duration = vent.to.place === 'rootvault_g1' ? 2.6 : vent.to.place === 'rootvault_heart' ? 3.2 : 2.5;
    let paths = 0;
    for (let j = -1; j < 16; j++) {
      const a = j * Math.PI / 8;
      const from = takeoff.clone();
      if (j >= 0) from.add(new Vector3(1.47 * Math.sin(a), 0, 1.47 * Math.cos(a)));
      const ground = physics.groundY(from.x, from.z, from.y + 1, 2);
      if (ground === null) continue;
      from.y = ground + 0.04;
      player.resetRide(from, 0);
      zone.update(1 / 60);
      expect(player.launched, vent.id).toBe(true);
      paths++;
      let collided = false;
      let steps = 0;
      while (player.launched && steps <= duration * 60 + 2) {
        player.update(1 / 60);
        if (!collided && physics.embeddedSpot(player.pos)) {
          collided = true;
          collisions.push(vent.id + ' at ' + j + ',' + steps + ': ' + player.pos.toArray().join(','));
        }
        steps++;
      }
      expect(Math.abs(steps - 60 * duration)).toBeLessThanOrEqual(1);
      expect(player.pos.distanceTo(target)).toBeLessThan(0.02);
      // Advance the zone clock through the vent's 2.5 s recovery.
      for (let i = 0; i < steps; i++) zone.update(1 / 60);
    }
    expect(paths).toBeGreaterThanOrEqual(8);
  }
  expect(collisions).toEqual([]);
}, 30_000);

it('links the gallery machinery and each real vent brake to the quest state', () => {
  const { zone, scene, sites } = world;
  const turn = () => { for (let i = 0; i < 36; i++) zone.update(1/60); };
  const object = (name: string) => scene.getObjectByName(name)!;
  const lit = (id: string) => object(id + ' • flowing').visible;
  const check = (open: number) => {
    for (let i = 1; i <= 3; i++) {
      expect(object('Brake • rootvault_g' + i).visible).toBe(i > open);
      expect(object('Vent • rootvault_g' + i).visible).toBe(i <= open);
    }
  };
  player.resetRide(sites.pos('rootvault_g1')!, 0);
  rpg.core.state.quests.active.push({id:'mq05', step:0, progress:[]});
  try {
    turn();
    check(0);
    expect(lit('rootvault_air_1')).toBe(false);
    const fan = object('rootvault_air_1').rotation.z;
    rpg.core.setFlag('rootvault_air_1');
    rpg.core.setFlag('rootvault_g1');
    turn();
    check(1);
    expect(lit('rootvault_air_1')).toBe(true);
    expect(object('rootvault_air_1').rotation.z).not.toBe(fan);
    const shutter = object('rootvault_air_2').rotation.y;
    rpg.core.setFlag('rootvault_shutter_turned');
    turn();
    check(1);
    expect(object('rootvault_air_2').rotation.y - shutter).toBeCloseTo(Math.PI);
    rpg.core.setFlag('rootvault_air_2');
    rpg.core.setFlag('rootvault_g2');
    rpg.core.setFlag('rootvault_keel_pressure');
    turn();
    check(2);
    expect(lit('rootvault_air_3')).toBe(true);
    const latch = object('rootvault_keel_latch').rotation.z;
    rpg.core.setFlag('rootvault_air_3');
    rpg.core.setFlag('rootvault_g3');
    turn();
    check(3);
    expect(lit('rootvault_keel_latch')).toBe(true);
    expect(object('rootvault_keel_latch').rotation.z).toBeCloseTo(-latch);
  } finally {
    rpg.core.state.quests.active = rpg.core.state.quests.active.filter(q => q.id !== 'mq05');
  }
});
