import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { ENCOUNTERS } from '../../src/game/data/spawns';
import { ENCOUNTER_HOLD_MARGIN } from '../../src/game/director/spawner';
import { advanceTo, ISLAND_Y, makeRig, type Rig } from './helpers';

let r: Rig | null = null;
afterEach(() => {
  r?.dispose();
  r = null;
});

describe('happenings', () => {
  it('warns before the ferry is reached and uses the same waves for the raid and escort', () => {
    r = makeRig();
    r.site('ferry_deck', 40, 0, 9);
    r.rpg.dev.setLevel(12);
    r.player.invulnerable = true;
    r.at(-30, 0);
    r.run(0.1);
    expect(r.director.startHappening('kite_raid')).toBe(true);
    expect(r.rpg.ferry.status).toBe('at_risk');
    expect(r.rpg.happenings.isActive('kite_raid')).toBe(false);
    advanceTo(r, 'mq05', 'anchorhold');
    expect(r.rpg.quests.accept('sq_ferry')).toBe(true);
    r.goto('ferry_deck');
    r.run(0.5);
    const escort = ENCOUNTERS.find((e) => e.id === 'ferry_escort')!;
    const raiders = r.combat.enemies.filter((e) => e.spawnId.startsWith('ferry_escort'));
    expect(raiders).toHaveLength(escort.waves[0].groups[0].count);
    expect(r.director.raidCenter?.distanceTo(new Vector3(40, ISLAND_Y, 0))).toBe(0);
    for (let i = 0; i < 35 && r.rpg.ferry.status === 'at_risk'; i++) {
      r.kill('ferry_escort');
      r.run(1);
    }
    expect(r.of('encounterStarted').filter((e) => e.id === 'ferry_escort')).toHaveLength(1);
    expect(r.rpg.ferry.status).toBe('saved');
    expect(r.rpg.flag('ferry_weave_stock')).toBe(1);
    expect(r.rpg.quests.currentStep(r.rpg.quests.progress('sq_ferry')!)!.id).toBe('report');
  });

  it('kite_raid will not start without a ferry nearby', () => {
    r = makeRig({ islands: { windfall: [200, 0] } });
    r.at(-150, 0);
    expect(r.director.startHappening('kite_raid')).toBe(false);
    expect(r.rpg.happenings.isActive('kite_raid')).toBe(false);
  });

  it('leaves the original warning open at the wharf until the player boards or intercepts', () => {
    r = makeRig();
    const deck = { id: 'ferry', carry: () => 0 };
    r.sites.set('ferry_deck', new Vector3(10, ISLAND_Y, 0), { radius: 9, platform: deck });
    r.at(-0.5, 0);
    expect(r.director.startHappening('kite_raid')).toBe(true);
    r.run(3);
    expect(r.rpg.ferry.status).toBe('at_risk');
    expect(r.rpg.ferry.engaged).toBe(false);
    expect(r.of('encounterStarted')).toEqual([]);
    r.player.platform = deck;
    r.goto('ferry_deck');
    r.run(0.25);
    expect(r.rpg.ferry.engaged).toBe(true);
    expect(r.of('encounterStarted')).toEqual([{ id: 'ferry_escort', waves: 3 }]);
  });

  it('an ignored warning opens a peaceful salvage turn-in and can pay only once', () => {
    r = makeRig();
    r.site('ferry_deck', 90, 0, 9);
    r.npc('ferry_salvage_notice', -80, 0, 'object');
    r.npc('ferry_salvage_1', -70, 0, 'object');
    r.npc('ferry_salvage_2', -68, 8, 'object');
    r.npc('ferry_salvage_3', -65, 10, 'object');
    r.npc('ilse', -50, 0);
    r.rpg.reach.setMuted(true);
    expect(r.director.startHappening('kite_raid')).toBe(true);
    r.run(76);
    expect(r.rpg.ferry.status).toBe('lost');
    expect(r.rpg.flag('ferry_sail_torn')).toBe(1);
    r.use('ferry_salvage_notice');
    r.run(0.3);
    expect(r.rpg.reach.unread).toBe(0);
    expect(r.rpg.ferry.followingRecovery).toBe(true);
    expect(r.director.waypoint?.target?.x).toBe(-70);
    for (const id of ['ferry_salvage_1', 'ferry_salvage_2', 'ferry_salvage_3']) r.use(id);
    r.run(0.3);
    expect(r.director.waypoint?.target?.x).toBe(-50);
    r.use('ilse');
    const cash = r.rpg.marks;
    r.rpg.dialog.choose('ferry_salvage');
    expect(r.rpg.ferry.status).toBe('repaired');
    expect(r.rpg.flag('ferry_sail_repaired')).toBe(1);
    expect(r.rpg.flag('ferry_sail_torn')).toBe(0);
    expect(r.rpg.ferry.followingRecovery).toBe(false);
    expect(r.rpg.marks).toBe(cash + 36);
    r.rpg.dialog.choose('ferry_salvage');
    expect(r.rpg.marks).toBe(cash + 36);
  });

  it('defers every new happening while an elite is actively engaged', () => {
    r = makeRig();
    r.site('ferry_deck', 30, 0, 9);
    r.combat.spawnOne('elite_butterhorn', new Vector3(8, ISLAND_Y, 0), 4, { engaged: true });
    expect(r.director.startHappening('starfall')).toBe(false);
    expect(r.director.startHappening('kite_raid')).toBe(false);
    expect(r.director.startHappening('merchant_balloon')).toBe(false);
  });

  it('starfall shards fall around the player; catching one raises starfall_glass (windglass)', () => {
    r = makeRig();
    r.at(0, 0);
    expect(r.director.startHappening('starfall')).toBe(true);
    r.run(5.1);
    const s = r.director.shards.find((x) => x.active)!;
    expect(s).toBeTruthy();
    expect(r.rpg.reach.reply('starfall', 'meet')).toBe(true);
    expect(r.rpg.reach.follow('starfall')).toBe(true);
    r.run(.35);
    const target = r.director.waypoint!.pos.clone();
    expect(target.x).toBeCloseTo(s.pos.x);
    expect(target.z).toBeCloseTo(s.pos.z);
    expect(target.y).toBeLessThan(s.pos.y);
    r.run(6);
    expect(target.distanceTo(s.pos)).toBeLessThan(.1);
    expect(s.landed).toBe(true);
    const glass = r.rpg.inventory.count('windglass');
    r.player.teleport(s.pos.clone().setY(ISLAND_Y));
    r.run(1 / 60);
    expect(s.active).toBe(false);
    expect(r.of('questFlag')).toContainEqual({ flag: 'starfall_glass' });
    expect(r.rpg.inventory.count('windglass')).toBe(glass + 1);
  });

  it('gives the board lesson and its first passenger room before scheduling a starfall', () => {
    r = makeRig({ happenings: true });
    r.rpg.dev.setLevel(2);
    r.player.teleport(new Vector3(0, 250, 0));
    r.rpg.flagEvent('board_patch');
    r.run(310);
    expect(r.rpg.happenings.isActive('starfall')).toBe(false);
    r.rpg.flagEvent('first_road_passenger');
    r.run(31);
    expect(r.rpg.happenings.isActive('starfall')).toBe(true);
  });

  it('keeps Bartleby and optional raids off the first Kite Run, even if the player takes their time', () => {
    r = makeRig({ happenings: true });
    r.npc('merchant_balloon', 10, 0, 'object');
    advanceTo(r, 'mq02', 'mount');
    r.rpg.flagEvent('board_patch');
    r.player.teleport(new Vector3(0, 250, 0));
    r.run(340);
    expect(r.rpg.happenings.active).toEqual([]);
    expect(r.rpg.ferry.status).not.toBe('at_risk');
    expect(r.rpg.reach.calls.some(c => c.id === 'merchant_balloon')).toBe(false);
    r.rpg.flagEvent('first_road_drawn');
    r.rpg.flagEvent('first_road_passenger');
    r.run(31);
    expect(r.rpg.happenings.active.length > 0 || r.rpg.ferry.status === 'at_risk').toBe(true);
  });

  it('leaves the first meeting with Tam free of scheduled balloon visits', () => {
    r = makeRig({ happenings: true });
    r.rpg.dev.setLevel(2);
    r.npc('merchant_balloon', 10, 0, 'object');
    r.player.teleport(new Vector3(0, 250, 0));
    r.run(310);
    expect(r.rpg.happenings.active).toEqual([]);
    r.rpg.flagEvent('board_patch');
    r.run(31);
    expect(r.rpg.happenings.isActive('merchant_balloon')).toBe(true);
  });

  it('waits to announce an unsolicited event while the player is in a conversation', () => {
    r = makeRig({ happenings: true });
    r.rpg.dev.setLevel(2);
    r.rpg.flagEvent('board_patch');
    r.npc('merchant_balloon', 10, 0, 'object');
    r.player.teleport(new Vector3(0, 250, 0));
    r.rpg.dialog.open('ora');
    r.run(310);
    expect(r.rpg.happenings.active).toEqual([]);
    r.rpg.dialog.close();
    r.run(31);
    expect(r.rpg.happenings.isActive('merchant_balloon')).toBe(true);
  });

  it('the merchant balloon is only usable while its happening runs', () => {
    r = makeRig();
    const it = r.sites.addInteractable({ id: 'merchant_balloon', kind: 'object', pos: new Vector3(10, ISLAND_Y, 0), name: 'Balloon' });
    r.at(10.5, 0);
    r.run(0.1);
    expect(it.enabled).toBe(false);
    expect(r.director.prompt).toBe(null);
    r.director.startHappening('merchant_balloon');
    r.run(0.1);
    expect(it.enabled).toBe(true);
    r.use('merchant_balloon');
    expect(r.rpg.happenings.active[0].have).toBe(1);
  });

  it('routes a followed balloon call to the current berth and restores the tracked quest after a visit', () => {
    r = makeRig();
    r.npc('oda', -20, 3);
    r.site('merchant_current_berth', 35, -14);
    r.site('merchant_bartleby_post', 120, 40);
    r.npc('merchant_balloon', 42, 10, 'object');
    r.npc('bartleby', 46, 13);
    r.run(0.4);
    const before = r.director.waypoint?.target?.clone();
    expect(before?.toArray()).toEqual([-20, ISLAND_Y, 3]);
    expect(r.director.startHappening('merchant_balloon')).toBe(true);
    expect(r.rpg.reach.reply('merchant_balloon', 'go_ahead')).toBe(true);
    expect(r.director.waypoint?.target?.equals(before!)).toBe(true);
    expect(r.rpg.reach.follow('merchant_balloon')).toBe(true);
    expect(r.director.waypoint?.target?.toArray()).toEqual([35, ISLAND_Y, -14]);

    r.sites.get('merchant_current_berth')!.pos.set(60, ISLAND_Y, -12);
    r.run(0.3);
    expect(r.director.waypoint?.target?.toArray()).toEqual([60, ISLAND_Y, -12]);
    r.rpg.reach.stopFollowing();
    expect(r.director.waypoint?.target?.equals(before!)).toBe(true);
    expect(r.rpg.reach.follow('merchant_balloon')).toBe(true);
    r.player.platform = { id: 'merchant_balloon', carry: () => 0 };
    r.run(0.3);
    expect(r.director.waypoint?.target?.toArray()).toEqual([46, ISLAND_Y, 13]);
    expect(r.director.waypoint?.instruction).toBe('Talk to Bartleby aboard the basket');
    r.use('merchant_balloon');
    expect(r.rpg.happenings.isActive('merchant_balloon')).toBe(true);
    expect(r.director.waypoint?.target?.equals(before!)).toBe(true);
  });
});

