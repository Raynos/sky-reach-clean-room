import type { Emitter, GameEvents } from '../../core/events';
import { audio } from '../../core/audio';
import type { Object3D, Vector3 } from 'three';
import { smoothstep } from '../../util/noise';
import { KITE_RUN_ARRIVAL, SIDE_ENDINGS, WINDGLASS_LINES, signalLeg } from '../data/journey';
import { FERRY_SALVAGE } from '../rpg/ferry';
import { objectiveNeed } from '../rpg/quests';
import type { Interactable, Site } from '../../world/sites';
import { HOLD_Y, MAIN_Y, STAGE_TOP, STAGE_Z0 } from '../../world/gull/ship';
import type { Spawner } from './spawner';
import type { DirectorHost } from './types';
import { LookoutPass } from './lookout';
import { FerryWatch } from './ferryWatch';

const GALLERY_CONTROLS: Readonly<Record<string, string>> = {
  rootvault_g1: 'rootvault_air_1',
  rootvault_g2: 'rootvault_air_2',
  rootvault_g3: 'rootvault_air_3',
  gull_rigging: 'gull_yard',
};

const SHRINE_CONTROL: Readonly<Record<string, string>> = {
  shrine_ember: 'shrine_ember_tow',
  shrine_gale: 'shrine_gale_vane',
  shrine_echo: 'shrine_echo_answer',
};

const WINDFALL_RAID_CUE = 2.5;
const WINDFALL_WIND_RETURN = 4;
const MOSSBACK_LINE = 'mossback_approach_line';

interface MossbackLineView {
  readonly anchor: Readonly<Site>;
  readonly landing: Readonly<Site>;
  readonly phase: 'hidden' | 'taut' | 'cut';
  readonly age: number | null;
}

/** Campaign interactions whose effects touch both a quest and the simulation. */
export class Campaign {
  readonly lookout=new LookoutPass();
  readonly ferryWatch: FerryWatch;
  private odaRide: 'story' | 'repeat' | null = null;
  private odaRideSerial = 0;
  private odaPassedOrchard = false;
  private homewardRide = false;
  private ringing = new Map<string, number>();
  private ferryWarning = 75;
  private ferryDefense = 0;
  private listening: { id: 'mossback_listen' | 'crew_song_pipe'; seconds: number; sounded: boolean } | null = null;
  private lanternProgress = 0;
  private lookoutAge: number | null = null;
  private mossbackLineTautAge = 0;
  private mossbackLineCutAge: number | null = null;

  constructor(
    private readonly host: DirectorHost,
    private readonly spawner: Spawner,
    private readonly bus: Emitter<GameEvents>,
  ) {
    this.ferryWatch = new FerryWatch(host, spawner, bus);
  }

  resetAttempt(): void {
    const { rpg, combat } = this.host;
    if (rpg.flag('shrine_gale_ready') && !rpg.flag('shrine_order:gale') &&
        this.step('mq08', 'shrines') && combat.groupAlive('shrine_gale_warden')) {
      rpg.core.setFlag('shrine_gale_recall', 1);
    }
    this.odaRide = null;
    this.odaPassedOrchard = false;
    this.homewardRide = false;
    this.ringing.clear();
    this.ferryWarning = 75;
    this.ferryDefense = 0;
    this.ferryWatch.reset();
    this.listening = null;
    this.lanternProgress = 0;
    this.lookoutAge = null;
    this.lookout.reset();
    this.mossbackLineTautAge = 0;
    this.mossbackLineCutAge = null;
  }

  private step(quest: string, step: string): boolean {
    const { quests } = this.host.rpg;
    const progress = quests.progress(quest);
    return !!progress && quests.currentStep(progress)?.id === step;
  }

  beforeTalk(npcId: string): void {
    if (npcId === 'pim' && this.step('mq03', 'pim')) {
      this.lookoutAge = 0;
      const rock=this.host.sites.pos('windfall_lookout');
      if(rock)this.lookout.begin(rock);
    }
  }

  get lookoutHoldingRaid(): boolean {
    return this.lookoutAge !== null && this.lookoutAge < WINDFALL_RAID_CUE;
  }

