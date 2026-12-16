/**
 * Attack execution shared by normal enemies and bosses: windup start
 * (telegraphs), windup tracking, active frames per shape, and the switch to
 * recover. Callers own what happens after recover.
 */
import { Vector3 } from 'three';
import type { AttackDef } from '../data/enemies';
import { GRAVITY, clamp, pointSegDistSq, turnToward, wrapAngle, yawOf } from './math';
import type { Sim } from './sim';
import type { Mob } from './types';

const tmpV = new Vector3();
const tmpDir = new Vector3();

const DEG = Math.PI / 180;
export const MIN_WINDUP = 0.5;

/** Shapes whose direction / spot is fixed when the windup starts (telegraph must be honest). */
function locksAtWindup(a: AttackDef): boolean {
  switch (a.shape) {
    case 'circle':
      return a.offset > 0;
    case 'arc':
    case 'charge':
    case 'dash':
    case 'swoop':
    case 'dart':
    case 'hop':
    case 'sweep':
    case 'tip':
    case 'leap':
    case 'beam':
    case 'strike':
    case 'wave':
    case 'rain':
      return true;
    default:
      return false;
  }
}

function faceInstant(sim: Sim, m: Mob): void {
  const p = sim.player.pos;
  const dx = p.x - m.pos.x, dz = p.z - m.pos.z;
  if (dx * dx + dz * dz > 1e-6) m.yaw = yawOf(dx, dz);
}

export function facePlayer(sim: Sim, m: Mob, dt: number, rateMul = 1): void {
  const p = sim.player.pos;
  const dx = p.x - m.pos.x, dz = p.z - m.pos.z;
  if (dx * dx + dz * dz > 1e-6) m.yaw = turnToward(m.yaw, yawOf(dx, dz), m.def.turnRate * rateMul * dt);
}

function chest(sim: Sim, out: Vector3): Vector3 {
  const p = sim.player;
  return out.set(p.pos.x, p.pos.y + p.height * 0.55, p.pos.z);
}

function arenaR(m: Mob): number {
  return m.fx.arenaR || m.boss?.r || 14;
}

/** Start a damaging attack, including its tell, when a shared threat slot is free. */
export function beginWindup(sim: Sim, m: Mob, atk: AttackDef): boolean {
  if (!sim.commitAttack(m, atk.id)) return false;
  if (m.boss) m.boss.seq++;
  m.atk = atk;
  m.hitMask = 0;
  const idx = m.def.attacks.indexOf(atk);
  if (idx >= 0) m.cd[idx] = sim.time + atk.cooldown * (0.85 + 0.3 * sim.rng());
  sim.setState(m, 'windup', Math.max(MIN_WINDUP, atk.windup * m.tempo), atk.id);
  m.fx.aim = 0;
  if (locksAtWindup(atk)) faceInstant(sim, m);
  if (atk.id === 'puff') m.vel.set(0, 0, 0);
  chest(sim, m.lock);
  windupStart(sim, m, atk);
  sim.emitAttack(m, 'windup');
  return true;
}

