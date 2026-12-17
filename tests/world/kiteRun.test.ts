import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { createCombat } from '../../src/game/combat';
import { createDirector } from '../../src/game/director';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld } from './harness';

const DT = 1 / 60;

async function firstRun(seed = 16) {
  const { physics, flows, world, zone, sites } = await buildRealWorld();
  const rpg = createRpg({ storage: memoryStorage(), rng: seeded(5), now: () => 0, autoload: false });
  let interact = false, board = false;
  const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'touch',
    pressed: (action: string) => action === 'interact' && interact || action === 'board' && board,
    held: () => false };
  const rig = { yaw: 0, pitch: -0.2, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(),
    camera: { fov: 60, aspect: 1 }, look() {}, shake() {}, dip() {}, recoil() {},
    snapBehind(yaw: number) { this.yaw = yaw; } };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = flows;
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats(), rng: seeded(seed) });
  player.combat = combat;
  zone.bind({ player, combat, rpg, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const director = createDirector({ world: physics, ground: physics, player, combat, rpg, sites, input: pad,
    islands: world.byId, ways: zone.ways }, { storage: memoryStorage(), happenings: false });
  rpg.dev.completeQuest('mq01');
  rpg.dev.setLevel(2);
  for (let i = 0; i < 4; i++) rpg.dev.completeStep('mq02');
  const roads = zone.windRoads;
  const route = roads.definitions.get('practice')!;
  const heading = route.lanes[0].curve.getTangent(0);
  const yaw = Math.atan2(heading.x, heading.z);
  const foot = route.start.clone();
  foot.y = (physics.groundY(foot.x, foot.z, foot.y + 2.4, 7) ?? foot.y) + 0.035;
  player.resetRide(foot, yaw);
  const tick = () => {
    physics.step(DT);
    player.update(DT);
    sites.update();
    combat.update(DT);
    rpg.update(DT);
    director.update(DT);
    zone.update(DT);
    interact = board = false;
  };
  for (let i = 0; i < 8; i++) tick();
  const run = (seconds: number, until?: () => boolean) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      tick();
      if (until?.()) break;
    }
  };
  return {
    physics, world, player, rpg, combat, director, roads, route, pad, rig, run,
    take: () => { interact = true; tick(); },
    toggle: () => { board = true; tick(); },
  };
}

const flight = 'line:practice:skyward';
const pursuit = new Set(['windfall_jory', 'gap_rays_kitewick', 'gap_rays_windfall']);

it.each([['coast', 16], ['brake', 5], ['recatch', 21]] as const)(
  'gets a first-time rider through the Kite Run with %s input',
  async (approach, seed) => {
    const { physics, world, player, rpg, combat, director, roads, route, pad, rig, run, take, toggle } = await firstRun(seed);
    const notices: string[] = [];
    let catches = 0;
    const stopNotice = bus.on('toast', ({ text }) => notices.push(text));
    const stopCatch = bus.on('playerCatch', () => catches++);
    const sampleSafety = () => {
      expect(combat.enemies.filter(enemy => enemy.alive && enemy.engaged && pursuit.has(enemy.spawnId))).toEqual([]);
      return false;
    };
    try {
      const hp = rpg.hp;
      expect(director.prompt?.id).toBe(route.pennant);
      take();
      expect(player.mode).toBe('board');
      expect(roads.active?.started).toBe(true);
      expect(notices).toContain('Let the wind steer. Pull back to slow down.');

      run(.74);
      const chart = director.chartRoute();
      expect(player.currentRiver).toBe(flight);
      expect(chart?.recovery, director.waypoint?.label).toBeNull();
      expect(chart?.legs[0]?.id).toBe(flight);
      expect(chart?.legs[0]?.toPlace).toBe('windfall');
      expect(chart?.legs[0]?.points.length).toBeGreaterThan(3);
      expect(chart?.waypoint).toEqual(route.end.toArray());
      expect(chart?.origin).toEqual(player.pos.toArray());

      if (approach === 'brake') {
        run(6, () => (roads.active?.progress ?? 0) > 0.78);
        expect(player.currentRiver).toBe(flight);
        const speed = Math.hypot(player.vel.x, player.vel.z);
        rig.yaw = player.yaw;
        pad.move.y = -0.8;
        run(0.45);
        expect(player.currentRiver).toBe(flight);
        expect(Math.hypot(player.vel.x, player.vel.z)).toBeLessThan(speed * 0.8);
        pad.move.y = 0;
      } else if (approach === 'recatch') {
        run(4, () => (roads.active?.progress ?? 0) > 0.14);
        const draft = roads.active;
        expect(draft?.progress).toBeGreaterThan(0.14);
        toggle();
        expect(player.mode).toBe('foot');
        run(0.6);
        expect(roads.active).toBe(draft);
        expect(notices).toContain('Use Board again to catch the line.');
        toggle();
        expect(player.currentRiver).toBe(flight);
        expect(catches).toBe(1);
      }

      run(14, () => {
        sampleSafety();
        return player.boardHold && !!rpg.flag('first_road_passenger');
      });
      expect(rpg.flag('first_road_drawn')).toBe(1);
      expect(rpg.flag('first_road_passenger')).toBe(1);
      expect(rpg.quests.isActive('mq03')).toBe(true);
      expect(player.boardHold).toBe(true);
      expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('windfall');
      expect(notices).toContain('Use Board to step off, or move to keep riding.');
      expect(rpg.hp).toBe(hp);

      if (approach === 'coast') {
        const parking = player.pos.clone();
        run(1.2, sampleSafety);
        expect(player.pos.distanceTo(parking)).toBeLessThan(0.15);
        rig.yaw = player.yaw;
        pad.move.y = 0.6;
        run(0.5, sampleSafety);
        expect(player.boardHold).toBe(false);
        expect(player.pos.distanceTo(parking)).toBeGreaterThan(1.5);
        pad.move.y = 0;
        toggle();
        run(0.65, sampleSafety);
        expect(player.grounded).toBe(true);
        expect(player.mode).toBe('foot');
        expect(rpg.hp).toBe(hp);

        // The same level-two rider can still choose to enter Jory’s territory.
        const jory = combat.enemies.find(enemy => enemy.alive && enemy.spawnId === 'windfall_jory')!;
        expect(jory.level).toBe(6);
        const shore = new Vector3();
        expect(physics.findOpenGround(jory.pos, shore, 6, 2)).toBe(true);
        player.resetRide(shore, 0);
        run(2, () => jory.engaged);
        expect(jory.engaged).toBe(true);
      }
    } finally {
      stopNotice();
      stopCatch();
      director.dispose();
    }
  },
);

it('lets the rider take the line again after stepping off at the pennant', async () => {
  const { rpg, player, director, roads, route, run, take, toggle } = await firstRun();
  try {
    const hp = rpg.hp;
    expect(director.prompt?.id).toBe(route.pennant);
    take();
    const firstDraft = roads.active;
    expect(firstDraft?.started).toBe(true);
    toggle();
    expect(player.mode).toBe('foot');
    expect(director.prompt?.id).toBe(route.pennant);
    take();
    expect(player.mode).toBe('board');
    expect(roads.active?.started).toBe(true);
    expect(roads.active).not.toBe(firstDraft);
    run(12, () => !!rpg.flag('first_road_passenger'));
    expect(rpg.flag('first_road_passenger')).toBe(1);
    expect(rpg.hp).toBe(hp);
  } finally {
    director.dispose();
  }
});
