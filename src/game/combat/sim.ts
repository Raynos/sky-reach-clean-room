/**
 * Core combat state shared by the AI, boss, physics and projectile modules.
 * Everything here is allocation-free on the per-frame paths; events allocate
 * their payloads (they are rare).
 */
import { Vector3 } from 'three';
import { bus } from '../../core/events';
import type {
  EnemyState,
  HitKind,
  IncomingHit,
  Platform,
  PlayerCombatStats,
  PlayerPort,
  WorldQuery,
} from '../contracts';
import {
  enemyDamage,
  enemyMaxHp,
  getEnemyDef,
  levelFactor,
  type AttackDef,
} from '../data/enemies';
import './events';
import type { TelegraphShape } from './events';
import { Hazard, Mob, makeHitSpec, type ArenaAction, type GroupRt, type HazardKind, type HitSpec } from './types';
import { clamp, pointSegDistSq, segOut, segSegDistSq } from './math';
import type { ProjectileSystem } from './projectiles';
import { ZEPHRA_LOCK_R, bossAfterDamage, bossBeforeDamage, bossInit, bossOnKilled, zephraLockPos } from './bosses';
import { crownCheckpoint } from '../data/crown';

const AIR_MODES = new Set(['board', 'dive', 'vehicle']);

export interface SpawnOpts {
  spawnId?: string;
  platform?: Platform | null;
  engaged?: boolean;
  group?: GroupRt | null;
  slot?: number;
  /** Kite glide-in start (absolute). */
  glideFrom?: Vector3 | null;
}

const tmpA = new Vector3();

export class Sim {
  time = 0;
  readonly mobs: Mob[] = [];
  readonly hazards: Hazard[] = [];
  private hazardPool: Hazard[] = [];
  stats: PlayerCombatStats;
  crownCheckpoint = crownCheckpoint({});
  readonly threats = new Set<Mob>();
  private readonly ready = new Set<Mob>();
  ramFence: Vector3 | null = null;
  shoulderApple: Vector3 | null = null;
  graskRing: Vector3 | null = null;
  lastCombatAt = -1e9;
  private nextId = 1;
  private nextHazardId = 1;
  private readonly hit: IncomingHit;
  readonly hs: HitSpec = makeHitSpec();
  /** Assigned by createCombat. */
  proj!: ProjectileSystem;

  constructor(
    readonly world: WorldQuery,
    readonly player: PlayerPort,
    readonly statsFn: () => PlayerCombatStats,
    readonly rng: () => number,
  ) {
    this.stats = statsFn();
    this.hit = { damage: 0, knock: new Vector3(), kind: 'melee', source: null, heavy: false };
  }

  // ───────────────────────── player ─────────────────────────

  playerTargetable(): boolean {
    const p = this.player;
    return p.alive && p.mode !== 'dead' && p.mode !== 'cutscene';
  }

  /** Board / dive / vehicle: only ranged and swoops can reach the player. */
  playerAir(): boolean {
    return AIR_MODES.has(this.player.mode);
  }

  /** Squared distance from a point to the player's capsule axis (minus nothing). */
  playerAxisDistSq(x: number, y: number, z: number): number {
    const p = this.player;
    const r = p.radius;
    return pointSegDistSq(x, y, z, p.pos.x, p.pos.y + r, p.pos.z, p.pos.x, p.pos.y + Math.max(r, p.height - r), p.pos.z);
  }

  /** Segment vs player capsule; returns the segment parameter of the hit or -1. */
  segHitsPlayer(ax: number, ay: number, az: number, bx: number, by: number, bz: number, pad: number): number {
    const p = this.player;
    const r = p.radius;
    const d2 = segSegDistSq(ax, ay, az, bx, by, bz, p.pos.x, p.pos.y + r, p.pos.z, p.pos.x, p.pos.y + Math.max(r, p.height - r), p.pos.z);
    const rr = r + pad;
    return d2 <= rr * rr ? segOut.s : -1;
  }