function windupStart(sim: Sim, m: Mob, atk: AttackDef): void {
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  const T = m.stateDur;
  const p = sim.player.pos;
  switch (atk.shape) {
    case 'dash':
    case 'charge':
      m.lock.set(fx, 0, fz);
      m.chargeDistance = Math.min(Math.hypot(p.x - m.pos.x, p.z - m.pos.z) + atk.offset, 24);
      sim.telegraph(m, 'line', m.pos.x, m.pos.y, m.pos.z, m.radius + atk.reach, T, m.lock, m.chargeDistance);
      break;
    case 'circle': {
      const cx = m.pos.x + fx * atk.offset, cz = m.pos.z + fz * atk.offset;
      sim.telegraph(m, 'circle', cx, m.pos.y, cz, atk.aoe, T);
      if (atk.ring) sim.telegraph(m, 'ring', cx, m.pos.y, cz, ringMax(m, atk), T);
      if (atk.line) {
        tmpDir.set(fx, 0, fz);
        sim.telegraph(m, 'line', cx, m.pos.y, cz, atk.line.width * 0.5, T, tmpDir, atk.line.length);
      }
      break;
    }
    case 'sweep':
      tmpDir.set(fx, 0, fz);
      sim.telegraph(m, 'arc', m.pos.x, m.pos.y, m.pos.z, atk.reach, T, tmpDir, undefined, atk.arcDeg);
      break;
    case 'tip':
      m.lock.set(fx, 0, fz);
      sim.telegraph(m, 'line', m.pos.x, m.pos.y, m.pos.z, atk.aoe * 0.5, T, m.lock, atk.reach);
      break;
    case 'leap': {
      m.aux.copy(m.pos);
      let tx = p.x, tz = p.z;
      if (m.boss) {
        const b = m.boss;
        const R = arenaR(m) - m.radius;
        const dx = tx - b.c.x, dz = tz - b.c.z;
        const d = Math.hypot(dx, dz);
        if (d > R) { tx = b.c.x + (dx / d) * R; tz = b.c.z + (dz / d) * R; }
      }
      const gy = sim.world.groundY(tx, tz, Math.max(p.y, m.pos.y) + 2, 12) ?? m.pos.y;
      m.lock.set(tx, gy, tz);
      sim.telegraph(m, 'circle', tx, gy, tz, atk.aoe, T + atk.active * m.tempo);
      break;
    }
    case 'wave': {
      const floor = sim.world.groundY(m.pos.x, m.pos.z, m.pos.y + 2, 20) ?? m.pos.y;
      m.lock.set(m.pos.x, floor, m.pos.z);
      sim.telegraph(m, 'ring', m.lock.x, m.lock.y, m.lock.z, waveMax(m, atk), T);
      break;
    }
    case 'beam': {
      // a line through the player, across the arena, perpendicular to the head's radial
      const b = m.boss;
      const cx = b ? b.c.x : m.pos.x, cz = b ? b.c.z : m.pos.z;
      let rx = cx - m.pos.x, rz = cz - m.pos.z;
      const rl = Math.hypot(rx, rz) || 1;
      rx /= rl;
      rz /= rl;
      const half = arenaR(m) * 1.2;
      const gy = b ? b.c.y : p.y;
      m.aux.set(p.x - rz * half, gy, p.z + rx * half);
      m.aux2.set(p.x + rz * half, gy, p.z - rx * half);
      tmpDir.copy(m.aux2).sub(m.aux).normalize();
      sim.telegraph(m, 'line', m.aux.x, gy, m.aux.z, atk.aoe, T, tmpDir, half * 2);
      break;
    }
    case 'strike': {
      const b = m.boss;
      const cx = b ? b.c.x : m.pos.x, cz = b ? b.c.z : m.pos.z;
      let dx = p.x - cx, dz = p.z - cz;
      const d = Math.hypot(dx, dz) || 1;
      dx /= d;
      dz /= d;
      const R = arenaR(m) - 1.5;
      const x = cx + dx * R, z = cz + dz * R;
      const y = sim.world.groundY(x, z, (b ? b.c.y : p.y) + 4, 12) ?? (b ? b.c.y : p.y);
      m.lock.set(x, y, z);
      sim.telegraph(m, 'circle', x, y, z, atk.aoe, T + 0.05);
      break;
    }
    default:
      break;
  }
}

function ringMax(m: Mob, atk: AttackDef): number {
  const r = atk.ring!;
  return m.boss ? Math.max(r.maxR, m.boss.r + 2) : r.maxR;
}

function waveMax(m: Mob, atk: AttackDef): number {
  return m.boss ? arenaR(m) * 2 : atk.reach;
}

function strike(sim: Sim, m: Mob, atk: AttackDef, x: number, y: number, z: number, delay: number): void {
  const h = sim.addHazard('strike', m, x, y, z);
  h.r = h.maxR = atk.aoe;
  h.delay = delay;
  h.raw = sim.enemyRaw(m, atk.dmg);
  h.knock = atk.knock;
  h.lift = atk.lift;
  h.heavy = atk.heavy;
  h.hitKind = atk.hitKind;
}

/** Per-frame windup: tracking and tells. Switches to active at the end. */
export function windupStep(sim: Sim, m: Mob, dt: number): void {
  const atk = m.atk!;
  if (!locksAtWindup(atk)) facePlayer(sim, m, dt, m.boss ? 2 : 1);
  if (atk.shape === 'projectile') {
    const u = m.stateDur > 0 ? m.stateTime / m.stateDur : 1;
    if (atk.telegraph === 'aim') m.fx.aim = clamp(u, 0, 1);
    // Puffs commit earlier so a new player can sidestep while they inflate.
    if (u < (atk.id === 'puff' ? 0.55 : 0.7)) chest(sim, m.lock);
    if (atk.telegraph === 'aim') {
      // where the sight line ends, for the view
      m.fx.ax = m.lock.x;
      m.fx.ay = m.lock.y;
      m.fx.az = m.lock.z;
    }
  }
  if (m.stateTime >= m.stateDur) beginActive(sim, m);
}

