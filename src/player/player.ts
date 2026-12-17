/**
 * The Reachwarden: movement on foot, on the hoverboard and in free fall,
 * melee combos, the fan's gust, and first-person ranged weapons.
 */
import { Group, Object3D, Vector3 } from 'three';
import { bus } from '../core/events';
import type { Input } from '../core/input';
import { G, type MovingPlatform, type Physics } from '../core/physics';
import type { IncomingHit, MeleeSweep, PlayerMode, PlayerPort, PlayerShot, WeaponClass } from '../game/contracts';
import type { Combat } from '../game/combat';
import type { Rpg } from '../game/rpg';
import { audio } from '../core/audio';
import { disposeHeldTool } from '../entities/armament/dispose';
import { CharmSwing, wearCharm } from '../entities/armament/charms';
import { DECK_TOP } from '../entities/board/stance';
import { Humanoid, HERO_LOOK } from '../entities/humanoid';
import { GroundGait } from '../entities/movement/gait';
import { openFan } from '../entities/foldingFan';
import { BOARD_STYLES, FAN_STYLES, turnBoard, makeBoard, makeCrossbow, makeFan, makeFlintlock, makeGlaive, makeHawkLauncher, makeMaul, slingTool, type RangedModel } from '../entities/weapons';
import { HERO_AT, NEAR_FADE } from '../render/materials';
import { LAYER_SHADOW } from '../render/engine';
import { angleDelta, clamp, damp, dampAngle, lerp, smoothstep } from '../util/noise';
import { gustDrop } from './gustDrop';
import type { CameraRig } from './camera';
import { BOARD_TUNES, type BoardHandling } from './boardHandling';
import { glowHalfWidth } from '../world/ways';
import type { GlowStrip } from '../world/trails/glowStrip';
import type { FlowField, FlowRider, FlowSample } from '../world/flow';
import { StuckWatch, type StuckReason } from './unstuck';
import { NO_PROGRESS, NoProgressWatch } from '../core/unstuck-shared';

declare module '../core/events' {
  interface GameEvents {
    playerJump: { air: boolean; board: boolean };
    playerLand: { speed: number; hard: boolean };
    playerSwing: { weapon: WeaponClass; index: number; anim: string; dur: number; hit: number; range: number; arc: number };
    playerSwingHit: { hits: number; tag: string; origin: Vector3; dir: Vector3; range: number; arcDeg: number; final: boolean; anim?: string };
    playerGust: { origin: Vector3; dir: Vector3; air: boolean };
    playerShot: { kind: 'bolt' | 'hawk' | 'spark'; charge: number; origin: Vector3; dir: Vector3 };
    playerPump: { pumps: number; max: number };
    playerDodge: { dir: Vector3 };
    playerMode: { mode: PlayerMode; prev: PlayerMode };
    /** Caught on the board out of a dive. `speed` = fall speed at the catch. */
    playerCatch: { speed: number };
    playerBoost: {};
    playerHurt: { damage: number; heavy: boolean; dir: Vector3 };
    playerStep: { surface: string; pos: Vector3 };
    playerWeaponOut: { slot: 'melee' | 'ranged' };
    playerFlow: { kind: string; id: string; enter: boolean };
    /** Put back on open ground: by the unstuck watch (`reason`) or the Unstuck button. `how`: where to. */
    playerUnstuck: { reason: StuckReason | 'button'; how: UnstuckHow };
  }
}

interface Swing {
  anim: string;
  dur: number;
  /** Fraction of `dur` at which the hit lands. */
  hit: number;
  power: number;
  arc: number;
  range: number;
  knock: number;
  lift: number;
  lunge: number;
  stagger: number;
  sfx: 'fan_swing1' | 'fan_swing2' | 'fan_swing3' | 'fan_swing4' | 'glaive_swing' | 'maul_swing' | 'whirl';
}

const MELEE: Record<'fan' | 'glaive' | 'maul', { tag: string; swings: Swing[]; skill: string }> = {
  fan: {
    tag: 'fan',
    skill: 'gust',
    swings: [
      { anim: 'fan1', dur: 0.36, hit: 0.42, power: 1, arc: 150, range: 2.7, knock: 4.5, lift: 1, lunge: 5.5, stagger: 0.25, sfx: 'fan_swing1' },
      { anim: 'fan2', dur: 0.34, hit: 0.42, power: 1, arc: 150, range: 2.7, knock: 4.5, lift: 1, lunge: 5, stagger: 0.25, sfx: 'fan_swing2' },
      { anim: 'fan3', dur: 0.4, hit: 0.45, power: 1.25, arc: 110, range: 2.9, knock: 4, lift: 6, lunge: 5, stagger: 0.4, sfx: 'fan_swing3' },
      { anim: 'fan4', dur: 0.62, hit: 0.5, power: 1.9, arc: 360, range: 3.3, knock: 9, lift: 3, lunge: 6.5, stagger: 0.6, sfx: 'fan_swing4' },
    ],
  },
  glaive: {
    tag: 'glaive',
    skill: 'whirl',
    swings: [
      { anim: 'glaive1', dur: 0.56, hit: 0.5, power: 1.55, arc: 190, range: 3.8, knock: 6, lift: 1.5, lunge: 4.5, stagger: 0.4, sfx: 'glaive_swing' },
      { anim: 'glaive2', dur: 0.54, hit: 0.5, power: 1.55, arc: 190, range: 3.8, knock: 6, lift: 1.5, lunge: 4.5, stagger: 0.4, sfx: 'glaive_swing' },
      { anim: 'glaive3', dur: 0.72, hit: 0.55, power: 2.5, arc: 70, range: 4.2, knock: 10, lift: 4, lunge: 6, stagger: 0.8, sfx: 'glaive_swing' },
    ],
  },
  maul: {
    tag: 'maul',
    skill: 'slam',
    swings: [
      { anim: 'maul1', dur: 0.86, hit: 0.62, power: 2.9, arc: 100, range: 3.2, knock: 11, lift: 2, lunge: 4, stagger: 1.0, sfx: 'maul_swing' },
      { anim: 'maul2', dur: 0.9, hit: 0.62, power: 3.3, arc: 220, range: 3.5, knock: 9, lift: 8, lunge: 4, stagger: 1.0, sfx: 'maul_swing' },
    ],
  },
};

const GRAV = 29;
const RUN = 6.3;
const SPRINT = 8.8;
const JUMP_V = 9.8;
const AIR_JUMP_V = 9.0;
const BOARD_CRUISE = 14.5;
const BOARD_BOOST = 24;
const HOVER = 0.55;
export const EYE = 1.56;

const _move = new Vector3();
const _v = new Vector3();
const _v2 = new Vector3();
const _delta = new Vector3();
const _brink = new Vector3();
const _n = new Vector3();
const _down = new Vector3(0, -1, 0);
const _up = new Vector3(0, 1, 0);
const _flow: FlowSample = { strength: 0, vel: new Vector3(), kind: null, id: '', center: new Vector3(), lookAhead: new Vector3() };
const _flowRider: FlowRider = { heading: new Vector3(), current: '' };

/** A craft the hero can fly. The player moves it while piloting; the world owns it otherwise. */
/** Where an unstuck put her: the nearest open ground, her last safe spot, her shrine, or nowhere (none to go to: she stays). */
export type UnstuckHow = 'nearest' | 'safe' | 'respawn' | 'stay';
/** The last safe spot is kept this often (s), and becomes it once she has walked this far (m) off it. */
const SAFE_EVERY = 0.25;
const SAFE_LEAVE = 0.5;
/** A second Unstuck press within this many seconds goes straight to the shrine. */
export const UNSTUCK_AGAIN = 8;
const _rescue = new Vector3();
const _settle = new Vector3();

export interface Vehicle {
  node: Object3D;
  /** Height of the seat above the node's origin. */
  seatY: number;
  yaw: number;
  speed: number;
  vy: number;
  turn: number;
  /** Cruising speed, m/s. */
  cruise: number;
  /** Lowest and highest she will fly. */
  floor: number;
  ceil: number;
  /** Called when the pilot steps off. */
  exit(): void;
}

export class Player implements PlayerPort {
  readonly pos = new Vector3();
  readonly vel = new Vector3();
  yaw = Math.PI / 2;
  readonly radius = 0.34;
  readonly height = 1.7;
  mode: PlayerMode = 'foot';
  platform: MovingPlatform | null = null;
  /** The departing deck's world-space velocity, used as the reference for air steering. */
  private launchVelocity = new Vector3();
  private launchDeck: MovingPlatform | null = null;
  private readonly hopOrigin = new Vector3();
  private centredHop = false;
  private readonly offBus: (() => void)[];

  readonly root = new Group();
  readonly hero: Humanoid;
  private readonly gait = new GroundGait();
  private bodyTilt = new Object3D();
  private boardMesh: Group;
  private boardId = '';
  private meleeMesh: Object3D | null = null;
  private charm: Group | null = null;
  private charmSwing = new CharmSwing();
  private meleeId = '';
  private rangedId = '';
  private rangedOutfit = '';
  /** First-person arms + weapon, parented to the camera. */
  readonly viewmodel = new Group();
  private vmWeapon: RangedModel | null = null;
  private vmKick = 0;
  private vmPump = 0;
  private vmSway = new Vector3();
  private vmDraw = 0;

  grounded = false;
  private airTime = 0;
  /** After stepping off the board on purpose, the wind leaves you alone for a moment. */
  private noCatchT = 0;
  private coyote = 0;
  private jumpBuffer = 0;
  private airJumps = 1;
  private jumpHeld = false;
  private softFall = 0;
  private stagger = 0;
  /** Seconds a knock is still held back at a brink. */
  private brink = 0;
  private iframes = 0;
  private respawnGrace = 0;
  stamina = 100;
  maxStamina = 100;
  private staminaDelay = 0;
  private dodgeT = 0;
  private dodgeDir = new Vector3();
  private sprinting = false;
  /** Heel or toe contact this frame, for the ripples in the shallows. */
  get footfall(): Vector3 | undefined { return this.gait.contact?.pos; }
  private surface = 'grass';

  // melee
  weaponOut: 'melee' | 'ranged' = 'melee';
  private swing: Swing | null = null;
  private swingT = 0;
  private swingDur = 0;
  private swingHitDone = false;
  private fanArc: MeleeSweep | null = null;
  private combo = 0;
  private comboReset = 0;
  private queued = false;
  private skillCd = 0;
  readonly skillCdMax = 4;
  private skillAnim = '';
  private skillT = 0;
  private skillDur = 0;
  private skillHit = false;
  private target: { pos: Vector3 } | null = null;
  private actionAnim = '';
  private actionT = 0;
  private actionDur = 0;
  private hurtT = 9;
  private bossImpulse = false;
  private guardT = 0;
  private fanSpread = .096;

  // ranged
  pumps = 0;
  private pumpT = 0;
  private pumping = false;
  private rangedQueued = false;
  private attackCancellation = 0;
  private fireCd = 0;
  ammo = 6;
  private reloadT = 0;

  // board
  boardHandling: BoardHandling = 'deep-carve';
  /** Keep the board at a launch or landing point until the rider moves. */
  boardHold = false;
  private boardNeutralTime = 0;
  private boardYaw = 0;
  private boardHeading = 0;
  private boardSpeed = 0;
  private boardLean = 0;
  private boardPitch = 0;
  boosts = 2;
  maxBoosts = 2;
  private boostRegen = 0;
  boostT = 0;
  private boardAir = 0;
  private mountT = 0;
  private hoverBob = 0;
  private inFlow = '';
  get currentRiver(): string { return this.mode === 'board' && !this.boardHold ? this.inFlow : ''; }
  get ridingPath(): readonly Vector3[] | undefined {
    const river = this.currentRiver && this.flow?.river?.(this.currentRiver);
    return river && river.active ? river.pts : undefined;
  }
  readonly riverBend = new Vector3();
  private flowT = 0;
  private onGlow = false;
  glowStrips: readonly GlowStrip[] = [];
  private crossing: GlowStrip | undefined;
  get glowPitch(): number | undefined { return this.crossing?.pitch(this.pos); }
  private boardBraking = false;
  private boardSupported = false;
  private releasedRiver = '';
  private releaseT = 0;
  private carveT = 0;

  // dive
  private diveT = 0;
  private bodyPitch = 0;
  private bodyRoll = 0;
  /**
   * The last safe spot: open ground she stood on and then walked SAFE_LEAVE m off, since her last
   * teleport (a trap no test sees is never left, so never kept). Only good while `safeSpot` says so.
   */
  readonly lastSafe = new Vector3();
  private safeOk = false;
  private safeT = 0;
  /** Open ground she stands on: the last safe spot once she walks off it. */
  private readonly pending = new Vector3();
  private pendingOk = false;
  /** Going nowhere while pushed (src/core/unstuck-shared.ts). */
  private readonly watch = new NoProgressWatch();
  /** The last finite place she was (a NaN with nowhere else to go comes back here, never to the origin). */
  private readonly lastFinite = new Vector3(NaN, NaN, NaN);
  private fellT = 0;
  private readonly stuck: StuckWatch;
  private clock = 0;
  private unstuckAt = -1e9;
  /** Where she wakes when nothing nearer will do: writes `out`, returns yaw (Game: the director's shrine point). */
  respawnPoint: ((out: Vector3) => number) | null = null;

  /** Camera-relative input can be frozen by the game (dialog, cutscene). */
  frozen = false;
  private conversationLens = false;
  /** The craft being flown (see `pilot`). */
  vehicle: Vehicle | null = null;
  combat: Combat | null = null;
  flow: FlowField | null = null;
  glowGuide: ((pos: Vector3, center: Vector3) => boolean) | null = null;
  /** Speed 0..1 for wind/fx. */
  speed01 = 0;
  /** Seconds since the player last dealt or took damage. */
  sinceCombat = 99;

