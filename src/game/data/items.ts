/**
 * Item database for Sky Reach.
 *
 * Every item the rpg layer knows about lives here. Weapon power numbers are
 * derived from `weaponBasePower(effective level)` so gear scales smoothly
 * across levels 1–12 and agrees with the combat balance in data/enemies.ts:
 * weapon power + levelPowerBonus(player level) = playerPowerAt(L) for a common
 * fan of the player's level. Rarity counts as extra weapon levels.
 *
 * Icon keys (the HUD maps each to a glyph) — the fixed set is `ICON_KEYS`.
 */
import type { Rarity, WeaponClass, WeaponSlot } from '../contracts';
import { playerPowerAt } from './enemies';

export const ICON_KEYS = [
  'fan', 'glaive', 'maul', 'crossbow', 'hawk', 'flintlock', 'board', 'charm',
  'tonic', 'berry', 'glass', 'horn', 'silk', 'wood', 'fin', 'dust', 'shard',
  'feather', 'scroll', 'chime', 'satchel', 'net', 'crate', 'oil', 'bell',
] as const;
export type IconKey = (typeof ICON_KEYS)[number];

export type ItemKind = 'weapon' | 'board' | 'charm' | 'consumable' | 'material' | 'quest';
export type EquipSlot = 'melee' | 'ranged' | 'board' | 'charm';

export interface ItemStats {
  /** Weapons: base damage of one light hit / one shot at full strength. */
  power?: number;
  /** + crit chance (0..1). */
  crit?: number;
  /** + crit multiplier (0.2 = +0.2×). */
  critMult?: number;
  /** + knockback multiplier (0.1 = +10%). */
  knock?: number;
  /** Weapons: attack-speed multiplier (1 = normal). Charms: move speed bonus (0.05 = +5%). */
  speed?: number;
  defense?: number;
  maxHp?: number;
  /** Crossbow: maximum pumps. */
  maxPumps?: number;
  /** Hawk launcher: hawks aloft at once. */
  hawkCount?: number;
  /** Flintlock: shots per reload. */
  magazine?: number;
  /** Board: speed multiplier. */
  boardSpeed?: number;
  /** Board: boost charges. */
  boosts?: number;
  /** + fraction of extra marks from kills (0.1 = +10%). */
  markFind?: number;
  /** + out-of-combat regen multiplier (0.25 = +25%). */
  regen?: number;
  /** + max stamina (fraction). */
  stamina?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  rarity: Rarity;
  kind: ItemKind;
  weaponClass?: WeaponClass;
  /** Equipment slot (weapons: melee/ranged; boards: board; charms: charm). */
  slot?: EquipSlot;
  /** Level requirement to equip / suggested level. */
  level: number;
  stats: ItemStats;
  /** Marks a shop pays. 0 = cannot be sold. */
  sell: number;
  /** Marks a shop asks (when stocked). */
  buy: number;
  icon: IconKey;
  desc: string;
  /** Max stack size (gear 1). */
  stack: number;
  /** Excluded from random gear rolls (quest rewards, signature drops). */
  noDrop?: boolean;
  /** Consumables. */
  heal?: { fraction: number; duration: number };
  stamina?: boolean;
}

// ───────────────────────── scaling helpers ─────────────────────────

/**
 * Share of the per-level power growth carried by the weapon (the rest comes
 * from the player's own level, see `levelPowerBonus`).
 */
export const WEAPON_GROWTH_SHARE = 0.5;
const POWER_PER_LEVEL = playerPowerAt(2) - playerPowerAt(1);