export function beginActive(sim: Sim, m: Mob): void {
  const atk = m.atk!;
  sim.setState(m, 'attack', atk.active * m.tempo, atk.id);
  m.hitMask = 0;
  m.fx.aim = 0;
  const p = sim.player.pos;
  switch (atk.shape) {
    case 'dash':
    case 'charge':
      m.stateDur = m.chargeDistance / atk.speed;
      m.committed = true;
      if (atk.shape === 'dash') m.fx.dash = 1;
      break;
    case 'swoop':
    case 'dart': {
      if (atk.aftershock) diveAftershock(sim, m, atk);
      tmpV.copy(m.lock).sub(m.pos);
      const d = tmpV.length();
      if (d > 1e-3) m.lock.copy(tmpV).divideScalar(d);
      else m.lock.set(0, -1, 0);
      m.yaw = yawOf(m.lock.x, m.lock.z);
      if (atk.shape === 'swoop') m.stateDur = (d + atk.offset) / atk.speed;
      m.kinematic = true;
      break;
    }
    case 'hop': {
      let dx = m.lock.x - m.pos.x, dz = m.lock.z - m.pos.z;
      const d = Math.hypot(dx, dz);
      const hopD = Math.min(d, atk.range);
      if (d > 1e-3) { dx /= d; dz /= d; }
      const tx = m.pos.x + dx * hopD, tz = m.pos.z + dz * hopD;
      const gy = sim.world.groundY(tx, tz, m.pos.y + 2, 4);
      if (gy === null || !m.grounded) {
        endActive(sim, m);
        return;
      }
      const T = 0.55;
      m.grounded = false;
      m.vel.set((dx * hopD) / T, (gy - m.pos.y) / T - 0.5 * GRAVITY * T, (dz * hopD) / T);
      m.leftGroundY = m.pos.y;
      m.airPeakY = m.pos.y;
      break;
    }
    case 'projectile':
      sim.proj.fireAttack(m, atk);
      sim.finishAttack(m);
      break;
    case 'wave': {
      const h = sim.addHazard('gust', m, m.lock.x, m.lock.y, m.lock.z);
      h.maxR = waveMax(m, atk);
      h.speed = atk.speed;
      h.width = atk.aoe;
      h.tall = atk.airOk;
      if (m.boss) h.kc.copy(m.boss.c);
      h.raw = sim.enemyRaw(m, atk.dmg);
      h.knock = atk.knock;
      h.lift = atk.lift;
      h.heavy = atk.heavy;
      h.hitKind = atk.hitKind;
      sim.finishAttack(m);
      break;
    }
    case 'strike':
      strike(sim, m, atk, m.lock.x, m.lock.y, m.lock.z, 0.05);
      sim.finishAttack(m);
      break;
    case 'rain': {
      const b = m.boss;
      const cx = b ? b.c.x : p.x, cy = b ? b.c.y : p.y, cz = b ? b.c.z : p.z;
      const R = arenaR(m) - 1;
      for (let i = 0; i < atk.hits; i++) {
        let x = p.x, z = p.z;
        if (i > 0) {
          const a = sim.rng() * Math.PI * 2, r = Math.sqrt(sim.rng()) * R;
          x = cx + Math.cos(a) * r;
          z = cz + Math.sin(a) * r;
        }
        const y = sim.world.groundY(x, z, Math.max(cy, p.y) + 4, 14) ?? cy;
        strike(sim, m, atk, x, y, z, 1.4);
        sim.telegraph(m, 'circle', x, y, z, atk.aoe, 1.4);
      }
      sim.finishAttack(m);
      break;
    }
    case 'beam':
      m.fx.beam = 1;
      m.fx.bx = m.aux.x;
      m.fx.by = m.aux.y;
      m.fx.bz = m.aux.z;
      break;
    case 'leap':
      m.kinematic = true;
      break;
    case 'tip':
      m.fx.reach = 0;
      break;
    default:
      break;
  }
  sim.emitAttack(m, 'active');
}

