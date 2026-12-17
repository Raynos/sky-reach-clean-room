/**
 * Shared contracts between the world/view layer (rendering, player
 * controller, physics) and the non-visual game systems (rpg, combat, AI,
 * quests). Keep this file dependency-free apart from three's math types.
 *
 * Coordinates: metres. +x east, +y up, +z south. The zone is the cube
 * x,z in [-250,250], y in [0,500]. The cloud sea is the floor.
 */
import type { Vector3 } from 'three';

// ───────────────────────── world queries ─────────────────────────

/** Implemented by the world layer; everything non-visual queries the world through this. */
export interface WorldQuery {
  /** Top of the cloud sea. Anything whose feet go below this is "cloud-caught". */
  readonly cloudY: number;
  /**
   * Highest walkable surface at (x,z) at or below `yFrom`, searching down at
   * most `maxDrop` metres (default 6). Returns null when there is only sky.
   */
  groundY(x: number, z: number, yFrom: number, maxDrop?: number): number | null;
  /** Ray against static + moving world geometry. Returns hit distance, or -1. */
  raycast(origin: Vector3, dir: Vector3, maxDist: number, outPoint?: Vector3, outNormal?: Vector3): number;
  /** True when nothing solid lies between a and b. */
  lineOfSight(a: Vector3, b: Vector3): boolean;
  /** Wind velocity (gusts, wind rivers, updrafts) at a point, written into `out`. */
  windAt(p: Vector3, out: Vector3): Vector3;
  /** Position of a named location / npc / interactable, or null if unknown. */
  locate(id: string): Vector3 | null;
}

/**
 * A moving piece of world that carries things standing on it (ferry, sky
 * ship, the leviathan). Call `carry` once per tick for an entity riding it,
 * before that entity's own movement.
 */
export interface Platform {
  readonly id: string;
  /** Moves `pos` by the platform's rigid motion over the last tick; returns yaw delta (radians). */
  carry(pos: Vector3): number;
}

// ───────────────────────── combat ─────────────────────────

export type Rank = 'normal' | 'rare' | 'elite' | 'boss';

/** Model family the view layer knows how to draw. */
export type EnemyKind =
  | 'goat'
  | 'wisp'
  | 'kiteRaider'
  | 'deckhand'
  | 'gunner'
  | 'bombardier'
  | 'brute'
  | 'skyray'
  | 'gloomwing'
  | 'rootling'
  | 'sentinel'
  | 'stormcrow'
  | 'keelwarden'
  | 'grask'
  | 'vane'
  | 'zephra';

export type EnemyState =
  | 'spawn' // appearing (glide-in for kite raiders, rise for rootlings…)
  | 'idle'
  | 'wander'
  | 'chase'
  | 'strafe'
  | 'windup' // telegraph — view shows the tell
  | 'attack' // active frames
  | 'recover'
  | 'stagger'
  | 'airborne' // knocked into the air / off an edge, ballistic
  | 'flee'
  | 'special' // boss scripted beats
  | 'dying'
  | 'dead';

/** Live enemy, simulated by the combat system, drawn by the view layer. */
export interface Enemy {
  readonly id: number;
  readonly kind: EnemyKind;
  /** Key into the enemy definition table, e.g. 'goat', 'goat_rare', 'elite_butterhorn'. */
  readonly defId: string;
  readonly name: string;
  readonly level: number;
  readonly rank: Rank;
  /** Feet position. */
  pos: Vector3;
  vel: Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  state: EnemyState;
  /** Seconds in the current state. */
  stateTime: number;
  /** Planned duration of the current state when known (windup, attack, recover, stagger), else 0. */
  stateDur: number;
  /** Id of the attack being wound up / performed, e.g. 'ram', 'slash', 'shot', 'bomb'. */
  attackId: string;
  grounded: boolean;
  /** Collision radius and height in metres (already scaled). */
  radius: number;
  height: number;
  /** Visual scale multiplier (rares/elites are bigger). */
  scale: number;
  flying: boolean;
  alive: boolean;
  /** Aggro'd on the player. */
  engaged: boolean;
  /** Spawn group this enemy belongs to. */
  spawnId: string;
  platform: Platform | null;
  /** Free-form per-kind data for the view (boss phase, kite deployed, …). */
  fx: Record<string, number>;
}

export type HitKind = 'melee' | 'ranged' | 'ram' | 'blast' | 'hazard' | 'fall';

export interface IncomingHit {
  damage: number;
  /** Velocity impulse applied to the player (m/s). */
  knock: Vector3;
  kind: HitKind;
  source: Enemy | null;
  /** Heavy hits interrupt the player and can dismount the board. */
  heavy: boolean;
}

export type PlayerMode = 'foot' | 'board' | 'dive' | 'vehicle' | 'mount' | 'dead' | 'cutscene';