  /**
   * Deliver an enemy hit to the player. Respects invulnerability (dodged →
   * no call), dead/cutscene players and board/dive/vehicle modes. The
   * IncomingHit object is reused: copy what you keep.
   */
  hitPlayer(src: Mob | null, raw: number, kx: number, ky: number, kz: number, kind: HitKind, heavy: boolean, airOk: boolean): boolean {
    const p = this.player;
    if (!this.playerTargetable()) return false;
    if (!airOk && this.playerAir()) return false;
    if (p.invulnerable) return false;
    const h = this.hit;
    h.damage = raw;
    h.knock.set(kx, ky, kz);
    h.kind = kind;
    h.source = src;
    h.heavy = heavy;
    const ok = p.applyHit(h);
    if (ok) this.lastCombatAt = this.time;
    return ok;
  }

  /** Raw damage of `m` using an attack multiplier, incl. level difference. */
  enemyRaw(m: Mob, mul: number): number {
    return enemyDamage(m.def, m.level, mul) * levelFactor(m.level - this.stats.level);
  }

  // ───────────────────────── state helpers ─────────────────────────

  setState(m: Mob, s: EnemyState, dur = 0, attackId = ''): void {
    const wasAttacking = m.state === 'windup' || m.state === 'attack';
    m.state = s;
    m.stateTime = 0;
    m.stateDur = dur;
    m.attackId = attackId;
    if (s !== 'chase' && s !== 'strafe') this.requestAttack(m, null);
    if (wasAttacking && s !== 'attack' && s !== 'windup') {
      m.fx.aim = 0;
      this.finishAttack(m);
    }
  }

  emitAttack(m: Mob, phase: 'windup' | 'active'): void {
    bus.emit('enemyAttack', { enemy: m, attackId: m.attackId, phase, time: this.time, duration: m.stateDur });
  }

  telegraph(
    source: Mob | null, kind: TelegraphShape, x: number, y: number, z: number, radius: number, time: number,
    dir?: Vector3, length?: number, arcDeg?: number,
  ): void {
    bus.emit('aoeTelegraph', {
      pos: new Vector3(x, y, z),
      radius,
      time,
      kind,
      dir: dir ? dir.clone() : undefined,
      length,
      arcDeg,
      source,
    });
  }

  leftEdge(m: Mob): void {
    bus.emit('enemyLeftEdge', { enemy: m });
  }

  // ───────────────────────── threat budget ─────────────────────────

  private get threatLimit(): number {
    return this.stats.level <= 3 ? 1 : 2;
  }

  canCommitAttack(m: Mob): boolean {
    return !this.threats.has(m) && this.threats.size < this.threatLimit;
  }

  requestAttack(m: Mob, attack: AttackDef | null): void {
    if (attack && !m.readyAttack) {
      m.readySince = this.time;
      this.ready.add(m);
    } else if (!attack && m.readyAttack) {
      this.ready.delete(m);
    }
    m.readyAttack = attack;
  }

  /** Give the oldest ready enemy the next opening, across every attack family. */
  nextAttacker(): Mob | null {
    if (!this.playerTargetable() || this.threats.size >= this.threatLimit) return null;
    const p = this.player.pos;
    let next: Mob | null = null;
    for (const m of this.ready) {
      if (this.threats.has(m)) continue;
      const atk = m.readyAttack!;
      const dist = Math.hypot(p.x - m.pos.x, p.z - m.pos.z);
      if (dist > atk.range + 0.3 || dist < atk.minRange - 0.3 || (!atk.airOk && this.playerAir())) {
        this.requestAttack(m, null);
        continue;
      }
      if (!next || m.readySince < next.readySince) next = m;
    }
    return next;
  }

  commitAttack(m: Mob, attackId: string): boolean {
    if (!this.canCommitAttack(m)) return false;
    m.attackCommitted = true;
    m.threatAttack = attackId;
    this.threats.add(m);
    return true;
  }

  finishAttack(m: Mob): void {
    if (!m.attackCommitted) return;
    m.attackCommitted = false;
    this.finishThreat(m);
  }

  retainEffect(m: Mob): void {
    m.threatEffects++;
  }

  releaseEffect(m: Mob): void {
    m.threatEffects--;
    this.finishThreat(m);
  }

  private finishThreat(m: Mob): void {
    if (m.attackCommitted || m.threatEffects > 0 || !this.threats.delete(m)) return;
    bus.emit('enemyThreatEnded', { enemy: m, attackId: m.threatAttack, time: this.time });
  }

