/**
 * Enemy definitions for Sky Reach (owned by the combat layer).
 *
 * ── Balance (single source of truth; the RPG layer derives from these) ──
 *  - Player light melee hit = `MeleeSweep.power` 1.0. With a level-appropriate
 *    weapon, `PlayerCombatStats.meleePower` ≈ playerPowerAt(L) = 10 + 3.2·L.
 *    The RPG builds it as weapon power + levelPowerBonus(L) (see
 *    data/items.ts `weaponBasePower`): half of the per-level growth comes from
 *    the player's level, half from the weapon, so a weapon 3 levels behind
 *    costs ≈ 15 % and a 3-levels-stale common vs. an over-levelled epic spans
 *    roughly ±25 %. Power is class-neutral: the player controller's swing
 *    table (glaive light 1.55, maul 2.9 …) and the shot multipliers in
 *    combat/projectiles.ts (full-pump bolt 2.2, spark 0.55, hawk 1.2 +
 *    splash) carry the class. `rangedPower` follows the same curve.
 *  - Normal enemy hp at level L = 5 · (10 + 3.2·L) · hpMul, hpMul 0.78–1.18,
 *    i.e. 4–6 light hits at equal level (no crits). Rare 1.7×, elite 5×,
 *    dungeon boss 30×, Vane 36× (+ Zephra's three locks at 2× each ≈ 42×).
 *  - Player max hp = 120 + 36.4·(L−1) (120 at L1, 520 at L12).
 *    Player defense = 4·L (the RPG's base defense; charms add on top), and
 *    the RPG mitigates `damage * 100 / (100 + defense)` and nothing else.
 *    Raw enemy damage (multiplier 1.0) at level L is chosen so that after
 *    that mitigation it is 9 % of the player's max hp (bible: 8–10 %).
 *  - The ±10 %/level (clamped ±50 %) level-difference factor is applied by
 *    combat in BOTH directions; the RPG layer applies only defense.
 *  - XP (the only kill-xp formula; the RPG calls `enemyXp` and then scales by
 *    the player-vs-enemy level gap): a normal kill at level L is
 *    normalXpAt(L) = 10 + 4·(L−1), × def.xpMul × rank mult (rare 3, elite 6,
 *    bosses carry their own xpMul 15), +25 % when knocked off. xpToNext(L) is
 *    ≈ (14 + 2.6·(L−1)) same-level normal kills (rpg/progression.ts).
 *
 * Yaw convention: forward = (sin yaw, 0, cos yaw).
 */
import type { EnemyKind, HitKind, ProjectileKind, Rank } from '../contracts';

export type AttackShape =
  | 'arc' // melee swing(s) in front, resolved at hit times spread over `active`
  | 'circle' // AoE disc at `offset` in front (slams, whirl); may spawn ring/line shockwaves
  | 'charge' // goat ram: committed straight-line run past the target
  | 'swoop' // flyer pass through the target (3D)
  | 'dart' // short flyer lunge (gloomwing bite)
  | 'hop' // ballistic leap at the target (rootling)
  | 'projectile' // spawns `count` projectiles at active start
  | 'sweep' // boss: progressive arc that sweeps across `arcDeg` during active
  | 'tip' // boss: thrown weapon along a locked line, out and back
  | 'leap' // boss: parabolic leap onto a telegraphed spot
  | 'dash' // Harrow's committed sweep along a locked lane
  | 'wave' // boss: expanding gust ring that shoves outward
  | 'beam' // boss: breath beam sweeping across the arena
  | 'rain' // boss: delayed lightning strikes (aoeTelegraphs)
  | 'strike' // boss: one delayed strike at a telegraphed spot (tail slam)
  | 'special'; // scripted (summons, roars)

/** What the view should show during windup. */
export type TelegraphKind =
  | 'flash' // weapon glint / raise
  | 'paw' // goat paws the ground
  | 'inflate' // wisp swells
  | 'aim' // gunner aims (fx.aim 0→1)
  | 'fuse' // bombardier lights a fuse
  | 'raise' // heavy overhead raise
  | 'bank' // flyer banks / tucks wings
  | 'screech' // flyer screech
  | 'crouch' // rootling crouch
  | 'glow' // charge glow
  | 'arc' // ground arc decal (aoeTelegraph kind 'arc')
  | 'line' // ground line decal (aoeTelegraph kind 'line')
  | 'circle' // ground circle decal(s)
  | 'ring' // expanding ring decal
  | 'roar';

