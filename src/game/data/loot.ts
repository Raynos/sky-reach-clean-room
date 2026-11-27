/**
 * Loot tables. Keyed by enemy kind (materials, kind-specific gear), by rare
 * variant defId (extras), by named elite / boss defId (signature drops), plus
 * per-rank rules (marks, gear odds, rarity weights).
 */
import type { EnemyKind, Rank, Rarity } from '../contracts';

export interface DropEntry {
  item: string;
  /** 0..1 */
  chance: number;
  min?: number;
  max?: number;
  /** Only drops while this quest wants the item (active collect objective). */
  quest?: string;
}

/** Materials and kind-specific gear for every member of a kind. */
export const KIND_DROPS: Partial<Record<EnemyKind, DropEntry[]>> = {
  goat: [
    { item: 'goat_horn', chance: 0.45, min: 1, max: 2 },
    { item: 'goat_bell', chance: 0.45, quest: 'sq_goats' },
  ],
  wisp: [
    { item: 'windglass', chance: 0.65, min: 1, max: 2 },
    { item: 'lamp_oil', chance: 0.5, quest: 'sq_lanterns' },
  ],
  kiteRaider: [
    { item: 'kite_silk', chance: 0.4, min: 1, max: 2 },
    { item: 'suli_silk', chance: 0.5, quest: 'sq_suli' },
  ],
  deckhand: [
    { item: 'kite_silk', chance: 0.2 },
    { item: 'powder_pouch', chance: 0.15 },
  ],
  gunner: [
    { item: 'powder_pouch', chance: 0.35 },
    { item: 'pistol_spark', chance: 0.05 },
  ],
  bombardier: [{ item: 'powder_pouch', chance: 0.5, min: 1, max: 2 }],
  brute: [
    { item: 'skywood', chance: 0.2 },
    { item: 'maul_anchor', chance: 0.03 },
  ],
  skyray: [
    { item: 'ray_fin', chance: 0.4 },
    { item: 'torn_net', chance: 0.55, quest: 'sq_nets' },
  ],
  gloomwing: [{ item: 'gloom_dust', chance: 0.45 }],
  rootling: [
    { item: 'skywood', chance: 0.4 },
    { item: 'glowcap', chance: 0.3, min: 1, max: 2 },
  ],
  sentinel: [{ item: 'keel_shard', chance: 0.25 }],
  stormcrow: [
    { item: 'storm_feather', chance: 0.45 },
    { item: 'xbow_thunder', chance: 0.02 },
  ],
};

/** Extra drops for rare variants (on top of the boosted kind drops). */
export const RARE_DROPS: Record<string, DropEntry[]> = {
  goat_rare: [{ item: 'charm_hornknot', chance: 0.15 }],
  wisp_rare: [{ item: 'windglass', chance: 1, min: 2, max: 4 }],
  kite_raider_rare: [{ item: 'kite_silk', chance: 1, min: 2, max: 3 }],
  deckhand_rare: [{ item: 'charm_rope', chance: 0.12 }],
  gunner_rare: [{ item: 'pistol_deadeye', chance: 0.15 }],
  bombardier_rare: [{ item: 'powder_pouch', chance: 1, min: 2, max: 4 }],
  brute_rare: [{ item: 'maul_anchor', chance: 0.2 }],
  skyray_rare: [{ item: 'ray_fin', chance: 1, min: 2, max: 3 }],
  gloomwing_rare: [{ item: 'charm_gloomdust', chance: 0.15 }],
  rootling_rare: [{ item: 'glowcap', chance: 1, min: 3, max: 5 }],
  sentinel_rare: [{ item: 'charm_keelheart', chance: 0.1 }],
  stormcrow_rare: [
    { item: 'xbow_thunder', chance: 0.12 },
    { item: 'maul_thunder', chance: 0.05 },
  ],
};