  /** Break the Goatfell fence when Butterhorn's charge or redirected skid reaches its rails. */
  strikeRamFence(m: Mob, vx: number, vz: number, dt: number): void {
    const f = this.ramFence;
    if (!f || m.defId !== 'elite_butterhorn' || !m.alive || Math.abs(vz) < 2.1) return;
    const charging = m.attackId === 'ram' && m.state === 'attack';
    if (!charging && this.time >= m.ramRedirectUntil) return;
    if (Math.abs(m.pos.y - f.y) > 1.6) return;
    const timeToRail = (f.z - m.pos.z) / vz;
    const reachTime = dt + (m.radius + 0.28) / Math.abs(vz);
    if (timeToRail < 0 || timeToRail > reachTime) return;
    if (Math.abs(m.pos.x + vx * timeToRail - f.x) > 2.25 + m.radius * 0.65) return;
    this.ramFence = null;
    bus.emit('ramFenceBroken', { enemy: m, point: f.clone() });
  }

  catchGraskAnchor(m: Mob, reach: number): boolean {
    const ring = this.graskRing;
    if (!ring || m.kind !== 'grask' || Math.abs(m.pos.y - ring.y) > 1.9) return false;
    const x = ring.x - m.pos.x, z = ring.z - m.pos.z;
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
    const along = x * fx + z * fz;
    const across = Math.abs(x * fz - z * fx);
    if (along < 1.2 || along > reach + 0.15 || across > 0.72) return false;
    this.graskRing = null;
    this.arenaOpening(m, 'gull_louvers', 6);
    m.aux2.copy(ring);
    m.fx.anchorCaught = 1;
    m.fx.reach = along;
    bus.emit('graskAnchorCaught', { enemy: m, point: ring.clone() });
    return true;
  }

  arenaOpening(m: Mob, attackId: ArenaAction | 'harrow_reversal', duration: number): void {
    this.clearThreats(m);
    m.atk = null;
    m.committed = m.kinematic = false;
    m.mv.set(0, 0, 0);
    m.fx.beam = m.fx.reach = m.fx.dash = 0;
    m.fx.poise = 0;
    m.boss!.poise = 0;
    this.setState(m, 'stagger', duration, attackId);
  }

  // ───────────────────────── engagement ─────────────────────────

  engage(m: Mob): void {
    if (m.engaged || !m.alive) return;
    m.engaged = true;
    if (m.boss) return;
    if (m.buried) {
      this.burst(m);
    } else if (m.state === 'idle' || m.state === 'wander' || m.state === 'flee') {
      this.setState(m, 'chase');
    }
    // pack aggro
    const g = m.group;
    if (g) {
      for (const s of g.slots) {
        const o = s.mob;
        if (o && o !== m && o.alive && !o.engaged && o.pos.distanceToSquared(m.pos) < 25 * 25) this.engage(o);
      }
    }
  }

  burst(m: Mob): void {
    m.buried = false;
    m.untargetable = false;
    m.fx.buried = 0;
    this.setState(m, 'spawn', 0.7, 'burst');
  }

  /**
   * A member of an activated group with a `hold` radius while the player is inside it:
   * it does not leash, lose her or wait to see her (see SpawnGroup.hold).
   */
  held(m: Mob): boolean {
    const g = m.group;
    if (!g || !g.forced || !m.alive || m.boss) return false;
    const r = g.g.hold ?? 0;
    return r > 0 && this.playerTargetable() && g.home.distanceToSquared(this.player.pos) <= r * r;
  }

  disengage(m: Mob): void {
    m.engaged = false;
    m.atk = null;
    m.committed = false;
  }

  restOpeningRam(m: Mob): void {
    if (m.shoulderRested) return;
    m.shoulderRested = true;
    this.disengage(m);
    // The road ram gives the player time to read the rope approach. It can
    // fight again once they leave the shoulder or deliberately strike it.
    const pause = m.spawnId === 'westgate_road' ? Infinity : 10;
    m.shoulderRestUntil = this.time + Math.max(0, m.stateDur - m.stateTime) + pause;
    m.shoulderApple = null;
    m.fx.shoulderRest = 1;
  }

  endShoulderRest(m: Mob): void {
    m.shoulderRestUntil = 0;
    m.shoulderApple = null;
    m.fx.shoulderRest = 0;
  }

  // ───────────────────────── damage ─────────────────────────

