import type { Group } from 'three';
import type { Zone } from '../zone';
import { ease } from '../kitewick/craft';
import { hinge, lowerYard, yardPitch } from './yard';

function advance(fraction: number, open: boolean, duration: number, dt: number): number {
  if (!dt) return open ? 1 : 0;
  return Math.min(1, Math.max(0, fraction + (open ? dt : -dt) / duration));
}

/** Sync after the main hull. A whole-ship reveal or restore is a pose,
 * so it never imparts the hidden berth's velocity to a rider. */
export function installGullGear(z: Zone, ship: Group) {
  const yard = z.mover('gull_lower_yard', lowerYard);
  yard.node.name = 'Lower yard • port gangway';
  ship.add(yard.node);
  yard.node.position.copy(hinge);
  let bridge = 0;
  return (dt: number) => {
    const rpg = z.ctx?.rpg;
    bridge = advance(bridge, !!rpg?.flag('gull_yard'), 1.268, dt);
    const swing = ease(0, 1, bridge);
    yard.node.rotation.x = 1.031 + (yardPitch - 1.031) * swing;
    yard.plat.sync(dt || 1 / 60, !!dt);
  };
}
