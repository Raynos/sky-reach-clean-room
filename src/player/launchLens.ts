import { Vector3 } from 'three';
import { damp, lerp, smoothstep } from '../util/noise';

/** A shoulder change for the short run under the cloth. The control
 * heading stays on the pier. The normal collision sweep follows this.
 * Give up the shot if the player goes elsewhere or takes the camera. */
export class LaunchLens {
  private readonly origin = new Vector3();
  private readonly point = new Vector3();
  private age = 0;
  private initial = false;
  private watching = false;
  private weight = 0;

  bench(origin: Vector3, preview = false): void {
    this.origin.copy(origin);
    this.initial = preview;
    this.watching = true;
    this.age = 0;
    if (preview) this.weight = 1;
  }

  leave(immediate = false): void {
    this.watching = this.initial = false;
    if (immediate) this.weight = 0;
  }

  tick(unfurlAge: number): void {
    if (!this.watching) return;
    if (unfurlAge > 0) {
      this.initial = false;
      this.age = unfurlAge;
    } else if (!this.initial) {
      this.leave();
    }
  }

  /** Move the eye and its forward vector together. Return extra FOV in degrees. */
  look(dt: number, feet: Vector3, eye: Vector3, dir: Vector3, portrait: boolean, motion: number): number {
    if (!this.watching && this.weight < .001) return 0;
    const x = feet.x - this.origin.x, z = feet.z - this.origin.z;
    const distance = Math.hypot(x + 14.9, z + 3.9);
    if (x < -17.5 || x > 7.4 || Math.abs(z + 3.9) > 3.61 || Math.abs(feet.y - this.origin.y) > .72 ||
        (this.initial && distance > .38)) this.leave();
    this.weight = damp(this.weight, this.watching ? 1 : 0, this.watching ? 8.1 : 14, dt);
    if (this.weight < .001 || motion <= 0) return 0;

    const age = this.age, w = this.weight * motion;
    const cast = smoothstep(.045, .943, age) * smoothstep(.11, .72, distance);
    // Watch the three strikes over the Warden's shoulder if she waits.
    // A running start needs the gap between the two people in the frame.
    const linger = smoothstep(.037, .563, age) * (1 - smoothstep(1.09, 1.754, age)) *
      (1 - smoothstep(.05, 2.5, distance));
    const hammer = (1 - smoothstep(1.07, 2.023, age)) * w;
    const spread = smoothstep(1.31, 2.095, age) * (1 - smoothstep(2.39, 3.093, age)) * w;
    // Keep the street lens out of the shop posts until she runs clear.
    const street = smoothstep(3.7, 7.7, x + 14.9);
    this.point.set(-6.32, .942, .204).add(feet);
    eye.lerp(this.point, spread * street);
    const dx = lerp(-16.803, portrait ? -17.83 : -16.89, cast);
    const dz = lerp(-2.63, portrait ? .64 : -2.11, cast);
    this.point.set(lerp(dx, -16.16, linger), lerp(1.73, 1.925, cast * (1 - linger)),
      lerp(dz, -2.69, linger)).add(this.origin);
    eye.lerp(this.point, hammer);

    const yaw = lerp(lerp(portrait ? 2.393 : 2.372, portrait ? 2.353 : 2.147, cast), 2.564, linger);
    this.point.set(Math.sin(yaw), -.084 - .159 * linger, Math.cos(yaw));
    dir.lerp(this.point, hammer);
    this.point.set(1, lerp(-.135, portrait ? .241 : .263, street), .083);
    dir.lerp(this.point, spread * (.52 + .48 * street)).normalize();
    return (hammer + spread) * (portrait ? 23 : 11);
  }
}
