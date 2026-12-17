import { CatmullRomCurve3, Euler, Quaternion, Vector3 } from 'three';
import type { Player } from '../../player/player';
import { clamp, dampAngle, smoothstep } from '../../util/noise';
import type { River } from '../../world/flow';
import type { Zone } from '../../world/zone';
import type { Rpg } from '../rpg';
import type { Campaign } from './campaign';
import type { ReachMotion, ReachTravel } from './reachTravel';

type OdaPhase = 'idle' | 'opening' | 'awaiting' | 'runup' | 'flight' | 'landed';
type BrisaPhase = 'idle' | 'arrival' | 'skid' | 'kick' | 'waiting' | 'lead';
type KiteHolder = 'oda' | 'warden';

interface MovingResident extends ReachMotion {
  readonly velocity: Vector3;
}

interface OdaRide {
  repeat: boolean;
  completed: number;
  river: River | null;
  chosen: River | null;
  distance: number;
  finishAge: number;
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const KICK_AT = 1.48;
const KICK_LENGTH = 0.68;
const RIDE_LEAD = 3.6;
const GLIDE_SPEED = 24;

function resident(pos: Vector3, yaw: number): MovingResident {
  return { pos: pos.clone(), velocity: new Vector3(), yaw, motion: 'idle', canTalk: true };
}

/** Stages the same two residents. Quest progression and the board remain in
 * the normal Director and Player so either scene can be left on foot. */
export class OdaJourney {
  readonly state = {
    phase: 'idle' as OdaPhase,
    brisa: 'idle' as BrisaPhase,
    brisaProgress: 0,
    wobble: 0,
    kite: { visible: false, holder: 'oda' as KiteHolder, grip: new Vector3(), knot: new Vector3(), yaw: 0, tension: 0 },
    spareBoard: { visible: false, pos: new Vector3(), rotation: new Quaternion(), kicked: false },
  };

  private readonly oda: MovingResident;
  private readonly brisa: MovingResident;
  private readonly home: Vector3;
  private readonly watch: Vector3;
  private readonly kitePost: Vector3;
  private readonly skid: Vector3;
  private readonly boardRest: Vector3;
  private readonly arrival: CatmullRomCurve3;
  private readonly brisaLead: CatmullRomCurve3;
  private readonly path: readonly Vector3[];
  private readonly point = new Vector3();
  private readonly heading = new Vector3();
  private readonly rotation = new Euler();
  private openingAge = 0;
  private tookLine = false;
  private leadAge = 0;
  private clock = 0;
  private runupIndex = 0;
  private flightSerial = 0;
  private ride: OdaRide | null = null;
  private previousState: Rpg['core']['state'];

  constructor(private zone: Zone, private player: Player, private rpg: Rpg, private campaign: Pick<Campaign, 'odaFlight'>, travel: ReachTravel) {
    this.previousState = rpg.core.state;
    this.home = zone.h.sites.interactable('oda')!.pos.clone();
    this.watch = this.floor(zone.pt('westgate', 7.8, 0.65, 0.04));
    // Leave the Kite prompt in front of Oda on the approach from the village.
    this.kitePost = this.floor(zone.h.sites.pos('oda_ride_start')!.clone().add(v(1.65, 0, 0.82)));
    this.skid = this.floor(zone.pt('westgate', 6.43, .14, 0.04));
    this.boardRest = this.floor(zone.pt('westgate', .68, -1.08, 0.04));
    this.oda = resident(this.home, 0.5);
    this.brisa = resident(this.skid, -Math.PI / 2);
    const crest = zone.orchardRun.start;
    const lip = this.floor(zone.pt('westgate', 19.3, 2.8, 0.04));
    this.arrival = new CatmullRomCurve3([
      lip.clone().add(v(7.2, 6.6, 2.6)), lip.clone().add(v(-1.6, 2.9, .47)),
      this.skid.clone().add(v(1.8, 0.72, 0.27)), this.skid,
    ]);
    this.brisaLead = new CatmullRomCurve3([
      this.skid, lip.clone().add(v(-6, 1.75, .4)), lip.clone().add(v(0, 1.9, 0.9)), lip.clone().lerp(crest, 0.57).add(v(0, 2.5, 0.9)),
      crest.clone().add(v(-1.2, 0.62, 0.28)), zone.orchardRun.low[1].clone().add(v(-0.5, 0.55, 0.42)),
    ]);
    const bridge = zone.ways.ways.find(way => way.from.place === 'westgate' && way.to.place === 'orchard1');
    const mouth = zone.h.flows.river('orchard_overpass')?.pts[0] ?? crest;
    this.path = [...(bridge?.path ?? [lip]), mouth];
    travel.setMotionSource('oda', () => this.state.phase !== 'idle' ? this.oda : null);
    travel.setMotionSource('brisa', () => zone.brisaRescue?.pose('brisa') ?? (this.state.brisa !== 'idle' ? this.brisa : null));
  }

