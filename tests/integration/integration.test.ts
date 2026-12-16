import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { bus } from '../../src/core/events';
import { enemyDamage, enemyXp, getEnemyDef, levelFactor } from '../../src/game/data/enemies';
import { MAIN_QUEST_IDS, QUESTS } from '../../src/game/data/quests';
import { bindAudio } from '../../src/game/audioBindings';
import { ITEMS } from '../../src/game/data/items';
import { levelDiffXpScale, xpForLevel } from '../../src/game/rpg/progression';
import { ISLAND_Y, makeRig, type Rig } from './helpers';

let r: Rig | null = null;
afterEach(() => {
  r?.dispose();
  r = null;
});

function gear(rig: Rig, level: number, ...items: string[]): void {
  rig.rpg.dev.setLevel(level);
  for (const id of items) {
    if (!rig.rpg.has(id)) rig.rpg.dev.give(id); // auto-equips into an empty slot
    const slot = ITEMS[id].slot!;
    if (rig.rpg.equipped[slot]?.itemId !== id) expect(rig.rpg.equip(id).ok, id).toBe(true);
    expect(rig.rpg.equipped[slot]?.itemId).toBe(id);
  }
}

/** Spawn an engaged ranged enemy 14 m away and simulate until its first hit lands. */
function firstHit(rig: Rig, defId: string, level: number) {
  rig.combat.spawnOne(defId, new Vector3(14, ISLAND_Y, 0), level, { engaged: true });
  for (let i = 0; i < 600 && rig.of('playerDamaged').length === 0; i++) rig.run(1 / 60);
  const hit = rig.of('playerDamaged')[0];
  expect(hit, `${defId} L${level} never hit`).toBeTruthy();
  return hit;
}

describe('combat → rpg', () => {
  it('a playerMelee kill grants xp and drops loot', () => {
    r = makeRig();
    gear(r, 1, 'fan_reed');
    const marks0 = r.rpg.marks;
    const swings = r.fight('goat', 1, 'goatfell_a');
    expect(swings).toBeGreaterThanOrEqual(4);
    const k = r.of('enemyKilled');
    expect(k).toHaveLength(1);
    expect(k[0]).toMatchObject({ byPlayer: true, knockedOff: false });
    expect(k[0].enemy.spawnId).toBe('goatfell_a');
    expect(r.of('xpGained')).toEqual([{ amount: enemyXp(getEnemyDef('goat'), 1), source: 'kill', xp: 10, level: 1 }]);
    const drop = r.of('lootDropped');
    expect(drop).toHaveLength(1);
    expect(drop[0].pos.distanceTo(k[0].pos)).toBeLessThan(1e-6);
    expect(drop[0].marks).toBeGreaterThan(0);
    const got = r.of('lootCollected');
    expect(got).toHaveLength(1);
    expect(got[0].dropId).toBe(drop[0].dropId);
    expect(r.rpg.marks).toBe(marks0 + drop[0].marks);
  });

  it('time-to-kill: a same-level normal takes 4–6 light hits with the main-quest weapon (L1, L6, L12)', () => {
    const cases: [number, string][] = [[1, 'fan_reed'], [6, 'fan_gale'], [12, 'fan_dawn']];
    for (const [L, weapon] of cases) {
      r?.dispose();
      r = makeRig({ seed: L });
      gear(r, L, weapon);
      for (const defId of ['deckhand', 'deckhand', 'deckhand', 'kite_raider', 'goat']) {
        const n = r.fight(defId, L);
        expect(n, `${weapon} vs ${defId} L${L}`).toBeGreaterThanOrEqual(4);
        expect(n, `${weapon} vs ${defId} L${L}`).toBeLessThanOrEqual(6);
      }
    }
  });

  it('an equal-level enemy hit costs 8–10 % of max hp through rpg.takeDamage; level gaps are applied once', () => {
    for (const L of [1, 6, 12]) {
      r?.dispose();
      r = makeRig({ seed: 20 + L });
      gear(r, L);
      const even = firstHit(r, 'gunner', L);
      const frac = even.amount / even.maxHp;
      expect(frac, `L${L}`).toBeGreaterThanOrEqual(0.08);
      expect(frac, `L${L}`).toBeLessThanOrEqual(0.1);
      expect(even.raw).toBeCloseTo(enemyDamage(getEnemyDef('gunner'), L, 1), 6);
      expect(even.maxHp).toBe(r.rpg.maxHp);
    }
    // two levels above: combat's +20 % only (the rpg applies just defense)
    r?.dispose();
    r = makeRig({ seed: 40 });
    gear(r, 6);
    const hi = firstHit(r, 'gunner', 8);
    expect(hi.raw).toBeCloseTo(enemyDamage(getEnemyDef('gunner'), 8, 1) * levelFactor(2), 6);
    expect(hi.amount).toBe(Math.max(1, Math.round((hi.raw * 100) / (100 + r.rpg.combatStats().defense))));
  });

  it('a knocked-off kill gives +25 % xp', () => {
    r = makeRig();
    gear(r, 3, 'fan_gale');
    r.player.pos.set(214, ISLAND_Y, 0);
    const e = r.combat.spawnOne('goat', new Vector3(217, ISLAND_Y, 0), 3);
    const n = r.combat.playerMelee({
      origin: new Vector3(214, ISLAND_Y + 1, 0), dir: new Vector3(1, 0, 0), range: 4, arcDeg: 90, height: 1.5,
      power: 0.2, knock: 10, lift: 2, stagger: 0, tag: 'gust', isGust: true,
    });
    expect(n).toBe(1);
    r.run(5);
    const k = r.of('enemyKilled').find((x) => x.enemy === e);
    expect(k?.knockedOff).toBe(true);
    expect(k?.byPlayer).toBe(true);
    const xp = r.of('xpGained').map((x) => x.amount);
    expect(xp).toEqual([enemyXp(getEnemyDef('goat'), 3, true)]);
    expect(xp[0]).toBe(Math.round(enemyXp(getEnemyDef('goat'), 3) * 1.25));
    expect(r.of('lootDropped')).toHaveLength(1);
  });
});

