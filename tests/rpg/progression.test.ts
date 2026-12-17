import { describe, expect, it } from 'vitest';
import { ENEMY_DEFS, enemyXp, playerPowerAt } from '../../src/game/data/enemies';
import { ITEMS } from '../../src/game/data/items';
import { MAIN_QUEST_IDS, QUESTS } from '../../src/game/data/quests';
import {
  baseMaxHp, computeCombatStats, levelDiffXpScale, levelForXp, mobXp, MAX_LEVEL, plannedKills, xpForKill,
  xpForLevel, XP_TO_NEXT, expectedMeleePower,
} from '../../src/game/rpg/progression';

/** Simulate the main quest with "what is on the way" kills. */
function simulateMainQuest() {
  let xp = 0;
  let questXp = 0;
  const startLevels: Record<string, number> = {};
  for (const id of MAIN_QUEST_IDS) {
    const q = QUESTS[id];
    startLevels[id] = levelForXp(xp);
    const p = q.pacing!;
    const lvl = p.level ?? q.level;
    for (let i = 0; i < p.kills; i++) xp += xpForKill({ defId: 'deckhand', rank: 'normal', level: lvl }, levelForXp(xp), false);
    for (const e of p.elites ?? []) xp += xpForKill({ defId: e.defId, rank: 'elite', level: e.level }, levelForXp(xp), false);
    for (const b of p.bosses ?? []) xp += xpForKill({ defId: b.defId, rank: 'boss', level: b.level }, levelForXp(xp), !!b.knockedOff);
    let qx = q.rewards.xp;
    for (const s of q.steps) for (const a of s.onComplete ?? []) if (a.do === 'giveXp') qx += a.amount;
    questXp += qx;
    xp += qx;
  }
  return { xp, questXp, startLevels, endLevel: levelForXp(xp) };
}

describe('xp curve', () => {
  it('has 11 level steps and is increasing', () => {
    expect(XP_TO_NEXT.length).toBe(MAX_LEVEL - 1);
    for (let i = 1; i < XP_TO_NEXT.length; i++) expect(XP_TO_NEXT[i]).toBeGreaterThan(XP_TO_NEXT[i - 1]);
  });

  it('needs ~14 same-level kills for L1→2 and ~40 for L11→12', () => {
    const kills = (l: number) => XP_TO_NEXT[l - 1] / mobXp(l);
    expect(kills(1)).toBeGreaterThanOrEqual(12);
    expect(kills(1)).toBeLessThanOrEqual(16);
    expect(kills(11)).toBeGreaterThanOrEqual(36);
    expect(kills(11)).toBeLessThanOrEqual(44);
    for (let l = 1; l < MAX_LEVEL; l++) {
      expect(Math.abs(kills(l) - plannedKills(l))).toBeLessThan(1.5);
      if (l > 1) expect(kills(l)).toBeGreaterThan(kills(l - 1));
    }
  });

  it('levelForXp inverts xpForLevel', () => {
    for (let l = 1; l <= MAX_LEVEL; l++) {
      expect(levelForXp(xpForLevel(l))).toBe(l);
      if (l > 1) expect(levelForXp(xpForLevel(l) - 1)).toBe(l - 1);
    }
  });

  it('scales xp by level difference and knock-offs', () => {
    expect(levelDiffXpScale(5, 5)).toBe(1);
    expect(levelDiffXpScale(10, 5)).toBe(1.5);
    expect(levelDiffXpScale(12, 5)).toBe(1.5);
    expect(levelDiffXpScale(1, 6)).toBeCloseTo(0.1);
    expect(xpForKill({ defId: 'goat', rank: 'normal', level: 3 }, 3, true)).toBe(Math.round(mobXp(3) * 1.25));
    expect(xpForKill({ defId: 'goat_rare', rank: 'rare', level: 3 }, 3, false)).toBe(mobXp(3) * 3);
    // the rpg uses combat's enemyXp (def xpMul, rank) and only adds the level-gap scale
    for (const def of Object.values(ENEMY_DEFS)) {
      const k = { defId: def.id, rank: def.rank, level: def.levelMin };
      expect(xpForKill(k, def.levelMin, false), def.id).toBe(Math.max(1, enemyXp(def, def.levelMin)));
      expect(xpForKill(k, def.levelMin + 2, false), def.id).toBe(
        Math.max(1, Math.round(enemyXp(def, def.levelMin) * levelDiffXpScale(def.levelMin, def.levelMin + 2))),
      );
    }
    expect(xpForKill({ defId: 'boss_zephra', rank: 'boss', level: 12 }, 12, false)).toBe(1);
  });
});

