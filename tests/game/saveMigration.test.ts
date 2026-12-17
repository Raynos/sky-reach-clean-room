import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { createCombat } from '../../src/game/combat';
import type { Platform, PlayerMode } from '../../src/game/contracts';
import { createDirector, hasDirectorSave } from '../../src/game/director';
import { createJourneySaveAdapter } from '../../src/game/director/journeySave';
import { ReachTravel } from '../../src/game/director/reachTravel';
import { createRpg } from '../../src/game/rpg';
import { DIRECTOR_KEY, memoryStorage, SAVE_KEY } from '../../src/game/rpg/save';
import { SAVE_VERSION } from '../../src/game/rpg/state';
import type { ZoneCtx } from '../../src/world/zone';
import { buildRealWorld, type BuiltWorld } from '../world/harness';
import fixtures from '../fixtures/v2-continue.json';

let world: BuiltWorld;
let stamp: string;
beforeAll(async () => {
  world = await buildRealWorld();
  stamp = world.physics.stamp();
}, 20_000);

type Fixture = keyof typeof fixtures.cases;

function resume(id: Fixture, customize?: (storage: ReturnType<typeof memoryStorage>) => void) {
  const data = fixtures.cases[id];
  const storage = memoryStorage();
  storage.setItem(SAVE_KEY, JSON.stringify(data.rpg));
  storage.setItem(DIRECTOR_KEY, JSON.stringify(data.director));
  customize?.(storage);
  const rpg = createRpg({ storage, autoload: false });
  const player = {
    pos: world.zone.start.clone(), vel: new Vector3(), yaw: world.zone.startYaw, grounded: true, alive: true,
    mode: 'foot' as PlayerMode, platform: null as Platform | null, frozen: false, invulnerable: true,
    radius: 0.4, height: 1.8, applyHit: () => false, rideGust() {}, die() {},
    teleport(pos: Vector3, yaw?: number) {
      this.pos.copy(pos);
      this.yaw = yaw ?? this.yaw;
    },
    revive(pos: Vector3, yaw: number) { this.teleport(pos, yaw); },
  };
  const combat = createCombat({ player, world: world.physics, stats: () => rpg.combatStats() });
  world.zone.bind({ rpg, combat, player: player as unknown as ZoneCtx['player'], fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const director = createDirector({ rpg, player, combat, input: { pressed: () => false }, sites: world.sites,
    islands: world.world.byId, world: world.physics, ground: world.physics, ways: world.zone.ways },
  { storage, worldStamp: stamp, journey: createJourneySaveAdapter(world.zone, rpg), ambient: [], happenings: false });
  const offered = hasDirectorSave(storage);
  const loaded = director.load();
  return { rpg, director, player, storage, offered, loaded, data, dispose() { director.dispose(); rpg.dispose(); } };
}

describe('Continue from production V2 save pairs', () => {
  it.each([
    ['credited_road_ram', 'Cross to Kitewick', 'westgate', 'moored'],
    ['before_tam', 'Visit the board-wright', 'kitewick', 'moored'],
    ['partial_windglass', 'Gather windglass', 'kitewick', 'moored'],
    ['full_bag_pending_glass', 'Fit the heart', 'kitewick', 'moored'],
    ['moving_shrine', 'Gifts of the Kite-mother', 'mossback_shrine', 'moored'],
    ['tides_ember_lit', 'Light the wind shrines', 'heights_dock', 'berth'],
    ['gull_main_deck', 'The main deck', 'shrine_echo', 'broadside'],
    ['crown_before_locks', 'The Gale-Thief', 'storm_crown', 'broadside'],
    ['crown_one_lock', 'The Gale-Thief', 'storm_crown', 'broadside'],
    ['crown_two_locks', 'The Gale-Thief', 'storm_crown', 'broadside'],
    ['crown_freed', 'The Gale-Thief', 'storm_crown', 'broadside'],
    ['crown_won_before_oda', 'Bring the wind home', 'storm_crown', 'broadside'],
    ['home_complete', undefined, 'westgate', 'moored'],
  ] as const)('restores %s at a clear shrine and the matching town berth', (id, title, shrine, voyage) => {
    const run = resume(id);
    const { rpg, player, director, data, storage } = run;
    try {
      expect(run.offered).toBe(true);
      expect(run.loaded).toBe(true);
      expect(rpg.trackedQuest?.stepTitle, id).toBe(title);
      expect(rpg.xp).toBe(data.rpg.xp);
      expect(rpg.marks).toBe(data.rpg.marks + data.rpg.uncollected.marks);
      expect(rpg.core.state.quests.completed).toEqual(data.rpg.quests.completed);
      expect(rpg.equipped.melee?.itemId).toBe(data.rpg.equipped.melee);
      expect(rpg.equipped.board?.itemId).toBe(data.rpg.equipped.board ?? 'board_plank');
      expect(world.zone.kitewick?.state.phase).toBe(voyage);
      const waking = new Vector3();
      director.shrinePoint(waking, shrine);
      expect(player.pos.distanceTo(waking), id).toBeLessThan(0.08);
      expect(world.physics.isOpenGround(player.pos), id).toBe(true);
      expect(player.mode).toBe('foot');
      expect(director.save()).toBe(true);
      expect(JSON.parse(storage.getItem(SAVE_KEY)!).v).toBe(SAVE_VERSION);
      expect(JSON.parse(storage.getItem(DIRECTOR_KEY)!).v).toBe(SAVE_VERSION);
      expect(director.load()).toBe(true);
      expect(rpg.marks, 'pending loot may be paid once').toBe(data.rpg.marks + data.rpg.uncollected.marks);
    } finally { run.dispose(); }
  });

  it('preserves the full pack’s five slivers and pays their hand-in once', () => {
    const run = resume('full_bag_pending_glass');
    const { rpg, director } = run;
    try {
      expect(rpg.inventory.count('windglass')).toBe(5);
      expect(rpg.core.state.slots.filter(({ itemId }) => itemId === 'goat_horn')).toHaveLength(38);
      rpg.dialog.open('tam');
      rpg.dialog.choose('patch:courier');
      expect(rpg.boardPatch).toBe('courier');
      expect(rpg.unlocked('threaded_line')).toBe(true);
      expect(rpg.inventory.count('windglass')).toBe(0);
      expect(rpg.trackedQuest?.stepTitle).toBe('Leave a road behind');
      expect(director.save()).toBe(true);
      expect(director.load()).toBe(true);
      expect(rpg.inventory.count('windglass')).toBe(0);
      expect(rpg.boardPatch).toBe('courier');
    } finally { run.dispose(); }
  });

  it('resumes a woven route before the passenger arrives and keeps the lookout visit after a second Continue', () => {
    const run = resume('full_bag_pending_glass');
    const { rpg, director } = run;
    const roads = world.zone.windRoads;
    const travel = new ReachTravel(rpg, world.sites, world.physics, roads);
    const lane = roads.definitions.get('practice')!.lanes[0];
    const tick = (frames: number) => {
      for (let i = 0; i < frames; i++) {
        world.zone.update(1 / 60);
        world.sites.update();
        travel.update(1 / 60);
      }
    };
    try {
      rpg.dialog.open('tam');
      rpg.dialog.choose('patch:courier');
      rpg.dialog.close();
      roads.restore([{ id: 'practice', mode: 'branch', lane: lane.id, points: lane.points.map((p) => p.toArray()) }]);
      rpg.flagEvent('first_road_drawn');
      const original = roads.send('practice')!;
      tick(145);
      expect(travel.ownsRide(original)).toBe(true);
      expect(rpg.flag('first_road_passenger')).toBe(0);
      expect(director.save()).toBe(true);
      expect(director.load()).toBe(true);
      expect(roads.get('practice')?.lane).toBe(lane.id);
      expect(roads.rides).toEqual([]);
      expect(rpg.flag('first_road_passenger')).toBe(0);

      tick(200);
      const resumed = roads.rides.find((ride) => ride.road.id === 'practice')!;
      expect(resumed.serial).toBeGreaterThan(original.serial);
      expect(travel.ownsRide(resumed)).toBe(true);
      tick(1200);
      expect(rpg.flag('first_road_passenger')).toBe(1);
      expect(rpg.quests.isActive('mq03')).toBe(true);
      const earned = rpg.xp;
      const at = travel.pose('brisa')!.pos.clone();
      expect(travel.pose('brisa')?.canTalk).toBe(true);
      expect(director.save()).toBe(true);
      expect(director.load()).toBe(true);
      tick(1);
      expect(travel.pose('brisa')?.pos.distanceTo(at)).toBeLessThan(0.01);
      expect(rpg.xp).toBe(earned);
    } finally { run.dispose(); }
  });

  it.each([
    ['crown_before_locks', 'harrow', 0],
    ['crown_one_lock', 'locks', 0b001],
    ['crown_two_locks', 'locks', 0b011],
    ['crown_freed', 'final', 0b111],
    ['crown_won_before_oda', 'cleared', 0b111],
    ['home_complete', 'cleared', 0b111],
  ] as const)('continues %s with the earned Crown phase and collars', (id, phase, broken) => {
    const run = resume(id);
    try {
      expect(run.rpg.crownCheckpoint).toMatchObject({ phase, broken });
      if (phase === 'locks') expect(run.rpg.equipped.ranged?.itemId).toBe('xbow_practice');
      if (phase === 'cleared') expect(run.rpg.inventory.count('fan_dawn')).toBe(1);
    } finally { run.dispose(); }
  });

  it.each([SAVE_KEY, DIRECTOR_KEY])('leaves a future version in %s alone on Continue and Reset', (key) => {
    const run = resume('before_tam', (storage) => {
      const future = fixtures.cases.future_pair;
      storage.setItem(key, JSON.stringify(key === SAVE_KEY ? future.rpg : future.director));
    });
    const before = [...run.storage.data.entries()];
    try {
      expect(run.offered).toBe(false);
      expect(run.loaded).toBe(false);
      expect(run.director.save()).toBe(false);
      run.director.reset();
      expect([...run.storage.data.entries()]).toEqual(before);
    } finally { run.dispose(); }
  });

  it('returns a native V3 crew outing to its saved berth and later docks it once', () => {
    const run = resume('home_complete');
    const { rpg, director } = run;
    const town = world.zone.kitewick!;
    try {
      expect(rpg.crew.select('salvage')).toBe(true);
      town.restore({ phase: 'berth', voyage: 'salvage' });
      expect(rpg.crew.doTask('crew_salvage_drop_1')).toBe(true);
      expect(director.save()).toBe(true);
      expect(director.load()).toBe(true);
      expect(town.state).toMatchObject({ phase: 'berth', voyage: 'salvage' });
      expect(rpg.crew.nextTask?.id).toBe('crew_salvage_drop_2');
      expect(rpg.crewVoyageReady).toBe(false);
      expect(rpg.crew.doTask('crew_salvage_drop_2')).toBe(true);
      expect(town.sailHome()).toBe(true);
      for (let i = 0; i < 2_400 && town.state.progress < 0.7; i++) world.physics.step(1 / 60);
      expect(town.state.phase).toBe('returning');
      expect(director.save()).toBe(true);
      expect(director.load()).toBe(true);
      expect(town.state.phase).toBe('moored');
      expect(rpg.crewVoyage).toBeNull();
      expect(rpg.flag('crew_home:salvage')).toBe(1);
      expect(director.save()).toBe(true);
      expect(director.load()).toBe(true);
      expect(rpg.flag('crew_home:salvage')).toBe(1);
    } finally { run.dispose(); }
  });
});
