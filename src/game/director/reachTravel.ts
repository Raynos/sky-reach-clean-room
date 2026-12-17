import { CatmullRomCurve3, Vector3, type Object3D } from 'three';
import type { Physics } from '../../core/physics';
import { smoothstep } from '../../util/noise';
import type { KitewickPhase } from '../../world/kitewickJourney';
import type { Interactable, Sites } from '../../world/sites';
import type { RoadRide, WindRoads } from '../../world/windRoads';
import { QUESTS } from '../data/quests';
import { REACH_CALLS, type ReachCallId } from '../data/reach';
import type { Rpg } from '../rpg';
import type { ReachCall } from '../rpg/reach';
import type { BrisaRescueMotion } from './brisaRescueMotion';
import {
  BRISA_CREW_POST, BRISA_LOOKOUT_POST, RESIDENT_WORKERS, installWorkPosts, workJob, workPartner, workTarget, type ResidentJob,
} from './reachWork';
import { CORWIN_CLOTH_POST, ShipmentWork, type SailclothPose } from './shipmentWork';

export interface ReachMotion {
  readonly pos: Vector3;
  yaw: number;
  motion: 'idle' | 'walk' | 'board';
  canTalk: boolean;
  readonly velocity?: Vector3;
}

export interface ReachActorPose extends ReachMotion {
  job: ResidentJob | null;
  motionOverride?: Readonly<ReachMotion>;
  readonly keepsWatchFor: string | null;
}

interface WorkRest {
  pos: Vector3;
  anchor: Object3D | null;
}

interface Route {
  path: CatmullRomCurve3;
  length: number;
  anchor: Object3D | null;
  elapsed: number;
  motion: 'walk' | 'board';
  offCrest: boolean;
  /** Moving destination for the final descent of a board trip. */
  end: Vector3 | null;
}

interface Resident {
  it: Interactable;
  home: Vector3;
  pose: ReachActorPose;
  target: string | null;
  route: Route | null;
  rest: WorkRest | null;
  workSeconds: number;
  request: ReachCallId | null;
  departed: boolean;
  arrivedFor: number;
  firstRide: number | null;
  onFirstRide: boolean;
}

const _target = new Vector3();
const _next = new Vector3();
const _prev = new Vector3();
const _open = new Vector3();
const _landing = new Vector3();

/** Keeps one live talk point and pose for each resident who can answer calls. */
export class ReachTravel {
  private readonly residents = new Map<string, Resident>();
  private readonly motionSources = new Map<string, (dt: number) => Readonly<ReachMotion> | null>();
  private readonly shipment: ShipmentWork;
  private state: Rpg['core']['state'];
  private lookoutHold = 0;

  constructor(private readonly rpg: Rpg, private readonly sites: Sites, private readonly physics: Physics,
      private readonly roads?: Pick<WindRoads, 'rides'>, rescue?: BrisaRescueMotion | null) {
    this.state = rpg.core.state;
    for (const npc of new Set([...RESIDENT_WORKERS, ...Object.values(REACH_CALLS).map((call) => call.npc)])) this.trackResident(npc);
    this.shipment = new ShipmentWork(rpg, sites);
    if (rescue) {
      this.setMotionSource('brisa', () => rescue.pose('brisa'));
      this.setMotionSource('corwin', () => rescue.pose('corwin'));
    }
  }

  pose(npc: string): Readonly<ReachActorPose> | null {
    return this.residents.get(npc)?.pose ?? null;
  }

  /** Resume a completed first delivery at the lookout after loading the chapter. */
  resumeLookout(): boolean {
    const resident = this.residents.get('brisa');
    const post = this.sites.get(BRISA_LOOKOUT_POST);
    if (!resident || !post || !this.rpg.flag('first_road_passenger') || !this.rpg.quests.isActive('mq03')) return false;
    const { pose } = resident;
    routePoint(post.pos, pose.pos, this.physics);
    resident.target = post.id;
    resident.route = null;
    resident.rest = { pos: pose.pos.clone(), anchor: null };
    pose.motion = 'idle';
    pose.canTalk = true;
    pose.job = null;
    const pim = this.sites.interactable('pim')?.pos;
    if (pim) pose.yaw = Math.atan2(pim.x - pose.pos.x, pim.z - pose.pos.z);
    resident.it.pos.copy(pose.pos);
    return true;
  }

