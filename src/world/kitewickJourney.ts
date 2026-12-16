import { Vector3, type CatmullRomCurve3, type Group } from 'three';
import { bus } from '../core/events';
import { audio } from '../core/audio';
import type { MovingPlatform } from '../core/physics';
import type { Player } from '../player/player';
import { clamp, damp, lerp, smoothstep } from '../util/noise';
import type { River } from './flow';
import type { Solid } from './kit';
import { KITEWICK_BERTH, KITEWICK_BROADSIDE, KITEWICK_HOME, KITEWICK_PATHS, KITEWICK_PILOT_ROUTES, type KitewickRoute } from './kitewickRoutes';
import type { Zone } from './zone';
import { skiffMesh } from './zoneExtras';

export type LaunchVariant = 'passenger' | 'pilot' | 'handoff';
export type KitewickPhase = 'moored' | 'unfurling' | 'sailing' | 'berth' | 'broadside' | 'returning';

export interface KitewickState {
  phase: KitewickPhase;
  variant: LaunchVariant;
  route: KitewickRoute;
  /** Fraction of the committed leg completed. */
  progress: number;
  unfurl: number;
  tension: number;
  leading: boolean;
}

export interface KitewickRig {
  node: Group;
  solids: readonly Solid[];
  animate(time: number, unfurl: number, wind?: number): void;
}

declare module '../core/events' {
  interface GameEvents {
    kitewickPhase: KitewickState;
  }
}