  /** Apply a hit to an enemy. Returns true if it died from it. */
  damageEnemy(m: Mob, hs: HitSpec): boolean {
    if (!m.alive || m.untargetable || m.removed || m.kind === 'zephra') return false;
    let amount = hs.amount;
    if (m.boss) amount = bossBeforeDamage(this, m, amount, hs.fromPlayer);
    m.hp -= amount;
    this.lastCombatAt = this.time;
    if (hs.fromPlayer) {
      m.lastPlayerHit = this.time;
      if (m.shoulderRestUntil > 0) this.endShoulderRest(m);
      if (!m.engaged) this.engage(m);
    }
    // shove
    const def = m.def;
    let s = (hs.knock / def.mass) * (hs.big ? 3 : 1);
    let lift = hs.lift * (hs.big ? 1.4 : 1) / Math.sqrt(def.mass);
    if (def.heavyBody && !hs.big) { s = 0; lift = 0; }
    if (m.boss) { s = Math.min(s, 1.5); lift = 0; }
    s = Math.min(s, 32);
    const killed = m.hp <= 0;
    bus.emit('enemyHit', {
      enemy: m,
      amount,
      crit: hs.crit,
      pos: new Vector3(hs.px, hs.py, hs.pz),
      dir: new Vector3(hs.dx, 0, hs.dz),
      tag: hs.tag,
      killed,
      fromPlayer: hs.fromPlayer,
      shove: s,
    });
    if (s > 0) {
      m.kv.x += hs.dx * s;
      m.kv.z += hs.dz * s;
    }
    if (killed) {
      m.hp = 0;
      if (!(m.boss && bossOnKilled(this, m, hs))) this.kill(m, false, hs.fromPlayer);
      if (s > 0 && m.grounded && lift > 1.5 && !m.boss) this.launch(m, lift);
      return true;
    }
    if (m.boss) {
      m.boss.poise -= hs.poise;
      m.boss.lastPoiseHit = this.time;
      bossAfterDamage(this, m);
      return false;
    }
    const eliteOpening = m.rank === 'elite' && m.state === 'recover';
    const interrupt = !def.superArmor || hs.big || hs.tag === 'fan_reversal' || eliteOpening;
    // kite raider shot out of its glide
    if (m.state === 'spawn' && m.kinematic) {
      m.kinematic = false;
      m.fx.kite = 0;
      m.grounded = false;
      m.vel.set(m.kv.x, 0, m.kv.z);
      m.kv.set(0, 0, 0);
      m.leftGroundY = m.pos.y;
      m.airPeakY = m.pos.y;
      this.setState(m, 'airborne');
      return false;
    }
    if (m.flying) {
      if (hs.big && def.canBeKnockedOff) {
        m.tumble = true;
        m.landingOpening = 0;
        m.groundOpeningUntil = 0;
        m.fx.groundedOpening = 0;
        m.grounded = false;
        m.kinematic = false;
        m.leftGroundY = m.pos.y;
        m.airPeakY = m.pos.y;
        m.vel.set(m.kv.x, lift, m.kv.z);
        m.kv.set(0, 0, 0);
        m.atk = null;
        this.setState(m, 'airborne', 1.1);
        return false;
      }
    } else if (s > 0 && lift > 1.5 && m.grounded && interrupt) {
      this.launch(m, lift);
    }
    if (interrupt && m.state !== 'airborne' && m.state !== 'spawn') {
      m.atk = null;
      m.committed = false;
      m.kinematic = false;
      this.setState(m, 'stagger', 0.3 + hs.stagger + (hs.big ? 0.5 : 0));
    }
    return false;
  }

  /** Deflate into a grounded opening, measured from touchdown. */
  dropToOpening(m: Mob, duration: number, carryShove = false): void {
    if (!m.flying || !m.alive) return;
    if (m.grounded) {
      m.groundOpeningUntil = Math.max(m.groundOpeningUntil, this.time + duration);
      m.fx.groundedOpening = 1;
      return;
    }
    const g = this.world.groundY(m.pos.x, m.pos.z, m.pos.y + 0.5, 6);
    if (g === null) return;
    m.landingOpening = duration;
    m.tumble = true;
    m.kinematic = false;
    m.leftGroundY = m.airPeakY = m.pos.y;
    const vx = carryShove ? m.kv.x * 0.35 : 0;
    const vz = carryShove ? m.kv.z * 0.35 : 0;
    const landing = this.world.groundY(m.pos.x + vx * 0.45, m.pos.z + vz * 0.45, g + 1.2, 2.4);
    m.kv.set(0, 0, 0);
    m.vel.set(landing === null ? 0 : vx, -3, landing === null ? 0 : vz);
    m.fx.groundedOpening = 0;
  }