  constructor(
    private physics: Physics,
    private input: Input,
    private rig: CameraRig,
    private rpg: Rpg,
  ) {
    this.stuck = new StuckWatch(physics);
    this.hero = new Humanoid(HERO_LOOK);
    this.root.add(this.bodyTilt);
    this.bodyTilt.add(this.hero.root);
    this.boardMesh = makeBoard();
    this.boardMesh.visible = false;
    this.root.add(this.boardMesh);
    this.viewmodel.visible = false;
    this.refreshGear();
    this.offBus = [
      bus.on('equipmentChanged', () => this.refreshGear()),
      bus.on('flagChanged', ({ flag }) => {
        if (flag === 'board_patch' || flag === 'board_fitting' || flag === 'outfit') this.refreshGear();
      }),
      bus.on('itemUsed', ({ effect }) => {
        if (effect === 'stamina') this.stamina = this.maxStamina;
      }),
    ];
  }

  dispose(): void {
    for (const off of this.offBus) off();
    this.offBus.length = 0;
    disposeHeldTool(this.meleeMesh);
    disposeHeldTool(this.charm);
    disposeHeldTool(this.vmWeapon?.root);
    this.meleeMesh = null;
    this.vmWeapon = null;
  }

  get alive(): boolean {
    return this.mode !== 'dead';
  }
  get invulnerable(): boolean {
    // frozen = in a conversation or a respawn fade: you cannot fight back, so nothing may hurt you
    return this.frozen || this.iframes > 0 || this.respawnGrace > 0 || this.mode === 'cutscene' || this.mode === 'dead';
  }
  get firstPerson(): boolean {
    return this.weaponOut === 'ranged' && (this.mode === 'foot' || this.mode === 'mount') && !!this.rangedClass;
  }
  get meleeClass(): 'fan' | 'glaive' | 'maul' | null {
    const w = this.rpg.weapon('melee');
    return w ? (w.weaponClass as 'fan' | 'glaive' | 'maul') : null;
  }
  get rangedClass(): 'crossbow' | 'hawk' | 'flintlock' | null {
    const w = this.rpg.weapon('ranged');
    return w ? (w.weaponClass as 'crossbow' | 'hawk' | 'flintlock') : null;
  }
  get skillReady(): number {
    return 1 - clamp(this.skillCd / this.skillCdMax, 0, 1);
  }
  get skillName(): string {
    const c = this.meleeClass;
    if (!c) return '';
    if (c === 'fan') return this.rpg.unlocked('gust') ? 'gust' : '';
    return MELEE[c].skill;
  }
  get canBoard(): boolean {
    return this.rpg.unlocked('board');
  }
  get maxPumps(): number {
    return Math.max(1, this.rpg.combatStats().maxPumps || 3);
  }
  get isSwinging(): boolean {
    return !!this.swing || !!this.skillAnim;
  }

  /** Swap meshes when equipment changes. */
  refreshGear(): void {
    this.hero.setDetail(true, this.rpg.outfit);
    const charmId = this.rpg.equipped.charm?.itemId;
    if (charmId !== this.charm?.name) {
      disposeHeldTool(this.charm);
      this.charm = charmId ? wearCharm(this.hero, charmId) : null;
      this.charmSwing.reset();
    }
    const m = this.rpg.weapon('melee');
    const mid = m?.itemId ?? '';
    if (mid !== this.meleeId) {
      this.meleeId = mid;
      disposeHeldTool(this.meleeMesh);
      this.meleeMesh = null;
      if (m) {
        const cls = m.weaponClass;
        if (cls === 'fan') this.meleeMesh = makeFan(FAN_STYLES[m.itemId] ?? FAN_STYLES.default);
        else if (cls === 'glaive') this.meleeMesh = makeGlaive(m.itemId);
        else this.meleeMesh = makeMaul(m.itemId);
      }
    }
    const r = this.rpg.weapon('ranged');
    const rid = r?.itemId ?? '';
    const changing=rid!==this.rangedId;
    const kit=this.rpg.outfit;
    if (changing || (r && kit!==this.rangedOutfit)) {
      if(changing){
        this.rangedId = rid;
        this.cancelRanged();
        this.vmDraw = this.reloadT = this.vmPump = this.vmKick = 0;
        this.ammo = this.rpg.combatStats().magazine || 6;
      }
      this.rangedOutfit=kit;
      disposeHeldTool(this.vmWeapon?.root);
      this.vmWeapon = null;
      if (r) {
        const cls = r.weaponClass;
        this.vmWeapon = cls === 'crossbow' ? makeCrossbow(r.itemId,kit) : cls === 'hawk' ? makeHawkLauncher(r.itemId,kit) : makeFlintlock(r.itemId,kit);
        this.viewmodel.add(this.vmWeapon.root);
      } else if (this.weaponOut === 'ranged') {
        this.weaponOut = 'melee';
      }
    }
    const bid = this.rpg.equipped.board?.itemId ?? 'board_plank';
    const key = [bid, this.rpg.boardPatch, this.rpg.boardFitting].join(':');
    if (key !== this.boardId) {
      this.boardId = key;
      const vis = this.boardMesh.visible;
      this.boardMesh.removeFromParent();
      this.boardMesh = makeBoard(BOARD_STYLES[bid] ?? BOARD_STYLES.board_plank, this.rpg.boardPatch, this.rpg.boardFitting);
      this.boardMesh.visible = vis;
      this.root.add(this.boardMesh);
    }
    const st = this.rpg.combatStats();
    this.maxBoosts = Math.max(1, st.boardBoosts || 2);
    this.maxStamina = 100 * (1 + (st.staminaBonus || 0));
    this.placeMelee(true);
  }

  private placeMelee(refit=false): void {
    const m = this.meleeMesh;
    if (!m) return;
    const inHand = this.weaponOut === 'melee' && (this.mode === 'foot' || this.mode === 'mount') && (this.guardT > 0 || this.isSwinging);
    const parent = inHand ? this.hero.gripR : this.hero.back;
    if (m.parent !== parent || refit) {
      if(m.parent !== parent) parent.add(m);
      m.position.set(0, 0, 0);
      m.rotation.set(0, 0, 0);
      if (!inHand) {
        slingTool(m,this.meleeClass,!!this.charm);
        if (this.meleeClass==='fan') {
          this.fanSpread=.096;
          openFan(m,this.fanSpread);
        }
      } else {
        m.scale.setScalar(1);
      }
    }
  }

  /**
   * Put her here. Every place she is put goes through open ground (docs/SAVES.md): a spot in a
   * solid (buried, her feet in one, under the land) moves to the nearest open ground she can
   * reach from it. The last safe spot starts over from here.
   */
  teleport(p: Vector3, yaw?: number): void {
    this.arc = null;
    this.bossImpulse = false;
    this.clearFineAim();
    this.pos.copy(p);
    this.crossing = undefined;
    this.vel.set(0, 0, 0);
    this.platform = null;
    this.launchVelocity.set(0, 0, 0);
    this.launchDeck = null;
    if (yaw !== undefined) {
      this.yaw = yaw;
      this.boardHeading = this.boardYaw = yaw;
    }
    this.boardSpeed = 0;
    this.boardBraking = this.boardSupported = false;
    this.releaseT = this.carveT = 0;
    if (this.mode !== 'cutscene') this.settle();
    this.root.position.copy(this.pos);
    this.stuck?.reset();
    this.watch.reset(this.pos);
    this.safeOk = false;
    this.pendingOk = false;
    this.markSafe();
  }

  /** Put a practice rider back at the lip with a fresh board and camera. */
  resetRide(p: Vector3, yaw: number): void {
    this.arc = null;
    this.setMode('foot');
    this.teleport(p, yaw);
    this.boosts = this.maxBoosts;
    this.boardHold = false;
    this.riverBend.setScalar(0);
    this.boostT = this.boostRegen = this.airTime = this.noCatchT = 0;
    this.inFlow = '';
    this.onGlow = false;
    this.rig.snapBehind(yaw);
  }

  /**
   * Put her here as she is, with no open-ground check: what a solid growing round her, a deck
   * carrying her into rock or an old build's save does. For tests and tools; the game teleports.
   */
  placeUnchecked(p: Vector3): void {
    this.pos.copy(p);
    this.crossing = undefined;
    this.vel.set(0, 0, 0);
    this.platform = null;
    this.launchVelocity.set(0, 0, 0);
    this.launchDeck = null;
    this.pendingOk = false;
    this.root.position.copy(p);
    this.stuck?.reset();
    this.watch.reset(this.pos);
  }

  /** A spot she is in a solid at: moved to the nearest open ground she can reach (10 m, then 20 m). */
  private settle(): void {
    const p = this.pos;
    if (!Number.isFinite(p.x + p.y + p.z) || !this.physics.embeddedSpot(p)) return;
    if (this.physics.findOpenGround(p, _settle, 10) || this.physics.findOpenGround(p, _settle, 20)) p.copy(_settle);
  }

  /** The last safe spot (open ground walked off since the last teleport), or null. */
  get safeSpot(): Vector3 | null {
    return this.safeOk ? this.lastSafe : null;
  }

  /** In a solid, or pushed and going nowhere: this spot is neither kept as safe nor saved. */
  get suspect(): boolean {
    return this.watch.suspect || !!this.stuck?.counting;
  }

  /**
   * Keep the last safe spot (SAFE_EVERY s, on foot on open ground off any deck): the open ground
   * she stood on last time becomes it once she has walked SAFE_LEAVE m off it; this spot, if it
   * is open ground, waits its turn.
   */
  private markSafe(): void {
    const p = this.pos, q = this.pending;
    if (this.pendingOk && Math.hypot(p.x - q.x, p.z - q.z) > SAFE_LEAVE) {
      if (this.physics.isOpenGround(q)) {
        this.lastSafe.copy(q);
        this.safeOk = true;
      }
      this.pendingOk = false;
    }
    // (a deck moves on: the spot she stood on it is no place to come back to)
    if (this.platform || this.suspect || !this.physics.isOpenGround(p) || this.physics.deckUnder(p)) return;
    q.copy(p);
    this.pendingOk = true;
  }

  private arc: { a: Vector3; b: Vector3; h: number; t: number; dur: number; skiff: boolean; frame?: MovingPlatform; bend?: Vector3 } | null = null;

  /** Both ends are world positions. Pass a frame to keep the entire flight
   * on the same moving deck, including a passage through a turning hatch. */
  rideGust(to: Vector3, height: number, dur: number, skiff = false, frame?: MovingPlatform, bend?: Vector3): void {
    if (this.mode === 'dead' || this.mode === 'vehicle') return;
    if (this.mode === 'dive') this.setMode('foot');
    const a = this.pos.clone(), b = to.clone();
    if (frame) {
      frame.object.worldToLocal(a);
      frame.object.worldToLocal(b);
    }
    this.arc = { a, b, h: height, t: 0, dur, skiff, frame, bend: frame && bend ? frame.object.worldToLocal(bend.clone()) : bend };
    this.platform = null;
    this.launchVelocity.set(0, 0, 0);
    this.launchDeck = null;
    this.grounded = false;
    this.swing = null;
    if (!skiff) audio.play('gust');
    bus.emit('playerJump', { air: true, board: this.mode === 'board' });
  }

  /** A boss can still knock us clear of an edge. A recovery vent can
   * answer that impulse once, leaving jumps and voluntary exits alone. */
  get thrownByBoss(): boolean {
    return this.bossImpulse && this.hurtT < 1.15 && !this.launched && this.alive && !this.frozen;
  }

  returnOnGust(to: Vector3, height: number, dur: number, bend: Vector3): void {
    this.bossImpulse = false;
    if (this.mode === 'board') this.setMode('foot');
    this.cancelRanged();
    this.rideGust(to, height, dur, false, undefined, bend);
    this.iframes = Math.max(this.iframes, dur + .52);
  }

  get launched(): boolean {
    return this.arc !== null;
  }

  get ridingSkiff(): boolean {
    return this.arc?.skiff === true;
  }

  get climbingOnBoard(): boolean {
    return this.mode === 'board' && this.rig.pitch > 0.22 && this.input.move.y > 0.35;
  }

  /** Park relative to the deck when the rider has released the stick. */
  holdBoardOnDeck(minNeutralTime = 0): boolean {
    return !!this.platform && this.boardNeutralTime >= minNeutralTime && this.parkBoard();
  }

  /** Park on supported ground at the end of a landing current. */
  holdBoardOnGround(minNeutralTime = 0): boolean {
    return !this.platform && this.boardSupported && this.boardNeutralTime >= minNeutralTime && this.parkBoard();
  }

  private parkBoard(): boolean {
    const { x, y } = this.input.move;
    if (this.mode !== 'board' || this.boardHold || Math.hypot(x, y) > 0.11) return false;
    this.boardHold = true;
    this.boardSpeed = 0;
    this.vel.x = this.vel.z = 0;
    if (this.inFlow) {
      this.releasedRiver = this.inFlow;
      this.releaseT = 0.65;
      this.leaveBoardFlow();
    }
    return true;
  }

  private updateArc(dt: number): void {
    const a = this.arc!;
    a.t = Math.min(1, a.t + dt / a.dur);
    // ease out of the launch, ease into the landing
    const t = a.t;
    const prev = _delta.copy(this.pos);
    if (a.bend) gustDrop(this.pos, a.a, a.b, a.bend, a.h, t);
    else {
      this.pos.lerpVectors(a.a, a.b, t);
      this.pos.y += a.h * 4 * t * (1 - t);
    }
    if (a.frame) a.frame.object.localToWorld(this.pos);
    this.vel.copy(this.pos).sub(prev).divideScalar(Math.max(dt, 1e-4));
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (hs > 0.5) {
      this.yaw = Math.atan2(this.vel.x, this.vel.z);
      this.boardYaw = this.yaw;
    }
    this.grounded = false;
    this.airTime = 0.3;
    if (t >= 1) {
      this.arc = null;
      // the arc ends where it was built to: that spot goes through open ground like any teleport
      this.settle();
      this.vel.multiplyScalar(0.45);
      this.vel.y = Math.max(this.vel.y, -6);
      this.softFall = 1.4;
      this.noCatchT = Math.max(this.noCatchT, 0.55);
      this.airJumps = 1;
    }
  }