  update(dt: number): void {
    const { rpg, player } = this;
    this.clock += dt;
    if (this.previousState !== rpg.core.state) {
      this.previousState = rpg.core.state;
      this.reset();
    }
    if (!player.alive || rpg.dead) {
      this.reset();
      return;
    }
    if (rpg.quests.isActive('mq01')) this.updateOpening(dt);
    else {
      this.state.brisa = 'idle';
      this.state.spareBoard.visible = false;
      if (this.state.phase === 'opening') {
        this.state.phase = 'idle';
        this.state.kite.visible = false;
      }
    }
    if (rpg.quests.isActive('mq10') || rpg.quests.isComplete('mq10')) this.updateHomecoming(dt);
    if (this.state.kite.visible) this.flyKite();
  }

  private reset(): void {
    this.openingAge = this.leadAge = 0;
    this.tookLine = false;
    this.ride = null;
    this.state.phase = this.state.brisa = 'idle';
    this.state.brisaProgress = 0;
    this.state.kite.visible = this.state.spareBoard.visible = this.state.spareBoard.kicked = false;
    this.oda.pos.copy(this.home);
    this.oda.motion = 'idle';
    this.oda.canTalk = true;
    this.oda.yaw = 0.5;
  }

  private updateOpening(dt: number): void {
    const { player, rpg, state } = this;
    const quest = rpg.quests.progress('mq01');
    const meeting = quest ? rpg.quests.currentStep(quest)?.id === 'oda' : false;
    const talking = rpg.dialog.current?.npcId === 'oda';
    const nearWestgate = player.pos.distanceToSquared(this.home) < 33 ** 2;
    if (nearWestgate) {
      state.phase = 'opening';
      this.walk(this.oda, meeting || talking ? this.home : this.watch, dt, talking);
    } else state.phase = 'idle';
    if(nearWestgate)this.tookLine=true;
    const ridingOut=player.mode==='board'&&player.pos.x>this.home.x;
    const carrying=talking||!meeting||ridingOut||player.pos.x>this.skid.x;
    state.kite.holder = carrying ? 'warden' : 'oda';
    const onRoad=this.tookLine&&player.pos.x>this.home.x-17 && player.pos.x < -137 && Math.abs(player.pos.z)<26 && player.pos.y>231;
    const loan = player.currentRiver === 'orchard_reed' || player.currentRiver === 'orchard_underpass' ||
      player.currentRiver === 'orchard_overpass';
    state.kite.visible = talking || (!rpg.flag('starter_ram') && (nearWestgate || (onRoad && carrying))) ||
      (onRoad && loan && !rpg.flag('opening_kitewick'));

    if (this.zone.brisaRescue?.pose('brisa') || rpg.flag('brisa_missed_ferry')) {
      state.brisa = 'idle';
      state.spareBoard.visible = false;
      return;
    }
    // Meet her where a normal walker can see the kick. Wait at the lip
    // until Oda lets go of the conversation. Passing straight through needs
    // no prompt, forced camera or change to the ownership of the board.
    if (this.openingAge <= 0 && player.pos.distanceToSquared(this.home) > 5.75 ** 2 && player.pos.x<this.home.x) return;
    if (this.openingAge <= 0 && !nearWestgate) return;
    if(!talking||this.openingAge<.84||this.openingAge>=KICK_AT)this.openingAge += dt;
    if (this.openingAge < KICK_AT) {
      state.brisa = this.openingAge < 1.2 ? 'arrival' : 'skid';
      state.brisaProgress = state.brisa === 'arrival' ? this.openingAge / 1.2 : (this.openingAge - 1.2) / (KICK_AT - 1.2);
      this.onCurve(this.brisa, this.arrival, Math.min(1, this.openingAge / 1.24), 0, dt);
      return;
    }
    const kickoff = this.openingAge - KICK_AT;
    this.kickBoard(kickoff, nearWestgate);
    if (kickoff < KICK_LENGTH || (this.leadAge === 0 && player.pos.x < this.boardRest.x + 1.6 && player.mode !== 'board')) {
      state.brisa = kickoff < KICK_LENGTH ? 'kick' : 'waiting';
      state.brisaProgress = Math.min(1, kickoff / KICK_LENGTH);
      this.move(this.brisa, this.skid, this.heading.subVectors(this.boardRest, this.skid), 'idle', dt);
    } else {
      state.brisa = 'lead';
      this.leadAge += dt;
      const lead = Math.min(1, this.leadAge / 3.15);
      state.brisaProgress = lead;
      this.onCurve(this.brisa, this.brisaLead, lead, 0, dt);
    }
  }