  /** Temporarily lead the same resident through a committed crossing. A null
   * pose hands them back to their normal schedule from their current position. */
  setMotionSource(npc: string, source: ((dt: number) => Readonly<ReachMotion> | null) | null): void {
    if (source) {
      this.trackResident(npc);
      this.motionSources.set(npc, source);
    }
    else this.motionSources.delete(npc);
  }

  private trackResident(npc: string): void {
    const it = this.sites.interactable(npc);
    if (!it || this.residents.has(npc)) return;
    const currentCanUse = it.canUse;
    const resident: Resident = { it, home: (it.local ?? it.pos).clone(),
      pose: { pos: it.pos.clone(), yaw: 0, motion: 'idle', canTalk: true, job: workJob(npc, null), keepsWatchFor: workPartner(npc) },
      target: null, route: null, rest: null, request: null, departed: false, arrivedFor: 0, workSeconds: 0,
      firstRide: null, onFirstRide: false };
    it.canUse = () => resident.pose.canTalk && (currentCanUse?.() ?? true);
    this.residents.set(npc, resident);
    installWorkPosts(this.sites, it);
  }

  get sailcloth(): SailclothPose | null {
    return this.shipment.pose((npc) => this.residents.get(npc)?.pose);
  }

  /** The character view already supplies this rider, including the last stretch to the lookout. */
  ownsRide(ride: Pick<RoadRide, 'serial'>): boolean {
    return this.residents.get('brisa')?.firstRide === ride.serial;
  }

  /** Run after Sites.update, before the Director and the character view read the talk points. */
  update(dt: number, phase: KitewickPhase = 'moored'): void {
    const reset = this.state !== this.rpg.core.state;
    this.state = this.rpg.core.state;
    if (reset) {
      this.shipment.reset();
      this.lookoutHold = 0;
    }
    this.shipment.prepare(phase);
    const atLookout = this.residents.get('brisa')?.target === BRISA_LOOKOUT_POST;
    if (atLookout && this.rpg.dialog.current?.npcId === 'pim') this.lookoutHold = 2.17;
    else this.lookoutHold = Math.max(0, this.lookoutHold - dt);
    const calls = this.rpg.reach.calls;
    for (const [id, resident] of this.residents) {
      if (reset) {
        this.reset(resident);
        if (id === 'brisa') this.resumeLookout();
      }
      const request = calls.find((call) => call.npc === id && call.active && call.reply !== null);
      const motion = this.motionSources.get(id)?.(dt);
      const rejoiningWork = !!resident.pose.motionOverride && !motion;
      const talking = this.rpg.dialog.current?.npcId === id;
      if (talking && (rejoiningWork || motion?.canTalk === false)) {
        resident.it.pos.copy(resident.pose.pos);
        continue;
      }
      if (motion) this.followMotion(resident, motion);
      else {
        resident.pose.motionOverride = undefined;
        if (id !== 'brisa' || !this.followFirstRoad(resident)) this.updateResident(resident, request, dt, phase, rejoiningWork);
      }
      resident.it.pos.copy(resident.pose.pos);
    }
    this.shipment.finishStep(dt, ({ npc, site }) => {
      const resident = this.residents.get(npc);
      if (!resident || resident.target !== site || resident.route) return false;
      const at = site ? this.sites.pos(site) : this.homeWorld(resident, _target);
      return !!at && resident.pose.pos.distanceToSquared(at) < 2.2 * 2.2;
    }, (npc) => this.residents.get(npc)?.pose);
  }

  private reset(resident: Resident): void {
    resident.target = null;
    resident.route = null;
    resident.rest = null;
    resident.request = null;
    resident.departed = false;
    resident.arrivedFor = 0;
    resident.workSeconds = 0;
    resident.firstRide = null;
    resident.onFirstRide = false;
    resident.pose.motion = 'idle';
    resident.pose.canTalk = true;
    resident.pose.job = workJob(resident.it.id, null);
    resident.pose.motionOverride = undefined;
    this.homeWorld(resident, resident.pose.pos);
  }

