/**
 * Boss scripts: Keelwarden, Grask, Vane and Zephra. Each is a phase-driven
 * state machine over learnable attack sequences; attacks themselves run
 * through the shared executors in attacks.ts.
 *
 * Phases (fx.phase, bossPhase events): 0 = idle/reset, 1 = engaged …
 *  - Keelwarden: 2 at 66 % (rootlings), 3 at 33 % (rootlings), 4 at 25 % (enrage).
 *  - Grask: 2 at 50 % (calls 2 deckhands).
 *  - Vane: 2 at 50 % (untargetable, Zephra spawned), 3 when Zephra is freed.
 *  - Zephra: spawns in phase 2, emits 3 when all locks break (freed, not killed).
 */
import { Vector3 } from 'three';
import { bus } from '../../core/events';
import type { Enemy } from '../contracts';
import { findAttack } from '../data/enemies';
import { activeStep, facePlayer, windupStep } from './attacks';
import { CROWN_COUNTER } from './crownCounter';
import { yawOf } from './math';
import type { Sim } from './sim';
import type { BossRt, HitSpec, Mob } from './types';

/** Generous: these are shot by a thumb on a phone while she is moving. */
export const ZEPHRA_LOCK_R = 2.6;
export const ZEPHRA_LOCK_FRAC = [0.25, 0.5, 0.75] as const;
/** Zephra's body spans this many radians of its orbit behind the head. */
export const ZEPHRA_BODY_ARC = 2.7;
const LOCK_KEYS = ['lock0', 'lock1', 'lock2'] as const;

const PATTERNS: Record<string, string[][]> = {
  keelwarden: [
    ['fist', 'sweep', 'fist', 'fist', 'sweep'],
    ['sweep', 'fist', 'sweep', 'fist', 'fist'],
    ['fist', 'sweep', 'fist'],
  ],
  grask: [
    ['anchor', 'chain', 'kegs', 'leap'],
    ['chain', 'kegs', 'anchor', 'leap', 'chain', 'kegs'],
  ],
  vane: [
    ['dash', 'whirl', 'hawks', 'dash', 'gust', 'whirl'],
    ['gale_sweep', 'dash', 'whirl', 'hawks', 'dash', 'gale_sweep'],
  ],
  zephra: [['breath', 'rain', 'tail', 'rain', 'breath', 'tail']],
};

const tmp = new Vector3();
/** How fast Zephra is hauled round the Crown (rad/s). */
const ZEPHRA_TURN = 0.2;

// ───────────────────────── geometry exports for the view ─────────────────────────

/** Point along Zephra's body: frac 0 = head … 1 = tail tip. */
export function zephraBodyPos(e: Enemy, frac: number, out: Vector3): Vector3 {
  const fx = e.fx;
  const a = (fx.angle ?? 0) - frac * ZEPHRA_BODY_ARC;
  const R = fx.orbitR ?? 30;
  const wave = Math.sin((fx.t ?? 0) * 2.2 - frac * 9) * 1.4 * frac;
  return out.set((fx.cx ?? 0) + Math.cos(a) * R, (fx.cy ?? 0) + 10 + wave, (fx.cz ?? 0) + Math.sin(a) * R);
}

/** Segment `segIndex` of `segCount` (0 = head) — exactly what the simulation uses. */
export function zephraSegmentPos(e: Enemy, segIndex: number, segCount: number, out: Vector3): Vector3 {
  return zephraBodyPos(e, segCount > 1 ? segIndex / (segCount - 1) : 0, out);
}

/** World position of chain-lock `i` (0..2). */
export function zephraLockPos(e: Enemy, i: number, out: Vector3): Vector3 {
  return zephraBodyPos(e, ZEPHRA_LOCK_FRAC[i], out);
}

// ───────────────────────── setup ─────────────────────────