  private kickBoard(time: number, nearby: boolean): void {
    const { spareBoard } = this.state;
    const u = clamp(time / KICK_LENGTH, 0, 1);
    const easing = u * (2 - u);
    spareBoard.visible = nearby && this.player.mode !== 'board' && this.player.pos.x < this.skid.x + 0.8 && this.leadAge<=0;
    spareBoard.kicked = true;
    spareBoard.pos.lerpVectors(this.skid, this.boardRest, easing);
    spareBoard.pos.y += 0.29 + 3.86 * u * (1 - u);
    const yaw = Math.atan2(this.boardRest.x - this.skid.x, this.boardRest.z - this.skid.z);
    spareBoard.rotation.setFromEuler(this.rotation.set(-0.42 * Math.sin(u * Math.PI), yaw + u * Math.PI, 0.28 * Math.sin(u * Math.PI), 'YXZ'));
  }

  private updateHomecoming(dt: number): void {
    const { player, rpg, state } = this;
    const flight = this.campaign.odaFlight;
    if (flight && flight.serial !== this.flightSerial) {
      const completed = rpg.flag(flight.repeat ? 'oda_repeat_ride' : 'oda_last_ride');
      this.flightSerial = flight.serial;
      this.ride = { repeat: flight.repeat, completed, river: null, chosen: null, distance: 0, finishAge: 0 };
      this.runupIndex = 0;
    }
    const ride = this.ride;
    const finished = !!ride && rpg.flag(ride.repeat ? 'oda_repeat_ride' : 'oda_last_ride') > ride.completed;
    if (!flight && !finished) this.ride = null;
    if (!this.ride) {
      if (rpg.flag('oda_ride_ready') && player.pos.distanceToSquared(this.kitePost) < 29 ** 2) {
        state.phase = 'awaiting';
        this.walk(this.oda, this.kitePost, dt, rpg.dialog.current?.npcId === 'oda');
      } else state.phase = 'idle';
      state.kite.holder = 'oda';
      state.kite.visible = state.phase === 'awaiting';
      return;
    }
    this.updateRide(this.ride, finished, dt);
    state.kite.visible = this.ride !== null;
    state.kite.holder = state.phase === 'flight' ? 'warden' : 'oda';
  }