  private followMotion(resident: Resident, motion: Readonly<ReachMotion>): void {
    const { pose } = resident;
    resident.target = null;
    resident.route = null;
    resident.rest = null;
    pose.motionOverride = motion;
    pose.pos.copy(motion.pos);
    pose.yaw = motion.yaw;
    pose.motion = motion.motion;
    pose.canTalk = motion.canTalk;
    pose.job = null;
  }

  private homeWorld(resident: Resident, out: Vector3): Vector3 {
    out.copy(resident.home);
    return resident.it.anchor?.localToWorld(out) ?? out;
  }

  private hasQuestDuty(npc: string): boolean {
    return this.rpg.core.state.quests.active.some((progress) => {
      const quest = QUESTS[progress.id];
      return quest.giver === npc || quest.steps[progress.step]?.objectives.some((objective) => objective.type === 'talk' && objective.npc === npc);
    });
  }

  private followFirstRoad(resident: Resident): boolean {
    const assigned = resident.firstRide;
    const firstTrip = assigned === null && !this.rpg.flag('first_road_passenger') && this.rpg.quests.isActive('mq02');
    const ride = this.roads?.rides.find((trip) => trip.road.id === 'practice' && (trip.serial === assigned || firstTrip));
    if (!ride || this.hasQuestDuty('brisa')) return false;
    if (ride.arrived && !resident.onFirstRide) return false;
    resident.firstRide = ride.serial;
    resident.onFirstRide = !ride.arrived;
    resident.target = null;
    resident.route = null;
    resident.rest = null;
    const { pose } = resident;
    pose.pos.copy(ride.pos).y += 0.3;
    pose.yaw = Math.atan2(ride.direction.x, ride.direction.z);
    pose.motion = 'board';
    pose.canTalk = false;
    pose.job = null;
    return !ride.arrived;
  }

  private targetFor(resident: Resident, call: ReachCall | undefined, dt: number, phase: KitewickPhase): string | null {
    const npc = resident.it.id;
    const cargo = this.shipment.target(npc);
    if (cargo !== undefined) return cargo;
    // The shop releases the bridle. Keep its operator with the tool
    // until the last ratchet drops, then go out to the launch post.
    if (npc === 'tam' && (phase === 'unfurling' ||
      (phase === 'moored' && (this.rpg.quests.isActive('mq07') || this.rpg.flag('kitewick_home'))))) return null;
    if (npc === 'corwin' && phase !== 'moored' && this.onKitewick(resident.pose.pos)) return CORWIN_CLOTH_POST;
    if (npc === 'brisa') {
      if (this.rpg.flag('first_road_passenger') && (this.rpg.quests.isActive('mq03') ||
        (resident.target === BRISA_LOOKOUT_POST && this.lookoutHold > 0))) {
        return this.sites.get(BRISA_LOOKOUT_POST) ? BRISA_LOOKOUT_POST : 'windfall_lookout';
      }
      if (this.sites.get(BRISA_CREW_POST) && (this.rpg.quests.isActive('mq08') || (phase !== 'moored' &&
          (!this.rpg.flag('kitewick_home') || this.rpg.crewVoyage === 'mail')))) return BRISA_CREW_POST;
    }
    const tamStep = npc === 'tam' ? this.rpg.quests.progress('mq02') : undefined;
    const introduction = tamStep ? this.rpg.quests.currentStep(tamStep)?.id : undefined;
    const opening = ((npc === 'maren' || npc === 'tam') && this.rpg.quests.isActive('mq01')) || introduction === 'tam' || introduction === 'patch';
    const work = opening ? null : workTarget(npc, resident.workSeconds, phase);
    if (!call || this.hasQuestDuty(npc)) return work;
    if (resident.request !== call.id) {
      resident.arrivedFor = 0;
      resident.departed = false;
    }
    resident.request = call.id;
    if (call.reply === 'meet') return call.site;
    if (resident.target === call.site && !resident.route) resident.arrivedFor += dt;
    if (resident.arrivedFor >= 3) resident.departed = true;
    if (!resident.departed) return call.site;
    if (call.id === 'first_road' && this.rpg.flag('first_road_drawn')) {
      if (resident.target !== 'windfall_lookout' || resident.route) return 'windfall_lookout';
      resident.arrivedFor += dt;
      if (resident.arrivedFor < 17) return 'windfall_lookout';
    }
    return work;
  }

