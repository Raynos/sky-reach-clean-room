/**
 * Normal enemy AI: one compact state machine, parameterised per archetype by
 * the def table (keep-range band, flyer hover, attacks) plus a few per-kind
 * movement rules. Writes desired velocity into `m.mv`; physics integrates.
 */
import { Vector3 } from 'three';
import { bus } from '../../core/events';
import type { AttackDef } from '../data/enemies';
import { activeStep, facePlayer, windupStep } from './attacks';
import { bossThink } from './bosses';
import { turnToward, yawOf } from './math';
import type { Sim } from './sim';
import type { Mob } from './types';

export function think(sim: Sim, m: Mob, dt: number): void {
  m.mv.set(0, 0, 0);
  if (m.state === 'dying' || m.state === 'dead' || m.removed) return;
  if (m.boss) {
    bossThink(sim, m, dt);
    return;
  }
  switch (m.state) {
    case 'spawn':
      spawnStep(sim, m);
      break;
    case 'idle':
    case 'wander':
      idleStep(sim, m, dt);
      break;
    case 'chase':
    case 'strafe':
      combatStep(sim, m, dt);
      break;
    case 'windup':
      windupStep(sim, m, dt);
      break;
    case 'attack':
      activeStep(sim, m, dt);
      break;
    case 'recover':
      if (m.landingOpening > 0) break;
      if (m.flying && !m.grounded) hoverInPlace(sim, m);
      if (m.stateTime >= m.stateDur && sim.time >= m.groundOpeningUntil) endRecover(sim, m);
      break;
    case 'stagger':
      if (m.stateTime >= m.stateDur && m.landingOpening === 0 && sim.time >= m.groundOpeningUntil) toCombat(sim, m);
      break;
    case 'airborne':
      if (m.tumble && m.stateTime >= m.stateDur && m.alive) {
        m.tumble = false;
        toCombat(sim, m);
      }
      break;
    case 'flee':
      fleeStep(sim, m, dt);
      break;
    default:
      break;
  }
}

function toCombat(sim: Sim, m: Mob): void {
  sim.setState(m, m.engaged ? 'chase' : 'idle', m.engaged ? 0 : 1);
}

function endRecover(sim: Sim, m: Mob): void {
  const atk = m.atk;
  m.atk = null;
  if (atk && m.kind === 'kiteRaider' && atk.id === 'combo') {
    sim.setState(m, 'flee', 0.45, 'backhop');
    return;
  }
  toCombat(sim, m);
}

// ───────────────────────── spawn ─────────────────────────

function spawnStep(sim: Sim, m: Mob): void {
  if (m.attackId === 'glide') {
    // quadratic bezier aux → aux2 → home
    const u = Math.min(1, m.stateTime / m.stateDur);
    const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
    const x = a * m.aux.x + b * m.aux2.x + c * m.home.x;
    const y = a * m.aux.y + b * m.aux2.y + c * m.home.y;
    const z = a * m.aux.z + b * m.aux2.z + c * m.home.z;
    const dx = x - m.pos.x, dz = z - m.pos.z;
    if (dx * dx + dz * dz > 1e-6) m.yaw = yawOf(dx, dz);
    m.pos.set(x, y, z);
    if (u >= 1) {
      m.kinematic = false;
      m.fx.kite = 0;
      const g = sim.world.groundY(m.pos.x, m.pos.z, m.pos.y + 1, 4);
      if (g !== null) {
        m.pos.y = g;
        m.grounded = true;
      } else {
        m.grounded = false;
        m.leftGroundY = m.pos.y;
        m.airPeakY = m.pos.y;
      }
      if (m.grounded) {
        sim.setState(m, 'recover', 0.7, 'glide');
        bus.emit('kiteRaiderLanded', { enemy: m, point: m.pos.clone() });
      } else toCombat(sim, m);
    }
    return;
  }
  if (m.flying) hoverInPlace(sim, m);
  if (m.stateTime >= m.stateDur) toCombat(sim, m);
}

// ───────────────────────── idle / wander ─────────────────────────