  /** Only the first lookout conversation holds the raiders in their opening formation. */
  get showingLookout(): boolean {
    return this.lookoutAge !== null && this.host.rpg.dialog.current?.npcId === 'pim' &&
      this.spawner.encounters.get('windfall_raid')?.state === 'armed';
  }

  get windfallStillness(): number {
    const age = this.lookoutAge;
    return age === null ? 0 : smoothstep(0, 1.15, age) * (1 - smoothstep(WINDFALL_RAID_CUE, WINDFALL_WIND_RETURN, age));
  }

  /** Live rope ends on the same moving back. A restored cut has no running animation. */
  get mossbackLine(): MossbackLineView | null {
    const { rpg, sites } = this.host;
    const anchor = sites.get(MOSSBACK_LINE);
    const landing = sites.get('mossback_line_landing');
    if (!anchor || !landing) return null;
    const phase = rpg.flag(MOSSBACK_LINE) ? 'cut' : this.step('mq07', 'boarding') ? 'taut' : 'hidden';
    const age = phase === 'cut' ? this.mossbackLineCutAge : phase === 'taut' ? this.mossbackLineTautAge : null;
    return { anchor, landing, phase, age };
  }

  practiceGust({ origin, dir, air }: GameEvents['playerGust']): void {
    const { rpg, sites } = this.host;
    if (!air && this.listening?.id === 'crew_song_pipe' && this.listening.sounded && this.onFoot()) {
      const pipe = sites.pos('crew_song_pipe');
      if (pipe && pipe.distanceToSquared(this.host.player.pos) <= 4.5 ** 2) {
        const x = pipe.x - origin.x, z = pipe.z - origin.z;
        const distance = Math.hypot(x, z);
        if (Math.abs(pipe.y - origin.y) < 2.4 && (distance < 0.7 || x * dir.x + z * dir.z >= distance * 0.69)) {
          this.finishListening(pipe, true);
          return;
        }
      }
    }
    const target = sites.pos('ilse_gust_ribbon');
    if (!target || air || !rpg.unlocked('gust') || rpg.flag('ilse_gust_practiced')) return;
    const x = target.x - origin.x, z = target.z - origin.z;
    const distance = Math.hypot(x, z);
    if (distance > 9 || Math.abs(target.y - origin.y) > 2 || (x * dir.x + z * dir.z) < distance * 0.74) return;
    rpg.flagEvent('ilse_gust_practiced');
    this.bus.emit('ilseGustLesson', { at: target.clone() });
    rpg.core.toast('The ribbon snaps. Ilse calls, “There it is!”', 'discovery');
  }

  galleryControl(gallery: string): string | null {
    const control = GALLERY_CONTROLS[gallery];
    const { rpg, sites } = this.host;
    if (!control || !sites.interactable(control) || rpg.flag(control)) return null;
    if (gallery === 'rootvault_g2' && rpg.flag('rootvault_shutter_turned')) return 'rootvault_worker_safe';
    if (gallery === 'rootvault_g3' && rpg.flag('rootvault_keel_pressure') && sites.interactable('rootvault_keel_latch')) return 'rootvault_keel_latch';
    return control;
  }

  galleryReadyToFight(gallery: string): boolean {
    return !this.galleryControl(gallery) || (gallery === 'rootvault_g3' && !!this.host.rpg.flag('rootvault_keel_pressure'));
  }

  galleryCleared(gallery: string): void {
    const { sites, rpg } = this.host;
    if (gallery === 'rootvault_g3' && sites.interactable('rootvault_keel_latch') && !rpg.flag('rootvault_air_3')) {
      rpg.flagEvent('rootvault_keel_room_clear');
    } else {
      this.bus.emit('questFlag', { flag: gallery });
    }
  }

  interactionCue(target: string): string {
    switch (target) {
      case 'shrine_gale_vane': return this.host.rpg.flag('shrine_gale_ready')
        ? 'Call the kites again to ground Galecaller' : 'Turn the vane to sweep away the guns';
      case 'shrine_gale_check': return 'Ride the blue current past the first pennant';
      case 'shrine_gale_finish': return 'Lead the kites past the second pennant';
      case 'shrine_echo_answer': return 'Answer the pipe downwind';
      case 'shrine_ember_tow': return this.host.rpg.flag('shrine_ember_tow_started') ? '' : 'Fasten the towline for the crew';
      default: return '';
    }
  }

