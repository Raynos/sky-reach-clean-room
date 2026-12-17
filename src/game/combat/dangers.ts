import { Vector3 } from 'three';
import { KEG_FUSE, type Proj } from './projectiles';
import type { Sim } from './sim';
import type { Combat, DangerCue, Hazard, Mob } from './types';

type CueKind = DangerCue['kind'];
type IsVisible = (position: Vector3) => boolean;
type Cue = { -readonly [K in keyof DangerCue]: DangerCue[K] };

const NONE = Infinity;
const LOOK_AHEAD = 2.6;
const makeCue = (): Cue => ({ sourceId: 0, attackId: '', kind: 'tell', pos: new Vector3(), eta: NONE, heavy: false });

/** Uses the same occupied attacks as the simulator, including effects whose caster has gone. */
export class DangerReader {
  private readonly slots = [makeCue(), makeCue()];
  private readonly offscreen: Cue[] = [];
  private readonly point = new Vector3();
  private readonly impact = new Vector3();

  constructor(private readonly sim: Sim) {}

  sample(isVisible: IsVisible, onTell?: Parameters<Combat['offscreenDangers']>[1]): readonly DangerCue[] {
    const { sim, slots, offscreen, point, impact } = this;
    offscreen.length = 0;
    if (!sim.playerTargetable()) return offscreen;
    for (const source of sim.threats) {
      const cue = slots[offscreen.length];
      if (!cue) break;
      cue.eta = NONE;
      cue.heavy = false;
      point.copy(source.pos).y += source.height * 0.62;
      if (source.attackCommitted && source.alive && source.atk) {
        const windup = source.state === 'windup';
        if (!windup && source.atk.shape === 'beam') point.set(source.fx.bx, source.fx.by + 0.6, source.fx.bz);
        const eta = bodyEta(sim, source);
        // Follow a charge or a diving bird right up to first contact. A fired
        // arrow or a rolling shockwave can outlive its caster.
        const seen = offer(cue, windup ? 'tell' : 'contact', point, eta, source.atk.heavy, isVisible);
        if (seen && (windup || bodyRush(source.atk.shape))) onTell?.(source, eta, source.atk.heavy);
      }
      for (const shot of sim.proj.active) {
        if (!shot.alive || shot.fromPlayer || shot.owner !== source) continue;
        offer(cue, 'projectile', shot.pos, projectileEta(sim, shot, impact), shot.heavy, isVisible);
      }
      for (const hazard of sim.hazards) {
        if (!hazard.threat || hazard.source !== source) continue;
        const eta = hazardEta(sim, hazard);
        if (eta > LOOK_AHEAD) continue;
        offer(cue, 'hazard', hazardFront(hazard, sim.player.pos, point), eta, hazard.heavy, isVisible);
      }
      if (cue.eta === NONE) continue;
      cue.sourceId = source.id;
      cue.attackId = source.threatAttack;
      offscreen.push(cue);
    }
    if (offscreen.length === 2 && offscreen[0].eta > offscreen[1].eta) {
      offscreen[0] = slots[1];
      offscreen[1] = slots[0];
    }
    return offscreen;
  }
}

/** Sample the part of the effect traveling toward the player. */
function hazardFront(hazard: Hazard, player: Vector3, out: Vector3): Vector3 {
  out.copy(hazard.pos).y += 0.22;
  if (hazard.kind === 'line') return out.addScaledVector(hazard.dir, hazard.r);
  if (hazard.kind === 'strike') return out;
  const dx = player.x - hazard.pos.x, dz = player.z - hazard.pos.z;
  const distance = Math.hypot(dx, dz);
  if (distance > 1e-3) {
    out.x += dx / distance * hazard.r;
    out.z += dz / distance * hazard.r;
  }
  return out;
}

/** True for a visible threat. Hidden threats compete for their source's edge marker. */
function offer(cue: Cue, kind: CueKind, pos: Vector3, eta: number, heavy: boolean, isVisible: IsVisible): boolean {
  if (!Number.isFinite(eta) || eta < 0 || eta > LOOK_AHEAD) return false;
  if (eta >= cue.eta && (!heavy || cue.heavy || eta > cue.eta + 0.04)) return false;
  if (isVisible(pos)) return true;
  cue.kind = kind;
  cue.pos.copy(pos);
  cue.eta = eta;
  cue.heavy = heavy;
  return false;
}

