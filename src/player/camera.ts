/**
 * Camera rig: a third-person action camera that folds smoothly into first
 * person whenever a ranged weapon is in hand, and back out again.
 */
import { MathUtils, Vector3, type PerspectiveCamera } from 'three';
import { LaunchLens } from './launchLens';
import type { Physics } from '../core/physics';
import type { Engine } from '../render/engine';
import { angleDelta, clamp, damp, dampAngle, lerp, smoothstep } from '../util/noise';

export interface CameraTarget {
  /** Feet position. */
  pos: Vector3;
  vel: Vector3;
  /** Facing (forward = sin, cos). */
  yaw: number;
  /** Eye height above the feet. */
  eye: number;
  riverBend?: Vector3;
  glowPitch?: number;
  /** The load behind a board in the lift. Leave steering in travel space. */
  tow?: Vector3;
  /** Deck centre while Kitewick sits on its four shoes. */
  mooring?: Vector3;
}

export type CamMode = 'follow' | 'board' | 'dive' | 'vehicle' | 'boss';

const _pivot = new Vector3();
const _dir = new Vector3();
const _want = new Vector3();
const _eye = new Vector3();
const _tmp = new Vector3();
const _sweep = new Vector3();

function direction(out: Vector3, yaw: number, pitch: number): Vector3 {
  const cp = Math.cos(pitch);
  return out.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
}

/** Room for the boom between the shipyard ground and the folded fins.
 * Follow the whole sightline under the hull. In either direction the
 * trailing eye leaves the truss later than the rider. */
function underDeck(deck: Vector3, feet: Vector3, direction: Vector3, distance: number) {
  const depth = deck.y - feet.y;
  if (depth <= 2.2 || depth >= 11) return 0;
  const x = direction.x * distance * .5, z = direction.z * distance * .5;
  const u = Math.abs(feet.x - deck.x - x) - Math.abs(x);
  const v = Math.abs(feet.z - deck.z - z) - Math.abs(z);
  const hall = (1 - smoothstep(19, 28, u)) * (1 - smoothstep(11, 18, v));
  const aisle = (1 - smoothstep(24, 30, u)) * (1 - smoothstep(2, 5, v));
  return Math.max(hall, aisle) * smoothstep(2.2, 3.66, depth) * (1 - smoothstep(7.4, 11, depth));
}

export class CameraRig {
  /** Camera look direction: forward = (sin yaw * cos pitch, sin pitch, cos yaw * cos pitch). */
  yaw = Math.PI / 2;
  pitch = -0.12;
  /** 0 = third person, 1 = first person. */
  fp = 0;
  /** Target for `fp`; the game sets this when a ranged weapon is drawn/holstered. */
  fpTarget = 0;
  /** 0..1 aim-down-sights. */
  ads = 0;
  adsTarget = 0;
  mode: CamMode = 'follow';
  /** Extra pull-back requested by the game (boss arenas, vistas). */
  extraDist = 0;
  /** Extra FOV (speed, dive). */
  fovKick = 0;
  /** Seconds since the player last steered the camera. */
  idleLook = 9;
  /** When set, the camera drifts to look at this point (lock-on / cinematic). */
  focus: Vector3 | null = null;
  focusWeight = 0;
  /** Scripted override: when > 0 the rig blends to `cinePos`/`cineLook`. */
  cine = 0;
  cineTarget = 0;
  /** How fast the rig blends to and from the scripted view; resets to 3.2 once it has let go. */
  cineRate = 3.2;
  readonly cinePos = new Vector3();
  readonly cineLook = new Vector3();

  readonly forward = new Vector3(0, 0, 1);
  readonly position = new Vector3();
  /** Where shots originate and what the crosshair points along. */
  readonly aimOrigin = new Vector3();
  readonly launch = new LaunchLens();
  private pivot = new Vector3();
  private dist = 5;
  private trauma = 0;
  private shakeT = 0;
  private recoilPitch = 0;
  private recoilYaw = 0;
  private bobT = 0;
  private landDip = 0;
  private inited = false;
  private roll = 0;
  private river = 0;
  private hauling = 0;
  private leadYaw = 0;
  private leadPitch = 0;
  rollTarget = 0;
  /** Scale camera roll, shake and landing dip for reduced-motion play. */
  motionScale = 1;

  constructor(
    private engine: Engine,
    private physics: Physics,
  ) {}

  get camera(): PerspectiveCamera {
    return this.engine.camera;
  }

  /** Apply look input (radians). */
  look(dyaw: number, dpitch: number): void {
    if (dyaw === 0 && dpitch === 0) return;
    this.yaw -= dyaw;
    this.pitch = clamp(this.pitch + dpitch, -1.45, 1.45);
    this.idleLook = 0;
    this.launch.leave();
  }

