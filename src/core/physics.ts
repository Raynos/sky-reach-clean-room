/**
 * Rapier wrapper: static world geometry, moving platforms, the kinematic
 * character body and the world queries the game systems use.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import { Euler, Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { Platform, WorldQuery } from '../game/contracts';
import { worldStamp, type StampWorld } from './worldStamp';
import { insideMesh, lineClear, overlapsInto, type P3 } from './unstuck-shared';

export { RAPIER };

/** Collision group bits. */
export const G = {
  WORLD: 1 << 0,
  PLATFORM: 1 << 1,
  PLAYER: 1 << 2,
  /** Glow bridges: only the hoverboard touches them. */
  GLOW: 1 << 3,
  /** Invisible walls for creatures only (arena rims) — unused by the player. */
  FENCE: 1 << 4,
} as const;

const groups = (member: number, filter: number) => ((member & 0xffff) << 16) | (filter & 0xffff);
const SOLID = G.WORLD | G.PLATFORM;
/** The gap the character controller keeps from what it touches. */
const SKIN = 0.03;
/** Repeated contacts indicate that the controller exhausted its slide steps. */
const JAM_HITS = 12;

const _ray = { origin: { x: 0, y: 0, z: 0 }, dir: { x: 0, y: -1, z: 0 } };
const _q = new Quaternion();
const _v = new Vector3();
const _slide = new Vector3();
const _s = new Vector3();
const _euler = new Euler(0, 0, 0, 'YXZ');
const _occlusionEdge = new Vector3();

/** A rigid moving piece of world that carries whatever stands on it. */
export class MovingPlatform implements Platform {
  readonly id: string;
  readonly object: Object3D;
  readonly body: RAPIER.RigidBody;
  private prev = new Matrix4();
  private delta = new Matrix4();
  private inverseDelta = new Matrix4();
  private invDt = 0;
  private yawDelta = 0;
  private prevYaw = 0;
  /** World-space velocity of the platform origin (m/s), for jump-off inheritance. */
  readonly velocity = new Vector3();
  private lastPos = new Vector3();

  constructor(id: string, object: Object3D, body: RAPIER.RigidBody) {
    this.id = id;
    this.object = object;
    this.body = body;
    object.updateMatrixWorld(true);
    this.prev.copy(object.matrixWorld);
    this.lastPos.setFromMatrixPosition(object.matrixWorld);
    this.prevYaw = Math.atan2(this.prev.elements[8], this.prev.elements[10]);
  }

  /** Call after moving `object` this frame. */
  sync(dt: number, carry = true): void {
    const o = this.object;
    o.updateMatrixWorld(true);
    o.matrixWorld.decompose(_v, _q, _s);
    // A reveal or load can move a hull from its hidden berth in a single tick.
    if (_v.distanceToSquared(this.lastPos) > 16 * 16) carry = false;
    this.delta.copy(this.prev).invert().premultiply(o.matrixWorld);
    if (!carry) this.delta.identity();
    this.inverseDelta.copy(this.delta).invert();
    this.invDt = carry ? 1 / Math.max(dt, 1e-4) : 0;
    this.prev.copy(o.matrixWorld);
    this.velocity.copy(_v).sub(this.lastPos).multiplyScalar(this.invDt);
    this.lastPos.copy(_v);
    this.body.setTranslation(_v, true);
    this.body.setRotation(_q, true);
    const yaw = Math.atan2(2 * (_q.w * _q.y + _q.x * _q.z), 1 - 2 * (_q.y * _q.y + _q.x * _q.x));
    let d = yaw - this.prevYaw;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    this.yawDelta = carry ? d : 0;
    this.prevYaw = yaw;
  }

  carry(pos: Vector3): number {
    pos.applyMatrix4(this.delta);
    return this.yawDelta;
  }

  /** World velocity at a point on the current deck, including lift from banking. */
  velocityAt(pos: Vector3, out: Vector3): Vector3 {
    return out.subVectors(pos, _s.copy(pos).applyMatrix4(this.inverseDelta)).multiplyScalar(this.invDt);
  }
}

interface PlatformBox {
  x: number; y: number; z: number;
  hx: number; hy: number; hz: number;
  yaw: number;
  pitch?: number;
  roll?: number;
  surface?: string;
}

export interface MoveResult {
  grounded: boolean;
  /** Collider handle under the feet, or -1. */
  groundHandle: number;
  groundNormal: Vector3;
  hitWall: boolean;
  hitCeiling: boolean;
}

