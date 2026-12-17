/**
 * Kinematic enemy movement: ground following with edge checks, knock slides
 * with friction, ballistic falls (wind-nudged) with fall damage / knock-off
 * kills, and simple flyer steering. Allocation-free.
 */
import { Vector3 } from 'three';
import { CROWN_COUNTER, landCrownCounter } from './crownCounter';
import { GRAVITY } from './math';
import type { Sim } from './sim';
import type { Mob } from './types';

const tmpO = new Vector3();
const tmpD = new Vector3();
const tmpP = new Vector3();
const tmpN = new Vector3();
const tmpW = new Vector3();

/** Speed above which a knock slide is uncontrolled (can carry it off an edge). */
const SLIDE_UNCONTROLLED = 3;
const STEP_UP = 0.9;
const STEP_DOWN = 1.2;

export function integrate(sim: Sim, m: Mob, dt: number): void {
  if (m.kinematic || m.removed) return;
  if (m.flying && m.grounded && m.groundOpeningUntil <= sim.time) {
    m.grounded = false;
    m.fx.groundedOpening = 0;
  }
  if (m.flying && !m.grounded && !m.tumble) flyStep(sim, m, dt);
  else if (m.grounded) groundStep(sim, m, dt);
  else airStep(sim, m, dt);
}

function arenaClamp(m: Mob, x: number, z: number, out: Vector3): void {
  const b = m.boss!;
  const R = (m.fx.arenaR || b.r) - m.radius * 0.5;
  const dx = x - b.c.x, dz = z - b.c.z;
  const d = Math.hypot(dx, dz);
  if (d > R && d > 1e-6) {
    out.x = b.c.x + (dx / d) * R;
    out.z = b.c.z + (dz / d) * R;
  } else {
    out.x = x;
    out.z = z;
  }
}

function groundStep(sim: Sim, m: Mob, dt: number): void {
  const world = sim.world;
  // knock slide friction: dv/dt = -(10 + 2v)
  const ks = Math.hypot(m.kv.x, m.kv.z);
  if (ks > 0) {
    const ns = Math.max(0, ks - (10 + 2 * ks) * dt);
    const f = ns / ks;
    m.kv.x *= f;
    m.kv.z *= f;
  }
  const uncontrolled = ks > SLIDE_UNCONTROLLED || m.committed || !m.alive;
  let vx = m.mv.x + m.sep.x + m.kv.x;
  let vz = m.mv.z + m.sep.z + m.kv.z;
  let sp = Math.hypot(vx, vz);
  updateEdgeRisk(sim, m);
  if (sp < 0.01) {
    m.vel.set(0, 0, 0);
    return;
  }
  const x = m.pos.x, y = m.pos.y, z = m.pos.z;
  m.wallHit = false;
  // walls: one knee-height ray along the motion
  if (sp > 0.5) {
    sim.strikeRamFence(m, vx, vz, dt);
    tmpO.set(x, y + Math.min(0.5, m.height * 0.5), z);
    tmpD.set(vx / sp, 0, vz / sp);
    const d = world.raycast(tmpO, tmpD, sp * dt + m.radius, tmpP, tmpN);
    if (d >= 0) {
      const vn = vx * tmpN.x + vz * tmpN.z;
      if (vn < 0) {
        vx -= vn * tmpN.x;
        vz -= vn * tmpN.z;
        const kn = m.kv.x * tmpN.x + m.kv.z * tmpN.z;
        if (kn < 0) { m.kv.x -= kn * tmpN.x; m.kv.z -= kn * tmpN.z; }
        m.wallHit = true;
        sp = Math.hypot(vx, vz);
      }
    }
  }
  let nx = x + vx * dt, nz = z + vz * dt;
  if (m.boss) {
    arenaClamp(m, nx, nz, tmpP);
    nx = tmpP.x;
    nz = tmpP.z;
  }
  // voluntary moves probe the leading edge, uncontrolled ones the centre
  let px = nx, pz = nz;
  if (!uncontrolled && sp > 1e-3) {
    px += (vx / sp) * m.radius * 0.8;
    pz += (vz / sp) * m.radius * 0.8;
  }
  const g = world.groundY(px, pz, y + STEP_UP, 6);
  if (g === null || g < y - STEP_DOWN) {
    if (uncontrolled && !m.boss && (m.def.canBeKnockedOff || !m.alive)) {
      m.pos.x = nx;
      m.pos.z = nz;
      m.grounded = false;
      m.vel.set(vx, 0, vz);
      m.kv.set(0, 0, 0);
      m.leftGroundY = y;
      m.airPeakY = y;
      if (m.flying) m.tumble = true;
      const offIsland = g === null || g < y - 6;
      if (m.alive) {
        if (offIsland) {
          m.atk = null;
          m.committed = false;
          sim.setState(m, 'airborne');
        }
      }
      if (offIsland) {
        m.edgeFlag = true;
        sim.leftEdge(m);
      }
      return;
    }
    // refuse to walk off: stop at the edge
    m.edgeBlocked = true;
    m.kv.set(0, 0, 0);
    m.vel.set(0, 0, 0);
    return;
  }
  m.edgeBlocked = false;
  // keep the centre's own ground height when we probed ahead
  let gy = g;
  if (px !== nx || pz !== nz) {
    const gc = world.groundY(nx, nz, y + STEP_UP, 6);
    if (gc !== null && gc >= y - STEP_DOWN) gy = gc;
  }
  m.pos.set(nx, gy, nz);
  m.vel.set(vx, 0, vz);
}

