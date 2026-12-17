import { describe, expect, it } from 'vitest';
import { ReachTravel } from '../../src/game/director/reachTravel';
import { BRISA_CREW_POST, RESIDENT_WORKERS } from '../../src/game/director/reachWork';
import { KITE_RUN_ARRIVAL } from '../../src/game/data/journey';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { FERRY_SALVAGE } from '../../src/game/rpg/ferry';
import { bindStandIn, buildRealWorld } from '../world/harness';

const WORLD_TEST_TIMEOUT = 20_000;

describe('Reach rendezvous use the real residents and their live talk points', () => {
  it('moves ten named residents between reachable posts during a five-minute working day', async () => {
    const world = await buildRealWorld();
    const { rpg, run, director } = bindStandIn(world);
    const travel = new ReachTravel(rpg, world.sites, world.physics);
    const homes = new Map(RESIDENT_WORKERS.map((id) => [id, world.sites.interactable(id)!.pos.clone()]));
    const decorated = new Set<string>();
    const moved = new Set<string>();
    const blocked = new Set<string>();
    let samples = 0;
    try {
      rpg.dev.completeQuest('mq01');
      rpg.dev.completeStep('mq02');
      expect(rpg.chooseBoardPatch('courier')).toBe(true);
      run(300, () => {
        travel.update(1 / 60);
        if (++samples % 12 !== 0) return;
        for (const id of RESIDENT_WORKERS) {
          const pose = travel.pose(id)!;
          const talk = world.sites.interactable(id)!;
          if (pose.job === 'inspection') {
            if (world.physics.isOpenGround(pose.pos) && talk.canUse?.()) {
              if (pose.pos.distanceTo(homes.get(id)!) >= 1.8) decorated.add(id);
            } else blocked.add(`${id}: work post`);
          }
          if (pose.motion === 'walk') {
            moved.add(id);
            if (!world.physics.isOpenGround(pose.pos) || !talk.canUse?.()) blocked.add(`${id}: work path`);
          }
        }
      });
      expect([...blocked]).toEqual([]);
      expect([...moved].sort()).toEqual([...RESIDENT_WORKERS].sort());
      expect([...decorated].sort()).toEqual([...RESIDENT_WORKERS].sort());
      for (const id of RESIDENT_WORKERS) {
        expect(world.sites.interactables.filter((it) => it.id === id)).toHaveLength(1);
        expect(world.sites.interactable(id)!.pos.distanceTo(homes.get(id)!)).toBeLessThan(0.1);
      }
    } finally {
      director!.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('takes Brisa into the moving launch watch and keeps the crew’s real work stations reachable', async () => {
    const world = await buildRealWorld();
    const { rpg, run, director } = bindStandIn(world);
    const town = world.zone.kitewick!;
    const travel = new ReachTravel(rpg, world.sites, world.physics);
    const brisa = world.sites.interactable('brisa')!;
    const embedded: string[] = [];
    const seen = new Set<string>();
    try {
      for (const id of MAIN_QUEST_IDS.slice(0, 7)) rpg.dev.completeQuest(id);
      expect(rpg.quests.isActive('mq08')).toBe(true);
      expect(town.launch('passenger')).toBe(true);
      let frames = 0;
      run(39, () => {
        travel.update(1 / 60, town.state.phase);
        if (++frames % 12 !== 0) return;
        if (travel.pose('brisa')!.motion === 'board' && world.physics.embeddedSpot(brisa.pos) && embedded.length < 8) {
          embedded.push(brisa.pos.toArray().map((n) => n.toFixed(1)).join(','));
        }
        for (const id of ['maren', 'tam', 'ilse', 'wick', 'corwin', 'brisa']) {
          const pose = travel.pose(id)!;
          const talk = world.sites.interactable(id)!;
          if (pose.job === 'launch' && talk.canUse?.() && world.physics.isOpenGround(talk.pos)) seen.add(id);
        }
      });
      expect(embedded).toEqual([]);
      expect([...seen].sort()).toEqual(['brisa', 'corwin', 'ilse', 'maren', 'tam', 'wick']);
      expect(town.state.phase).toBe('berth');
      expect(brisa.pos.distanceTo(world.sites.pos(BRISA_CREW_POST)!)).toBeLessThan(1.8);
      expect(world.sites.interactable('corwin')?.anchor).toBeNull();
    } finally {
      director!.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it.each(['saved', 'repaired'])('hands one %s roll from Corwin to Ilse, Tam and the departing Brisa', async (outcome) => {
    const world = await buildRealWorld();
    const { rpg, run, director } = bindStandIn(world);
    const town = world.zone.kitewick!;
    const travel = new ReachTravel(rpg, world.sites, world.physics);
    const stages = new Set<string>();
    const hands = new Set<string>();
    const blocked = new Set<string>();
    let frames = 0;
    let resumed = false;
    try {
      for (const id of MAIN_QUEST_IDS.slice(0, 3)) rpg.dev.completeQuest(id);
      rpg.ferry.warn();
      rpg.ferry.finish(outcome === 'saved');
      if (outcome === 'repaired') {
        for (const parcel of FERRY_SALVAGE) expect(rpg.ferry.salvage(parcel)).toBe(true);
        expect(rpg.ferry.deliver()).toBe(true);
      }
      run(130, () => {
        travel.update(1 / 60, town.state.phase);
        if (++frames % 12 !== 0) return;
        const cloth = travel.sailcloth;
        if (!cloth) return;
        stages.add(cloth.action);
        const holder = travel.pose(cloth.holder)!;
        hands.add(cloth.holder);
        if (cloth.receiver && cloth.transfer > 0.3) expect(holder.pos.distanceTo(travel.pose(cloth.receiver)!.pos)).toBeLessThan(2.15);
        const collision = holder.motion === 'walk' ? !world.physics.isOpenGround(holder.pos)
          : holder.motion === 'board' && world.physics.embeddedSpot(holder.pos);
        if (collision) {
          const where = holder.pos.toArray().map((n) => n.toFixed(1)).join(',');
          if (blocked.size < 8) blocked.add(`${cloth.action}/${cloth.holder} at ${where}`);
        }
        if (cloth.action === 'carry_to_bench' && !resumed) {
          expect(director!.save()).toBe(true);
          expect(director!.load()).toBe(true);
          expect(rpg.flag('ferry_shipment_step')).toBe(3);
          resumed = true;
        }
      });
      expect([...blocked]).toEqual([]);
      const at = ['ilse', 'tam', 'brisa'].map((id) => {
        const pose = travel.pose(id)!;
        return [id, pose.job, pose.motion, town.node.worldToLocal(pose.pos.clone()).toArray().map((value) => value.toFixed(2))];
      });
      expect([...stages], JSON.stringify(at)).toEqual(['unload', 'cut', 'carry_to_bench', 'fit', 'pass_to_brisa', 'deliver']);
      expect([...hands]).toEqual(['corwin', 'ilse', 'tam', 'brisa']);
      expect(resumed).toBe(true);
      expect(rpg.flag('ferry_shipment_step')).toBe(7);
      expect(travel.sailcloth).toBeNull();
      run(1, () => travel.update(1 / 60, town.state.phase));
      expect(rpg.flag('ferry_shipment_step')).toBe(7);
    } finally {
      director!.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('takes the actual first delivery to Windfall and meets the player at Pim’s after the call closes', async () => {
    const world = await buildRealWorld();
    const { rpg, run, director, player } = bindStandIn(world);
    const roads = world.zone.windRoads;
    const travel = new ReachTravel(rpg, world.sites, world.physics, roads);
    const brisa = world.sites.interactable('brisa')!;
    const lookout = world.sites.pos('windfall_lookout')!;
    try {
      rpg.dev.completeQuest('mq01');
      for (let i = 0; i < 4; i++) rpg.dev.completeStep('mq02');
      expect(rpg.reach.reply('first_road', 'go_ahead')).toBe(true);
      const lane = roads.definitions.get('practice')!.lanes[0];
      roads.restore([{ id: 'practice', mode: 'branch', lane: lane.id, points: lane.points.map((p) => p.toArray()) }]);
      expect(roads.get('practice')).toBeDefined();
      rpg.flagEvent('first_road_drawn');
      const arrival = world.sites.pos(KITE_RUN_ARRIVAL)!;
      player.teleport(arrival);
      run(0.3);
      expect(director!.waypoint?.target?.distanceTo(arrival)).toBeLessThan(0.01);
      expect(director!.waypoint?.wayId).toBeNull();
      const ride = roads.send('practice')!;
      const tick = () => travel.update(1 / 60);
      run(2, tick);
      expect(travel.ownsRide(ride)).toBe(true);
      expect(brisa.pos.distanceTo(ride.pos)).toBeLessThan(0.85);
      expect(brisa.canUse?.()).toBe(false);
      const mouth = world.sites.pos('hint_updraft_ridden')!;
      const top = world.sites.pos('windfall_updraft_top')!;
      let lifted = false;
      const clipped: number[][] = [];
      run(14, () => {
        tick();
        if (!ride.arrived || travel.pose('brisa')?.motion !== 'board') return;
        if (Math.hypot(brisa.pos.x - mouth.x, brisa.pos.z - mouth.z) < 2 && brisa.pos.y > top.y - 4) lifted = true;
        if (world.physics.embeddedSpot(brisa.pos)) clipped.push(brisa.pos.toArray());
      });
      expect(lifted).toBe(true);
      expect(clipped).toEqual([]);
      expect(rpg.flag('first_road_passenger')).toBe(1);
      expect(rpg.reach.calls.find((call) => call.id === 'first_road')?.active).toBe(false);
      expect(rpg.quests.isActive('mq03')).toBe(true);
      expect(brisa.pos.distanceTo(lookout)).toBeLessThan(4);
      expect(brisa.canUse?.()).toBe(true);
      expect(world.physics.isOpenGround(brisa.pos)).toBe(true);
      expect(brisa.pos.distanceTo(world.sites.interactable('pim')!.pos)).toBeGreaterThan(1.8);
      const lookoutStep = rpg.quests.progress('mq03')?.step;
      expect(rpg.dialog.open('brisa')?.lines[0]).toContain('I’ll fly it again.');
      expect(rpg.flag('brisa_first_road_thanks')).toBe(1);
      expect(rpg.quests.progress('mq03')?.step).toBe(lookoutStep);
      rpg.dialog.close();
      expect(rpg.dialog.open('brisa')?.lines[0]).not.toContain('I’ll fly it again.');
      rpg.dialog.close();
      run(5, tick);
      expect(brisa.pos.distanceTo(lookout)).toBeLessThan(4);
      const landed = brisa.pos.clone();
      expect(director!.save()).toBe(true);
      expect(director!.load()).toBe(true);
      run(0.2, tick);
      expect(brisa.pos.distanceTo(landed)).toBeLessThan(0.01);
      expect(brisa.canUse?.()).toBe(true);
      rpg.dev.completeStep('mq03');
      rpg.dialog.open('pim');
      run(5, tick);
      expect(brisa.pos.distanceTo(landed)).toBeLessThan(0.01);
      rpg.dialog.close();
      run(2, tick);
      expect(brisa.pos.distanceTo(landed)).toBeLessThan(0.01);
    } finally {
      director!.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('flies Brisa to the pennant, keeps her Eastgate quest reachable, and clears an expired invitation', async () => {
    const world = await buildRealWorld();
    const { rpg, run, director } = bindStandIn(world);
    const travel = new ReachTravel(rpg, world.sites, world.physics);
    const brisa = world.sites.interactable('brisa')!;
    const home = brisa.pos.clone();
    const pennant = world.sites.pos('kite_run_pennant')!;
    const obstructions: string[] = [];
    const tick = () => {
      travel.update(1 / 60);
      const pose = travel.pose('brisa')!;
      if (pose.motion === 'board' && world.physics.embeddedSpot(pose.pos) && obstructions.length < 5) {
        obstructions.push(pose.pos.toArray().map((coordinate) => coordinate.toFixed(1)).join(', '));
      }
    };
    try {
      expect(rpg.reach.post('first_road')).toBe(true);
      expect(rpg.reach.reply('first_road', 'meet')).toBe(true);
      run(2.5, tick);
      expect(travel.pose('brisa')?.motion).toBe('board');
      expect(brisa.canUse?.()).toBe(false);
      expect(brisa.pos.distanceTo(travel.pose('brisa')!.pos)).toBeLessThan(0.05);
      expect(brisa.pos.distanceTo(home)).toBeGreaterThan(10);
      run(20, tick);
      expect(travel.pose('brisa')?.motion).toBe('idle');
      expect(brisa.canUse?.()).toBe(true);
      expect(brisa.pos.distanceTo(pennant)).toBeLessThan(4);
      expect(world.physics.isOpenGround(brisa.pos)).toBe(true);
      expect(world.sites.interactables.filter(({ id }) => id === 'brisa')).toEqual([brisa]);

      rpg.reach.update(100);
      run(22, tick);
      expect(brisa.pos.distanceTo(home)).toBeLessThan(0.1);

      rpg.flagEvent('first_road_drawn');
      expect(rpg.reach.post('first_road')).toBe(true);
      expect(rpg.reach.reply('first_road', 'go_ahead')).toBe(true);
      const lookout = world.sites.pos('windfall_lookout')!;
      let reachedLookout = false;
      run(32, () => {
        tick();
        if (brisa.canUse?.() && brisa.pos.distanceTo(lookout) < 4) reachedLookout = true;
      });
      expect(reachedLookout).toBe(true);
      rpg.reach.update(100);
      run(22, tick);
      expect(brisa.pos.distanceTo(home)).toBeLessThan(0.1);
      expect(obstructions).toEqual([]);

      rpg.dev.completeQuest('mq01');
      rpg.dev.completeQuest('mq02');
      rpg.dev.setLevel(5);
      expect(rpg.quests.accept('sq_courier')).toBe(true);
      rpg.reach.post('first_road');
      rpg.reach.reply('first_road', 'meet');
      run(5, tick);
      expect(brisa.pos.distanceTo(home)).toBeLessThan(0.1);
      expect(brisa.canUse?.()).toBe(true);
    } finally {
      director!.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);

  it('pauses a walking Suli in Mossback’s frame while talking, with the same interactable', async () => {
    const world = await buildRealWorld();
    const { rpg, run, director } = bindStandIn(world);
    const travel = new ReachTravel(rpg, world.sites, world.physics);
    const suli = world.sites.interactable('suli')!;
    const anchor = suli.anchor!;
    const tick = () => travel.update(1 / 60);
    try {
      rpg.happenings.start('mossback_song');
      expect(rpg.reach.reply('mossback_song', 'meet')).toBe(true);
      run(0.25, tick);
      expect(travel.pose('suli')?.motion).toBe('walk');
      const paused = anchor.worldToLocal(suli.pos.clone());
      rpg.dialog.open('suli');
      run(2, tick);
      expect(anchor.worldToLocal(suli.pos.clone()).distanceTo(paused)).toBeLessThan(0.8);
      expect(suli.canUse?.()).toBe(true);
      rpg.dialog.close();
      run(4, tick);
      expect(suli.pos.distanceTo(world.sites.pos('mossback_listen')!)).toBeLessThan(3);
      expect(world.physics.isOpenGround(suli.pos)).toBe(true);
      expect(travel.pose('suli')?.motion).toBe('idle');
    } finally {
      director!.dispose();
      rpg.dispose();
    }
  }, WORLD_TEST_TIMEOUT);
});