function bodyRush(shape: string): boolean {
  return shape === 'charge' || shape === 'dash' || shape === 'swoop' || shape === 'dart';
}
function bodyEta(sim: Sim, source: Mob): number {
  const attack = source.atk!;
  if (attack.shape === 'special' || (!attack.airOk && sim.playerAir())) return NONE;
  const { pos, radius } = sim.player;
  const dx = pos.x - source.pos.x, dz = pos.z - source.pos.z;
  const distance = Math.hypot(dx, dz);
  const windup = source.state === 'windup';
  if (!windup && bodyRush(attack.shape) && (source.hitMask & 1)) return NONE;
  const remaining = Math.max(0, source.stateDur - source.stateTime);
  const left = windup ? remaining : 0;

  if (attack.shape === 'charge' || attack.shape === 'dash') {
    const along = dx * source.lock.x + dz * source.lock.z;
    const across = Math.abs(dx * source.lock.z - dz * source.lock.x);
    const reach = source.radius + attack.reach + radius;
    const travel = windup ? source.chargeDistance : attack.speed * remaining;
    if (across > reach + 0.3 || along < -reach || along > travel + reach || Math.abs(pos.y - source.pos.y) > 3) return NONE;
    return left + Math.max(0, along - reach) / attack.speed;
  }
  if (attack.shape === 'leap' || attack.shape === 'strike') {
    const reach = attack.aoe + radius + 0.4;
    if (Math.hypot(pos.x - source.lock.x, pos.z - source.lock.z) > reach || Math.abs(pos.y - source.lock.y) > 4) return NONE;
    return remaining + (windup && attack.shape === 'leap' ? attack.active * source.tempo : 0);
  }
  if (attack.shape === 'beam') {
    const beam = source.aux, end = source.aux2;
    const x = windup ? beam.x : source.fx.bx;
    const z = windup ? beam.z : source.fx.bz;
    const y = beam.y + 0.6;
    const part = sim.segHitsPlayer(x, y, z, end.x, y, end.z, attack.aoe + 0.3);
    return part < 0 ? NONE : left + part * (windup ? attack.active * source.tempo : remaining);
  }
  if (attack.shape === 'swoop' || attack.shape === 'dart') {
    const travel = attack.speed * remaining;
    const head = source.pos.y + source.height * 0.5;
    const x = windup ? source.lock.x : source.pos.x + source.lock.x * travel;
    const y = windup ? source.lock.y : head + source.lock.y * travel;
    const z = windup ? source.lock.z : source.pos.z + source.lock.z * travel;
    const part = sim.segHitsPlayer(source.pos.x, head, source.pos.z,
      x, y, z, source.radius + attack.reach + 0.3);
    return part < 0 ? NONE : left + part * Math.hypot(x - source.pos.x, y - head, z - source.pos.z) / attack.speed;
  }
  if (attack.shape === 'tip') {
    const along = dx * Math.sin(source.yaw) + dz * Math.cos(source.yaw);
    const across = Math.abs(dx * Math.cos(source.yaw) - dz * Math.sin(source.yaw));
    if (across > attack.aoe * 0.5 + radius + 0.25 || along < -radius || along > attack.reach + radius) return NONE;
  }

  const inRange = distance <= Math.max(attack.range, attack.reach, attack.aoe + attack.offset) + radius + 0.5;
  const sameHeight = Math.abs(pos.y - source.pos.y) < (attack.airOk || source.flying ? 10 : source.height + 1);
  if (!inRange || !sameHeight) return NONE;
  if (attack.shape === 'projectile') {
    const travel = Math.max(0, distance - source.radius) / Math.max(1, attack.speed);
    return left + (attack.projectile === 'enemyBomb' ? Math.min(1.6, travel) + KEG_FUSE : travel);
  }
  if (!windup && (attack.shape === 'arc' || attack.shape === 'circle')) {
    return Math.max(0, (source.hitMask * source.stateDur) / attack.hits - source.stateTime);
  }
  return left;
}

function projectileEta(sim: Sim, shot: Proj, impact: Vector3): number {
  const { pos, radius } = sim.player;
  if (shot.kind === 'enemyBomb') {
    if (sim.playerAir()) return NONE;
    const dy = shot.pos.y - pos.y;
    let landingIn = 0;
    if (shot.resting) {
      if (dy < -3 || dy > 2) return NONE;
    } else {
      const discriminant = shot.vel.y ** 2 - 2 * shot.gravity * dy;
      if (discriminant < 0) return NONE;
      landingIn = (-shot.vel.y - Math.sqrt(discriminant)) / shot.gravity;
      if (landingIn < 0 || landingIn > shot.life - shot.age) return NONE;
    }
    const x = shot.pos.x + shot.vel.x * landingIn, z = shot.pos.z + shot.vel.z * landingIn;
    if (Math.hypot(pos.x - x, pos.z - z) > shot.aoe + radius + 0.4) return NONE;
    return shot.resting ? Math.max(0, shot.fuse - shot.age) : landingIn + KEG_FUSE;
  }
  if (!shot.airOk && sim.playerAir()) return NONE;
  const horizon = Math.min(1.25, shot.life - shot.age);
  if (horizon <= 0 || (pos.x - shot.pos.x) * shot.vel.x + (pos.z - shot.pos.z) * shot.vel.z +
      (pos.y + sim.player.height * 0.5 - shot.pos.y) * shot.vel.y < 0) return NONE;
  impact.copy(shot.pos).addScaledVector(shot.vel, horizon);
  impact.y += 0.5 * shot.gravity * horizon * horizon;
  const fraction = sim.segHitsPlayer(shot.pos.x, shot.pos.y, shot.pos.z, impact.x, impact.y, impact.z, shot.radius + 0.3);
  if (fraction < 0) return NONE;
  impact.lerpVectors(shot.pos, impact, fraction);
  return sim.world.lineOfSight(shot.pos, impact) ? horizon * fraction : NONE;
}

function hazardEta(sim: Sim, hazard: Hazard): number {
  if (!hazard.alive || hazard.hit) return NONE;
  const { pos, radius } = sim.player;
  const dx = pos.x - hazard.pos.x, dy = pos.y - hazard.pos.y, dz = pos.z - hazard.pos.z;
  if (hazard.kind === 'strike') {
    return dy > -2 && dy < 4 && Math.hypot(dx, dz) <= hazard.r + radius + 0.4 ? hazard.delay : NONE;
  }
  if (hazard.kind !== 'gust' && sim.playerAir()) return NONE;
  if (!(hazard.tall ? dy > -2 && dy < 4 : dy > -1 && dy < 0.6)) return NONE;
  const band = hazard.width * 0.5 + radius;
  let distance = Math.hypot(dx, dz);
  if (hazard.kind === 'line') {
    if (Math.abs(dx * hazard.dir.z - dz * hazard.dir.x) > band + 0.25) return NONE;
    distance = dx * hazard.dir.x + dz * hazard.dir.z;
  }
  if (distance < hazard.r - band || distance > hazard.maxR + band || hazard.speed <= 0) return NONE;
  return Math.max(0, hazard.delay) + Math.max(0, distance - hazard.r - band) / hazard.speed;
}