  interactionTarget(id: string): string {
    const { rpg, sites } = this.host;
    const control = SHRINE_CONTROL[id];
    if (control && sites.interactable(control)) {
      if (id !== 'shrine_gale') return rpg.flag(`${id}_ready`) ? id : control;
      const leg = signalLeg(rpg);
      if (leg === 'spent' || (rpg.flag('shrine_gale_ready') && !this.host.combat.groupAlive('shrine_gale_warden'))) return id;
      if (leg !== 'vane') return 'shrine_gale_' + leg;
      return control;
    }
    if (id === 'chime_gale' && sites.interactable('gull_louvers') && !rpg.flag('gull_louvers')) return 'gull_louvers';
    return id;
  }

  /** The departing wind starts at the jump stage above the two enclosed decks. */
  gullDepartureGuide(out: Vector3): string | null {
    const { player, sites } = this.host;
    const hold = sites.get('gull_hold_way');
    if (!hold?.anchor || hold.platform !== player.platform) return null;
    const local = hold.anchor.worldToLocal(player.pos.clone());
    const crownLeg = this.step('mq10', 'crown');
    if (crownLeg && hold.local && local.y < HOLD_Y + 0.55 && local.z <= hold.local.z - 4.75) {
      const vent = sites.interactable('gull_vent');
      if (vent?.enabled && vent.anchor === hold.anchor && vent.canUse?.()) {
        out.copy(vent.pos);
        return 'Ride the Gallery Vent';
      }
    }
    for (const [stairs, upper, label] of [
      [hold.local, sites.get('gull_gundeck')?.local, 'Climb from the hold to the gun deck'],
      [sites.get('gull_gundeck_way')?.local, sites.get('gull_deck')?.local, 'Climb from the gun deck to the open deck'],
    ] as const) {
      if (!stairs || !upper || local.y >= upper.y - 0.95) continue;
      out.copy(stairs);
      if (local.z < stairs.z - 1 && Math.abs(local.x - stairs.x) > 2) {
        out.y = local.y;
        out.z = local.z;
      } else {
        out.y = upper.y;
        out.z += 5;
      }
      hold.anchor.localToWorld(out);
      return label;
    }
    return crownLeg && player.mode === 'foot' && !player.launched
      ? this.gullStageRamp(hold.anchor, local, out) : null;
  }

  private gullStageRamp(hull: Object3D, local: Vector3, out: Vector3): string | null {
    const stage = hull.worldToLocal(out.clone());
    if (local.y > STAGE_TOP + 0.55 || Math.abs(stage.y - STAGE_TOP) > 0.2) return null;
    // The centre between the galleries is open to the gun deck. Stay on
    // the catwalk until it joins the main deck before crossing the ship.
    if (local.z < -7.4) {
      const bank = Math.sign(local.x) || Math.sign(stage.x);
      const join = local.z < -24 && Math.abs(local.x) > 8.9 ? local.z : -6.3;
      hull.localToWorld(out.set(bank * 8.15, MAIN_Y, join));
      return 'Follow the gallery onto the open deck';
    }
    const side = Math.sign(stage.x);
    const rampX = side * 8.1;
    if (local.y > STAGE_TOP - 0.24 && side * local.x > 7 && local.z >= STAGE_Z0 - 0.3) {
      if (Math.abs(local.z - stage.z) <= 0.5) return null;
      // Walk out to the lip along the stage, clear of its forward rail.
      hull.localToWorld(out.set(Math.max(8.1, Math.min(Math.abs(stage.x), side * local.x)) * side, STAGE_TOP, stage.z));
      return 'Turn along the departure stage';
    }
    const foot = STAGE_Z0 - 2.2;
    if (Math.abs(local.x - rampX) < 0.8 && local.z >= foot - 0.5 && local.z < STAGE_Z0 + 0.25) {
      hull.localToWorld(out.set(rampX, STAGE_TOP, STAGE_Z0 + 0.65));
      return 'Walk up the departure ramp';
    }
    hull.localToWorld(out.set(rampX, MAIN_Y, foot));
    return 'Line up with the departure ramp';
  }