const LAUNCH_AT = new Vector3(20, 0.05, 0);
const LAND_AT = new Vector3(22.8, 0.1, 0);
const BRIDLE = new Vector3(7.5, 5.8, 0);
const TEMP = new Vector3();
const TURN = new Vector3();
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export class KitewickJourney {
  readonly node: Group;
  readonly platform: MovingPlatform;
  private journey: KitewickState = { phase: 'moored', variant: 'handoff', route: 'high', progress: 0, unfurl: 0, tension: 0, leading: false };
  private curve: CatmullRomCurve3 | null = null;
  private destination: KitewickPhase = 'berth';
  private reverse = false;
  private age = 0;
  private settledAt = 0;
  private elapsed = 0;
  private wait = 0;
  private duration = 1;
  private pace = 1;
  private lastArt = 0;
  private routeChosen = false;
  private readonly redirect = new Vector3();
  private handoff = false;
  private pauseHandoff = false;
  private held = false;
  private mooringSettled = true;
  private readonly ferry: Vector3[] = [];
  private ferryStop: Vector3 | null = null;
  private ferryBoat: Group | null = null;
  private ferryMooring: Vector3 | null = null;
  private ferrySailedAt = -10;
  private pilotFlows: River[] = [];
  private echoReturn: River | null = null;
  private gullRide: River | null = null;
  private crownReturn: River | null = null;
  readonly pilotRoutes = KITEWICK_PILOT_ROUTES;
  readonly broadsideWake = [v(-85.8, 454.0, -23), v(-82, 456.4, -23.5), v(-77, 461.4, -26.5), v(-72, 464.2, -32), v(-66, 464.7, -37), v(-60, 462.8, -37)];

  get state(): Readonly<KitewickState> { return this.journey; }
  get time(): number { return this.age; }

  /** The Gull can prepare while Kitewick is still on the approach. */
  get meetingGull(): boolean {
    return this.journey.phase === 'broadside' || (this.journey.phase === 'sailing' && this.destination === 'broadside');
  }

  constructor(private zone: Zone, private rig: KitewickRig) {
    this.node = rig.node;
    this.node.rotation.order = 'YXZ';
    this.node.position.copy(KITEWICK_HOME);
    if (this.node.parent === null) zone.h.scene.add(this.node);
    this.platform = zone.h.physics.addPlatformBoxes('kitewick_deck', this.node, rig.solids);

    const { sites, physics } = zone.h;
    const town = sites.set('kitewick_deck', new Vector3(), { radius: 30, halfHeight: 13, anchor: this.node, platform: this.platform });
    const landing = sites.set('kitewick_boarding_edge', LAND_AT, { anchor: this.node, platform: this.platform });
    const west = sites.set('kitewick_boarding_west', v(-23, 0.08, 0), { anchor: this.node, platform: this.platform });
    zone.ways.addMover(town.id, 'Kitewick', town, undefined, [landing.pos, west.pos], (p) => {
      const local = this.node.worldToLocal(TEMP.copy(p));
      return Math.abs(local.x) <= 25.2 && Math.abs(local.z) <= 18.2 && local.y >= -0.22 && local.y <= 31;
    });
    physics.onBeforeStep((dt) => this.update(dt));
  }

  launch(variant: LaunchVariant = 'handoff', route: KitewickRoute = 'high'): boolean {
    if (this.journey.phase !== 'moored') return false;
    this.journey.variant = variant;
    this.journey.route = route;
    this.journey.progress = 0;
    this.wait = 0;
    this.held = variant !== 'pilot';
    this.addPilotWinds();
    this.setPhase('unfurling');
    return true;
  }

  /** Pull the pilot's line from the air, or let the crew finish the turn. */
  takeLine(route = this.journey.route): boolean {
    if (this.journey.phase !== 'unfurling' && !this.pauseHandoff) return false;
    this.journey.route = route;
    this.held = true;
    this.pauseHandoff = false;
    return true;
  }

  dock(): boolean {
    if (this.journey.phase !== 'berth') return false;
    this.begin(KITEWICK_PATHS.broadside, 'broadside', false, 'sailing');
    return true;
  }

  sailHome(): boolean {
    if (this.journey.phase === 'broadside') {
      this.begin(KITEWICK_PATHS.homeward, 'moored', false, 'returning');
      return true;
    }
    if (this.journey.phase === 'berth') {
      this.begin(KITEWICK_PATHS[this.journey.route], 'moored', true, 'returning');
      return true;
    }
    return false;
  }

  boardingPoint(out: Vector3): Vector3 {
    return out.copy(LAND_AT).applyMatrix4(this.node.matrixWorld);
  }

  lineAnchor(out: Vector3): Vector3 {
    return out.copy(BRIDLE).applyMatrix4(this.node.matrixWorld);
  }

  /** Both hulls drift slowly together while crews hold them side by side. */
  broadsideDrift(out: Vector3): Vector3 {
    const t = this.age - this.settledAt;
    const w = this.journey.phase === 'broadside' ? smoothstep(0, 5, t) : 0;
    return out.set(Math.sin(t * 0.26) * w * 0.7, Math.sin(t * 0.54) * w * 0.18, Math.sin(t * 0.2) * w * 2.2);
  }

  /** Restart the comparison with the same wharf and resident positions. */
  reset(): void {
    this.restore(null);
  }

  export(): KitewickState {
    return { ...this.journey };
  }

  restore(raw: unknown): void {
    const s = raw && typeof raw === 'object' ? raw as Partial<KitewickState> : {};
    const route = s.route === 'low' ? 'low' : 'high';
    const variant = s.variant === 'passenger' || s.variant === 'pilot' ? s.variant : 'handoff';
    let phase: KitewickPhase = 'moored';
    if (s.phase === 'berth' || s.phase === 'broadside') phase = s.phase;
    else if (s.phase === 'sailing' && Number(s.progress) >= 0.42) phase = 'berth';
    else if (s.phase === 'returning' && Number(s.progress) < 0.42) phase = 'berth';
    const airborne = phase !== 'moored';
    this.journey = { phase, route, variant, progress: airborne ? 1 : 0, unfurl: airborne ? 1 : 0, tension: 0, leading: false };
    this.curve = null;
    this.pauseHandoff = this.handoff = this.held = false;
    this.wait = this.elapsed = this.age = 0;
    this.settledAt = 0;
    this.lastArt = 0;
    this.pace = 1;
    this.mooringSettled = true;
    this.redirect.set(0, 0, 0);
    this.removePilotWinds();
    this.ferry.length = 0;
    this.ferryStop = null;
    this.ferrySailedAt = -10;
    if (this.ferryBoat) this.ferryBoat.visible = false;
    this.placeAtBerth();
    this.platform.sync(1 / 60, false);
    this.rig.animate(0, this.journey.unfurl, 0.3);
    this.linkWinds();
    this.zone.h.sites.update();
  }

  /** Join the town to landings and ship stages after every island and hull exists. */
  finishBuild(): void {
    const { sites } = this.zone.h;
    const who = sites.get('kitewick_launch');
    const mark = who?.local ?? LAUNCH_AT;
    sites.set('kitewick_helm', mark, { anchor: this.node, platform: this.platform });
    sites.addInteractable({
      id: 'kitewick_helm', kind: 'object', pos: mark, anchor: this.node, name: 'Kitewick’s bridle', verb: 'Take the line',
      radius: 3.5, canUse: () => {
        const { phase } = this.journey;
        const rpg = this.zone.ctx?.rpg;
        const free = rpg?.quests.isComplete('mq10');
        return (phase === 'moored' && !!(rpg?.flag('kitewick_launch_ready') || free))
          || (phase === 'berth' && !!(rpg?.flag('heights_shrines_lit') || free))
          || (phase === 'broadside' && !!(rpg?.flag('boss_defeated:vane') || free));
      },
      onUse: () => {
        if (this.journey.phase === 'berth') this.dock();
        else if (this.journey.phase === 'broadside') this.sailHome();
        else this.launch();
      },
    });
    const wharf = sites.get('kitewick_return') ?? sites.get('kitewick_dock');
    if (!wharf) return;
    const edge = sites.get('kitewick_boarding_edge')!;
    const west = sites.get('kitewick_boarding_west')!;
    const westWharf = this.zone.pt('kitewick', -39, 0, 0.14);
    this.zone.ways.add({ id: 'kitewick:gangway_west', kind: 'mover', noun: 'Gangway', from: { place: 'kitewick', pos: westWharf }, to: { place: 'kitewick_deck', pos: west.pos }, open: () => this.state.phase === 'moored' });
    this.zone.ways.add({ id: 'kitewick:gangway', kind: 'mover', noun: 'Gangway', from: { place: 'kitewick', pos: wharf.pos }, to: { place: 'kitewick_deck', pos: edge.pos }, open: () => this.state.phase === 'moored' });
    this.zone.ways.add({ id: 'kitewick:skiff', kind: 'skiff', oneWay: true, from: { place: 'kitewick', pos: wharf.pos }, to: { place: 'kitewick_deck', pos: edge.pos }, open: () => this.canFerry });
    this.ferryMooring = wharf.pos.clone().add(v(2.4, -0.74, -4.8));
    this.ferryBoat = this.zone.piece(skiffMesh);
    this.ferryBoat.name = 'Kitewick return skiff';
    this.ferryBoat.visible = false;
    this.zone.ticks.push((dt, ctx) => this.updateFerryBoat(dt, ctx.player));
    sites.addInteractable({
      id: 'kitewick_skiff', kind: 'vehicle', pos: wharf.pos, name: 'Kitewick return skiff', verb: 'Ride to town',
      radius: 4, canUse: () => this.canFerry, onUse: () => this.ferryToTown(wharf.pos),
    });
    const echo = sites.get('shrine_echo');
    if (echo) {
      const lip = this.zone.rim('shrine_echo', KITEWICK_BERTH.x, KITEWICK_BERTH.z, 0.82);
      lip.y += 0.8;
      this.zone.ways.add({
        id: 'kitewick:echo', kind: 'glide', needs: 'board', oneWay: true,
        from: { place: 'kitewick_deck', pos: edge.pos }, to: { place: 'shrine_echo', pos: lip }, open: () => this.state.phase === 'berth',
      });
      const approach = KITEWICK_BERTH.clone().add(LAND_AT);
      const pts = [lip, lip.clone().lerp(approach, 0.4).add(new Vector3(0, 4.7, 0)), approach.clone().add(new Vector3(5, 2.1, 0)), approach.clone().add(new Vector3(-1, 1, 0))];
      const river = this.zone.h.flows.addRiver('kitewick_echo_return', pts, 4.9, 17, this.state.phase === 'berth');
      this.echoReturn = river;
      this.zone.ways.add({
        id: river.id, kind: 'river', needs: 'board', oneWay: true, noun: 'Return current',
        from: { place: 'shrine_echo', pos: lip }, to: { place: 'kitewick_deck', pos: edge.pos }, path: river.pts,
        width: river.radius, speed: river.speed, open: () => river.active,
      });
    }
    const gull = sites.get('gull_off_starboard');
    const rigging = sites.get('gull_rigging');
    if (gull && rigging) {
      this.zone.ways.add({
        id: 'kitewick:gull', kind: 'mover', needs: 'board', noun: 'Jump', speed: 5,
        from: { place: 'kitewick_deck', pos: edge.pos }, to: { place: 'cinder_gull', pos: gull.pos }, open: () => this.state.phase === 'broadside',
      });
      const river = this.zone.h.flows.addRiver('kitewick_gull_wake', this.broadsideWake, 4.2, 17, this.state.phase === 'broadside', { exitSpeed: 7 });
      this.gullRide = river;
      this.zone.ways.add({
        id: river.id, kind: 'river', needs: 'board', oneWay: true, noun: 'Gull’s wake',
        from: { place: 'kitewick_deck', pos: edge.pos }, to: { place: 'cinder_gull', pos: rigging.pos }, path: river.pts,
        speed: river.speed, width: river.radius, open: () => river.active,
      });
    }
    const crown = sites.get('storm_crown');
    if (crown) {
      const lip = this.zone.rim('storm_crown', KITEWICK_BROADSIDE.x, 12, 0.8);
      lip.y += 1.5;
      const points = [lip, v(-40, 473, 6), v(-64, 476, 1), v(-84, 463, -13), v(-94, 454, -20)];
      const river = this.zone.h.flows.addRiver('kitewick_crown_return', points, 5.5, 23, false, { exitSpeed: 9 });
      this.crownReturn = river;
      this.zone.ways.add({
        id: river.id, kind: 'river', needs: 'board', oneWay: true, noun: 'Homeward current',
        from: { place: 'storm_crown', pos: lip }, to: { place: 'kitewick_deck', pos: edge.pos }, path: river.pts,
        speed: river.speed, width: river.radius, open: () => river.active,
      });
    }
  }

  private get canFerry(): boolean {
    return this.journey.phase === 'berth' || this.journey.phase === 'broadside';
  }

  private ferryToTown(from: Vector3): void {
    if (!this.canFerry || this.ferry.length || this.ferryStop) return;
    const end = this.boardingPoint(new Vector3());
    const outer = Math.max(from.x, end.x + 9);
    this.ferry.push(new Vector3(outer, 322, from.z), new Vector3(outer, 390, (from.z + end.z) / 2), new Vector3(end.x + 7, end.y + 3, end.z), end);
    audio.play('ferry_horn', { power: 0.58 });
  }

  private updateFerryBoat(dt: number, player: Player): void {
    const boat = this.ferryBoat!;
    if (player.ridingSkiff) {
      this.ferrySailedAt = this.age;
      boat.position.copy(player.pos).y -= 0.34;
      boat.rotation.y = player.yaw;
      boat.rotation.x = clamp(-player.vel.y / 100, -0.2, 0.2);
      boat.visible = true;
    } else if (this.age - this.ferrySailedAt < 2.8) {
      boat.position.x += Math.sin(boat.rotation.y) * dt * 9;
      boat.position.z += Math.cos(boat.rotation.y) * dt * 9;
      boat.position.y -= dt * 2;
    } else if (this.canFerry && this.ferryMooring) {
      boat.position.copy(this.ferryMooring).y += Math.sin(this.age * 0.7) * 0.1;
      boat.rotation.set(0, Math.PI, 0);
      boat.visible = true;
    } else {
      boat.visible = false;
    }
  }

  private setPhase(phase: KitewickPhase): void {
    this.journey.phase = phase;
    this.settledAt = this.age;
    this.linkWinds();
    if (phase === 'berth') {
      this.journey.leading = false;
      bus.emit('questFlag', { flag: 'kitewick_launched' });
    }
    if (phase === 'broadside') bus.emit('questFlag', { flag: 'kitewick_broadside' });
    if (phase === 'moored') {
      this.mooringSettled = false;
      bus.emit('questFlag', { flag: 'kitewick_home' });
    }
    bus.emit('kitewickPhase', this.export());
  }

  private linkWinds(): void {
    const phase = this.journey.phase;
    if (this.echoReturn) this.echoReturn.active = phase === 'berth';
    if (this.gullRide) this.gullRide.active = phase === 'broadside';
    if (this.crownReturn) this.crownReturn.active = phase === 'broadside' && !!this.zone.ctx?.rpg.flag('boss_defeated:vane');
  }

  private begin(curve: CatmullRomCurve3, destination: KitewickPhase, reverse: boolean, phase: KitewickPhase): void {
    this.curve = curve;
    this.reverse = reverse;
    this.destination = destination;
    this.duration = curve.getLength() / 9 + 5;
    this.elapsed = this.wait = 0;
    this.pace = 1;
    this.routeChosen = false;
    this.redirect.set(0, 0, 0);
    this.journey.progress = 0;
    this.setPhase(phase);
  }

  private addPilotWinds(): void {
    if (this.pilotFlows.length) return;
    const { flows } = this.zone.h;
    this.pilotFlows = Object.entries(this.pilotRoutes).map(([id, points]) => flows.addRiver(`kitewick_pilot_${id}`, [...points], 8, 22));
  }

  private removePilotWinds(): void {
    for (const river of this.pilotFlows) this.zone.h.flows.removeRiver(river);
    this.pilotFlows = [];
  }

  private update(dt: number): void {
    this.age += dt;
    const state = this.journey;
    const player = this.zone.ctx?.player;
    if (state.phase === 'broadside') {
      this.linkWinds();
      const rpg = this.zone.ctx?.rpg;
      if (player?.platform === this.platform && rpg && rpg.flag('kitewick_maren_home') > rpg.flag('kitewick_home')) this.sailHome();
    }
    const nearby = !!player && player.pos.distanceToSquared(this.node.position) < 108 * 108;
    if (state.phase === 'moored') {
      if (!this.mooringSettled) {
        this.platform.sync(dt, false);
        this.mooringSettled = true;
      }
      this.animate(dt, nearby);
      return;
    }
    const inReach = !!player && player.pos.distanceToSquared(this.node.position) < 178 * 178;
    const eastOfBridle = this.node.position.x + (state.phase === 'unfurling' ? 17 : -10);
    const piloting = state.variant !== 'passenger' && inReach && player!.mode === 'board' && !player!.platform
      && player!.pos.y > this.node.position.y - 9 && player!.pos.x > eastOfBridle
      && this.pilotFlows.some((wind) => wind.pts.some((p) => p.distanceToSquared(player!.pos) < 15 * 15));
    state.leading = piloting && (state.phase === 'unfurling' || (state.phase === 'sailing' && this.destination === 'berth'));
    if (state.phase === 'unfurling') {
      this.wait += dt;
      state.unfurl = smoothstep(0, 3.1, this.wait);
      state.tension = state.unfurl * 0.4;
      if (state.leading) this.takeLine(player!.pos.z < 15 ? 'low' : 'high');
      if (!nearby || this.wait > 16) this.held = true;
      const raiseAt = state.variant === 'pilot' && state.leading ? 1.55 : 3.1;
      if (this.held && this.wait >= raiseAt) {
        this.handoff = state.variant === 'handoff' && !!player && player.platform === this.platform;
        this.begin(KITEWICK_PATHS[state.route], 'berth', false, 'sailing');
      }
    }
    if (this.curve) {
      if (this.destination === 'berth') state.unfurl = Math.min(1, state.unfurl + dt * 0.55);
      if (this.handoff && state.progress > 0.085) {
        this.handoff = false;
        this.pauseHandoff = true;
      }
      if (this.pauseHandoff) {
        this.wait += dt;
        if (state.leading || this.wait > 4.5) this.pauseHandoff = false;
      }
      if (!this.routeChosen && state.leading && state.progress < 0.2 && player!.pos.y > 276) {
        this.routeChosen = true;
        const chosen = player!.pos.z < 17 ? 'low' : 'high';
        if (chosen !== state.route) {
          // The routes leave the same mooring together and diverge after the first lift.
          state.route = chosen;
          const fraction = this.elapsed / this.duration;
          const a = smoothstep(0, 1, fraction);
          this.curve.getPointAt(a, this.redirect);
          this.curve = KITEWICK_PATHS[chosen];
          this.redirect.sub(this.curve.getPointAt(a, TEMP));
          this.duration = this.curve.getLength() / 9 + 5;
          this.elapsed = fraction * this.duration;
        }
      }
      const lead = state.leading ? clamp((player!.pos.y - this.node.position.y) / 26, 0, 1) : 0;
      this.pace = damp(this.pace, this.pauseHandoff ? 0 : 1 + lead * 0.38, 2.8, dt);
      this.elapsed = Math.min(this.duration, this.elapsed + dt * this.pace);
      const u = clamp(this.elapsed / this.duration, 0, 1);
      state.progress = u;
      const along = smoothstep(0, 1, u);
      this.poseOnCurve(this.reverse ? 1 - along : along, along);
      this.redirect.multiplyScalar(Math.exp(-2.2 * dt));
      this.node.position.add(this.redirect);
      const target = this.pauseHandoff ? 0.32 : state.leading ? 0.8 + lead * 0.2 : 0.67;
      state.tension = damp(state.tension, target, 1.8, dt);
      if (this.destination === 'moored') state.unfurl = 1 - smoothstep(0.87, 1, u);
      if (u === 1) {
        this.curve = null;
        this.setPhase(this.destination);
      }
    } else {
      this.placeAtBerth();
      if (state.phase !== 'unfurling') state.tension = damp(state.tension, 0, 2, dt);
      if (state.phase === 'berth' && this.age - this.settledAt > 7) this.removePilotWinds();
    }
    this.platform.sync(dt);
    this.animate(dt, nearby);

    if (player && !player.launched) {
      const interrupted = player.mode !== 'foot' || player.pos.y < 50 || (this.ferryStop && player.pos.distanceToSquared(this.ferryStop) > 25);
      if (interrupted) this.ferry.length = 0;
      this.ferryStop = this.ferry.shift() ?? null;
      if (this.ferryStop) player.rideGust(this.ferryStop, 0.5, clamp(player.pos.distanceTo(this.ferryStop) / 27, 0.6, 4), true);
    }
  }

  private animate(dt: number, nearby: boolean): void {
    this.lastArt += dt;
    if (!nearby && this.lastArt < 0.13) return;
    this.lastArt = 0;
    const { unfurl, tension } = this.journey;
    this.rig.animate(this.age, unfurl, 0.3 + tension * 0.7);
  }

  private poseOnCurve(position: number, progress: number): void {
    const curve = this.curve!;
    curve.getPointAt(position, this.node.position);
    const t = curve.getTangentAt(position, TEMP);
    curve.getTangentAt(clamp(position + (this.reverse ? -0.045 : 0.045), 0, 1), TURN);
    const ease = smoothstep(0, 0.21, progress) * (1 - smoothstep(0.75, 1, progress));
    const turn = clamp(t.x * TURN.z - t.z * TURN.x, -0.2, 0.2);
    const pitch = clamp(-t.y * 0.1, -0.08, 0.07);
    const bank = clamp(turn * 0.75 + Math.sin(progress * Math.PI * 2.2) * 0.065, -0.115, 0.115);
    this.node.rotation.set(ease * pitch, ease * lerp(0, t.x * 0.3, 0.85), ease * bank, 'YXZ');
  }

  private placeAtBerth(): void {
    const { phase } = this.journey;
    const at = phase === 'berth' ? KITEWICK_BERTH : phase === 'broadside' ? KITEWICK_BROADSIDE : KITEWICK_HOME;
    const weight = smoothstep(0, 2, this.age - this.settledAt);
    const bob = phase === 'berth' || phase === 'broadside' ? weight * Math.sin(this.age * 0.33) : 0;
    this.node.position.copy(at);
    this.node.position.y += bob * 0.17;
    if (phase === 'broadside') this.node.position.add(this.broadsideDrift(TEMP));
    this.node.rotation.set(bob * 0.007, 0, bob * 0.005, 'YXZ');
  }
}

export function installKitewick(zone: Zone, rig: KitewickRig): KitewickJourney {
  const journey = new KitewickJourney(zone, rig);
  zone.kitewick = journey;
  return journey;
}