  private updateResident(resident: Resident, call: ReachCall | undefined, dt: number, phase: KitewickPhase, rejoiningWork: boolean): void {
    const { pose, it } = resident;
    const talking = this.rpg.dialog.current?.npcId === it.id;
    if (!talking) resident.workSeconds += dt;
    const desired = talking ? resident.target : this.targetFor(resident, call, dt, phase);
    if (!call) resident.request = null;
    if (resident.target !== desired || rejoiningWork) {
      const leavingLookout = resident.target === BRISA_LOOKOUT_POST;
      resident.target = desired;
      this.begin(resident, desired, leavingLookout);
    }
    const route = resident.route;
    if (!route) {
      if (resident.rest) {
        pose.pos.copy(resident.rest.pos);
        resident.rest.anchor?.localToWorld(pose.pos);
      } else this.homeWorld(resident, pose.pos);
      if (!talking && resident.target === BRISA_LOOKOUT_POST) {
        const lookout = this.sites.interactable('pim')?.pos;
        if (lookout) pose.yaw = Math.atan2(lookout.x - pose.pos.x, lookout.z - pose.pos.z);
      }
      pose.canTalk = true;
      pose.motion = 'idle';
      pose.job = this.job(resident);
      return;
    }
    // The first push starts from a standstill beside the player. Work up
    // to road speed across the ledge instead of kicking off at 24 m/s.
    if (!talking) route.elapsed += dt * (route.motion === 'walk' ? 4.2 :
      route.offCrest ? Math.min(24, Math.sqrt(16 + 27 * route.elapsed)) : 24);
    const fraction = Math.min(1, route.elapsed / route.length);
    route.path.getPointAt(fraction, _next);
    route.path.getTangentAt(fraction, _prev);
    if (route.anchor) {
      route.anchor.localToWorld(_next);
      _prev.transformDirection(route.anchor.matrixWorld);
    }
    if (route.end && resident.rest?.anchor) {
      _landing.copy(resident.rest.pos);
      resident.rest.anchor.localToWorld(_landing);
      _next.addScaledVector(_landing.sub(route.end), smoothstep(0.45, 1, fraction));
    }
    if (route.motion === 'walk') routePoint(_next, _next, this.physics);
    pose.pos.copy(_next);
    if (Math.hypot(_prev.x, _prev.z) > 0.01) pose.yaw = Math.atan2(_prev.x, _prev.z);
    pose.canTalk = route.motion === 'walk' || fraction === 1;
    pose.motion = talking || fraction === 1 ? 'idle' : route.motion;
    pose.job = fraction === 1 ? this.job(resident) : null;
    if (fraction === 1) resident.route = null;
  }

  private job(resident: Resident): ResidentJob | null {
    const { id } = resident.it;
    if (resident.target && this.shipment.target(id) === resident.target) return 'cargo';
    return workJob(id, resident.target);
  }

  private begin(resident: Resident, id: string | null, leavingLookout: boolean): void {
    const site = id ? this.sites.get(id) : undefined;
    const it = this.sites.interactable(id ?? '');
    const dst = site?.pos ?? it?.pos;
    if (dst) routePoint(dst, _target, this.physics);
    else this.homeWorld(resident, _target);
    const from = resident.pose.pos.clone();
    const to = _target.clone();
    const span = from.distanceTo(to);
    resident.route = null;
    resident.rest = null;
    const anchor = resident.it.anchor;
    const support = site?.anchor ?? it?.anchor ?? null;
    const crossSky = !anchor && resident.it.id === 'brisa' && (span > 30 || resident.pose.motion === 'board');
    const town = this.sites.get('kitewick_square')?.anchor ?? null;
    const fromTown = resident.it.id === 'corwin' && this.onKitewick(from);
    const mixed = !!town && resident.it.id === 'corwin' && fromTown !== (support === town);
    const sameDeck = !!anchor && (!dst || anchor === support);
    if (!crossSky && !mixed && (span > (sameDeck ? 42 : 34) || (dst && anchor !== support && !fromTown))) {
      this.homeWorld(resident, resident.pose.pos);
      return;
    }
    if (dst) resident.rest = { pos: support?.worldToLocal(to.clone()) ?? to.clone(), anchor: support };
    if (span < 0.5) return;
    const walkAnchor = fromTown && !mixed ? town : anchor;
    const firstLookout = id === BRISA_LOOKOUT_POST && resident.firstRide !== null;
    const points = crossSky ? (firstLookout ? this.lookoutFlight(from, to) : this.flight(from, to, leavingLookout))
      : mixed ? this.wharfWalk(from, to, fromTown, town!) : this.walk(from, to, walkAnchor, id);
    const path = new CatmullRomCurve3(points);
    resident.route = { path, length: Math.max(0.5, path.getLength()), anchor: crossSky ? null : walkAnchor,
      offCrest: leavingLookout && crossSky,
      motion: crossSky ? 'board' : 'walk', elapsed: 0, end: crossSky && support ? to : null };
  }

