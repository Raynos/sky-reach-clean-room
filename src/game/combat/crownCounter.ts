import { Vector3 } from 'three';
import { bus } from '../../core/events';
import { clamp, GRAVITY } from './math';
import type { Sim } from './sim';
import type { Mob } from './types';

export const CROWN_COUNTER = 'crown_gale_vane';
const OPENING = 8;
const SLATE_OFFSETS = [[5, 0], [5, -2.5], [5, 2.5], [7, 0]] as const;

const landing = new Vector3();
const chest = new Vector3();
const approach = new Vector3();
const end = new Vector3();

/** The counter carries Harrow inward along clear slate, leaving room for the rider to close in. */
function findLanding(sim: Sim, harrow: Mob, vane: Vector3): Vector3 {
  const { c, r } = harrow.boss!;
  const dx = c.x - vane.x, dz = c.z - vane.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 1) return harrow.pos;
  const nx = dx / distance, nz = dz / distance;
  const safeRadius = (harrow.fx.arenaR || r) - 2.5;
  chest.copy(harrow.pos).y += 1;
  approach.copy(vane).y += 1;
  for (const [inward, side] of SLATE_OFFSETS) {
    const x = vane.x + nx * inward - nz * side;
    const z = vane.z + nz * inward + nx * side;
    if (Math.hypot(x - c.x, z - c.z) > safeRadius) continue;
    const floor = sim.world.groundY(x, z, vane.y + 2, 4);
    if (floor === null || Math.abs(floor - vane.y) > 0.9 || Math.abs(floor - harrow.pos.y) > 1.4) continue;
    end.set(x, floor + 1, z);
    if (!sim.world.lineOfSight(chest, end) || !sim.world.lineOfSight(approach, end)) continue;
    return landing.set(x, floor, z);
  }
  // A blocked approach still interrupts the gale, with a straight-up recoil over Harrow's own footing.
  return harrow.pos;
}

export function startCrownCounter(sim: Sim, harrow: Mob, vane: Vector3): void {
  const at = findLanding(sim, harrow, vane);
  const dx = at.x - harrow.pos.x, dz = at.z - harrow.pos.z;
  const duration = clamp(0.72 + Math.hypot(dx, dz) * 0.025, 0.78, 1.35);
  const lift = (at.y - harrow.pos.y) / duration - GRAVITY * duration / 2;

  harrow.fx.galeTurned = 1;
  sim.arenaOpening(harrow, CROWN_COUNTER, OPENING);
  harrow.aux.copy(harrow.pos);
  harrow.aux2.copy(vane);
  harrow.kv.set(0, 0, 0);
  harrow.vel.set(dx / duration, lift, dz / duration);
  harrow.grounded = false;
  harrow.leftGroundY = harrow.airPeakY = harrow.pos.y;
  harrow.landingOpening = OPENING;
  sim.setState(harrow, 'airborne', duration, CROWN_COUNTER);

  bus.emit('arenaMechanismOpened', { action: CROWN_COUNTER, enemy: harrow, point: vane.clone() });
  emitCounter(harrow, 'release', at, duration);
}

export function landCrownCounter(sim: Sim, harrow: Mob, duration: number): void {
  // Let the coat and boots lead a short skid without sliding past the safe opening.
  harrow.kv.multiplyScalar(0.2);
  sim.setState(harrow, 'stagger', duration, CROWN_COUNTER);
  emitCounter(harrow, 'land', harrow.pos, duration);
}

function emitCounter(harrow: Mob, phase: 'release' | 'land', at: Vector3, duration: number): void {
  bus.emit('crownGaleCounter', {
    enemy: harrow, phase, vane: harrow.aux2.clone(),
    from: harrow.aux.clone(), landing: at.clone(), duration,
  });
}