export interface AttackDef {
  id: string;
  shape: AttackShape;
  /** Max distance (m, xz) to the player at which the attack may start. */
  range: number;
  minRange: number;
  windup: number;
  /** Active seconds (charges/swoops compute their own from distance). */
  active: number;
  recover: number;
  /** Damage multiplier on the def's base damage. */
  dmg: number;
  /** Knock speed on the player (m/s, horizontal) and upward pop. */
  knock: number;
  lift: number;
  /** Arc width for arc/sweep (degrees). */
  arcDeg: number;
  /** Hit reach (arc), contact pad (charge/swoop/dart/hop/dash). */
  reach: number;
  /** Number of hits (combo swings, whirl ticks, dashes, projectiles, strikes). */
  hits: number;
  cooldown: number;
  telegraph: TelegraphKind;
  heavy: boolean;
  hitKind: HitKind;
  /** Can reach a board / diving / vehicle player. */
  airOk: boolean;
  /** Movement speed during the attack (charge, swoop, dash, lunge). */
  speed: number;
  /** AoE radius (circle, leap, bombs, strikes) or beam/line width. */
  aoe: number;
  /** Distance in front of the body for 'circle' AoEs; overrun for charges/swoops. */
  offset: number;
  projectile?: ProjectileKind;
  /** Radians between neighboring projectiles in a volley. */
  spread?: number;
  /** The flyer gives its whole recovery after touching down on walkable ground. */
  groundRecover?: boolean;
  /** A delayed ground discharge at the committed end of a dive. */
  aftershock?: { radius: number; delay: number; dmg: number };
  /** Shockwave spawned on impact. */
  ring?: { speed: number; maxR: number; width: number; dmg: number };
  line?: { speed: number; length: number; width: number; dmg: number; echoAfter?: number };
}

export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  name: string;
  rank: Rank;
  /** The normal def this rare/elite derives from (== id for normals/bosses). */
  baseId: string;
  /** `<id>_rare` for normals. */
  rareId?: string;
  levelMin: number;
  levelMax: number;
  hpMul: number;
  dmgMul: number;
  xpMul: number;
  radius: number;
  height: number;
  scale: number;
  walkSpeed: number;
  runSpeed: number;
  /** rad/s */
  turnRate: number;
  flying: boolean;
  /** Flyers: preferred height above the player (or ground when idle). */
  hover: number;
  aggroRange: number;
  /** Leash distance from home (also ≥ 2.5 × group radius). */
  leashRange: number;
  /** Preferred distance band to the player (ranged/flyers); [0,0] = close in. */
  keepMin: number;
  keepMax: number;
  /** Knock resistance: shove speed = knock / mass. */
  mass: number;
  canBeKnockedOff: boolean;
  /** Only gusts and full-charge bolts shove it (brute, sentinel). */
  heavyBody: boolean;
  /** Light hits do not interrupt it (hyper armour). */
  superArmor: boolean;
  /** Boss poise meter (heavy-hit units); 0 = none. */
  poise: number;
  attacks: AttackDef[];
}

// ───────────────────────── formulas ─────────────────────────

/** Assumed player melee/ranged power with a level-appropriate weapon. */
export function playerPowerAt(level: number): number {
  return 10 + 3.2 * level;
}
/** Assumed player max hp per the bible (120 → 520). */
export function playerMaxHpAt(level: number): number {
  return 120 + (400 / 11) * (level - 1);
}
/** Assumed player defense with level-appropriate gear. */
export function playerDefenseAt(level: number): number {
  return 4 * level;
}
/** Hp of a hpMul 1.0 normal enemy at `level` (5 light hits). */
export function normalHpAt(level: number): number {
  return 5 * playerPowerAt(level);
}
/** Raw (pre-mitigation) damage of a 1.0 attack at `level`: 9 % of max hp after defense. */
export function baseEnemyDamageAt(level: number): number {
  return 0.09 * playerMaxHpAt(level) * (1 + playerDefenseAt(level) / 100);
}

const RANK_HP: Record<Rank, number> = { normal: 1, rare: 1.7, elite: 5, boss: 1 };
const RANK_DMG: Record<Rank, number> = { normal: 1, rare: 1.3, elite: 1.5, boss: 1 };
export const RANK_XP: Record<Rank, number> = { normal: 1, rare: 3, elite: 6, boss: 1 };

