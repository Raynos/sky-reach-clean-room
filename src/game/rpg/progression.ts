/**
 * XP curve, per-level stats and derived combat stats.
 *
 * Balance (design bible):
 *  - same-level normal kills per level: ~14 (L1→2) rising to ~40 (L11→12)
 *  - player hp 120 at L1 → 520 at L12
 *  - quests provide roughly half of all xp.
 */
import type { PlayerCombatStats, Rank } from '../contracts';
import { ITEMS, refPower, RARITY_POWER, type ItemDef, type EquipSlot } from '../data/items';

export const MAX_LEVEL = 12;

/** Xp from one same-level normal kill. */
export function mobXp(level: number): number {
  return 10 + 4 * (level - 1);
}

/** Planned same-level normal kills to go from `level` to `level+1`. */
export function plannedKills(level: number): number {
  return Math.round(14 + (26 * (level - 1)) / 10);
}

/** Xp needed to go from `level` to `level + 1` (index 0 = L1→2). Rounded to tens. */
export const XP_TO_NEXT: readonly number[] = Array.from({ length: MAX_LEVEL - 1 }, (_, i) =>
  Math.round((plannedKills(i + 1) * mobXp(i + 1)) / 10) * 10,
);

/** Total xp at which `level` is reached. */
export function xpForLevel(level: number): number {
  let t = 0;
  for (let l = 1; l < level; l++) t += XP_TO_NEXT[l - 1];
  return t;
}

export function levelForXp(xp: number): number {
  let l = 1;
  while (l < MAX_LEVEL && xp >= xpForLevel(l + 1)) l++;
  return l;
}

export function xpToNext(level: number): number {
  return level >= MAX_LEVEL ? 0 : XP_TO_NEXT[level - 1];
}

export const RANK_XP: Record<Rank, number> = { normal: 1, rare: 3, elite: 6, boss: 15 };

/** Level-difference xp scale: +10%/level above (max +50%), −20%/level below (min 10%). */
export function levelDiffXpScale(enemyLevel: number, playerLevel: number): number {
  const d = enemyLevel - playerLevel;
  return d >= 0 ? Math.min(1 + 0.1 * d, 1.5) : Math.max(1 + 0.2 * d, 0.1);
}

export function xpForKill(enemyLevel: number, rank: Rank, playerLevel: number, knockedOff: boolean): number {
  const base = mobXp(enemyLevel) * RANK_XP[rank] * levelDiffXpScale(enemyLevel, playerLevel);
  return Math.max(1, Math.round(base * (knockedOff ? 1.25 : 1)));
}

/** Damage scale for level difference: ±10% per level, clamped ±50%. Positive diff = attacker higher. */
export function levelDiffDamageScale(attackerLevel: number, defenderLevel: number): number {
  const d = Math.max(-5, Math.min(5, attackerLevel - defenderLevel));
  return 1 + 0.1 * d;
}

// ───────────────────────── per-level base stats ─────────────────────────

export function baseMaxHp(level: number): number {
  return Math.round(120 + (400 * (level - 1)) / 11);
}
export function baseDefense(level: number): number {
  return 2 * (level - 1);
}
/** Flat power the player adds to any weapon hit at this level. */
export function levelPowerBonus(level: number): number {
  return level - 1;
}
export const UNARMED_POWER = 4;
export const BASE_CRIT = 0.05;
export const BASE_CRIT_MULT = 1.5;

/**
 * Reference melee power of a player wielding a level-appropriate uncommon fan.
 * Tuning hint for combat: a same-level normal should have ≈ 5 × this hp
 * (4–6 light fan hits).
 */
export function expectedMeleePower(level: number): number {
  return Math.round(refPower(level) * RARITY_POWER.uncommon + levelPowerBonus(level));
}

export interface RpgCombatStats extends PlayerCombatStats {
  /** Attack-speed multiplier of the melee weapon. */
  meleeSpeed: number;
  rangedSpeed: number;
  /** Move-speed bonus fraction (charms). */
  moveSpeedBonus: number;
  boardSpeed: number;
  boardBoosts: number;
  maxPumps: number;
  hawkCount: number;
  magazine: number;
  staminaBonus: number;
  markFind: number;
  regenBonus: number;
}

export type Equipped = Record<EquipSlot, string | null>;

function def(id: string | null): ItemDef | null {
  return id ? (ITEMS[id] ?? null) : null;
}

export function computeCombatStats(level: number, eq: Equipped): RpgCombatStats {
  const melee = def(eq.melee);
  const ranged = def(eq.ranged);
  const brd = def(eq.board);
  const ch = def(eq.charm);
  const lb = levelPowerBonus(level);
  const cs = ch?.stats ?? {};
  const knockW = melee?.stats.knock ?? 0;
  return {
    level,
    maxHp: baseMaxHp(level) + (cs.maxHp ?? 0),
    meleePower: (melee?.stats.power ?? UNARMED_POWER) + lb,
    rangedPower: ranged ? (ranged.stats.power ?? 0) + lb : 0,
    critChance: Math.min(0.75, BASE_CRIT + (melee?.stats.crit ?? 0) + (cs.crit ?? 0)),
    critMult: BASE_CRIT_MULT + (melee?.stats.critMult ?? 0) + (cs.critMult ?? 0),
    defense: baseDefense(level) + (cs.defense ?? 0),
    knockPower: 1 + knockW + (cs.knock ?? 0),
    meleeSpeed: melee?.stats.speed ?? 1,
    rangedSpeed: ranged?.stats.speed ?? 1,
    moveSpeedBonus: cs.speed ?? 0,
    boardSpeed: brd?.stats.boardSpeed ?? 1,
    boardBoosts: brd?.stats.boosts ?? 0,
    maxPumps: ranged?.stats.maxPumps ?? 0,
    hawkCount: ranged?.stats.hawkCount ?? 0,
    magazine: ranged?.stats.magazine ?? 0,
    staminaBonus: (brd?.stats.stamina ?? 0) + (cs.stamina ?? 0),
    markFind: cs.markFind ?? 0,
    regenBonus: cs.regen ?? 0,
  };
}

/** Ranged crit for a ranged weapon (the ranged weapon's own crit stats instead of the melee's). */
export function rangedCrit(level: number, eq: Equipped): { critChance: number; critMult: number } {
  const ranged = def(eq.ranged);
  const cs = def(eq.charm)?.stats ?? {};
  return {
    critChance: Math.min(0.75, BASE_CRIT + (ranged?.stats.crit ?? 0) + (cs.crit ?? 0)),
    critMult: BASE_CRIT_MULT + (ranged?.stats.critMult ?? 0) + (cs.critMult ?? 0),
  };
}
