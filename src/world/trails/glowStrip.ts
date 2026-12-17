import type { Vector3 } from 'three';
import { glowBridgeApproach, type Way } from '../ways';

/** The two beacons frame a straight, rideable chord. Its height comes
 * entirely from the board's suspension and the physical arch of light. */
export class GlowStrip {
  readonly entry: Vector3;
  readonly exit: Vector3;
  readonly start: Vector3;
  readonly yaw: number;
  readonly x: number;
  readonly z: number;
  readonly length: number;

  constructor(readonly way: Way, reversed: boolean) {
    this.entry = (reversed ? way.to : way.from).pos;
    this.exit = (reversed ? way.from : way.to).pos;
    this.start = glowBridgeApproach(way, reversed);
    const x = this.exit.x - this.entry.x, z = this.exit.z - this.entry.z;
    this.length = Math.hypot(x, z);
    this.x = x / this.length;
    this.z = z / this.length;
    this.yaw = Math.atan2(x, z);
  }

  along(p: Vector3): number {
    return (p.x - this.entry.x) * this.x + (p.z - this.entry.z) * this.z;
  }

  across(p: Vector3): number {
    return (p.x - this.entry.x) * this.z - (p.z - this.entry.z) * this.x;
  }

  ready(p: Vector3): boolean {
    if (Math.abs(p.y - this.entry.y) > 1.75 || Math.abs(this.across(p)) > 1.42) return false;
    const s = this.along(p);
    return s >= -8 && s <= .55 && this.way.open();
  }

  /** Only a stride *toward* the light launches. Passing across the road,
   * standing still or returning from the bridge leaves the board stowed. */
  walkingOut(p: Vector3, intent: Vector3, velocity: Vector3): boolean {
    return this.ready(p) && this.along(p) >= -3.35 &&
      intent.x * this.x + intent.z * this.z > Math.max(.19, .73 * intent.length()) &&
      velocity.x * this.x + velocity.z * this.z > 1;
  }
}