export function enemyMaxHp(def: EnemyDef, level: number): number {
  return Math.round(normalHpAt(level) * def.hpMul * RANK_HP[def.rank]);
}
export function enemyDamage(def: EnemyDef, level: number, attackMul: number): number {
  return baseEnemyDamageAt(level) * def.dmgMul * RANK_DMG[def.rank] * attackMul;
}
/** Xp of one kill of a xpMul 1.0 normal enemy at `level`. */
export function normalXpAt(level: number): number {
  return 10 + 4 * (level - 1);
}
/** Kill xp before the player-level adjustment (the RPG applies that). */
export function enemyXp(def: EnemyDef, level: number, knockedOff = false): number {
  return Math.round(normalXpAt(level) * def.xpMul * RANK_XP[def.rank] * (knockedOff ? 1.25 : 1));
}
/** ±10 % per level of difference, clamped to ±50 %. `diff` = attacker − defender level. */
export function levelFactor(diff: number): number {
  return Math.min(1.5, Math.max(0.5, 1 + 0.1 * diff));
}

// ───────────────────────── builders ─────────────────────────

function atk(id: string, shape: AttackShape, o: Partial<AttackDef>): AttackDef {
  return {
    id,
    shape,
    range: 2.5,
    minRange: 0,
    windup: 0.6,
    active: 0.2,
    recover: 0.7,
    dmg: 1,
    knock: 5,
    lift: 1,
    arcDeg: 100,
    reach: 2.2,
    hits: 1,
    cooldown: 2,
    telegraph: 'flash',
    heavy: false,
    hitKind: 'melee',
    airOk: false,
    speed: 0,
    aoe: 0,
    offset: 0,
    ...o,
  };
}

type Base = Omit<EnemyDef, 'id' | 'name' | 'rank' | 'baseId' | 'rareId' | 'levelMin' | 'levelMax'>;

function base(o: Partial<Base> & Pick<Base, 'kind' | 'attacks'>): Base {
  return {
    hpMul: 1,
    dmgMul: 1,
    xpMul: 1,
    radius: 0.5,
    height: 1.8,
    scale: 1,
    walkSpeed: 2.2,
    runSpeed: 5,
    turnRate: 6,
    flying: false,
    hover: 0,
    aggroRange: 18,
    leashRange: 45,
    keepMin: 0,
    keepMax: 0,
    mass: 1,
    canBeKnockedOff: true,
    heavyBody: false,
    superArmor: false,
    poise: 0,
    ...o,
  };
}

// ───────────────────────── normal archetypes ─────────────────────────

const GOAT = base({
  kind: 'goat',
  radius: 0.7,
  height: 1.3,
  walkSpeed: 2.2,
  runSpeed: 5.5,
  aggroRange: 8, // a grazing herd: it minds its own business until you walk into it
  mass: 1.2,
  attacks: [
    atk('ram', 'charge', {
      // the first thing a new warden fights, usually beside an edge: a ram bowls her over (about 4 m), it does not launch her off the island
      range: 14, minRange: 3.5, windup: 0.8, recover: 1.0, dmg: 1.2, knock: 11, lift: 5,
      reach: 0.6, cooldown: 4, telegraph: 'paw', heavy: true, hitKind: 'ram', speed: 13, offset: 2.6,
    }),
    atk('butt', 'arc', { range: 2.2, windup: 0.5, active: 0.2, recover: 0.6, dmg: 0.8, knock: 7, lift: 2, arcDeg: 90, reach: 2.0, cooldown: 1.6 }),
  ],
});

const WISP = base({
  kind: 'wisp',
  hpMul: 0.85,
  radius: 0.5,
  height: 1.0,
  flying: true,
  hover: 1.9,
  walkSpeed: 3.3,
  runSpeed: 5,
  keepMin: 4.2,
  keepMax: 6.2,
  mass: 0.7,
  attacks: [
    atk('puff', 'projectile', {
      range: 8.5, minRange: 1.9, windup: 0.75, active: 0.1, recover: 1.55, dmg: 0.5, knock: 9, lift: 2.8, cooldown: 3.5,
      telegraph: 'inflate', hitKind: 'blast', airOk: true, speed: 7, projectile: 'enemyPuff', aoe: 0.5, groundRecover: true,
    }),
  ],
});

const KITE_RAIDER = base({
  kind: 'kiteRaider',
  hpMul: 0.95,
  walkSpeed: 2.5,
  runSpeed: 6,
  aggroRange: 20,
  attacks: [
    atk('combo', 'arc', {
      range: 2.6, windup: 0.45, active: 0.9, recover: 0.5, dmg: 0.45, knock: 4, lift: 1, arcDeg: 110, reach: 2.4,
      hits: 3, cooldown: 2.2, speed: 3,
    }),
  ],
});