function idleStep(sim: Sim, m: Mob, dt: number): void {
  if (m.shoulderRestUntil > 0 && shoulderRest(sim, m, dt)) return;
  if (sim.time >= m.nextThink) {
    m.nextThink = sim.time + 0.25 + sim.rng() * 0.1;
    if (sim.held(m) || canAggro(sim, m)) {
      sim.engage(m);
      return;
    }
  }
  if (m.buried) return;
  const R = m.group ? m.group.g.radius : 6;
  const centre = m.group ? m.group.home : m.home;
  if (m.state === 'idle') {
    if (m.flying) hoverInPlace(sim, m);
    if (m.stateTime >= m.stateDur) {
      const a = sim.rng() * Math.PI * 2;
      const r = Math.sqrt(sim.rng()) * R * 0.8;
      m.lock.set(centre.x + Math.cos(a) * r, centre.y, centre.z + Math.sin(a) * r);
      sim.setState(m, 'wander');
    }
    return;
  }
  // wander
  const dx = m.lock.x - m.pos.x, dz = m.lock.z - m.pos.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.6 || m.edgeBlocked || m.stateTime > 8) {
    m.edgeBlocked = false;
    sim.setState(m, 'idle', 1.5 + sim.rng() * 3);
    return;
  }
  if (m.flying) flyToward(m, m.lock.x, centre.y + m.def.hover, m.lock.z, m.def.walkSpeed);
  else moveToward(m, dx / d, dz / d, m.def.walkSpeed, dt);
}

function shoulderRest(sim: Sim, m: Mob, dt: number): boolean {
  if (sim.time >= m.shoulderRestUntil || m.pos.distanceToSquared(sim.player.pos) > 19 ** 2) {
    sim.endShoulderRest(m);
    return false;
  }
  const offered = sim.shoulderApple;
  if (!m.shoulderApple && offered) {
    const distance = Math.hypot(offered.x - m.pos.x, offered.z - m.pos.z);
    if (distance >= 1.3 && distance <= 4 && Math.abs(offered.y - m.pos.y) < 1.2) {
      tmpEye.copy(m.pos).y += 0.85;
      tmpTgt.copy(offered).y += 0.72;
      if (sim.world.lineOfSight(tmpEye, tmpTgt)) m.shoulderApple = offered.clone();
    }
  }
  const apple = m.shoulderApple;
  if (!apple || !m.grounded) return true;
  const dx = apple.x - m.pos.x, dz = apple.z - m.pos.z;
  const distance = Math.hypot(dx, dz);
  if (distance > 0.9) {
    moveToward(m, dx / distance, dz / distance, Math.min(m.def.walkSpeed, (distance - 0.78) * 4), dt);
    m.fx.shoulderRest = 1;
  } else {
    m.yaw = turnToward(m.yaw, yawOf(dx, dz), m.def.turnRate * dt);
    m.fx.appleX = apple.x;
    m.fx.appleY = apple.y;
    m.fx.appleZ = apple.z;
    m.fx.shoulderRest = 2;
  }
  return true;
}

function canAggro(sim: Sim, m: Mob): boolean {
  if (!sim.playerTargetable() || !insideLocalLeash(sim, m, 0)) return false;
  const p = sim.player.pos;
  const range = m.def.aggroRange;
  const d2 = m.pos.distanceToSquared(p);
  if (d2 > range * range) return false;
  if (!m.flying && Math.abs(p.y - m.pos.y) > 10) return false;
  if (m.buried) return true;
  return seesPlayer(sim, m);
}

function seesPlayer(sim: Sim, m: Mob): boolean {
  const p = sim.player.pos;
  tmpEye.set(m.pos.x, m.pos.y + m.height * 0.78, m.pos.z);
  tmpTgt.set(p.x, p.y + sim.player.height * 0.55, p.z);
  return sim.world.lineOfSight(tmpEye, tmpTgt);
}

const tmpEye = new Vector3();
const tmpTgt = new Vector3();

function insideLocalLeash(sim: Sim, m: Mob, margin: number): boolean {
  const group = m.group;
  if (!group || group.g.leash === undefined) return true;
  const p = sim.player.pos, home = group.home;
  const x = p.x - home.x, z = p.z - home.z;
  return x * x + z * z <= (group.g.leash + margin) ** 2;
}

// ───────────────────────── combat ─────────────────────────

