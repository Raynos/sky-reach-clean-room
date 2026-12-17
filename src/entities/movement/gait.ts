import { Vector3 } from 'three';
import type { Platform } from '../../game/contracts';
import { angleDelta, clamp, damp, lerp, smoothstep } from '../../util/noise';
import type { Rig } from '../rig';
import { Foot, type Floor } from './foot';

const up = new Vector3(0, 1, 0), target = new Vector3(), local = new Vector3(), hips = new Vector3();
const tau = 2 * Math.PI;
const median = (a: number, b: number, c: number) => Math.max(Math.min(a, b), Math.min(c, Math.max(a, b)));

/** The lead's stride clock follows displacement over the support, including
 * the short steps the controller actually takes uphill or beside a wall.
 * It never writes to the controller, the deck or the gameplay pose. */
export class GroundGait {
  readonly feet = [new Foot(1, 'legL', 'shinL', 'footL'), new Foot(-1, 'legR', 'shinR', 'footR')];
  private readonly previous = new Vector3();
  private readonly plane = new Vector3();
  private deck: Platform | null = null;
  private yaw = 0;
  private lastSpeed = 0;
  private priorSpeed = 0;
  private lastVy = 0;
  private moving = false;
  private readonly landing = new Vector3();
  private sag = 0;
  private impulse = 0;
  private height = .88;
  private gap = .03;
  rise = 0;
  private run = 0;
  private loading = 0;
  private stride = 0;
  private strike?: Foot;
  contact?: { pos: Vector3; handle: number };
  active = false;
  weight = 0;
  speed = 0;
  pace = 0;
  phase = 0;
  turn = 0;
  pivot = 0;
  drive = 0;
  shift = 0;

  /** Heel-down on the left, then the right half a cycle later. The arm
   * reaches its extreme just before the opposite heel touches. */
  get arms(): number { return tau * (this.phase + .30); }