describe('audio bindings on the shared bus', () => {
  it('hear a real fight: hits, death, xp, loot pickup, level-up', async () => {
    r = makeRig();
    const played: string[] = [];
    const stings: string[] = [];
    let t = 0;
    const off = bindAudio({ play: (n) => void played.push(n), sting: (k) => void stings.push(k) }, bus, { now: () => (t += 0.1) });
    try {
      gear(r, 1, 'fan_reed');
      for (let i = 0; i < 14 && r.rpg.level === 1; i++) r.fight('goat', 1);
      await Promise.resolve();
      for (const s of ['fan_hit', 'enemy_die', 'xp', 'level_up']) expect(played, s).toContain(s);
      expect(played.some((s) => s === 'loot' || s === 'loot_rare' || s === 'coin')).toBe(true);
      expect(played).toContain('goat_bleat'); // goats paw / bleat before charging between swings
      expect(stings).toContain('levelUp');
    } finally {
      off();
    }
  });
});

describe('bosses (real combat scripts → rpg)', () => {
  it('Keelwarden, Grask and Vane die to sustained damage and drop their signature items', () => {
    const cases: [string, number, string, string, string[]][] = [
      ['boss_keelwarden', 6, 'rootvault_heart', 'glaive_keel', ['glaive_drift']],
      ['boss_grask', 10, 'gull_hold', 'glaive_tempest', ['glaive_keel']],
      ['boss_vane', 12, 'storm_crown', 'fan_dawn', ['glaive_tempest', 'xbow_bellows']],
    ];
    for (const [defId, L, spawnId, signature, kit] of cases) {
      r?.dispose();
      r = makeRig({ seed: L });
      gear(r, L, ...kit);
      const b = r.bossFight(defId, L, spawnId);
      expect(b.alive, defId).toBe(false);
      const k = r.of('enemyKilled').find((x) => x.enemy === b);
      expect(k, defId).toBeTruthy();
      expect(r.rpg.has(signature), `${defId} → ${signature}`).toBe(true);
      expect(r.rpg.flag(`boss_defeated:${b.kind}`)).toBe(1);
      if (L < 12) {
        // (at L12 the xp is capped)
        const bossXp = Math.round(enemyXp(getEnemyDef(defId), L, k!.knockedOff) * levelDiffXpScale(L, L));
        expect(r.of('xpGained').map((x) => x.amount)).toContain(bossXp);
      }
      if (defId === 'boss_vane') {
        // Zephra was freed (phase 3), never killed; Vane's finishing blow knocks her off
        const z = r.of('bossPhase').filter((p) => p.enemy.kind === 'zephra').map((p) => p.phase);
        expect(z).toEqual([2, 3]);
        expect(r.of('enemyKilled').some((x) => x.enemy.kind === 'zephra')).toBe(false);
        expect(r.rpg.flag('zephra_freed')).toBe(1);
        expect(r.rpg.flag('zephra_lock')).toBe(3);
        expect(k!.knockedOff).toBe(true);
        expect(r.rpg.flag('boss_defeated:zephra')).toBe(0);
      }
    }
  });
});