const DECKHAND = base({
  kind: 'deckhand',
  walkSpeed: 2.2,
  runSpeed: 5,
  attacks: [
    atk('slash2', 'arc', {
      range: 2.4, windup: 0.6, active: 0.6, recover: 0.7, dmg: 0.55, knock: 5, lift: 1, arcDeg: 100, reach: 2.3,
      hits: 2, cooldown: 2, speed: 2,
    }),
  ],
});

const GUNNER = base({
  kind: 'gunner',
  hpMul: 0.9,
  runSpeed: 4.5,
  aggroRange: 24,
  keepMin: 12,
  keepMax: 18,
  attacks: [
    atk('bash', 'arc', { range: 2.0, windup: 0.5, active: 0.2, recover: 0.6, dmg: 0.6, knock: 8, lift: 2, arcDeg: 90, reach: 2.0, cooldown: 2 }),
    atk('shot', 'projectile', {
      range: 24, minRange: 3, windup: 0.9, active: 0.1, recover: 0.8, dmg: 1.0, knock: 4, lift: 1, cooldown: 2.8,
      telegraph: 'aim', hitKind: 'ranged', airOk: true, speed: 45, projectile: 'enemyShot', aoe: 0.15,
    }),
  ],
});

const BOMBARDIER = base({
  kind: 'bombardier',
  hpMul: 0.85,
  height: 1.4,
  radius: 0.45,
  runSpeed: 4.5,
  aggroRange: 22,
  keepMin: 9,
  keepMax: 16,
  attacks: [
    atk('bomb', 'projectile', {
      range: 20, minRange: 4, windup: 0.8, active: 0.1, recover: 1.0, dmg: 1.1, knock: 14, lift: 7, cooldown: 3.5,
      telegraph: 'fuse', heavy: true, hitKind: 'blast', projectile: 'enemyBomb', aoe: 3.5,
    }),
  ],
});

const BRUTE = base({
  kind: 'brute',
  hpMul: 1.18,
  dmgMul: 1.1,
  xpMul: 1.3,
  radius: 0.9,
  height: 2.6,
  walkSpeed: 1.8,
  runSpeed: 2.8,
  turnRate: 2.5,
  mass: 4,
  heavyBody: true,
  superArmor: true,
  attacks: [
    atk('slam', 'circle', {
      range: 3.2, windup: 1.3, active: 0.25, recover: 1.2, dmg: 1.5, knock: 13, lift: 6, cooldown: 3.5,
      telegraph: 'raise', heavy: true, hitKind: 'blast', aoe: 3.0, offset: 1.8,
      ring: { speed: 12, maxR: 8, width: 1.2, dmg: 0.6 },
    }),
    atk('swing', 'arc', {
      range: 3.0, windup: 0.9, active: 0.25, recover: 0.8, dmg: 1.0, knock: 11, lift: 2, arcDeg: 140, reach: 3.2,
      cooldown: 2.5, heavy: true,
    }),
  ],
});

const SKYRAY = base({
  kind: 'skyray',
  hpMul: 0.95,
  radius: 1.2,
  height: 0.6,
  flying: true,
  hover: 6,
  walkSpeed: 5,
  runSpeed: 9,
  keepMin: 10,
  keepMax: 14,
  mass: 1.4,
  attacks: [
    atk('swoop', 'swoop', {
      range: 20, minRange: 5, windup: 0.6, active: 1, recover: 1.2, dmg: 1.0, knock: 9, lift: 5, reach: 1.0,
      cooldown: 4, telegraph: 'bank', airOk: true, speed: 18, offset: 8, hitKind: 'ram',
    }),
  ],
});

const GLOOMWING = base({
  kind: 'gloomwing',
  hpMul: 0.78,
  radius: 0.35,
  height: 0.5,
  flying: true,
  hover: 1.6,
  walkSpeed: 4,
  runSpeed: 7,
  keepMin: 2.5,
  keepMax: 5,
  mass: 0.6,
  aggroRange: 16,
  attacks: [
    atk('bite', 'dart', {
      range: 3.8, windup: 0.35, active: 0.3, recover: 0.6, dmg: 0.45, knock: 3, lift: 0.5, reach: 0.6,
      cooldown: 1.2, telegraph: 'screech', speed: 11,
    }),
  ],
});

