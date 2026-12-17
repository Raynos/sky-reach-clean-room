/**
 * Pooled projectiles: player bolts / hawks / sparks and enemy shots, bombs,
 * puffs and lightning. Swept collision against the world (raycast between
 * steps), enemy capsules, Zephra's chain-locks and the player capsule.
 */
import { Vector3 } from 'three';
import { bus } from '../../core/events';
import type { HitKind, MeleeSweep, PlayerShot, Projectile, ProjectileKind } from '../contracts';
import type { AttackDef } from '../data/enemies';
import { ZEPHRA_LOCK_R, damageLock, zephraLockPos } from './bosses';
import { clamp, movingSphereEntry, pointSegDistSq, segOut, segSegDistSq } from './math';
import { PRACTICE_KITE_RADIUS, PRACTICE_KITE_RANGE, practiceKitePosition, type PracticeKite } from './practiceKites';
import type { Sim } from './sim';
import type { Mob } from './types';

export class Proj implements Projectile {
  id = 0;
  kind: ProjectileKind = 'bolt';
  fromPlayer = false;
  sourceId = 0;
  pos = new Vector3();
  vel = new Vector3();
  charge = 0;
  age = 0;
  alive = false;
  fx: Record<string, number> = {};
  // runtime
  owner: Mob | null = null;
  startedAt = 0;
  prev = new Vector3();
  anchor = new Vector3();
  /** Keep the weapon that fired this projectile even through a swap.
   * Rolls still happen on contact, once per target in a splash. */
  level = 0;
  basePower = 0;
  critChance = 0;
  critMult = 1;
  /** Player shots: multiplier on rangedPower. */
  mul = 0;
  /** Enemy shots: raw damage. */
  raw = 0;
  knock = 0;
  lift = 0;
  radius = 0.15;
  gravity = 0;
  life = 2;
  speed = 0;
  target: Mob | null = null;
  practiceKite: PracticeKite | null = null;
  big = false;
  bounced = false;
  resting = false;
  fuse = 0;
  splash = 0;
  aoe = 0;
  hitKind: HitKind = 'ranged';
  heavy = false;
  airOk = true;
  poise = 0;
  diveAt = 0;
}

const BOMB_G = -20;
export const KEG_FUSE = 0.85;
const HAWK_CIRCLE_T = 2.5;
const MAX_ACTIVE = 256;

const tmpDir = new Vector3();
const tmpHit = new Vector3();
const tmpN = new Vector3();
const tmpA = new Vector3();
const sweepForward = new Vector3();
const kiteStart = new Vector3();
const kiteEnd = new Vector3();
const kiteAtContact = new Vector3();
const kiteHitPos = new Vector3();

export class ProjectileSystem {
  readonly active: Proj[] = [];
  private pool: Proj[] = [];
  private nextId = 1;
  private liveCount = 0;
  private practiceKites: readonly PracticeKite[] = [];
  private kiteTime = 0;

  constructor(private sim: Sim) {}

  setPracticeKites(kites: readonly PracticeKite[], time: number): void {
    this.practiceKites = kites;
    this.kiteTime = time;
  }

  clearFrom(matches: (owner: Mob) => boolean): void {
    for (const p of this.active) if (p.owner && matches(p.owner)) this.kill(p);
  }

  private spawn(kind: ProjectileKind, fromPlayer: boolean, owner: Mob | null, pos: Vector3): Proj {
    if (this.liveCount >= MAX_ACTIVE) {
      const oldest = this.active.find((p) => p.alive);
      if (oldest) this.kill(oldest);
    }
    const p = this.pool.pop() ?? new Proj();
    p.id = this.nextId++;
    p.kind = kind;
    p.fromPlayer = fromPlayer;
    p.sourceId = owner?.id ?? 0;
    p.owner = owner;
    p.startedAt = this.sim.time;
    if (owner && !fromPlayer) this.sim.retainEffect(owner);
    p.pos.copy(pos);
    p.prev.copy(pos);
    p.vel.set(0, 0, 0);
    p.charge = 0;
    p.age = 0;
    p.alive = true;
    this.liveCount++;
    for (const k in p.fx) p.fx[k] = 0;
    p.mul = 0;
    p.raw = 0;
    p.knock = 0;
    p.lift = 0;
    p.radius = 0.15;
    p.gravity = 0;
    p.life = 2;
    p.speed = 0;
    p.target = null;
    p.practiceKite = null;
    p.big = false;
    p.bounced = false;
    p.resting = false;
    p.fuse = 0;
    p.splash = 0;
    p.aoe = 0;
    p.hitKind = 'ranged';
    p.heavy = false;
    p.airOk = true;
    p.poise = 0;
    p.diveAt = 0;
    this.active.push(p);
    return p;
  }