  private updateRide(ride: OdaRide, finished: boolean, dt: number): void {
    const { player, state } = this;
    const current = player.currentRiver;
    const atFork = this.oda.pos.x < this.zone.orchardRun.start.x + 8;
    if ((current === 'orchard_underpass' || current === 'orchard_overpass') &&
        (!ride.river || (ride.river.id !== current && atFork))) {
      ride.chosen = this.zone.h.flows.river(current) ?? null;
      if (ride.river && ride.chosen) {
        ride.river = ride.chosen;
        ride.distance = this.routeDistance(ride.river, this.oda.pos);
      }
    }
    if (!ride.river) {
      state.phase = 'runup';
      const board = player.mode === 'board' || !!ride.chosen;
      const last = this.path.length - 1;
      while (this.runupIndex < last && this.oda.pos.distanceToSquared(this.path[this.runupIndex]) < 0.7 ** 2) this.runupIndex++;
      const at = this.path[this.runupIndex];
      const lead = this.oda.pos.x - player.pos.x;
      const speed = clamp(Math.max(0, player.vel.x) + (RIDE_LEAD - lead) * 3.2, 0, board ? GLIDE_SPEED : 6.8);
      if (finished || ride.chosen || this.oda.pos.distanceToSquared(player.pos) < 24 ** 2) {
        this.walk(this.oda, at, dt, speed < 0.12 && !board, finished ? 16 : speed, board);
      }
      if (this.runupIndex !== last || this.oda.pos.distanceToSquared(at) >= 1.15 ** 2) return;
      ride.river = ride.chosen ?? (board || finished ? this.zone.h.flows.river('orchard_overpass') ?? null : null);
      return;
    }
    const river = ride.river;
    if (!river) return;
    if (ride.distance < river.length) {
      state.phase = 'flight';
      const playerDistance = this.routeDistance(river, player.pos);
      const lead = RIDE_LEAD - 2.15 * smoothstep(0.77, 1, playerDistance / river.length);
      river.curve.getTangentAt(playerDistance / river.length, this.heading);
      const pace = finished ? 16 : clamp(Math.max(0, player.vel.dot(this.heading)) + (playerDistance + lead - ride.distance) * 4, 0, GLIDE_SPEED);
      ride.distance = Math.min(river.length, ride.distance + dt * pace);
      const fraction = ride.distance / river.length;
      const wobble = Math.sin(ride.distance * 1.05) * smoothstep(0.015, 0.085, fraction) * (1 - smoothstep(0.13, 0.25, fraction));
      state.wobble = wobble;
      const lane = river.id === 'orchard_underpass' ? 0.67 : 1.45;
      this.onCurve(this.oda, river.curve, fraction, (lane + wobble * 0.39) * (1 - smoothstep(0.91, 1, fraction)), dt, GLIDE_SPEED + 4);
      return;
    }
    state.wobble = 0;
    const landing = this.floor(this.point.copy(river.curve.points[river.curve.points.length - 1]));
    if (this.oda.pos.distanceToSquared(landing) > 0.035) {
      this.heading.subVectors(landing, this.oda.pos);
      this.point.copy(this.oda.pos).addScaledVector(this.heading, Math.min(1, dt * 12 / this.heading.length()));
      this.move(this.oda, this.point, this.heading, 'board', dt);
      return;
    }
    state.phase = 'landed';
    ride.finishAge += dt;
    const yaw = this.oda.yaw;
    this.move(this.oda, landing, this.heading.subVectors(player.pos, landing), 'idle', dt);
    this.oda.yaw = dampAngle(yaw, this.oda.yaw, 12, dt);
    if (ride.finishAge > 26 || (ride.finishAge > 4 && player.pos.distanceToSquared(landing) > 39 ** 2)) {
      this.ride = null;
      state.phase = 'idle';
    }
  }

  private routeDistance(river: River, pos: Vector3): number {
    let best = Infinity, distance = 0;
    for (let i = 0; i < river.pts.length - 1; i++) {
      const at = river.pts[i];
      this.heading.subVectors(river.pts[i + 1], at);
      const t = clamp(this.point.subVectors(pos, at).dot(this.heading) / Math.max(0.001, this.heading.lengthSq()), 0, 1);
      const d = this.point.copy(at).addScaledVector(this.heading, t).distanceToSquared(pos);
      if (d >= best) continue;
      best = d;
      distance = (i + t) * river.length / (river.pts.length - 1);
    }
    return distance;
  }