export function bossInit(sim: Sim, m: Mob): void {
  const g = m.group?.g;
  const b: BossRt = {
    c: new Vector3().copy(g ? g.center : m.pos),
    r: g ? g.radius : 14,
    phase: 0,
    seq: 0,
    poise: m.def.poise,
    poiseMax: m.def.poise,
    lastPoiseHit: -1e9,
    angle: sim.rng() * Math.PI * 2,
    partner: null,
    awayT: 0,
    phase3At: 0,
    locks: [0, 0, 0],
    lockMax: 0,
    freed: false,
  };
  m.boss = b;
  m.fx.phase = 0;
  m.fx.poise = 1;
  if (m.kind === 'zephra') {
    b.lockMax = m.maxHp / 3;
    b.locks[0] = b.locks[1] = b.locks[2] = b.lockMax;
    for (const k of LOCK_KEYS) m.fx[k] = 1;
    m.fx.openLock = 0;
    m.kinematic = true;
    m.grounded = false;
    m.engaged = true;
    m.fx.t = 0;
    zephraSyncFx(m);
    zephraBodyPos(m, 0, m.pos);
    sim.setState(m, 'spawn', 2, 'rise');
  } else {
    sim.setState(m, 'idle');
  }
}

function setPhase(m: Mob, phase: number): void {
  m.boss!.phase = phase;
  m.fx.phase = phase;
  bus.emit('bossPhase', { enemy: m, phase });
}

function gap(m: Mob): number {
  const base = m.kind === 'keelwarden' ? 1.1 : m.kind === 'grask' ? 0.7 : m.kind === 'zephra' ? 1.3 : 0.4;
  return base * m.tempo;
}

function toChase(sim: Sim, m: Mob): void {
  m.atk = null;
  m.fx.anchorCaught = 0;
  m.fx.reach = 0;
  sim.setState(m, 'chase', gap(m));
}

function playerInArena(sim: Sim, m: Mob, margin: number): boolean {
  if (!sim.playerTargetable()) return false;
  const b = m.boss!;
  const p = sim.player.pos;
  return Math.hypot(p.x - b.c.x, p.z - b.c.z) <= b.r + margin && Math.abs(p.y - b.c.y) < 15;
}

function engageBoss(sim: Sim, m: Mob): void {
  m.engaged = true;
  if (m.boss!.phase === 0) {
    const checkpoint = sim.crownCheckpoint;
    if (m.kind === 'vane' && checkpoint.phase === 'locks') {
      m.hp = m.maxHp * 0.5;
      vaneWithdraw(sim, m);
      return;
    }
    if (m.kind === 'vane' && checkpoint.phase === 'final') {
      m.hp = m.maxHp * 0.5;
      enterVaneFinal(sim, m);
      return;
    }
    setPhase(m, 1);
  }
  toChase(sim, m);
  m.stateDur = 1.2;
}

// ───────────────────────── damage hooks ─────────────────────────

export function bossBeforeDamage(sim: Sim, m: Mob, amount: number, fromPlayer: boolean): number {
  const b = m.boss!;
  if (!m.engaged || b.phase === 0) engageBoss(sim, m);
  if (m.untargetable) return 0;
  if (m.state === 'stagger') {
    if (m.attackId === 'rootvault_turn_wind' || m.attackId === 'gull_louvers') amount *= 1.35;
    if (m.attackId === CROWN_COUNTER && fromPlayer) amount *= 2;
  }
  if (m.kind === 'vane' && m.state === 'recover' && (m.attackId === 'dash' || m.attackId === 'gale_sweep')) amount *= 1.2;
  if (m.kind === 'vane' && b.phase === 1) {
    const floor = m.maxHp * 0.5;
    if (m.hp - amount < floor) return Math.max(0, m.hp - floor);
  }
  return amount;
}

