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
    r.run(6);
    expect(s.landed).toBe(true);
    const glass = r.rpg.inventory.count('windglass');
    r.player.teleport(s.pos.clone().setY(ISLAND_Y));
    r.run(1 / 60);
    expect(s.active).toBe(false);
    expect(r.of('questFlag')).toContainEqual({ flag: 'starfall_glass' });
    expect(r.rpg.inventory.count('windglass')).toBe(glass + 1);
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
