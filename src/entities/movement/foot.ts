import { Quaternion, Vector3 } from 'three';
import type { Physics } from '../../core/physics';
import { angleDelta, clamp, lerp, smoothstep } from '../../util/noise';
import type { Rig } from '../rig';

const up = new Vector3(0, 1, 0), down = new Vector3(0, -1, 0), right = new Vector3(1, 0, 0);
const point = new Vector3(), normal = new Vector3(), pivot = new Vector3(), spin = new Quaternion();
const from = new Vector3(), axis = new Vector3(), bend = new Vector3(), to = new Vector3();
const upper = new Quaternion(), lower = new Quaternion(), joint = new Quaternion();

export type Floor = Pick<Physics, 'cast' | 'lastHandle'>;

/** A heeled boot pivots on the heel block at impact and on the welt at
 * push-off. Rotating about the ankle would drive the toe through the floor.
 * A steep ascent takes weight on the forefoot, keeping the ankle mobile. */
function pivotBoot(ankle: Vector3, sole: Quaternion, n: Vector3, turn: number, pitch: number): void {
  sole.setFromUnitVectors(up, n).multiply(spin.setFromAxisAngle(up, turn));
  const climb = smoothstep(.05, .54, -n.z);
  const roll = lerp(pitch, .405 + .63 * Math.max(0, pitch), climb);
  const h = .09 - .01 * smoothstep(0, .10, roll);
  const z = roll < 0 ? -.060 : .164;
  ankle.add(pivot.set(0, 0, z).applyQuaternion(sole));
  sole.multiply(spin.setFromAxisAngle(right, roll));
  ankle.sub(pivot.set(0, -h, z).applyQuaternion(sole));
}

/** One boot on the Warden's rig. Anchor and normal travel with the support.
 * Ankle, sole and the arc during recovery are local to her facing. */
export class Foot {
  readonly anchor = new Vector3();
  readonly normal = new Vector3();
  heading = 0;
  readonly ankle = new Vector3();
  readonly sole = new Quaternion();
  private readonly launch = new Vector3();
  private readonly release = new Quaternion();
  down = false;
  start = 0;
  settling = 0;
  pitch = 0;
  lead = 0;
  predicted = false;
  catching = false;
  private turn = 0;
  private heelSurface = -1;
  private toeSurface = -1;

  constructor(readonly side: number, readonly thigh: string, readonly shin: string, readonly boot: string) {}

  /** Sample before and at each strike. The capsule's plane bridges cracks,
   * ledges and vertical faces which aren't legal places to put a sole. */
  sample(target: Vector3, plane: Vector3, facing: number, floor: Floor, forecast = false): void {
    const last = floor.lastHandle;
    // Fit a tangent across the heel and toe. At the top of a ramp these
    // can be on different boards even when the controller is still level.
    axis.set(Math.sin(facing), 0, Math.cos(facing));
    point.copy(target).addScaledVector(axis, forecast ? 0 : -.06).y += .32;
    const d = floor.cast(point, down, .64, undefined, normal);
    this.anchor.copy(target);
    this.normal.copy(plane);
    this.heelSurface = this.toeSurface = -1;
    if (d >= 0 && Math.abs(.32 - d) < .19 && normal.y > .68) {
      this.heelSurface = this.toeSurface = floor.lastHandle;
      this.normal.copy(normal);
      this.anchor.y += .32 - d;
      if (!forecast) {
        const toe = floor.cast(point.addScaledVector(axis, .224), down, .64, undefined, normal);
        const slope = -this.normal.dot(axis) / this.normal.y;
        const supported = toe >= 0 && Math.abs(d - toe) < .202 && normal.y > .68;
        if (supported) this.toeSurface = floor.lastHandle;
        const grade = supported ? (d - toe) / .224 : slope;
        this.normal.addScaledVector(axis, this.normal.y * (slope - grade)).normalize();
        this.anchor.y += .060 * grade;
      }
    }
    floor.lastHandle = last;
    this.heading = facing;
  }

  /** Locate the actual impact after the pose, using the same contact
   * plane as the solve. A snapshot is needed only on footfalls. */
  impact(rig: Rig) {
    const boot = rig.bone(this.boot);
    const pos = boot.localToWorld(new Vector3(0, -.09, -.060));
    const toe = point.set(0, -.08, .164).applyMatrix4(boot.matrixWorld);
    const forefoot = toe.dot(this.normal) < pos.dot(this.normal);
    if (forefoot) pos.copy(toe);
    pos.y -= point.subVectors(pos, this.anchor).dot(this.normal) / this.normal.y;
    return { pos, handle: forefoot ? this.toeSurface : this.heelSurface };
  }