  /** The weapon reads look input before this frame’s camera update. */
  shotDirection(out: Vector3): Vector3 {
    return direction(out, this.yaw + this.recoilYaw, clamp(this.pitch + this.recoilPitch, -1.5, 1.5));
  }

  shake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }
  recoil(pitch: number, yaw = 0): void {
    this.recoilPitch += pitch;
    this.recoilYaw += yaw;
  }
  dip(amount: number): void {
    this.landDip = Math.min(0.6, this.landDip + amount);
  }
  snapBehind(yaw: number, pitch = -0.12): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.inited = false;
    this.hauling = this.river = this.leadPitch = this.leadYaw = 0;
  }

  update(dt: number, t: CameraTarget, moving: number): void {
    const cam = this.engine.camera;
    const portrait = cam.aspect < 1;
    this.idleLook += dt;
    this.fp = damp(this.fp, this.fpTarget, this.fpTarget > this.fp ? 9 : 7, dt);
    if (Math.abs(this.fp - this.fpTarget) < 0.002) this.fp = this.fpTarget;
    this.ads = damp(this.ads, this.adsTarget * this.fpTarget, 14, dt);
    this.cine = damp(this.cine, this.cineTarget, this.cineRate, dt);
    if (this.cine < 0.002 && this.cineTarget === 0) this.cineRate = 3.2;
    const fpE = smoothstep(0, 1, this.fp);

    const speed = Math.hypot(t.vel.x, t.vel.z);
    // ── auto-follow: one thumb is on the stick, so help it steer the view ──
    if (this.fpTarget === 0 && !this.focus) {
      const velYaw = Math.atan2(t.vel.x, t.vel.z);
      if (this.mode === 'board' || this.mode === 'vehicle') {
        if (speed > 3) {
          const k = (this.idleLook > 0.6 ? 2.4 : 0.5) * clamp(speed / 12, 0.3, 1.2);
          this.yaw = dampAngle(this.yaw, velYaw, k, dt);
        }
        if (t.glowPitch !== undefined && this.motionScale > 0) {
          const angle = clamp(t.glowPitch * .93 - .17, -.98, .41);
          this.pitch = damp(this.pitch, angle, 4.5 * smoothstep(.4, .83, this.idleLook), dt);
        } else if (this.idleLook > 1.2) this.pitch = damp(this.pitch, clamp(-0.16 + t.vel.y * 0.022, -0.75, 0.35), 1.6, dt);
      } else if (this.mode === 'dive') {
        if (this.idleLook > 0.8) this.pitch = damp(this.pitch, -0.95, 1.8, dt);
      } else if (speed > 1.5 && this.idleLook > 1.4 && moving > 0.3) {
        // swing gently behind sideways movement; never fight a player running toward the camera
        const d = angleDelta(this.yaw, velYaw);
        if (Math.abs(d) < 2.3) this.yaw += d * Math.min(1, dt * 0.85);
        this.pitch = damp(this.pitch, -0.14, 0.5, dt);
      }
    }
    if (this.focus && this.focusWeight > 0) {
      _tmp.copy(this.focus).sub(t.pos);
      const fy = Math.atan2(_tmp.x, _tmp.z);
      this.yaw = dampAngle(this.yaw, fy, 3.2 * this.focusWeight, dt);
    }
    this.yaw = MathUtils.euclideanModulo(this.yaw + Math.PI, Math.PI * 2) - Math.PI;

    // recoil springs back
    this.recoilPitch = damp(this.recoilPitch, 0, 9, dt);
    this.recoilYaw = damp(this.recoilYaw, 0, 9, dt);
    // Look into the next bend once the wind catches. Keep this separate from
    // input yaw/pitch so taking the low line never steers us back upstairs.
    const bend = t.riverBend;
    const riding = this.mode === 'board' && this.fpTarget === 0 && bend && bend.lengthSq() > 1;
    const guide = riding ? smoothstep(0.14, 0.42, this.idleLook) : 0;
    this.river = damp(this.river, riding ? 1 : 0, 5.8, dt);
    let turn = riding ? clamp(angleDelta(this.yaw, Math.atan2(bend.x, bend.z)), -1.3, 1.3) : 0;
    let nose = riding ? clamp(Math.atan2(bend.y, Math.hypot(bend.x, bend.z)) * 0.64 - 0.11, -0.52, 0.32) : 0;
    // On the long vertical pull, let the eye follow the tensioned thread
    // to the wing. Manual look and the final run back to the street win.
    const haul = t.tow && riding && this.motionScale > 0 ? smoothstep(1.1, 2.1, this.idleLook) *
      smoothstep(272, 295, t.pos.y) * (1 - smoothstep(413, 431, t.pos.y)) : 0;
    this.hauling = damp(this.hauling, haul, haul > 0 ? 3.7 : 5.8, dt);
    if (t.tow && this.hauling > 0.001) {
      _tmp.subVectors(t.tow, t.pos);
      const toTown = Math.atan2(_tmp.x, _tmp.z) + (portrait ? -.153 : .063);
      turn += angleDelta(this.yaw + turn, toTown) * this.hauling;
      const elevation = Math.atan2(_tmp.y + 9.67, Math.hypot(_tmp.x, _tmp.z));
      nose = lerp(nose, clamp(elevation, -.43, .07), this.hauling);
    }
    const fromYaw = this.leadYaw;
    this.leadYaw = angleDelta(0, dampAngle(this.leadYaw, turn * guide, guide > 0 ? 5 : 4.5, dt));
    if (t.tow) this.leadYaw = fromYaw + clamp(angleDelta(fromYaw, this.leadYaw), -dt * 2.28, dt * 2.28);
    this.leadPitch = damp(this.leadPitch, (nose - this.pitch) * guide, guide > 0 ? 7 : 4.5, dt);
    const yaw = this.yaw + this.recoilYaw + this.leadYaw * (1 - fpE);
    const pitch = clamp(this.pitch + this.recoilPitch + this.leadPitch * (1 - fpE), -1.5, 1.5);
    direction(_dir, yaw, pitch);
    this.forward.copy(_dir);

    // ── third-person boom ──
    const baseDist =
      this.mode === 'board' ? (portrait ? 7.4 : 6.6) : this.mode === 'dive' ? (portrait ? 8.5 : 7.5) : this.mode === 'vehicle' ? 11 : this.mode === 'boss' ? (portrait ? 7.4 : 7.0) : portrait ? 4.9 : 5.0;
    // Pull in gradually before the last outcrop. The game still
    // sweeps every eye move against the actual scenery below.
    const sail = this.hauling * (1 - smoothstep(360, 393, t.pos.y));
    const wantDist = (lerp(baseDist + this.extraDist + Math.min(2.2, speed * 0.07), portrait ? 5.3 : 5.0, this.river)
      + this.hauling * (portrait ? 8.1 : 11.2) + sail * (portrait ? 19.8 : 6.8)) * (1 - fpE);
    let pivotUp = this.mode === 'vehicle' ? 2.6 : lerp(portrait ? 1.85 : 1.6, t.eye, fpE);
    if (t.mooring && !this.focus && this.cineTarget === 0 && (this.mode === 'board' || this.mode === 'follow')) {
      const under = underDeck(t.mooring, t.pos, _dir, wantDist) * (1 - fpE);
      if (under > 0) {
        pivotUp = lerp(pivotUp, 1.105, under);
        const tilt = .167 * (1 - smoothstep(.19, .69, Math.abs(pitch)));
        direction(_dir, yaw, pitch + tilt * under);
        this.forward.copy(_dir);
      }
    }
    _pivot.set(t.pos.x, t.pos.y + pivotUp, t.pos.z);
    if (!this.inited) {
      this.pivot.copy(_pivot);
      this.dist = wantDist;
      this.inited = true;
    }
    // the pivot trails vertically a touch so jumps and landings read; horizontally it is tight
    const kx = lerp(26, 60, fpE);
    const ky = lerp(this.mode === 'follow' ? 11 : 16, 60, fpE);
    this.pivot.x = damp(this.pivot.x, _pivot.x, kx, dt);
    this.pivot.z = damp(this.pivot.z, _pivot.z, kx, dt);
    this.pivot.y = damp(this.pivot.y, _pivot.y, ky, dt);
    if (this.pivot.distanceToSquared(_pivot) > 400) this.pivot.copy(_pivot);

    // Leave a third of the frame to the Warden while hauling the town.
    const shoulder = (portrait ? 2.21 * this.hauling + 3.84 * sail : 0.55 + 6.42 * this.hauling) * (1 - fpE);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    _eye.copy(this.pivot);
    _eye.x -= rx * shoulder;
    _eye.z -= rz * shoulder;
    _sweep.subVectors(_eye, _pivot);
    const offset = _sweep.length();
    if (offset > 0.01) {
      _sweep.multiplyScalar(1 / offset);
      const safeOffset = this.physics.sweepSphere(_pivot, _sweep, offset, 0.16);
      if (safeOffset < offset) _eye.copy(_pivot).addScaledVector(_sweep, Math.max(0, safeOffset - 0.02));
    }

    // collision: sweep a small sphere from the pivot back along the boom
    let d = wantDist;
    if (wantDist > 0.05) {
      _want.copy(_dir).negate();
      // Leave room for the Warden's silhouette beside a wall. At doorways the
      // shoulder can clear the jamb while the centre of her back is hidden.
      // Stay inside the player's .34 m radius at the pivot. A larger
      // sweep begins embedded in a wall even when walking parallel to
      // it, reporting zero travel for a completely unobstructed boom.
      const follow = this.mode === 'follow' && fpE < .5;
      if (follow && offset > .04) {
        const centre = this.physics.sweepSphere(_pivot, _want, d, .275);
        if (centre < d) d = Math.max(0, centre - .05);
      }
      let hit = this.physics.sweepSphere(_eye, _want, d, .275);
      if (follow && offset > .04 && hit < 2.35 && hit < d) {
        // Tuck the shoulder at a jamb. Always test the shorter arc too.
        _eye.lerp(_pivot, (1 - smoothstep(.45, 2.35, hit)) * smoothstep(0, .75, d - hit));
        hit = this.physics.sweepSphere(_eye, _want, d, .275);
      }
      if (hit < d) d = Math.max(0, hit - .05);
    }
    // A wall can move into the boom in one frame. Cut to its clear side, then ease back out.
    this.dist = Math.min(d, damp(this.dist, d, 4.5, dt));
    if (fpE >= 0.999) this.dist = 0;

    this.position.copy(_eye).addScaledVector(_dir, -this.dist);
    this.landDip = damp(this.landDip, 0, 7, dt);
    this.position.y -= this.landDip * (1 - fpE * 0.5) * this.motionScale;

    // first-person head bob
    if (fpE > 0.5) {
      this.bobT += dt * speed * 1.9;
      const bob = Math.min(1, speed / 5) * fpE * (1 - this.ads * 0.7);
      this.position.y += Math.sin(this.bobT * 2) * 0.022 * bob;
      this.position.x += rx * Math.sin(this.bobT) * 0.016 * bob;
      this.position.z += rz * Math.sin(this.bobT) * 0.016 * bob;
    }
    if (this.fpTarget || this.focus || this.mode !== 'follow' || this.cineTarget > 0) this.launch.leave();
    const opening = this.launch.look(dt, t.pos, this.position, _dir, portrait, this.motionScale);
    if (opening > 0) this.forward.copy(_dir);

    // Check the final eye point after shoulder shift, landing dip and head bob.
    _sweep.subVectors(this.position, _pivot);
    const distance = _sweep.length();
    if (distance > 0.04) {
      _sweep.multiplyScalar(1 / distance);
      const safe = this.physics.sweepSphere(_pivot, _sweep, distance, 0.18);
      if (safe < distance) this.position.copy(_pivot).addScaledVector(_sweep, Math.max(0, safe - 0.015));
    }

    // shake
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    this.shakeT += dt * 38;
    const sh = this.trauma * this.trauma * this.motionScale;
    let sx = 0;
    let sy = 0;
    let sr = 0;
    if (sh > 0.0001) {
      sx = (Math.sin(this.shakeT * 1.3) + Math.sin(this.shakeT * 2.9 + 1.7)) * 0.5 * sh;
      sy = (Math.sin(this.shakeT * 1.7 + 4.1) + Math.sin(this.shakeT * 3.3)) * 0.5 * sh;
      sr = Math.sin(this.shakeT * 2.1 + 2.2) * sh;
    }

    cam.position.copy(this.position);
    _tmp.copy(this.position).add(_dir);
    cam.up.set(0, 1, 0);
    cam.lookAt(_tmp);
    cam.rotateX(sy * 0.05);
    cam.rotateY(sx * 0.05);
    this.roll = damp(this.roll, this.rollTarget * this.motionScale, 5, dt);
    cam.rotateZ(sr * 0.04 + this.roll);

    if (this.cine > 0.002) {
      const k = smoothstep(0, 1, this.cine);
      cam.position.lerp(this.cinePos, k);
      const q0 = cam.quaternion.clone();
      cam.lookAt(this.cineLook);
      cam.quaternion.slerpQuaternions(q0, cam.quaternion.clone(), k);
    }

    // field of view: wider in first person at the hip, tight when aiming, kicked by speed
    const tpFov = 56 + 13 * this.hauling + (portrait ? 9 : 0) * sail + opening;
    const fpFov = lerp(74, 46, this.ads);
    const fov = lerp(tpFov, fpFov, fpE) + this.fovKick * (1 - this.ads);
    if (Math.abs(this.engine.baseFov - fov) > 0.01) {
      this.engine.baseFov = fov;
      this.engine.applyFov();
    }
    this.aimOrigin.copy(cam.position);
  }
}
