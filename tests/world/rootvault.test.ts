import { afterAll, beforeAll, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { Input } from '../../src/core/input';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { createCombat } from '../../src/game/combat';
import { createDirector } from '../../src/game/director';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld, type BuiltWorld } from './harness';

let world: BuiltWorld;
let player: Player;
let rpg: ReturnType<typeof createRpg>;
const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm', pressed: () => false, held: () => false };
const rig = {
  yaw: 0, pitch: 0, ads: 0, adsTarget: 0,
  position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
  look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
};
beforeAll(async () => {
  world = await buildRealWorld();
  const { physics, zone, sites, flows } = world;
  rpg = createRpg({ storage: memoryStorage(), autoload: false });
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

it('returns a lost Keelwarden attempt to the last vent and reenters the fight with one ride', () => {
  const { zone, physics, sites, world: islands } = world;
  const combat = player.combat!;
  const director = createDirector({ rpg, player, combat, sites, input: pad, ways: zone.ways, islands: islands.byId, world: physics, ground: physics },
    { storage: memoryStorage(), ambient: [], happenings: false });
  const run = (seconds: number, until?: () => boolean) => {
    const dt = 1 / 60;
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      physics.step(dt);
      player.update(dt);
      sites.update();
      combat.update(dt);
      rpg.update(dt);
      director.update(dt);
      zone.update(dt);
      if (until?.()) break;
    }
  };
  const boss = () => combat.enemies.find(enemy => enemy.defId === 'boss_keelwarden' && enemy.alive);
  const vent = zone.ways.ways.find(way => way.id === 'vent:rootvault_g3-rootvault_heart')!;
  rpg.core.state.quests.active.push({ id: 'mq05', step: 3, progress: [0] });
  for (const id of ['rootvault_g1', 'rootvault_g2', 'rootvault_g3']) rpg.core.setFlag(id);
  rpg.unlockShrine('anchorhold');
  rpg.core.addMarks(250);
  try {
    player.resetRide(sites.pos('rootvault_g3')!, 0);
    run(0.2);
    rpg.takeDamage(1e7);
    run(2.8);
    expect(director.zone).toBe('anchorhold');

    player.resetRide(vent.from.pos, 0);
    run(4.5, () => !!boss() && player.grounded && director.zone === 'rootvault_heart');
    expect(director.zone).toBe('rootvault_heart');
    expect(player.grounded).toBe(true);
    const first = boss()!;
    expect(first).toBeDefined();
    combat.playerMelee({ origin: first.pos.clone().add(new Vector3(0, 1, 0)), dir: new Vector3(0, 0, 1),
      range: 2, arcDeg: 360, height: 3, power: 2, knock: 0, lift: 0, stagger: 0, tag: 'fan' });
    expect(first.hp).toBeLessThan(first.maxHp);
    const marks = rpg.marks;
    rpg.takeDamage(1e7);
    run(2.9);
    expect(rpg.marks).toBeLessThan(marks);
    expect(rpg.lastShrine).toBe('anchorhold');
    expect(director.zone).toBe('rootvault_g3');
    expect(physics.isOpenGround(player.pos)).toBe(true);
    expect(player.pos.distanceTo(vent.from.pos)).toBeLessThan(4);
    expect(player.launched).toBe(false);
    expect(vent.open()).toBe(true);

    rig.yaw = Math.atan2(vent.from.pos.x - player.pos.x, vent.from.pos.z - player.pos.z);
    pad.move.y = 0.7;
    run(1.1, () => player.launched);
    pad.move.y = 0;
    expect(player.launched).toBe(true);
    run(3.9, () => !!boss() && player.grounded && director.zone === 'rootvault_heart');
    expect(director.zone).toBe('rootvault_heart');
    expect(player.grounded).toBe(true);
    const next = boss()!;
    expect(next).not.toBe(first);
    expect(next.hp).toBe(next.maxHp);
    expect(rpg.flag('rootvault_g3')).toBe(1);

    const beforeFall = rpg.marks;
    player.resetRide(player.pos.clone().setY(physics.cloudY), 0);
    run(1.0);
    expect(director.zone).toBe('rootvault_g3');
    expect(rpg.marks).toBeLessThan(beforeFall);
  } finally {
    pad.move.y = 0;
    director.dispose();
    rpg.core.state.quests.active = rpg.core.state.quests.active.filter(q => q.id !== 'mq05');
  }
}, 30_000);

it('guides a fall past the sealed galleries back to the first vent by the real return cage', async () => {
  const { zone, physics, sites, world: islands, flows } = await buildRealWorld();
  const kit = createRpg({ storage: memoryStorage(), autoload: false });
  let interact = false;
  const controls = { ...pad, move: { x: 0, y: 0 }, pressed: (action: string) => action === 'interact' && interact };
  const camera = { ...rig, position: rig.position.clone(), yaw: 0 };
  const rider = new Player(physics, controls as unknown as Input, camera as unknown as CameraRig, kit);
  const combat = createCombat({ world: physics, player: rider, stats: () => kit.combatStats(), rng: seeded(86) });
  rider.combat = combat;
  rider.flow = flows;
  zone.bind({ player: rider, rpg: kit, combat, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const director = createDirector({ rpg: kit, player: rider, combat, sites, input: controls, ways: zone.ways,
    islands: islands.byId, world: physics, ground: physics }, { storage: memoryStorage(), ambient: [], happenings: false });
  const run = (seconds: number, until?: () => boolean) => {
    const dt = 1 / 60;
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      physics.step(dt);
      rider.update(dt);
      sites.update();
      combat.update(dt);
      kit.update(dt);
      director.update(dt);
      zone.update(dt);
      interact = false;
      if (until?.()) break;
    }
  };
  const walk = (point: Vector3, until: () => boolean) => {
    camera.yaw = Math.atan2(point.x - rider.pos.x, point.z - rider.pos.z);
    controls.move.y = 0.6;
    run(5, until);
    controls.move.y = 0;
    expect(until(), `at ${rider.pos.toArray()}, walking to ${point.toArray()}`).toBe(true);
  };
  try {
    for (const id of ['mq01', 'mq02', 'mq03', 'mq04']) kit.dev.completeQuest(id);
    kit.dev.setLevel(6);
    kit.quests.track('mq05');
    kit.dev.completeStep('mq05');
    kit.dev.completeStep('mq05');
    const quest = kit.quests.progress('mq05')!;
    expect(kit.quests.currentStep(quest)?.id).toBe('galleries');
    const lift = zone.ways.ways.find(way => way.id === 'rootvault_return_lift')!;
    const heart = sites.pos('rootvault_heart')!;
    const rim = sites.pos('rootvault_entrance')!;
    // Just inside an unmarked southwest gap, missing all three gallery floors.
    rider.resetRide(new Vector3(heart.x - 7.4, rim.y + 1, heart.z + 12.82), 0);
    run(6, () => rider.grounded && director.zone === 'rootvault_heart');
    run(0.4);
    expect(rider.alive && rider.grounded).toBe(true);
    expect(director.zone).toBe('rootvault_heart');
    expect(kit.flag('rootvault_lift_open')).toBe(0);
    expect(director.waypoint?.wayId).toBe(lift.id);

    // Landing from the north can leave a newcomer looking through a rail.
    rider.resetRide(new Vector3(16.381, 135.77, 52.08), 0);
    run(.25);
    expect(director.waypoint?.label).toBe('Go around the lift railing');
    const guideDoor = () => {
      const next = director.waypoint!.pos;
      camera.yaw = Math.atan2(next.x - rider.pos.x, next.z - rider.pos.z);
      return director.prompt?.id === 'rootvault_lift';
    };
    guideDoor();
    controls.move.y = .58;
    run(4.5, guideDoor);
    controls.move.y = 0;
    expect(director.prompt?.id, String(rider.pos.toArray())).toBe('rootvault_lift');
    interact = true;
    run(0.1);
    run(15);
    expect(rider.platform?.id).toBe('rootvault_lift_car');
    expect(rider.pos.y).toBeGreaterThan(rim.y);
    expect(director.waypoint?.label).toBe('Cross the gangway onto Anchorhold');
    const shore = sites.pos('rootvault_lift_exit')!;
    walk(shore, () => !rider.platform && rider.grounded && Math.hypot(rider.pos.x - shore.x, rider.pos.z - shore.z) < 1);
    run(0.4);
    expect(director.waypoint).toMatchObject({ wayId: 'vent:anchorhold-rootvault_g1', label: 'Go around the shaft to the signed arch' });
    let sawVent = false;
    controls.move.y = 0.54;
    run(18, () => {
      if (rider.launched) return true;
      const guide = director.waypoint!;
      camera.yaw = Math.atan2(guide.pos.x - rider.pos.x, guide.pos.z - rider.pos.z);
      if (guide.label === 'Step into the gust vent') sawVent = guide.near === 0.9;
      return false;
    });
    controls.move.y = 0;
    expect(sawVent).toBe(true);
    expect(rider.launched, `at ${rider.pos.toArray()}`).toBe(true);
    run(3.2);
    expect(director.zone).toBe('rootvault_g1');
    expect(kit.quests.currentStep(quest)?.id).toBe('galleries');
    expect(kit.flag('rootvault_g1')).toBe(0);

    kit.dev.completeStep('mq05');
    expect(kit.quests.currentStep(quest)?.id).toBe('keelwarden');
    expect(lift.open()).toBe(false);
    kit.dev.completeStep('mq05');
    expect(kit.quests.currentStep(quest)?.id).toBe('chime');
    expect(lift.open()).toBe(false);
    kit.dev.completeStep('mq05');
    expect(kit.flag('rootvault_lift_open')).toBe(1);
    expect(lift.open()).toBe(true);
  } finally {
    director.dispose();
  }
}, 30_000);
