import { Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { Ways } from '../../src/world/ways';
import { bindStandIn, buildRealWorld } from '../world/harness';
import { ISLAND_Y, makeRig, type Rig } from './helpers';

const vec = (x: number, y: number, z = 0) => new Vector3(x, y, z);
const fixtureIslands = [
  { id: 'westgate', x: 0, y: ISLAND_Y, z: 0, r: 20 },
  { id: 'orchard1', x: 70, y: ISLAND_Y, z: 0, r: 20 },
  { id: 'kitewick', x: 140, y: ISLAND_Y, z: 0, r: 20 },
  { id: 'fisher_cove', x: 28, y: 50, z: 94, r: 20 },
  { id: 'mushroom_terraces', x: -145, y: 50, z: -155, r: 20 },
];

let rig: Rig | undefined;
afterEach(() => { rig?.dispose(); rig = undefined; });

function fixture(defaultWays = true) {
  const game = makeRig();
  rig = game;
  const ways = new Ways(fixtureIslands.map(def => ({ def,
    topY: (x, z) => Math.hypot(x - def.x, z - def.z) < def.r ? def.y : null,
  })));
  Object.assign(game.director.host, { ways });
  for (const { id, x, y, z } of fixtureIslands) game.sites.set(id, vec(x, y, z), { radius: 9 });
  game.rpg.dev.completeStep('mq01');
  game.rpg.dev.completeStep('mq01');
  game.rpg.core.state.shrines.length = 0;
  if (defaultWays) {
    ways.add({ id: 'rope:first', kind: 'rope', from: { place: 'orchard1', pos: vec(50, ISLAND_Y) },
      to: { place: 'westgate', pos: vec(20, ISLAND_Y) },
      path: [vec(50, ISLAND_Y), vec(40, ISLAND_Y - 2), vec(30, ISLAND_Y - 3), vec(20, ISLAND_Y)] });
    ways.add({ id: 'rope:second', kind: 'rope', from: { place: 'orchard1', pos: vec(90, ISLAND_Y) },
      to: { place: 'kitewick', pos: vec(120, ISLAND_Y) } });
    ways.add({ id: 'opening_wind', kind: 'river', needs: 'board', oneWay: true, speed: 40,
      from: { place: 'westgate', pos: vec(18, ISLAND_Y) }, to: { place: 'kitewick', pos: vec(125, ISLAND_Y) } });
  }
  return { ...game, ways };
}

it('keeps the opening foot route, reverses the authored line, and clips the ridden leg', () => {
  const game = fixture();
  const { director, player, rpg } = game;
  expect(rpg.unlocked('board')).toBe(true);
  game.run(.35);
  const first = director.chartRoute()!;
  expect(first.label).toBe(director.waypoint?.label);
  expect(first.waypoint).toEqual(director.waypoint?.pos.toArray());
  expect(first.targetLabel).toBe('Fly to Kitewick or take the rope bridges');
  expect(first.legs.map((leg) => leg.id)).toEqual(['rope:first', 'rope:second']);
  expect(first.legs[0]).toMatchObject({ kind: 'rope', onWay: false, fromPlace: 'westgate', toPlace: 'orchard1',
    entry: [20, ISLAND_Y, 0], exit: [50, ISLAND_Y, 0],
    points: [[20, ISLAND_Y, 0], [30, ISLAND_Y - 3, 0], [40, ISLAND_Y - 2, 0], [50, ISLAND_Y, 0]],
  });

  player.teleport(vec(36, ISLAND_Y - 2.4));
  game.run(.35);
  const walking = director.chartRoute()!;
  expect(walking.waypoint).toEqual([50, ISLAND_Y, 0]);
  expect(walking.legs[0].onWay).toBe(true);
  expect(walking.legs[0].points[0]).toEqual(walking.origin);
  expect(walking.legs[0].points).not.toContainEqual([20, ISLAND_Y, 0]);
  expect(walking.legs[0].points.at(-1)).toEqual(walking.legs[0].exit);

  game.at(0, 0);
  player.mode = 'board';
  game.run(.35);
  expect(director.chartRoute()?.legs.map((leg) => leg.id)).toEqual(['opening_wind']);
});

it('keeps the live downhill landing and the valid route onward from it', () => {
  const game = fixture();
  const { player, director, ways } = game;
  ways.add({ id: 'cove_wind', kind: 'updraft', needs: 'board', oneWay: true,
    from: { place: 'fisher_cove', pos: vec(28, 51, 94) }, to: { place: 'westgate', pos: vec(10, ISLAND_Y) } });
  player.mode = 'board';
  player.teleport(vec(34, 78, 123));
  game.run(.35);
  const chart = director.chartRoute()!;
  expect(chart.recovery).toBe('landing');
  expect(chart.label).toBe("Glide down to Fisher's Cove");
  expect(chart.waypoint).toEqual(director.waypoint?.pos.toArray());
  expect(chart.legs.map((leg) => leg.id)).toEqual([null, 'cove_wind', 'opening_wind']);
  expect(chart.legs[0]).toMatchObject({ kind: 'glide', onWay: true, toPlace: 'fisher_cove',
    entry: chart.origin, exit: chart.waypoint, points: [chart.origin, chart.waypoint] });
});

it('treats a shrine recovery as a destination without drawing a flyable crossing', () => {
  const game = fixture();
  const { director, player, rpg, sites, ways } = game;
  const shrine = sites.pos('kitewick')!;
  ways.addShrine('kitewick', shrine, 'kitewick');
  rpg.unlockShrine('kitewick');
  player.mode = 'board';
  player.teleport(vec(-145, 62, -155));
  game.run(.35);
  const chart = director.chartRoute()!;
  expect(chart.recovery).toBe('shrine');
  expect(chart.label).toBe('Ride the wind to Kitewick (from the map)');
  expect(chart.legs).toMatchObject([{ kind: 'shrine', fromPlace: null, toPlace: 'kitewick',
    entry: chart.waypoint, exit: chart.waypoint, points: [chart.waypoint], onWay: false }]);
  rpg.core.state.shrines.length = 0;
  expect(director.chartRoute()?.legs).toEqual([]);
  expect(director.waypoint?.label).toBe(chart.label);
});

it('snapshots live mover endpoints without searching again, and stops at a closed connection', () => {
  const game = fixture(false);
  const { director, sites, ways } = game;
  const ferry = sites.set('ferry_deck', vec(63, ISLAND_Y + 1), { radius: 8 });
  ways.addMover('ferry_deck', 'Ferry deck', ferry);
  ways.add({ id: 'outbound', kind: 'ferry', oneWay: true,
    from: { place: 'westgate', pos: vec(18, ISLAND_Y) }, to: { place: 'ferry_deck', pos: ferry.pos } });
  let open = true;
  ways.add({ id: 'ramp', kind: 'mover', oneWay: true, from: { place: 'ferry_deck', pos: ferry.pos },
    to: { place: 'kitewick', pos: vec(123, ISLAND_Y) }, open: () => open });
  game.run(.35);
  const search = vi.spyOn(ways, 'route');
  const chart = director.chartRoute()!;
  expect(chart.legs.map((leg) => leg.id)).toEqual(['outbound', 'ramp']);
  ferry.pos.x += 5;
  const moved = director.chartRoute()!;
  expect(chart.legs[0].exit[0]).toBe(63);
  expect(moved.legs[0].exit[0]).toBe(68);
  expect(moved.legs[0].points.at(-1)).toEqual(moved.legs[1].entry);
  open = false;
  expect(director.chartRoute()?.legs.map((leg) => leg.id)).toEqual(['outbound']);
  expect(search).not.toHaveBeenCalled();
});

it('keeps the Gull stair cue and waits for the actual homeward current after victory', async () => {
  const world = await buildRealWorld();
  const game = bindStandIn(world);
  const { director, player, rpg } = game;
  for (let n = 1; n <= 9; n++) rpg.dev.completeQuest(`mq0${n}`);
  world.zone.kitewick?.restore({ phase: 'broadside', side: 'port' });
  game.run(1.2);
  const hold = world.sites.get('gull_hold')!;
  player.teleport(hold.pos);
  player.platform = hold.platform;
  game.run(.3);
  const belowDeck = director?.chartRoute();
  expect(belowDeck).toMatchObject({ label: 'Climb from the hold to the gun deck', legs: [
    { id: 'gull_departure_port', kind: 'river' }, { id: 'gale_road', kind: 'river' },
  ] });
  expect(belowDeck?.waypoint).toEqual(director?.waypoint?.pos.toArray());
  expect(belowDeck?.waypoint).not.toEqual(belowDeck?.legs[0].entry);

  rpg.dev.completeStep('mq10');
  rpg.dev.completeStep('mq10');
  rpg.dev.completeStep('mq10');
  rpg.flagEvent('boss_defeated:vane');
  expect(rpg.quests.currentStep(rpg.quests.progress('mq10')!)?.id).toBe('homeward');
  player.teleport(world.sites.pos('storm_crown')!.clone());
  game.run(.3);
  expect(director?.chartRoute()).toMatchObject({ recovery: 'wait', label: 'Wait for the homeward current',
    targetLabel: 'Return to Kitewick', legs: [] });
  game.run(2.4);
  expect(director?.chartRoute()).toMatchObject({ recovery: null, legs: [
    { id: 'kitewick_crown_return_port', kind: 'river', fromPlace: 'storm_crown', toPlace: 'kitewick_deck' },
  ] });
}, 30_000);