  private leaveDeck(shortHop = false): void {
    const deck = this.platform;
    if (!deck) return;
    deck.velocityAt(this.pos, this.launchVelocity);
    this.launchDeck = deck;
    this.centredHop = shortHop;
    if (shortHop) deck.object.worldToLocal(this.hopOrigin.copy(this.pos));
    this.vel.add(this.launchVelocity);
    this.platform = null;
  }

  /** Still over the floor we jumped from. The lip is the boundary,
   * even when a wind river ends on a moving deck. */
  private overLaunchDeck(reach: number): boolean {
    return !!this.launchDeck &&
      this.physics.cast(_brink.copy(this.pos).addScaledVector(_up, 0.1), _down, reach, G.PLATFORM) >= 0 &&
      this.physics.platformOf(this.physics.lastHandle) === this.launchDeck;
  }

  setMode(m: PlayerMode): void {
    if (m === this.mode) return;
    const prev = this.mode;
    this.mode = m;
    if (!this.firstPerson) this.clearFineAim();
    this.boardMesh.visible = m === 'board';
    if (prev === 'board') {
      this.boardHold = false;
      this.crossing = undefined;
    }
    this.boardNeutralTime = 0;
    if (m !== 'foot') {
      this.swing = null;
      this.skillAnim = '';
      this.cancelRanged();
    }
    if (m === 'board') {
      this.boardYaw = Math.hypot(this.vel.x, this.vel.z) > 2 ? Math.atan2(this.vel.x, this.vel.z) : this.yaw;
      this.boardHeading = this.boardYaw;
      this.boardSpeed = Math.max(Math.hypot(this.vel.x, this.vel.z), 6);
      this.mountT = 0.3;
      this.boardAir = 0;
      this.boardBraking = this.boardSupported = false;
      this.releaseT = this.carveT = 0;
      // A board caught in mid-air starts from the complete world velocity.
      this.launchVelocity.set(0, 0, 0);
      this.launchDeck = null;
    }
    if (m === 'dive') this.diveT = 0;
    bus.emit('playerMode', { mode: m, prev });
  }

  // ───────────────────────── PlayerPort ─────────────────────────