  private flyKite(): void {
    const { kite } = this.state;
    const heldByOda = kite.holder === 'oda';
    const heldAt = heldByOda ? this.oda.pos : this.player.pos;
    const yaw = heldByOda ? this.oda.yaw : this.player.yaw;
    const vx = Math.sin(yaw), vz = Math.cos(yaw);
    const hand=heldByOda?-.23:.23;
    kite.grip.copy(heldAt).add(this.point.set(vx * 0.5 + vz * hand, 1.24, vz * 0.5 - vx * hand));
    const speed = heldByOda ? this.oda.velocity.length() : Math.hypot(this.player.vel.x, this.player.vel.z);
    kite.tension = clamp(0.52 + 0.025 * speed, 0.52, 1);
    kite.knot.copy(kite.grip).add(this.point.set(vx * (2.5 + kite.tension * 1.9) + 0.25 * Math.sin(this.clock * 2.2),
      2.66 + 0.2 * Math.cos(this.clock * 2.4) + kite.tension * 0.6, vz * (2.5 + kite.tension * 1.9)));
    const first=this.state.phase==='opening';
    const left=heldByOda?.56:1.72;
    const low=first&&this.player.currentRiver==='orchard_underpass';
    // Pull out to the side to leave the road and its signal vanes visible.
    // Feather the paper almost flat through the low stone cutting.
    kite.knot.x+=vz*left;
    kite.knot.z-=vx*left;
    if(low){
      kite.knot.y=kite.grip.y+.39;
      kite.knot.lerp(kite.grip,.55);
    }else if(!heldByOda)kite.knot.y-=.58;
    kite.yaw = yaw;
  }

  private walk(actor: MovingResident, target: Vector3, dt: number, paused = false, speed = 4.5, board = false): void {
    const direction = this.heading.subVectors(target, actor.pos).setY(0);
    const remaining = direction.length();
    if (paused || remaining < 0.21) {
      actor.motion = 'idle';
      actor.velocity.setScalar(0);
      return;
    }
    this.point.copy(actor.pos).addScaledVector(direction, Math.min(remaining, dt * speed) / remaining);
    this.floor(this.point);
    if (board) this.point.y = actor.pos.y + clamp(this.point.y + 0.4 - actor.pos.y, -5 * dt, 5 * dt);
    this.move(actor, this.point, direction, board ? 'board' : 'walk', dt);
  }

  private onCurve(actor: MovingResident, curve: CatmullRomCurve3, fraction: number, offset: number, dt: number, speed = Infinity): void {
    curve.getPointAt(fraction, this.point);
    curve.getTangentAt(fraction, this.heading);
    this.point.x -= this.heading.z * offset;
    this.point.z += this.heading.x * offset;
    const yaw = actor.yaw;
    if (speed < Infinity) this.point.sub(actor.pos).clampLength(0, speed * dt).add(actor.pos);
    this.move(actor, this.point, this.heading, 'board', dt);
    if (speed < Infinity) actor.yaw = dampAngle(yaw, actor.yaw, 14, dt);
  }

  private move(actor: MovingResident, point: Vector3, direction: Vector3, motion: ReachMotion['motion'], dt: number): void {
    actor.velocity.subVectors(point, actor.pos).multiplyScalar(1 / Math.max(dt, 0.001));
    actor.pos.copy(point);
    if (Math.hypot(direction.x, direction.z) > 0.001) actor.yaw = Math.atan2(direction.x, direction.z);
    actor.motion = motion;
    actor.canTalk = motion !== 'board';
  }

  private floor(point: Vector3): Vector3 {
    const y = this.zone.h.physics.groundY(point.x, point.z, point.y + 1.6, 4);
    if (y !== null) point.y = y + 0.055;
    return point;
  }
}