const ROOTLING = base({
  kind: 'rootling',
  hpMul: 0.82,
  radius: 0.4,
  height: 0.9,
  walkSpeed: 2.5,
  runSpeed: 5,
  aggroRange: 10,
  mass: 0.7,
  attacks: [
    atk('hop', 'hop', {
      range: 5, minRange: 1.5, windup: 0.4, active: 0.6, recover: 0.6, dmg: 0.7, knock: 6, lift: 3, reach: 0.5,
      cooldown: 2, telegraph: 'crouch', speed: 7,
    }),
    atk('nip', 'arc', { range: 1.6, windup: 0.35, active: 0.15, recover: 0.5, dmg: 0.5, knock: 3, arcDeg: 90, reach: 1.5, cooldown: 1.2 }),
  ],
});

const SENTINEL = base({
  kind: 'sentinel',
  hpMul: 1.18,
  dmgMul: 1.1,
  xpMul: 1.3,
  radius: 1.0,
  height: 2.8,
  walkSpeed: 1.6,
  runSpeed: 2.4,
  turnRate: 2,
  mass: 5,
  heavyBody: true,
  superArmor: true,
  attacks: [
    atk('punch', 'arc', { range: 2.6, windup: 0.9, active: 0.2, recover: 0.8, dmg: 1.0, knock: 10, lift: 2, arcDeg: 90, reach: 2.8, cooldown: 2, heavy: true }),
    atk('slam', 'circle', {
      range: 10, windup: 1.4, active: 0.25, recover: 1.4, dmg: 1.4, knock: 12, lift: 6, cooldown: 4,
      telegraph: 'raise', heavy: true, hitKind: 'blast', aoe: 2.5, offset: 1.8,
      line: { speed: 12, length: 14, width: 1.6, dmg: 0.8 },
    }),
  ],
});

const STORMCROW = base({
  kind: 'stormcrow',
  hpMul: 0.95,
  radius: 0.6,
  height: 0.8,
  flying: true,
  hover: 12,
  walkSpeed: 5,
  runSpeed: 9,
  keepMin: 12,
  keepMax: 16,
  mass: 0.8,
  aggroRange: 26,
  attacks: [
    atk('dive', 'swoop', {
      range: 26, minRange: 6, windup: 0.7, active: 1, recover: 1.4, dmg: 1.1, knock: 10, lift: 4, reach: 0.9,
      cooldown: 5, telegraph: 'screech', airOk: true, speed: 20, offset: 6, hitKind: 'ram',
    }),
    atk('spit', 'projectile', {
      range: 26, minRange: 4, windup: 0.8, active: 0.1, recover: 0.8, dmg: 0.8, knock: 4, lift: 1, cooldown: 3,
      telegraph: 'glow', hitKind: 'ranged', airOk: true, speed: 30, projectile: 'lightning', aoe: 0.25,
    }),
  ],
});

// ───────────────────────── bosses ─────────────────────────

const KEELWARDEN = base({
  kind: 'keelwarden',
  hpMul: 30,
  dmgMul: 1.1,
  xpMul: 15,
  radius: 2.4,
  height: 7,
  walkSpeed: 1.2,
  runSpeed: 1.2,
  turnRate: 1.6,
  mass: 50,
  canBeKnockedOff: false,
  heavyBody: true,
  superArmor: true,
  poise: 6,
  aggroRange: 0,
  attacks: [
    atk('fist', 'circle', {
      range: 40, windup: 1.4, active: 0.3, recover: 1.4, dmg: 1.6, knock: 12, lift: 8, cooldown: 0,
      telegraph: 'circle', heavy: true, hitKind: 'blast', aoe: 3.5, offset: 4.5,
      ring: { speed: 10, maxR: 24, width: 1.4, dmg: 0.8 },
    }),
    atk('sweep', 'sweep', {
      range: 11, windup: 1.2, active: 0.7, recover: 1.2, dmg: 1.3, knock: 18, lift: 5, arcDeg: 200, reach: 10,
      cooldown: 0, telegraph: 'arc', heavy: true,
    }),
    atk('summon', 'special', { range: 99, windup: 0, active: 2, recover: 0, dmg: 0, telegraph: 'roar' }),
    atk('roar', 'special', { range: 99, windup: 0, active: 1.5, recover: 0, dmg: 0, telegraph: 'roar' }),
  ],
});