export class Physics implements WorldQuery {
  readonly world: RAPIER.World;
  readonly cloudY: number;
  private platforms = new Map<number, MovingPlatform>();
  private surfaces = new Map<number, string>();
  private floorRecovery = new Set<number>();
  private locations = new Map<string, Vector3>();
  private kcc: RAPIER.KinematicCharacterController;
  private playerCollider: RAPIER.Collider;
  private playerBody: RAPIER.RigidBody;
  readonly playerRadius = 0.34;
  readonly playerHeight = 1.7;
  /** Wind field, installed by the traversal layer. */
  windFn: ((p: Vector3, out: Vector3) => Vector3) | null = null;
  readonly result: MoveResult = { grounded: false, groundHandle: -1, groundNormal: new Vector3(0, 1, 0), hitWall: false, hitCeiling: false };
  private fixedBody: RAPIER.RigidBody;
  private beforeStep: ((dt: number) => void)[] = [];
  private disposed = false;

  static async create(cloudY: number): Promise<Physics> {
    await RAPIER.init();
    return new Physics(cloudY);
  }

  private constructor(cloudY: number) {
    this.cloudY = cloudY;
    this.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.fixedBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.kcc = this.world.createCharacterController(SKIN);
    this.kcc.setUp({ x: 0, y: 1, z: 0 });
    this.kcc.enableAutostep(0.42, 0.2, false);
    this.kcc.setMaxSlopeClimbAngle((52 * Math.PI) / 180);
    this.kcc.setMinSlopeSlideAngle((46 * Math.PI) / 180);
    this.kcc.enableSnapToGround(0.35);
    this.kcc.setSlideEnabled(true);
    this.playerBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 300, 0));
    const half = this.playerHeight / 2 - this.playerRadius;
    this.playerCollider = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(half, this.playerRadius).setCollisionGroups(groups(G.PLAYER, 0)),
      this.playerBody,
    );
  }

  /** Release Rapier's world and its controllers when this simulation is retired. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.beforeStep.length = 0;
    this.windFn = null;
    this.platforms.clear();
    this.surfaces.clear();
    this.floorRecovery.clear();
    this.locations.clear();
    this.slim.clear();
    this.world.free();
  }

  // ── building the static world ──

  addTrimesh(
    vertices: Float32Array,
    indices: Uint32Array,
    opts: { group?: number; surface?: string; recoverFloorContact?: boolean } = {},
  ): RAPIER.Collider {
    const desc = RAPIER.ColliderDesc.trimesh(vertices, indices).setCollisionGroups(groups(opts.group ?? G.WORLD, 0xffff));
    const c = this.world.createCollider(desc, this.fixedBody);
    if (opts.surface) this.surfaces.set(c.handle, opts.surface);
    if (opts.recoverFloorContact) this.floorRecovery.add(c.handle);
    return c;
  }

  addCylinder(x: number, y: number, z: number, r: number, h: number): void {
    // A faceted prism, not a true cylinder: the character controller can land a few decimetres
    // *inside* a cylinder after a knock-up and then creep through it. Convex polyhedra hold.
    const segs = r > 3 ? 32 : r > 1 ? 16 : 10;
    const R = r / Math.cos(Math.PI / segs);
    const pts = new Float32Array(segs * 6);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const cx = Math.cos(a) * R;
      const cz = Math.sin(a) * R;
      pts.set([cx, h / 2, cz, cx, -h / 2, cz], i * 6);
    }
    const desc = (RAPIER.ColliderDesc.convexHull(pts) ?? RAPIER.ColliderDesc.cylinder(h / 2, r))
      .setTranslation(x, y + h / 2, z)
      .setCollisionGroups(groups(G.WORLD, 0xffff));
    const c = this.world.createCollider(desc, this.fixedBody);
    if (r <= 0.45) this.slim.add(c.handle);
  }

  /** Posts, poles, rails, slim trunks: solid underfoot and to the body, but the camera boom passes them (they dither at the lens). */
  private slim = new Set<number>();
  private notSlim = (c: RAPIER.Collider): boolean => !this.slim.has(c.handle);

  addBox(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, yaw = 0, opts: { group?: number; surface?: string } = {}): RAPIER.Collider {
    _q.setFromAxisAngle(_v.set(0, 1, 0), yaw);
    const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz)
      .setTranslation(cx, cy, cz)
      .setRotation(_q)
      .setCollisionGroups(groups(opts.group ?? G.WORLD, 0xffff));
    const c = this.world.createCollider(desc, this.fixedBody);
    if (opts.surface) this.surfaces.set(c.handle, opts.surface);
    // a stick: narrow in at least two of its three dimensions
    if ((hx <= 0.3 ? 1 : 0) + (hy <= 0.3 ? 1 : 0) + (hz <= 0.3 ? 1 : 0) >= 2) this.slim.add(c.handle);
    return c;
  }

  removeCollider(c: RAPIER.Collider): void {
    this.surfaces.delete(c.handle);
    this.floorRecovery.delete(c.handle);
    this.slim.delete(c.handle);
    this.platforms.delete(c.handle);
    this.world.removeCollider(c, false);
  }

  /**
   * A moving platform whose collision is a trimesh in the object's local
   * space. Move `object`, then call `platform.sync(dt)` each frame.
   */
  addPlatform(id: string, object: Object3D, vertices: Float32Array, indices: Uint32Array, surface = 'wood'): MovingPlatform {
    const p = this.makePlatform(id, object);
    this.addPlatformCollider(p, RAPIER.ColliderDesc.trimesh(vertices, indices), surface);
    return p;
  }

  /** Floors, walls and roofs with independent materials, all in one moving local frame. */
  addPlatformBoxes(id: string, object: Object3D, boxes: readonly PlatformBox[]): MovingPlatform {
    const p = this.makePlatform(id, object);
    for (const b of boxes) {
      _q.setFromEuler(_euler.set(b.pitch ?? 0, b.yaw, b.roll ?? 0));
      const box = RAPIER.ColliderDesc.cuboid(b.hx, b.hy, b.hz).setTranslation(b.x, b.y, b.z).setRotation(_q);
      const c = this.addPlatformCollider(p, box, b.surface ?? 'wood');
      if ((b.hx <= 0.3 ? 1 : 0) + (b.hy <= 0.3 ? 1 : 0) + (b.hz <= 0.3 ? 1 : 0) >= 2) this.slim.add(c.handle);
    }
    return p;
  }

  private makePlatform(id: string, object: Object3D): MovingPlatform {
    object.updateMatrixWorld(true);
    object.matrixWorld.decompose(_v, _q, _s);
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(_v.x, _v.y, _v.z).setRotation(_q));
    return new MovingPlatform(id, object, body);
  }

  private addPlatformCollider(p: MovingPlatform, desc: RAPIER.ColliderDesc, surface: string): RAPIER.Collider {
    const c = this.world.createCollider(desc.setCollisionGroups(groups(G.PLATFORM, 0xffff)), p.body);
    this.platforms.set(c.handle, p);
    this.surfaces.set(c.handle, surface);
    return c;
  }

  platformOf(handle: number): MovingPlatform | null {
    return this.platforms.get(handle) ?? null;
  }
  surfaceOf(handle: number): string {
    return this.surfaces.get(handle) ?? 'grass';
  }

  setLocation(id: string, p: Vector3): void {
    this.locations.set(id, p.clone());
  }

  step(dt: number): void {
    for (const move of this.beforeStep) move(dt);
    this.syncColliders(dt);
  }

  /** Commit a restored deck to collision queries before checking the
   * waking spot. The passage of time and gameplay ticks stay paused. */
  syncColliders(dt = 0): void {
    this.world.timestep = Math.max(dt, 1e-3);
    this.world.step();
  }

  onBeforeStep(move: (dt: number) => void): void {
    this.beforeStep.push(move);
  }

  // ── the player's body ──

  /**
   * Slide the player's capsule from `feet` by `delta`; writes the new feet
   * position back and fills `this.result`.
   */
  movePlayer(feet: Vector3, delta: Vector3, opts: { glow?: boolean; snap?: boolean } = {}): MoveResult {
    const half = this.playerHeight / 2;
    const mask = SOLID | (opts.glow ? G.GLOW : 0);
    const filter = groups(0xffff, mask);
    if (opts.snap === false) this.kcc.disableSnapToGround();
    else this.kcc.enableSnapToGround(0.35);
    let mv = this.playerMovement(feet.x, feet.y + half, feet.z, delta, filter);
    let slidDownWall = false;
    if (delta.y < -0.001 && mv.y > delta.y * 0.1 && !this.kcc.computedGrounded() &&
        this.kcc.numComputedCollisions() >= JAM_HITS) {
      const c = this.kcc.computedCollision(0);
      if (c && c.toi < 0.001 && Math.abs(c.normal1.y) < 0.001) {
        // Repeated hits at the skin of a vertical wall can consume a fall. Keep
        // gravity and slide along the wall with a millimetre of outward motion.
        const n = c.normal1;
        const outward = 0.001 - Math.min(delta.x * n.x + delta.z * n.z, 0);
        _slide.set(delta.x + n.x * outward, delta.y, delta.z + n.z * outward);
        const trial = this.playerMovement(feet.x, feet.y + half, feet.z, _slide, filter);
        slidDownWall = trial.y < mv.y - 0.001;
        mv = slidDownWall ? trial : this.playerMovement(feet.x, feet.y + half, feet.z, delta, filter);
      }
    }
    // A support contact can consume the entire move without reporting a wall.
    // A skin-width lift gives the slide another starting point. Apply it only if it frees
    // meaningful movement in the requested direction, so leaning into a wall cannot climb it.
    const want = Math.hypot(delta.x, delta.z);
    if (want > 1e-3 && delta.y <= 0 && Math.hypot(mv.x, mv.z) < want * 0.1) {
      const count = this.kcc.numComputedCollisions();
      const c = count > 0 ? this.kcc.computedCollision(0) : null;
      const needed = want * want * 0.15;
      const platform = c?.collider ? this.platformOf(c.collider.handle) : null;
      if (c && !platform && c.toi < 0.001 && c.normal1.y > 0.999 && delta.y < 0 && this.kcc.computedGrounded()) {
        // On flat terrain a downward grounding push can erase the tangent move.
        // Try from the same feet with only the tangent and keep real support.
        _slide.set(delta.x, 0, delta.z);
        const trial = this.playerMovement(feet.x, feet.y + half, feet.z, _slide, filter);
        mv = trial.y <= 0 && this.kcc.computedGrounded() && trial.x * delta.x + trial.z * delta.z >= needed
          ? trial : this.playerMovement(feet.x, feet.y + half, feet.z, delta, filter);
      }
      const floorJam = c?.collider && c.toi < 0.001 && (
        platform !== null || (c.normal1.y > 0.999 && this.floorRecovery.has(c.collider.handle))
      );
      if (c && c.normal1.y >= OPEN_SLOPE && (count >= JAM_HITS || floorJam) &&
          mv.x * delta.x + mv.z * delta.z < needed) {
        const deck = floorJam && count >= JAM_HITS && c.normal1.y > 0.999 ? platform : null;
        const x = feet.x + c.normal1.x * SKIN;
        let y = feet.y + c.normal1.y * SKIN;
        const z = feet.z + c.normal1.z * SKIN;
        let trial = this.playerMovement(x, y + half, z, delta, filter);
        // At Kitewick’s east fairlead the controller can exhaust all 20 contacts
        // on the same horizontal plane at both 0 and exactly one skin of clearance.
        // Only on a stationary deck, try inside that gap with the same progress test.
        if (deck && trial.x * delta.x + trial.z * delta.z < needed && deck.velocityAt(feet, _v).lengthSq() < 1e-8) {
          y = feet.y + SKIN * (2 / 3);
          trial = this.playerMovement(x, y + half, z, delta, filter);
        }
        if (trial.x * delta.x + trial.z * delta.z >= needed) {
          feet.set(x, y, z);
          mv = trial;
        } else {
          mv = this.playerMovement(feet.x, feet.y + half, feet.z, delta, filter);
        }
      }
    }
    feet.x += mv.x;
    feet.y += mv.y;
    feet.z += mv.z;
    const r = this.result;
    r.grounded = this.kcc.computedGrounded();
    // Safety net: the controller never pushes the capsule back out of ground it has sunk into
    // (a hard landing on a long frame leaves her centimetres deep, and then she can creep down
    // through the floor). Anything solid on her own axis between chest and feet is ground she
    // is standing in: lift her onto it.
    _ray.origin.x = feet.x;
    _ray.origin.y = feet.y + 0.9;
    _ray.origin.z = feet.z;
    _ray.dir.x = 0;
    _ray.dir.y = -1;
    _ray.dir.z = 0;
    const sunk = this.world.castRay(_ray as RAPIER.Ray, 0.88, false, undefined, groups(0xffff, mask));
    if (sunk) {
      feet.y += 0.9 - sunk.timeOfImpact;
      r.grounded = true;
    }
    r.hitWall = slidDownWall;
    r.hitCeiling = false;
    const n = this.kcc.numComputedCollisions();
    for (let i = 0; i < n; i++) {
      const c = this.kcc.computedCollision(i);
      if (!c) continue;
      const ny = c.normal1.y;
      if (ny < -0.5) r.hitCeiling = true;
      else if (Math.abs(ny) < 0.5) r.hitWall = true;
    }
    r.groundHandle = -1;
    if (r.grounded) {
      _ray.origin.x = feet.x;
      _ray.origin.y = feet.y + 0.5;
      _ray.origin.z = feet.z;
      _ray.dir.x = 0;
      _ray.dir.y = -1;
      _ray.dir.z = 0;
      const hit = this.world.castRayAndGetNormal(_ray as RAPIER.Ray, 1.2, false, undefined, groups(0xffff, mask));
      if (hit) {
        r.groundHandle = hit.collider.handle;
        r.groundNormal.set(hit.normal.x, hit.normal.y, hit.normal.z);
        if (r.groundNormal.y < 0) r.groundNormal.negate();
      } else {
        r.groundNormal.set(0, 1, 0);
      }
    }
    return r;
  }

  private playerMovement(x: number, y: number, z: number, delta: Vector3, filter: number): RAPIER.Vector {
    const center = { x, y, z };
    this.playerBody.setTranslation(center, false);
    this.playerCollider.setTranslation(center);
    this.kcc.computeColliderMovement(this.playerCollider, delta, undefined, filter);
    return this.kcc.computedMovement();
  }

  /** Ray for the player/camera (optionally including glow bridges). Returns distance or -1. */
  cast(origin: Vector3, dir: Vector3, maxDist: number, mask: number = SOLID, outNormal?: Vector3): number {
    _ray.origin.x = origin.x;
    _ray.origin.y = origin.y;
    _ray.origin.z = origin.z;
    _ray.dir.x = dir.x;
    _ray.dir.y = dir.y;
    _ray.dir.z = dir.z;
    if (outNormal) {
      const hit = this.world.castRayAndGetNormal(_ray as RAPIER.Ray, maxDist, false, undefined, groups(0xffff, mask));
      if (!hit) return -1;
      outNormal.set(hit.normal.x, hit.normal.y, hit.normal.z);
      this.lastHandle = hit.collider.handle;
      return hit.timeOfImpact;
    }
    const hit = this.world.castRay(_ray as RAPIER.Ray, maxDist, false, undefined, groups(0xffff, mask));
    if (!hit) return -1;
    this.lastHandle = hit.collider.handle;
    return hit.timeOfImpact;
  }
  /** Collider handle of the last successful `cast`. */
  lastHandle = -1;

  /** Sphere sweep for the camera boom. Returns the safe distance. */
  sweepSphere(origin: Vector3, dir: Vector3, maxDist: number, radius: number): number {
    const shape = this.sphereShape(radius);
    const hit = this.world.castShape(origin, { x: 0, y: 0, z: 0, w: 1 }, dir, shape, 0, maxDist, true, undefined, groups(0xffff, SOLID), undefined, undefined, this.notSlim);
    return hit ? hit.time_of_impact : maxDist;
  }
  private spheres = new Map<number, RAPIER.Ball>();
  private sphereShape(r: number): RAPIER.Ball {
    let s = this.spheres.get(r);
    if (!s) this.spheres.set(r, (s = new RAPIER.Ball(r)));
    return s;
  }

  // ── WorldQuery ──

  groundY(x: number, z: number, yFrom: number, maxDrop = 6): number | null {
    _ray.origin.x = x;
    _ray.origin.y = yFrom + 0.7;
    _ray.origin.z = z;
    _ray.dir.x = 0;
    _ray.dir.y = -1;
    _ray.dir.z = 0;
    const hit = this.world.castRay(_ray as RAPIER.Ray, maxDrop + 0.7, false, undefined, groups(0xffff, SOLID | G.FENCE));
    if (!hit) return null;
    this.lastHandle = hit.collider.handle;
    return yFrom + 0.7 - hit.timeOfImpact;
  }

  raycast(origin: Vector3, dir: Vector3, maxDist: number, outPoint?: Vector3, outNormal?: Vector3): number {
    const d = this.cast(origin, dir, maxDist, SOLID, outNormal);
    if (d >= 0 && outPoint) outPoint.copy(origin).addScaledVector(dir, d);
    return d;
  }

  lineOfSight(a: Vector3, b: Vector3): boolean {
    _v.subVectors(b, a);
    const len = _v.length();
    if (len < 1e-3) return true;
    _v.multiplyScalar(1 / len);
    return this.cast(a, _v, len, SOLID) < 0;
  }

  /** Screen cues use a solid span. An outer collider edge can leave the tell visible. */
  occludesCamera(from: Vector3, to: Vector3): boolean {
    _v.subVectors(to, from);
    const len = _v.length();
    if (len < 1e-3) return false;
    _v.multiplyScalar(1 / len);
    const near = this.cast(from, _v, len, SOLID);
    if (near < 0) return false;
    const handle = this.lastHandle;
    if (this.platforms.has(handle)) {
      // Some moving hulls have a single collision face across a visible opening.
      const far = this.cast(to, _v.negate(), len, SOLID);
      _v.negate();
      if (far < 0 || this.lastHandle !== handle || near + far >= len - 0.005) return false;
    }

    const side = Math.atan2(_v.x, _v.z);
    const span = this.playerRadius * 2;
    const x = Math.cos(side) * span, z = -Math.sin(side) * span;
    _occlusionEdge.set(from.x + x, from.y, from.z + z);
    if (this.cast(_occlusionEdge, _v, len, SOLID) < 0 || this.lastHandle !== handle) return false;
    _occlusionEdge.set(from.x - x, from.y, from.z - z);
    return this.cast(_occlusionEdge, _v, len, SOLID) >= 0 && this.lastHandle === handle;
  }

  windAt(p: Vector3, out: Vector3): Vector3 {
    return this.windFn ? this.windFn(p, out) : out.set(0, 0, 0);
  }

  locate(id: string): Vector3 | null {
    return this.locations.get(id) ?? null;
  }

  // ── the world stamp and open ground (docs/SAVES.md) ──

  /**
   * The stamp of the solid world built so far (src/core/worldStamp.ts). Take it once, after every
   * static collider is placed and before a save is applied. The hero's capsule (on a kinematic body,
   * and in the PLAYER group) and the moving decks are not the world and are left out.
   */
  stamp(): string {
    const isHero = (m: number) => (m & G.PLAYER) !== 0 && (m & (G.WORLD | G.PLATFORM)) === 0; // a default-group (0xffff) solid is world
    return worldStamp(this.world as unknown as StampWorld, { skip: (c) => isHero(c.collisionGroups() >>> 16) });
  }

  /** The box the hero may be in: |x|, |z| <= half and y <= top (Game sets it from the zone). */
  readonly bounds = { half: Infinity, top: Infinity };

  /**
   * What is wrong with standing the hero's feet at `feet`, or null for open ground: a finite
   * point inside the bounds and above the cloud sea, walkable ground (a moving deck counts)
   * under her feet within 1.2 m, her body touching nothing solid and not inside a closed mesh,
   * and her feet in nothing: the feet ball clear and the feet no more than 0.3 m under the
   * surface of a closed mesh (an island's land). The one open-ground check (docs/SAVES.md):
   * load, the last safe spot, every rescue target and every teleport go through it.
   */
  spotProblem(feet: Vector3): SpotProblem | null {
    const { x, y, z } = feet;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return 'nan';
    if (Math.abs(x) > this.bounds.half || Math.abs(z) > this.bounds.half || y > this.bounds.top) return 'out';
    if (y < this.cloudY + 1.5) return 'below';
    _ray.origin.x = x;
    _ray.origin.y = y + 0.5;
    _ray.origin.z = z;
    _ray.dir.x = 0;
    _ray.dir.y = -1;
    _ray.dir.z = 0;
    const hit = this.world.castRayAndGetNormal(_ray as RAPIER.Ray, 1.7, false, undefined, groups(0xffff, SOLID));
    if (!hit) return 'noground';
    if (Math.abs(hit.normal.y) < OPEN_SLOPE) return 'steep';
    if (this.buried(feet)) return 'buried';
    if (this.feetSunk(feet, SOLID) || this.underLand(feet)) return 'sunk';
    return null;
  }

  isOpenGround(feet: Vector3): boolean {
    return this.spotProblem(feet) === null;
  }

  /**
   * Her body at `feet` is in something solid: the capsule (a hair slimmer, lifted off the floor
   * so standing on a slope does not count) overlaps a collider, or her chest is inside a closed
   * mesh (an island's rock: Rapier sees only a trimesh's skin, so `insideMesh` counts crossings).
   */
  buried(feet: Vector3): boolean {
    _bp.x = feet.x;
    _bp.y = feet.y + BURY_LIFT + (this.playerHeight - BURY_LIFT) / 2;
    _bp.z = feet.z;
    if (this.world.intersectionWithShape(_bp, _rot, this.buryShape, undefined, groups(0xffff, SOLID))) return true;
    return this.insideMesh(feet.x, feet.y + 1, feet.z) !== null;
  }

  /**
   * Her feet are in a solid: the feet ball (FEET_R, FEET_UP over the feet: 5 cm inside her
   * capsule all round, so an overlap is a real one, never a touch) overlaps something in `mask`.
   */
  feetSunk(feet: Vector3, mask: number = G.WORLD): boolean {
    _bp.x = feet.x;
    _bp.y = feet.y + FEET_UP;
    _bp.z = feet.z;
    return this.world.intersectionWithShape(_bp, _rot, this.feetBall, undefined, groups(0xffff, mask)) !== null;
  }

  /**
   * Her feet are more than UNDER_LAND m under the top of a closed mesh (an island's land): the
   * point UNDER_LAND over them is inside it. The island colliders are the land, so this is exact.
   */
  underLand(feet: Vector3, mask: number = G.WORLD): boolean {
    return this.insideMesh(feet.x, feet.y + UNDER_LAND, feet.z, mask) !== null;
  }

  /** The ground under `feet` (within 1.2 m) is a moving deck. */
  deckUnder(feet: Vector3): boolean {
    _bo.set(feet.x, feet.y + 0.5, feet.z);
    if (this.cast(_bo, _bx.set(0, -1, 0), 1.7, SOLID) < 0) return false;
    return this.platforms.has(this.lastHandle);
  }

  /** A body put at `feet` would be in a solid (buried, its feet in one, under the land): settle() moves it. */
  embeddedSpot(feet: Vector3): boolean {
    return this.feetSunk(feet, SOLID) || this.buried(feet) || this.underLand(feet);
  }

  /**
   * The closed mesh of the static world (x, y, z) is inside, or null (unstuck-shared.ts insideMesh:
   * ray-crossing parity, counted per mesh). Islands are big: the rays reach INSIDE_REACH m. A
   * moving deck's hull is left out: the Cinder Gull's gun deck and hold are rooms inside hers.
   */
  insideMesh(x: number, y: number, z: number, mask: number = G.WORLD): RAPIER.Collider | null {
    return insideMesh(RAPIER, this.world, x, y, z, groups(0xffff, mask), undefined, INSIDE_REACH);
  }

  /**
   * Her body is deep in fixed world geometry, for the runtime unstuck watch: a ball at her shins
   * and one at her chest (each 0.14 m inside her capsule's skin) both overlap it, or she is inside
   * a closed mesh, or her feet are under the land. Stricter than `buried`: brushing a rail,
   * landing hard or a deck rising under her never counts (moving decks are left out: they move
   * under her between frames).
   */
  embedded(feet: Vector3): boolean {
    const g = groups(0xffff, G.WORLD);
    _bp.x = feet.x;
    _bp.z = feet.z;
    _bp.y = feet.y + 0.45;
    if (this.world.intersectionWithShape(_bp, _rot, this.emBall, undefined, g)) {
      _bp.y = feet.y + 1.25;
      if (this.world.intersectionWithShape(_bp, _rot, this.emBall, undefined, g)) return true;
    }
    return this.insideMesh(feet.x, feet.y + 1, feet.z, G.WORLD) !== null || this.underLand(feet, G.WORLD);
  }

  /** Solid within BOX_REACH of her body every way she could turn, at the knees or the chest (boxed in). */
  boxed(feet: Vector3): boolean {
    const d = this.playerRadius + BOX_REACH;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      _bx.set(Math.sin(a), 0, Math.cos(a));
      _bo.set(feet.x, feet.y + 0.5, feet.z);
      if (this.cast(_bo, _bx, d, SOLID) >= 0) continue;
      _bo.y = feet.y + 1.2;
      if (this.cast(_bo, _bx, d, SOLID) >= 0) continue;
      return false;
    }
    return true;
  }

  /** The solids a body at `feet` stands in: a way out of them is no wall (the reach test leaves them out). */
  embeddingOf(feet: Vector3): Set<number> {
    const s = new Set<number>();
    const g = groups(0xffff, SOLID);
    overlapsInto(RAPIER, this.world, feet.x, feet.y + FEET_UP, feet.z, FEET_R, g, s);
    overlapsInto(RAPIER, this.world, feet.x, feet.y + this.playerRadius + 0.08, feet.z, this.playerRadius - 0.02, g, s);
    overlapsInto(RAPIER, this.world, feet.x, feet.y + 1.4, feet.z, this.playerRadius - 0.02, g, s);
    for (const y of [UNDER_LAND, 1]) {
      const m = this.insideMesh(feet.x, feet.y + y, feet.z);
      if (m) s.add(m.handle);
    }
    return s;
  }

  /**
   * A body at `from` can get to `to` (both feet): nothing solid on the way at the knees or the
   * chest but what it stands in (`skip`). A spot within REACH_NEAR m is always reachable: no wall
   * fits between (the body needs its radius on both sides of one).
   */
  reaches(from: Vector3, to: Vector3, skip: ReadonlySet<number>): boolean {
    if (Math.hypot(to.x - from.x, to.z - from.z) <= REACH_NEAR) return true;
    for (const h of REACH_AT) {
      _ra.x = from.x; _ra.y = from.y + h; _ra.z = from.z;
      _rb.x = to.x; _rb.y = to.y + h; _rb.z = to.z;
      if (!lineClear(RAPIER, this.world, _ra, _rb, groups(0xffff, SOLID), skip)) return false;
    }
    return true;
  }

  private emBall = new RAPIER.Ball(0.2);
  private feetBall = new RAPIER.Ball(FEET_R);
  private buryShape = new RAPIER.Capsule((this.playerHeight - BURY_LIFT) / 2 - BURY_R, BURY_R);

  /**
   * The nearest open ground to `near` that a body there can reach (no wall, gate or rock
   * between, `reaches`): rings out to `maxR` metres (starting at `minR`), each point searched
   * down from 6 m above `near` through up to four surfaces. Writes `out`.
   */
  findOpenGround(near: Vector3, out: Vector3, maxR = 10, minR = 0): boolean {
    if (!Number.isFinite(near.x + near.y + near.z)) return false;
    const from = _from.copy(near);
    const skip = this.embeddingOf(from);
    let best = Infinity;
    for (const r of RINGS) {
      if (r < minR || r > maxR) continue;
      const n = r === 0 ? 1 : Math.max(8, Math.round((Math.PI * 2 * r) / 1.2));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const x = from.x + Math.cos(a) * r;
        const z = from.z + Math.sin(a) * r;
        let top = from.y + 6;
        for (let layer = 0; layer < 4; layer++) {
          _ray.origin.x = x;
          _ray.origin.y = top;
          _ray.origin.z = z;
          _ray.dir.x = 0;
          _ray.dir.y = -1;
          _ray.dir.z = 0;
          const hit = this.world.castRay(_ray as RAPIER.Ray, top - (from.y - 8), false, undefined, groups(0xffff, SOLID));
          if (!hit) break;
          const gy = top - hit.timeOfImpact;
          _s.set(x, gy + 0.02, z);
          const cost = r + Math.abs(gy - from.y) * 0.5;
          if (cost < best && this.isOpenGround(_s) && this.reaches(from, _s, skip)) {
            best = cost;
            out.copy(_s);
          }
          top = gy - 0.05;
        }
      }
      if (best < Infinity) return true;
    }
    return false;
  }
}