export function bossAfterDamage(sim: Sim, m: Mob): void {
  const b = m.boss!;
  if (b.poiseMax > 0) {
    if (b.poise <= 0 && m.state !== 'stagger' && m.state !== 'special' && m.state !== 'dying') {
      if (m.kinematic && m.atk?.shape === 'leap') m.pos.copy(m.lock);
      m.kinematic = false;
      m.committed = false;
      m.atk = null;
      m.fx.beam = 0;
      m.fx.reach = 0;
      m.fx.dash = 0;
      b.poise = 0;
      sim.setState(m, 'stagger', 4, 'poiseBreak');
    }
    m.fx.poise = Math.max(0, b.poise) / b.poiseMax;
  }
  const f = m.hp / m.maxHp;
  if (m.kind === 'keelwarden') {
    if (b.phase < 2 && f <= 0.66) {
      setPhase(m, 2);
      summon(sim, m, 'rootling', 3, 'summon', 2);
    }
    if (b.phase < 3 && f <= 0.33) {
      setPhase(m, 3);
      summon(sim, m, 'rootling', 3, 'summon', 2);
    }
    if (b.phase < 4 && f <= 0.25) {
      setPhase(m, 4);
      m.tempo = 0.75;
      m.fx.enrage = 1;
      special(sim, m, 'roar', 1.5);
    }
  } else if (m.kind === 'grask') {
    if (b.phase < 2 && f <= 0.5) {
      setPhase(m, 2);
      summon(sim, m, 'deckhand', 2, 'call', 1.5);
    }
  } else if (m.kind === 'vane') {
    if (b.phase === 1 && f <= 0.5 + 1e-9) vaneWithdraw(sim, m);
  }
}

/** Returns true when the boss handles its own death. */
export function bossOnKilled(sim: Sim, m: Mob, hs: HitSpec): boolean {
  if (m.kind !== 'vane') return false;
  sim.clearThreats(m);
  // the finishing blow knocks her off the edge of the crumbling arena
  const b = m.boss!;
  let dx = hs.dx, dz = hs.dz;
  const ox = m.pos.x - b.c.x, oz = m.pos.z - b.c.z;
  const ol = Math.hypot(ox, oz);
  if (ol > 1) {
    dx = dx * 0.5 + (ox / ol) * 0.5;
    dz = dz * 0.5 + (oz / ol) * 0.5;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
  }
  sim.kill(m, true, true);
  m.kinematic = false;
  m.noLand = true;
  m.grounded = false;
  m.vel.set(dx * 14, 9, dz * 14);
  m.stateDur = 3;
  sim.leftEdge(m);
  return true;
}

function special(sim: Sim, m: Mob, id: string, dur: number): void {
  m.atk = null;
  m.kinematic = false;
  m.committed = false;
  m.fx.beam = 0;
  m.fx.reach = 0;
  sim.setState(m, 'special', dur, id);
}

function summon(sim: Sim, m: Mob, defId: string, n: number, id: string, dur: number): void {
  const b = m.boss!;
  const p = sim.player.pos;
  const pa = Math.atan2(p.z - b.c.z, p.x - b.c.x);
  for (let i = 0; i < n; i++) {
    const a = defId === 'deckhand' ? pa + Math.PI + (i - (n - 1) / 2) * 0.7 : sim.rng() * Math.PI * 2;
    const r = b.r * (defId === 'deckhand' ? 0.85 : 0.35 + sim.rng() * 0.4);
    tmp.set(b.c.x + Math.cos(a) * r, b.c.y + 2, b.c.z + Math.sin(a) * r);
    sim.spawnMob(defId, tmp, Math.max(1, m.level - 1), { spawnId: `${m.spawnId}:adds`, engaged: true, platform: m.platform });
  }
  special(sim, m, id, dur);
}

// ───────────────────────── think ─────────────────────────

