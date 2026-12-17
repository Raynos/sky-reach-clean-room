import { Vector3 } from 'three';
import type { Leg, Place, WayKind, Ways } from '../../world/ways';
import type { Waypoint } from './types';

export type ChartPoint = readonly [x: number, y: number, z: number];

export interface ChartLeg {
  readonly id: string | null;
  readonly kind: WayKind;
  readonly label: string;
  readonly fromPlace: string | null;
  readonly toPlace: string | null;
  readonly entry: ChartPoint;
  readonly exit: ChartPoint;
  /** Travel line in order, starting at the rider when already on the first way. */
  readonly points: readonly ChartPoint[];
  readonly onWay: boolean;
}

export interface ChartRoute {
  readonly origin: ChartPoint;
  readonly waypoint: ChartPoint;
  readonly label: string;
  readonly target: ChartPoint;
  readonly targetLabel: string;
  readonly legs: readonly ChartLeg[];
  readonly recovery: 'landing' | 'shrine' | 'wait' | null;
  readonly hold: string | null;
}

/** The route the waypoint already chose. The chart never runs a second search. */
export type ChartPlan =
  | { kind: 'way'; first: Leg; onward: readonly Leg[]; onwardFrom: number; onWay: boolean; exit?: Vector3 }
  | { kind: 'ride'; id: string; path: readonly Vector3[]; toPlace: string }
  | { kind: 'air'; landing: Place; legs: readonly Leg[] }
  | { kind: 'wait' }
  | { kind: 'gangway' };

const point = (p: Vector3): ChartPoint => [p.x, p.y, p.z];

/** Draw the remaining part of a crossing from the rider's nearest point on the line. */
function fromRider(path: readonly Vector3[], rider: Vector3): Vector3[] {
  const along = new Vector3();
  const projection = new Vector3();
  const nearest = new Vector3();
  let index = 1;
  let distance = Infinity;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    along.subVectors(b, a);
    const span = along.lengthSq();
    if (span === 0) continue;
    const t = Math.min(1, Math.max(0, projection.subVectors(rider, a).dot(along) / span));
    projection.copy(a).addScaledVector(along, t);
    const error = projection.distanceToSquared(rider);
    if (error >= distance) continue;
    distance = error;
    nearest.copy(projection);
    index = i;
  }
  return Number.isFinite(distance) ? [rider, nearest, ...path.slice(index)] : [rider, path[path.length - 1]];
}

function describeLeg(ways: Ways, leg: Leg, label: string, rider?: Vector3, landing?: Vector3): ChartLeg {
  const start = leg.from.pos;
  const end = landing ?? leg.to.pos;
  let path = [start, ...ways.pathOf(leg).slice(1, -1), end];
  if (rider) path = leg.kind === 'glide' ? [rider, end] : fromRider(path, rider);
  return {
    id: leg.way.id, kind: leg.kind, label, fromPlace: leg.from.place, toPlace: leg.to.place,
    entry: point(start), exit: point(end),
    points: path.filter((p, i) => i === 0 || p.distanceToSquared(path[i - 1]) > 1e-6).map(point), onWay: !!rider,
  };
}

export function describeChart(
  waypoint: Waypoint, player: Vector3, ways: Ways | null | undefined, plan: ChartPlan | null,
  canUse: (leg: Leg) => boolean,
): ChartRoute {
  const legs: ChartLeg[] = [];
  const origin = point(player);
  const marker = point(waypoint.pos);
  let recovery: ChartRoute['recovery'] = null;
  const append = (onward: readonly Leg[], from = 0) => {
    if (!ways) return;
    for (let i = from; i < onward.length; i++) {
      const leg = onward[i];
      if (!canUse(leg)) break;
      legs.push(describeLeg(ways, leg, ways.label(leg)));
    }
  };
  if (ways && plan?.kind === 'way' && canUse(plan.first)) {
    legs.push(describeLeg(ways, plan.first, waypoint.label, plan.onWay ? player : undefined, plan.exit));
    append(plan.onward, plan.onwardFrom);
  } else if (plan?.kind === 'ride') {
    const path = fromRider(plan.path, player);
    legs.push({ id: plan.id, kind: 'river', label: waypoint.label, fromPlace: null, toPlace: plan.toPlace,
      entry: origin, exit: marker, points: path.filter((p, i) => !i || p.distanceToSquared(path[i - 1]) > 1e-6).map(point),
      onWay: true });
  } else if (ways && plan?.kind === 'air') {
    const first = plan.legs[0];
    // The airborne marker is throttled. Keep that landing cue if the tracked
    // objective changed, but omit an old onward route to a different island.
    const onwardFits = plan.legs.at(-1)?.to.place === ways.nearestPlace(waypoint.target ?? waypoint.pos, true);
    if (first?.kind === 'shrine') {
      recovery = 'shrine';
      if (canUse(first)) {
        const shrine = describeLeg(ways, first, waypoint.label);
        legs.push({ ...shrine, fromPlace: null });
        if (onwardFits) append(plan.legs, 1);
      }
    } else {
      recovery = 'landing';
      const exit = point(plan.landing.pos);
      legs.push({ id: null, kind: 'glide', label: waypoint.label, fromPlace: null, toPlace: plan.landing.id,
        entry: origin, exit, points: [origin, exit], onWay: true });
      if (onwardFits) append(plan.legs);
    }
  } else if (plan?.kind === 'wait') {
    recovery = 'wait';
  } else if (ways && plan?.kind === 'gangway') {
    const way = ways.ways.find(w => w.id === waypoint.wayId);
    if (way) legs.push({ id: way.id, kind: way.kind, label: waypoint.label, fromPlace: null, toPlace: way.to.place,
      entry: origin, exit: marker, points: [origin, marker], onWay: true });
  }
  return {
    origin, waypoint: marker, label: waypoint.label, target: point(waypoint.target ?? waypoint.pos),
    targetLabel: waypoint.finalLabel ?? waypoint.label, legs, recovery, hold: waypoint.hold || null,
  };
}