/** Named elites and bosses. Bosses' 1.0 entries are their guaranteed signature drops. */
export const SIGNATURE_DROPS: Record<string, DropEntry[]> = {
  elite_butterhorn: [{ item: 'fan_hornrib', chance: 0.6 }, { item: 'goat_horn', chance: 1, min: 3, max: 4 }],
  elite_meg: [{ item: 'fan_lantern', chance: 0.5 }, { item: 'windglass', chance: 1, min: 4, max: 6 }],
  elite_jory: [{ item: 'xbow_dock', chance: 0.5 }, { item: 'kite_silk', chance: 1, min: 4, max: 5 }],
  elite_tollkeeper: [{ item: 'charm_keelheart', chance: 0.6 }, { item: 'keel_shard', chance: 1, min: 2, max: 3 }],
  elite_mothergloom: [{ item: 'fan_moonmoth', chance: 0.5 }, { item: 'gloom_dust', chance: 1, min: 4, max: 6 }],
  elite_sunscale: [{ item: 'hawk_silkwing', chance: 0.4 }, { item: 'ray_fin', chance: 1, min: 4, max: 5 }],
  elite_pell: [{ item: 'pistol_sergeant', chance: 0.6 }, { item: 'powder_pouch', chance: 1, min: 3, max: 4 }],
  elite_skyrender: [
    { item: 'xbow_thunder', chance: 0.5 },
    { item: 'xbow_galebreaker', chance: 0.25 },
    { item: 'storm_feather', chance: 1, min: 4, max: 6 },
  ],
  elite_ember: [{ item: 'maul_anchor', chance: 0.5 }, { item: 'skywood', chance: 1, min: 2, max: 3 }],
  elite_gale: [{ item: 'fan_crowquill', chance: 0.5 }, { item: 'storm_feather', chance: 1, min: 2, max: 3 }],
  elite_echo: [{ item: 'glaive_heights', chance: 0.5 }, { item: 'keel_shard', chance: 1, min: 2, max: 3 }],
  boss_keelwarden: [
    { item: 'glaive_keel', chance: 1 },
    { item: 'keel_shard', chance: 1, min: 4, max: 6 },
    { item: 'charm_keelheart', chance: 0.35 },
  ],
  boss_grask: [
    { item: 'glaive_tempest', chance: 1 },
    { item: 'charm_ironlung', chance: 0.5 },
    { item: 'powder_pouch', chance: 1, min: 4, max: 6 },
  ],
  boss_vane: [
    { item: 'fan_dawn', chance: 1 },
    { item: 'glaive_crown', chance: 0.5 },
    { item: 'storm_feather', chance: 1, min: 5, max: 8 },
  ],
  boss_zephra: [],
};

export interface RankRule {
  /** Multiplier on base marks (2 + 1.5 × level). */
  marks: number;
  /** Chance of a random gear roll. */
  gearChance: number;
  gearRolls: number;
  rarity: Partial<Record<Rarity, number>>;
  /** Chance of a level-appropriate tonic. */
  tonicChance: number;
  berryChance: number;
  /** Multiplier on kind material chances. */
  materialBoost: number;
}

export const RANK_RULES: Record<Rank, RankRule> = {
  normal: {
    marks: 1, gearChance: 0.04, gearRolls: 1, tonicChance: 0.07, berryChance: 0.05, materialBoost: 1,
    rarity: { common: 60, uncommon: 32, rare: 7, epic: 1 },
  },
  rare: {
    marks: 3, gearChance: 0.3, gearRolls: 1, tonicChance: 0.2, berryChance: 0.1, materialBoost: 1.5,
    rarity: { uncommon: 55, rare: 38, epic: 7 },
  },
  elite: {
    marks: 8, gearChance: 1, gearRolls: 1, tonicChance: 0.5, berryChance: 0.3, materialBoost: 2,
    rarity: { rare: 75, epic: 25 },
  },
  boss: {
    marks: 30, gearChance: 1, gearRolls: 2, tonicChance: 1, berryChance: 0.5, materialBoost: 2,
    rarity: { rare: 50, epic: 50 },
  },
};

/** Treasure caches (collectible chests): rolled at the player's level. */
export const CACHE_RULE: RankRule = {
  marks: 6, gearChance: 0.35, gearRolls: 1, tonicChance: 0.6, berryChance: 0.5, materialBoost: 1,
  rarity: { uncommon: 60, rare: 33, epic: 7 },
};
export const CACHE_MATERIALS = ['windglass', 'kite_silk', 'skywood', 'ray_fin', 'gloom_dust', 'keel_shard', 'storm_feather', 'glowcap'];

/** Defs that never roll random gear (freed spirits do not carry swords). */
export const NO_RANDOM_GEAR = new Set(['boss_zephra']);

export function tonicForLevel(level: number): string {
  return level >= 9 ? 'tonic_major' : level >= 5 ? 'tonic' : 'tonic_minor';
}

export function baseMarks(level: number): number {
  return 2 + 1.5 * level;
}

/** Defs that are the target of a gear-level window [level-3, level+1]. */
export const GEAR_WINDOW = { below: 3, above: 1 };