  track(dt: number, pos: Vector3, yaw: number, vy: number, standing: boolean,
    deck: Platform | null, normal: Vector3, floor: Floor, freeTurn = true): void {
    this.contact = this.strike = undefined;
    this.weight = clamp(this.weight + dt * (standing ? 11 : -9), 0, 1);
    if (!standing || dt <= 0) {
      this.lastVy = vy;
      this.previous.copy(pos);
      this.pivot = damp(this.pivot, 0, 23, dt);
      this.active = false;
      return;
    }
    // Carry stored contacts with the very same rigid motion as the player.
    if (this.active && this.deck && this.deck === deck) {
      this.yaw += deck.carry(this.previous);
      for (const f of this.feet) if (f.down || f.predicted) {
        target.copy(f.anchor).add(f.normal);
        deck.carry(target);
        f.heading += deck.carry(f.anchor);
        f.normal.subVectors(target, f.anchor).normalize();
      }
    }
    const distance = Math.hypot(pos.x - this.previous.x, pos.z - this.previous.z);
    const reset = !this.active || distance > .94 || Math.abs(pos.y - this.previous.y) > .65;
    const landing = !this.active && this.lastVy < -1 && distance <= 12 * dt;
    const measured = reset && !landing ? 0 : Math.min(12, distance / dt);
    const v = reset ? measured : median(measured, this.lastSpeed, this.priorSpeed);
    const wasMoving = this.moving;
    if (reset) {
      this.impulse = Math.min(3.35, Math.max(0, -this.lastVy - 2) * .29);
      this.lastVy = this.sag = this.stride = 0;
      this.pace = this.speed = this.lastSpeed = this.priorSpeed = v;
      this.turn = this.drive = this.shift = this.loading = this.run = this.rise = 0;
    }
    this.active = true;
    this.moving = v > (wasMoving ? .13 : .22);
    // Allow the eyes to lead a fast reversal. Cap only the visual root's
    // twist and surrender facing immediately to weapon and interaction poses.
    const delta = reset ? 0 : angleDelta(this.yaw, yaw);
    this.pivot = freeTurn ? clamp(clamp(delta, -17 * dt, 17 * dt) - delta, -.86, .86) * this.weight : 0;
    yaw += this.pivot;
    this.turn = damp(this.turn, clamp((delta + this.pivot) / (dt * 10), -1, 1), 14, dt);
    this.drive = damp(this.drive, clamp((v - this.speed) / (dt * 51), -1, 1), 16, dt);
    this.speed = v;
    this.pace = damp(this.pace, v, 14, dt);
    this.priorSpeed = this.lastSpeed;
    this.lastSpeed = measured;
    this.deck = deck;
    this.yaw = yaw;
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    const dx = pos.x - this.previous.x, dz = pos.z - this.previous.z;
    const side = distance > 1e-5 ? clamp((dx * cos - dz * sin) / distance, -.45, .45) : 0;
    const ahead = Math.sqrt(1 - side * side);
    const plane = normal.y > .65 ? normal : up;
    const n = this.plane.copy(plane).applyAxisAngle(up, -yaw);
    // Start with the controller's 34 cm foot ball. Once there's support,
    // follow the actual clearance, including a snap flush to the boards.
    if (reset || this.moving) this.gap = .03 + .37 * (1 / n.y - 1);
    if (!reset) for (const f of this.feet) {
      if ((!f.down && !f.predicted) || f.normal.dot(plane) < .997) continue;
      const height = target.subVectors(pos, f.anchor).dot(f.normal) / f.normal.y;
      if (Math.abs(height - this.gap) < .1) this.gap = height;
      break;
    }
    const grade = clamp(-(n.x * side + n.z * ahead) / (.6 * n.y), -1, 1);
    // A fast descent can leave the lip completely. Take weight under
    // the hips on re-entry, before reaching down the slope again.
    this.rise = landing ? grade : damp(this.rise, grade, 16, dt);
    if (landing) this.weight = Math.max(this.weight, .48 - .40 * Math.min(0, grade));
    const run = this.run = damp(this.run, smoothstep(1.65, 5.5, v), 17, dt);
    // Two contacts per stride. Preserve the footstep cadence at pace.
    const hz = (2.1 + .42 * v) / 2;
    const span = .741 - .046 * run - .20 * Math.abs(this.rise);
    const duty = this.moving ? Math.min(.62, span * hz / v) : 0;
    const travel = v * duty / hz;
    const descent = Math.max(0, -this.rise);
    const lead = travel * (.428 - .032 * run + .213 * this.rise - .145 * descent);
    this.stride = damp(this.stride, travel / span, 18, dt);
    const heel = -.107 + .05 * run + .04 * this.rise - .105 * descent;
    const newlyMoving = this.moving && !wasMoving && !landing;
    if (newlyMoving) {
      this.phase = this.feet[0].ankle.z > this.feet[1].ankle.z ? .30 : .80;
    }
    // A stop can arrive in flight. Let the leading boot catch the body,
    // transfer the weight, then collect the other foot in its own time.
    if (!reset && wasMoving && !this.moving && !this.feet[0].down && !this.feet[1].down) {
      const catchFoot = this.feet[this.phase < .5 ? 1 : 0];
      catchFoot.catching = true;
      catchFoot.lead = clamp(catchFoot.ankle.z, -.14, .20);
    }
    const increment = this.moving && !landing ? hz * dt : 0;
    this.phase = landing ? 0 : (this.phase + increment) % 1;
    let stepping = !this.feet[0].down || !this.feet[1].down;
    for (const f of this.feet) {
      const sign = f.side;
      const cycle = (this.phase + (sign > 0 ? 0 : .5)) % 1;
      const strike = this.moving && cycle < increment;
      if (strike && measured > .13) this.strike = f;
      if (newlyMoving) {
        // On the first step unweight the back foot before the first push.
        if (cycle > .5 || !f.down) f.lift(cycle, lead);
        f.catching = false;
        f.settling = 0;
      }
      if (!f.down && this.moving) f.lead = damp(f.lead, lead, 28, dt);
      const width = sign * (this.moving ? .113 - .023 * run : .146);
      const toeOut = sign * (this.moving ? .09 - .055 * run : .175);
      let forward = f.catching && !reset ? f.lead : sign * .056;
      if (this.moving) {
        forward = f.lead - (strike ? cycle * v / hz : 0);
        if (landing) forward = sign > 0 ? .72 * lead - .05 * descent : -.18;
      }
      local.set(width + side * forward, 0, ahead * forward);
      local.x = sign * clamp(local.x * sign, .071, .24);
      local.y = -this.gap - local.dot(n) / n.y;
      if (reset || strike || f.settling >= 1) {
        target.copy(local).applyAxisAngle(up, yaw).add(pos);
        f.sample(target, plane, yaw + toeOut, floor);
        f.down = true;
        f.catching = false;
        f.settling = 0;
        f.pitch = this.moving ? landing && sign < 0 ? .5 : heel : 0;
      }
      if (f.down) {
        const u = this.moving ? Math.min(1, cycle / duty) : 0;
        const behind = (pos.x - f.anchor.x) * sin + (pos.z - f.anchor.z) * cos;
        const push = Math.max(smoothstep(.52, 1, u), smoothstep(.12, .37, behind));
        const pitch = heel * (this.moving ? 1 - smoothstep(0, .27, u) : 0) + (.48 + .24 * run - .38 * descent) * push;
        const roll = this.moving && Math.abs(this.turn) > .43 ? Math.max(f.pitch, pitch) : pitch;
        // The frame can straddle toe-off. Solve at the release point,
        // especially on a fast descent at 30 Hz.
        const late = increment ? clamp(cycle - duty, 0, increment) : 0;
        const base = late ? target.lerpVectors(pos, this.previous, late / increment) : pos;
        f.stance(base, yaw, clamp(roll, f.pitch - 8 * dt, f.pitch + 16 * dt), dt);
        if (this.moving) {
          if (cycle >= duty || behind > .465 - .20 * Math.max(0, this.rise) || (landing && sign < 0)) f.lift(cycle - late, lead);
        } else if (!stepping && (Math.abs(angleDelta(yaw + toeOut, f.heading)) > .40 ||
          Math.hypot(local.x - f.ankle.x, local.z - f.ankle.z) > .083)) {
          f.lift(0, 0);
          stepping = true;
        }
      }
      if (f.down) continue;
      if (!this.moving) {
        if (!f.settling) f.lift(0, f.lead);
        f.settling = Math.min(1, f.settling + dt / (f.catching ? .075 : .205));
      }
      const t = this.moving ? (cycle - f.start) / (1 - f.start) : f.settling;
      const length = f.start > .67 ? .33 : 1;
      const incline = this.landing.copy(n);
      if (t > .72) {
        // See the landing before the weight arrives, including a change
        // of pitch where a ramp meets its deck.
        const left = this.moving ? Math.min(.38, (1 - cycle) * v / hz) : 0;
        target.set(local.x + side * left, local.y + .6 * grade * left, local.z + ahead * left);
        target.applyAxisAngle(up, yaw).add(pos);
        if (!f.predicted) {
          f.sample(target, plane, yaw + toeOut, floor, true);
          f.predicted = true;
        }
        const ease = smoothstep(.72, .96, t);
        const correction = target.sub(f.anchor).dot(f.normal) / f.normal.y;
        if (Math.abs(correction) < .18) {
          local.y -= correction * ease;
          incline.lerp(target.copy(f.normal).applyAxisAngle(up, -yaw), ease).normalize();
        }
      }
      f.swing(t, local, incline, toeOut, this.moving ? heel : 0, run,
        this.moving ? length * this.stride : 0, side, ahead);
    }

    this.previous.copy(pos);
    const support = this.moving ? Math.cos(tau * (this.phase - duty * .45))
      : Math.sin(Math.PI * this.feet[1].settling) - Math.sin(Math.PI * this.feet[0].settling);
    this.shift = damp(this.shift, support, 28, dt);
    this.loading = damp(this.loading, this.moving ? support * support : 0, 42, dt);
    // Critically damped landing. The exact update also handles slow motion.
    const c = this.impulse + 16 * this.sag, decay = Math.exp(-16 * dt);
    this.sag = (this.sag + c * dt) * decay;
    this.impulse = (this.impulse - 16 * c * dt) * decay;
  }

  apply(rig: Rig, dt: number, weight: number): void {
    if (weight < .001) return;
    const pelvis = rig.bone('hips'), q = pelvis.quaternion;
    hips.set(pelvis.position.x + this.shift * (.043 - .022 * this.run),
      0, .016 * this.drive - .048 * Math.max(0, this.rise));
    const neutral = .919 - this.gap;
    const wanted = neutral - this.loading * (.032 + .026 * this.run) - this.sag
      + .024 * this.rise + .040 * Math.min(0, this.drive);
    const ceiling = Math.min(this.feet[0].ceiling(rig, hips, q), this.feet[1].ceiling(rig, hips, q));
    const goal = Math.max(neutral - .165, Math.min(wanted, ceiling));
    this.height = clamp(goal, this.height - 1.55 * dt, this.height + 1.34 * dt);
    hips.y = this.height;
    for (const f of this.feet) f.solve(rig, hips, q, weight);
    pelvis.position.lerp(hips, weight);
    if (this.strike && weight > .94) this.contact = this.strike.impact(rig);
  }
}
