/** Internal runtime types of the combat simulation + the public Combat interface. */
import { Vector3 } from 'three';
import type {
  Enemy,
  EnemyKind,
  EnemyState,
  HitKind,
  MeleeSweep,
  Platform,
  PlayerShot,
  Projectile,
  Rank,
  SpawnGroup,
} from '../contracts';
import type { AttackDef, EnemyDef } from '../data/enemies';
import type { CrownCheckpoint } from '../data/crown';
import type { PracticeKite } from './practiceKites';

// ───────────────────────── public API ─────────────────────────

export type HazardKind = 'ring' | 'line' | 'strike' | 'gust';
export type ArenaAction = 'rootvault_turn_wind' | 'gull_louvers' | 'crown_gale_vane';

/** A committed attack capable of reaching the rider from beyond the visible frame. */
export interface DangerCue {
  readonly sourceId: number;
  readonly attackId: string;
  readonly kind: 'tell' | 'contact' | 'projectile' | 'hazard';
  readonly pos: Vector3;
  /** Approximate seconds to contact on the combat clock if the rider holds position. */
  readonly eta: number;
  readonly heavy: boolean;
}

/** A shockwave / delayed strike the view draws (read-only for the view). */
export interface HazardView {
  readonly id: number;
  readonly kind: HazardKind;
  /** Attacker ID for directional warnings, including effects that outlive the caster. */
  readonly sourceId: number;
  /** Origin (ring/gust/strike centre; line start). */
  readonly pos: Vector3;
  /** Line direction (unit, xz). */
  readonly dir: Vector3;
  /** Current radius (ring/gust) or travelled distance (line); strike: its radius. */
  readonly r: number;
  readonly maxR: number;
  /** Band width (ring/line). */
  readonly width: number;
  /** Seconds until a delayed strike or shockwave starts (≤ 0 = started). */
  readonly delay: number;
  readonly age: number;
  readonly alive: boolean;
}

export interface Combat {
  readonly enemies: readonly Enemy[];
  readonly projectiles: readonly Projectile[];
  /** Live shockwaves / delayed strikes (extension for the view). */
  readonly hazards: readonly HazardView[];
  /** Up to two dangers outside the view, nearest contact first. Reused on the next call.
   * Also report visible windups and charges on course to hit the rider during the same sample. */
  offscreenDangers(isVisible: (pos: Vector3) => boolean, onTell?: (actor: Enemy, eta: number, heavy: boolean) => void): readonly DangerCue[];
  addSpawnGroup(g: SpawnGroup): void;
  removeSpawnGroup(id: string): void;
  activateGroup(id: string): void;
  resetGroup(id: string): void;
  setCrownCheckpoint(checkpoint: CrownCheckpoint): void;
  canUseArenaAction(action: ArenaAction, point: Vector3): boolean;
  useArenaAction(action: ArenaAction, point: Vector3): boolean;
  pulseBelfryBell(point: Vector3): number;
  galeSignal(point: Vector3, stage: 'vane' | 'wing'): number;
  setRamFence(point: Vector3 | null): void;
  setShoulderApple(point: Vector3 | null): void;
  setGraskAnchorRing(point: Vector3 | null): void;
  /** Dock targets and the clock corresponding to their current world pose. */
  setPracticeKites(kites: readonly PracticeKite[], time: number): void;
  groupAlive(id: string): number;
  spawnOne(
    defId: string,
    pos: Vector3,
    level: number,
    opts?: { spawnId?: string; platform?: Platform | null; engaged?: boolean },
  ): Enemy;
  update(dt: number): void;
  /** A follow-through can only intercept a ram. It cannot hit ordinary
   * targets again, return another puff, or retrigger a stagger. */
  playerMelee(sweep: MeleeSweep, phase?: 'followThrough'): number;
  playerShoot(shot: PlayerShot): Projectile;
  nearest(
    pos: Vector3,
    maxDist: number,
    opts?: { cone?: { dir: Vector3; cos: number }; needLos?: boolean },
  ): Enemy | null;
  rayEnemies(origin: Vector3, dir: Vector3, maxDist: number, radiusPad: number, outPoint?: Vector3): Enemy | null;
  inCombat(): boolean;
  def(defId: string): EnemyDef;
  /** Best point to aim at on an enemy (chest; Zephra: exposed lock). */
  aimPoint(e: Enemy, from: Vector3, out: Vector3): Vector3;
}

// ───────────────────────── internals ─────────────────────────

export interface Slot {
  mob: Mob | null;
  /** Sim time at which this slot may respawn; Infinity = never (until reset). */
  respawnAt: number;
  /** Killed since the group was (re)activated. */
  killed: boolean;
  spawnPos: Vector3;
  hasPos: boolean;
}

export interface GroupRt {
  g: SpawnGroup;
  /** Carried copy of g.center. */
  home: Vector3;
  awake: boolean;
  dormant: boolean;
  /** Woken by activateGroup: never despawns by distance. */
  forced: boolean;
  slots: Slot[];
}