  flagTarget(flag: string): string | null {
    if (flag === 'first_road_passenger' && this.host.rpg.flag('first_road_drawn')) return KITE_RUN_ARRIVAL;
    if (flag === 'oda_last_ride' && this.odaRide) return this.odaPassedOrchard ? 'oda_ride_finish' : 'oda_ride_watch';
    return this.galleryControl(flag);
  }

  get repeatRideTarget(): { id: string; label: string } | null {
    if (this.odaRide !== 'repeat') return null;
    return this.odaPassedOrchard ? { id: 'oda_ride_finish', label: 'Bring Oda down at Kitewick' }
      : { id: 'oda_ride_watch', label: 'Fly past the Orchard with Oda' };
  }

  get odaFlight(): { serial: number; repeat: boolean } | null {
    return this.odaRide ? { serial: this.odaRideSerial, repeat: this.odaRide === 'repeat' } : null;
  }

  get ferryRecoveryTarget(): { id: string; label: string } | null {
    const { rpg, sites, player } = this.host;
    if (!rpg.ferry.followingRecovery) return null;
    if (rpg.ferry.salvageCount === FERRY_SALVAGE.length) return { id: 'ilse', label: 'Return the sailcloth to Ilse' };
    let closest: string | null = null;
    let distance = Infinity;
    for (const id of FERRY_SALVAGE) {
      const pos = sites.pos(id) ?? sites.interactable(id)?.pos;
      if (!pos || rpg.flag(id)) continue;
      const d = player.pos.distanceToSquared(pos);
      if (d >= distance) continue;
      closest = id;
      distance = d;
    }
    return closest ? { id: closest, label: 'Recover a sailcloth parcel below the Orchard' } : null;
  }

  canUse(it: Interactable): boolean {
    const { rpg, combat, sites } = this.host;
    const id = it.id;
    if (WINDGLASS_LINES.some((line) => id === line)) return !rpg.flag(`found:${id}`);
    if (FERRY_SALVAGE.some((parcel) => id === parcel)) return rpg.ferry.status === 'lost' && !rpg.flag(id);
    if (SHRINE_CONTROL[id] && sites.interactable(SHRINE_CONTROL[id])) return rpg.flag(`${id}_ready`) > 0;
    switch (id) {
      case 'windfall_raider_sail': return this.step('mq04', 'raid');
      case 'ilse_gust_mark': return rpg.unlocked('gust') && !rpg.flag('ilse_gust_practiced');
      case 'butterhorn_cache': return !!rpg.flag('butterhorn_fence_broken') && !rpg.flag('butterhorn_cache_open');
      case 'rootvault_air_1':
        return this.step('mq05', 'galleries') && !rpg.flag(id);
      case 'rootvault_air_2': return this.step('mq05', 'galleries') && !rpg.flag(id) && !rpg.flag('rootvault_shutter_turned');
      case 'rootvault_air_3': return this.step('mq05', 'galleries') && !rpg.flag(id) && !rpg.flag('rootvault_keel_pressure');
      case 'rootvault_keel_latch': return this.step('mq05', 'galleries') && !!rpg.flag('rootvault_keel_pressure') && !rpg.flag('rootvault_air_3');
      case 'rootvault_turn_wind': return combat.canUseArenaAction(id, it.pos);
      case 'belfry_lure_bell_1':
      case 'belfry_lure_bell_2': return this.step('mq06', 'gloomwings') && !this.ringing.has(id);
      case MOSSBACK_LINE: return this.step('mq07', 'boarding');
      case 'shrine_ember_tow': return this.step('mq08', 'shrines') && !rpg.flag('shrine_ember_tow_started') && !rpg.flag('shrine_ember_ready');
      case 'shrine_gale_vane': return this.step('mq08', 'shrines') && signalLeg(rpg) === 'vane' &&
        (!rpg.flag('shrine_gale_ready') || combat.groupAlive('shrine_gale_warden') > 0);
      case 'shrine_echo_false':
      case 'shrine_echo_answer': return this.step('mq08', 'shrines') && !rpg.flag('shrine_echo_ready');
      case 'gull_yard': return this.step('mq09', 'rigging') && !rpg.flag(id);
      case 'gull_louvers': return !rpg.flag(id) && (!!rpg.flag('boss_defeated:grask') || combat.canUseArenaAction(id, it.pos));
      case 'chime_gale': return !sites.interactable('gull_louvers') || rpg.flag('gull_louvers') > 0;
      case 'crown_gale_vane': return combat.canUseArenaAction(id, it.pos);
      case 'crown_practice': return this.step('mq10', 'vane') && !rpg.equipped.ranged;
      case 'oda_ride_start': return this.onFoot() && (this.step('mq10', 'last_ride') || rpg.quests.isComplete('mq10'));
      case 'ferry_cargo': return rpg.ferry.engaged && this.ferryDefense > 14 && this.ferryAtLanding();
      case 'ferry_watch_bell':
      case 'ferry_watch_bow_tie':
      case 'ferry_watch_stern_tie': return this.ferryWatch.canUse(id);
      case 'departure_bell': return rpg.quests.isComplete('mq10') && !rpg.crew.ashore && (it.canUse?.() ?? true);
      case 'crew_mail_post':
      case 'crew_salvage_drop_1':
      case 'crew_salvage_drop_2':
      case 'crew_song_pipe': return this.onFoot() && rpg.crew.hasTask(id) && this.listening?.id !== id;
      case 'mossback_listen': return this.onFoot() && rpg.happenings.isActive('mossback_song') && this.listening?.id !== id;
      default: return true;
    }
  }

