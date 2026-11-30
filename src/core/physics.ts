/**
 * Rapier wrapper: static world geometry, moving platforms, the kinematic
 * character body and the world queries the game systems use.
 */
import RAPIER from '@dimforge/rapier3d-compat';
import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';
import type { Platform, WorldQuery } from '../game/contracts';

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
/** Contacts in one move that mean the controller ran out of iterations against one surface. */
const JAM_HITS = 12;

const _ray = { origin: { x: 0, y: 0, z: 0 }, dir: { x: 0, y: -1, z: 0 } };
const _m = new Matrix4();
const _q = new Quaternion();
const _v = new Vector3();
const _s = new Vector3();

/** A rigid moving piece of world that carries whatever stands on it. */
export class MovingPlatform implements Platform {
  readonly id: string;
  readonly object: Object3D;
  readonly body: RAPIER.RigidBody;
  private prev = new Matrix4();
  private delta = new Matrix4();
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
    this.prevYaw = object.rotation.y;
  }

  /** Call after moving `object` this frame. */
  sync(dt: number): void {
    const o = this.object;
    o.updateMatrixWorld(true);
    this.delta.copy(this.prev).invert().premultiply(o.matrixWorld);
    this.prev.copy(o.matrixWorld);
    o.matrixWorld.decompose(_v, _q, _s);
    this.velocity.copy(_v).sub(this.lastPos).multiplyScalar(1 / Math.max(dt, 1e-4));
    this.lastPos.copy(_v);
    this.body.setTranslation(_v, true);
    this.body.setRotation(_q, true);
    const yaw = Math.atan2(2 * (_q.w * _q.y + _q.x * _q.z), 1 - 2 * (_q.y * _q.y + _q.x * _q.x));
    let d = yaw - this.prevYaw;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    this.yawDelta = d;
    this.prevYaw = yaw;
  }

  carry(pos: Vector3): number {
    pos.applyMatrix4(this.delta);
    return this.yawDelta;
  }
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

  // ── building the static world ──

  addTrimesh(vertices: Float32Array, indices: Uint32Array, opts: { group?: number; surface?: string } = {}): RAPIER.Collider {
    const desc = RAPIER.ColliderDesc.trimesh(vertices, indices).setCollisionGroups(groups(opts.group ?? G.WORLD, 0xffff));
    const c = this.world.createCollider(desc, this.fixedBody);
    if (opts.surface) this.surfaces.set(c.handle, opts.surface);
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
    this.slim.delete(c.handle);
    this.world.removeCollider(c, false);
  }

  /**
   * A moving platform whose collision is a trimesh in the object's local
   * space. Move `object`, then call `platform.sync(dt)` each frame.
   */
  addPlatform(id: string, object: Object3D, vertices: Float32Array, indices: Uint32Array, surface = 'wood'): MovingPlatform {
    object.updateMatrixWorld(true);
    object.matrixWorld.decompose(_v, _q, _s);
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(_v.x, _v.y, _v.z).setRotation(_q));
    const c = this.world.createCollider(RAPIER.ColliderDesc.trimesh(vertices, indices).setCollisionGroups(groups(G.PLATFORM, 0xffff)), body);
    const p = new MovingPlatform(id, object, body);
    this.platforms.set(c.handle, p);
    this.surfaces.set(c.handle, surface);
    return p;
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
    this.world.timestep = Math.max(dt, 1e-3);
    this.world.step();
  }

  // ── the player's body ──

  /**
   * Slide the player's capsule from `feet` by `delta`; writes the new feet
   * position back and fills `this.result`.
   */
  movePlayer(feet: Vector3, delta: Vector3, opts: { glow?: boolean; snap?: boolean } = {}): MoveResult {
    const half = this.playerHeight / 2;
    this.playerBody.setTranslation({ x: feet.x, y: feet.y + half, z: feet.z }, false);
    this.playerCollider.setTranslation({ x: feet.x, y: feet.y + half, z: feet.z });
    const mask = SOLID | (opts.glow ? G.GLOW : 0);
    if (opts.snap === false) this.kcc.disableSnapToGround();
    else this.kcc.enableSnapToGround(0.35);
    this.kcc.computeColliderMovement(this.playerCollider, delta, undefined, groups(0xffff, mask));
    let mv = this.kcc.computedMovement();
    // The controller can jam on ground it already touches: it reports the same contact at zero
    // distance until its iterations run out and moves nothing. On the decks of the moving ships
    // that cost nearly half the frames on a stair, and she could not start up a gangway at all.
    // Jammed on walkable ground: lift the capsule its skin's width off that ground and ask again.
    const want = Math.hypot(delta.x, delta.z);
    if (want > 1e-3 && Math.hypot(mv.x, mv.z) < want * 0.1 && this.kcc.numComputedCollisions() >= JAM_HITS) {
      const c = this.kcc.computedCollision(0);
      if (c && c.normal1.y > 0.5) {
        feet.x += c.normal1.x * SKIN;
        feet.y += c.normal1.y * SKIN;
        feet.z += c.normal1.z * SKIN;
        this.playerBody.setTranslation({ x: feet.x, y: feet.y + half, z: feet.z }, false);
        this.playerCollider.setTranslation({ x: feet.x, y: feet.y + half, z: feet.z });
        this.kcc.computeColliderMovement(this.playerCollider, delta, undefined, groups(0xffff, mask));
        mv = this.kcc.computedMovement();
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
    r.hitWall = false;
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

  windAt(p: Vector3, out: Vector3): Vector3 {
    return this.windFn ? this.windFn(p, out) : out.set(0, 0, 0);
  }

  locate(id: string): Vector3 | null {
    return this.locations.get(id) ?? null;
  }
}

void _m;