/** Per-frame active frames. Moves to recover when done. */
export function activeStep(sim: Sim, m: Mob, dt: number): void {
  const atk = m.atk!;
  const t = m.stateTime;
  const dur = m.stateDur;
  const fx = Math.sin(m.yaw), fz = Math.cos(m.yaw);
  switch (atk.shape) {
    case 'arc': {
      if (atk.speed > 0 && !m.flying) m.mv.set(fx * atk.speed, 0, fz * atk.speed);
      while (m.hitMask < atk.hits && t >= (m.hitMask * dur) / atk.hits) {
        const last = m.hitMask === atk.hits - 1 && atk.hits > 1;
        hitArc(sim, m, atk, last ? 1.6 : 1);
        m.hitMask++;
      }
      break;
    }
    case 'circle': {
      while (m.hitMask < atk.hits && t >= (m.hitMask * dur) / atk.hits) {
        const cx = m.pos.x + fx * atk.offset, cz = m.pos.z + fz * atk.offset;
        hitCircle(sim, m, atk, cx, m.pos.y, cz, atk.aoe);
        if (m.hitMask === 0) spawnShockwaves(sim, m, atk, cx, m.pos.y, cz, fx, fz);
        m.hitMask++;
      }
      break;
    }
    case 'dash':
    case 'charge': {
      m.mv.set(m.lock.x * atk.speed, 0, m.lock.z * atk.speed);
      if (!(m.hitMask & 1) && contact(sim, m, atk, m.lock.x, m.lock.z)) m.hitMask |= 1;
      if (m.wallHit && m.grounded && atk.shape === 'charge') {
        // bonk: stunned by a wall
        m.committed = false;
        m.mv.set(0, 0, 0);
        m.atk = null;
        sim.setState(m, 'stagger', 1.2, 'bonk');
        return;
      }
      if (!m.grounded) return; // went over the edge: physics / airborne takes over
      break;
    }
    case 'swoop':
    case 'dart': {
      const sp = atk.speed;
      m.pos.x += m.lock.x * sp * dt;
      m.pos.y += m.lock.y * sp * dt;
      m.pos.z += m.lock.z * sp * dt;
      const g = sim.world.groundY(m.pos.x, m.pos.z, m.pos.y + 0.5, 2);
      if (g !== null && m.pos.y < g + 0.6) m.pos.y = g + 0.6;
      if (m.pos.y < sim.world.cloudY + 20) m.pos.y = sim.world.cloudY + 20;
      m.vel.set(m.lock.x * sp, m.lock.y * sp, m.lock.z * sp);
      if (!(m.hitMask & 1) && contact(sim, m, atk, m.lock.x, m.lock.z)) m.hitMask |= 1;
      break;
    }
    case 'hop':
      if (!(m.hitMask & 1) && !m.grounded) {
        const vl = Math.hypot(m.vel.x, m.vel.z) || 1;
        if (contact(sim, m, atk, m.vel.x / vl, m.vel.z / vl)) m.hitMask |= 1;
      }
      break;
    case 'sweep': {
      if (m.hitMask & 1) break;
      const arc = atk.arcDeg * DEG;
      const u0 = clamp((t - dt) / dur, 0, 1), u1 = clamp(t / dur, 0, 1);
      const prev = arc / 2 - u0 * arc, cur = arc / 2 - u1 * arc;
      const p = sim.player;
      const dx = p.pos.x - m.pos.x, dz = p.pos.z - m.pos.z;
      const d = Math.hypot(dx, dz);
      const dy = p.pos.y - m.pos.y;
      if (d - p.radius <= atk.reach && dy > -1.5 && dy < 3 && d > 1e-3) {
        const rel = wrapAngle(yawOf(dx, dz) - m.yaw);
        const pad = Math.atan2(p.radius + 0.4, d);
        if (rel <= prev + pad && rel >= cur - pad) {
          sim.hitPlayer(m, sim.enemyRaw(m, atk.dmg), (dx / d) * atk.knock, atk.lift, (dz / d) * atk.knock, atk.hitKind, atk.heavy, atk.airOk);
          m.hitMask |= 1;
        }
      }
      break;
    }
    case 'tip': {
      const L = atk.reach * Math.sin(Math.PI * clamp(t / dur, 0, 1));
      m.fx.reach = L;
      if (sim.catchGraskAnchor(m, L)) return;
      if (m.hitMask & 1) break;
      const p = sim.player;
      const dy = p.pos.y - m.pos.y;
      if (dy > -1.5 && dy < 2.5) {
        const d2 = pointSegDistSq(p.pos.x, 0, p.pos.z, m.pos.x, 0, m.pos.z, m.pos.x + fx * L, 0, m.pos.z + fz * L);
        const rr = atk.aoe * 0.5 + p.radius;
        if (d2 <= rr * rr) {
          sim.hitPlayer(m, sim.enemyRaw(m, atk.dmg), fx * atk.knock, atk.lift, fz * atk.knock, atk.hitKind, atk.heavy, atk.airOk);
          m.hitMask |= 1;
        }
      }
      break;
    }
    case 'leap': {
      const u = clamp(t / dur, 0, 1);
      m.pos.lerpVectors(m.aux, m.lock, u);
      m.pos.y += 20 * u * (1 - u);
      break;
    }
    case 'beam': {
      const u = clamp(t / dur, 0, 1);
      const qx = m.aux.x + (m.aux2.x - m.aux.x) * u;
      const qy = m.aux.y + (m.aux2.y - m.aux.y) * u;
      const qz = m.aux.z + (m.aux2.z - m.aux.z) * u;
      m.fx.bx = qx;
      m.fx.by = qy;
      m.fx.bz = qz;
      if (m.hitMask & 1) break;
      const previous = clamp((t - dt) / dur, 0, 1);
      const px = m.aux.x + (m.aux2.x - m.aux.x) * previous;
      const pz = m.aux.z + (m.aux2.z - m.aux.z) * previous;
      if (sim.segHitsPlayer(px, qy + 0.6, pz, qx, qy + 0.6, qz, atk.aoe) >= 0) {
        const dx = sim.player.pos.x - m.pos.x, dz = sim.player.pos.z - m.pos.z;
        const d = Math.hypot(dx, dz) || 1;
        sim.hitPlayer(m, sim.enemyRaw(m, atk.dmg), dx / d * atk.knock, atk.lift, dz / d * atk.knock, atk.hitKind, atk.heavy, atk.airOk);
        m.hitMask |= 1;
      }
      break;
    }
    default:
      break;
  }
  if (contactsResolved(m, atk)) sim.finishAttack(m);
  if (m.stateTime >= m.stateDur) endActive(sim, m);
}