  use(it: Interactable): void {
    const { combat, rpg } = this.host;
    if (FERRY_SALVAGE.some((parcel) => it.id === parcel)) rpg.ferry.salvage(it.id);
    switch (it.id) {
      case 'windfall_raider_sail': this.divert(it.id, 'mq04', 'windfall_raid', 19); break;
      case 'ilse_gust_mark': rpg.core.toast('Equip a fan, face the red ribbon and snap it open with Gust.', 'info'); break;
      case 'butterhorn_cache':
        rpg.flagEvent('butterhorn_cache_open');
        rpg.loot.spawn(it.pos, { marks: 32, drops: [{ itemId: 'goat_horn', count: 2, rarity: 'common' },
          { itemId: 'tonic', count: 1, rarity: 'common' }] });
        break;
      case MOSSBACK_LINE: {
        if (!this.divert(it.id, 'mq07', 'mossback_boarding', 31)) break;
        this.mossbackLineCutAge = 0;
        const landing = this.host.sites.pos('mossback_line_landing');
        if (landing) this.bus.emit('mossbackApproachCut', { at: it.pos.clone(), landing: landing.clone() });
        break;
      }
      case 'rootvault_air_1':
      case 'gull_yard': rpg.flagEvent(it.id); break;
      case 'rootvault_air_2':
        rpg.flagEvent(this.host.sites.get('rootvault_worker') ? 'rootvault_shutter_turned' : it.id);
        break;
      case 'rootvault_air_3':
        rpg.flagEvent(this.host.sites.interactable('rootvault_keel_latch') ? 'rootvault_keel_pressure' : it.id);
        break;
      case 'rootvault_keel_latch':
        rpg.flagEvent('rootvault_air_3');
        if (rpg.flag('rootvault_keel_room_clear')) this.bus.emit('questFlag', { flag: 'rootvault_g3' });
        break;
      case 'rootvault_turn_wind': combat.useArenaAction(it.id, it.pos); break;
      case 'gull_louvers':
        if (rpg.flag('boss_defeated:grask') || combat.useArenaAction(it.id, it.pos)) rpg.flagEvent(it.id);
        break;
      case 'belfry_lure_bell_1':
      case 'belfry_lure_bell_2': this.ringing.set(it.id, 7); break;
      case 'shrine_ember_tow':
        rpg.flagEvent('shrine_ember_tow_started');
        this.spawner.arm('ember_tow_defense');
        break;
      case 'shrine_gale_vane':
        if (rpg.flag('shrine_gale_ready')) rpg.core.setFlag('shrine_gale_recall', 2);
        else rpg.flagEvent('shrine_gale_aligned');
        this.host.player.mountBoard?.(Math.atan2(-1.7, 5.2));
        combat.galeSignal(it.pos, 'vane');
        rpg.core.toast('Lead the kites past both pennants.', 'quest');
        break;
      case 'shrine_echo_false': rpg.core.toast('The call repeats before yours can reach it. Try the pipe downwind.', 'info'); break;
      case 'shrine_echo_answer': rpg.flagEvent('shrine_echo_ready'); break;
      case 'crown_gale_vane':
        if (combat.useArenaAction(it.id, it.pos)) {
          if (!rpg.flag('crown_gale_turned')) rpg.flagEvent('crown_gale_turned');
          rpg.core.toast('The gale turns. Strike when Harrow lands!', 'quest');
        }
        break;
      case 'crown_practice': rpg.ensureCrownTool(); break;
      case 'ferry_cargo':
        rpg.ferry.finish(true);
        rpg.happenings.secureFerryCargo();
        this.spawner.divertEncounter('ferry_escort');
        break;
      case 'ferry_salvage_notice': this.readDispatch(); break;
      case 'ferry_watch_bell':
      case 'ferry_watch_bow_tie':
      case 'ferry_watch_stern_tie': this.ferryWatch.use(it.id); break;
      case 'oda_ride_start':
        rpg.bounties.track(null);
        this.odaRide = rpg.quests.isComplete('mq10') ? 'repeat' : 'story';
        this.odaRideSerial++;
        this.odaPassedOrchard = false;
        this.bus.emit('odaRideStarted', { repeat: this.odaRide === 'repeat' });
        break;
      case 'departure_bell': rpg.dialog.openDepartureBell(); break;
      case 'crew_mail_post': rpg.crew.doTask(it.id); break;
      case 'crew_salvage_drop_1':
      case 'crew_salvage_drop_2':
        if (rpg.crew.doTask(it.id)) rpg.happenings.creditSalvageGather();
        break;
      case 'mossback_listen':
      case 'crew_song_pipe':
        this.listening = { id: it.id, seconds: 0, sounded: false };
        rpg.core.toast(it.id === 'crew_song_pipe' ? 'Stand quietly, or face the pipe and answer the note with Gust.' : 'Stand quietly and listen.', 'info');
        break;
    }
  }

