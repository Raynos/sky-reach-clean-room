import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { HAPPENING_RAID } from '../../src/game/data/spawns';
import { ENCOUNTER_HOLD_MARGIN } from '../../src/game/director/spawner';
import { advanceTo, ISLAND_Y, makeRig, type Rig } from './helpers';

let r: Rig | null = null;
afterEach(() => {
  r?.dispose();
  r = null;
});

describe('happenings', () => {
  it('kite_raid lands waves on the nearest road island and counts their kills', () => {
    r = makeRig({ islands: { windfall: [40, 0], goatfell: [-200, 0] } });
    r.rpg.dev.setLevel(12);
    r.player.invulnerable = true;
    r.at(30, 0);
    r.run(0.1);
    expect(r.director.startHappening('kite_raid')).toBe(true);
    expect(r.rpg.happenings.isActive('kite_raid')).toBe(true);
    r.run(0.5);
    const raiders = r.combat.enemies.filter((e) => e.spawnId === 'happening_kite_raid_0');
    expect(raiders).toHaveLength(HAPPENING_RAID.waves[0].count);
    expect(raiders[0].pos.distanceTo(new Vector3(40, ISLAND_Y, 0))).toBeLessThan(60);
    r.run(6);
    r.kill('happening_kite_raid');
    expect(r.rpg.happenings.active[0].have).toBe(HAPPENING_RAID.waves[0].count);
    r.run(HAPPENING_RAID.every + 0.5);
    expect(r.combat.groupAlive('happening_kite_raid_1')).toBe(HAPPENING_RAID.waves[1].count);
    r.rpg.happenings.stop('kite_raid');
    r.run(4);
    expect(r.combat.enemies.filter((e) => e.spawnId.startsWith('happening_kite_raid'))).toHaveLength(0);
    expect(r.director.spawner.raid).toBe(null);
  });

  it('kite_raid will not start with no road island nearby', () => {
    r = makeRig({ islands: { windfall: [200, 0] } });
    r.at(-150, 0);
    expect(r.director.startHappening('kite_raid')).toBe(false);
    expect(r.rpg.happenings.isActive('kite_raid')).toBe(false);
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