describe('per-level stats', () => {
  it('hp goes 120 → 520', () => {
    expect(baseMaxHp(1)).toBe(120);
    expect(baseMaxHp(12)).toBe(520);
  });

  it('derives launcher effects from the ranged slot, sharing only the charm', () => {
    const gear = { melee: 'fan_dawn', ranged: 'xbow_bellows', board: null, charm: 'charm_acorn' };
    const both = computeCombatStats(12, gear);
    const dock = computeCombatStats(12, { ...gear, melee: null, ranged: 'xbow_dock' });
    expect(both.critChance).toBeCloseTo(both.rangedCritChance + .08);
    expect(both.critMult).toBeCloseTo(both.rangedCritMult + .2);
    expect(both.knockPower).toBeCloseTo(both.rangedKnockPower + .15);
    expect(dock.rangedCritChance).toBeCloseTo(both.rangedCritChance + .03);
    expect(dock.rangedKnockPower).toBeCloseTo(both.rangedKnockPower - .10);
  });

  it('derives combat stats from level + gear + charm', () => {
    const naked = computeCombatStats(1, { melee: null, ranged: null, board: null, charm: null });
    const geared = computeCombatStats(1, { melee: 'fan_reed', ranged: null, board: null, charm: 'charm_acorn' });
    expect(geared.meleePower).toBeGreaterThan(naked.meleePower);
    expect(geared.critChance).toBeCloseTo(naked.critChance + 0.03);
    const l12 = computeCombatStats(12, { melee: 'fan_dawn', ranged: 'xbow_galebreaker', board: 'board_gale', charm: 'charm_zephra' });
    expect(l12.maxHp).toBe(520);
    expect(l12.maxPumps).toBe(4);
    expect(l12.boardBoosts).toBe(4);
    expect(l12.meleePower).toBeGreaterThan(geared.meleePower * 3);
    expect(expectedMeleePower(12)).toBeGreaterThan(expectedMeleePower(1) * 3);
  });

  it('agrees with the combat balance: power 10 + 3.2·L, defense 4·L, hp 120 → 520', () => {
    const none = { melee: null, ranged: null, board: null, charm: null };
    for (let L = 1; L <= MAX_LEVEL; L++) {
      expect(expectedMeleePower(L)).toBeCloseTo(playerPowerAt(L), 6);
      const s = computeCombatStats(L, none);
      expect(s.defense).toBe(4 * L);
    }
  });

  it('main-quest reward weapons keep the player level-appropriate where they are held', () => {
    // [item, player levels it is the newest main-quest weapon for]
    const chain: [string, number[]][] = [
      ['fan_reed', [1, 2, 3]],
      ['fan_gale', [4, 5, 6]],
      ['glaive_keel', [6, 7, 8, 9, 10]],
      ['glaive_tempest', [10, 11, 12]],
      ['fan_dawn', [12]],
      ['xbow_bellows', [4, 5, 6, 7]],
      ['hawk_paper', [8, 9, 10, 11]],
      ['hawk_gilded', [12]],
    ];
    for (const [id, levels] of chain) {
      const d = ITEMS[id];
      const slot = d.slot === 'ranged' ? 'ranged' : 'melee';
      for (const L of levels) {
        const s = computeCombatStats(L, { melee: null, ranged: null, board: null, charm: null, [slot]: id });
        const power = slot === 'melee' ? s.meleePower : s.rangedPower;
        const ratio = power / playerPowerAt(L);
        expect(ratio, `${id} @L${L}`).toBeGreaterThan(0.83);
        expect(ratio, `${id} @L${L}`).toBeLessThan(1.15);
      }
    }
  });

  it('under- and over-gearing are felt (about ±25 %)', () => {
    const at = (L: number, id: string) =>
      computeCombatStats(L, { melee: id, ranged: null, board: null, charm: null }).meleePower / playerPowerAt(L);
    expect(at(6, 'fan_reed')).toBeLessThan(0.8); // still on the starter fan at L6
    expect(at(6, 'fan_reed')).toBeGreaterThan(0.65);
    expect(at(6, 'fan_bellsong')).toBeGreaterThan(1.15); // a rare fan one level up
    expect(at(9, 'fan_moonmoth')).toBeGreaterThan(1.1); // epic at level
    expect(at(9, 'fan_moonmoth')).toBeLessThan(1.3);
  });
});

describe('main quest pacing', () => {
  it('main-quest xp + expected kills reach L12 during mq10 (not before)', () => {
    const sim = simulateMainQuest();
    expect(sim.endLevel).toBe(12);
    expect(sim.startLevels.mq10).toBe(11);
  });

  it('each main quest starts at about its expected level', () => {
    const sim = simulateMainQuest();
    for (const id of MAIN_QUEST_IDS) {
      const want = QUESTS[id].level;
      expect(sim.startLevels[id], id).toBeGreaterThanOrEqual(want - 1);
      expect(sim.startLevels[id], id).toBeLessThanOrEqual(want + 1);
    }
  });

  it('quests provide roughly half of the xp to L12', () => {
    const sim = simulateMainQuest();
    const share = sim.questXp / xpForLevel(12);
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.5);
  });

  it('prints the pacing table', () => {
    const sim = simulateMainQuest();
    // eslint-disable-next-line no-console
    console.log('start levels', sim.startLevels, 'end xp', sim.xp, 'needed', xpForLevel(12), 'quest xp', sim.questXp);
  });
});