  private onFoot(): boolean {
    const { player } = this.host;
    return player.mode === 'foot' && (player.grounded ?? Math.abs(player.vel.y) < 0.5);
  }

  private updateListening(dt: number): void {
    if (!this.listening) return;
    const { player, sites } = this.host;
    const { id } = this.listening;
    const listener = sites.interactable(id);
    if (!listener || player.pos.distanceToSquared(listener.pos) > 4.5 ** 2 || !this.onFoot()) {
      this.listening = null;
      return;
    }
    if (Math.hypot(player.vel.x, player.vel.z) > 1.15) {
      this.listening.seconds = 0;
      return;
    }
    this.listening.seconds += dt;
    if (id === 'crew_song_pipe' && !this.listening.sounded && this.listening.seconds >= 0.28) {
      this.listening.sounded = true;
      audio.play('whale_song', { pos: listener.pos, volume: 0.85 });
    }
    if (this.listening.seconds >= 2) this.finishListening(listener.pos, false);
  }

  private finishListening(at: Vector3, answered: boolean): void {
    const { rpg } = this.host;
    const site = this.listening?.id;
    if (!site) return;
    this.listening = null;
    const replied = answered && rpg.crew.answerSong();
    if (replied) {
      audio.play('echo_whisper', { pos: at, volume: 0.75, power: 0.5 });
      rpg.core.toast('The pipe sends your answer out over the cloud.', 'discovery');
    } else if (site === 'crew_song_pipe') rpg.crew.doTask(site);
    if (rpg.happenings.isActive('mossback_song')) rpg.flagEvent('mossback_song_heard');
    this.bus.emit('mossbackSongHeard', { at: at.clone(), site, answered: replied });
  }

  private ferryAtLanding(): boolean {
    const deck = this.host.sites.pos('ferry_deck');
    if (!deck) return false;
    return ['kitewick_ferry', 'anchorhold_landing', 'eastgate_landing'].some((id) => {
      const berth = this.host.sites.pos(id);
      return !!berth && berth.distanceToSquared(deck) < 21 * 21;
    });
  }

