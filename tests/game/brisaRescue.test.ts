import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { createCombat } from '../../src/game/combat';
import { SALVAGE_RETURN_WIND } from '../../src/game/data/crew';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { createDirector } from '../../src/game/director';
import { OdaJourney } from '../../src/game/director/odaJourney';
import { ReachTravel } from '../../src/game/director/reachTravel';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { ZoneCtx } from '../../src/world/zone';
import { buildRealWorld } from '../world/harness';

const DT = 1 / 60;

const WORLD_TEST_TIMEOUT = 20_000;

async function rescueWorld(withResidents = false) {
  const world = await buildRealWorld();
  const { physics, zone, sites } = world;
  const rpg = createRpg({ storage: memoryStorage(), autoload: false });
  const input = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'keyboard', interact: false, jump: false, skill: false,
    pressed(action: string) { return action === 'interact' ? this.interact : action === 'jump' ? this.jump : action === 'skill' && this.skill; }, held() { return false; } };
  const rig = { yaw: 0, pitch: 0, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; } };
  const player = new Player(physics, input as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = world.flows;
  player.resetRide(zone.start, zone.startYaw);
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats() });
  player.combat = combat;
  const director = createDirector({ rpg, player, combat, input, sites, ways: zone.ways, world: physics, ground: physics, islands: world.world.byId },
    { storage: memoryStorage(), ambient: [], happenings: false });
  const travel = withResidents ? new ReachTravel(rpg, sites, physics, zone.windRoads, zone.brisaRescue) : null;
  const oda = travel ? new OdaJourney(zone, player, rpg, director, travel) : null;
  zone.bind({ player, combat, rpg, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const run = (seconds: number, stop?: () => boolean) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      physics.step(DT);
      player.update(DT);
      sites.update();
      oda?.update(DT);
      travel?.update(DT, zone.kitewick?.state.phase);
      combat.update(DT);
      rpg.update(DT);
      director.update(DT);
      zone.update(DT);
      if (stop?.()) break;
    }
  };
  return { ...world, combat, player, rpg, director, input, rig, run, travel, oda };
}