function airStep(sim: Sim, m: Mob, dt: number): void {
  const world = sim.world;
  const ballistic = m.state === 'airborne' || m.state === 'dying' || m.tumble;
  if (ballistic && m.landingOpening === 0) {
    world.windAt(m.pos, tmpW);
    m.vel.x += tmpW.x * 0.6 * dt;
    m.vel.z += tmpW.z * 0.6 * dt;
    m.vel.y += tmpW.y * 0.3 * dt;
  }
  // A charged bolt can launch a small flyer at 32 m/s. Over the void
  // the old 1.1 s free fall plus steering took the bird through the
  // bottom of the island and far past its tether. Spread the wings on
  // the downswing. Keep the full tumble when a landing is possible.
  const brake = m.flying && m.alive && m.tumble && !m.landingOpening
    && m.state === 'airborne' && m.stateTime > .40
    && world.groundY(m.pos.x, m.pos.z, m.pos.y + .5, 12) === null;
  if (brake) {
    const keep = Math.exp(-5.4 * dt);
    m.vel.x *= keep;
    m.vel.z *= keep;
    m.vel.y = m.vel.y * keep + 3.5 * (1 - keep);
  } else m.vel.y += GRAVITY * dt;
  const x = m.pos.x, y = m.pos.y, z = m.pos.z;
  let nx = x + m.vel.x * dt, ny = y + m.vel.y * dt, nz = z + m.vel.z * dt;
  // walls
  const hs = Math.hypot(m.vel.x, m.vel.z);
  if (hs > 1 && m.alive) {
    tmpO.set(x, y + m.height * 0.5, z);
    tmpD.set(m.vel.x / hs, 0, m.vel.z / hs);
    const d = world.raycast(tmpO, tmpD, hs * dt + m.radius, tmpP, tmpN);
    if (d >= 0) {
      const vn = m.vel.x * tmpN.x + m.vel.z * tmpN.z;
      if (vn < 0) {
        m.vel.x -= 1.3 * vn * tmpN.x;
        m.vel.z -= 1.3 * vn * tmpN.z;
        nx = x + m.vel.x * dt;
        nz = z + m.vel.z * dt;
      }
    }
  }
  // A deflection off an outer post can carry Galecaller past dry
  // ground. Let it catch the wind instead of losing the encounter.
  if (m.flying && m.landingOpening && m.attackId === 'gale_wing' && ny < m.leftGroundY - 15) {
    m.landingOpening = 0;
    m.tumble = false;
    m.vel.set(0, 0, 0);
    sim.setState(m, 'chase');
    return;
  }
  if (m.vel.y <= 0 && !m.noLand && y > world.cloudY) {
    const g = world.groundY(nx, nz, y + 0.3, y - ny + 0.6);
    if (g !== null && ny <= g) {
      m.pos.set(nx, g, nz);
      land(sim, m, g);
      return;
    }
  }
  if (y > m.airPeakY) m.airPeakY = y;
  // launched past the island edge: nothing under it near where it left the ground
  if (!m.edgeFlag && m.state === 'airborne' && !m.flying) {
    if (world.groundY(nx, nz, ny + 0.5, ny - m.leftGroundY + 6) === null) {
      m.edgeFlag = true;
      sim.leftEdge(m);
    }
  }
  m.pos.set(nx, ny, nz);
  if (ny <= world.cloudY) {
    m.pos.y = world.cloudY;
    m.vel.set(0, 0, 0);
  }
  if (m.alive && m.def.canBeKnockedOff && (ny < m.leftGroundY - 25 || ny <= world.cloudY)) {
    sim.kill(m, true, true);
  }
}