  /** Pop a grounded enemy into the air (keeps it on the island unless shoved off). */
  launch(m: Mob, lift: number): void {
    m.grounded = false;
    m.vel.set(m.mv.x + m.kv.x, lift, m.mv.z + m.kv.z);
    m.kv.set(0, 0, 0);
    m.leftGroundY = m.pos.y;
    m.airPeakY = m.pos.y;
    m.committed = false;
    if (m.alive) {
      m.atk = null;
      this.setState(m, 'airborne');
    }
  }

  kill(m: Mob, knockedOff: boolean, byPlayer: boolean): void {
    if (!m.alive) return;
    m.alive = false;
    if (m.shoulderRestUntil > 0) this.endShoulderRest(m);
    m.hp = 0;
    m.atk = null;
    m.kinematic = false;
    m.committed = false;
    m.fx.kite = 0;
    m.fx.groundedOpening = 0;
    m.landingOpening = 0;
    const by = byPlayer || m.engaged || this.time - m.lastPlayerHit < 15;
    this.setState(m, 'dying', knockedOff ? 1.6 : m.boss ? 2.5 : 0.9);
    if (m.flying && !m.boss) {
      m.tumble = true;
      m.grounded = false;
    }
    const g = m.group;
    if (g && m.slot >= 0) {
      const s = g.slots[m.slot];
      s.killed = true;
      s.respawnAt = g.g.respawn > 0 ? this.time + g.g.respawn : Infinity;
    }
    bus.emit('enemyKilled', { enemy: m, pos: m.pos.clone(), knockedOff, byPlayer: by });
  }

  // ───────────────────────── hazards ─────────────────────────

  addHazard(kind: HazardKind, source: Mob | null, x: number, y: number, z: number): Hazard {
    const h = this.hazardPool.pop() ?? new Hazard();
    h.id = this.nextHazardId++;
    h.kind = kind;
    h.source = source;
    h.threat = source !== null;
    h.startedAt = this.time;
    if (source) this.retainEffect(source);
    h.pos.set(x, y, z);
    h.dir.set(0, 0, 1);
    h.kc.set(x, y, z);
    h.r = 0;
    h.maxR = 0;
    h.speed = 0;
    h.width = 1;
    h.delay = 0;
    h.age = 0;
    h.alive = true;
    h.raw = 0;
    h.knock = 0;
    h.lift = 0;
    h.heavy = false;
    h.hitKind = 'blast';
    h.tall = false;
    h.hit = false;
    this.hazards.push(h);
    return h;
  }

