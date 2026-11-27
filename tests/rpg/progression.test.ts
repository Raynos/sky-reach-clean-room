import { describe, expect, it } from 'vitest';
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
    for (let i = 0; i < p.kills; i++) xp += xpForKill(lvl, 'normal', levelForXp(xp), false);
    for (let i = 0; i < (p.elites?.count ?? 0); i++) xp += xpForKill(p.elites!.level, 'elite', levelForXp(xp), false);
    for (const b of p.bosses ?? []) xp += xpForKill(b.level, 'boss', levelForXp(xp), !!b.knockedOff);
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
    expect(xpForKill(3, 'normal', 3, true)).toBe(Math.round(mobXp(3) * 1.25));
    expect(xpForKill(3, 'rare', 3, false)).toBe(mobXp(3) * 3);
  });
});

describe('per-level stats', () => {
  it('hp goes 120 → 520', () => {
    expect(baseMaxHp(1)).toBe(120);
    expect(baseMaxHp(12)).toBe(520);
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
    expect(l12.meleePower).toBeGreaterThan(geared.meleePower * 4);
    expect(expectedMeleePower(12)).toBeGreaterThan(expectedMeleePower(1) * 4);
  });
});

describe('main quest pacing', () => {
  it('main-quest xp + expected kills reach L12 by mq10', () => {
    const sim = simulateMainQuest();
    expect(sim.endLevel).toBe(12);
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
    expect(share).toBeGreaterThan(0.35);
    expect(share).toBeLessThan(0.65);
  });

  it('prints the pacing table', () => {
    const sim = simulateMainQuest();
    // eslint-disable-next-line no-console
    console.log('start levels', sim.startLevels, 'end xp', sim.xp, 'needed', xpForLevel(12), 'quest xp', sim.questXp);
  });
});