export function bossThink(sim: Sim, m: Mob, dt: number): void {
  const b = m.boss!;
  if (m.platform) {
    m.platform.carry(b.c);
    if (m.fx.anchorCaught) m.platform.carry(m.aux2);
  }
  if (m.fx.anchorCaught) {
    m.fx.anchorX = m.aux2.x;
    m.fx.anchorY = m.aux2.y;
    m.fx.anchorZ = m.aux2.z;
  }
  if (m.kind === 'zephra') {
    zephraThink(sim, m, dt);
    return;
  }
  if (b.poiseMax > 0 && m.state !== 'stagger' && sim.time - b.lastPoiseHit > 4 && b.poise < b.poiseMax) {
    b.poise = Math.min(b.poiseMax, b.poise + b.poiseMax * 0.15 * dt);
    m.fx.poise = b.poise / b.poiseMax;
  }
  if (m.kind === 'vane' && b.phase === 3) {
    m.fx.arenaR = Math.max(b.r * 0.55, b.r - ((sim.time - b.phase3At) * b.r * 0.45) / 90);
  }
  if (!m.engaged) {
    if (playerInArena(sim, m, 4)) engageBoss(sim, m);
    return;
  }
  // reset when the player has died or left for a while
  const p = sim.player.pos;
  if (!sim.playerTargetable() || Math.hypot(p.x - b.c.x, p.z - b.c.z) > b.r + 60) {
    b.awayT += dt;
    if (b.awayT > 4) {
      resetBoss(sim, m);
      return;
    }
  } else b.awayT = 0;

  switch (m.state) {
    case 'spawn':
    case 'idle':
      toChase(sim, m);
      break;
    case 'chase':
    case 'strafe':
      bossMove(sim, m, dt);
      if (m.stateTime >= m.stateDur) nextAttack(sim, m);
      break;
    case 'windup':
      windupStep(sim, m, dt);
      break;
    case 'attack':
      activeStep(sim, m, dt);
      break;
    case 'recover':
      if (m.stateTime >= m.stateDur) toChase(sim, m);
      break;
    case 'stagger':
      if (m.stateTime >= m.stateDur) {
        b.poise = b.poiseMax;
        m.fx.poise = 1;
        toChase(sim, m);
      }
      break;
    case 'special':
      specialStep(sim, m);
      break;
    default:
      break;
  }
}

function patternFor(m: Mob): string[] {
  const pats = PATTERNS[m.kind];
  const ph = m.boss!.phase;
  if (m.kind === 'keelwarden') return pats[ph >= 4 ? 2 : ph >= 2 ? 1 : 0];
  if (m.kind === 'grask' || m.kind === 'vane') return pats[ph >= 2 ? 1 : 0];
  return pats[0];
}

function nextAttack(sim: Sim, m: Mob): void {
  const b = m.boss!;
  const pat = patternFor(m);
  const p = sim.player.pos;
  const d = Math.hypot(p.x - m.pos.x, p.z - m.pos.z);
  for (let tries = 0; tries < pat.length; tries++) {
    const atk = findAttack(m.def, pat[b.seq % pat.length]);
    const ok = d <= atk.range && d >= atk.minRange && (atk.airOk || !sim.playerAir());
    if (ok) {
      sim.requestAttack(m, atk);
      return;
    }
    sim.requestAttack(m, null);
    if (m.stateTime < m.stateDur + 2) return; // keep closing in for a bit
    b.seq++;
  }
}

function bossMove(sim: Sim, m: Mob, dt: number): void {
  const p = sim.player.pos;
  const dx = p.x - m.pos.x, dz = p.z - m.pos.z;
  const d = Math.hypot(dx, dz);
  if (d < 1e-3) return;
  const nx = dx / d, nz = dz / d;
  facePlayer(sim, m, dt, m.kind === 'vane' ? 2 : 1);
  if (m.kind === 'keelwarden') {
    if (d > 9) m.mv.set(nx * m.def.walkSpeed, 0, nz * m.def.walkSpeed);
  } else if (m.kind === 'grask') {
    if (d > 4) m.mv.set(nx * m.def.walkSpeed, 0, nz * m.def.walkSpeed);
  } else {
    const sp = (d > 5 ? m.def.runSpeed : m.def.walkSpeed) / m.tempo;
    if (d > 5) m.mv.set(nx * sp, 0, nz * sp);
    else m.mv.set(-nz * sp * m.strafeDir, 0, nx * sp * m.strafeDir);
  }
}

