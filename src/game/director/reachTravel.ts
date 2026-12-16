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
import { BRISA_CREW_POST, RESIDENT_WORKERS, installWorkPosts, workJob, workPartner, workTarget, type ResidentJob } from './reachWork';

export interface ReachActorPose {
  readonly pos: Vector3;
  yaw: number;
  motion: 'idle' | 'walk' | 'board';
  canTalk: boolean;
  job: ResidentJob | null;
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
  private state: Rpg['core']['state'];

  constructor(private readonly rpg: Rpg, private readonly sites: Sites, private readonly physics: Physics,
      private readonly roads?: Pick<WindRoads, 'rides'>) {
    this.state = rpg.core.state;
    for (const npc of new Set([...RESIDENT_WORKERS, ...Object.values(REACH_CALLS).map((call) => call.npc)])) {
      const it = sites.interactable(npc);
      if (!it) continue;
      const currentCanUse = it.canUse;
      const resident: Resident = { it, home: (it.local ?? it.pos).clone(),
        pose: { pos: it.pos.clone(), yaw: 0, motion: 'idle', canTalk: true, job: workJob(npc, null), keepsWatchFor: workPartner(npc) },
        target: null, route: null, rest: null, request: null, departed: false, arrivedFor: 0, workSeconds: 0,
        firstRide: null, onFirstRide: false };
      it.canUse = () => resident.pose.canTalk && (currentCanUse?.() ?? true);
      this.residents.set(npc, resident);
      installWorkPosts(sites, it);
    }
  }

  pose(npc: string): Readonly<ReachActorPose> | null {
    return this.residents.get(npc)?.pose ?? null;
  }

  /** The character view already supplies this rider, including the last stretch to the lookout. */
  ownsRide(ride: Pick<RoadRide, 'serial'>): boolean {
    return this.residents.get('brisa')?.firstRide === ride.serial;
  }

  /** Run after Sites.update, before the Director and the character view read the talk points. */
  update(dt: number, phase: KitewickPhase = 'moored'): void {
    const reset = this.state !== this.rpg.core.state;
    this.state = this.rpg.core.state;
    const calls = this.rpg.reach.calls;
    for (const [id, resident] of this.residents) {
      if (reset) this.reset(resident);
      const request = calls.find((call) => call.npc === id && call.active && call.reply !== null);
      if (id !== 'brisa' || !this.followFirstRoad(resident)) this.updateResident(resident, request, dt, phase);
      resident.it.pos.copy(resident.pose.pos);
    }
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
    this.homeWorld(resident, resident.pose.pos);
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
    if (npc === 'brisa') {
      if (this.rpg.flag('first_road_passenger') && this.rpg.quests.isActive('mq03')) return 'windfall_lookout';
      if (this.sites.get(BRISA_CREW_POST) && (this.rpg.quests.isActive('mq08') || (phase !== 'moored' &&
          (!this.rpg.flag('kitewick_home') || this.rpg.crewVoyage === 'mail')))) return BRISA_CREW_POST;
    }
    const opening = (npc === 'maren' && this.rpg.quests.isActive('mq01')) || (npc === 'tam' && !this.rpg.boardPatch);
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

  private updateResident(resident: Resident, call: ReachCall | undefined, dt: number, phase: KitewickPhase): void {
    const { pose, it } = resident;
    const talking = this.rpg.dialog.current?.npcId === it.id;
    if (!talking) resident.workSeconds += dt;
    const desired = talking ? resident.target : this.targetFor(resident, call, dt, phase);
    if (!call) resident.request = null;
    if (resident.target !== desired) {
      resident.target = desired;
      this.begin(resident, desired);
    }
    const route = resident.route;
    if (!route) {
      if (resident.rest) {
        pose.pos.copy(resident.rest.pos);
        resident.rest.anchor?.localToWorld(pose.pos);
      } else this.homeWorld(resident, pose.pos);
      pose.canTalk = true;
      pose.motion = 'idle';
      pose.job = workJob(it.id, resident.target);
      return;
    }
    if (!talking) route.elapsed += dt * (route.motion === 'board' ? 24 : 4.2);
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
    pose.job = fraction === 1 ? workJob(it.id, resident.target) : null;
    if (fraction === 1) resident.route = null;
  }

  private begin(resident: Resident, id: string | null): void {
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
    if (!crossSky && (span > 34 || (dst && anchor !== support))) {
      this.homeWorld(resident, resident.pose.pos);
      return;
    }
    if (dst) resident.rest = { pos: support?.worldToLocal(to.clone()) ?? to.clone(), anchor: support };
    if (span < 0.5) return;
    const points = crossSky ? this.flight(from, to) : this.walk(from, to, anchor);
    const path = new CatmullRomCurve3(points);
    resident.route = { path, length: Math.max(0.5, path.getLength()), anchor: crossSky ? null : anchor,
      motion: crossSky ? 'board' : 'walk', elapsed: 0, end: crossSky && support ? to : null };
  }

  private walk(from: Vector3, to: Vector3, anchor: Object3D | null): Vector3[] {
    const start = from.clone();
    const end = to.clone();
    if (anchor) { anchor.worldToLocal(start); anchor.worldToLocal(end); }
    return [start, start.clone().lerp(end, 0.5), end];
  }

  private flight(from: Vector3, to: Vector3): Vector3[] {
    const y = Math.max(from.y, to.y) + 48;
    const rise = from.clone().lerp(to, 0.06).setY(from.y + 15);
    const first = from.clone().lerp(to, 0.23).setY(y);
    const second = from.clone().lerp(to, 0.8).setY(y - 5);
    first.z += 44;
    second.z += 36;
    const landing = from.clone().lerp(to, 0.97).setY(to.y + 12);
    return [from, rise, first, second, landing, to];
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