/** Rarity counts as this many extra weapon levels. */
export const RARITY_LEVELS: Record<Rarity, number> = {
  common: 0,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

/** Power a weapon of effective level `e` contributes (before the player's level bonus). */
export function weaponBasePower(e: number): number {
  return playerPowerAt(1) + WEAPON_GROWTH_SHARE * POWER_PER_LEVEL * (e - 1);
}

/** Flat power the player's level adds to whatever weapon is wielded. */
export function levelPowerBonus(level: number): number {
  return (1 - WEAPON_GROWTH_SHARE) * POWER_PER_LEVEL * (level - 1);
}

/** Effective level of a weapon: item level + rarity steps. */
export function effectiveLevel(level: number, rarity: Rarity): number {
  return level + RARITY_LEVELS[rarity];
}
const RARITY_PRICE: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 4, epic: 8, legendary: 16 };
export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

/*
 * Weapon power is class-neutral: how hard a glaive / maul swing or a bolt /
 * spark / hawk lands relative to a fan's light hit is set once, by the swing
 * table in the player controller (`MeleeSweep.power`: glaive light 1.55, maul
 * 2.9 …) and the shot multipliers in combat/projectiles.ts. A class factor
 * here would count twice.
 */
const CLASS_SPEED: Record<WeaponClass, number> = {
  fan: 1, glaive: 0.8, maul: 0.6, crossbow: 1, hawk: 1, flintlock: 1,
};
const CLASS_SLOT: Record<WeaponClass, WeaponSlot> = {
  fan: 'melee', glaive: 'melee', maul: 'melee', crossbow: 'ranged', hawk: 'ranged', flintlock: 'ranged',
};
const CLASS_ICON: Record<WeaponClass, IconKey> = {
  fan: 'fan', glaive: 'glaive', maul: 'maul', crossbow: 'crossbow', hawk: 'hawk', flintlock: 'flintlock',
};

function price(level: number, rarity: Rarity, kindMult: number): number {
  return Math.round(12 * Math.pow(1.25, level - 1) * RARITY_PRICE[rarity] * kindMult);
}

interface GearOpts {
  stats?: ItemStats;
  noDrop?: boolean;
  buy?: number;
  sell?: number;
}

function weapon(
  id: string, name: string, rarity: Rarity, cls: WeaponClass, level: number, desc: string, o: GearOpts = {},
): ItemDef {
  const power = Math.round(weaponBasePower(effectiveLevel(level, rarity)) * 10) / 10;
  const defaults: ItemStats = { power, speed: CLASS_SPEED[cls] };
  if (cls === 'crossbow') defaults.maxPumps = 3;
  if (cls === 'hawk') defaults.hawkCount = 3;
  if (cls === 'flintlock') defaults.magazine = 6;
  const buy = o.buy ?? price(level, rarity, 1.5);
  return {
    id, name, rarity, kind: 'weapon', weaponClass: cls, slot: CLASS_SLOT[cls], level,
    stats: { ...defaults, ...o.stats }, sell: o.sell ?? Math.max(1, Math.round(buy / 4)), buy,
    icon: CLASS_ICON[cls], desc, stack: 1, noDrop: o.noDrop,
  };
}

function board(id: string, name: string, rarity: Rarity, level: number, stats: ItemStats, desc: string, o: GearOpts = {}): ItemDef {
  const buy = o.buy ?? price(level, rarity, 2);
  return {
    id, name, rarity, kind: 'board', slot: 'board', level, stats, sell: o.sell ?? Math.round(buy / 4), buy,
    icon: 'board', desc, stack: 1, noDrop: o.noDrop ?? true,
  };
}

function charm(id: string, name: string, rarity: Rarity, level: number, stats: ItemStats, desc: string, o: GearOpts = {}): ItemDef {
  const buy = o.buy ?? price(level, rarity, 1.2);
  return {
    id, name, rarity, kind: 'charm', slot: 'charm', level, stats, sell: o.sell ?? Math.round(buy / 4), buy,
    icon: 'charm', desc, stack: 1, noDrop: o.noDrop,
  };
}

function material(id: string, name: string, rarity: Rarity, level: number, sell: number, icon: IconKey, desc: string): ItemDef {
  return { id, name, rarity, kind: 'material', level, stats: {}, sell, buy: sell * 4, icon, desc, stack: 99 };
}