  updateHazards(dt: number): void {
    const p = this.player.pos;
    for (const h of this.hazards) {
      if (!h.alive || h.startedAt === this.time) continue;
      h.age += dt;
      if (h.kind === 'strike') {
        const before = h.delay;
        h.delay -= dt;
        if (before > 0 && h.delay <= 0) {
          const dx = p.x - h.pos.x, dz = p.z - h.pos.z;
          const d = Math.hypot(dx, dz);
          const dy = p.y - h.pos.y;
          if (d <= h.r + this.player.radius && dy > -2 && dy < 4) {
            const nx = d > 1e-3 ? dx / d : 0, nz = d > 1e-3 ? dz / d : 1;
            this.hitPlayer(h.source, h.raw, nx * h.knock, h.lift, nz * h.knock, h.hitKind, h.heavy, true);
          }
          this.finishHazardThreat(h);
        }
        if (h.delay < -0.4) h.alive = false;
        continue;
      }
      let travelTime = dt;
      if (h.delay > 0) {
        h.delay -= dt;
        if (h.delay > 0) continue;
        travelTime = -h.delay;
      }
      const prevR = h.r;
      h.r = Math.min(h.maxR, h.r + h.speed * travelTime);
      if (!h.hit) {
        const dy = p.y - h.pos.y;
        // jumpable unless tall: the player must be near the ground plane
        const vertOk = h.tall ? dy > -2 && dy < 4 : dy > -1 && dy < 0.6;
        if (vertOk) {
          const half = h.width * 0.5 + this.player.radius;
          if (h.kind === 'line') {
            const rx = p.x - h.pos.x, rz = p.z - h.pos.z;
            const along = rx * h.dir.x + rz * h.dir.z;
            const perp = Math.abs(rx * h.dir.z - rz * h.dir.x);
            if (perp <= half && along >= prevR - half && along <= h.r + half) {
              h.hit = this.hitPlayer(h.source, h.raw, h.dir.x * h.knock, h.lift, h.dir.z * h.knock, h.hitKind, h.heavy, false) || h.hit;
            }
          } else {
            const dx = p.x - h.pos.x, dz = p.z - h.pos.z;
            const d = Math.hypot(dx, dz);
            if (d >= prevR - half && d <= h.r + half) {
              let kx = dx, kz = dz;
              if (h.kind === 'gust') { kx = p.x - h.kc.x; kz = p.z - h.kc.z; }
              const kl = Math.hypot(kx, kz) || 1;
              h.hit = this.hitPlayer(h.source, h.raw, (kx / kl) * h.knock, h.lift, (kz / kl) * h.knock, h.hitKind, h.heavy, h.kind === 'gust') || h.hit;
            }
          }
        }
      }
      if (h.r >= h.maxR) h.alive = false;
      if (h.hit || !h.alive) this.finishHazardThreat(h);
    }
    // compact
    let w = 0;
    const list = this.hazards;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      if (h.alive) list[w++] = h;
      else {
        this.finishHazardThreat(h);
        h.source = null;
        this.hazardPool.push(h);
      }
    }
    list.length = w;
  }

  // ───────────────────────── spawning ─────────────────────────

  spawnMob(defId: string, pos: Vector3, level: number, o: SpawnOpts = {}): Mob {
    const def = getEnemyDef(defId);
    const m = new Mob(this.nextId++, def, level);
    m.maxHp = m.hp = enemyMaxHp(def, level);
    m.spawnId = o.spawnId ?? o.group?.g.id ?? '';
    m.platform = o.platform ?? o.group?.g.platform ?? null;
    m.group = o.group ?? null;
    m.slot = o.slot ?? -1;
    m.pos.copy(pos);
    m.yaw = this.rng() * Math.PI * 2;
    const gr = o.group?.g.radius ?? 0;
    m.leashR = o.group?.g.leash ?? Math.max(def.leashRange, gr * 2.5);
    if (def.flying) {
      const g = this.world.groundY(pos.x, pos.z, pos.y + 2, 12);
      m.pos.y = (g ?? pos.y) + Math.max(2, def.hover * 0.6);
      m.grounded = false;
    } else {
      const g = this.world.groundY(pos.x, pos.z, pos.y + 2, 12);
      if (g !== null) m.pos.y = g;
    }
    m.home.copy(m.pos);
    m.closeAt = this.time;
    m.fx.edge = 0;
    if (def.rank === 'boss') {
      bossInit(this, m);
    } else if (def.kind === 'kiteRaider' && o.glideFrom) {
      m.aux.copy(o.glideFrom);
      // control point: above the midpoint
      m.aux2.copy(o.glideFrom).add(m.pos).multiplyScalar(0.5);
      m.aux2.y = Math.max(o.glideFrom.y, m.pos.y) + 6;
      const dist = o.glideFrom.distanceTo(m.pos);
      m.kinematic = true;
      m.grounded = false;
      m.fx.kite = 1;
      m.pos.copy(o.glideFrom);
      this.setState(m, 'spawn', clamp(dist / 11, 2.5, 5), 'glide');
    } else if (def.kind === 'rootling') {
      if (o.engaged) this.setState(m, 'spawn', 0.7, 'burst');
      else {
        m.buried = true;
        m.untargetable = true;
        m.fx.buried = 1;
        this.setState(m, 'idle', 0);
      }
    } else {
      this.setState(m, 'spawn', 0.5);
    }
    if (o.engaged) m.engaged = true;
    this.mobs.push(m);
    bus.emit('enemySpawned', { enemy: m });
    return m;
  }

  /** Mark for removal at the end of the frame (emits enemyRemoved then). */
  despawn(m: Mob): void {
    if (m.removed) return;
    m.removed = true;
    m.alive = false;
    this.requestAttack(m, null);
    this.finishAttack(m);
    if (m.boss) this.clearThreats(m);
    m.state = 'dead';
  }

  clearThreats(m: Mob): void {
    this.clearThreatEffects((source) => source === m);
  }

  clearThreatEffects(matches: (source: Mob) => boolean): void {
    for (const h of this.hazards) {
      if (!h.source || !matches(h.source)) continue;
      h.alive = false;
      this.finishHazardThreat(h);
    }
    this.proj.clearFrom(matches);
  }

  private finishHazardThreat(h: Hazard): void {
    if (!h.threat || !h.source) return;
    h.threat = false;
    this.releaseEffect(h.source);
  }

  // ───────────────────────── queries ─────────────────────────

  targetable(m: Mob): boolean {
    return m.alive && !m.removed && !m.untargetable && !m.buried && !(m.kind === 'zephra' && m.boss!.freed);
  }

  /** Aim point: chest, or Zephra's exposed lock. */
  aimPoint(m: Mob, _from: Vector3, out: Vector3): Vector3 {
    if (m.kind === 'zephra' && m.boss) {
      const lock = m.fx.openLock;
      return lock >= 0 ? zephraLockPos(m, lock, out) : out.copy(m.pos);
    }
    return out.set(m.pos.x, m.pos.y + m.height * 0.55, m.pos.z);
  }

  nearest(pos: Vector3, maxDist: number, cone?: { dir: Vector3; cos: number }, needLos?: boolean): Mob | null {
    let best: Mob | null = null;
    let bd = maxDist * maxDist;
    for (const m of this.mobs) {
      if (!this.targetable(m)) continue;
      this.aimPoint(m, pos, tmpA);
      const dx = tmpA.x - pos.x, dy = tmpA.y - pos.y, dz = tmpA.z - pos.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= bd) continue;
      if (cone) {
        const d = Math.sqrt(d2);
        if (d > 1e-4 && (dx * cone.dir.x + dy * cone.dir.y + dz * cone.dir.z) / d < cone.cos) continue;
      }
      if (needLos && !this.world.lineOfSight(pos, tmpA)) continue;
      bd = d2;
      best = m;
    }
    return best;
  }

  rayEnemies(origin: Vector3, dir: Vector3, maxDist: number, pad: number, out?: Vector3): Mob | null {
    let best: Mob | null = null;
    let bt = Infinity;
    const ex = origin.x + dir.x * maxDist, ey = origin.y + dir.y * maxDist, ez = origin.z + dir.z * maxDist;
    for (const m of this.mobs) {
      if (!this.targetable(m)) continue;
      if (m.kind === 'zephra') {
        const i = m.fx.openLock;
        if (i >= 0) {
          zephraLockPos(m, i, tmpA);
          const d2 = pointSegDistSq(tmpA.x, tmpA.y, tmpA.z, origin.x, origin.y, origin.z, ex, ey, ez);
          const rr = ZEPHRA_LOCK_R + pad;
          const t = segOut.s * maxDist - Math.sqrt(Math.max(0, rr * rr - d2));
          if (d2 <= rr * rr && t < bt) { bt = Math.max(0, t); best = m; }
        }
        continue;
      }
      const r = m.radius;
      const d2 = segSegDistSq(
        origin.x, origin.y, origin.z, ex, ey, ez,
        m.pos.x, m.pos.y + r, m.pos.z, m.pos.x, m.pos.y + Math.max(r, m.height - r), m.pos.z,
      );
      const rr = r + pad;
      if (d2 <= rr * rr) {
        // back off from the closest approach to where the ray enters the capsule
        const t = Math.max(0, segOut.s * maxDist - Math.sqrt(Math.max(0, rr * rr - d2)));
        if (t < bt) { bt = t; best = m; }
      }
    }
    if (best && out) out.copy(origin).addScaledVector(dir, bt);
    return best;
  }

  /** Fill the shared HitSpec with a player hit's damage numbers. */
  playerHitSpec(m: Mob, power: number, base: number,
    st: Pick<PlayerCombatStats, 'level' | 'critChance' | 'critMult'> = this.stats): HitSpec {
    const hs = this.hs;
    const crit = this.rng() < st.critChance;
    hs.crit = crit;
    hs.amount = base * power * (crit ? st.critMult : 1) * levelFactor(st.level - m.level);
    hs.fromPlayer = true;
    hs.stagger = 0;
    hs.big = false;
    hs.poise = 0;
    hs.lift = 0;
    hs.knock = 0;
    return hs;
  }
}