const GRASK = base({
  kind: 'grask',
  hpMul: 30,
  dmgMul: 1.1,
  xpMul: 15,
  radius: 1.2,
  height: 3.2,
  walkSpeed: 3.2,
  runSpeed: 4.2,
  turnRate: 3,
  mass: 30,
  canBeKnockedOff: false,
  heavyBody: true,
  superArmor: true,
  poise: 8,
  aggroRange: 0,
  attacks: [
    atk('anchor', 'tip', {
      range: 18, windup: 1.0, active: 0.9, recover: 0.9, dmg: 1.4, knock: 12, lift: 3, reach: 16, aoe: 1.4,
      cooldown: 0, telegraph: 'line', heavy: true, hitKind: 'melee',
    }),
    atk('chain', 'sweep', {
      range: 7.5, windup: 1.1, active: 0.8, recover: 1.0, dmg: 1.2, knock: 14, lift: 4, arcDeg: 270, reach: 7.5,
      cooldown: 0, telegraph: 'arc', heavy: true,
    }),
    atk('leap', 'leap', {
      range: 22, windup: 0.8, active: 0.9, recover: 1.2, dmg: 1.6, knock: 13, lift: 7, aoe: 4,
      cooldown: 0, telegraph: 'circle', heavy: true, hitKind: 'blast',
    }),
    atk('kegs', 'projectile', {
      range: 24, windup: 0.9, active: 0.2, recover: 1.0, dmg: 1.0, knock: 14, lift: 7, aoe: 3.5, hits: 3,
      cooldown: 0, telegraph: 'fuse', heavy: true, hitKind: 'blast', projectile: 'enemyBomb',
    }),
    atk('call', 'special', { range: 99, windup: 0, active: 1.5, recover: 0, dmg: 0, telegraph: 'roar' }),
  ],
});

const VANE = base({
  kind: 'vane',
  hpMul: 36,
  xpMul: 15,
  // he stands head and shoulders over the hero: a captain you look up at
  radius: 0.7,
  height: 2.5,
  walkSpeed: 4,
  runSpeed: 7.5,
  turnRate: 9,
  mass: 12,
  canBeKnockedOff: false,
  superArmor: true,
  poise: 5,
  aggroRange: 0,
  attacks: [
    atk('dash', 'dash', {
      range: 18.5, windup: 1.08, active: 0.8, recover: 1.45, dmg: 1.0, knock: 10, lift: 3, reach: 1.1,
      cooldown: 0, telegraph: 'line', speed: 20, offset: 2.8, airOk: true,
    }),
    atk('whirl', 'circle', {
      range: 3.6, windup: 0.8, active: 1.0, recover: 0.8, dmg: 0.7, knock: 10, lift: 3, aoe: 3.6, hits: 2,
      cooldown: 0, telegraph: 'circle',
    }),
    atk('hawks', 'projectile', {
      range: 40, windup: 0.7, active: 0.3, recover: 0.8, dmg: 0.7, knock: 6, lift: 2, hits: 3, speed: 13,
      cooldown: 0, telegraph: 'glow', hitKind: 'ranged', airOk: true, projectile: 'lightning', aoe: 0.4,
    }),
    atk('gust', 'wave', {
      range: 40, windup: 1.0, active: 0.3, recover: 1.25, dmg: 0.3, knock: 14, lift: 4, speed: 16, aoe: 2.1,
      cooldown: 0, telegraph: 'ring', hitKind: 'blast', heavy: true, airOk: true,
    }),
    atk('gale_sweep', 'wave', {
      range: 43, windup: 1.7, active: 0.38, recover: 1.8, dmg: 0.7, knock: 20, lift: 5.5, speed: 13, aoe: 3.0,
      cooldown: 0, telegraph: 'ring', hitKind: 'blast', heavy: true, airOk: true,
    }),
    atk('withdraw', 'special', { range: 99, windup: 0, active: 1.2, recover: 0, dmg: 0, telegraph: 'roar' }),
    atk('return', 'special', { range: 99, windup: 0, active: 1.5, recover: 0, dmg: 0, telegraph: 'roar' }),
  ],
});