  private onKitewick(pos: Vector3): boolean {
    const town = this.sites.get('kitewick_square')?.anchor;
    if (!town) return false;
    const local = town.worldToLocal(_landing.copy(pos));
    return Math.abs(local.x) < 25.1 && Math.abs(local.z) < 16 && Math.abs(local.y) < 1;
  }

  private wharfWalk(from: Vector3, to: Vector3, fromTown: boolean, town: Object3D): Vector3[] {
    const upper = town.localToWorld(new Vector3(24.65, 0.08, 0));
    const lower = (this.sites.pos('kitewick_return') ?? upper).clone();
    const ramp = lower.clone().lerp(upper, 0.48);
    return fromTown ? [from, upper, ramp, lower, to] : [from, lower, ramp, upper, to];
  }

  private walk(from: Vector3, to: Vector3, anchor: Object3D | null, target: string | null): Vector3[] {
    const start = from.clone();
    const end = to.clone();
    if (anchor) { anchor.worldToLocal(start); anchor.worldToLocal(end); }
    if (target === 'crew_ilse_cloth_delivery') {
      return [start, new Vector3(13.2, 0.06, -4.1), new Vector3(7, 0.06, -3), new Vector3(-6, 0.06, -3), end];
    }
    if (target === 'crew_tam_cloth_delivery') {
      return [start, new Vector3(-13.5, 0.06, -4.4), new Vector3(-6, 0.06, -3), new Vector3(8, 0.06, -3), end];
    }
    return [start, start.clone().lerp(end, 0.5), end];
  }

  private flight(from: Vector3, to: Vector3, offCrest = false): Vector3[] {
    const y = Math.max(from.y, to.y) + 48;
    const rise = from.clone().lerp(to, 0.06).setY(from.y + 15);
    const first = from.clone().lerp(to, 0.23).setY(y);
    const second = from.clone().lerp(to, 0.8).setY(y - 5);
    first.z += 44;
    second.z += 36;
    const landing = from.clone().lerp(to, 0.97).setY(to.y + 12);
    // Carve over open water to Pim's right. The direct route flies
    // back across the Warden's head just as the raiders come into range.
    if (offCrest) return [from, from.clone().add(new Vector3(-4.6, 1.28, -3.2)),
      from.clone().add(new Vector3(-12, 5.9, -9.1)),
      from.clone().add(new Vector3(-14, 15, -12)), first, second, landing, to];
    return [from, rise, first, second, landing, to];
  }

  private lookoutFlight(from: Vector3, to: Vector3): Vector3[] {
    const foot = this.sites.pos('hint_updraft_ridden');
    const top = this.sites.pos('windfall_updraft_top');
    if (!foot || !top) return this.flight(from, to);
    const approach = from.clone().lerp(foot, 0.65).setY(Math.max(foot.y, from.y) + 2.4);
    const mouth = foot.clone().add(new Vector3(0, 2.4, 0));
    const climb = mouth.clone().lerp(top, 0.54);
    const bank = top.clone().lerp(to, 0.55).setY(top.y - 1);
    return [from, approach, mouth, climb, top.clone(), bank, to];
  }
}

/** Find feet on the same support. Reject an unrelated ledge high above the requested point. */
function routePoint(point: Vector3, out: Vector3, physics: Physics): Vector3 {
  out.copy(point);
  const ground = physics.groundY(point.x, point.z, point.y + 1, 4);
  if (ground !== null) out.y = ground + 0.06;
  if (!physics.isOpenGround(out) && physics.findOpenGround(out, _open, 3)) out.copy(_open);
  return out;
}