/** Multi-hit attacks keep the slot until the last possible contact. */
function contactsResolved(m: Mob, atk: AttackDef): boolean {
  switch (atk.shape) {
    case 'arc':
    case 'circle':
      return m.hitMask >= atk.hits;
    case 'dash':
    case 'charge':
    case 'swoop':
    case 'dart':
    case 'hop':
    case 'sweep':
    case 'tip':
    case 'beam':
      return (m.hitMask & 1) !== 0;
    default:
      return false;
  }
}

export function endActive(sim: Sim, m: Mob): void {
  const atk = m.atk!;
  m.committed = false;
  m.fx.beam = 0;
  m.fx.reach = 0;
  m.fx.dash = 0;
  if (atk.shape === 'charge' || atk.shape === 'dash') {
    m.mv.set(0, 0, 0);
    m.kv.addScaledVector(m.lock, atk.speed * 0.27);
  } else if (atk.shape === 'swoop' || atk.shape === 'dart') {
    m.kinematic = false;
    m.vel.set(m.lock.x * atk.speed * 0.4, Math.abs(m.lock.y) * atk.speed * 0.3, m.lock.z * atk.speed * 0.4);
  } else if (atk.shape === 'leap') {
    m.kinematic = false;
    m.pos.copy(m.lock);
    m.grounded = true;
    hitCircle(sim, m, atk, m.lock.x, m.lock.y, m.lock.z, atk.aoe);
  }
  if (m.kind === 'zephra') m.kinematic = true;
  sim.setState(m, 'recover', atk.recover * m.tempo, atk.id);
  if (atk.groundRecover) sim.dropToOpening(m, atk.recover * m.tempo);
}

function diveAftershock(sim: Sim, m: Mob, atk: AttackDef): void {
  const charge = atk.aftershock!;
  const { x, y, z } = m.lock;
  const floor = sim.world.groundY(x, z, y + 2, 5);
  if (floor === null) return;
  strike(sim, m, {
    ...atk, aoe: charge.radius, dmg: charge.dmg, hitKind: 'blast', knock: atk.knock * 0.6, lift: atk.lift * 0.7,
  }, x, floor, z, charge.delay);
  sim.telegraph(m, 'circle', x, floor, z, charge.radius, charge.delay);
}