function questItem(id: string, name: string, icon: IconKey, desc: string, stack = 1): ItemDef {
  return { id, name, rarity: 'rare', kind: 'quest', level: 1, stats: {}, sell: 0, buy: 0, icon, desc, stack, noDrop: true };
}

// ───────────────────────── the list ─────────────────────────

const LIST: ItemDef[] = [
  // ── war fans ──
  weapon('fan_reed', 'Reed Fan', 'common', 'fan', 1,
    'Marsh-reed ribs and sailcloth. Every warden learns on one, and every warden remembers the blisters.', { noDrop: true, sell: 0, stats: { knock: 0.05 } }),
  weapon('fan_paper', 'Paperbark Fan', 'common', 'fan', 2,
    'Folded from orchard bark. It smells of apples when it swings.'),
  weapon('fan_gale', 'Galewing Fan', 'uncommon', 'fan', 3,
    'Ilse re-ribbed it with gull-bone and stubbornness. The Gust sleeps in its folds.', { noDrop: true, stats: { knock: 0.1 } }),
  weapon('fan_hornrib', 'Hornrib Fan', 'uncommon', 'fan', 4,
    'Cragram horn, split thin as paper. It still wants to charge at things.', { stats: { knock: 0.15 } }),
  weapon('fan_lantern', 'Lamplit Fan', 'uncommon', 'fan', 5,
    'Its vanes hold a faint ember-glow, like a lantern that refuses to go out.', { stats: { crit: 0.03 } }),
  weapon('fan_mossleaf', 'Mossleaf Fan', 'rare', 'fan', 6,
    'Grown, not made: a leaf from Old Mossback\'s back that never wilted.', { stats: { speed: 1.08 } }),
  weapon('fan_bellsong', 'Bellsong Fan', 'rare', 'fan', 7,
    'Strike with it and the Belfry answers, faintly, from far below.', { stats: { crit: 0.04, knock: 0.1 } }),
  weapon('fan_storm', 'Stormfeather Fan', 'rare', 'fan', 8,
    'Stormcrow quills bound in brass. Your hair stands on end when you open it.', { stats: { crit: 0.05, knock: 0.15 } }),
  weapon('fan_moonmoth', 'Moonmoth Fan', 'epic', 'fan', 9,
    'Mother Gloom\'s own wing-dust, pressed between silk. It flutters even when still.', { stats: { speed: 1.12, crit: 0.05 } }),
  weapon('fan_crowquill', 'Crowquill Fan', 'rare', 'fan', 10,
    'Black as a thundercloud and twice as loud.', { stats: { knock: 0.2 } }),
  weapon('fan_heights', 'Highwind Fan', 'rare', 'fan', 11,
    'Shrine-blessed cloth that hums a note only the wind can hear.', { stats: { crit: 0.05, speed: 1.05 } }),
  weapon('fan_dawn', 'Dawnsong Fan', 'epic', 'fan', 12,
    'Gold leaf over storm-silk. When it opens, the evening light seems to lean toward it.', { noDrop: true, stats: { crit: 0.08, critMult: 0.2, knock: 0.25 } }),

  // ── glaives ──
  weapon('glaive_pruning', 'Pruning Glaive', 'common', 'glaive', 2,
    'An orchard hook on a long ash pole. Dell swears it was for apples.'),
  weapon('glaive_drift', 'Driftwood Glaive', 'uncommon', 'glaive', 3,
    'A cloud-bleached branch with a fisher\'s blade lashed on. Light, long, and patient.'),
  weapon('glaive_lamplighter', "Lamplighter's Pole", 'uncommon', 'glaive', 5,
    'Fenn lit a thousand lamps with this. Now it puts out other things.', { stats: { knock: 0.1 } }),
  weapon('glaive_keel', 'Keelstone Glaive', 'rare', 'glaive', 6,
    'Carved from the Rootvault\'s keel. Heavy as an island\'s memory.', { noDrop: true, stats: { knock: 0.2 } }),
  weapon('glaive_gloamreed', 'Gloamreed Glaive', 'uncommon', 'glaive', 7,
    'Underglow reed, cured in mushroom-light. It sings when it whirls.'),
  weapon('glaive_heights', 'Heightsteel Glaive', 'rare', 'glaive', 9,
    'Forged where the air is thin and the anvils are colder than the smiths.', { stats: { crit: 0.04 } }),
  weapon('glaive_tempest', 'Tempest Glaive', 'epic', 'glaive', 10,
    'Grask\'s boarding-pike, balanced at last. Lightning keeps trying to come home to it.', { noDrop: true, stats: { crit: 0.05, knock: 0.25 } }),
  weapon('glaive_crown', 'Crownspire Glaive', 'epic', 'glaive', 12,
    'A shard of the Storm Crown on a staff of wind-polished bone.', { stats: { crit: 0.06, knock: 0.2 } }),

  // ── mauls ──
  weapon('maul_mallet', 'Millstone Mallet', 'uncommon', 'maul', 4,
    'Dell\'s grain-mallet. It has opinions about fence posts and pirates alike.', { noDrop: true, stats: { knock: 0.2 } }),
  weapon('maul_anchor', 'Anchor Maul', 'rare', 'maul', 8,
    'Half an anchor, all bad news. Brutes carry these to settle arguments.', { stats: { knock: 0.35 } }),
  weapon('maul_thunder', 'Thunderhead Maul', 'epic', 'maul', 11,
    'Every slam rolls like distant weather.', { stats: { knock: 0.4, crit: 0.03 } }),

  // ── crossbows ──
  weapon('xbow_practice', 'Corwin’s Practice Kit', 'common', 'crossbow', 1,
    'A dock crossbow with brass-fastener sights. Corwin keeps it for wardens on the Crown.', { noDrop: true, sell: 0 }),
  weapon('xbow_reed', 'Reedstring Crossbow', 'common', 'crossbow', 2,
    'A child\'s bird-scarer with ambitions. Two pumps and a prayer.', { stats: { maxPumps: 2 } }),
  weapon('xbow_bellows', 'Bellows Crossbow', 'uncommon', 'crossbow', 3,
    'Leather lungs, brass throat. Pump it thrice and it bellows a foe right off its feet.', { noDrop: true, stats: { knock: 0.1 } }),
  weapon('xbow_dock', "Dockhand's Crossbow", 'uncommon', 'crossbow', 5,
    'Built for shooting mooring lines across gaps. Works just as well on raiders.', { stats: { crit: 0.03 } }),
  weapon('xbow_thunder', 'Thunderlung Crossbow', 'rare', 'crossbow', 8,
    'Its bellows are a stormcrow\'s air-sac. A full pump cracks like thunder.', { stats: { knock: 0.25 } }),
  weapon('xbow_galebreaker', 'Galebreaker', 'epic', 'crossbow', 11,
    'Four pumps. A bolt from it has been seen to part a cloud.', { stats: { maxPumps: 4, knock: 0.3, crit: 0.04 } }),

  // ── hawk-kite launchers ──
  weapon('hawk_paper', 'Hawk-Kite Launcher', 'rare', 'hawk', 7,
    'Suli folds every hawk by hand and whispers a name into each wing.', { noDrop: true }),
  weapon('hawk_silkwing', 'Silkwing Launcher', 'rare', 'hawk', 9,
    'Kite-silk hawks, quicker on the wind and sharper on the dive.', { stats: { speed: 1.1 } }),
  weapon('hawk_gilded', 'Gilded Hawk Launcher', 'epic', 'hawk', 11,
    'Gold-leaf hawks that circle like sparks. Four at once, if you are bold.', { noDrop: true, stats: { hawkCount: 4, crit: 0.05 } }),

  // ── flintlocks ──
  weapon('pistol_spark', 'Spark Flintlock', 'uncommon', 'flintlock', 6,
    'A Gull gunner\'s sidearm, still warm. Six quick barks, then a fiddly reload.'),
  weapon('pistol_pepperbox', "Quill's Pepperbox", 'rare', 'flintlock', 7,
    'Eight barrels, no questions asked. Quill swears it fell off a sky ship.', { noDrop: true, stats: { magazine: 8 } }),
  weapon('pistol_deadeye', "Deadeye's Flintlock", 'rare', 'flintlock', 9,
    'Long barrel, steady hand. The sight is notched once per pirate captain.', { stats: { crit: 0.08, critMult: 0.15 } }),
  weapon('pistol_sergeant', "Sergeant's Longpiece", 'epic', 'flintlock', 10,
    'Gunnery Sergeant Pell\'s pride. It does not miss; it is disappointed.', { stats: { crit: 0.1, critMult: 0.2, magazine: 7 } }),

  // ── boards ──
  board('board_plank', "Tam's Plank", 'common', 1, { boardSpeed: 1, boosts: 2 },
    'The spare Brisa kicked uphill for you. Sanded smooth, with a glowglass keel and two boosts of courage.', { noDrop: true, buy: 0, sell: 0 }),
  board('board_swift', 'Swiftwing Board', 'uncommon', 5, { boardSpeed: 1.15, boosts: 3 },
    'Lighter, quicker, and only a little bit unstable. Tam calls that "character".'),
  board('board_kite', 'Kitewing Board', 'rare', 7, { boardSpeed: 1.22, boosts: 3, stamina: 0.1 },
    'A board with a kite-sail rigged under the nose. It glides when it should be falling.'),
  board('board_gale', 'Galeheart Board', 'rare', 9, { boardSpeed: 1.3, boosts: 4 },
    'A windglass heart, hand-tuned. It hums when a wind river is near.'),

  // ── charms ──
  charm('charm_acorn', 'Lucky Acorn', 'common', 1, { crit: 0.03 },
    'From the one oak in the Reach. Rub it before a hard swing.'),
  charm('charm_pocket_bell', 'Ora’s Pocket Bell', 'uncommon', 2, { maxHp: 16, stamina: 0.12 },
    'Ora’s own little bell. The clear note steadies your breath on a long climb.', { noDrop: true }),
  charm('charm_basket_clasp', 'Gusset’s Brass Clasp', 'uncommon', 2, { defense: 4, knock: 0.1 },
    'A spare buckle off Bartleby’s ballast strap. Good for bracing into a hard swing.', { noDrop: true, buy: 28 }),
  charm('charm_hornknot', 'Goathorn Knot', 'uncommon', 3, { knock: 0.15 },
    'A Cragram horn tied in a sailor\'s knot. Things you hit stay hit.'),
  charm('charm_spyglass', "Pim's Spare Lens", 'uncommon', 4, { crit: 0.05 },
    'A cracked spyglass lens on a string. You see weak spots a heartbeat sooner.', { noDrop: true }),
  charm('charm_lantern', 'Lantern Ember', 'uncommon', 5, { maxHp: 30, regen: 0.25 },
    'A coal from Fenn\'s oldest lamp, cupped in brass. Warm in your pocket, warmer in your chest.', { noDrop: true }),
  charm('charm_compass', "Smuggler's Compass", 'rare', 5, { markFind: 0.2 },
    'It never points north. It points at money.', { noDrop: true }),
  charm('charm_cloudshell', 'Cloudshell', 'uncommon', 6, { defense: 12 },
    'A fisher\'s ward against the long fall. Hold it to your ear: the clouds are breathing.', { noDrop: true }),
  charm('charm_bell', 'Little Belfry Bell', 'rare', 7, { maxHp: 40, defense: 8 },
    'Rings by itself when trouble is close. Mostly it rings.', { noDrop: true }),
  charm('charm_gloomdust', 'Gloomdust Vial', 'uncommon', 7, { crit: 0.04, speed: 0.04 },
    'Shake it and the dust swirls like a swarm deciding something.'),
  charm('charm_keelheart', 'Keelstone Heart', 'rare', 7, { defense: 15, maxHp: 25 },
    'A fist of keel-rock, still faintly warm from the island it held up.'),
  charm('charm_feather', 'Stormcrow Feather', 'rare', 8, { critMult: 0.25, crit: 0.03 },
    'Static crawls along the vane. Hesk says it remembers the sky before the theft.', { noDrop: true }),
  charm('charm_rope', 'Sailor\'s Monkey-Fist', 'uncommon', 8, { knock: 0.2, stamina: 0.1 },
    'A heavy knot on a short line. Pirates swing these. So can you.'),
  charm('charm_mossback', "Mossback's Barnacle", 'epic', 9, { maxHp: 60, regen: 0.5 },
    'Pried gently from the leviathan\'s hide. It hums a slow, enormous song.'),
  charm('charm_ironlung', 'Ironlung Bellows-Valve', 'rare', 10, { defense: 20, stamina: 0.15 },
    'Grask breathed through this. You will breathe easier for it.'),
  charm('charm_windsong', 'Windsong Charm', 'epic', 6, { crit: 0.05, speed: 0.05, stamina: 0.1 },
    'Thirty chimes\' worth of wind, braided into one. It hums every song at once.', { noDrop: true }),
  charm('charm_horizon', 'Horizon Glass', 'epic', 6, { crit: 0.06, critMult: 0.15 },
    'A lens ground from the clearest vista in the Reach. Everything looks reachable through it.', { noDrop: true }),
  charm('charm_hoard', "Hoarder's Key", 'epic', 6, { markFind: 0.35, defense: 6 },
    'It opens no lock in particular. Treasure seems to find it anyway.', { noDrop: true }),
  charm('charm_zephra', "Zephra's Scale", 'epic', 12, { crit: 0.06, critMult: 0.2, speed: 0.06 },
    'Given freely by the freed. It is cool, and it is never quite still.', { noDrop: true }),
  charm('charm_watch', 'Night Watch', 'epic', 9, { crit: 0.06, stamina: 0.2, knock: 0.15 },
    'Wick fitted a stone for every name you crossed off. At dusk the little owl opens both eyes.', { noDrop: true, sell: 0 }),

  // ── consumables ──
  {
    id: 'tonic_minor', name: 'Minor Tonic', rarity: 'common', kind: 'consumable', level: 1, stats: {},
    sell: 3, buy: 12, icon: 'tonic', stack: 20, heal: { fraction: 0.35, duration: 4 },
    desc: 'Honey, mint and a pinch of cloud. Mends 35% of your health over 4 seconds.',
  },
  {
    id: 'tonic', name: 'Tonic', rarity: 'uncommon', kind: 'consumable', level: 4, stats: {},
    sell: 8, buy: 32, icon: 'tonic', stack: 20, heal: { fraction: 0.6, duration: 4 },
    desc: 'Ora\'s own recipe; she will not tell you what is in it. Mends 60% over 4 seconds.',
  },
  {
    id: 'tonic_major', name: 'Major Tonic', rarity: 'rare', kind: 'consumable', level: 8, stats: {},
    sell: 20, buy: 80, icon: 'tonic', stack: 20, heal: { fraction: 1, duration: 4 },
    desc: 'Glows faintly, tastes of lightning. Mends you completely over 4 seconds.',
  },
  {
    id: 'gustberry', name: 'Gustberry', rarity: 'common', kind: 'consumable', level: 1, stats: {},
    sell: 2, buy: 8, icon: 'berry', stack: 20, stamina: true,
    desc: 'Tart, fizzy, gone in one bite. Refills your stamina at once.',
  },

  // ── materials ──
  material('windglass', 'Windglass', 'common', 2, 4, 'glass', 'A sliver of solid breeze. Zephyrlings shed it like dandelion seed.'),
  material('goat_horn', 'Cragram Horn', 'common', 1, 3, 'horn', 'Curled, scuffed, and still smelling faintly of goat.'),
  material('kite_silk', 'Kite Silk', 'common', 3, 6, 'silk', 'Pirate sail-silk, red as a sunset and twice as hard to tear.'),
  material('skywood', 'Skywood', 'common', 4, 6, 'wood', 'Root-timber that floats if you let go of it. Do not let go of it.'),
  material('ray_fin', 'Driftray Fin', 'uncommon', 4, 9, 'fin', 'Translucent and supple. Board-wrights pay well for these.'),
  material('gloom_dust', 'Gloom Dust', 'uncommon', 5, 10, 'dust', 'Shimmering bat-dust from the Underglow. Sneeze-inducing.'),
  material('keel_shard', 'Keel Shard', 'rare', 6, 18, 'shard', 'Runed stone from an island\'s heart. It is heavier than it looks, and it looks heavy.'),
  material('storm_feather', 'Storm Feather', 'uncommon', 8, 14, 'feather', 'Crackles in the hand. Leaves your fingers tingling for an hour.'),
  material('powder_pouch', 'Powder Pouch', 'common', 6, 8, 'satchel', 'Black powder in oilskin. Keep it away from lanterns, and from Fenn.'),
  material('glowcap', 'Glowcap', 'common', 4, 5, 'dust', 'A mushroom from the Underglow terraces, lit from inside like a tiny lamp.'),

  // ── quest items ──
  questItem('pirate_orders', 'Pirate Orders', 'scroll', 'Sealed with the Cinder Gull\'s wax: a gull in flames. The ink is in a hurry.'),
  questItem('chime_depths', 'Chime of Depths', 'chime', 'A stone chime, deep as a well. It tolls even when it is still.'),
  questItem('chime_tides', 'Chime of Tides', 'chime', 'A shell-white chime that swells and fades like breath.'),
  questItem('chime_gale', 'Chime of Gales', 'chime', 'A brass chime that will not stop ringing. The wind is trying to get home.'),
  questItem('courier_satchel', "Brisa's Satchel", 'satchel', 'Sealed post for the dock. Brisa has timed you. Brisa is always timing you.'),
  questItem('quill_crate', 'Unmarked Crate', 'crate', 'Do not shake it. Do not ask. Do not let Wick see it.'),
  questItem('torn_net', 'Torn Cloud-Net', 'net', 'One of Nan\'s nets, chewed through by a Driftray with no manners.', 10),
  questItem('lamp_oil', 'Lamp Oil', 'oil', 'Thick, golden, and smelling of summer. Fenn\'s lanterns drink it greedily.', 10),
  questItem('suli_silk', 'Bundled Kite Silk', 'silk', 'Enough red silk for a flock of paper hawks.', 10),
  questItem('goat_bell', "Dell's Goat Bells", 'bell', 'Little brass bells, each engraved with a goat\'s name. Biscuit. Turnip. Her Ladyship.', 10),
  questItem('gale_weave', 'Gale Weave', 'silk', 'Bartleby’s one bolt from the ferry shipment. Ilse can stitch it into the market sail.'),
];

export const ITEMS: Readonly<Record<string, ItemDef>> = Object.freeze(
  Object.fromEntries(LIST.map((d) => [d.id, d])),
);

export const ITEM_LIST: readonly ItemDef[] = LIST;

export function itemDef(id: string): ItemDef {
  const d = ITEMS[id];
  if (!d) throw new Error(`unknown item ${id}`);
  return d;
}

export function isGear(d: ItemDef): boolean {
  return d.kind === 'weapon' || d.kind === 'board' || d.kind === 'charm';
}