describe('Oda’s opening', () => {
  it.each([true, false])('keeps the starter kit and controls when accepting Oda’s talk is %s', async (talk) => {
    const { oda, player, rpg, director, sites, travel, input, rig, run } = await rescueWorld(true);
    try {
      const post = sites.interactable('oda')!;
      player.resetRide(post.pos.clone().add(new Vector3(-1.45, 0, 0)), Math.PI / 2);
      run(0.35);
      expect(oda!.state.kite).toMatchObject({ visible: true, holder: 'oda' });
      expect(rpg.core.inventory.owned('board_plank')).toBe(1);
      expect(rpg.core.inventory.owned('fan_reed')).toBe(1);
      if (talk) {
        expect(director.prompt?.id).toBe('oda');
        input.interact = true;
        run(DT);
        input.interact = false;
        run(0.3);
        expect(rpg.dialog.current?.npcId).toBe('oda');
        expect(oda!.state.kite.holder).toBe('warden');
        rpg.dialog.close();
      }
      let kickSeen = false;
      run(2.4, () => {
        if (oda!.state.brisa === 'kick' && oda!.state.spareBoard.pos.y > player.pos.y + 0.15) kickSeen = true;
        return false;
      });
      expect(kickSeen).toBe(true);
      expect(oda!.state.spareBoard.kicked).toBe(true);
      expect(oda!.state.spareBoard.rotation.length()).toBeCloseTo(1);
      expect(travel!.pose('brisa')?.motionOverride).toBeTruthy();
      rig.yaw = Math.PI / 2;
      input.move.y = 0.8;
      const oldX = player.pos.x;
      run(1.3);
      expect(player.pos.x).toBeGreaterThan(oldX + 3);
      expect(player.mode).toBe('foot');
      expect(player.launched).toBe(false);
      expect(rpg.core.inventory.owned('board_plank')).toBe(1);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);
});

describe('Brisa and Corwin', () => {
  it('lets the starter board take the Orchard rescue line onto Corwin’s moving skiff', async () => {
    const { zone, sites, physics, player, rpg, director, input, rig, run, travel } = await rescueWorld(true);
    const net = sites.pos('brisa_rescue_line')!;
    const heard: string[] = [];
    const off = bus.on('brisaRescue', (event) => heard.push(event.beat));
    try {
      player.resetRide(zone.orchardRun.start, zone.orchardRun.yaw);
      run(0.5);
      expect(heard).toContain('missed_ferry');
      const rescue = zone.brisaRescue!;
      expect(rescue.pose('brisa')).toMatchObject({ phase: 'miss', motion: 'board', canTalk: false });
      expect(rescue.pose('corwin')).toMatchObject({ phase: 'helm', canTalk: false });
      expect(travel!.pose('brisa')!.pos.distanceTo(rescue.pose('brisa')!.pos)).toBeLessThan(0.5);
      player.resetRide(net, 0.25);
      run(3);
      expect(rescue.pose('brisa')).toMatchObject({ phase: 'net', motion: 'board' });
      expect(rescue.pose('brisa')!.pos.distanceTo(net)).toBeLessThan(2);
      input.interact = true;
      run(DT);
      input.interact = false;
      expect(zone.h.flows.river('orchard_brisa_rescue')?.active).toBe(true);
      expect(rescue.pose('brisa')?.phase).toBe('orchard_line');
      player.toggleBoard();
      run(7, () => !!rpg.flag('brisa_helped'));
      expect(rpg.flag('brisa_helped'), `at ${player.pos.toArray()} on ${player.platform?.id}`).toBe(1);
      expect(heard).toContain('rescued');
      expect(player.platform?.id).toBe('corwin_rescue_skiff');
      expect(player.mode).toBe('foot');
      run(6.5);
      expect(player.platform?.id, `at ${player.pos.toArray()}`).toBe('corwin_rescue_skiff');
      const shore = sites.pos('corwin_rescue_wharf')!;
      expect(physics.isOpenGround(shore), `shore ${shore.toArray()}`).toBe(true);
      expect(player.pos.distanceTo(shore)).toBeLessThan(6.5);
      expect(rescue.pose('brisa')).toMatchObject({ phase: 'aboard', motion: 'idle' });
      expect(rescue.pose('brisa')!.pos.distanceTo(shore)).toBeLessThan(6.5);
      expect(sites.interactable('brisa')!.pos.distanceTo(rescue.pose('brisa')!.pos)).toBeLessThan(0.25);
      rig.yaw = Math.atan2(shore.x - player.pos.x, shore.z - player.pos.z);
      input.move.y = 1;
      input.jump = true;
      run(DT);
      input.jump = false;
      run(1.2);
      expect(player.grounded).toBe(true);
      expect(player.platform).toBeNull();
      expect(player.pos.distanceTo(shore)).toBeLessThan(6);
      expect(rescue.pose('brisa')).toMatchObject({ phase: 'shore', motion: 'idle', canTalk: true });
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it.each(['starboard', 'port'] as const)('sends Corwin for Brisa and distinguishes both later %s Gull recoveries', async (side) => {
    const { zone, player, physics, rpg, director, run, sites, travel } = await rescueWorld(true);
    const heard: string[] = [];
    const off = bus.on('brisaRescue', (event) => heard.push(event.beat));
    try {
      player.resetRide(zone.orchardRun.start, zone.orchardRun.yaw);
      run(0.5);
      rpg.dev.completeQuest('mq01');
      run(21.5);
      expect(rpg.flag('brisa_corwin_recovered')).toBe(1);
      expect(rpg.flag('brisa_helped')).toBe(0);
      expect(heard).toContain('corwin_late');
      const rescue = zone.brisaRescue!;
      expect(rescue.pose('brisa')).toMatchObject({ phase: 'shore', motion: 'idle', canTalk: true });
      for (const id of MAIN_QUEST_IDS.slice(1, 8)) rpg.dev.completeQuest(id);
      expect(rpg.quests.isActive('mq09')).toBe(true);
      zone.kitewick!.restore({ phase: 'broadside', side });
      run(2);
      const marks = rpg.marks;

      function miss() {
        const from = side === 'port' ? new Vector3(-137, 453, -48) : new Vector3(-78, 453, -26);
        player.resetRide(from, side === 'port' ? -Math.PI / 2 : Math.PI / 2);
        player.placeUnchecked(from);
        player.vel.y = -11;
      }

      miss();
      let sawPilot = false;
      run(9, () => {
        if (rescue.pose('corwin')?.phase === 'helm') sawPilot = true;
        return !!rpg.flag('corwin_gull_recovery');
      });
      expect(sawPilot).toBe(true);
      expect(heard).toContain('gull_skiff');
      expect(rpg.flag('corwin_gull_recovery')).toBe(1);
      expect(rpg.marks).toBe(marks);

      rpg.dev.setFlag('brisa_helped');
      run(13);
      miss();
      let sawLead = false;
      let firstObstruction: Vector3 | null = null;
      run(11, () => {
        const actor = rescue.pose('brisa');
        if (actor?.phase === 'gull_line' && actor.pos.distanceTo(player.pos) < 15) sawLead = true;
        if (actor?.phase === 'gull_line' && !firstObstruction && physics.buried(actor.pos)) firstObstruction = actor.pos.clone();
        return !!rpg.flag('brisa_returned_favor');
      });
      expect(sawLead).toBe(true);
      expect(firstObstruction, `Brisa’s ${side} lead crossed the hull`).toBeNull();
      expect(heard).toContain('gull_line');
      expect(rpg.flag('brisa_returned_favor'), `at ${player.pos.toArray()} on ${player.platform?.id}`).toBe(1);
      expect(rpg.marks).toBe(marks);
      run(2);
      const yard = sites.get('gull_rigging')!;
      const brisa = rescue.pose('brisa')!;
      expect(brisa).toMatchObject({ phase: 'yard', motion: 'idle' });
      expect(brisa.pos.distanceTo(yard.pos)).toBeLessThan(3.2);
      const floor = physics.cast(brisa.pos.clone().add(new Vector3(0, 0.3, 0)), new Vector3(0, -1, 0), 1);
      expect(floor).toBeGreaterThanOrEqual(0);
      expect(physics.platformOf(physics.lastHandle)?.id).toBe(yard.platform?.id);
      expect(travel!.pose('brisa')!.pos.distanceTo(brisa.pos)).toBeLessThan(0.2);
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('carries a real board under the Orchard bridge to Oda after Kitewick returns', async () => {
    const { flows, sites, player, rpg, director, input, run } = await rescueWorld();
    try {
      for (const id of MAIN_QUEST_IDS.slice(0, 9)) rpg.dev.completeQuest(id);
      for (let i = 0; i < 3; i++) rpg.dev.completeStep('mq10');
      rpg.flagEvent('kitewick_home');
      expect(rpg.trackedQuest?.stepTitle).toBe('Home on the wind');
      const road = flows.river('orchard_brisa_home')!;
      expect(road.active).toBe(false);
      run(0.1);
      expect(road.active).toBe(true);
      const mouth = sites.pos('brisa_home_road_start')!;
      const bearing = road.curve.getTangentAt(0);
      player.resetRide(mouth, Math.atan2(bearing.x, bearing.z));
      player.toggleBoard();
      input.move.y = 0.65;
      run(0.45);
      input.move.y = 0;
      let underBridge = false;
      run(12, () => {
        if (player.pos.x < -174 && player.pos.x > -182 && player.pos.y < 249.3) underBridge = true;
        return !!rpg.flag('brisa_home_road_taken');
      });
      expect(underBridge).toBe(true);
      expect(rpg.flag('brisa_home_road_taken'), `at ${player.pos.toArray()}`).toBe(1);
      player.toggleBoard();
      run(1.2);
      expect(player.grounded).toBe(true);
      expect(player.pos.distanceTo(sites.pos('brisa_home_road_finish')!)).toBeLessThan(12);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it.each([
    { lane: 'orchard_overpass', repeat: false },
    { lane: 'orchard_underpass', repeat: true },
  ])('keeps Oda ahead when the Warden mounts at the kite and rides $lane', async ({ lane, repeat }) => {
    const { sites, player, rpg, director, input, rig, run, oda, travel } = await rescueWorld(true);
    try {
      for (const id of MAIN_QUEST_IDS.slice(0, repeat ? 10 : 9)) rpg.dev.completeQuest(id);
      if (!repeat) for (let i = 0; i < 5; i++) rpg.dev.completeStep('mq10');
      rpg.flagEvent('oda_ride_ready');
      const start = sites.pos('oda_ride_start')!;
      player.resetRide(start.clone().add(new Vector3(-1.47, 0.136, -0.43)), 1.589);
      run(1.3);
      expect(director.prompt?.id).toBe('oda_ride_start');
      input.interact = true;
      run(DT);
      input.interact = false;
      run(2);
      expect(travel!.pose('oda')!.pos.distanceTo(player.pos)).toBeLessThan(6);
      player.toggleBoard();
      run(2 * DT);
      input.move.y = 1;

      let samples = 0, together = 0, maxStep = 0;
      let seconds = 0, odaLanded = Infinity, playerLanded = Infinity;
      const previous = travel!.pose('oda')!.pos.clone();
      run(16, () => {
        seconds += DT;
        if (lane === 'orchard_underpass' && player.pos.x > -196 && player.pos.x < -174) rig.pitch = -0.65;
        const pose = travel!.pose('oda')!;
        maxStep = Math.max(maxStep, pose.pos.distanceTo(previous));
        previous.copy(pose.pos);
        if (player.currentRiver === lane && player.pos.x > -187 && player.pos.x < -125) {
          samples++;
          const lead = pose.pos.x - player.pos.x;
          if (pose.motion === 'board' && lead > 0.55 && lead < 7.5 && pose.pos.distanceTo(player.pos) < 9) together++;
        }
        if (oda!.state.phase === 'landed') odaLanded = Math.min(odaLanded, seconds);
        if (player.platform?.id === 'kitewick_deck') playerLanded = Math.min(playerLanded, seconds);
        return Number.isFinite(odaLanded + playerLanded);
      });
      expect(samples, player.pos.toArray().join(', ')).toBeGreaterThan(90);
      expect(together / samples).toBeGreaterThan(0.7);
      expect(maxStep).toBeLessThan(29 * DT);
      expect(Math.abs(odaLanded - playerLanded)).toBeLessThan(0.7);
      expect(rpg.flag(repeat ? 'oda_repeat_ride' : 'oda_last_ride')).toBe(1);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it.each(['orchard_overpass', 'orchard_underpass'] as const)('repeats Oda’s physical %s ride after the story', async (laneId) => {
    const { flows, sites, player, rpg, director, input, rig, run, oda, travel, zone } = await rescueWorld(true);
    const rides: { repeat: boolean; sideEndings: string[] }[] = [];
    const off = bus.on('odaRideFinished', (event) => rides.push(event));
    try {
      for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
      expect(rpg.quests.accept('sq_chimes')).toBe(true);
      rpg.dev.completeQuest('sq_chimes');
      expect(rpg.flag('ora_chimes_arranged')).toBe(1);
      const marks = rpg.marks;
      const kite = sites.interactable('oda_ride_start')!;
      player.resetRide(kite.pos, 0);
      run(0.2);
      expect(director.prompt?.id).toBe(kite.id);
      input.interact = true;
      run(DT);
      input.interact = false;
      expect(rpg.flag('oda_repeat_ride')).toBe(0);

      const first = flows.river(laneId)!;
      const bridge = zone.ways.ways.find(way => way.from.place === 'westgate' && way.to.place === 'orchard1')!;
      const offBridge = bridge.to.pos.clone().add(new Vector3(2.4, 0, 0));
      for (const point of [...bridge.path, offBridge, zone.orchardRun.start]) {
        for (let i = 0; i < 32 && Math.hypot(player.pos.x - point.x, player.pos.z - point.z) > 0.72; i++) {
          rig.yaw = Math.atan2(point.x - player.pos.x, point.z - player.pos.z);
          input.move.y = 0.77;
          run(0.17);
        }
      }
      input.move.y = 0;
      expect(player.pos.distanceTo(zone.orchardRun.start), player.pos.toArray().join(',')).toBeLessThan(2.4);
      const aim = first.curve.getTangentAt(0);
      rig.yaw = Math.atan2(aim.x, aim.z);
      rig.pitch = laneId === 'orchard_underpass' ? -0.65 : -0.12;
      player.toggleBoard();
      input.move.y = 0.65;
      run(0.68);
      input.move.y = 0;
      let rodeWithOda = false;
      run(15, () => {
        const pose = travel!.pose('oda');
        if (pose?.motion === 'board' && pose.pos.distanceTo(player.pos) < 15) rodeWithOda = true;
        return rides.length > 0;
      });
      expect(rodeWithOda, `Oda ${travel!.pose('oda')?.pos.toArray()}, player ${player.pos.toArray()}`).toBe(true);
      expect(rides).toEqual([{ repeat: true, sideEndings: ['ora_chimes_arranged'] }]);
      expect(rpg.flag('oda_repeat_ride')).toBe(1);
      expect(rpg.inventory.count('hawk_gilded')).toBe(1);
      expect(rpg.marks).toBe(marks);
      run(3.5);
      expect(oda!.state.phase).toBe('landed');
      expect(travel!.pose('oda')?.motion).toBe('idle');
      expect(rides).toHaveLength(1);
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);
});

describe('Route rewards', () => {
  it('practices Gust on Ilse’s moving deck with the stronger weapons already equipped', async () => {
    const { zone, sites, physics, player, rpg, director, input, run } = await rescueWorld();
    const gusts: Vector3[] = [];
    const off = bus.on('ilseGustLesson', ({ at }) => gusts.push(at));
    try {
      for (const id of MAIN_QUEST_IDS.slice(0, 3)) rpg.dev.completeQuest(id);
      rpg.dev.completeStep('mq04');
      rpg.dev.setLevel(5);
      rpg.dev.give('fan_lantern');
      rpg.dev.give('xbow_dock');
      expect(rpg.equip('fan_lantern').ok).toBe(true);
      expect(rpg.equipped.ranged?.itemId).toBe('xbow_dock');
      rpg.dialog.open('ilse');
      rpg.dialog.close();
      expect(rpg.unlocked('gust')).toBe(true);
      expect(rpg.has('fan_gale')).toBe(true);
      expect(rpg.equipped.melee?.itemId).toBe('fan_lantern');
      expect(rpg.trackedQuest?.stepTitle).toBe("The dockmaster's gift");

      zone.kitewick!.restore({ phase: 'berth' });
      run(0.5);
      const mark = sites.pos('ilse_gust_mark')!;
      const ribbon = sites.pos('ilse_gust_ribbon')!;
      expect(physics.isOpenGround(mark)).toBe(true);
      const aim = Math.atan2(ribbon.x - mark.x, ribbon.z - mark.z);
      const gust = () => {
        input.skill = true;
        run(DT);
        input.skill = false;
        run(0.8);
      };
      player.resetRide(mark, aim + Math.PI);
      run(0.4);
      expect(director.prompt?.id).toBe('ilse_gust_mark');
      gust();
      expect(gusts).toHaveLength(0);
      run(3.8);
      player.resetRide(mark, aim);
      run(0.3);
      gust();
      expect(gusts).toHaveLength(1);
      expect(gusts[0].distanceTo(ribbon)).toBeLessThan(0.8);
      expect(rpg.flag('ilse_gust_practiced')).toBe(1);

      rpg.dialog.open('corwin');
      expect(rpg.has('xbow_bellows')).toBe(true);
      expect(rpg.equipped.ranged?.itemId).toBe('xbow_dock');
      expect(rpg.trackedQuest?.stepTitle).toBe('Target practice');
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('rides the Keel Chime lift through all three wet floors and walks out above Anchorhold', async () => {
    const { sites, physics, player, rpg, director, input, rig, run } = await rescueWorld();
    const cage = sites.get('rootvault_lift_car')!;
    const gangway = sites.pos('rootvault_lift_gangway')!;
    const exit = sites.pos('rootvault_lift_exit')!;
    try {
      for (const id of MAIN_QUEST_IDS.slice(0, 5)) rpg.dev.completeQuest(id);
      player.resetRide(cage.pos.clone().add(new Vector3(0, 0.15, 0)), 0);
      run(0.35);
      expect(rpg.flag('rootvault_lift_open')).toBe(1);
      expect(director.prompt?.id).toBe('rootvault_lift');
      expect(player.platform?.id).toBe('rootvault_lift_car');
      const startY = player.pos.y;
      input.interact = true;
      run(DT);
      input.interact = false;
      run(5);
      expect(player.pos.y).toBeGreaterThan(startY + 25);
      expect(player.pos.y).toBeLessThan(startY + 90);

      let foul = false;
      run(13, () => {
        if (physics.embeddedSpot(player.pos) || player.platform !== cage.platform) foul = true;
        return Math.abs(cage.pos.y - gangway.y) < 0.01;
      });
      expect(foul).toBe(false);
      expect(cage.pos.y).toBeCloseTo(gangway.y, 1);
      expect(player.platform?.id).toBe('rootvault_lift_car');
      rig.yaw = Math.atan2(exit.x - player.pos.x, exit.z - player.pos.z);
      input.move.y = 1;
      run(3, () => player.grounded && !player.platform && player.pos.distanceTo(exit) < 3);
      expect(player.grounded).toBe(true);
      expect(player.platform).toBeNull();
      expect(player.pos.distanceTo(exit)).toBeLessThan(3);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('listens quietly at the real Mossback shrine while his deck carries the player', async () => {
    const { sites, player, rpg, director, input, run } = await rescueWorld();
    const spot = sites.pos('mossback_listen')!;
    try {
      expect(director.startHappening('mossback_song')).toBe(true);
      player.resetRide(spot, 0);
      run(0.55);
      expect(player.platform?.id).toBe(sites.get('mossback_listen')?.platform?.id);
      expect(director.prompt?.id).toBe('mossback_listen');
      expect(rpg.flag('mossback_song_heard')).toBe(0);
      input.interact = true;
      run(DT);
      input.interact = false;
      run(2.2);
      expect(rpg.flag('mossback_song_heard')).toBe(1);
      expect(rpg.happenings.isActive('mossback_song')).toBe(false);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('answers Mossback through Suli’s leeward pipe with the equipped fan', async () => {
    const { zone, sites, physics, player, rpg, director, input, rig, run } = await rescueWorld();
    const heard: boolean[] = [];
    const off = bus.on('mossbackSongHeard', ({ answered }) => heard.push(answered));
    try {
      for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
      rpg.core.unlock('gust');
      rpg.dev.give('fan_gale');
      expect(rpg.equip('fan_gale').ok).toBe(true);
      expect(rpg.crew.select('song')).toBe(true);
      const town = zone.kitewick!;
      town.restore({ phase: 'berth', voyage: 'song' });
      const pipe = sites.pos('crew_song_pipe')!;
      const feet = pipe.clone().add(new Vector3(0, 0, 1.8));
      const y = physics.groundY(feet.x, feet.z, feet.y + 1.5, 4);
      expect(y).not.toBeNull();
      feet.y = y! + 0.05;
      player.resetRide(feet, Math.PI);
      run(0.3);
      expect(director.prompt?.id).toBe('crew_song_pipe');
      input.interact = true;
      run(DT);
      input.interact = false;
      run(0.4);
      expect(rpg.crewVoyageReady).toBe(false);
      expect(heard).toHaveLength(0);
      input.skill = true;
      rig.yaw = Math.PI;
      run(DT);
      input.skill = false;
      run(0.7);
      expect(heard).toEqual([true]);
      expect(rpg.crewVoyageReady).toBe(true);
      expect(rpg.flag('crew_song_answered')).toBe(1);
      expect(rpg.flag('mossback_song_heard')).toBe(1);
      expect(town.sailHome()).toBe(true);
      run(39, () => town.state.phase === 'moored');
      expect(rpg.flag('crew_home:song_answered')).toBe(1);
      expect(rpg.flag('crew_song_answered')).toBe(0);
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('boards Bartleby’s shop on foot and travels with the same trader to the other island', async () => {
    const { sites, physics, world, player, rpg, director, input, rig, run } = await rescueWorld();
    const home = sites.pos('merchant_berth_kitewick')!;
    const windy = sites.pos('merchant_berth_windfall')!;
    const berth = sites.pos('merchant_current_berth')!;
    const lip = sites.pos('merchant_basket_lip')!;
    const bart = sites.interactable('bartleby')!;
    const beats: string[] = [];
    const off = bus.on('merchantVoyage', (state) => beats.push(`${state.phase}:${state.berth}`));
    try {
      player.resetRide(home, 0);
      rpg.dev.addMarks(120);
      expect(director.startHappening('merchant_balloon')).toBe(true);
      run(10);
      expect(berth.distanceTo(home)).toBeLessThan(0.01);
      rig.yaw = Math.atan2(lip.x - player.pos.x, lip.z - player.pos.z);
      input.move.y = 1;
      run(2, () => player.platform?.id === 'merchant_balloon');
      expect(player.platform?.id, `at ${player.pos.toArray()}, lip ${lip.toArray()}`).toBe('merchant_balloon');
      input.move.y = 0;
      expect(sites.get('merchant_balloon')?.anchor).toBe(bart.anchor);
      const customer = bart.anchor!.localToWorld(new Vector3(0, 0.1, 1.25));
      player.resetRide(customer, Math.PI);
      run(0.35);
      expect(director.prompt?.id).toBe('bartleby');
      input.interact = true;
      run(DT);
      input.interact = false;
      expect(rpg.dialog.current?.npcId).toBe('bartleby');
      expect(rpg.happenings.active.find((event) => event.id === 'merchant_balloon')?.have).toBe(1);
      rpg.dialog.close();
      expect(rpg.shop.buy('balloon', 'tonic_major').ok).toBe(true);
      let releasedAt: string | null = null;
      run(69, () => {
        if (!player.platform && !releasedAt) {
          const p = player.pos;
          const islands = world.islands.filter((isl) => isl.r01(p.x - isl.def.x, p.z - isl.def.z) < 1.3)
            .map((isl) => `${isl.def.id}@${isl.topY(p.x, p.z)}`);
          releasedAt = `${p.toArray().map((n) => n.toFixed(1)).join(', ')} ${islands.join(', ')} ${physics.spotProblem(p)}`;
        }
        return false;
      });
      expect(berth.distanceTo(windy)).toBeLessThan(0.01);
      expect(player.platform?.id, `${beats.join(', ')} · first release ${releasedAt} · player ${player.pos.toArray()} · lip ${lip.toArray()}`).toBe('merchant_balloon');
      expect(player.pos.distanceTo(windy)).toBeLessThan(8);
      expect(bart.pos.distanceTo(windy)).toBeLessThan(9);
      expect(sites.interactables.filter((site) => site.id === 'bartleby')).toEqual([bart]);
      run(66);
      expect(berth.distanceTo(home)).toBeLessThan(0.01);
      expect(player.platform?.id).toBe('merchant_balloon');
      expect(player.pos.distanceTo(home)).toBeLessThan(8);
      rpg.happenings.stop('merchant_balloon');
      run(3);
      expect(player.platform?.id).toBe('merchant_balloon');
      expect(rpg.shop.view('balloon')?.open).toBe(false);
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('shows a Starfall rendezvous at the actual road and catches shards during a real board crossing', async () => {
    const { zone, sites, flows, player, rpg, director, input, run } = await rescueWorld();
    const road = flows.river('kite_run')!;
    const mouth = road.pts[0];
    const forward = road.curve.getTangentAt(0);
    try {
      player.resetRide(mouth, Math.atan2(forward.x, forward.z));
      expect(director.startHappening('starfall')).toBe(true);
      expect(rpg.reach.calls.find((call) => call.id === 'starfall')?.site).toBe('starfall_road_mouth');
      expect(sites.pos('starfall_road_mouth')?.distanceTo(mouth)).toBeLessThan(0.05);
      expect(director.shards.filter((shard) => shard.active && !shard.landed)).toHaveLength(12);
      const marks = rpg.marks;
      run(2.5);
      player.toggleBoard();
      input.move.y = 0.7;
      run(0.45);
      input.move.y = 0;
      run(10);
      expect(rpg.flag('starfall_glass'), `flight ended at ${player.pos.toArray()}`).toBeGreaterThanOrEqual(3);
      expect(rpg.inventory.count('windglass')).toBe(rpg.flag('starfall_glass'));
      if (rpg.happenings.isActive('starfall')) rpg.happenings.stop('starfall');
      expect(rpg.marks).toBeGreaterThan(marks);
      expect(director.shards.every((shard) => !shard.active)).toBe(true);
      expect(rpg.reach.calls.find((call) => call.id === 'starfall')?.active).toBe(false);
      expect(zone.ways.ways.find(({ id }) => id === 'kite_run')?.open()).toBe(true);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('fills Corwin’s order in the Highmeadow return wind and carries it home', async () => {
    const { zone, sites, flows, player, rpg, director, input, rig, run } = await rescueWorld();
    const town = zone.kitewick!;
    const road = flows.river(SALVAGE_RETURN_WIND)!;
    try {
      for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
      expect(rpg.crew.select('salvage')).toBe(true);
      town.restore({ phase: 'berth', voyage: 'salvage' });
      expect(rpg.crew.ashore).toBe(true);
      const mouth = road.pts[0];
      const forward = road.curve.getTangentAt(0);
      player.resetRide(mouth, Math.atan2(forward.x, forward.z));
      const glass = rpg.inventory.count('windglass');
      run(2.1);
      expect(rpg.crewVoyageReady).toBe(false);
      expect(rpg.happenings.isActive('starfall')).toBe(true);
      expect(sites.pos('starfall_road_mouth')?.distanceTo(mouth)).toBeLessThan(0.05);

      player.toggleBoard();
      input.move.y = 0.72;
      run(0.42);
      input.move.y = 0;
      run(9, () => player.platform?.id === 'kitewick_deck');
      expect(player.platform?.id, `at ${player.pos.toArray()}`).toBe('kitewick_deck');
      expect(rpg.crewVoyageReady).toBe(true);
      expect(rpg.flag('crew_salvage_air_catches')).toBe(2);
      expect(rpg.inventory.count('windglass') - glass).toBe(rpg.flag('starfall_glass'));
      player.toggleBoard();
      run(0.35);
      const helm = sites.pos('kitewick_helm')!;
      for (let n = 0; n < 40 && director.prompt?.id !== 'kitewick_helm'; n++) {
        rig.yaw = Math.atan2(helm.x - player.pos.x, helm.z - player.pos.z);
        input.move.y = 0.7;
        run(0.16);
      }
      input.move.y = 0;
      expect(director.prompt?.id, `at ${player.pos.toArray()}, helm ${helm.toArray()}`).toBe('kitewick_helm');
      input.interact = true;
      run(DT);
      input.interact = false;
      expect(town.state.phase).toBe('returning');
      run(37, () => town.state.phase === 'moored');
      expect(town.state.phase).toBe('moored');
      expect(rpg.crewVoyage).toBeNull();
      expect(rpg.flag('crew_home:salvage_aloft')).toBe(1);
      expect(rpg.flag('crew_home:salvage')).toBe(1);
      expect(rpg.flag('crew_salvage_air_catches')).toBe(0);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it.each([
    ['fenn_lantern_shortcut', 'fenn_lantern_run', 'sunnock'],
    ['quill_passage_open', 'quill_smugglers_passage', 'sunken_belfry'],
    ['hesk_home_light', 'hesk_high_home', 'kitewick'],
  ])('lands with the real board on the route opened by %s', async (flag, id, island) => {
    const { flows, world, player, rpg, director, input, run } = await rescueWorld();
    const wind = flows.river(id)!;
    const touched: string[] = [];
    const off = bus.on('playerFlow', (event) => {
      if (event.enter) touched.push(event.id);
    });
    try {
      expect(wind.active).toBe(false);
      rpg.flagEvent(flag);
      if (flag === 'hesk_home_light') {
        run(0.1);
        expect(wind.active).toBe(false);
        for (const quest of MAIN_QUEST_IDS.slice(0, 9)) rpg.dev.completeQuest(quest);
      }
      run(0.1);
      expect(wind.active).toBe(true);
      const mouth = wind.curve.getPointAt(0);
      const bearing = wind.curve.getTangentAt(0);
      player.resetRide(mouth, Math.atan2(bearing.x, bearing.z));
      player.toggleBoard();
      input.move.y = 0.6;
      run(0.42);
      input.move.y = 0;
      const arrival = wind.curve.getPointAt(1);
      run(wind.length / wind.speed * 2 + 2, () => player.pos.distanceToSquared(arrival) < 6 ** 2);
      expect(touched).toContain(id);
      if (player.mode === 'board') player.toggleBoard();
      run(1.6);
      expect(player.grounded, `at ${player.pos.toArray()}`).toBe(true);
      expect(world.byId.get(island)?.r01(player.pos.x - world.byId.get(island)!.def.x, player.pos.z - world.byId.get(island)!.def.z)).toBeLessThan(1);
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('climbs from the signal crow to the high road on foot, then flies home', async () => {
    const { flows, zone, player, rpg, director, input, rig, run } = await rescueWorld();
    try {
      for (const quest of MAIN_QUEST_IDS.slice(0, 9)) rpg.dev.completeQuest(quest);
      rpg.flagEvent('hesk_home_light');
      const wind = flows.river('hesk_high_home')!;
      const mouth = wind.curve.getPointAt(0);
      const axis = new Vector3(13, 0, -7).normalize();
      const foot = zone.pt('crows_perch', 0, 0, .775).addScaledVector(axis, 3.14);
      player.resetRide(foot, Math.atan2(axis.x, axis.z));
      run(.66);
      expect(player.grounded).toBe(true);
      input.move.y = .84;
      run(4.4, () => player.pos.distanceToSquared(mouth) < 1.38 ** 2);
      expect(player.pos.distanceTo(mouth), 'at '+player.pos.toArray()).toBeLessThan(1.38);
      expect(player.grounded).toBe(true);
      const bearing = wind.curve.getTangentAt(0);
      rig.yaw = Math.atan2(bearing.x,bearing.z);
      player.toggleBoard();
      run(.4);
      expect(player.currentRiver).toBe('hesk_high_home');
      input.move.y = 0;
      const arrival = wind.curve.getPointAt(1);
      run(wind.length / wind.speed * 2 + 2, () => player.pos.distanceToSquared(arrival) < 6 ** 2);
      expect(player.pos.distanceTo(arrival)).toBeLessThan(6);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('catches a real fall on Nan’s restored net and hoists the player onto Fisher’s Cove', async () => {
    const { sites, player, rpg, director, input, run } = await rescueWorld();
    try {
      const net = sites.pos('nan_landing_net')!;
      rpg.flagEvent('nan_nets_rehung');
      run(0.1);
      // Check headroom at the shoreward lip as well as the hoist.
      for (const x of [-3, 3, 0]) for (const z of [-1.68, 1.68, 0]) {
        player.resetRide(net.clone().add(new Vector3(x, 7, z)), 0);
        run(1.2);
        expect(player.platform?.id, 'at ' + player.pos.toArray()).toBe('nan_net_platform');
      }
      expect(director.prompt?.id).toBe('nan_net_hoist');
      input.interact = true;
      run(DT);
      input.interact = false;
      run(2.4);
      expect(player.grounded).toBe(true);
      expect(player.pos.distanceTo(sites.pos('fisher_cove')!)).toBeLessThan(24);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('opens the shepherd’s cache when Butterhorn’s live charge hits the fence', async () => {
    const { sites, physics, combat, player, rpg, director, input, run } = await rescueWorld();
    try {
      rpg.dev.setLevel(7);
      const fence = sites.pos('butterhorn_fence')!;
      const cache = sites.pos('butterhorn_cache')!;
      const start = fence.clone().add(new Vector3(0, 0, -7.5));
      start.y = physics.groundY(start.x, start.z, fence.y + 8, 18)!;
      player.resetRide(cache.clone().add(new Vector3(0, 0, 1.8)), Math.PI);
      run(0.3);
      expect(director.prompt?.id).not.toBe('butterhorn_cache');
      expect(physics.isOpenGround(fence)).toBe(false);
      const horn = combat.spawnOne('elite_butterhorn', start, 4, { engaged: true });
      expect(horn).toBeDefined();
      run(18, () => !!rpg.flag('butterhorn_fence_broken'));
      expect(rpg.flag('butterhorn_fence_broken'), `ram at ${horn?.pos.toArray()} · ${horn?.state}`).toBe(1);
      expect(physics.isOpenGround(fence)).toBe(true);
      player.resetRide(cache, Math.PI);
      run(0.3);
      expect(director.prompt?.id).toBe('butterhorn_cache');
      input.interact = true;
      run(DT);
      input.interact = false;
      expect(rpg.flag('butterhorn_cache_open')).toBe(1);
      expect(rpg.loot.snapshot().items.some((item) => item.itemId === 'goat_horn') || rpg.inventory.count('goat_horn') > 0).toBe(true);
      expect(director.save()).toBe(true);
      expect(director.load()).toBe(true);
      expect(rpg.flag('butterhorn_cache_open')).toBe(1);
      expect(rpg.inventory.count('goat_horn')).toBe(2);
    } finally {
      director.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);
});