/** What the combat system may know about / do to the player. Implemented by the player controller. */
export interface PlayerPort {
  /** Feet position. */
  readonly pos: Vector3;
  readonly vel: Vector3;
  readonly yaw: number;
  readonly radius: number;
  readonly height: number;
  readonly mode: PlayerMode;
  readonly alive: boolean;
  /** i-frames (dodge, cutscene, respawn grace). */
  readonly invulnerable: boolean;
  readonly platform: Platform | null;
  /** Deliver a hit. Returns false if it was dodged/ignored. */
  applyHit(hit: IncomingHit): boolean;
}

/** Derived numbers the combat maths needs; provided by the rpg system. */
export interface PlayerCombatStats {
  level: number;
  maxHp: number;
  /** Base damage of one light melee hit before the swing's own multiplier. */
  meleePower: number;
  /** Base damage of one ranged hit before the shot's own multiplier. */
  rangedPower: number;
  /** A shot uses its own weapon. Bare combat fixtures can supply one
   * shared set of numbers for both slots. */
  rangedCritChance?: number;
  rangedCritMult?: number;
  rangedKnockPower?: number;
  critChance: number; // 0..1
  critMult: number; // e.g. 1.6
  /** Flat-ish mitigation: damageTaken = raw * 100 / (100 + defense). */
  defense: number;
  /** Multiplier on knockback dealt. */
  knockPower: number;
  /** Equipped launcher’s simultaneous circling Hawks. */
  hawkCount?: number;
}

/** A melee sweep performed by the player at the hit frame of a swing. */
export interface MeleeSweep {
  origin: Vector3; // chest height
  /** Unit forward on the xz plane. */
  dir: Vector3;
  range: number;
  /** Full arc in degrees (360 = around). */
  arcDeg: number;
  /** Vertical tolerance in metres. */
  height: number;
  /** Damage multiplier on meleePower. */
  power: number;
  /** Knockback speed along the hit direction (m/s) and upward pop (m/s). */
  knock: number;
  lift: number;
  /** Extra stagger seconds. */
  stagger: number;
  /** 'fan' | 'glaive' | 'maul' | 'gust' | 'plunge' … for fx/sfx selection. */
  tag: string;
  /** Gusts do little damage but shove hard. */
  isGust?: boolean;
}

export type ProjectileKind =
  | 'bolt' // bellows crossbow
  | 'hawk' // paper hawk: circles then dives
  | 'spark' // flintlock
  | 'enemyShot'
  | 'enemyBomb'
  | 'enemyPuff'
  | 'lightning';

export interface Projectile {
  readonly id: number;
  readonly kind: ProjectileKind;
  readonly fromPlayer: boolean;
  /** Enemy that launched this live threat, or zero for player shots. */
  readonly sourceId?: number;
  pos: Vector3;
  vel: Vector3;
  /** 0..1 charge (bolt pumps), or generic strength. */
  charge: number;
  age: number;
  alive: boolean;
  /** Free-form for the view: hawk phase (0 circle, 1 dive), etc. */
  fx: Record<string, number>;
}

export interface PlayerShot {
  kind: 'bolt' | 'hawk' | 'spark';
  /** The equipped launcher at release, for the projectile's visible material. */
  itemId?: string;
  origin: Vector3;
  dir: Vector3;
  /** 0..1; for the crossbow, pumps / maxPumps. */
  charge: number;
}

/** Where enemies come from. Authored by the world layer. */
export interface SpawnGroup {
  id: string;
  /** Enemy definition id. */
  defId: string;
  center: Vector3;
  /** Enemies wander within this radius and leash at ~2.5x. */
  radius: number;
  /** Local pursuit radius from the group centre in metres. */
  leash?: number;
  count: number;
  level: number;
  /** Seconds until a dead member respawns; 0 = never (dungeon / scripted). */
  respawn: number;
  /** Chance that a member spawns as the def's rare variant (default 0.08). */
  rareChance?: number;
  /** Starts dormant; activated by `encounter` scripts. */
  dormant?: boolean;
  platform?: Platform | null;
  /** Kite raiders etc. glide in from this offset when the group activates. */
  arriveFrom?: Vector3;
  /** Exact airborne positions by slot for a flight already in progress. */
  inbound?: readonly Vector3[];
  /**
   * Scripted fights (encounters, galleries): once activated, while the player is
   * within this many metres of the group's home its members never leash or lose
   * her, and one that cannot reach her for a while is brought to her. 0/unset: off.
   */
  hold?: number;
}

// ───────────────────────── ids used across layers ─────────────────────────

/** Rarity tiers for gear & loot colour. */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export type WeaponClass = 'fan' | 'glaive' | 'maul' | 'crossbow' | 'hawk' | 'flintlock';
export type WeaponSlot = 'melee' | 'ranged';