function resetBoss(sim: Sim, m: Mob): void {
  const b = m.boss!;
  const adds = `${m.spawnId}:adds`, zep = `${m.spawnId}:zephra`;
  sim.clearThreatEffects((source) => source === m || source.spawnId === adds || source.spawnId === zep);
  for (const o of sim.mobs) if (o.spawnId === adds || o.spawnId === zep) sim.despawn(o);
  m.hp = m.maxHp;
  b.seq = 0;
  b.poise = b.poiseMax;
  b.awayT = 0;
  b.partner = null;
  m.engaged = false;
  m.untargetable = false;
  m.kinematic = false;
  m.committed = false;
  m.tempo = 1;
  m.atk = null;
  m.fx.untargetable = 0;
  m.fx.enrage = 0;
  m.fx.arenaR = 0;
  m.fx.poise = 1;
  m.fx.beam = 0;
  m.fx.anchorCaught = 0;
  m.fx.reach = 0;
  if (m.kind === 'vane') {
    m.fx.galeTurned = 0;
    m.landingOpening = 0;
    m.vel.set(0, 0, 0);
    m.kv.set(0, 0, 0);
  }
  m.pos.copy(m.home);
  m.grounded = true;
  sim.setState(m, 'idle');
  setPhase(m, 0);
}

// ───────────────────────── specials ─────────────────────────

function specialStep(sim: Sim, m: Mob): void {
  const b = m.boss!;
  switch (m.attackId) {
    case 'withdraw':
    case 'return': {
      const u = Math.min(1, m.stateTime / m.stateDur);
      m.pos.lerpVectors(m.aux, m.lock, u);
      m.pos.y += 14 * u * (1 - u);
      if (u < 1) return;
      m.kinematic = false;
      m.pos.copy(m.lock);
      if (m.attackId === 'withdraw') {
        if (!b.partner) {
          const z = sim.spawnMob('boss_zephra', b.c, m.level, {
            spawnId: `${m.spawnId}:zephra`,
            engaged: true,
            platform: m.platform,
          });
          const zb = z.boss!;
          zb.c.copy(b.c);
          zb.r = b.r;
          zb.partner = m;
          b.partner = z;
          const broken = sim.crownCheckpoint.broken;
          for (let i = 0; i < LOCK_KEYS.length; i++) {
            if ((broken & (1 << i)) === 0) continue;
            zb.locks[i] = 0;
            z.fx[LOCK_KEYS[i]] = 0;
          }
          z.fx.openLock = zb.locks.findIndex((hp) => hp > 0);
          z.hp = zb.locks.reduce((hp, lock) => hp + lock, 0);
          zephraSyncFx(z);
          zephraBodyPos(z, 0, z.pos);
          setPhase(z, 2);
        }
        sim.setState(m, 'special', 0, 'perch');
      } else {
        enterVaneFinal(sim, m);
      }
      return;
    }
    case 'perch': {
      // watch the arena; wait for Zephra to be freed
      const dx = b.c.x - m.pos.x, dz = b.c.z - m.pos.z;
      if (dx * dx + dz * dz > 1e-4) m.yaw = yawOf(dx, dz);
      return;
    }
    default:
      if (m.stateTime >= m.stateDur) toChase(sim, m);
  }
}

function vaneWithdraw(sim: Sim, m: Mob): void {
  const b = m.boss!;
  sim.clearThreats(m);
  special(sim, m, 'withdraw', 1.2);
  m.untargetable = true;
  m.fx.untargetable = 1;
  let ox = m.pos.x - b.c.x, oz = m.pos.z - b.c.z;
  const ol = Math.hypot(ox, oz);
  if (ol < 0.5) { ox = 1; oz = 0; } else { ox /= ol; oz /= ol; }
  const px = b.c.x + ox * (b.r - 1), pz = b.c.z + oz * (b.r - 1);
  const gy = sim.world.groundY(px, pz, b.c.y + 6, 14) ?? b.c.y;
  m.aux.copy(m.pos);
  m.lock.set(px, gy, pz);
  m.kinematic = true;
  setPhase(m, 2);
}

function enterVaneFinal(sim: Sim, m: Mob): void {
  const b = m.boss!;
  m.untargetable = false;
  m.fx.untargetable = 0;
  m.tempo = 0.75;
  b.phase3At = sim.time;
  m.fx.arenaR = b.r;
  b.seq = 0;
  setPhase(m, 3);
  toChase(sim, m);
}