  private announce(p: Proj): void {
    bus.emit('projectileSpawned', { p });
  }

  private kill(p: Proj): void {
    if (!p.alive) return;
    p.alive = false;
    this.liveCount--;
    p.target = null;
    p.practiceKite = null;
    if (p.owner && !p.fromPlayer) this.sim.releaseEffect(p.owner);
    p.owner = null;
    bus.emit('projectileRemoved', { p });
  }

  // ───────────────────────── player ─────────────────────────

  playerShoot(shot: PlayerShot): Proj {
    const st = this.sim.stats;
    const c = clamp(shot.charge, 0, 1);
    tmpDir.copy(shot.dir);
    if (tmpDir.lengthSq() < 1e-8) tmpDir.set(0, 0, 1);
    tmpDir.normalize();
    if (shot.kind === 'hawk') {
      // Active projectiles retain launch order when compacted.
      const circling = this.active.filter((q) => q.alive && q.kind === 'hawk' && q.fx.phase === 0);
      const cap = Math.max(1, Math.floor(st.hawkCount || 3));
      for (let i = 0; i < circling.length + 1 - cap; i++) this.dive(circling[i], true);
    }
    const p = this.spawn(shot.kind, true, null, shot.origin);
    p.charge = c;
    p.level = st.level;
    p.basePower = st.rangedPower;
    p.critChance = st.rangedCritChance ?? st.critChance;
    p.critMult = st.rangedCritMult ?? st.critMult;
    const knock = st.rangedKnockPower ?? st.knockPower;
    switch (shot.kind) {
      case 'bolt':
        p.speed = 50 + 40 * c;
        p.vel.copy(tmpDir).multiplyScalar(p.speed);
        p.gravity = -6 * (1 - 0.6 * c);
        p.mul = 0.6 + 1.6 * c;
        p.knock = (4 + 10 * c) * knock;
        p.lift = 1 + 3 * c;
        p.big = c >= 0.99;
        p.poise = c >= 0.66 ? 1.5 : 0.4;
        p.life = 2.5;
        break;
      case 'spark':
        p.speed = 160;
        p.vel.copy(tmpDir).multiplyScalar(p.speed);
        p.mul = 0.55;
        p.knock = 2.5 * knock;
        p.lift = 0.3;
        p.poise = 0.15;
        p.life = 0.5;
        p.radius = 0.08;
        break;
      case 'hawk': {
        let hx = tmpDir.x, hz = tmpDir.z;
        const hl = Math.hypot(hx, hz) || 1;
        hx /= hl;
        hz /= hl;
        p.anchor.set(shot.origin.x + hx * 2.5, shot.origin.y + 3, shot.origin.z + hz * 2.5);
        p.vel.set(tmpDir.x * 6, 6, tmpDir.z * 6);
        p.fx.phase = 0;
        p.fx.weave = shot.itemId === 'hawk_silkwing' ? 1 : shot.itemId === 'hawk_gilded' ? 2 : 0;
        p.fx.angle = Math.atan2(shot.origin.z - p.anchor.z, shot.origin.x - p.anchor.x);
        p.mul = 1.2;
        p.splash = 2.5;
        p.knock = 6 * knock;
        p.lift = 2;
        p.poise = 0.5;
        p.life = 9;
        p.radius = 0.35;
        p.speed = 26;
        p.practiceKite = this.aimedKite(shot.origin, tmpDir);
        break;
      }
    }
    this.announce(p);
    return p;
  }

