import { Vector3 } from 'three';
import type { Emitter, GameEvents } from '../../core/events';
import { SIDE_ENDINGS, WINDGLASS_LINES } from '../data/journey';
import { FERRY_SALVAGE } from '../rpg/ferry';
import type { Interactable } from '../../world/sites';
import type { Spawner } from './spawner';
import type { DirectorHost } from './types';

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

/** Campaign interactions whose effects touch both a quest and the simulation. */
export class Campaign {
  private odaRide: 'story' | 'repeat' | null = null;
  private odaPassedOrchard = false;
  private homewardRide = false;
  private ringing = new Map<string, number>();
  private readonly openGround = new Vector3();
  private ferryWarning = 75;
  private ferryDefense = 0;
  private listening: { id: 'mossback_listen' | 'crew_song_pipe'; seconds: number } | null = null;

  constructor(
    private readonly host: DirectorHost,
    private readonly spawner: Spawner,
    private readonly bus: Emitter<GameEvents>,
  ) {}

  resetAttempt(): void {
    this.odaRide = null;
    this.odaPassedOrchard = false;
    this.homewardRide = false;
    this.ringing.clear();
    this.ferryWarning = 75;
    this.ferryDefense = 0;
    this.listening = null;
  }

  private step(quest: string, step: string): boolean {
    const { quests } = this.host.rpg;
    const progress = quests.progress(quest);
    return !!progress && quests.currentStep(progress)?.id === step;
  }

  galleryControl(gallery: string): string | null {
    const control = GALLERY_CONTROLS[gallery];
    return control && this.host.sites.interactable(control) && !this.host.rpg.flag(control) ? control : null;
  }

  interactionTarget(id: string): string {
    const { rpg, sites } = this.host;
    const control = SHRINE_CONTROL[id];
    if (control && sites.interactable(control) && !rpg.flag(`${id}_ready`)) {
      if (id === 'shrine_gale' && rpg.flag('shrine_gale_aligned')) {
        return rpg.flag('shrine_gale_check') ? 'shrine_gale_finish' : 'shrine_gale_check';
      }
      return control;
    }
    if (id === 'chime_gale' && sites.interactable('gull_louvers') && !rpg.flag('gull_louvers')) return 'gull_louvers';
    return id;
  }

  flagTarget(flag: string): string | null {
    if (flag === 'oda_last_ride' && this.odaRide) return this.odaPassedOrchard ? 'oda_ride_finish' : 'oda_ride_watch';
    return this.galleryControl(flag);
  }

