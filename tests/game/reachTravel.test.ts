import { describe, expect, it } from 'vitest';
import { ReachTravel } from '../../src/game/director/reachTravel';
import { bindStandIn, buildRealWorld } from '../world/harness';

describe('Reach rendezvous use the real residents and their live talk points', () => {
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
  });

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
  });
});