function spawnShockwaves(sim: Sim, m: Mob, atk: AttackDef, cx: number, cy: number, cz: number, fx: number, fz: number): void {
  if (atk.ring) {
    const h = sim.addHazard('ring', m, cx, cy, cz);
    h.maxR = ringMax(m, atk);
    h.speed = atk.ring.speed;
    h.width = atk.ring.width;
    h.r = atk.aoe * 0.5;
    h.raw = sim.enemyRaw(m, atk.dmg * atk.ring.dmg);
    h.knock = atk.knock * 0.7;
    h.lift = atk.lift * 0.6;
    h.heavy = atk.heavy;
    h.hitKind = 'blast';
  }
  if (atk.line) {
    lineShockwave(sim, m, atk, cx, cy, cz, fx, fz);
    const { echoAfter, length, speed, width } = atk.line;
    if (echoAfter !== undefined) {
      const x = cx + fx * length, z = cz + fz * length;
      const delay = length / speed + echoAfter;
      lineShockwave(sim, m, atk, x, cy, z, -fx, -fz).delay = delay;
      tmpDir.set(-fx, 0, -fz);
      sim.telegraph(m, 'line', x, cy, z, width * 0.5, delay, tmpDir, length);
    }
  }
}

function lineShockwave(sim: Sim, m: Mob, atk: AttackDef, x: number, y: number, z: number, fx: number, fz: number) {
  const line = atk.line!;
  const h = sim.addHazard('line', m, x, y, z);
  h.dir.set(fx, 0, fz);
  h.maxR = line.length;
  h.speed = line.speed;
  h.width = line.width;
  h.raw = sim.enemyRaw(m, atk.dmg * line.dmg);
  h.knock = atk.knock * 0.8;
  h.lift = atk.lift * 0.7;
  h.heavy = atk.heavy;
  h.hitKind = 'blast';
  return h;
}

function hitArc(sim: Sim, m: Mob, atk: AttackDef, knockMul: number): boolean {
  const p = sim.player;
  const dx = p.pos.x - m.pos.x, dz = p.pos.z - m.pos.z;
  const d = Math.hypot(dx, dz);
  if (d - p.radius > atk.reach) return false;
  const dy = p.pos.y - m.pos.y;
  if (dy > m.height + 0.5 || dy < -1.5) return false;
  let nx = Math.sin(m.yaw), nz = Math.cos(m.yaw);
  if (d > 1e-3) {
    if (atk.arcDeg < 360) {
      const rel = wrapAngle(yawOf(dx, dz) - m.yaw);
      if (Math.abs(rel) > (atk.arcDeg * DEG) / 2 + Math.atan2(p.radius, d)) return false;
    }
    nx = dx / d;
    nz = dz / d;
  }
  return sim.hitPlayer(m, sim.enemyRaw(m, atk.dmg), nx * atk.knock * knockMul, atk.lift * knockMul, nz * atk.knock * knockMul, atk.hitKind, atk.heavy, atk.airOk);
}

function hitCircle(sim: Sim, m: Mob, atk: AttackDef, cx: number, cy: number, cz: number, radius: number): boolean {
  const p = sim.player;
  const dx = p.pos.x - cx, dz = p.pos.z - cz;
  const d = Math.hypot(dx, dz);
  if (d - p.radius > radius) return false;
  const dy = p.pos.y - cy;
  if (dy > 3 || dy < -1.5) return false;
  const nx = d > 1e-3 ? dx / d : Math.sin(m.yaw), nz = d > 1e-3 ? dz / d : Math.cos(m.yaw);
  return sim.hitPlayer(m, sim.enemyRaw(m, atk.dmg), nx * atk.knock, atk.lift, nz * atk.knock, atk.hitKind, atk.heavy, atk.airOk);
}

/** Body contact (charges, swoops, darts, hops, dashes): knock along the motion. */
function contact(sim: Sim, m: Mob, atk: AttackDef, dirX: number, dirZ: number): boolean {
  const cy = m.pos.y + m.height * 0.5;
  const rr = m.radius + atk.reach + sim.player.radius;
  if (sim.playerAxisDistSq(m.pos.x, cy, m.pos.z) > rr * rr) return false;
  // deliver once even when dodged: the attack passes through
  sim.hitPlayer(m, sim.enemyRaw(m, atk.dmg), dirX * atk.knock, atk.lift, dirZ * atk.knock, atk.hitKind, atk.heavy, atk.airOk);
  return true;
}
