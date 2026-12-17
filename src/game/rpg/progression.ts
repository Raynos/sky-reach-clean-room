/**
 * XP curve, per-level stats and derived combat stats.
 *
 * Balance (design bible); the formulas themselves live in data/enemies.ts
 * (combat balance) and data/items.ts (weapon power) so both layers agree:
 *  - same-level normal kills per level: ~14 (L1→2) rising to ~40 (L11→12)
 *  - player hp 120 at L1 → 520 at L12 (playerMaxHpAt)
 *  - meleePower with a level-appropriate weapon ≈ playerPowerAt(L) = 10 + 3.2·L
 *  - defense 4·L (+ charm); damage taken = raw · 100 / (100 + defense), nothing
 *    else (combat already applied the level-difference factor)
 *  - kill xp = combat's `enemyXp` × the player-level gap scale below
 *  - quests provide roughly half of all xp.
 */
import type { PlayerCombatStats, Rank } from '../contracts';
import {
  ENEMY_DEFS, enemyXp, normalXpAt, playerDefenseAt, playerMaxHpAt, playerPowerAt, RANK_XP,
} from '../data/enemies';
import { ITEMS, levelPowerBonus, type ItemDef, type EquipSlot } from '../data/items';

export { levelPowerBonus } from '../data/items';

export const MAX_LEVEL = 12;

/** Xp from one same-level normal kill (combat's `normalXpAt`). */
export function mobXp(level: number): number {
  return normalXpAt(level);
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

/** Level-difference xp scale: +10%/level above (max +50%), −20%/level below (min 10%). */
export function levelDiffXpScale(enemyLevel: number, playerLevel: number): number {
  const d = enemyLevel - playerLevel;
  return d >= 0 ? Math.min(1 + 0.1 * d, 1.5) : Math.max(1 + 0.2 * d, 0.1);
}

/** What the xp maths needs to know about a kill. */
export interface XpKill {
  defId: string;
  rank: Rank;
  level: number;
}

/**
 * Xp for a kill: combat's `enemyXp(def, level, knockedOff)` scaled by the
 * player-vs-enemy level gap. Unknown defs fall back to a xpMul 1.0 enemy of
 * the given rank.
 */
export function xpForKill(e: XpKill, playerLevel: number, knockedOff: boolean): number {
  const def = ENEMY_DEFS[e.defId];
  const base = def
    ? enemyXp(def, e.level, knockedOff)
    : normalXpAt(e.level) * RANK_XP[e.rank] * (knockedOff ? 1.25 : 1);
  return Math.max(1, Math.round(base * levelDiffXpScale(e.level, playerLevel)));
}

// ───────────────────────── per-level base stats ─────────────────────────

export function baseMaxHp(level: number): number {
  return Math.round(playerMaxHpAt(level));
}
/** Level-appropriate defense lives on the player (there is no armour slot); charms add on top. */
export function baseDefense(level: number): number {
  return playerDefenseAt(level);
}
/** Unarmed: a level-1 stick, plus the level bonus. */
export const UNARMED_POWER = 6;
export const BASE_CRIT = 0.05;
export const BASE_CRIT_MULT = 1.5;

/**
 * Melee power of a player wielding a level-appropriate (common, same-level)
 * fan: exactly combat's `playerPowerAt`. A same-level normal has ≈ 5× this hp.
 */
export function expectedMeleePower(level: number): number {
  return playerPowerAt(level);
}

/**
 * Melee/ranged power of a weapon in the player's hands: weapon power + level
 * bonus. Class-neutral (the swing table / shot multipliers carry the class).
 */
export function wieldedPower(item: ItemDef | null, level: number): number {
  return (item ? (item.stats.power ?? 0) : UNARMED_POWER) + levelPowerBonus(level);
}

export interface RpgCombatStats extends PlayerCombatStats {
  rangedCritChance: number;
  rangedCritMult: number;
  rangedKnockPower: number;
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
  const cs = ch?.stats ?? {};
  const knockW = melee?.stats.knock ?? 0;
  const rc = rangedCrit(level, eq);
  return {
    level,
    maxHp: baseMaxHp(level) + (cs.maxHp ?? 0),
    meleePower: wieldedPower(melee, level),
    rangedPower: ranged ? wieldedPower(ranged, level) : 0,
    rangedCritChance: rc.critChance,
    rangedCritMult: rc.critMult,
    rangedKnockPower: 1 + (ranged?.stats.knock ?? 0) + (cs.knock ?? 0),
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