  reversePuffs(sweep: MeleeSweep): number {
    const sim = this.sim;
    const origin = sweep.origin;
    const range = Math.min(3.4, sweep.range);
    const halfArc = (sweep.arcDeg * Math.PI) / 360;
    const forward = sweepForward.set(sweep.dir.x, 0, sweep.dir.z);
    if (forward.lengthSq() < 1e-8) return 0;
    forward.normalize();
    let count = 0;
    for (const p of this.active) {
      if (p.kind !== 'enemyPuff' || p.fromPlayer || !p.alive) continue;
      const dx = p.pos.x - origin.x, dy = p.pos.y - origin.y, dz = p.pos.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + p.radius || Math.abs(dy) > Math.min(sweep.height, 1.25) + p.radius) continue;
      if (dist > 0.01 && Math.acos(clamp((dx * forward.x + dz * forward.z) / dist, -1, 1)) > halfArc) continue;
      if (dx * p.vel.x + dy * p.vel.y + dz * p.vel.z > 0) continue;
      if (!sim.world.lineOfSight(origin, p.pos)) continue;

      const source = p.owner;
      const target = sim.nearest(p.pos, 15, { dir: forward, cos: Math.cos(Math.PI / 6) }, true);
      if (target && target.kind !== 'zephra') {
        sim.aimPoint(target, p.pos, tmpA);
        p.vel.copy(tmpA).sub(p.pos).setLength(15);
      } else {
        p.vel.copy(forward).multiplyScalar(15);
      }
      p.pos.addScaledVector(forward, 0.1);
      p.fromPlayer = true;
      p.sourceId = 0;
      p.owner = null;
      p.mul = 2;
      p.knock = 8 * sim.stats.knockPower;
      p.lift = 1.1;
      p.splash = 3.6;
      p.life = p.age + 1.2;
      p.fx.reversed = 1;
      if (source) sim.releaseEffect(source);
      bus.emit('puffReversed', { p, source, origin: origin.clone(), direction: p.vel.clone().normalize() });
      count++;
    }
    return count;
  }

  private aimedKite(origin: Vector3, dir: Vector3): PracticeKite | null {
    let aimed: PracticeKite | null = null;
    let first = Infinity;
    kiteEnd.copy(origin).addScaledVector(dir, PRACTICE_KITE_RANGE);
    for (const kite of this.practiceKites) {
      if (!kite.alive) continue;
      practiceKitePosition(kite, this.kiteTime, kiteStart);
      const at = movingSphereEntry(origin, kiteEnd, kiteStart, kiteStart, PRACTICE_KITE_RADIUS);
      if (at < 0 || at >= first || !this.sim.world.lineOfSight(origin, kiteStart)) continue;
      aimed = kite;
      first = at;
    }
    if (!aimed) return null;
    const reach = first * PRACTICE_KITE_RANGE;
    if (this.sim.world.raycast(origin, dir, reach) >= 0 || this.sim.rayEnemies(origin, dir, reach, 0)) return null;
    return aimed;
  }

  private dive(p: Proj, forced: boolean): boolean {
    const kite = p.practiceKite;
    const canDiveAtKite = !!kite?.alive &&
      this.sim.world.lineOfSight(p.pos, practiceKitePosition(kite, this.kiteTime, kiteStart));
    const t = canDiveAtKite ? null : this.sim.nearest(p.pos, 40);
    if (!t && !canDiveAtKite && !forced) return false;
    p.fx.phase = 1;
    p.diveAt = p.age;
    p.target = t;
    if (!canDiveAtKite) p.practiceKite = null;
    if (!t && !canDiveAtKite && forced) {
      // nothing to hunt: fly off along its heading and fade
      p.life = p.age + 1.5;
    }
    return true;
  }

  // ───────────────────────── enemies ─────────────────────────

  fireAttack(m: Mob, atk: AttackDef): void {
    const sim = this.sim;
    const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
    tmpA.set(m.pos.x + fx * m.radius, m.pos.y + m.height * 0.7, m.pos.z + fz * m.radius);
    const kind = atk.projectile ?? 'enemyShot';
    const n = Math.max(1, atk.hits);
    for (let i = 0; i < n; i++) {
      const p = this.spawn(kind, false, m, tmpA);
      p.raw = sim.enemyRaw(m, atk.dmg);
      p.knock = atk.knock;
      p.lift = atk.lift;
      p.hitKind = atk.hitKind;
      p.heavy = atk.heavy;
      p.airOk = atk.airOk;
      p.aoe = atk.aoe;
      p.speed = atk.speed;
      if (kind === 'enemyBomb') {
        let tx = m.lock.x, tz = m.lock.z;
        if (i > 0) {
          const side = i % 2 === 0 ? -1 : 1;
          tx += fz * side * 3.5 + fx * 1.8;
          tz -= fx * side * 3.5 - fz * 1.8;
        }
        const ty = sim.world.groundY(tx, tz, m.lock.y + 2, 8) ?? m.lock.y - 1;
        const dx = tx - tmpA.x, dy = ty - tmpA.y, dz = tz - tmpA.z;
        const T = clamp(Math.hypot(dx, dz) / 10, 0.8, 1.6);
        p.vel.set(dx / T, (dy - 0.5 * BOMB_G * T * T) / T, dz / T);
        p.gravity = BOMB_G;
        p.fuse = Infinity;
        p.life = T + 2;
        p.radius = 0.3;
      } else if (m.kind === 'vane' && kind === 'lightning') {
        // paper-hawk volley: fan out, rise, then home on the player
        const off = (i - (n - 1) / 2) * 0.7;
        const c = Math.cos(off), s = Math.sin(off);
        const hx = fx * c + fz * s, hz = -fx * s + fz * c;
        p.vel.set(hx * 6, 7, hz * 6);
        p.fx.hawk = 1;
        p.life = 5;
        p.radius = 0.4;
      } else {
        tmpDir.copy(m.lock).sub(tmpA);
        const d = tmpDir.length() || 1;
        tmpDir.divideScalar(d);
        if (atk.spread) {
          const angle = (i - (n - 1) / 2) * atk.spread;
          const c = Math.cos(angle), s = Math.sin(angle);
          const { x, z } = tmpDir;
          tmpDir.set(x * c + z * s, tmpDir.y, z * c - x * s);
        }
        p.vel.copy(tmpDir).multiplyScalar(atk.speed);
        p.life = (atk.range * 1.6) / atk.speed + 0.5;
        p.radius = kind === 'enemyPuff' ? 0.5 : kind === 'lightning' ? 0.3 : 0.15;
      }
      this.announce(p);
    }
  }

  // ───────────────────────── simulation ─────────────────────────

  update(dt: number): void {
    const sim = this.sim;
    const kiteFrameStart = this.kiteTime;
    this.kiteTime += dt;
    const list = this.active;
    const n = list.length;
    for (let i = 0; i < n; i++) {
      const p = list[i];
      if (!p.alive || (!p.fromPlayer && p.startedAt === sim.time)) continue;
      p.age += dt;
      p.prev.copy(p.pos);
      this.steer(p, dt);
      if (!p.alive) continue;
      if (!p.resting) {
        p.vel.y += p.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
      }
      if (p.kind === 'enemyBomb' && p.age >= p.fuse) {
        this.explode(p);
        continue;
      }
      if (p.age >= p.life || p.pos.y < sim.world.cloudY) {
        this.kill(p);
        continue;
      }
      if (p.kind === 'hawk' && p.fx.phase === 0) continue; // circling: no collisions
      this.collide(p, kiteFrameStart);
    }
    // compact
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.alive) list[w++] = p;
      else this.pool.push(p);
    }
    list.length = w;
  }

  private steer(p: Proj, dt: number): void {
    const sim = this.sim;
    if (p.kind === 'hawk') {
      if (p.fx.phase === 0) {
        p.fx.angle += 2.6 * dt;
        const tx = p.anchor.x + Math.cos(p.fx.angle) * 2.5;
        const ty = p.anchor.y + Math.sin(p.age * 3) * 0.3;
        const tz = p.anchor.z + Math.sin(p.fx.angle) * 2.5;
        tmpDir.set((tx - p.pos.x) * 6, (ty - p.pos.y) * 6, (tz - p.pos.z) * 6);
        if (tmpDir.lengthSq() > 16 * 16) tmpDir.setLength(16);
        p.vel.lerp(tmpDir, Math.min(1, 8 * dt));
        if (p.age >= HAWK_CIRCLE_T && !this.dive(p, false) && p.age > 6) this.kill(p);
        return;
      }
      let t = p.target;
      if ((t && !sim.targetable(t)) || (p.practiceKite && !p.practiceKite.alive)) {
        p.practiceKite = null;
        t = p.target = sim.nearest(p.pos, 25);
      }
      const kite = p.practiceKite;
      const aim = t ? sim.aimPoint(t, p.pos, tmpA) : kite?.alive ? practiceKitePosition(kite, this.kiteTime, tmpA) : null;
      if (aim) {
        tmpDir.copy(aim).sub(p.pos);
        const d = tmpDir.length();
        if (d > 1e-3) {
          tmpDir.multiplyScalar(p.speed / d);
          p.vel.lerp(tmpDir, Math.min(1, 7 * dt));
        }
      } else if (p.vel.lengthSq() < 1) {
        p.vel.set(0, -4, 0);
      }
      return;
    }
    if (p.fx.hawk === 1 && p.age > 0.5 && p.age < 3) {
      const pl = sim.player;
      tmpDir.set(pl.pos.x - p.pos.x, pl.pos.y + pl.height * 0.55 - p.pos.y, pl.pos.z - p.pos.z);
      const d = tmpDir.length();
      if (d > 1e-3) {
        tmpDir.multiplyScalar(p.speed / d);
        p.vel.lerp(tmpDir, Math.min(1, 1.8 * dt));
      }
    }
  }

  private collide(p: Proj, kiteFrameStart: number): void {
    const sim = this.sim;
    const ax = p.prev.x, ay = p.prev.y, az = p.prev.z;
    const bx = p.pos.x, by = p.pos.y, bz = p.pos.z;
    tmpDir.set(bx - ax, by - ay, bz - az);
    const len = tmpDir.length();
    if (len < 1e-6) return;
    tmpDir.divideScalar(len);
    // world
    let bestT = Infinity;
    const wt = sim.world.raycast(p.prev, tmpDir, len, tmpHit, tmpN);
    if (wt >= 0) bestT = wt;
    // targets
    let hitMob: Mob | null = null;
    let hitKite: PracticeKite | null = null;
    let lockIdx = -1;
    let hitPlayer = false;
    const kiteShot = p.kind === 'bolt' || p.kind === 'spark' || p.kind === 'hawk' ? p.kind : null;
    if (p.fromPlayer) {
      for (const m of sim.mobs) {
        if (!sim.targetable(m)) continue;
        if (m.kind === 'zephra') {
          if (p.kind === 'enemyPuff') continue;
          for (let i = 0; i < m.boss!.locks.length; i++) {
            if (m.boss!.locks[i] <= 0) continue;
            zephraLockPos(m, i, tmpA);
            const d2 = pointSegDistSq(tmpA.x, tmpA.y, tmpA.z, ax, ay, az, bx, by, bz);
            const rr = ZEPHRA_LOCK_R + p.radius;
            if (d2 <= rr * rr && segOut.s * len < bestT) {
              bestT = segOut.s * len;
              hitMob = m;
              lockIdx = i;
            }
          }
          continue;
        }
        const r = m.radius;
        const d2 = segSegDistSq(ax, ay, az, bx, by, bz, m.pos.x, m.pos.y + r, m.pos.z, m.pos.x, m.pos.y + Math.max(r, m.height - r), m.pos.z);
        const rr = r + p.radius;
        if (d2 <= rr * rr && segOut.s * len < bestT) {
          bestT = segOut.s * len;
          hitMob = m;
          lockIdx = -1;
        }
      }
      if (kiteShot) {
        const reach = len + PRACTICE_KITE_RADIUS + 3; // the kite bobs less than 3 metres from its base
        for (const kite of this.practiceKites) {
          if (!kite.alive || p.prev.distanceToSquared(kite.base) > reach * reach) continue;
          practiceKitePosition(kite, kiteFrameStart, kiteStart);
          practiceKitePosition(kite, this.kiteTime, kiteEnd);
          const s = movingSphereEntry(p.prev, p.pos, kiteStart, kiteEnd, PRACTICE_KITE_RADIUS);
          if (s < 0 || s * len >= bestT) continue;
          kiteAtContact.copy(kiteStart).lerp(kiteEnd, s);
          if (sim.player.pos.distanceToSquared(kiteAtContact) > PRACTICE_KITE_RANGE ** 2 ||
              !sim.world.lineOfSight(p.prev, kiteAtContact)) continue;
          bestT = s * len;
          hitKite = kite;
          hitMob = null;
          kiteHitPos.copy(kiteAtContact);
        }
      }
    } else if (p.kind !== 'enemyBomb' && sim.playerTargetable() && (p.airOk || !sim.playerAir()) && !sim.player.invulnerable) {
      const s = sim.segHitsPlayer(ax, ay, az, bx, by, bz, p.radius);
      if (s >= 0 && s * len <= bestT) {
        bestT = s * len;
        hitPlayer = true;
      }
    }
    if (bestT === Infinity) return;
    tmpHit.set(ax + tmpDir.x * bestT, ay + tmpDir.y * bestT, az + tmpDir.z * bestT);
    if (hitKite && kiteShot) {
      p.pos.copy(tmpHit);
      hitKite.alive = false;
      hitKite.impact = { pos: kiteHitPos.clone(), dir: tmpDir.clone(), kind: kiteShot, charge: p.charge };
      this.kill(p);
      return;
    }
    if (hitMob) {
      this.hitEnemy(p, hitMob, lockIdx);
      return;
    }
    if (hitPlayer) {
      p.pos.copy(tmpHit);
      const vl = Math.hypot(p.vel.x, p.vel.z) || 1;
      const kx = p.vel.x / vl, kz = p.vel.z / vl;
      if (sim.hitPlayer(p.owner, p.raw, kx * p.knock, p.lift, kz * p.knock, p.hitKind, p.heavy, p.airOk)) {
        bus.emit('projectileHit', { p, pos: tmpHit.clone(), normal: new Vector3(-kx, 0, -kz), enemy: null, hitPlayer: true });
        this.kill(p);
      }
      return;
    }
    // world hit (tmpN holds the normal)
    if (p.kind === 'enemyBomb') {
      p.pos.copy(tmpHit).addScaledVector(tmpN, 0.05);
      if (tmpN.y > 0.45) {
        p.vel.set(0, 0, 0);
        p.resting = true;
        p.fuse = p.age + KEG_FUSE;
        p.life = p.fuse + 0.1;
        p.fx.armed = 1;
        sim.telegraph(p.owner, 'circle', p.pos.x, p.pos.y, p.pos.z, p.aoe, KEG_FUSE);
        bus.emit('projectileArmed', { p, pos: p.pos.clone(), duration: KEG_FUSE });
      } else {
        const vn = p.vel.dot(tmpN);
        p.vel.addScaledVector(tmpN, (p.bounced ? -1 : -1.4) * vn);
        p.bounced = true;
      }
      return;
    }
    p.pos.copy(tmpHit);
    bus.emit('projectileHit', { p, pos: tmpHit.clone(), normal: tmpN.clone(), enemy: null, hitPlayer: false });
    this.kill(p);
  }

  private hitEnemy(p: Proj, m: Mob, lockIdx: number): void {
    const sim = this.sim;
    p.pos.copy(tmpHit);
    let dx = p.vel.x, dz = p.vel.z;
    const dl = Math.hypot(dx, dz);
    if (dl > 1e-4) { dx /= dl; dz /= dl; } else { dx = 0; dz = 1; }
    let lock: ReturnType<typeof damageLock> | undefined;
    if (lockIdx >= 0) {
      const hs = sim.playerHitSpec(m, p.mul, p.basePower, p);
      lock = damageLock(sim, m, lockIdx, hs.amount, hs.crit, tmpHit, dx, dz, p.kind);
    } else {
      this.applyPlayerShot(p, m, p.mul, p.knock, p.lift, dx, dz, p.big);
      if (p.splash > 0) {
        const mobs = sim.mobs;
        const n = mobs.length;
        for (let j = 0; j < n; j++) {
          const o = mobs[j];
          if (o === m || !sim.targetable(o) || o.kind === 'zephra') continue;
          const ox = o.pos.x - tmpHit.x, oz = o.pos.z - tmpHit.z;
          const oy = o.pos.y + o.height * 0.5 - tmpHit.y;
          if (ox * ox + oy * oy + oz * oz > p.splash * p.splash) continue;
          const ol = Math.hypot(ox, oz) || 1;
          this.applyPlayerShot(p, o, p.mul * 0.5, p.knock * 0.6, p.lift * 0.5, ox / ol, oz / ol, false);
        }
      }
    }
    bus.emit('projectileHit', { p, pos: tmpHit.clone(), normal: new Vector3(-dx, 0, -dz), enemy: m, hitPlayer: false, lock });
    this.kill(p);
  }

  private applyPlayerShot(p: Proj, m: Mob, mul: number, knock: number, lift: number, dx: number, dz: number, big: boolean): void {
    const sim = this.sim;
    const reversed = p.kind === 'enemyPuff';
    const hs = reversed ? sim.playerHitSpec(m, mul, sim.stats.meleePower) : sim.playerHitSpec(m, mul, p.basePower, p);
    hs.dx = dx;
    hs.dz = dz;
    hs.knock = knock;
    hs.lift = lift;
    hs.big = big;
    hs.stagger = big ? 0.6 : 0;
    hs.tag = reversed ? 'puff_reversal' : p.kind;
    hs.poise = p.poise;
    hs.px = tmpHit.x;
    hs.py = tmpHit.y;
    hs.pz = tmpHit.z;
    const killed = sim.damageEnemy(m, hs);
    if (reversed && !killed && m.kind === 'wisp') sim.dropToOpening(m, 1.55, true);
  }

  private explode(p: Proj): void {
    const sim = this.sim;
    const pl = sim.player;
    const dx = pl.pos.x - p.pos.x, dz = pl.pos.z - p.pos.z;
    const d = Math.hypot(dx, dz);
    const dy = pl.pos.y - p.pos.y;
    let hitP = false;
    if (d <= p.aoe + pl.radius && dy > -2 && dy < 3) {
      const nx = d > 1e-3 ? dx / d : 0, nz = d > 1e-3 ? dz / d : 1;
      hitP = sim.hitPlayer(p.owner, p.raw, nx * p.knock, p.lift, nz * p.knock, 'blast', p.heavy, false);
    }
    // friendly fire: bombs shove other enemies too
    const mobs = sim.mobs;
    const n = mobs.length;
    for (let j = 0; j < n; j++) {
      const o = mobs[j];
      if (o === p.owner || !sim.targetable(o) || o.boss) continue;
      const ox = o.pos.x - p.pos.x, oz = o.pos.z - p.pos.z;
      const od = Math.hypot(ox, oz);
      if (od > p.aoe || Math.abs(o.pos.y - p.pos.y) > 3) continue;
      const hs = sim.hs;
      hs.amount = o.maxHp * 0.1;
      hs.crit = false;
      hs.dx = od > 1e-3 ? ox / od : 0;
      hs.dz = od > 1e-3 ? oz / od : 1;
      hs.knock = p.knock * 0.6;
      hs.lift = p.lift * 0.5;
      hs.stagger = 0.3;
      hs.big = false;
      hs.tag = 'bomb';
      hs.fromPlayer = false;
      hs.poise = 0;
      hs.px = o.pos.x;
      hs.py = o.pos.y + o.height * 0.5;
      hs.pz = o.pos.z;
      sim.damageEnemy(o, hs);
    }
    bus.emit('projectileHit', { p, pos: p.pos.clone(), normal: new Vector3(0, 1, 0), enemy: null, hitPlayer: hitP });
    this.kill(p);
  }
}