  get repeatRideTarget(): { id: string; label: string } | null {
    if (this.odaRide !== 'repeat') return null;
    return this.odaPassedOrchard ? { id: 'oda_ride_finish', label: 'Bring Oda down at Kitewick' }
      : { id: 'oda_ride_watch', label: 'Fly past the Orchard with Oda' };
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
      case 'butterhorn_cache': return !!rpg.flag('butterhorn_fence_broken') && !rpg.flag('butterhorn_cache_open');
      case 'rootvault_air_1':
      case 'rootvault_air_2':
      case 'rootvault_air_3': return this.step('mq05', 'galleries') && !rpg.flag(id);
      case 'rootvault_turn_wind': return combat.canUseArenaAction(id, it.pos);
      case 'rootvault_lift': return rpg.flag('rootvault_lift_open') > 0;
      case 'belfry_lure_bell_1':
      case 'belfry_lure_bell_2': return this.step('mq06', 'gloomwings') && !this.ringing.has(id);
      case 'mossback_approach_line': return this.step('mq07', 'boarding');
      case 'shrine_ember_tow': return this.step('mq08', 'shrines') && !rpg.flag('shrine_ember_tow_started') && !rpg.flag('shrine_ember_ready');
      case 'shrine_gale_vane': return this.step('mq08', 'shrines') && !rpg.flag('shrine_gale_aligned') && !rpg.flag('shrine_gale_ready');
      case 'shrine_echo_false':
      case 'shrine_echo_answer': return this.step('mq08', 'shrines') && !rpg.flag('shrine_echo_ready');
      case 'gull_yard': return this.step('mq09', 'rigging') && !rpg.flag(id);
      case 'gull_louvers': return !rpg.flag(id) && (!!rpg.flag('boss_defeated:grask') || combat.canUseArenaAction(id, it.pos));
      case 'chime_gale': return !sites.interactable('gull_louvers') || rpg.flag('gull_louvers') > 0;
      case 'crown_gale_vane': return !rpg.flag('crown_gale_turned') && combat.canUseArenaAction(id, it.pos);
      case 'crown_practice': return this.step('mq10', 'vane') && !rpg.equipped.ranged;
      case 'oda_ride_start': return this.onFoot() && (this.step('mq10', 'last_ride') || rpg.quests.isComplete('mq10'));
      case 'ferry_cargo': return rpg.ferry.engaged && this.ferryDefense > 14 && this.ferryAtLanding();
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
      case 'windfall_raider_sail': this.divert(it.id, 'windfall_raid', 54); break;
      case 'butterhorn_cache':
        rpg.flagEvent('butterhorn_cache_open');
        rpg.loot.spawn(it.pos, { marks: 32, drops: [{ itemId: 'goat_horn', count: 2, rarity: 'common' },
          { itemId: 'tonic', count: 1, rarity: 'common' }] });
        break;
      case 'mossback_approach_line': this.divert(it.id, 'mossback_boarding', 150); break;
      case 'rootvault_air_1':
      case 'rootvault_air_2':
      case 'rootvault_air_3':
      case 'gull_yard': rpg.flagEvent(it.id); break;
      case 'rootvault_turn_wind': combat.useArenaAction(it.id, it.pos); break;
      case 'rootvault_lift': this.takeLift(); break;
      case 'gull_louvers':
        if (rpg.flag('boss_defeated:grask') || combat.useArenaAction(it.id, it.pos)) rpg.flagEvent(it.id);
        break;
      case 'belfry_lure_bell_1':
      case 'belfry_lure_bell_2': this.ringing.set(it.id, 7); break;
      case 'shrine_ember_tow':
        rpg.flagEvent('shrine_ember_tow_started');
        this.spawner.arm('ember_tow_defense');
        break;
      case 'shrine_gale_vane': rpg.flagEvent('shrine_gale_aligned'); break;
      case 'shrine_echo_false': rpg.core.toast('The call repeats before yours can reach it. Try the pipe downwind.', 'info'); break;
      case 'shrine_echo_answer': rpg.flagEvent('shrine_echo_ready'); break;
      case 'crown_gale_vane':
        if (combat.useArenaAction(it.id, it.pos)) rpg.flagEvent('crown_gale_turned');
        break;
      case 'crown_practice': rpg.ensureCrownTool(); break;
      case 'ferry_cargo':
        rpg.ferry.finish(true);
        rpg.happenings.secureFerryCargo();
        this.spawner.divertEncounter('ferry_escort');
        break;
      case 'ferry_salvage_notice': this.readDispatch(); break;
      case 'oda_ride_start':
        this.odaRide = rpg.quests.isComplete('mq10') ? 'repeat' : 'story';
        this.odaPassedOrchard = false;
        this.bus.emit('odaRideStarted', { repeat: this.odaRide === 'repeat' });
        break;
      case 'departure_bell': rpg.dialog.openDepartureBell(); break;
      case 'crew_mail_post':
      case 'crew_salvage_drop_1':
      case 'crew_salvage_drop_2': rpg.crew.doTask(it.id); break;
      case 'mossback_listen':
      case 'crew_song_pipe':
        this.listening = { id: it.id, seconds: 0 };
        rpg.core.toast('Stand quietly and listen.', 'info');
        break;
    }
  }

  private onFoot(): boolean {
    const { player } = this.host;
    return player.mode === 'foot' && (player.grounded ?? Math.abs(player.vel.y) < 0.5);
  }

  private updateListening(dt: number): void {
    if (!this.listening) return;
    const { player, rpg, sites } = this.host;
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
    if (this.listening.seconds < 2) return;
    this.listening = null;
    if (id === 'crew_song_pipe') rpg.crew.doTask(id);
    if (rpg.happenings.isActive('mossback_song')) rpg.flagEvent('mossback_song_heard');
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
      rpg.quests.track(null);
      rpg.core.toast(rpg.ferry.salvageCount === FERRY_SALVAGE.length
        ? 'All three parcels are accounted for. Take them to Ilse in the square.'
        : 'Three parcels washed into the Orchard. Follow the next marker and bring the cloth to Ilse.', 'quest');
      return;
    }
    const text = {
      waiting: 'The ferry calls at Kitewick, Anchorhold and Eastgate. Wait for the bronze bell before boarding.',
      at_risk: 'Red kites approach the ferry. Watch for the lowered white pennant, then make for her deck.',
      saved: 'The cloth is signed ashore. Bartleby is carrying a bolt of good weave for Ilse.',
      repaired: 'Ilse has sewn the replacement seam. The ferry calls at every berth again.',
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
    const deck = sites.pos('ferry_deck');
    const reached = !!deck && deck.distanceToSquared(player.pos) < 14 * 14;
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

  private divert(hook: string, encounter: string, xp: number): void {
    if (!this.spawner.divertEncounter(encounter)) return;
    this.host.rpg.flagEvent(hook);
    this.host.rpg.core.addXp(xp, 'quest');
  }

  private takeLift(): void {
    const { sites, ground, player } = this.host;
    const exit = sites.get('rootvault_lift_exit');
    if (!exit) return;
    const safe = this.openGround.copy(exit.pos);
    if (ground && !ground.isOpenGround(safe) && !ground.findOpenGround(exit.pos, safe, 9)) return;
    const from = player.pos.clone();
    player.teleport(safe, exit.yaw);
    this.bus.emit('campaignTransit', { id: 'rootvault_lift', from, to: safe.clone() });
  }

  private at(id: string): boolean {
    const site = this.host.sites.get(id);
    if (!site) return false;
    const player = this.host.player.pos;
    return Math.abs(player.y - site.pos.y) <= site.halfHeight &&
      Math.hypot(player.x - site.pos.x, player.z - site.pos.z) <= site.radius;
  }

  update(dt: number, canStartHappening: boolean): void {
    const { rpg, combat, player, sites } = this.host;
    combat.setGraskAnchorRing(this.step('mq09', 'grask') && !rpg.flag('gull_louvers') ? sites.pos('gull_louvers') : null);
    this.updateFerry(dt, canStartHappening);
    this.updateListening(dt);
    for (const [id, age] of this.ringing) {
      const point = sites.pos(id);
      if (!point || age <= dt || combat.pulseBelfryBell(point) > 0) this.ringing.delete(id);
      else this.ringing.set(id, age - dt);
    }
    if (player.mode !== 'board') return;
    if (rpg.flag('shrine_gale_aligned') && !rpg.flag('shrine_gale_ready')) {
      if (!rpg.flag('shrine_gale_check') && this.at('shrine_gale_check')) rpg.flagEvent('shrine_gale_check');
      if (rpg.flag('shrine_gale_check') && this.at('shrine_gale_finish')) rpg.flagEvent('shrine_gale_ready');
    }
    if (this.odaRide) {
      if (this.at('oda_ride_watch')) this.odaPassedOrchard = true;
      if (this.odaPassedOrchard && this.at('oda_ride_finish')) {
        const repeat = this.odaRide === 'repeat';
        this.odaRide = null;
        rpg.flagEvent(repeat ? 'oda_repeat_ride' : 'oda_last_ride');
        this.bus.emit('odaRideFinished', { repeat, sideEndings: Object.values(SIDE_ENDINGS).filter((id) => rpg.flag(id) > 0) });
      }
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