export interface BossRt {
  /** Arena centre (carried with the platform) and radius. */
  c: Vector3;
  r: number;
  phase: number;
  seq: number;
  poise: number;
  poiseMax: number;
  lastPoiseHit: number;
  angle: number;
  /** Vane ↔ Zephra link. */
  partner: Mob | null;
  awayT: number;
  phase3At: number;
  locks: number[];
  lockMax: number;
  freed: boolean;
}

/** Mutable damage packet (reused). */
export interface HitSpec {
  amount: number;
  crit: boolean;
  /** Unit xz direction of the hit. */
  dx: number;
  dz: number;
  /** Knock speed before mass (already × knockPower for player hits). */
  knock: number;
  lift: number;
  stagger: number;
  /** Gust / full-charge bolt: 3× shove, ignores stagger immunity and heavy bodies. */
  big: boolean;
  tag: string;
  fromPlayer: boolean;
  /** Poise damage (bosses). */
  poise: number;
  px: number;
  py: number;
  pz: number;
}

export function makeHitSpec(): HitSpec {
  return {
    amount: 0, crit: false, dx: 0, dz: 1, knock: 0, lift: 0, stagger: 0, big: false,
    tag: '', fromPlayer: false, poise: 0, px: 0, py: 0, pz: 0,
  };
}

export class Hazard implements HazardView {
  id = 0;
  kind: HazardKind = 'ring';
  pos = new Vector3();
  dir = new Vector3();
  /** Knock origin for gusts (arena centre). */
  kc = new Vector3();
  r = 0;
  maxR = 0;
  speed = 0;
  width = 1;
  delay = 0;
  age = 0;
  alive = false;
  raw = 0;
  knock = 0;
  lift = 0;
  heavy = false;
  hitKind: HitKind = 'blast';
  /** Not jumpable (tall gust wall). */
  tall = false;
  hit = false;
  source: Mob | null = null;
  get sourceId(): number { return this.source?.id ?? 0; }
  threat = false;
  startedAt = 0;
}

export class Mob implements Enemy {
  readonly id: number;
  readonly kind: EnemyKind;
  readonly defId: string;
  readonly name: string;
  readonly level: number;
  readonly rank: Rank;
  readonly def: EnemyDef;
  pos = new Vector3();
  vel = new Vector3();
  yaw = 0;
  hp: number;
  maxHp: number;
  state: EnemyState = 'spawn';
  stateTime = 0;
  stateDur = 0;
  attackId = '';
  grounded = true;
  radius: number;
  height: number;
  scale: number;
  flying: boolean;
  alive = true;
  engaged = false;
  spawnId = '';
  platform: Platform | null = null;
  fx: Record<string, number> = {};

  // ── runtime ──
  group: GroupRt | null = null;
  slot = -1;
  home = new Vector3();
  /** Desired (AI) velocity, knock slide velocity, separation push. */
  mv = new Vector3();
  kv = new Vector3();
  sep = new Vector3();
  atk: AttackDef | null = null;
  /** Per attack: sim time when ready again. */
  cd: number[];
  readyAttack: AttackDef | null = null;
  readySince = 0;
  attackCommitted = false;
  threatEffects = 0;
  threatAttack = '';
  /** AI writes pos directly (glide, leap, swoop, orbit). */
  kinematic = false;
  /** Movement ignores edge checks (goat charge). */
  committed = false;
  chargeDistance = 0;
  ramRedirectUntil = 0;
  shoulderRested = false;
  shoulderRestUntil = 0;
  shoulderApple: Vector3 | null = null;
  edgeBlocked = false;
  wallHit = false;
  hasFiringPosition = true;
  relocateUntil = 0;
  /** Flyer knocked into a ballistic tumble. */
  tumble = false;
  /** Seconds of exposure once this flyer finishes a controlled drop. */
  landingOpening = 0;
  groundOpeningUntil = 0;
  leftGroundY = 0;
  airPeakY = 0;
  /** Dying fall that ignores ground (Vane's finishing knock-off). */
  noLand = false;
  /** enemyLeftEdge already emitted for the current flight. */
  edgeFlag = false;
  hitMask = 0;
  lock = new Vector3();
  aux = new Vector3();
  aux2 = new Vector3();
  nextThink = 0;
  strafeDir = 1;
  strafeFlipAt = 0;
  lastPlayerHit = -1e9;
  untargetable = false;
  buried = false;
  /** Timing multiplier (enrage < 1). */
  tempo = 1;
  removed = false;
  leashR: number;
  edgeCheckAt = 0;
  /** Held group member: sim time it last fought the player or got closer to her (or she was away)... */
  closeAt = 0;
  /** ...and its distance to her then. */
  closeD = 0;
  boss: BossRt | null = null;

  constructor(id: number, def: EnemyDef, level: number) {
    this.id = id;
    this.def = def;
    this.kind = def.kind;
    this.defId = def.id;
    this.name = def.name;
    this.level = level;
    this.rank = def.rank;
    this.hp = this.maxHp = 1;
    this.radius = def.radius;
    this.height = def.height;
    this.scale = def.scale;
    this.flying = def.flying;
    this.leashR = def.leashRange;
    this.cd = new Array(def.attacks.length).fill(0);
  }
}

export { Vector3 };