  private readDispatch(): void {
    const { rpg } = this.host;
    if (rpg.ferry.followRecovery()) {
      rpg.bounties.track(null);
      rpg.quests.track(null);
      rpg.core.toast(rpg.ferry.salvageCount === FERRY_SALVAGE.length
        ? 'All three parcels are accounted for. Take them to Ilse in the square.'
        : 'Three parcels washed into the Orchard. Follow the next marker and bring the cloth to Ilse.', 'quest');
      return;
    }
    const text = {
      waiting: 'The ferry calls at Kitewick, Anchorhold and Eastgate. Wait for the bronze bell before boarding.',
      at_risk: 'Red kites approach the ferry. Watch for the lowered white pennant, then make for her deck.',
      saved: 'The cloth is signed ashore and Bartleby has Ilse’s bolt. Ring Bessa’s bell aboard to stand another watch.',
      repaired: 'Ilse has sewn the replacement seam. Ring Bessa’s bell aboard to stand another watch.',
      lost: 'Sailcloth parcels lie below the Orchard bridges.',
    }[rpg.ferry.status];
    rpg.core.toast(text, 'info');
  }

  startFerryWarning(): boolean {
    const { sites, player, rpg } = this.host;
    const deck = sites.pos('ferry_deck');
    if (!deck || deck.distanceToSquared(player.pos) > 180 * 180 || !rpg.ferry.warn()) return false;
    this.ferryWarning = 75;
    return true;
  }

  private updateFerry(dt: number, canStart: boolean): void {
    const { rpg, sites, player } = this.host;
    if (rpg.ferry.engaged) {
      this.ferryDefense += dt;
      return;
    }
    const deck = sites.get('ferry_deck');
    const close = !!deck && deck.pos.distanceToSquared(player.pos) < 14 ** 2;
    const riding = player.platform === deck?.platform;
    const intercepting = !!deck && player.mode === 'board' && !player.grounded &&
      Math.abs(player.pos.y - deck.pos.y) < 5 && Math.hypot(player.pos.x - deck.pos.x, player.pos.z - deck.pos.z) < 9;
    const reached = close && (!deck.platform || riding || intercepting);
    if (canStart && reached && this.step('sq_ferry', 'escort')) this.startFerryWarning();
    if (rpg.ferry.status !== 'at_risk') return;
    if (canStart && reached && rpg.happenings.start('kite_raid')) {
      rpg.ferry.join();
      this.ferryDefense = 0;
      this.spawner.arm('ferry_escort');
    } else {
      this.ferryWarning -= dt;
      if (this.ferryWarning <= 0) rpg.ferry.finish(false);
    }
  }

  private divert(hook: string, quest: string, encounter: string, xpPerRaider: number): boolean {
    const { rpg } = this.host;
    const progress = rpg.quests.progress(quest);
    const objectives = progress ? rpg.quests.currentStep(progress)?.objectives : undefined;
    const index = objectives?.findIndex((o) => o.type === 'encounter' && o.id === encounter) ?? -1;
    const goal = objectives?.[index];
    if (!goal || !progress) return false;
    const remaining = Math.max(0, objectiveNeed(goal) - (progress.progress[index] ?? 0));
    if (!this.spawner.divertEncounter(encounter)) return false;
    rpg.flagEvent(hook);
    rpg.core.addXp(remaining * xpPerRaider, 'quest');
    return true;
  }

  private at(id: string): boolean {
    const site = this.host.sites.get(id);
    if (!site) return false;
    const player = this.host.player.pos;
    return Math.abs(player.y - site.pos.y) <= site.halfHeight &&
      Math.hypot(player.x - site.pos.x, player.z - site.pos.z) <= site.radius;
  }

  private updateLanternWorker(dt: number): void {
    const { rpg, sites } = this.host;
    const worker = sites.pos('rootvault_worker');
    const start = sites.pos('rootvault_worker_start');
    const safe = sites.pos('rootvault_worker_safe');
    if (!worker || !start || !safe) return;
    if (rpg.flag('rootvault_air_2')) {
      worker.copy(safe);
      return;
    }
    if (rpg.flag('rootvault_shutter_turned') && this.at('rootvault_g2')) this.lanternProgress = Math.min(1, this.lanternProgress + dt / 3.8);
    worker.lerpVectors(start, safe, this.lanternProgress);
    if (this.lanternProgress === 1) rpg.flagEvent('rootvault_air_2');
  }