function combatStep(sim: Sim, m: Mob, dt: number): void {
  const p = sim.player.pos;
  if (!sim.playerTargetable()) {
    sim.disengage(m);
    sim.setState(m, 'flee', 0, 'home');
    return;
  }
  const dx = p.x - m.pos.x, dz = p.z - m.pos.z;
  const d = Math.hypot(dx, dz);
  const dy = p.y - m.pos.y;
  const homeD = Math.hypot(m.pos.x - m.home.x, m.pos.z - m.home.z);
  const lose = Math.max(m.def.aggroRange * 2.5, 45);
  // A flyer that the player knocked outward can wheel back without
  // healing. The player must still be fighting at the original perch.
  // A departure, a local patrol boundary or a death still ends the fight.
  const outside = homeD > m.leashR || d > lose;
  const defending = outside && m.flying && m.engaged &&
    p.distanceToSquared(m.home) <= m.def.aggroRange ** 2;
  if (((outside && !defending) || !insideLocalLeash(sim, m, 1.5)) && !sim.held(m)) {
    sim.disengage(m);
    sim.setState(m, 'flee', 0, 'home');
    return;
  }
  // attack?
  let waiting = false;
  if (sim.time >= m.nextThink) {
    m.nextThink = sim.time + 0.1;
    if (m.kind === 'gunner') m.hasFiringPosition = seesPlayer(sim, m) && reachableFiringGround(sim, m, d, dy);
    const atk = pickAttack(sim, m, d, dy);
    sim.requestAttack(m, atk);
    waiting = !!atk || anyInRange(sim, m, d, dy);
  } else {
    waiting = m.state === 'strafe';
  }
  if (m.flying) flyCombat(sim, m, d, dt, waiting);
  else groundCombat(sim, m, dx, dz, d, dt, waiting);
}

function attackReachable(sim: Sim, m: Mob, a: AttackDef, d: number, dy: number): boolean {
  if (d > a.range || d < a.minRange) return false;
  if (!a.airOk && sim.playerAir()) return false;
  if (a.shape === 'projectile') {
    if (m.kind === 'gunner' ? !m.hasFiringPosition : !seesPlayer(sim, m)) return false;
  }
  const melee = a.shape === 'arc' || a.shape === 'charge' || a.shape === 'dash' ||
    a.shape === 'hop' || a.shape === 'circle' || a.shape === 'sweep';
  if (melee && !m.flying && (dy > 2.5 || dy < -2.5)) return false;
  if (a.id === 'puff') {
    const ground = wispPerchY(sim, m.pos.x, m.pos.z);
    if (ground === null || m.pos.y - ground > 3.3) return false;
  }
  return true;
}

function pickAttack(sim: Sim, m: Mob, d: number, dy: number): AttackDef | null {
  const atks = m.def.attacks;
  for (let i = 0; i < atks.length; i++) {
    const a = atks[i];
    if (sim.time < m.cd[i]) continue;
    if (!attackReachable(sim, m, a, d, dy)) continue;
    return a;
  }
  return null;
}

function anyInRange(sim: Sim, m: Mob, d: number, dy: number): boolean {
  for (const a of m.def.attacks) if (attackReachable(sim, m, a, d + 2, dy)) return true;
  return false;
}

function meleeRange(m: Mob): number {
  let r = 2;
  for (const a of m.def.attacks) if (a.shape === 'arc' || a.shape === 'hop') r = Math.max(r, a.range);
  return r;
}