const ZEPHRA = base({
  kind: 'zephra',
  /** Total of the three locks (2× normal hp each); Zephra's body is never damaged. */
  hpMul: 6,
  xpMul: 0,
  radius: 2.0,
  height: 2.0,
  flying: true,
  hover: 10,
  mass: 999,
  canBeKnockedOff: false,
  heavyBody: true,
  superArmor: true,
  aggroRange: 0,
  attacks: [
    atk('breath', 'beam', {
      range: 999, windup: 1.2, active: 2.2, recover: 1.0, dmg: 1.4, knock: 8, lift: 4, aoe: 1.4,
      cooldown: 0, telegraph: 'line', hitKind: 'blast', airOk: true,
    }),
    atk('rain', 'rain', {
      range: 999, windup: 0.6, active: 0.3, recover: 1.2, dmg: 1.1, knock: 8, lift: 5, aoe: 2.6, hits: 6,
      cooldown: 0, telegraph: 'circle', hitKind: 'blast', airOk: true,
    }),
    atk('tail', 'strike', {
      range: 999, windup: 1.0, active: 0.4, recover: 1.3, dmg: 1.5, knock: 16, lift: 6, aoe: 4.5,
      cooldown: 0, telegraph: 'circle', hitKind: 'blast', heavy: true,
    }),
    atk('roar', 'special', { range: 99, windup: 0, active: 1.5, recover: 0, dmg: 0, telegraph: 'roar' }),
  ],
});

// ───────────────────────── table ─────────────────────────

export const ENEMY_DEFS: Record<string, EnemyDef> = {};

function add(id: string, name: string, rank: Rank, lv: [number, number], b: Base, baseId = id, extra: Partial<EnemyDef> = {}): EnemyDef {
  const d: EnemyDef = { ...b, attacks: b.attacks, id, name, rank, baseId, levelMin: lv[0], levelMax: lv[1], ...extra };
  ENEMY_DEFS[id] = d;
  return d;
}

function normal(id: string, name: string, rareName: string, lv: [number, number], b: Base): void {
  add(id, name, 'normal', lv, b, id, { rareId: `${id}_rare` });
  add(`${id}_rare`, rareName, 'rare', lv, b, id, {
    scale: b.scale * 1.15,
    radius: b.radius * 1.15,
    height: b.height * 1.15,
    mass: b.mass * 1.3,
  });
}

function elite(id: string, name: string, level: number, b: Base, baseId: string): void {
  add(id, name, 'elite', [level, level], b, baseId, {
    scale: b.scale * 1.35,
    radius: b.radius * 1.35,
    height: b.height * 1.35,
    mass: b.mass * 1.8,
    aggroRange: b.aggroRange * 1.2,
  });
}

normal('goat', 'Cragram', 'Goldhorn Cragram', [1, 4], GOAT);
normal('wisp', 'Zephyrling', 'Gleamling', [2, 5], WISP);
normal('kite_raider', 'Kite Raider', 'Crimson Kite', [3, 10], KITE_RAIDER);
normal('deckhand', 'Gull Deckhand', 'Scarred Deckhand', [4, 11], DECKHAND);
normal('gunner', 'Gull Gunner', 'Deadeye', [5, 11], GUNNER);
normal('bombardier', 'Powder Monkey', 'Fuse-Mad Monkey', [6, 11], BOMBARDIER);
normal('brute', 'Gull Brute', 'Iron Brute', [7, 12], BRUTE);
normal('skyray', 'Driftray', 'Sunray', [4, 8], SKYRAY);
normal('gloomwing', 'Gloomwing', 'Emberwing', [5, 8], GLOOMWING);
normal('rootling', 'Rootling', 'Bloomling', [4, 7], ROOTLING);
normal('sentinel', 'Keel Sentinel', 'Runed Sentinel', [5, 9], SENTINEL);
normal('stormcrow', 'Stormcrow', 'Thunderhead', [8, 11], STORMCROW);