  update(dt: number, canStartHappening: boolean): void {
    const { rpg, combat, player, sites } = this.host;
    // The talk arms the wave immediately. The harpoon flies when Suli lets go.
    if (this.step('mq07', 'boarding') && (!rpg.dialog.current || this.mossbackLineTautAge > 0)) this.mossbackLineTautAge += dt;
    if (this.mossbackLineCutAge !== null) this.mossbackLineCutAge += dt;
    if(this.lookout.time>=0){
      const rock=sites.pos('windfall_lookout');
      const raid=this.spawner.encounters.get('windfall_raid');
      if(rock)this.lookout.update(dt,rock,raid?.state==='armed'?raid.waves[0][0].g:undefined);
      else this.lookout.reset();
    }
    if (this.lookoutAge !== null) {
      const talking = this.lookoutAge <= WINDFALL_RAID_CUE && rpg.dialog.current?.npcId === 'pim';
      const age = this.lookoutAge + dt;
      this.lookoutAge = talking ? Math.min(age, WINDFALL_RAID_CUE)
        : age < WINDFALL_WIND_RETURN ? age : null;
    }
    combat.setGraskAnchorRing(this.step('mq09', 'grask') && !rpg.flag('gull_louvers') ? sites.pos('gull_louvers') : null);
    this.updateFerry(dt, canStartHappening);
    this.ferryWatch.update(dt, canStartHappening);
    this.updateListening(dt);
    this.updateLanternWorker(dt);
    for (const [id, age] of this.ringing) {
      const point = sites.pos(id);
      if (!point || age <= dt || combat.pulseBelfryBell(point) > 0) this.ringing.delete(id);
      else this.ringing.set(id, age - dt);
    }
    const onBoard = player.mode === 'board';
    if (this.odaRide) {
      if (!this.odaPassedOrchard && onBoard && this.at('oda_ride_watch')) {
        this.odaPassedOrchard = true;
        if (this.odaRide === 'story') rpg.core.toast('Warden: “Keep your feet under you, Warden.”', 'quest');
      }
      const arriving = onBoard || (player.mode === 'foot' && player.grounded);
      if (arriving && this.odaPassedOrchard && this.at('oda_ride_finish')) {
        const repeat = this.odaRide === 'repeat';
        this.odaRide = null;
        if (repeat) rpg.flagEvent('oda_repeat_ride');
        else rpg.flagEvent('oda_last_ride');
        this.bus.emit('odaRideFinished', { repeat, sideEndings: Object.values(SIDE_ENDINGS).filter((id) => rpg.flag(id) > 0) });
      }
    }
    if (!onBoard) return;
    const leg = signalLeg(rpg);
    const recall = !!rpg.flag('shrine_gale_ready');
    if (leg === 'check' && this.at('shrine_gale_check')) {
      if (recall) rpg.core.setFlag('shrine_gale_recall', 3);
      else rpg.flagEvent('shrine_gale_check');
    } else if (leg === 'finish' && this.at('shrine_gale_finish')) {
      if (recall) rpg.core.setFlag('shrine_gale_recall', 0);
      else rpg.flagEvent('shrine_gale_ready');
      combat.galeSignal(this.host.sites.pos('shrine_gale_catch') ?? player.pos, 'wing');
      if (combat.groupAlive('shrine_gale_warden')) rpg.core.toast(recall
        ? 'The kites are back. Strike Galecaller!' : 'The flock breaks. Strike Galecaller!', 'quest');
    }
    if (this.step('mq10', 'epilogue') && !rpg.flag('brisa_home_road_taken')) {
      if (this.at('brisa_home_road_start') && player.vel.x < -2) this.homewardRide = true;
      if (this.homewardRide && this.at('brisa_home_road_finish')) {
        this.homewardRide = false;
        rpg.flagEvent('brisa_home_road_taken');
      }
    }
  }
}