function land(sim: Sim, m: Mob, g: number): void {
  m.grounded = true;
  m.edgeFlag = false;
  const fall = m.airPeakY - g;
  m.kv.set(m.vel.x * 0.4, 0, m.vel.z * 0.4);
  m.vel.set(0, 0, 0);
  const wasTumble = m.tumble;
  m.tumble = false;
  if (!m.alive) return;
  if (m.landingOpening > 0) {
    const duration = m.landingOpening;
    m.landingOpening = 0;
    if (m.kind === 'vane' && m.attackId === CROWN_COUNTER) {
      landCrownCounter(sim, m, duration);
      return;
    }
    m.groundOpeningUntil = sim.time + duration;
    m.fx.groundedOpening = 1;
    sim.setState(m, m.state === 'recover' ? 'recover' : 'stagger', duration, m.attackId);
    return;
  }
  if (fall > 6) {
    const hs = sim.hs;
    hs.amount = m.maxHp * 0.06 * (fall - 6);
    hs.crit = false;
    hs.dx = 0;
    hs.dz = 1;
    hs.knock = 0;
    hs.lift = 0;
    hs.stagger = 0.4;
    hs.big = false;
    hs.tag = 'fall';
    hs.fromPlayer = false;
    hs.poise = 0;
    hs.px = m.pos.x;
    hs.py = m.pos.y;
    hs.pz = m.pos.z;
    if (sim.damageEnemy(m, hs)) return;
  }
  if (m.state === 'airborne' || wasTumble) sim.setState(m, 'stagger', 0.5);
  if (m.flying && m.alive) m.grounded = false;
}

function flyStep(sim: Sim, m: Mob, dt: number): void {
  const world = sim.world;
  const k = Math.max(0, 1 - 3 * dt);
  m.kv.multiplyScalar(k);
  const tx = m.mv.x + m.sep.x + m.kv.x;
  const ty = m.mv.y + m.sep.y + m.kv.y;
  const tz = m.mv.z + m.sep.z + m.kv.z;
  const ax = tx - m.vel.x, ay = ty - m.vel.y, az = tz - m.vel.z;
  const al = Math.hypot(ax, ay, az);
  const maxA = 18 * dt;
  if (al > maxA) {
    m.vel.x += (ax / al) * maxA;
    m.vel.y += (ay / al) * maxA;
    m.vel.z += (az / al) * maxA;
  } else {
    m.vel.set(tx, ty, tz);
  }
  m.pos.addScaledVector(m.vel, dt);
  const floor = world.cloudY + 20;
  if (m.pos.y < floor) {
    m.pos.y += (floor - m.pos.y) * Math.min(1, 3 * dt);
    if (m.vel.y < 0) m.vel.y = 0;
  }
  const g = world.groundY(m.pos.x, m.pos.z, m.pos.y + 0.5, 3);
  if (g !== null && m.pos.y < g + 0.8) {
    m.pos.y = g + 0.8;
    if (m.vel.y < 0) m.vel.y = 0;
  }
}

/** fx.edge = 1 when a shove away from the player would send it off an edge. */
function updateEdgeRisk(sim: Sim, m: Mob): void {
  if (sim.time < m.edgeCheckAt) return;
  m.edgeCheckAt = sim.time + 0.25;
  if (!m.alive || m.boss || !m.engaged || !m.def.canBeKnockedOff) {
    m.fx.edge = 0;
    return;
  }
  const p = sim.player.pos;
  let dx = m.pos.x - p.x, dz = m.pos.z - p.z;
  const d = Math.hypot(dx, dz);
  if (d > 15 || d < 1e-3) {
    m.fx.edge = 0;
    return;
  }
  dx /= d;
  dz /= d;
  const g = sim.world.groundY(m.pos.x + dx * (2.5 + m.radius), m.pos.z + dz * (2.5 + m.radius), m.pos.y + STEP_UP, 6);
  m.fx.edge = g === null ? 1 : 0;
}