elite('elite_butterhorn', 'Old Butterhorn', 4, {
  ...GOAT,
  superArmor: true,
  attacks: [
    { ...GOAT.attacks[0], windup: 1.05, speed: 15, offset: 4.6, recover: 1.6, cooldown: 4.8 },
    { ...GOAT.attacks[1], windup: 0.7 },
  ],
}, 'goat');
elite('elite_meg', 'Whistling Meg', 5, {
  ...WISP,
  attacks: [
    { ...WISP.attacks[0], hits: 2, spread: 0.67, windup: 1.08, recover: 1.9, cooldown: 4.4 },
  ],
}, 'wisp');
elite('elite_jory', 'Red Jory', 6, {
  ...KITE_RAIDER,
  superArmor: true,
  attacks: [
    atk('crosscut', 'dash', {
      range: 9.5, minRange: 3, windup: 0.9, recover: 1.45, dmg: 1.15, knock: 10, lift: 2.2,
      reach: 0.85, speed: 13.5, offset: 1.8, cooldown: 4.4, telegraph: 'line',
    }),
    { ...KITE_RAIDER.attacks[0], windup: 0.65, hits: 2, active: 0.58, recover: 0.95 },
  ],
}, 'kite_raider');
elite('elite_tollkeeper', 'The Tollkeeper', 8, {
  ...SENTINEL,
  attacks: [
    { ...SENTINEL.attacks[1], windup: 1.2, range: 14, recover: 1.9, line: { speed: 16, length: 17, width: 2.3, dmg: 0.8 } },
    { ...SENTINEL.attacks[0], shape: 'sweep', telegraph: 'arc', range: 3.4, reach: 3.5, arcDeg: 175, active: 0.52 },
  ],
}, 'sentinel');
elite('elite_mothergloom', 'Mother Gloom', 8, {
  ...GLOOMWING,
  attacks: [
    atk('brood_screech', 'wave', {
      range: 8.5, windup: 0.96, active: 0.2, recover: 1.7, dmg: 0.62, knock: 7, lift: 2.4,
      reach: 10.5, speed: 9, aoe: 1.35, cooldown: 4.8, telegraph: 'ring', hitKind: 'blast', groundRecover: true,
    }),
    { ...GLOOMWING.attacks[0], windup: 0.62, recover: 0.8 },
  ],
}, 'gloomwing');
elite('elite_sunscale', 'Sunscale', 9, {
  ...SKYRAY,
  attacks: [
    { ...SKYRAY.attacks[0], windup: 1.1, reach: 1.35, speed: 22, offset: 3.0, recover: 1.9, groundRecover: true },
  ],
}, 'skyray');
elite('elite_pell', 'Gunnery Sergeant Pell', 10, {
  ...GUNNER,
  keepMin: 8,
  keepMax: 15,
  attacks: [
    { ...BOMBARDIER.attacks[0], range: 13, windup: 1.05, dmg: 0.8, aoe: 2.8, cooldown: 6 },
    { ...GUNNER.attacks[1], windup: 1.05, recover: 1.2 },
    GUNNER.attacks[0],
  ],
}, 'gunner');
elite('elite_skyrender', 'Skyrender', 11, {
  ...STORMCROW,
  attacks: [
    {
      ...STORMCROW.attacks[0], windup: 1.04, offset: 4, speed: 23, recover: 1.6,
      aftershock: { radius: 2.5, delay: 0.88, dmg: 0.6 },
    },
    STORMCROW.attacks[1],
  ],
}, 'stormcrow');
elite('elite_ember', 'Emberjaw', 9, {
  ...BRUTE,
  attacks: [
    { ...BRUTE.attacks[0], range: 5.5, windup: 1.48, recover: 1.85, ring: { speed: 10, maxR: 13, width: 1.45, dmg: 0.65 } },
    { ...BRUTE.attacks[1], windup: 0.95, arcDeg: 160 },
  ],
}, 'brute');
elite('elite_gale', 'Galecaller', 10, {
  ...STORMCROW,
  hover: 7,
  attacks: [
    atk('shrine_gust', 'wave', {
      range: 15, windup: 1.18, recover: 1.6, active: 0.25, reach: 17, speed: 10, aoe: 2.25,
      cooldown: 6, dmg: 0.52, knock: 14, lift: 3.2, telegraph: 'ring', hitKind: 'blast', heavy: true, airOk: true,
    }),
    STORMCROW.attacks[0],
  ],
}, 'stormcrow');
elite('elite_echo', 'The Echoing Warden', 10, {
  ...SENTINEL,
  attacks: [
    {
      ...SENTINEL.attacks[1], windup: 1.35, recover: 2.12, range: 12,
      line: { speed: 12, length: 14, width: 1.7, dmg: 0.7, echoAfter: 0.65 },
    },
    SENTINEL.attacks[0],
  ],
}, 'sentinel');

add('boss_keelwarden', 'The Keelwarden', 'boss', [6, 6], KEELWARDEN);
add('boss_grask', 'Bosun Grask Ironlung', 'boss', [10, 10], GRASK);
add('boss_vane', 'Captain Vane Harrow', 'boss', [12, 12], VANE);
add('boss_zephra', 'Zephra, the Chained Gale', 'boss', [12, 12], ZEPHRA);

export function getEnemyDef(id: string): EnemyDef {
  const d = ENEMY_DEFS[id];
  if (!d) throw new Error(`unknown enemy def '${id}'`);
  return d;
}

export function findAttack(def: EnemyDef, id: string): AttackDef {
  for (const a of def.attacks) if (a.id === id) return a;
  throw new Error(`enemy '${def.id}' has no attack '${id}'`);
}