function groundCombat(sim: Sim, m: Mob, dx: number, dz: number, d: number, dt: number, waiting: boolean): void {
  const def = m.def;
  const nx = d > 1e-3 ? dx / d : 0, nz = d > 1e-3 ? dz / d : 1;
  const relocating = m.kind === 'gunner' && !m.hasFiringPosition;
  if (relocating && (m.edgeBlocked || m.wallHit) && sim.time >= m.relocateUntil) {
    m.relocateUntil = sim.time + 1.15;
    const y = m.pos.y;
    const x = m.pos.x - nz * m.strafeDir * 1.5;
    const z = m.pos.z + nx * m.strafeDir * 1.5;
    if (sim.world.groundY(x, z, y + 1.4, 3) === null) m.strafeDir = -m.strafeDir;
  }
  if (!relocating && (sim.time >= m.strafeFlipAt || m.edgeBlocked)) {
    m.strafeFlipAt = sim.time + 2 + sim.rng() * 2.5;
    m.strafeDir = -m.strafeDir;
    m.edgeBlocked = false;
  }
  if (relocating && sim.time < m.relocateUntil) {
    m.edgeBlocked = false;
    if (m.state !== 'strafe') sim.setState(m, 'strafe');
    const sp = def.runSpeed * m.strafeDir;
    m.mv.set(-nz * sp - nx * 0.3, 0, nx * sp - nz * 0.3);
    facePlayer(sim, m, dt);
    return;
  }
  let want: number; // desired distance
  if (relocating) want = 2.7;
  else if (def.keepMax > 0) want = d > def.keepMax ? def.keepMax - 1 : d < def.keepMin ? def.keepMin + 1 : d;
  else if (m.kind === 'goat' && sim.time >= m.cd[0]) want = 8; // line up a ram
  else want = waiting ? 4.5 + m.radius : meleeRange(m) * 0.8;
  const err = d - want;
  const strafing = Math.abs(err) < 0.8 && (waiting || def.keepMax > 0);
  if (strafing) {
    if (m.state !== 'strafe') sim.setState(m, 'strafe');
    const sp = def.walkSpeed * 0.8;
    const tx = -nz * m.strafeDir, tz = nx * m.strafeDir;
    m.mv.set(tx * sp + nx * err, 0, tz * sp + nz * err);
  } else if (err > 0) {
    if (m.state !== 'chase') sim.setState(m, 'chase');
    const sp = err > 3 ? def.runSpeed : def.walkSpeed;
    m.mv.set(nx * sp, 0, nz * sp);
  } else if (err < -0.8 && (def.keepMax > 0 || waiting)) {
    if (m.state !== 'strafe') sim.setState(m, 'strafe');
    const sp = def.walkSpeed;
    m.mv.set(-nx * sp, 0, -nz * sp);
  }
  facePlayer(sim, m, dt);
}

/** A gunner on a ledge seeks a position someone on foot can reach. */
function reachableFiringGround(sim: Sim, m: Mob, d: number, dy: number): boolean {
  if (sim.playerAir()) return true;
  if (Math.abs(dy) > 3) return false;
  const p = sim.player;
  if (m.platform && m.platform === p.platform) return true;
  const samples = Math.ceil(d / 2.4);
  let y = m.pos.y;
  for (let i = 1; i < samples; i++) {
    const u = i / samples;
    const x = m.pos.x + (p.pos.x - m.pos.x) * u;
    const z = m.pos.z + (p.pos.z - m.pos.z) * u;
    const ground = sim.world.groundY(x, z, y + 1.4, 3.2);
    if (ground === null) return false;
    y = ground;
  }
  return Math.abs(p.pos.y - y) < 2.6;
}

