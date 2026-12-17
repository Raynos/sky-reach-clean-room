import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { ambient, ISLAND_Y, makeRig, type Rig } from './helpers';

let rig: Rig | null = null;
afterEach(() => {
  rig?.dispose();
  rig = null;
});

describe('following an earned hunt', () => {
  it('leads from Wick to the live rare quarry, remembers the pin, and routes back for proof', () => {
    rig = makeRig({ ambient: ambient('hunt_goldhorn'), islands: { goatfell: [80, 0] } });
    const { rpg, director, combat, sites } = rig;
    rig.npc('wick', -16, 0);
    rig.site('goatfell', 80, 0);
    rpg.core.state.bounties.board = [{ id: 'r_goldhorn', accepted: false, have: 0 }];
    rig.run(0.25);
    expect(combat.enemies.filter((enemy) => enemy.spawnId === 'hunt_goldhorn')).toHaveLength(0);

    rig.use('wick');
    rpg.dialog.choose('bounty');
    rpg.dialog.choose('bounty_accept:r_goldhorn');
    expect(rpg.trackedActivity?.id).toBe('mq01');
    rpg.dialog.choose('bounty_track:r_goldhorn');
    rig.run(0.4);
    expect(rpg.trackedActivity?.id).toBe('r_goldhorn');
    const hunt = director.spawner.ambient.find((rec) => rec.g.id === 'hunt_goldhorn')!;
    expect(hunt.added).toBe(true);
    expect(director.waypoint?.target?.distanceTo(hunt.g.center)).toBeLessThan(3);

    director.save();
    expect(director.load()).toBe(true);
    expect(rpg.bounties.tracked?.id).toBe('r_goldhorn');
    rig.goto('goatfell');
    rig.run(0.5);
    const rare = combat.enemies.find((enemy) => enemy.spawnId === 'hunt_goldhorn')!;
    expect(rare.defId).toBe('goat_rare');
    expect(rare.alive).toBe(true);
    expect(director.waypoint?.target?.distanceTo(rare.pos)).toBeLessThan(1);

    rig.kill('hunt_goldhorn');
    rig.run(0.4);
    expect(rpg.bounties.tracked?.done).toBe(true);
    expect(director.waypoint?.target?.distanceTo(sites.interactable('wick')!.pos)).toBeLessThan(0.01);
    expect(hunt.added).toBe(true);
    rig.use('wick');
    expect(rpg.dialog.current?.choices.some((choice) => choice.id === 'bounty_turnin:r_goldhorn')).toBe(true);
    rpg.dialog.choose('bounty_turnin:r_goldhorn');
    rpg.dialog.close();
    rig.run(4);
    expect(hunt.added).toBe(false);
    expect(rpg.bounties.tracked).toBeNull();
    expect(rpg.trackedActivity?.id).toBe('mq01');
  });

  it('uses a relocated shrine warden’s live point and keeps the previous quest available on untrack', () => {
    rig = makeRig({ ambient: ambient('shrine_gale_warden', 'shrine_gale_retreat'), islands: { shrine_gale: [34, 10] } });
    const { rpg, director, combat } = rig;
    rig.site('shrine_gale', 34, 10);
    rpg.core.state.bounties.board = [{ id: 'b_gale', accepted: true, have: 0 }];
    rpg.bounties.track('b_gale');
    rpg.flagEvent('shrine_order:gale');
    rig.at(26, 10);
    rig.run(0.5);
    const foe = combat.enemies.find((enemy) => enemy.spawnId === 'shrine_gale_retreat')!;
    expect(foe.alive).toBe(true);
    expect(director.waypoint?.target?.distanceTo(foe.pos)).toBeLessThan(1.5);
    expect(director.waypoint?.target?.distanceTo(new Vector3(34, ISLAND_Y, 10))).toBeGreaterThan(6);
    rpg.bounties.track(null);
    expect(rpg.trackedActivity?.id).toBe('mq01');
  });
});
