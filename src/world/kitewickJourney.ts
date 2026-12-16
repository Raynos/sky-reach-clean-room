import { Vector3, type CatmullRomCurve3, type Group } from 'three';
import { bus } from '../core/events';
import type { MovingPlatform } from '../core/physics';
import { clamp, damp, lerp, smoothstep } from '../util/noise';
import type { Solid } from './kit';
import { KITEWICK_BERTH, KITEWICK_BROADSIDE, KITEWICK_HOME, KITEWICK_PATHS, type KitewickRoute } from './kitewickRoutes';
import type { Zone } from './zone';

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
const TEMP = new Vector3();
const TURN = new Vector3();

export class KitewickJourney {
  readonly node: Group;
  readonly platform: MovingPlatform;
  private journey: KitewickState = { phase: 'moored', variant: 'handoff', route: 'high', progress: 0, unfurl: 0, tension: 0 };
  private curve: CatmullRomCurve3 | null = null;
  private destination: KitewickPhase = 'berth';
  private reverse = false;
  private age = 0;
  private settledAt = 0;
  private elapsed = 0;
  private wait = 0;
  private duration = 1;
  private handoff = false;
  private pauseHandoff = false;
  private held = false;
  private readonly ferry: Vector3[] = [];

  get state(): Readonly<KitewickState> { return this.journey; }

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
    zone.ways.addMover(town.id, 'Kitewick', town, undefined, [landing.pos]);
    physics.onBeforeStep((dt) => this.update(dt));
    zone.onBind.push(() => this.bind());
  }

  launch(variant: LaunchVariant = 'handoff', route: KitewickRoute = 'high'): boolean {
    if (this.journey.phase !== 'moored') return false;
    this.journey.variant = variant;
    this.journey.route = route;
    this.journey.progress = 0;
    this.wait = 0;
    this.held = variant !== 'pilot';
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
    this.journey = { phase, route, variant, progress: airborne ? 1 : 0, unfurl: airborne ? 1 : 0, tension: 0 };
    this.curve = null;
    this.pauseHandoff = this.handoff = this.held = false;
    this.wait = this.elapsed = this.age = 0;
    this.settledAt = 0;
    this.ferry.length = 0;
    this.placeAtBerth();
    this.platform.sync(1 / 60, false);
    this.rig.animate(0, this.journey.unfurl, 0.3);
    this.zone.h.sites.update();
  }

  private bind(): void {
    const { sites } = this.zone.h;
    const who = sites.get('kitewick_launch');
    const mark = who?.local ?? LAUNCH_AT;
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
    this.zone.ways.add({ id: 'kitewick:gangway', kind: 'mover', noun: 'Gangway', from: { place: 'kitewick', pos: wharf.pos }, to: { place: 'kitewick_deck', pos: edge.pos }, open: () => this.state.phase === 'moored' });
    this.zone.ways.add({ id: 'kitewick:skiff', kind: 'skiff', oneWay: true, from: { place: 'kitewick', pos: wharf.pos }, to: { place: 'kitewick_deck', pos: edge.pos }, open: () => this.canFerry });
    sites.addInteractable({
      id: 'kitewick_skiff', kind: 'vehicle', pos: wharf.pos, name: 'Kitewick return skiff', verb: 'Ride to town',
      radius: 4, canUse: () => this.canFerry, onUse: () => this.ferryToTown(wharf.pos),
    });
    const echo = sites.get('shrine_echo');
    if (echo) this.zone.ways.add({
      id: 'kitewick:echo', kind: 'glide', needs: 'board', oneWay: true,
      from: { place: 'kitewick_deck', pos: edge.pos }, to: { place: 'shrine_echo', pos: echo.pos }, open: () => this.state.phase === 'berth',
    });
    const gull = sites.get('gull_off_starboard');
    if (gull) this.zone.ways.add({
      id: 'kitewick:gull', kind: 'mover', needs: 'board', noun: 'Jump', speed: 14,
      from: { place: 'kitewick_deck', pos: edge.pos }, to: { place: 'cinder_gull', pos: gull.pos }, open: () => this.state.phase === 'broadside',
    });
  }

  private get canFerry(): boolean {
    return this.journey.phase === 'berth' || this.journey.phase === 'broadside';
  }

  private ferryToTown(from: Vector3): void {
    if (!this.canFerry || this.ferry.length) return;
    const end = this.boardingPoint(new Vector3());
    const outer = Math.max(from.x, end.x + 9);
    this.ferry.push(new Vector3(outer, 322, from.z), new Vector3(outer, 390, (from.z + end.z) / 2), new Vector3(end.x + 7, end.y + 3, end.z), end);
  }

  private setPhase(phase: KitewickPhase): void {
    this.journey.phase = phase;
    this.settledAt = this.age;
    if (phase === 'berth') bus.emit('questFlag', { flag: 'kitewick_launched' });
    if (phase === 'broadside') bus.emit('questFlag', { flag: 'kitewick_broadside' });
    if (phase === 'moored') bus.emit('questFlag', { flag: 'kitewick_home' });
    bus.emit('kitewickPhase', this.export());
  }

  private begin(curve: CatmullRomCurve3, destination: KitewickPhase, reverse: boolean, phase: KitewickPhase): void {
    this.curve = curve;
    this.reverse = reverse;
    this.destination = destination;
    this.duration = curve.getLength() / 9 + 5;
    this.elapsed = this.wait = 0;
    this.journey.progress = 0;
    this.setPhase(phase);
  }

  private update(dt: number): void {
    this.age += dt;
    const state = this.journey;
    const player = this.zone.ctx?.player;
    const nearby = !!player && player.pos.distanceToSquared(this.node.position) < 100 * 100;
    const piloting = nearby && player!.mode === 'board' && !player!.platform && player!.pos.y > this.node.position.y - 9;
    if (state.phase === 'unfurling') {
      this.wait += dt;
      state.unfurl = smoothstep(0, 3.1, this.wait);
      state.tension = state.unfurl * 0.4;
      if (piloting || !nearby || this.wait > 16) this.held = true;
      if (this.held && this.wait >= 3.1) {
        this.handoff = state.variant === 'handoff' && !!player && player.platform === this.platform;
        this.begin(KITEWICK_PATHS[state.route], 'berth', false, 'sailing');
      }
    }
    if (this.curve) {
      if (this.handoff && state.progress > 0.085) {
        this.handoff = false;
        this.pauseHandoff = true;
      }
      if (this.pauseHandoff) {
        this.wait += dt;
        if (piloting || this.wait > 4.5) this.pauseHandoff = false;
      }
      if (!this.pauseHandoff) this.elapsed += dt;
      const u = clamp(this.elapsed / this.duration, 0, 1);
      state.progress = u;
      const along = smoothstep(0, 1, u);
      this.poseOnCurve(this.reverse ? 1 - along : along, along);
      const target = this.pauseHandoff ? 0.32 : piloting ? 1 : 0.76;
      state.tension = damp(state.tension, target, 1.8, dt);
      if (this.destination === 'moored') state.unfurl = 1 - smoothstep(0.87, 1, u);
      if (u === 1) {
        this.curve = null;
        this.setPhase(this.destination);
      }
    } else {
      this.placeAtBerth();
      if (state.phase !== 'unfurling') state.tension = damp(state.tension, 0, 2, dt);
    }
    this.platform.sync(dt);
    this.rig.animate(this.age, state.unfurl, 0.3 + state.tension * 0.7);

    if (player && this.ferry.length && !player.launched) {
      if (player.mode === 'dead' || player.pos.y < 50) this.ferry.length = 0;
      else {
        const end = this.ferry.shift()!;
        player.rideGust(end, 0.5, clamp(player.pos.distanceTo(end) / 27, 0.6, 4));
      }
    }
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
    this.node.rotation.set(bob * 0.007, 0, bob * 0.005, 'YXZ');
  }
}

export function installKitewick(zone: Zone, rig: KitewickRig): KitewickJourney {
  const journey = new KitewickJourney(zone, rig);
  zone.kitewick = journey;
  return journey;
}