function vaneReturn(sim: Sim, m: Mob): void {
  const b = m.boss!;
  if (!m.alive) return;
  special(sim, m, 'return', 1.5);
  m.aux.copy(m.pos);
  const gy = sim.world.groundY(b.c.x, b.c.z, b.c.y + 6, 14) ?? b.c.y;
  m.lock.set(b.c.x, gy, b.c.z);
  m.kinematic = true;
}

// ───────────────────────── Zephra ─────────────────────────

function zephraSyncFx(m: Mob): void {
  const b = m.boss!;
  m.fx.angle = b.angle;
  m.fx.cx = b.c.x;
  m.fx.cz = b.c.z;
  if (!b.freed) m.fx.cy = b.c.y;
  // she is dragged round low over the arena itself, close enough to see the locks on her
  m.fx.orbitR = b.r - 5;
}

function zephraThink(sim: Sim, m: Mob, dt: number): void {
  const b = m.boss!;
  b.angle += ZEPHRA_TURN * dt;
  m.fx.t = (m.fx.t ?? 0) + dt;
  zephraSyncFx(m);
  if (b.freed) m.fx.cy += 6 * dt;
  zephraBodyPos(m, 0, m.pos);
  m.yaw = yawOf(-Math.sin(b.angle), Math.cos(b.angle));
  m.vel.set(-Math.sin(b.angle) * ZEPHRA_TURN * m.fx.orbitR, 0, Math.cos(b.angle) * ZEPHRA_TURN * m.fx.orbitR);
  if (m.state === 'dying') return;
  switch (m.state) {
    case 'spawn':
      if (m.stateTime >= m.stateDur) toChase(sim, m);
      break;
    case 'chase':
    case 'strafe':
    case 'idle':
      if (m.stateTime >= m.stateDur && sim.playerTargetable()) {
        const pat = patternFor(m);
        sim.requestAttack(m, findAttack(m.def, pat[b.seq % pat.length]));
      }
      break;
    case 'windup':
      windupStep(sim, m, dt);
      break;
    case 'attack':
      activeStep(sim, m, dt);
      break;
    default:
      if (m.stateTime >= m.stateDur) toChase(sim, m);
  }
  m.kinematic = true;
}

/** A player projectile hit chain-lock `i`. */
export function damageLock(sim: Sim, z: Mob, i: number, amount: number, crit: boolean, pos: Vector3, dx: number, dz: number, tag: string): 'closed' | 'struck' | 'broken' {
  const b = z.boss!;
  if (b.freed || i !== z.fx.openLock || b.locks[i] <= 0) return 'closed';
  // old iron: a lock gives way in three or four good bolts
  amount *= 2;
  b.locks[i] = Math.max(0, b.locks[i] - amount);
  z.fx[LOCK_KEYS[i]] = b.locks[i] / b.lockMax;
  z.hp = b.locks[0] + b.locks[1] + b.locks[2];
  z.lastPlayerHit = sim.time;
  sim.lastCombatAt = sim.time;
  const broke = b.locks[i] <= 0;
  const all = z.hp <= 0;
  bus.emit('enemyHit', {
    enemy: z, amount, crit, pos: pos.clone(), dir: new Vector3(dx, 0, dz), tag, killed: false, fromPlayer: true, shove: 0,
  });
  if (!broke) return 'struck';
  z.fx.openLock = b.locks.findIndex((hp) => hp > 0);
  sim.clearThreats(z);
  bus.emit('zephraLockBroken', { enemy: z, index: i, pos: pos.clone() });
  if (all) {
    b.freed = true;
    special(sim, z, 'roar', 0);
    z.alive = false;
    z.untargetable = true;
    z.fx.freed = 1;
    sim.setState(z, 'dying', 4, 'freed');
    z.kinematic = true;
    setPhase(z, 3);
    if (b.partner) vaneReturn(sim, b.partner);
  } else {
    special(sim, z, 'roar', 1.5);
    z.kinematic = true;
  }
  return 'broken';
}