/** Why a spot is not open ground (see Physics.spotProblem). */
export type SpotProblem = 'nan' | 'out' | 'below' | 'noground' | 'steep' | 'buried' | 'sunk';
/** Walkable: the controller climbs up to 52 degrees (cos 52 = 0.616). */
const OPEN_SLOPE = 0.6;
const BURY_R = 0.28;
const BURY_LIFT = 0.2;
const RINGS = [0, 1, 2, 3, 4.5, 6, 8, 10, 12.5, 15, 17.5, 20];
/** The feet ball: radius and height of its centre over the feet (5 cm inside the capsule all round). */
const FEET_R = 0.2;
const FEET_UP = 0.25;
/** Feet further than this under the top of a closed mesh are under the land. */
const UNDER_LAND = 0.3;
/** How far the inside test's rays reach: past the far side of the biggest island. */
const INSIDE_REACH = 200;
/** Solid this close all round her body is boxed in. */
const BOX_REACH = 0.5;
/** The reach test: lines at the knees and the chest; a spot this near needs none. */
const REACH_AT = [0.6, 1.4];
const REACH_NEAR = 0.9;
const _bp = { x: 0, y: 0, z: 0 };
const _ra: P3 = { x: 0, y: 0, z: 0 };
const _rb: P3 = { x: 0, y: 0, z: 0 };
const _bx = new Vector3();
const _bo = new Vector3();
const _from = new Vector3();
const _rot = { x: 0, y: 0, z: 0, w: 1 };