  stance(pos: Vector3, yaw: number, pitch: number, dt: number): void {
    const bearing = angleDelta(yaw, this.heading);
    this.turn = clamp(clamp(bearing, -.66, .66), this.turn - 15 * dt, this.turn + 15 * dt);
    const sole = this.sole, ankle = this.ankle;
    this.pitch = pitch;
    normal.copy(this.normal).applyAxisAngle(up, -yaw);
    ankle.subVectors(this.anchor, pos).applyAxisAngle(up, -yaw);
    pivotBoot(ankle, sole, normal, this.turn, pitch);
    // The ankle can come around a stationary toe during a reversal. Limit
    // the twist seen by the knee, then give if the boots would cross.
    if (Math.abs(bearing - this.turn) > .001) {
      point.set(Math.sin(bearing) - Math.sin(this.turn), 0, Math.cos(bearing) - Math.cos(this.turn));
      point.applyQuaternion(spin.setFromUnitVectors(up, normal));
      ankle.addScaledVector(point, .164 * smoothstep(.01, .14, pitch));
    }
    ankle.x = this.side * clamp(ankle.x * this.side, .055, .34);
  }

  lift(start: number, lead: number): void {
    this.down = false;
    this.start = start;
    this.lead = lead;
    this.predicted = false;
    this.launch.copy(this.ankle);
    this.release.copy(this.sole);
  }

  /** Follow-through behind the hip, folded recovery, then reach under the
   * advancing body with the heel. Swing gets shorter as the rider brakes. */
  swing(t: number, end: Vector3, n: Vector3, heading: number, heel: number, run: number,
    stride: number, dx: number, dz: number): void {
    const arc = Math.sin(t * Math.PI);
    this.turn = heading;
    const reach = -arc * Math.cos(t * Math.PI) * stride * (.158 + .126 * run);
    pivotBoot(end, this.sole, n, heading, heel);
    this.ankle.lerpVectors(this.launch, end, smoothstep(.085, .86, t));
    this.ankle.x += dx * reach + this.side * arc * .014;
    this.ankle.x = this.side * Math.max(.056, this.ankle.x * this.side);
    this.ankle.z += dz * reach;
    this.ankle.y += arc * (this.catching ? 0 : .058 + stride * (.029 + .242 * run)) * (1.30 - .6 * t)
      + Math.max(0, -n.z * reach / n.y);
    this.sole.slerp(this.release, 1 - smoothstep(.18, .9, t));
    this.sole.multiply(spin.setFromAxisAngle(right, arc * stride * (.19 + .39 * run)));
  }

  /** Highest pelvis compatible with the ankle without straightening the
   * knee. The pelvis can give only so far at ledges and on abrupt turns. */
  ceiling(rig: Rig, hips: Vector3, pelvis: Quaternion): number {
    from.copy(rig.bone(this.thigh).position).applyQuaternion(pelvis);
    const dx = this.ankle.x - hips.x - from.x, dz = this.ankle.z - hips.z - from.z;
    return this.ankle.y - from.y + Math.sqrt(Math.max(0, .797 ** 2 - dx * dx - dz * dz));
  }

  /** Two rigid segments in the knee's plane. Solve from the bind lengths
   * each frame and ease into the limit before full extension. */
  solve(rig: Rig, hips: Vector3, pelvis: Quaternion, weight: number): void {
    const thigh = rig.bone(this.thigh), shin = rig.bone(this.shin), boot = rig.bone(this.boot);
    from.copy(thigh.position).applyQuaternion(pelvis).add(hips);
    axis.subVectors(this.ankle, from);
    const a = shin.position.length(), b = boot.position.length();
    const limit = a + b - .021;
    const span = axis.length();
    const d = span > limit ? limit + .016 * (1 - Math.exp((limit - span) / .016)) : Math.max(.20, span);
    const along = (d * d + a * a - b * b) / (2 * d);
    const height = Math.sqrt(Math.max(0, a * a - along * along));
    axis.normalize();
    // The kneecap follows the laces in yaw only. It must not flip as the
    // toe rolls down, or point across the body during a tight pivot.
    bend.set(1, 0, 0).applyQuaternion(this.sole);
    const facing = clamp(Math.atan2(-bend.z, bend.x), -.46, .46);
    spin.setFromAxisAngle(up, facing);
    bend.set(0, 0, 1).applyQuaternion(spin);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    to.copy(axis).multiplyScalar(along).addScaledVector(bend, height).normalize();
    upper.setFromUnitVectors(point.copy(shin.position).normalize().applyQuaternion(spin), to).multiply(spin);
    to.copy(axis).multiplyScalar(d - along).addScaledVector(bend, -height).normalize();
    lower.setFromUnitVectors(point.copy(boot.position).normalize().applyQuaternion(spin), to).multiply(spin);
    thigh.quaternion.slerp(joint.copy(pelvis).invert().multiply(upper), weight);
    shin.quaternion.slerp(joint.copy(upper).invert().multiply(lower), weight);
    joint.copy(lower).invert().multiply(this.sole);
    // Let the boot follow the shin through recovery, particularly coming
    // off a steep downhill. The ankle can't fold as far as the knee.
    to.set(0, 0, 1).applyQuaternion(joint);
    const pitch = Math.atan2(-to.y, to.z);
    joint.premultiply(spin.setFromAxisAngle(right, clamp(pitch, -.61, .82) - pitch));
    boot.quaternion.slerp(joint, weight);
  }
}