  applyHit(hit: IncomingHit): boolean {
    if (this.invulnerable) return false;
    const dmg = this.rpg.takeDamage(hit.damage, hit.source);
    this.boardHold = false;
    this.crossing = undefined;
    this.sinceCombat = 0;
    this.hurtT = 0;
    this.bossImpulse = hit.source?.rank === 'boss';
    // The exit current lies across the Keelwarden's sweep. Leave it to
    // a deliberate board press until the bellows have answered the blow.
    if (hit.source?.kind === 'keelwarden') this.noCatchT = Math.max(this.noCatchT, 1.15);
    const k = this.mode === 'board' ? 0.6 : 1;
    this.vel.x += hit.knock.x * k;
    this.vel.z += hit.knock.z * k;
    if (hit.knock.y > 0) {
      this.vel.y = Math.max(this.vel.y, hit.knock.y);
      this.grounded = false;
      this.coyote = 0;
    }
    this.stagger = hit.heavy ? 0.45 : 0.18;
    // an ordinary blow sends her sprawling, not over the edge (a boss still can)
    if (this.mode === 'foot' && hit.source?.rank !== 'boss') this.brink = 0.9;
    if (hit.heavy) {
      this.swing = null;
      this.skillAnim = '';
      this.cancelRanged();
      if (this.mode === 'board') this.setMode('foot');
    }
    this.iframes = Math.max(this.iframes, 0.25);
    this.rig.shake(hit.heavy ? 0.6 : 0.3);
    _v.copy(hit.knock).setY(0);
    if (_v.lengthSq() < 0.01) _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).negate();
    bus.emit('playerHurt', { damage: dmg, heavy: hit.heavy, dir: _v.clone().normalize() });
    if (this.rpg.dead) this.die();
    return true;
  }

  die(): void {
    if (this.mode === 'dead') return;
    this.setMode('dead');
    this.vel.set(0, 0, 0);
  }

  revive(p: Vector3, yaw: number): void {
    this.mode = 'foot';
    this.boardMesh.visible = false;
    this.teleport(p, yaw);
    this.respawnGrace = 2.5;
    this.stamina = this.maxStamina;
    this.airJumps = 1;
    this.grounded = false;
    this.airTime = 0;
    this.stagger = 0;
    bus.emit('playerMode', { mode: 'foot', prev: 'dead' });
  }

  // ───────────────────────── frame ─────────────────────────

  update(dt: number): void {
    const inp = this.input;
    const rig = this.rig;
    const cancelledAttack = inp.attackCancellation ?? 0;
    if (cancelledAttack !== this.attackCancellation) {
      this.attackCancellation = cancelledAttack;
      this.cancelRanged();
      this.queued = false;
    }
    this.iframes = Math.max(0, this.iframes - dt);
    this.respawnGrace = Math.max(0, this.respawnGrace - dt);
    this.stagger = Math.max(0, this.stagger - dt);
    this.skillCd = Math.max(0, this.skillCd - dt);
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.softFall = Math.max(0, this.softFall - dt);
    this.hurtT += dt;
    this.sinceCombat += dt;
    this.guardT = Math.max(0, this.guardT - dt);
    this.boostT = Math.max(0, this.boostT - dt);
    this.staminaDelay = Math.max(0, this.staminaDelay - dt);
    if (this.staminaDelay <= 0) this.stamina = Math.min(this.maxStamina, this.stamina + 24 * dt);
    if (this.boosts < this.maxBoosts) {
      this.boostRegen += dt;
      if (this.boostRegen > 4.5) {
        this.boostRegen = 0;
        this.boosts++;
      }
    }

    // carried by whatever we stand on
    if (this.platform && this.mode !== 'vehicle') {
      const dy = this.platform.carry(this.pos);
      this.yaw += dy;
      this.boardYaw += dy;
      this.boardHeading += dy;
      rig.yaw += dy;
      this.vel.applyAxisAngle(_up, dy);
    }

    // camera-relative intent
    const live = !this.frozen && this.mode !== 'dead' && this.mode !== 'cutscene';
    if ((!live || inp.uiOpen) && (this.rangedQueued || this.pumping)) this.cancelRanged();
    let mx = live ? inp.move.x : 0;
    let my = live ? inp.move.y : 0;
    const mag = Math.min(1, Math.hypot(mx, my));
    const sy = Math.sin(rig.yaw);
    const cy = Math.cos(rig.yaw);
    // forward = (sy, cy); right = (-cy, sy)
    _move.set(sy * my - cy * mx, 0, cy * my + sy * mx);
    if (mag > 1e-3) _move.multiplyScalar(mag / Math.max(_move.length(), 1e-4));
    else _move.set(0, 0, 0);
    if (live) rig.look(inp.look.x, inp.look.y);

    // (a jump pressed this frame, for the no-progress watch: a jump that rises nowhere means a trap)
    const jumped = live && (this.mode === 'foot' || this.mode === 'mount') && inp.pressed('jump');
    if (live && inp.pressed('swap')) this.swapWeapon();
    if (live && inp.pressed('board')) {
      if (this.ridingSkiff) this.arc = null;
      this.toggleBoard();
    }
    if (live && !jumped && !inp.uiOpen && !this.firstPerson && !this.arc && !this.platform && this.mode === 'foot' &&
        this.grounded && mag > .19 && this.canBoard && this.dodgeT <= 0 && this.stagger <= 0 && !this.isSwinging) {
      for (const strip of this.glowStrips) {
        if (strip.walkingOut(this.pos, _move, this.vel)) {
          this.mountBoard();
          break;
        }
      }
    }
    // the wind catches you: fall into a wind river or an updraft and the board is under your feet
    this.noCatchT = Math.max(0, this.noCatchT - dt);
    if (live && !this.arc && this.noCatchT <= 0 && this.flow && this.canBoard && !this.grounded && ((this.mode === 'foot' && this.airTime > 0.3) || this.mode === 'dive')) {
      this.wind();
      // A short hop beneath the incoming wind should land on foot.
      // A deliberate call, a dive or a jump off the deck still flies.
      if (_flow.strength > 0.3 && !(this.mode === 'foot' && this.airTime < 0.55 && this.overLaunchDeck(2.3))) {
        this.toggleBoard();
      }
    }
    this.updateFineAim(live && !this.arc && !inp.uiOpen);
    if (live && inp.pressed('use')) this.rpg.inventory.useTonic();

    if (this.brink > 0) {
      this.brink -= dt;
      const hv = Math.hypot(this.vel.x, this.vel.z);
      if (hv > 1.5 && this.mode === 'foot') {
        // ground under her now, none where the knock is carrying her: the knock dies at the brink
        _brink.set(this.pos.x, this.pos.y + 1.5, this.pos.z);
        if (this.physics.cast(_brink, _down, 9) >= 0) {
          const look = Math.max(0.8, hv * 0.3) / hv;
          _brink.x += this.vel.x * look;
          _brink.z += this.vel.z * look;
          // a drop of more than a few metres ahead is the brink: an island's flank lies under its rim
          if (this.physics.cast(_brink, _down, 5) < 0) {
            this.vel.x = 0;
            this.vel.z = 0;
          }
        }
      }
    }
    if (this.arc) {
      this.updateArc(dt);
    } else switch (this.mode) {
      case 'foot':
      case 'mount':
        this.updateFoot(dt, mag, live);
        break;
      case 'board':
        this.updateBoard(dt, mag, live);
        break;
      case 'dive':
        this.updateDive(dt, mag, live);
        break;
      case 'vehicle':
        this.updatePilot(dt, mag, live);
        break;
      case 'dead':
        this.vel.x = damp(this.vel.x, 0, 6, dt);
        this.vel.z = damp(this.vel.z, 0, 6, dt);
        this.vel.y -= GRAV * dt;
        _delta.copy(this.vel).multiplyScalar(dt);
        this.physics.movePlayer(this.pos, _delta, { snap: false });
        if (this.physics.result.grounded) this.vel.y = 0;
        break;
      default:
        break;
    }

    // remember solid ground to come back to (open ground walked off only: never in a solid, on a deck,
    // in a crease, or where she is going nowhere)
    if (this.grounded && this.mode === 'foot' && !this.platform && !this.arc) {
      this.safeT -= dt;
      if (this.safeT <= 0) {
        this.safeT = SAFE_EVERY;
        this.markSafe();
      }
    }
    // stuck in the world (buried, feet sunk, wedged, out of bounds, NaN): put her back on open ground
    this.clock += dt;
    const wind = !!this.flow && _flow.strength > 0.05;
    const why = this.stuck.update(dt, {
      pos: this.pos, vel: this.vel, mode: this.mode, grounded: this.grounded,
      steep: this.grounded && this.physics.result.groundNormal.y < 0.6, push: live ? mag : 0,
      carried: !!this.platform || wind, thrown: !!this.arc,
    });
    if (why) this.rescue(why);
    else {
      // no progress: pushed (or jumping) going nowhere, and a trap, not a wall (src/core/unstuck-shared.ts)
      const free = (this.mode === 'foot' || this.mode === 'mount') && live && !this.arc && !this.platform && !wind
        && this.dodgeT <= 0 && this.stagger <= 0 && !this.swing && !this.skillAnim;
      const W = this.watch;
      W.step(dt, this.pos, free, live ? _move.x : 0, live ? _move.z : 0, jumped, !this.grounded && this.vel.y <= 0);
      if (free && W.held >= NO_PROGRESS.hold && W.trapped(this.physics.feetSunk(this.pos) || this.physics.boxed(this.pos))) this.rescue('trapped');
    }
    if (Number.isFinite(this.pos.x + this.pos.y + this.pos.z)) this.lastFinite.copy(this.pos);
    // the cloud sea always catches you
    if (this.pos.y < this.physics.cloudY + 1.5 && this.mode !== 'cutscene' && this.fellT <= 0) {
      this.fellT = 3;
      bus.emit('playerFell', {});
    }
    this.fellT = Math.max(0, this.fellT - dt);

    this.updateVisual(dt, mag);
  }

  // ───────────────────────── unstuck ─────────────────────────

  /**
   * Set her free (docs/SAVES.md): the nearest open ground she can reach from where she is held
   * (no wall, gate or rock between; a trap no test sees: at least a step away), else, wedged in the
   * air, the open ground she stood on last, else her last safe spot, else her shrine, else (a bare
   * test rig with none) she stays. Out of bounds: the last safe spot, else her shrine. NaN: her
   * shrine.
   */
  private rescue(reason: StuckReason): void {
    const to = _rescue, P = this.physics, p = this.pos;
    if (reason === 'nan') return void this.toRespawn(reason);
    if (reason !== 'out' && Number.isFinite(p.x + p.y + p.z)) {
      const min = reason === 'trapped' ? 1 : 0;
      if (P.findOpenGround(p, to, 10, min) || P.findOpenGround(p, to, 20, min)) return this.putDown(to, reason, 'nearest');
      if (reason === 'wedged' && this.pendingOk && P.isOpenGround(this.pending)) return this.putDown(to.copy(this.pending), reason, 'safe');
    }
    const safe = this.safeSpot;
    if (safe && safe.distanceTo(p) > 0.5 && P.isOpenGround(safe)) return this.putDown(to.copy(safe), reason, 'safe');
    this.toRespawn(reason);
  }

  /**
   * The Unstuck button: the nearest open ground she can reach (at least a step away when she
   * already stands on some); pressed again within UNSTUCK_AGAIN seconds, or with nothing near,
   * her shrine. Returns where she went, or null when it cannot help now (dead, in a cutscene,
   * flying a craft).
   */
  unstuck(): UnstuckHow | null {
    if (this.mode === 'dead' || this.mode === 'cutscene' || this.mode === 'vehicle') return null;
    const again = this.clock - this.unstuckAt < UNSTUCK_AGAIN;
    this.unstuckAt = this.clock;
    const to = _rescue;
    if (!again && this.physics.findOpenGround(this.pos, to, 10, this.physics.isOpenGround(this.pos) ? 1 : 0)) {
      this.putDown(to, 'button', 'nearest');
      return 'nearest';
    }
    return this.toRespawn('button');
  }

  /** Her shrine (the director's checked shrine point), else her last safe spot, else nowhere: she stays (never the origin). */
  private toRespawn(reason: StuckReason | 'button'): UnstuckHow {
    const to = _rescue;
    if (this.respawnPoint) {
      const yaw = this.respawnPoint(to);
      this.putDown(to, reason, 'respawn', yaw);
      return 'respawn';
    }
    const safe = this.safeSpot;
    if (safe) {
      this.putDown(to.copy(safe), reason, 'safe');
      return 'safe';
    }
    // nowhere to go: a NaN comes back to her last finite place; anything else stays where it is
    const p = this.pos;
    if (!Number.isFinite(p.x + p.y + p.z)) p.copy(this.lastFinite);
    if (!Number.isFinite(this.vel.x + this.vel.y + this.vel.z)) this.vel.set(0, 0, 0);
    this.stuck.reset();
    this.watch.reset(p);
    bus.emit('playerUnstuck', { reason, how: 'stay' });
    return 'stay';
  }

  private putDown(to: Vector3, reason: StuckReason | 'button', how: UnstuckHow, yaw?: number): void {
    if (this.mode === 'board' || this.mode === 'dive') this.setMode('foot');
    this.arc = null;
    this.teleport(to, Number.isFinite(yaw) ? yaw : Number.isFinite(this.yaw) ? undefined : 0);
    this.grounded = false;
    this.airTime = 0;
    this.stagger = 0;
    bus.emit('playerUnstuck', { reason, how });
  }

  // ───────────────────────── on foot ─────────────────────────

  private updateFoot(dt: number, mag: number, live: boolean): void {
    const inp = this.input;
    const fp = this.firstPerson;
    const st = this.rpg.combatStats();

    // timers
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.comboReset = Math.max(0, this.comboReset - dt);
    if (this.comboReset <= 0 && !this.swing) this.combo = 0;
    if (live && inp.pressed('jump')) this.jumpBuffer = 0.14;
    this.jumpHeld = live && inp.held('jump');

    // dodge
    if (live && inp.pressed('dodge') && this.dodgeT <= 0 && this.stamina >= 22 && this.stagger <= 0) {
      this.stamina -= 22;
      this.staminaDelay = 0.7;
      this.dodgeT = 0.36;
      this.iframes = Math.max(this.iframes, 0.3);
      if (mag > 0.2) this.dodgeDir.copy(_move).normalize();
      else this.dodgeDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(fp ? -1 : 1);
      this.swing = null;
      this.queued = false;
      this.skillAnim = '';
      this.cancelRanged();
      this.startAction('dodge', 0.36);
      if (!fp) this.yaw = Math.atan2(this.dodgeDir.x, this.dodgeDir.z);
      audio.play('dodge');
      bus.emit('playerDodge', { dir: this.dodgeDir.clone() });
    }
    this.sprinting = live && inp.held('sprint') && mag > 0.5 && !fp;

    // desired horizontal velocity
    let speed = (this.sprinting ? SPRINT : RUN) * (1 + (st.moveSpeedBonus || 0));
    if (fp) speed = this.rig.ads > 0.5 ? 2.8 : 4.9;
    if (this.pumping) speed *= 0.75;
    let ctl = 1;
    if (this.swing || this.skillAnim) {
      speed *= 0.22;
      ctl = 0.5;
    }
    if (this.stagger > 0) ctl = 0.15;
    const accel = (this.grounded ? 62 : 20) * ctl;
    let wx = _move.x * speed;
    let wz = _move.z * speed;
    if (!this.grounded) {
      if (mag >= 0.12) this.centredHop = false;
      // On a short hop with the stick centred, steer relative to the deck below the rider.
      // Across a gap the inherited motion stays in the world frame.
      if (this.launchDeck && this.centredHop && mag < 0.12 && this.airTime < 0.55 && this.overLaunchDeck(4.6)) {
        this.launchDeck.velocityAt(this.pos, _v2);
        // Correct a little for the deck turning underneath a nearly vertical hop.
        this.launchDeck.object.localToWorld(_brink.copy(this.hopOrigin)).sub(this.pos);
        _v2.x += clamp(_brink.x * 7, -1.9, 1.9);
        _v2.z += clamp(_brink.z * 7, -1.9, 1.9);
        this.launchVelocity.x = damp(this.launchVelocity.x, _v2.x, 18, dt);
        this.launchVelocity.z = damp(this.launchVelocity.z, _v2.z, 18, dt);
        this.vel.x = damp(this.vel.x, this.launchVelocity.x, 18, dt);
        this.vel.z = damp(this.vel.z, this.launchVelocity.z, 18, dt);
      }
      wx += this.launchVelocity.x;
      wz += this.launchVelocity.z;
    }

    if (this.dodgeT > 0) {
      this.dodgeT -= dt;
      const k = smoothstep(0, 0.36, this.dodgeT);
      const ds = lerp(5, 21, k);
      this.vel.x = this.dodgeDir.x * ds;
      this.vel.z = this.dodgeDir.z * ds;
    } else {
      // approach the wish velocity; keep momentum in the air (knockback, board dismounts)
      const dx = wx - this.vel.x;
      const dz = wz - this.vel.z;
      const d = Math.hypot(dx, dz);
      const hs = Math.hypot(this.vel.x, this.vel.z);
      const over = hs > speed + 0.5;
      const a = (over && !this.grounded ? 5 : over ? 28 : accel) * dt;
      if (d <= a || d < 1e-4) {
        this.vel.x = wx;
        this.vel.z = wz;
      } else {
        this.vel.x += (dx / d) * a;
        this.vel.z += (dz / d) * a;
      }
    }

    // wind pushes you around on foot too
    if (this.flow) {
      this.wind();
      if (_flow.strength > 0.01) {
        const k = _flow.kind === 'updraft' ? 0.55 : 0.35;
        if (!this.grounded || _flow.kind !== 'updraft') {
          this.vel.x += _flow.vel.x * _flow.strength * k * dt * 1.4;
          this.vel.z += _flow.vel.z * _flow.strength * k * dt * 1.4;
        }
        if (!this.grounded && _flow.vel.y > 0) this.vel.y = Math.min(_flow.vel.y * 0.7, this.vel.y + (GRAV * 1.45 * _flow.strength) * dt);
        // a strong updraft takes you off your feet: walk in and it has you
        if (this.grounded && live && _flow.kind === 'updraft' && _flow.strength > 0.35 && this.stagger <= 0 && !this.swing) {
          this.vel.y = JUMP_V * 1.1;
          this.grounded = false;
          this.coyote = 0;
          this.leaveDeck();
          this.noCatchT = 0;
          bus.emit('playerJump', { air: false, board: false });
        }
      }
    }

    // jump / gravity
    if (this.grounded) {
      this.coyote = 0.12;
      this.airJumps = 1;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
    }
    if (this.jumpBuffer > 0 && this.stagger <= 0) {
      if (this.coyote > 0) {
        this.vel.y = JUMP_V;
        this.leaveDeck(mag < 0.12);
        this.grounded = false;
        this.coyote = 0;
        this.jumpBuffer = 0;
        audio.play('jump');
        bus.emit('playerJump', { air: false, board: false });
      } else if (this.airJumps > 0) {
        this.airJumps--;
        this.vel.y = AIR_JUMP_V;
        this.jumpBuffer = 0;
        this.airTime = 0;
        audio.play('air_jump');
        bus.emit('playerJump', { air: true, board: false });
      }
    }
    if (!this.grounded) {
      let g = GRAV;
      if (this.vel.y > 0 && !this.jumpHeld) g *= 1.9; // short hop
      else if (this.vel.y < 0) g *= 1.12;
      this.vel.y -= g * dt;
      const term = this.softFall > 0 ? 7 : 46;
      if (this.vel.y < -term) this.vel.y = damp(this.vel.y, -term, 6, dt);
      this.airTime += dt;
    } else {
      this.vel.y = -3;
      // On a climb, projecting the grounding push onto the slope can cancel
      // a light stick. Keep a downward component for snap and leave normal
      // support alone when the rider is standing, descending or fighting.
      if (live && mag >= 0.12 && mag < 0.72 && !fp && !this.sprinting && !this.platform &&
          this.dodgeT <= 0 && this.stagger <= 0 && !this.swing && !this.skillAnim) {
        const normal = this.physics.result.groundNormal;
        const uphill = -(normal.x * wx + normal.z * wz);
        if (normal.y > Math.SQRT1_2 && uphill > 0.1) {
          const speedSquared = wx * wx + wz * wz;
          // Keep about half the requested speed after the slope projection.
          const limit = (0.46 * speedSquared - uphill * uphill) / (uphill * normal.y);
          this.vel.y = -lerp(3, clamp(limit, 0.18, 3), 1 - smoothstep(0.48, 0.72, mag));
        }
      }
      this.airTime = 0;
    }

    // combat
    if (live) this.updateCombatInput(dt, mag);

    // move
    const wasGrounded = this.grounded;
    const vyBefore = this.vel.y;
    _delta.copy(this.vel).multiplyScalar(dt);
    const res = this.physics.movePlayer(this.pos, _delta, { snap: wasGrounded && this.vel.y <= 0 });
    this.grounded = res.grounded && this.vel.y <= 0.01;
    if (res.hitCeiling && this.vel.y > 0) this.vel.y = 0;
    if (this.grounded) {
      this.platform = this.physics.platformOf(res.groundHandle);
      this.surface = this.physics.surfaceOf(res.groundHandle);
      if (!wasGrounded) {
        // The platform will carry her on the next frame. Keep only motion relative to its deck.
        if (this.platform) this.vel.sub(this.platform.velocityAt(this.pos, _v2));
        this.launchVelocity.set(0, 0, 0);
        this.launchDeck = null;
        this.onLand(this.platform ? _v2.y - vyBefore : -vyBefore);
      }
    } else if (wasGrounded && this.vel.y <= 0) {
      this.vel.y = 0;
      this.leaveDeck();
    }

    // a long fall becomes a dive
    if (!this.grounded && this.vel.y < -16 && this.airTime > 0.5 && this.softFall <= 0 && !this.swing) {
      const below = this.physics.cast(this.pos, _down, 16, G.WORLD | G.PLATFORM);
      if (below < 0) this.setMode('dive');
    }

    // facing
    if (fp) {
      this.yaw = this.rig.yaw;
    } else if (this.swing || this.skillAnim) {
      if (this.target) {
        const ty = Math.atan2(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z);
        this.yaw = dampAngle(this.yaw, ty, 18, dt);
      }
    } else if (mag > 0.1 && this.dodgeT <= 0 && this.stagger <= 0) {
      this.yaw = dampAngle(this.yaw, Math.atan2(_move.x, _move.z), 16, dt);
    }
  }

  private onLand(speed: number): void {
    const hard = speed > 20;
    audio.play(hard ? 'land_hard' : 'land', { power: clamp(speed / 30, 0.2, 1) });
    this.rig.dip(clamp(speed * 0.012, 0.03, 0.45));
    if (hard) {
      this.rig.shake(clamp((speed - 16) * 0.03, 0.15, 0.7));
      // falls hurt unless the fan softened them
      if (speed > 27 && this.softFall <= 0 && this.respawnGrace <= 0) {
        const frac = clamp((speed - 27) * 0.022, 0.04, 0.45);
        this.rpg.takeDamage(this.rpg.maxHp * frac * (1 + this.rpg.combatStats().defense / 100), 'fall');
        this.hurtT = 0;
        this.bossImpulse = false;
        this.stagger = 0.35;
        if (this.rpg.dead) this.die();
      }
    }
    bus.emit('playerLand', { speed, hard });
  }

  // ───────────────────────── combat input ─────────────────────────

  private startAction(anim: string, dur: number): void {
    this.actionAnim = anim;
    this.actionT = 0;
    this.actionDur = dur;
  }

  /** A contextual cut can flourish without queuing a second attack,
   * spending a combo or dragging the player toward a passing enemy. */
  cutLine(at: Vector3): number {
    const weapon=this.meleeClass;
    if(this.mode!=='foot'||this.firstPerson||!weapon||this.isSwinging||this.dodgeT>0)return 0;
    const stroke=MELEE[weapon].swings[0];
    this.guardT=Math.max(1.18,this.guardT);
    this.yaw=Math.atan2(at.x-this.pos.x,at.z-this.pos.z);
    const duration = Math.min(.538,stroke.dur*1.22);
    this.startAction(stroke.anim,duration);
    audio.play(stroke.sfx,{volume:.76,pitch:1.083});
    return duration*stroke.hit;
  }

  private cancelRanged(): void {
    this.rangedQueued = this.pumping = false;
    this.pumps = this.pumpT = 0;
  }

  swapWeapon(): void {
    if (this.mode !== 'foot' && this.mode !== 'mount') return;
    if (this.weaponOut === 'melee') {
      if (!this.rangedClass) return;
      this.weaponOut = 'ranged';
      this.swing = null;
      this.skillAnim = '';
      this.vmDraw = 0;
      audio.play('draw');
    } else {
      this.weaponOut = 'melee';
      this.cancelRanged();
      this.clearFineAim();
      audio.play('holster');
    }
    bus.emit('playerWeaponOut', { slot: this.weaponOut });
  }

  /** Take the tiller of a craft. */
  pilot(v: Vehicle): void {
    if (this.mode === 'vehicle' || this.mode === 'dead') return;
    this.yaw = v.yaw;
    this.rig.snapBehind(v.yaw, -.24);
    this.vehicle = v;
    v.speed = 0;
    v.vy = 0;
    v.turn = 0;
    this.setMode('vehicle');
    this.vel.set(0, 0, 0);
    this.grounded = false;
    this.platform = null;
  }

  /** Step off: you keep a little of her way and the wind can catch you. */
  leaveVehicle(): void {
    const v = this.vehicle;
    if (!v) return;
    this.vehicle = null;
    this.setMode('foot');
    // hop clear over her starboard rail so you are not left standing in the hull
    const rx = -Math.cos(v.yaw);
    const rz = Math.sin(v.yaw);
    _delta.set(rx * 2.3, 0.7, rz * 2.3);
    this.physics.movePlayer(this.pos, _delta, { snap: false });
    // (the hop ends where the hull let her: through open ground like any exit)
    this.settle();
    this.stuck.reset();
    this.watch.reset(this.pos);
    this.vel.set(Math.sin(v.yaw) * v.speed * 0.5 + rx * 2.5, 4.5, Math.cos(v.yaw) * v.speed * 0.5 + rz * 2.5);
    this.grounded = false;
    this.airTime = 0;
    this.noCatchT = 0.6;
    v.exit();
  }

  /**
   * Flying a skiff: the stick points her bow (camera-relative), she climbs when
   * you look up and sinks when you look down, jump / dodge held lift and drop
   * her straight, sprint opens the fans. The board button steps off.
   */
  private updatePilot(dt: number, mag: number, live: boolean): void {
    const v = this.vehicle;
    if (!v) {
      this.setMode('foot');
      return;
    }
    const inp = this.input;
    if (live && (inp.pressed('board') || inp.pressed('interact'))) {
      this.leaveVehicle();
      return;
    }
    let back = false;
    if (live && mag > 0.12) {
      const d = angleDelta(v.yaw, Math.atan2(_move.x, _move.z));
      back = Math.abs(d) > 2.5;
      v.turn = damp(v.turn, clamp(d * 2.4, -1.7, 1.7), 6, dt);
    } else v.turn = damp(v.turn, 0, 5, dt);
    v.yaw += v.turn * dt;
    const fast = live && (inp.held('sprint') || mag > 0.96);
    const target = mag > 0.12 && !back ? v.cruise * (fast ? 1.3 : 1) * lerp(0.45, 1, mag) : 0;
    v.speed = damp(v.speed, target, target > v.speed ? 1.5 : 1.0, dt);
    // lift: look up to climb, look down to sink; the buttons move her straight up and down
    let lift = 0;
    const tilt = this.rig.pitch + 0.2;
    if (Math.abs(tilt) > 0.14) lift += v.speed * clamp((tilt - Math.sign(tilt) * 0.14) * 1.3, -0.6, 0.6);
    if (live && inp.held('jump')) lift += 10;
    if (live && inp.held('dodge')) lift -= 10;
    // she will not climb past her ceiling or sink into the cloud sea
    if (lift > 0) lift *= clamp((v.ceil - this.pos.y) / 10, 0, 1);
    else lift *= clamp((this.pos.y - v.floor) / 10, 0, 1);
    v.vy = damp(v.vy, lift, 3, dt);
    _delta.set(Math.sin(v.yaw) * v.speed * dt, v.vy * dt, Math.cos(v.yaw) * v.speed * dt);
    // the edge of the Reach turns her back
    const nx = this.pos.x + _delta.x;
    const nz = this.pos.z + _delta.z;
    if (Math.abs(nx) > 246) _delta.x = 0;
    if (Math.abs(nz) > 246) _delta.z = 0;
    const px = this.pos.x;
    const py = this.pos.y;
    const pz = this.pos.z;
    this.physics.movePlayer(this.pos, _delta, { snap: false });
    const r = this.physics.result;
    if (r.hitWall) v.speed = damp(v.speed, 3, 6, dt);
    if (r.grounded && v.vy < 0) v.vy = 0;
    if (r.hitCeiling && v.vy > 0) v.vy = 0;
    const idt = 1 / Math.max(dt, 1e-4);
    this.vel.set((this.pos.x - px) * idt, (this.pos.y - py) * idt, (this.pos.z - pz) * idt);
    this.yaw = v.yaw;
    this.grounded = false;
    v.node.position.set(this.pos.x, this.pos.y - v.seatY, this.pos.z);
    v.node.rotation.set(clamp(-v.vy * 0.022, -0.3, 0.3), v.yaw, clamp(-v.turn * 0.22, -0.4, 0.4), 'YXZ');
  }

  /** The wind where she is. An updraft does not blow through a deck or the leviathan's back under her. */
  private wind(): void {
    if (!this.flow) return;
    // A dip of the nose makes a choice at the fork. Holding it
    // through the climb must not override the passing shoulder wind.
    const diving = this.mode === 'board' && this.rig.pitch < -0.48 && this.input.move.y > 0.45 &&
      this.inFlow !== 'orchard_shoulder';
    const onBoard = this.mode === 'board';
    const heading = _flowRider.heading;
    heading.copy(onBoard && _move.lengthSq() > 0.16 ? _move : this.vel).setY(0);
    if (heading.lengthSq() < 1) {
      const yaw = onBoard ? this.boardYaw : this.yaw;
      heading.set(Math.sin(yaw), 0, Math.cos(yaw));
    } else heading.normalize();
    _flowRider.current = this.inFlow;
    this.flow.sample(this.pos, _flow, diving ? 'orchard_underpass' : undefined, _flowRider);
    if (_flow.kind !== 'updraft' || _flow.strength <= 0) return;
    // (nor lift her into the belly of one passing overhead: she waits under it until it has gone by)
    _brink.set(this.pos.x, this.pos.y + 0.5, this.pos.z);
    if (this.physics.cast(_brink, _down, 14, G.PLATFORM) < 0 && this.physics.cast(_brink, _up, 16, G.PLATFORM) < 0) return;
    _flow.strength = 0;
    _flow.kind = null;
    _flow.id = '';
    _flow.vel.set(0, 0, 0);
  }

  toggleBoard(): void {
    if (!this.canBoard) return;
    if (this.mode === 'board') {
      this.setMode('foot');
      this.vel.y = Math.max(this.vel.y, 2);
      this.leaveDeck();
      this.grounded = false;
      this.noCatchT = 3.5;
      audio.play('board_dismount');
      return;
    }
    if (this.catchPracticeLine()) return;
    if (this.mode === 'dive') {
      // the catch: the board takes the fall and turns it into flight
      const tune = this.boardHandling === 'classic' ? null : BOARD_TUNES[this.boardHandling];
      const fall = Math.max(0, -this.vel.y);
      const fwd = Math.hypot(this.vel.x, this.vel.z);
      const dirYaw = fwd > 3 ? Math.atan2(this.vel.x, this.vel.z) : this.rig.yaw;
      const sp = clamp(fwd + fall * (tune?.catchFall ?? 0.62), 12, tune?.catchMax ?? 30);
      this.vel.x = Math.sin(dirYaw) * sp;
      this.vel.z = Math.cos(dirYaw) * sp;
      this.vel.y = -fall * (tune?.catchSink ?? 0.42);
      this.setMode('board');
      this.boardSpeed = sp;
      this.boardHeading = this.boardYaw = dirYaw;
      this.boostT = 0.8;
      audio.play('catch', { power: clamp(fall / 45, 0.3, 1) });
      this.rig.shake(0.35);
      bus.emit('playerCatch', { speed: fall });
      return;
    }
    this.mountBoard();
  }

  private catchPracticeLine(): boolean {
    if ((this.mode !== 'foot' && this.mode !== 'dive') || this.grounded || this.vel.y >= 0 ||
        this.noCatchT <= 0 || this.inFlow !== 'line:practice:skyward' || !this.flow) return false;
    this.wind();
    if (_flow.id !== this.inFlow || _flow.strength <= 0.02) return false;
    const fall = -this.vel.y;
    this.setMode('board');
    this.vel.y = Math.max(5, _flow.vel.y + clamp((_flow.center.y - this.pos.y) * 2, 0, 8));
    audio.play('catch', { power: clamp(fall / 45, 0.3, 1) });
    bus.emit('playerCatch', { speed: fall });
    return true;
  }

  /** Mount on foot, optionally pointing into an authored departure. */
  mountBoard(yaw?: number): boolean {
    if (!this.canBoard || this.mode !== 'foot') return false;
    this.weaponOut = 'melee';
    this.setMode('board');
    if (yaw === undefined && this.grounded && !this.platform && !this.arc) {
      this.crossing = this.glowStrips.find(strip => strip.ready(this.pos));
      yaw = this.crossing?.yaw;
    }
    if (yaw !== undefined) this.boardHeading = this.boardYaw = this.yaw = yaw;
    this.startAction('mount', 0.3);
    if (this.grounded) this.vel.y = 3.5;
    audio.play('board_mount');
    bus.emit('questFlag', { flag: 'board_mounted' });
    return true;
  }

  /** A swing may catch an incoming puff rather than an enemy. The HUD
   * compares this reference against live enemies and never steers a swing. */
  get swingTarget(): { pos: Vector3 } | null {
    return this.swing || this.skillAnim ? this.target : null;
  }

  private pickTarget(range: number, catchPuff = false): void {
    this.target = null;
    const c = this.combat;
    if (!c) return;
    _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    // prefer what the stick points at, else what we face, else whatever is nearest
    if (_move.lengthSq() > 0.04) _v.copy(_move).normalize();
    _v2.copy(this.pos).setY(this.pos.y + 1);
    if (catchPuff) {
      // Aim at the incoming puff through the wind-up. It can reach the fan a step later.
      let nearest = 3.9;
      for (const p of c.projectiles) {
        if (p.kind !== 'enemyPuff' || p.fromPlayer || !p.alive) continue;
        const dx = p.pos.x - _v2.x;
        const dy = p.pos.y - _v2.y;
        const dz = p.pos.z - _v2.z;
        const distance = Math.hypot(dx, dz);
        if (distance >= nearest || Math.abs(dy) > 1.8 || dx * _v.x + dz * _v.z < distance * 0.55) continue;
        if (dx * p.vel.x + dy * p.vel.y + dz * p.vel.z >= 0 || !this.physics.lineOfSight(_v2, p.pos)) continue;
        nearest = distance;
        this.target = p;
      }
      if (this.target) return;
    }
    let e = c.nearest(_v2, range, { cone: { dir: _v, cos: 0.35 } });
    if (!e) e = c.nearest(_v2, range * 0.75);
    if (e) this.target = e;
  }

  private clearFineAim(): void {
    this.input.aiming = false;
    this.rig.adsTarget = 0;
  }

  private updateFineAim(active: boolean): void {
    if (!active || !this.firstPerson) {
      this.clearFineAim();
      return;
    }
    const inp = this.input;
    if (inp.settings?.aimMode === 'hold') inp.aiming = inp.held('aim') || inp.held('skill');
    else if (inp.pressed('aim') || inp.pressed('skill')) inp.aiming = !inp.aiming;
    this.rig.adsTarget = inp.aiming ? 1 : 0;
  }

  private updateCombatInput(dt: number, mag: number): void {
    const inp = this.input;
    const st = this.rpg.combatStats();
    const fp = this.firstPerson;

    // generic action overlay clock
    if (this.actionAnim) {
      this.actionT += dt / this.actionDur;
      if (this.actionT >= 1) this.actionAnim = '';
    }

    if (fp) {
      this.updateRanged(dt);
      return;
    }

    const cls = this.meleeClass;
    if (!cls) return;
    const set = MELEE[cls];
    const speedMul = st.meleeSpeed || 1;

    // skill
    if (inp.pressed('skill') && this.skillCd <= 0 && this.skillName && !this.skillAnim && this.stagger <= 0 && this.dodgeT <= 0) {
      this.beginSkill(this.skillName);
    }
    if (this.skillAnim) {
      this.skillT += dt / this.skillDur;
      const hitAt = this.skillAnim === 'gust' ? 0.44 : this.skillAnim === 'whirl' ? 0.3 : 0.62;
      if (!this.skillHit && this.skillT >= hitAt) {
        this.skillHit = true;
        this.resolveSkill();
      }
      if (this.skillAnim === 'whirl' && this.skillT > 0.3 && this.skillT < 0.8) {
        // the whirl keeps biting
        this.whirlTick -= dt;
        if (this.whirlTick <= 0) {
          this.whirlTick = 0.16;
          this.resolveSkill();
        }
      }
      if (this.skillT >= 1) this.skillAnim = '';
      return;
    }

    if (inp.pressed('attack')) this.queued = true;
    if (this.swing) {
      this.swingT += dt / this.swingDur;
      if (!this.swingHitDone && this.swingT >= this.swing.hit) {
        this.swingHitDone = true;
        this.resolveSwing(this.swing, set.tag);
      } else if (this.fanArc && this.combat && this.swingT < 1 &&
                 (this.swingT - this.swing.hit) * this.swingDur <= .18) {
        // A charge can meet the last edge of the open fan. Keep the
        // original arc in the air until the wrist folds, even on a miss.
        if (this.combat.playerMelee(this.fanArc, 'followThrough')) {
          this.fanArc = null;
          this.sinceCombat = 0;
        }
      }
      // lunge during the wind-in
      if (this.swingT < this.swing.hit && this.grounded) {
        const k = this.swing.lunge * (this.target ? clamp((Math.hypot(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z) - 1.5) / 2, 0.1, 1.4) : 0.7);
        this.vel.x = Math.sin(this.yaw) * k;
        this.vel.z = Math.cos(this.yaw) * k;
      }
      // cancel window after the hit lands
      const cancel = this.swingT > this.swing.hit + 0.2;
      if (this.swingT >= 1 || (cancel && this.queued)) {
        this.swing = null;
        this.comboReset = 0.55;
      }
    }
    if (!this.swing && this.queued && this.stagger <= 0 && this.dodgeT <= 0) {
      this.queued = false;
      const idx = this.combo % set.swings.length;
      const sw = set.swings[idx];
      this.combo = idx + 1;
      this.swing = sw;
      this.swingT = 0;
      this.swingDur = sw.dur / speedMul;
      this.swingHitDone = false;
      this.fanArc = null;
      this.guardT = 6;
      this.pickTarget(6.5, cls === 'fan');
      if (!this.target && mag > 0.2) this.yaw = Math.atan2(_move.x, _move.z);
      audio.play(sw.sfx);
      bus.emit('playerSwing', { weapon: cls, index: idx, anim: sw.anim, dur: this.swingDur, hit: sw.hit, range: sw.range, arc: sw.arc });
    }
  }
  private whirlTick = 0;

  private resolveSwing(sw: Swing, tag: string): void {
    const c = this.combat;
    const origin = _v.set(this.pos.x, this.pos.y + 1.05, this.pos.z).clone();
    const dir = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const sweep: MeleeSweep = { origin, dir, range: sw.range, arcDeg: sw.arc, height: 2.4, power: sw.power, knock: sw.knock, lift: sw.lift, stagger: sw.stagger, tag };
    const hits = c ? c.playerMelee(sweep) : 0;
    if (hits > 0) this.sinceCombat = 0;
    this.fanArc = tag === 'fan' && !hits ? sweep : null;
    bus.emit('playerSwingHit', { hits, tag, origin, dir, range: sw.range, arcDeg: sw.arc, final: sw.power > 1.6, anim: sw.anim });
  }

  private beginSkill(name: string): void {
    this.skillAnim = name;
    this.skillT = 0;
    this.skillHit = false;
    this.swing = null;
    this.queued = false;
    this.guardT = 6;
    this.skillCd = name === 'gust' ? 3.5 : 6;
    this.skillDur = name === 'gust' ? 0.62 : name === 'whirl' ? 0.95 : 0.9;
    this.pickTarget(10);
    audio.play(name === 'gust' ? 'gust' : name === 'whirl' ? 'whirl' : 'maul_swing');
    if (name === 'gust' && !this.grounded) {
      // in the air the gust moves *you*: a softer fall and a burst along the stick
      this.softFall = 1.6;
      this.vel.y = Math.max(this.vel.y, this.vel.y < -8 ? -2 : 5.5);
      const d = _move.lengthSq() > 0.04 ? _v.copy(_move).normalize() : _v.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      this.vel.x = d.x * 15;
      this.vel.z = d.z * 15;
      this.yaw = Math.atan2(d.x, d.z);
      this.airTime = 0;
    }
  }

  private resolveSkill(): void {
    const c = this.combat;
    const origin = new Vector3(this.pos.x, this.pos.y + 1.05, this.pos.z);
    const dir = new Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let sweep: MeleeSweep;
    if (this.skillAnim === 'gust') {
      sweep = { origin, dir, range: 10, arcDeg: 85, height: 5, power: 0.3, knock: 17, lift: 4.5, stagger: 0.9, tag: 'gust', isGust: true };
      bus.emit('playerGust', { origin, dir, air: !this.grounded });
      this.rig.shake(0.3);
      if (this.grounded && _move.lengthSq() > 0.2) {
        // a burst of speed on the ground
        this.vel.x = _move.x * 15;
        this.vel.z = _move.z * 15;
      }
    } else if (this.skillAnim === 'whirl') {
      sweep = { origin, dir, range: 4.4, arcDeg: 360, height: 2.6, power: 0.8, knock: 5, lift: 1.5, stagger: 0.4, tag: 'glaive' };
    } else {
      sweep = { origin, dir, range: 5, arcDeg: 360, height: 3, power: 3.2, knock: 12, lift: 7, stagger: 1.4, tag: 'maul' };
      this.rig.shake(0.6);
      audio.play('maul_slam');
    }
    const hits = c ? c.playerMelee(sweep) : 0;
    if (hits > 0) this.sinceCombat = 0;
    bus.emit('playerSwingHit', { hits, tag: sweep.tag, origin, dir, range: sweep.range, arcDeg: sweep.arcDeg, final: true, anim: this.skillAnim || undefined });
  }

  private updateRanged(dt: number): void {
    const inp = this.input;
    const cls = this.rangedClass;
    if (!cls) return;
    const st = this.rpg.combatStats();
    this.vmDraw = Math.min(1, this.vmDraw + dt * 3.2);
    if (this.dodgeT > 0 || (this.stagger > 0 && !this.pumping)) {
      this.rangedQueued = false;
      return;
    }
    if (inp.pressed('attack') && this.fireCd <= 0) this.rangedQueued = true;
    if (this.vmDraw < 0.7) return;
    const trigger = this.rangedQueued;
    this.rangedQueued = false;

    if (cls === 'crossbow') {
      const max = this.maxPumps;
      if (trigger) {
        this.pumping = true;
        this.pumps = 0;
        this.pumpT = 0.16;
      }
      if (this.pumping) {
        if (inp.held('attack')) {
          this.pumpT += dt * (st.rangedSpeed || 1);
          if (this.pumpT >= 0.42 && this.pumps < max) {
            this.pumpT -= 0.42;
            this.pumps++;
            this.vmPump = 1;
            audio.play('xbow_pump', { power: this.pumps / max });
            bus.emit('playerPump', { pumps: this.pumps, max });
          }
        } else {
          this.pumping = false;
          const charge = Math.max(0.12, this.pumps / max);
          this.fire('bolt', charge);
          this.pumps = 0;
          this.fireCd = 0.28;
        }
      }
    } else if (cls === 'hawk') {
      if (trigger) {
        this.fire('hawk', 1);
        this.fireCd = 0.55 / (st.rangedSpeed || 1);
      }
    } else {
      if (this.reloadT > 0) {
        this.reloadT -= dt;
        if (this.reloadT <= 0) this.ammo = st.magazine || 6;
      } else if ((trigger || inp.held('attack')) && this.fireCd <= 0) {
        if (this.ammo > 0) {
          this.ammo--;
          this.fire('spark', 1);
          this.fireCd = 0.24 / (st.rangedSpeed || 1);
        }
        if (this.ammo <= 0) {
          this.reloadT = 1.3;
          audio.play('reload');
        }
      }
    }
  }

  /** Visual only. A bolt near a wall still uses the traced shot origin. */
  muzzle(out:Vector3):boolean {
    const w=this.vmWeapon;
    if(!w || !this.viewmodel.visible)return false;
    w.root.localToWorld(out.copy(w.muzzle));
    return true;
  }

  /** Single, unobstructed assist cone for firing and the level badge. */
  sightedEnemy(origin: Vector3, dir: Vector3) {
    const cos = this.input.scheme === 'touch' ? 0.9965 : 0.9992;
    return this.combat?.nearest(origin, 70, { cone: { dir, cos }, needLos: true }) ?? null;
  }

  private fire(kind: 'bolt' | 'hawk' | 'spark', charge: number): void {
    const rig = this.rig;
    const origin = rig.aimOrigin.clone();
    const dir = rig.shotDirection(new Vector3());
    // gentle magnetism so a thumb can land shots: bend toward a foe near the crosshair
    const c = this.combat;
    if (c && kind !== 'hawk') {
      const e = this.sightedEnemy(origin, dir);
      if (e) {
        c.aimPoint(e, origin, _v);
        _v.sub(origin);
        const dist = _v.length();
        _v.multiplyScalar(1 / dist);
        // lead a little for travel time
        _v2.copy(e.vel).multiplyScalar(dist / 90);
        _v.multiplyScalar(dist).add(_v2).normalize();
        dir.lerp(_v, this.input.scheme === 'touch' ? 0.85 : 0.5).normalize();
      }
    }
    const barrel = 0.6;
    const obstruction = this.physics.cast(origin, dir, barrel);
    origin.addScaledVector(dir, obstruction < 0 ? barrel : Math.max(0, obstruction - 0.03));
    const shot: PlayerShot = { kind, itemId: this.rangedId, origin, dir, charge };
    if (c) c.playerShoot(shot);
    this.sinceCombat = 0;
    if (kind === 'bolt') {
      audio.play('xbow_fire', { power: charge });
      rig.recoil(0.03 + charge * 0.07, (Math.random() - 0.5) * 0.02);
      rig.shake(0.08 + charge * 0.35);
      this.vmKick = 0.4 + charge * 0.6;
    } else if (kind === 'hawk') {
      audio.play('hawk_launch');
      rig.recoil(0.03);
      this.vmKick = 0.5;
    } else {
      audio.play('spark_fire');
      rig.recoil(0.035, (Math.random() - 0.5) * 0.02);
      rig.shake(0.12);
      this.vmKick = 0.6;
    }
    bus.emit('playerShot', { kind, charge, origin, dir });
  }

  // ───────────────────────── hoverboard ─────────────────────────

  private leaveBoardFlow(): void {
    const id = this.inFlow;
    this.inFlow = '';
    bus.emit('playerFlow', { kind: '', id, enter: false });
  }

  private updateBoard(dt: number, mag: number, live: boolean): void {
    const inp = this.input;
    const st = this.rpg.combatStats();
    const bs = st.boardSpeed || 1;
    const tune = this.boardHandling === 'classic' ? null : BOARD_TUNES[this.boardHandling];
    const quickTurn = this.rpg.boardFitting === 'quick_turn';
    const pivotSpeed = (tune?.pivotSpeed ?? 2.5) * (quickTurn ? 1.24 : 1);
    const lastDeck = this.platform;
    const useBoost = live && (inp.pressed('dodge') || inp.pressed('sprint'));
    const jump = live && inp.pressed('jump');
    const attack = live && inp.pressed('attack');
    const activeInput = mag > 0.11 || useBoost || jump || attack;
    this.boardNeutralTime = live && !activeInput ? this.boardNeutralTime + dt : 0;
    if (this.boardHold && activeInput) {
      this.boardHold = false;
      this.boardSpeed = 5;
    }
    this.mountT = Math.max(0, this.mountT - dt);
    if (this.actionAnim) {
      this.actionT += dt / this.actionDur;
      if (this.actionT >= 1) this.actionAnim = '';
    }

    // Back-stick brakes in the current direction. A slow board can pivot in place.
    const onRay = this.inFlow.startsWith('galespine_ray_');
    // The ray banks farther than the follow camera. A forward stick stays with the wind.
    const onLoan = this.inFlow === 'orchard_reed';
    const alongRay = (onRay || onLoan) && inp.move.y > 0.2 && Math.abs(inp.move.x) < 0.38;
    // The paving lends its heading until a real turn, brake or jump.
    // A neutral hand can look around the entire way across.
    if (this.crossing) {
      const span = this.crossing;
      const along = span.along(this.pos);
      const steeringOut = mag > .18 && _move.x * span.x + _move.z * span.z < .79 * mag;
      if (jump || steeringOut || Math.abs(span.across(this.pos)) > glowHalfWidth(along) + .53 ||
          this.pos.y < Math.min(span.entry.y, span.exit.y) - 2 || along > span.length + 7 ||
          (along > span.length + 3 && (activeInput || this.holdBoardOnGround()))) {
        this.crossing = undefined;
      }
    }
    const wantYaw = mag > 0.12 && !alongRay && !this.crossing ? Math.atan2(_move.x, _move.z) : this.boardYaw;
    const steer = angleDelta(this.boardYaw, wantYaw);
    const back = onRay || onLoan ? inp.move.y < -0.3 : mag > 0.3 && Math.abs(steer) > 2.4;
    if (tune) {
      const finishingStop = this.boardHandling === 'deep-carve' && this.boardBraking && this.boardSupported
        && this.boardSpeed <= 1.1 && mag <= 0.11 && !useBoost && !jump && !attack;
      this.boardBraking = finishingStop || (back && (this.boardBraking || this.boardSpeed > pivotSpeed));
      if (this.boardBraking) this.boostT = 0;
    } else {
      this.boardBraking = false;
    }
    let turn = 0;
    if (mag > 0.12 && (!this.boardBraking || this.boardSpeed <= pivotSpeed)) {
      const slowTurn = (tune?.turnSlow ?? 4.2) * (quickTurn ? 1.24 : 1);
      const fastTurn = (tune?.turnFast ?? 2.3) * (quickTurn ? 1.1 : 1);
      const rate = lerp(slowTurn, fastTurn, clamp(this.boardSpeed / 24, 0, 1));
      turn = clamp(steer * 3.2, -rate, rate);
      this.boardYaw += turn * dt;
    }
    this.boardLean = damp(this.boardLean, clamp(-turn / 2.6, -1, 1), 7, dt);

    let target = mag > 0.12 ? BOARD_CRUISE * bs * lerp(tune ? 0.3 : 0.55, 1, mag) : tune?.coast ?? 5.5;
    if (tune) {
      if (this.boardBraking) target = 0;
      else if (back) target = 1;
      else target = Math.max(0, target - Math.abs(turn) * tune.speedLoss * clamp(this.boardSpeed / 24, 0, 1));
    } else if (mag > 0.3 && Math.abs(angleDelta(this.boardYaw, wantYaw)) > 2.4) target = 2.5;
    if (this.boostT > 0) target = Math.max(target, BOARD_BOOST * bs);
    if (this.crossing) target = Math.max(target, 12.1);
    if (this.onGlow) target *= 1.18;
    if (!this.boardBraking && useBoost && this.boosts > 0) {
      this.boosts--;
      this.boostRegen = 0;
      this.boostT = 1.25;
      this.boardSpeed = Math.max(this.boardSpeed + 7, BOARD_BOOST * bs * 0.9);
      audio.play('board_boost');
      this.rig.shake(0.2);
      bus.emit('playerBoost', {});
    }
    const acc = this.boardBraking && tune ? tune.brake : this.boardSpeed < target ? 11 : this.boostT > 0 ? 2 : tune ? (mag > 0.12 ? 3.2 : 7) : 4.5;
    this.boardSpeed += clamp(target - this.boardSpeed, -acc * dt, acc * dt);

    // ground under the board?
    const mask = G.WORLD | G.PLATFORM | G.GLOW;
    _v.set(this.pos.x, this.pos.y + 0.6, this.pos.z);
    const gd = this.physics.cast(_v, _down, 5.5, mask, _n);
    const groundDist = gd >= 0 ? gd - 0.6 : Infinity;
    const hovering = groundDist < (tune?.hoverReach ?? HOVER + 1) && this.boardAir <= 0 && (!tune || _n.y >= 0.59);
    this.boardAir = Math.max(0, this.boardAir - dt);
    const handle = gd >= 0 ? this.physics.lastHandle : -1;
    const wasGlow = this.onGlow;
    this.onGlow = hovering && handle >= 0 && this.physics.surfaceOf(handle) === 'glow';
    if (this.onGlow && !wasGlow) {
      audio.play('glow_enter');
      bus.emit('questFlag', { flag: 'glowbridge_ridden' });
    }
    this.riverBend.setScalar(0);
    if (this.boardHold) {
      this.boardSpeed = 0;
      const y = hovering ? damp(this.vel.y, (HOVER - groundDist) * 15, 18, dt) : 0;
      this.vel.set(0, y, 0);
      this.physics.movePlayer(this.pos, _delta.copy(this.vel).multiplyScalar(dt), { glow: true, snap: false });
      this.platform = hovering && handle >= 0 ? this.physics.platformOf(handle) : null;
      this.hoverBob += dt;
      return;
    }

    // flows: wind rivers carry the board, updrafts throw it
    let flowed = false;
    let escape = 0;
    let lift = false;
    let draft = false;
    let weaving = false;
    let practiceBrake = false;
    let threadHollow = false;
    let parade = false;
    let orchard = false;
    this.releaseT = Math.max(0, this.releaseT - dt);
    // A wind passing across a lit span cannot take it from under her.
    // Banking out or jumping gives the wind a chance to catch her again.
    if (this.flow && !this.crossing) {
      this.wind();
      lift = _flow.id.startsWith('kitewick_pilot_');
      weaving = _flow.id.startsWith('line:');
      parade = _flow.id === 'line:tide';
      const practice = _flow.id === 'line:practice:skyward' || _flow.id === 'road:practice';
      practiceBrake = practice && live && inp.move.y < -0.3;
      // On a floating stick a long forward push moves the origin. A
      // diagonal can then read as 85% lateral input. It still means
      // "take the mail fork". A real sideways cut or the brake lets go.
      threadHollow = weaving && _flow.id.startsWith('line:millstone') && _flow.id.endsWith(':post')
        && live && inp.move.y > .34;
      draft = weaving || _flow.id.startsWith('kitewick_gull_wake') || _flow.id.startsWith('kitewick_crown_return')
        || _flow.id.startsWith('kitewick_voyage_') || _flow.id.startsWith('gull_departure')
        || _flow.id === 'kitewick_brisa_recovery' || _flow.id === 'kitewick_echo_return' || _flow.id.startsWith('galespine_ray_')
        || (_flow.id === 'great_updraft' && _flow.kind === 'river');
      orchard = _flow.id.startsWith('orchard_');
      if (tune && _flow.kind === 'river' && _flow.strength > 0.02) {
        _v2.copy(this.pos).sub(_flow.center).setY(0);
        const away = _v2.lengthSq() > 0.25 ? _v2.normalize().dot(_move) : 0;
        const across = Math.abs(_flow.vel.x * _move.z - _flow.vel.z * _move.x) / Math.max(1, Math.hypot(_flow.vel.x, _flow.vel.z));
        const side = Math.abs(inp.move.x);
        const deliberate = lift ? side > 0.83 && away > 0.7 && this.pos.y > 300
          : weaving ? !threadHollow && !parade && side > 0.78 && _flow.strength < 0.38 : draft || orchard ? side > 0.78 : true;
        const peeling = deliberate && mag > 0.65 &&
          (_flow.id === 'orchard_reed' || away > 0.44 || (across > 0.75 && away > -0.15));
        this.carveT = peeling ? this.carveT + dt : 0;
        if (this.carveT >= (lift ? 0.48 : tune.riverRelease) || (this.boardBraking && !lift && !practice)) {
          this.releasedRiver = _flow.id;
          this.releaseT = 0.65;
        }
        escape = clamp(this.carveT / (lift ? 0.48 : tune.riverRelease), 0, 1);
      } else {
        this.carveT = 0;
      }
      if (_flow.strength > 0.02 && !(this.releaseT > 0 && this.releasedRiver === _flow.id)) {
        flowed = true;
        const id = _flow.id;
        if (this.inFlow !== id) {
          this.inFlow = id;
          this.flowT = 0;
          audio.play(_flow.kind === 'updraft' ? 'updraft' : 'windriver_enter');
          bus.emit('playerFlow', { kind: _flow.kind ?? '', id, enter: true });
          bus.emit('questFlag', { flag: _flow.kind === 'updraft' ? 'updraft_ridden' : 'windriver_ridden' });
        }
        this.flowT += dt;
      }
    }
    if (!flowed && this.inFlow) {
      this.leaveBoardFlow();
    }

    this.boardHeading = tune ? dampAngle(this.boardHeading, this.boardYaw, tune.steeringGrip, dt) : this.boardYaw;
    const fx = Math.sin(this.boardHeading);
    const fz = Math.cos(this.boardHeading);
    let vx = fx * this.boardSpeed;
    let vz = fz * this.boardSpeed;

    if (flowed && _flow.kind === 'river') {
      if (_flow.lookAhead) this.riverBend.copy(_flow.lookAhead);
      const toC = _v2.copy(_flow.center).sub(this.pos);
      const side = live ? inp.move.x : 0;
      const shoulderLanding = _flow.id === 'orchard_shoulder';
      // A steep lift uses the path's horizontal component and the stick's lateral input.
      // Forward or neutral rides up, while a deliberate bank can steer between the signals.
      const guided = draft || orchard;
      const cuttingUnder = _flow.id === 'orchard_underpass';
      const grip = lift || cuttingUnder || shoulderLanding ? 1.3 : guided ? lerp(1.12, tune?.riverPull ?? 1, Math.abs(side)) : tune?.riverPull ?? 1;
      const edge = threadHollow ? smoothstep(2.3, 4.55, Math.hypot(toC.x, toC.z)) : 0;
      const k = Math.min(1, Math.max(_flow.strength * grip, edge * .81) * (1 - escape * 0.65));
      // On the lantern flight the stick moves you across the paper
      // hoops. Carry that bank around the curve even with the camera
      // turned toward a float. Braking or dismounting lets go.
      const taxi = parade ? .962 : cuttingUnder ? Math.max(0.84, k) : lift ? Math.max(0.64, k) : guided ? k * 0.93 : k * 0.85;
      const carry = lift || cuttingUnder || shoulderLanding || parade ? 0 : guided ? 0.16 : 0.35;
      // Back-stick slows the teaching current while the rider stays in it.
      const pace = practiceBrake ? 0.5 : 1;
      vx = lerp(vx, _flow.vel.x * pace + fx * this.boardSpeed * carry, taxi);
      vz = lerp(vz, _flow.vel.z * pace + fz * this.boardSpeed * carry, taxi);
      const pitch = this.rig.pitch;
      const carveUp = weaving && live && !parade ? (smoothstep(0.28, 0.85, pitch) * 5 - smoothstep(0.32, 0.87, -pitch) * 6) * Math.max(0, inp.move.y) : 0;
      const wantVy = _flow.vel.y * pace + clamp(toC.y * 2.2, -9, 9) + carveUp;
      this.vel.y = damp(this.vel.y, wantVy, (lift || cuttingUnder || shoulderLanding ? 12 : guided ? 8 : 5) * k, dt);
      const hold = Math.min(1, k * 2.5);
      const centerPull = lift || shoulderLanding ? 3.7 : draft ? 1.75 + edge * 1.32 : 1.8;
      vx += clamp(toC.x * centerPull, -15, 15) * hold;
      vz += clamp(toC.z * centerPull, -15, 15) * hold;
      if (lift || weaving) {
        const bank = lift ? 7 : 5.5;
        const yaw = parade ? Math.atan2(_flow.vel.x, _flow.vel.z) : this.rig.yaw;
        vx -= Math.cos(yaw) * side * bank;
        vz += Math.sin(yaw) * side * bank;
      }
      this.boardYaw = dampAngle(this.boardYaw, Math.atan2(_flow.vel.x, _flow.vel.z), 3.2 * hold * (1 - escape), dt);
      const carrySpeed = Math.min(BOARD_BOOST, Math.hypot(_flow.vel.x, _flow.vel.z) * 0.8 * pace);
      this.boardSpeed = tune ? Math.max(this.boardSpeed, damp(this.boardSpeed, carrySpeed, k * 7, dt)) : Math.max(this.boardSpeed, carrySpeed);
    } else if (flowed && _flow.kind === 'updraft') {
      this.boardAir = 0.3;
      // hands off the stick, the column keeps you: you spiral up its core instead of sliding out of its side
      const belowTop = (_flow.top ?? Infinity) - this.pos.y;
      if (belowTop < 18) {
        const rise = clamp((belowTop - (mag < 0.25 ? 2.6 : 0.4)) * 2.4, -6, _flow.vel.y);
        this.vel.y = damp(this.vel.y, rise, 7, dt);
      } else {
        this.vel.y = Math.min(_flow.vel.y, this.vel.y + 55 * _flow.strength * dt);
      }
      if (mag < 0.25) {
        const cx = _flow.center.x - this.pos.x;
        const cz = _flow.center.z - this.pos.z;
        const d = Math.hypot(cx, cz) || 1;
        const reach = _flow.radius ?? d / Math.max(0.2, Math.cbrt(Math.max(0.008, 1 - _flow.strength)));
        const pull = clamp((d - reach * 0.35) * 0.9, -3, 9);
        const sp = Math.min(8, reach * 0.55);
        vx = (-cz / d) * sp + (cx / d) * pull;
        vz = (cx / d) * sp + (cz / d) * pull;
        this.boardYaw = dampAngle(this.boardYaw, Math.atan2(vx, vz), 6, dt);
        this.boardSpeed = damp(this.boardSpeed, sp, 4, dt);
      }
    } else if (hovering) {
      // spring to hover height; follow the slope
      const err = HOVER - groundDist;
      // Match the vertical speed of the actual triangle beneath us.
      // Suspension then only has to correct the distance to the light.
      const grade = this.onGlow && this.crossing && _n.y > .5
        ? -(vx * _n.x + vz * _n.z) / _n.y : 0;
      const want = grade + clamp(err * 16, -9, 14);
      this.vel.y = damp(this.vel.y, want, tune?.hoverResponse ?? 16, dt);
      if (live && inp.pressed('jump')) {
        this.vel.y = 8.8;
        this.boardAir = 0.35;
        audio.play('jump');
        bus.emit('playerJump', { air: false, board: true });
      }
      this.airJumps = 1;
    } else {
      // gliding: the faster you go the flatter you fall
      // Look down and lean forward to exchange altitude for speed. A gentle pitch keeps the flat glide.
      const dive = tune && live ? smoothstep(0.3, 0.88, -this.rig.pitch) * Math.max(0, inp.move.y) : 0;
      const glide = this.rpg.boardFitting === 'long_glide' ? 0.76 : 1;
      const sink = lerp(8.5, 1.7, clamp((this.boardSpeed - 4) / 12, 0, 1)) * glide + 13 * dive;
      if (dive > 0 && tune) this.boardSpeed = Math.min(tune.catchMax, this.boardSpeed + Math.max(0, -this.vel.y) * tune.catchFall * dive * dt);
      const g = this.vel.y > -sink ? 15 : 0;
      this.vel.y -= g * dt;
      if (this.vel.y < -sink) this.vel.y = damp(this.vel.y, -sink, 2.4, dt);
      // air hop: spend a boost to climb
      if (live && inp.pressed('jump') && this.boosts > 0) {
        this.boosts--;
        this.boostRegen = 0;
        this.vel.y = Math.max(this.vel.y, 0) + 9.5;
        audio.play('air_jump');
        bus.emit('playerJump', { air: true, board: true });
      }
    }
    this.boardPitch = damp(this.boardPitch, clamp(this.vel.y / 14, -1, 1), 6, dt);

    this.vel.x = vx + this.launchVelocity.x;
    this.vel.z = vz + this.launchVelocity.z;
    if (this.crossing) {
      const side = clamp(-this.crossing.across(this.pos) * 4.7, -7.2, 7.2);
      this.vel.x += side * this.crossing.z;
      this.vel.z -= side * this.crossing.x;
    } else if (tune && this.onGlow && this.boardAir <= 0 && this.glowGuide?.(this.pos, _v2)) {
      _v2.sub(this.pos).setY(0);
      const holding = 1 - Math.abs(inp.move.x) * 0.68;
      this.vel.x += clamp(_v2.x * 1.9, -2.9, 2.9) * holding;
      this.vel.z += clamp(_v2.z * 1.9, -2.9, 2.9) * holding;
    }
    if (lastDeck && (this.boardAir > 0 || !hovering)) this.leaveDeck();
    const fallSpeed = -this.vel.y;
    _delta.copy(this.vel).multiplyScalar(dt);
    const before = _v.copy(this.pos);
    const res = this.physics.movePlayer(this.pos, _delta, { glow: true, snap: false });
    // walls: scrub speed instead of sticking
    const moved = Math.hypot(this.pos.x - before.x, this.pos.z - before.z);
    const wanted = Math.hypot(_delta.x, _delta.z);
    if (res.hitWall && wanted > 1e-4 && moved < wanted * 0.55) {
      if (this.boardSpeed > 12) {
        this.rig.shake(0.35);
        audio.play('board_scrub', { power: clamp(this.boardSpeed / 27, 0.4, 1) });
      }
      this.boardSpeed *= 0.55;
    }
    const supported = (hovering && this.boardAir <= 0 && !(flowed && _flow.kind === 'updraft')) || res.grounded;
    if (tune && supported && !this.boardSupported && fallSpeed > 4 && this.mountT <= 0) {
      this.rig.dip(clamp(fallSpeed * 0.012, 0.05, 0.2));
      const surface = this.physics.surfaceOf(res.grounded ? res.groundHandle : handle);
      audio.play('board_land', { power: clamp(fallSpeed / 16, 0.25, 1), pitch: surface === 'wood' ? 0.88 : surface === 'stone' ? 1.12 : 1 });
      bus.emit('playerLand', { speed: fallSpeed, hard: fallSpeed > 13 });
    }
    this.boardSupported = supported;
    if (res.grounded && this.vel.y < 0) this.vel.y = 0;
    this.grounded = false;
    const deckHandle = res.grounded ? res.groundHandle : handle;
    const nextDeck = supported && this.boardAir <= 0 && deckHandle >= 0 ? this.physics.platformOf(deckHandle) : null;
    if (nextDeck) {
      if (lastDeck !== nextDeck) {
        const atDeck = nextDeck.velocityAt(this.pos, _v2);
        this.vel.x -= atDeck.x;
        this.vel.z -= atDeck.z;
        this.boardSpeed = Math.hypot(this.vel.x, this.vel.z);
        if (this.boardSpeed > 1) this.boardHeading = Math.atan2(this.vel.x, this.vel.z);
      }
      this.launchVelocity.set(0, 0, 0);
      this.launchDeck = null;
    } else {
      this.launchVelocity.multiplyScalar(Math.exp(-1.15 * dt));
    }
    this.platform = nextDeck;
    this.yaw = this.boardYaw;
    this.hoverBob += dt;

    // attack from the board: leap off into a swing
    if (attack) {
      this.setMode('foot');
      this.vel.y = Math.max(this.vel.y, 4);
      this.leaveDeck();
      this.queued = true;
      audio.play('board_dismount');
    }
    void wasGlow;
  }

  // ───────────────────────── the dive ─────────────────────────

  private updateDive(dt: number, mag: number, live: boolean): void {
    const inp = this.input;
    this.diveT += dt;
    if (this.diveT < dt * 1.5) audio.play('dive_start');
    // stick forward = stoop (fast, steep); otherwise spread out and steer
    const sy = Math.sin(this.rig.yaw);
    const cy = Math.cos(this.rig.yaw);
    const fwd = _move.x * sy + _move.z * cy;
    const stoop = clamp(fwd, 0, 1);
    const term = lerp(30, 52, stoop);
    this.vel.y -= GRAV * dt;
    if (this.vel.y < -term) this.vel.y = damp(this.vel.y, -term, 2.2, dt);
    const hs = lerp(17, 24, stoop);
    this.vel.x = damp(this.vel.x, _move.x * hs, 2.6, dt);
    this.vel.z = damp(this.vel.z, _move.z * hs, 2.6, dt);

    if (this.flow) {
      this.wind();
      if (_flow.strength > 0.02) {
        if (_flow.kind === 'updraft') {
          this.vel.y = Math.min(_flow.vel.y * 0.8, this.vel.y + 70 * _flow.strength * dt);
          if (this.vel.y > 0) {
            this.mode = 'foot';
            this.airTime = 0;
            this.airJumps = 1;
            bus.emit('playerMode', { mode: 'foot', prev: 'dive' });
            bus.emit('questFlag', { flag: 'updraft_ridden' });
            audio.play('updraft');
          }
        } else {
          this.vel.x += _flow.vel.x * _flow.strength * dt * 0.8;
          this.vel.z += _flow.vel.z * _flow.strength * dt * 0.8;
        }
      }
    }

    // the fan softens the fall
    if (live && inp.pressed('skill') && this.skillName === 'gust' && this.skillCd <= 0) {
      this.mode = 'foot';
      bus.emit('playerMode', { mode: 'foot', prev: 'dive' });
      this.beginSkill('gust');
      this.skillHit = false;
      this.airTime = 0;
      return;
    }
    if (live && inp.pressed('jump') && this.airJumps > 0) {
      this.airJumps--;
      this.vel.y = Math.max(this.vel.y * 0.35, -9) + 6;
      this.softFall = 0.5;
      this.mode = 'foot';
      this.airTime = 0;
      audio.play('air_jump');
      bus.emit('playerMode', { mode: 'foot', prev: 'dive' });
      bus.emit('playerJump', { air: true, board: false });
      return;
    }

    const vy = this.vel.y;
    _delta.copy(this.vel).multiplyScalar(dt);
    const res = this.physics.movePlayer(this.pos, _delta, { snap: false });
    if (res.grounded) {
      this.mode = 'foot';
      this.grounded = true;
      bus.emit('playerMode', { mode: 'foot', prev: 'dive' });
      this.onLand(-vy);
      this.vel.y = 0;
      return;
    }
    const hsp = Math.hypot(this.vel.x, this.vel.z);
    if (hsp > 2) this.yaw = dampAngle(this.yaw, Math.atan2(this.vel.x, this.vel.z), 5, dt);
    else this.yaw = dampAngle(this.yaw, this.rig.yaw, 3, dt);
    void mag;
  }

  // ───────────────────────── looks ─────────────────────────

  private updateVisual(dt: number, mag: number): void {
    const a = this.hero.anim;
    const hs = Math.hypot(this.vel.x, this.vel.z);
    this.speed01 = clamp(Math.hypot(hs, this.vel.y) / 40, 0, 1);
    a.speed = this.mode === 'foot' ? hs : 0;
    a.grounded = this.grounded || this.mode === 'board' || this.mode === 'vehicle' || this.ridingSkiff;
    a.vy = this.vel.y;
    a.mode = this.mode === 'board' ? 'board' : this.mode === 'dive' ? 'dive' : this.mode === 'dead' ? 'dead' : this.mode === 'vehicle' || this.ridingSkiff ? 'pilot' : 'foot';
    a.hurt = this.hurtT;
    a.guard = this.guardT > 0 && this.weaponOut === 'melee' ? 1 : 0;
    a.wind = 0.35 + this.speed01 * 1.5;
    a.stride = this.sprinting ? 1.12 : 1;
    if (this.swing) {
      a.action = this.swing.anim;
      a.actionT = this.swingT;
    } else if (this.skillAnim) {
      a.action = this.skillAnim === 'slam' ? 'maul1' : this.skillAnim;
      a.actionT = this.skillT;
    } else if (this.actionAnim) {
      a.action = this.actionAnim;
      a.actionT = this.actionT;
    } else {
      a.action = '';
    }

    let pitch = 0;
    let roll = 0;
    let lift = 0;
    if (this.mode === 'board') {
      a.lean = this.boardLean;
      a.pitch = this.boardPitch;
      roll = -this.boardLean * 0.5;
      pitch = -this.boardPitch * 0.45;
      lift = Math.sin(this.hoverBob * 2.4) * 0.03;
      this.boardMesh.rotation.set(pitch, 0, roll, 'YXZ');
      this.boardMesh.position.set(0, -DECK_TOP, 0).applyQuaternion(this.boardMesh.quaternion);
      this.boardMesh.position.y += lift;
      turnBoard(this.boardMesh,dt,this.speed01,this.boostT>0);
    } else if (this.mode === 'dive') {
      const sy = Math.sin(this.rig.yaw);
      const cy = Math.cos(this.rig.yaw);
      const stoop = clamp(_move.x * sy + _move.z * cy, 0, 1);
      a.pitch = stoop;
      const side = -(_move.x * cy - _move.z * sy);
      a.lean = clamp(side, -1, 1);
      pitch = lerp(1.25, 1.95, stoop);
      roll = clamp(side, -1, 1) * 0.5;
      lift = 0.9;
    } else {
      // lean into turns and acceleration on foot
      a.lean = damp(a.lean, clamp(angleDelta(this.yaw, Math.atan2(_move.x, _move.z)) * (mag > 0.2 ? 1 : 0), -1, 1), 8, dt);
      a.pitch = 0;
    }
    this.bodyPitch = damp(this.bodyPitch, pitch, 9, dt);
    this.bodyRoll = damp(this.bodyRoll, roll, 9, dt);
    this.root.position.copy(this.pos);
    this.root.rotation.set(0, this.yaw, 0);
    this.bodyTilt.position.set(0, lift, 0);
    if (this.mode === 'board') this.bodyTilt.rotation.copy(this.boardMesh.rotation);
    else this.bodyTilt.rotation.set(this.bodyPitch, 0, this.bodyRoll, 'YXZ');
    this.placeMelee();
    if (this.meleeMesh && this.meleeClass === 'fan') {
      // Reach full span before contact, relax across the palm on guard,
      // then close flat as the handle goes back onto the shoulder.
      if(this.meleeMesh.parent===this.hero.gripR){
        const attacking=this.isSwinging||this.actionAnim==='fan1';
        const open=attacking?1:.185+.39*smoothstep(1.26,5.61,this.guardT);
        this.fanSpread=damp(this.fanSpread,open,attacking?39:6,dt);
        openFan(this.meleeMesh,this.fanSpread);
      }
    }

    // A conversation lens can pass through the Warden's shoulder. At
    // touching distance clear the whole silhouette, including her pack.
    // Stay clear until the camera has backed out on the return journey.
    if (this.mode === 'foot' && this.rpg.dialog?.current) this.conversationLens = true;
    else if (this.rig.cine <= .01) this.conversationLens = false;
    let fade = 0;
    if (this.conversationLens && this.rig.cine > .01) {
      const focus = this.rig.cineLook;
      const near = Math.hypot(focus.x - this.pos.x, focus.z - this.pos.z) < .98;
      fade = smoothstep(.06, .46, this.rig.cine) * (near ? 1 : 1 - smoothstep(.8, .98, this.rig.cine));
    }
    // first person: hide the body from the main camera but keep its shadow
    const fpNow = this.rig.fp > 0.6;
    const mesh = this.hero.rig.mesh;
    if (fpNow || fade === 1) mesh.layers.set(LAYER_SHADOW);
    else {
      mesh.layers.set(0);
      mesh.layers.enable(LAYER_SHADOW);
    }
    // third person with the camera squeezed against her (a low deck, a wall at her back):
    // she thins out so the fight stays readable past her shoulders
    const cp = this.rig.position;
    const camD = Math.hypot(cp.x - this.pos.x, cp.y - (this.pos.y + 1.3), cp.z - this.pos.z);
    const squeeze = fpNow ? 0 : Math.min(1, Math.max(0, (2.1 - camD) / 1.1));
    this.hero.rig.ghost = fade === 1 ? 0 : Math.max(squeeze * 0.82, fade);
    NEAR_FADE.value = Math.min(1.25, Math.max(0, camD - 0.5));
    HERO_AT.value.set(this.pos.x, this.pos.y + 1.2, this.pos.z);
    if (this.meleeMesh) this.meleeMesh.visible = !fpNow && squeeze < 0.7 && fade < .22;
    this.hero.setDetail(true, this.rpg.outfit);
    this.gait.track(dt, this.pos, this.yaw, this.mode === 'foot' ? this.vel.y : 0,
      this.mode === 'foot' && this.grounded && !this.arc && !this.ridingSkiff,
      this.platform, this.physics.result.groundNormal, this.physics, !a.action && !a.guard && !this.frozen && !fpNow);
    this.hero.update(dt, this.gait);
    if (this.charm) {
      this.charm.visible = !fpNow && squeeze < .7 && fade < .22;
      this.charmSwing.update(this.charm, dt);
    }
    const hit = this.gait.contact;
    if (hit && this.gait.speed > 1.5) {
      const surface = hit.handle < 0 ? this.surface : this.physics.surfaceOf(hit.handle);
      const s = surface === 'water' ? 'step_water'
        : surface === 'wood' ? 'step_wood' : surface === 'stone' ? 'step_stone' : 'step_grass';
      audio.play(s, { pos: hit.pos, volume: .5 + this.gait.speed * .05 });
      bus.emit('playerStep', { surface, pos: hit.pos });
    }
    this.updateViewmodel(dt, hs, fpNow);
  }

  private updateViewmodel(dt: number, hs: number, fpNow: boolean): void {
    const vm = this.viewmodel;
    const w = this.vmWeapon;
    vm.visible = fpNow && !!w && this.firstPerson && (!this.conversationLens || this.rig.cine < .29 && !this.rpg.dialog?.current);
    if (!vm.visible || !w) return;
    const rig = this.rig;
    const cam = rig.camera;
    const ads = rig.ads;
    this.vmKick = damp(this.vmKick, 0, 11, dt);
    this.vmPump = damp(this.vmPump, 0, 7, dt);
    // in portrait the frame is narrow: bring the weapon toward the middle
    const half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
    const side = lerp(Math.min(.199, half * .251), 0, ads);
    const down = lerp(w.kind === 'hawk' ? -.225 : -.184, -w.sight, ads);
    const fwd = lerp(-.589, -.543, ads);
    // sway: lag behind the look, bob with the stride
    const lx = this.input.look.x;
    const ly = this.input.look.y;
    this.vmSway.x = damp(this.vmSway.x, clamp(-lx * 1.6, -0.05, 0.05), 10, dt);
    this.vmSway.y = damp(this.vmSway.y, clamp(ly * 1.6, -0.05, 0.05), 10, dt);
    const bob = Math.min(1, hs / 5) * (1 - ads * 0.8);
    const t = performance.now() / 1000;
    const bx = Math.sin(t * 6.5) * 0.008 * bob;
    const by = Math.abs(Math.cos(t * 6.5)) * 0.012 * bob;
    const draw = 1 - smoothstep(0, 1, this.vmDraw);
    const ease=1-ads*.87;
    const swayX=this.vmSway.x*ease,swayY=this.vmSway.y*ease;
    const pressure=this.pumps/this.maxPumps;
    const tension=pressure>=1?.00128:0;
    vm.position.set(side + swayX + bx+tension*Math.sin(t*73),
      down + swayY - by - draw*.39 + tension*Math.sin(t*119) +
      (this.grounded?0:clamp(this.vel.y*.004,-.04,.04)*ease),fwd+this.vmKick*.067);
    vm.rotation.set(this.vmKick*.213-draw*.58-swayY*1.2-(w.kind === 'hawk' ? .109*(1-ads) : 0),
      Math.PI+swayX*1.5+lerp(.115,0,ads),-swayX*1.5+draw*.39-.071*(1-ads)+this.vmPump*.04);
    const stroke=this.pumping?Math.sin(Math.min(1,this.pumpT/.42)*Math.PI):this.vmPump;
    w.drive({dt,time:t,stroke,pressure,kick:this.vmKick,cooldown:this.fireCd,
      ammo:this.ammo,reload:this.reloadT});
    if (w.kind === 'flintlock' && this.reloadT > 0) {
      const sweep=Math.sin((1-this.reloadT/1.3)*Math.PI);
      vm.rotation.x+=sweep*.429;
      vm.rotation.z+=sweep*.578;
      vm.position.x-=sweep*.078;
    }
  }
}