describe('the full main quest with real combat kills', () => {
  it('reaches L12 during mq10 and completes', () => {
    r = makeRig({ seed: 5 });
    const rig = r;
    const { rpg } = rig;
    const talk = (npcId: string) => bus.emit('npcTalked', { npcId });
    const reach = (id: string) => bus.emit('locationReached', { id });
    const interact = (id: string) => bus.emit('interacted', { id });
    const flag = (f: string) => bus.emit('questFlag', { flag: f });
    const step = () => {
      const t = rpg.trackedQuest;
      return t ? `${t.id}/${QUESTS[t.id].steps[t.stepIndex].id}` : null;
    };
    const startLevel: Record<string, number> = {};
    rig.log.length = 0;
    bus.on('questStarted', (p) => (startLevel[p.questId] = rpg.level));
    startLevel.mq01 = rpg.level;
    const kills = () => rig.of('enemyKilled').length;
    /** Normal kills "on the way" so that quest `id` sees pacing.kills in total. */
    const onTheWay = (id: string, defIds: string[], already = 0) => {
      const p = QUESTS[id].pacing!;
      const L = p.level ?? QUESTS[id].level;
      for (let i = already; i < p.kills; i++) rig.fight(defIds[i % defIds.length], L, 'wilds');
    };

    // ── mq01
    expect(step()).toBe('mq01/oda');
    talk('oda');
    expect(rpg.equipped.melee?.itemId).toBe('fan_reed');
    expect(step()).toBe('mq01/goats');
    rig.fight('goat', 1, 'westgate_road');
    expect(step()).toBe('mq01/bridges');
    reach('kitewick');
    talk('maren');

    // ── mq02: windglass really comes from Zephyrling loot
    talk('tam');
    rpg.dialog.choose('patch:orchard');
    expect(step()).toBe('mq02/glass');
    interact('windglass_line_1');
    interact('windglass_line_2');
    let wisps = 0;
    while (!rpg.has('windglass', 5) && wisps < 40) {
      rig.fight('wisp', 2, 'orchard_steps');
      wisps++;
    }
    expect(rpg.has('windglass', 5)).toBe(true);
    onTheWay('mq02', ['wisp', 'goat'], wisps);
    talk('tam');
    flag('first_road_drawn');
    flag('first_road_passenger');

    // ── mq03
    onTheWay('mq03', ['goat', 'wisp']);
    flag('glowbridge_ridden');
    flag('windriver_ridden');
    flag('updraft_ridden');
    reach('windfall_lookout');
    talk('pim');

    // ── mq04: the raid counts kills of its own spawn groups
    expect(step()).toBe('mq04/raid');
    onTheWay('mq04', ['goat', 'kite_raider'], 6);
    expect(step()).toBe('mq04/raid');
    for (let i = 0; i < 6; i++) rig.fight('kite_raider', 4, 'windfall_raid');
    expect(rpg.has('pirate_orders')).toBe(true);
    talk('ilse');
    expect(rpg.equipped.melee?.itemId).toBe('fan_gale');
    talk('corwin');
    for (let i = 0; i < 5; i++) flag('kite_target_shot');
    talk('corwin');

    // ── mq05
    onTheWay('mq05', ['rootling', 'deckhand', 'kite_raider', 'skyray']);
    reach('anchorhold');
    reach('rootvault_entrance');
    flag('rootvault_g1');
    flag('rootvault_g2');
    flag('rootvault_g3');
    expect(step()).toBe('mq05/keelwarden');
    rig.bossFight('boss_keelwarden', 6, 'rootvault_heart');
    expect(rpg.has('glaive_keel')).toBe(true);
    expect(rpg.equip('glaive_keel').ok).toBe(true);
    expect(step()).toBe('mq05/chime');
    interact('chime_depths');

    // ── mq06: gloomwings count only inside the Belfry (spawnId prefix)
    talk('nan');
    onTheWay('mq06', ['gloomwing'], 8);
    expect(rpg.trackedQuest?.objectives[0].have).toBe(0);
    for (let i = 0; i < 7; i++) rig.fight('gloomwing', 7, 'sunken_belfry_nest');
    rig.fight('elite_mothergloom', 8, 'sunken_belfry_roost'); // the swarm's mother counts too
    expect(step()).toBe('mq06/bell');
    interact('belfry_bell');

    // ── mq07
    flag('mossback_landed');
    talk('suli');
    expect(step()).toBe('mq07/boarding');
    onTheWay('mq07', ['deckhand', 'kite_raider'], 10);
    for (let i = 0; i < 10; i++) rig.fight(i % 2 ? 'deckhand' : 'kite_raider', 8, 'mossback_boarding');
    expect(step()).toBe('mq07/gifts');
    talk('suli');

    // ── mq08: each shrine is held by an elite
    reach('heights_dock');
    talk('maren');
    flag('kitewick_launched');
    talk('hesk');
    onTheWay('mq08', ['deckhand', 'gunner', 'stormcrow', 'bombardier']);
    for (const [elite, L, shrine] of [['elite_ember', 9, 'shrine_ember'], ['elite_gale', 10, 'shrine_gale'], ['elite_echo', 10, 'shrine_echo']] as const) {
      rig.fight(elite, L, shrine);
      interact(shrine);
    }
    flag('kitewick_broadside');

    // ── mq09
    onTheWay('mq09', ['deckhand', 'gunner', 'bombardier']);
    flag('gull_rigging');
    flag('gull_deck');
    flag('gull_gundeck');
    expect(step()).toBe('mq09/grask');
    rig.bossFight('boss_grask', 10, 'gull_hold');
    expect(rpg.has('glaive_tempest')).toBe(true);
    expect(rpg.equip('glaive_tempest').ok).toBe(true);
    interact('chime_gale');

    // ── mq10
    expect(step()).toBe('mq10/crown');
    onTheWay('mq10', ['kite_raider', 'gunner', 'stormcrow']);
    reach('storm_crown');
    interact('windheart');
    expect(step()).toBe('mq10/vane');
    rig.bossFight('boss_vane', 12, 'storm_crown');
    expect(rpg.flag('zephra_freed')).toBe(1);
    expect(rpg.flag('boss_defeated:vane')).toBe(1);
    expect(rpg.has('fan_dawn')).toBe(true);
    expect(step()).toBe('mq10/homeward');
    flag('kitewick_home');
    expect(step()).toBe('mq10/epilogue');
    talk('oda');
    flag('oda_last_ride');

    for (const id of MAIN_QUEST_IDS) expect(rpg.quests.isComplete(id), id).toBe(true);
    expect(rpg.level).toBe(12);
    expect(startLevel.mq10).toBe(11);
    // each main quest starts within a level of its expected level
    for (const id of MAIN_QUEST_IDS) {
      expect(Math.abs(startLevel[id] - QUESTS[id].level), `${id} started at L${startLevel[id]}`).toBeLessThanOrEqual(1);
    }
    // L12 arrives in mq10 from its on-the-way kills, before the final boss;
    // mq01–mq09 rewards alone already carry a third of the xp to L12
    const xp = rig.of('xpGained');
    const capAt = xp.findIndex((x) => x.level === 12);
    expect(capAt).toBeGreaterThan(0);
    expect(rig.log.findIndex((e) => e.type === 'questCompleted' && e.payload.questId === 'mq09'))
      .toBeLessThan(rig.log.findIndex((e) => e.type === 'xpGained' && e.payload.level === 12));
    const quest = xp.filter((x) => x.source === 'quest').reduce((n, x) => n + x.amount, 0);
    expect(quest / xpForLevel(12)).toBeGreaterThan(0.3);
    expect(kills()).toBeGreaterThan(140);
    expect(rig.of('lootDropped').length).toBe(rig.of('enemyKilled').filter((k) => k.byPlayer).length);
  });
});