describe('ferry escort', () => {
  it('arms when the side quest asks for it and starts once the player is aboard', () => {
    r = makeRig();
    r.rpg.dev.setLevel(12);
    r.player.invulnerable = true;
    advanceTo(r, 'mq05', 'anchorhold');
    r.site('ferry_deck', 60, 0, 8);
    r.at(-60, 0);
    r.run(0.5);
    expect(r.rpg.quests.accept('sq_ferry')).toBe(true);
    r.run(1);
    expect(r.of('encounterStarted')).toEqual([]);
    r.goto('ferry_deck');
    r.run(0.3);
    expect(r.of('encounterStarted')).toEqual([{ id: 'ferry_escort', waves: 3 }]);
    // the escort holds her (no leash, stragglers brought to her) while she is within its start radius + margin of the deck
    for (const rec of r.director.spawner.encounters.get('ferry_escort')!.waves.flat()) expect(rec.g.hold).toBe(12 + ENCOUNTER_HOLD_MARGIN);
    for (let i = 0; i < 40 && !r.of('encounterCleared').length; i++) {
      r.kill('ferry_escort');
      r.run(1);
    }
    expect(r.of('encounterCleared')).toEqual([{ id: 'ferry_escort' }]);
    expect(r.rpg.quests.currentStep(r.rpg.quests.progress('sq_ferry')!)!.id).toBe('report');
  });
});