function flyCombat(sim: Sim, m: Mob, d: number, dt: number, waiting: boolean): void {
  const p = sim.player.pos;
  const def = m.def;
  let ox = m.pos.x - p.x, oz = m.pos.z - p.z;
  const ol = Math.hypot(ox, oz) || 1;
  ox /= ol;
  oz /= ol;
  let tx: number, ty: number, tz: number, sp: number;
  if (m.kind === 'gloomwing') {
    // erratic: re-pick a jitter point around the player every ~0.5 s
    if (sim.time >= m.strafeFlipAt) {
      m.strafeFlipAt = sim.time + 0.35 + sim.rng() * 0.45;
      const a = sim.rng() * Math.PI * 2;
      const r = def.keepMin + sim.rng() * (def.keepMax - def.keepMin);
      m.aux.set(Math.cos(a) * r, def.hover + (sim.rng() - 0.3) * 1.5, Math.sin(a) * r);
    }
    tx = p.x + m.aux.x;
    ty = p.y + m.aux.y;
    tz = p.z + m.aux.z;
    sp = def.runSpeed;
  } else if (m.kind === 'wisp') {
    const r = Math.min(def.keepMax, Math.max(def.keepMin, d));
    const a = Math.atan2(oz, ox);
    let found = false;
    tx = m.home.x;
    ty = m.home.y;
    tz = m.home.z;
    for (const bank of WISP_BANKS) {
      const angle = a + bank * m.strafeDir;
      const x = p.x + Math.cos(angle) * r, z = p.z + Math.sin(angle) * r;
      const ground = wispPerchY(sim, x, z);
      if (ground === null) continue;
      tx = x;
      ty = ground + def.hover;
      tz = z;
      found = true;
      break;
    }
    sp = found ? def.walkSpeed : def.runSpeed;
  } else {
    // skyray / stormcrow orbit
    const r = (def.keepMin + def.keepMax) * 0.5;
    const a = Math.atan2(oz, ox) + 0.6 * m.strafeDir;
    tx = p.x + Math.cos(a) * r;
    tz = p.z + Math.sin(a) * r;
    ty = p.y + def.hover;
    sp = def.runSpeed;
  }
  if (sim.time >= m.strafeFlipAt + 6) m.strafeFlipAt = sim.time;
  if (m.kind !== 'gloomwing' && sim.rng() < dt * 0.15) m.strafeDir = -m.strafeDir;
  const st = waiting || d < def.keepMax ? 'strafe' : 'chase';
  if (m.state !== st) sim.setState(m, st);
  flyToward(m, tx, ty, tz, sp);
  facePlayer(sim, m, dt, 1.5);
}

const WISP_BANKS = [0.22, -0.22, 0.75, -0.75, 1.4, -1.4, Math.PI];

function wispPerchY(sim: Sim, x: number, z: number): number | null {
  const y = sim.player.pos.y;
  const g = sim.world.groundY(x, z, y + 2, 4);
  if (g === null) return null;
  for (const [dx, dz] of WISP_FOOTING) {
    if (sim.world.groundY(x + dx, z + dz, g + 0.7, 1.6) === null) return null;
  }
  return g;
}

const WISP_FOOTING = [[0.65, 0], [-0.65, 0], [0, 0.65], [0, -0.65]];

// ───────────────────────── flee / home ─────────────────────────

function fleeStep(sim: Sim, m: Mob, dt: number): void {
  if (m.attackId === 'backhop') {
    const sp = 7 * (1 - m.stateTime / Math.max(0.01, m.stateDur));
    m.mv.set(-Math.sin(m.yaw) * sp, 0, -Math.cos(m.yaw) * sp);
    if (m.stateTime >= m.stateDur) toCombat(sim, m);
    return;
  }
  // return home, healing
  m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.25 * dt);
  const dx = m.home.x - m.pos.x, dz = m.home.z - m.pos.z;
  const d = Math.hypot(dx, dz);
  if (d < 1 || m.stateTime > 10 || (m.edgeBlocked && m.stateTime > 1)) {
    m.hp = m.maxHp;
    m.edgeBlocked = false;
    sim.setState(m, 'idle', 1 + sim.rng() * 2);
    return;
  }
  if (m.flying) flyToward(m, m.home.x, m.home.y, m.home.z, m.def.runSpeed);
  else moveToward(m, dx / d, dz / d, m.def.runSpeed, dt);
}

// ───────────────────────── movement helpers ─────────────────────────

function moveToward(m: Mob, nx: number, nz: number, speed: number, dt: number): void {
  m.mv.set(nx * speed, 0, nz * speed);
  m.yaw = turnToward(m.yaw, yawOf(nx, nz), m.def.turnRate * dt * 2);
}

function flyToward(m: Mob, tx: number, ty: number, tz: number, speed: number): void {
  const dx = tx - m.pos.x, dy = ty - m.pos.y, dz = tz - m.pos.z;
  const d = Math.hypot(dx, dy, dz);
  if (d < 0.05) return;
  const s = Math.min(speed, d * 2);
  m.mv.set((dx / d) * s, (dy / d) * s, (dz / d) * s);
  if (dx * dx + dz * dz > 0.01) m.yaw = turnToward(m.yaw, yawOf(dx, dz), m.def.turnRate / 30);
}

function hoverInPlace(sim: Sim, m: Mob): void {
  m.mv.set(0, Math.sin(sim.time * 2 + m.id) * 0.3, 0);
}