describe('returning ferry watch', () => {
  function watch(outcome: 'saved' | 'repaired') {
    const rig = makeRig();
    const deck = { id: 'ferry', carry: () => 0 };
    rig.sites.set('ferry_deck', new Vector3(0, ISLAND_Y, 0), { radius: 9, platform: deck });
    rig.npc('ferry_watch_bell', 2.85, -2.43, 'object');
    rig.npc('ferry_watch_bow_tie', 1.35, 6.05, 'object');
    rig.npc('ferry_watch_stern_tie', 1.35, -6.2, 'object');
    advanceTo(rig, 'mq05', 'anchorhold');
    rig.rpg.dev.setLevel(8);
    rig.player.invulnerable = true;
    rig.rpg.quests.track(null);
    expect(rig.director.startHappening('ferry_watch')).toBe(false);
    rig.rpg.ferry.warn();
    rig.rpg.ferry.finish(outcome === 'saved');
    if (outcome === 'repaired') rig.run(240.1);
    expect(rig.rpg.ferry.status).toBe(outcome);
    return { rig, deck };
  }

  it('keeps passing passengers safe until they opt in and pays once across an actual reload', () => {
    const { rig, deck } = watch('saved');
    r = rig;
    const { rpg, director, player, sites } = r;
    expect(director.startHappening('ferry_watch')).toBe(true);
    expect(director.ferryWatch.phase).toBe('warning');
    player.platform = deck;
    r.run(2);
    expect(rpg.happenings.active).toEqual([]);
    expect(r.of('encounterStarted')).toEqual([]);
    expect(rpg.reach.reply('ferry_watch', 'go_ahead')).toBe(true);
    expect(director.raidCenter).toBeNull();

    expect(director.startHappening('ferry_watch')).toBe(true);
    expect(rpg.reach.reply('ferry_watch', 'meet')).toBe(true);
    player.platform = null;
    r.run(0.6);
    expect(rpg.happenings.active).toEqual([]);
    expect(director.waypoint?.label).toBe('Board Bessa to stand watch');
    player.platform = deck;
    r.run(0.6);
    expect(r.of('encounterStarted')).toEqual([{ id: 'ferry_watch', waves: 2 }]);
    expect(director.spawner.encounters.get('ferry_watch')?.waves[0][0].g.arriveFrom?.z).toBe(28);
    expect(director.ferryWatch).toEqual({ phase: 'watch', nextTie: 'bow', bowTied: false, sternTied: false });
    expect(director.waypoint?.label).toBe('Lash the bow cargo tie');

    director.use(sites.interactable('ferry_watch_stern_tie')!);
    expect(r.of('interacted').some((event) => event.id === 'ferry_watch_stern_tie')).toBe(false);
    const marks = rpg.marks;
    r.use('ferry_watch_bow_tie');
    r.run(0.4);
    expect(director.waypoint?.label).toBe('Lash the stern cargo tie');
    expect(director.ferryWatch).toEqual({ phase: 'watch', nextTie: 'stern', bowTied: true, sternTied: false });
    r.use('ferry_watch_stern_tie');
    r.run(0.4);
    expect(rpg.marks).toBe(marks + 28);
    expect(rpg.ferry.status).toBe('saved');
    expect(director.ferryWatch).toEqual({ phase: 'secured', nextTie: null, bowTied: true, sternTied: true });
    expect(rpg.flag('ferry_weave_stock')).toBe(1);
    expect(rpg.happenings.active).toEqual([]);
    expect(r.of('encounterCleared')).toEqual([]);
    expect(r.combat.enemies.filter((e) => e.spawnId.startsWith('ferry_watch_'))).toHaveLength(0);

    director.save();
    expect(director.load()).toBe(true);
    expect(rpg.flag('ferry_watch_runs')).toBe(1);
    player.platform = deck;
    r.use('ferry_watch_bell');
    r.run(0.6);
    expect(r.of('encounterStarted').at(-1)).toEqual({ id: 'ferry_watch', waves: 2 });
    expect(director.spawner.encounters.get('ferry_watch')?.waves[0][0].g.arriveFrom?.z).toBe(-28);
    r.use('ferry_watch_stern_tie');
    r.use('ferry_watch_bow_tie');
    expect(rpg.marks).toBe(marks + 28);
    expect(rpg.happenings.active).toEqual([]);
    expect(rpg.ferry.status).toBe('saved');
  });

  it('clears through both real raider waves after repair and stops a later watch if the player leaves', () => {
    const { rig, deck } = watch('repaired');
    r = rig;
    const { rpg, director, player, combat } = r;
    player.platform = deck;
    r.use('ferry_watch_bell');
    r.run(0.6);
    for (let i = 0; i < 10 && rpg.happenings.isActive('ferry_watch'); i++) {
      r.kill('ferry_watch');
      r.run(0.6);
    }
    expect(rpg.happenings.isActive('ferry_watch')).toBe(false);
    expect(rpg.flag('happening_reward:ferry_watch')).toBe(1);
    expect(r.of('enemyKilled').filter(({ enemy }) => enemy.spawnId.startsWith('ferry_watch_'))).toHaveLength(4);
    expect(r.of('encounterCleared')).toEqual([{ id: 'ferry_watch' }]);
    expect(rpg.ferry.status).toBe('repaired');
    expect(rpg.flag('ferry_sail_torn')).toBe(0);

    r.run(26);
    r.use('ferry_watch_bell');
    r.run(0.6);
    player.platform = null;
    r.at(-50, 0);
    r.run(8.5);
    expect(director.raidCenter).toBeNull();
    expect(rpg.happenings.isActive('ferry_watch')).toBe(false);
    expect(combat.enemies.filter((e) => e.spawnId.startsWith('ferry_watch_'))).toHaveLength(0);
    expect(rpg.ferry.status).toBe('repaired');
    expect(rpg.flag('ferry_weave_stock')).toBe(1);
  });
});
