/**
 * The director: the non-visual glue between the built world (Sites, islands,
 * the player) and the game systems (rpg, combat).
 *
 *   const director = createDirector({ rpg, combat, sites, player, input, islands: world.byId, world: physics });
 *   director.load();
 *   // each frame, after sites.update(), combat.update() and rpg.update():
 *   director.update(dt);
 *
 * Locations & zones, interaction prompts, spawn tables, dungeon galleries,
 * bosses, scripted encounters, loot orbs, collectibles, falling / death /
 * respawn, the quest waypoint and markers, happenings and autosave.
 */
import { Vector3 } from 'three';
import { bus as globalBus, type Emitter, type GameEvents } from '../../core/events';
import type { Enemy } from '../contracts';
import { zephraLockPos } from '../combat/bosses';
import type { Interactable, Site } from '../../world/sites';
import { mossbackShellApproach } from '../../world/leviathan/back';
import { GLOW_APPROACH_DISTANCE, glowBridgeApproach, glowHalfWidth, type Leg } from '../../world/ways';
import '../../world/worldEvents';
import '../combat/events';
import './events';
import type { RespawnReason } from './events';
import { BOUNTIES, QUESTS, type BountyDef, type Objective } from '../data/quests';
import { NPCS } from '../data/npcs';
import { ENEMY_DEFS } from '../data/enemies';
import { SALVAGE_RETURN_WIND } from '../data/crew';
import { AMBIENT_SPAWNS, HELD_BY } from '../data/spawns';
import { STARTER_RAM_FLAG, WINDGLASS_LINES } from '../data/journey';
import type { NpcMarker, StorageLike } from '../rpg';
import type { ReachCall } from '../rpg/reach';
import {
  defaultStorage, deserialize, DIRECTOR_KEY, DIRECTOR_VERSION, newerSave,
  parseDirectorSave, readSavePair, writeSavePair, type DirectorSave,
} from '../rpg/save';
import { LootOrbs, Starfall } from './loot';
import { islandPoint, Spawner, type GroupRec } from './spawner';
import { Campaign } from './campaign';
import { describeChart, type ChartPlan, type ChartRoute } from './chart';
import { killMatches } from '../rpg/quests';
import type {
  DirectorHost, DirectorOptions, LootOrb, QuestMarker, QuestMarkerKind, StarShard, Waypoint,
} from './types';

export type * from './types';
export type { ChartLeg, ChartPoint, ChartRoute } from './chart';
export type { RespawnReason } from './events';
export { Spawner } from './spawner';
export { LootOrbs, Starfall, ORB_MAGNET_R, ORB_COLLECT_R, ORB_AUTO_COLLECT } from './loot';

/** The envelope with the world stamp (docs/SAVES.md). */
export const DIRECTOR_SAVE_KEY = DIRECTOR_KEY;
export const DIRECTOR_SAVE_VERSION = DIRECTOR_VERSION;
export const RESPAWN_SECONDS: Readonly<Record<RespawnReason, number>> = { fell: 0.7, died: 2.6 };
/** Interactable ids of wind shrines: `windshrine_<siteId>`. */
export const SHRINE_PREFIX = 'windshrine_';
export const AUTOSAVE_EVERY = 60;
const WAYPOINT_NEAR = 5;
/** Flags the player controller raises; the waypoint points at a `hint_<flag>` site when one exists. */
export const HINT_FLAGS: readonly string[] = ['windriver_ridden', 'glowbridge_ridden', 'updraft_ridden', 'mossback_landed'];

const HAPPENING_IDS = ['kite_raid', 'ferry_watch', 'starfall', 'mossback_song', 'merchant_balloon'] as const;
const BALLOON_IDS = ['merchant_balloon', 'bartleby'] as const;
const MARKER_KIND: Record<Exclude<NpcMarker, null>, QuestMarkerKind> = {
  available: 'questAvailable',
  turnin: 'questTurnIn',
  progress: 'questActive',
  later: 'questLater',
};
/** Gallery trigger radius when its site is a plain point. */
const POINT_TRIGGER_R = 14;
const CHEST = 0.9;
const BELFRY_BELL = 'belfry_bell';
const BELFRY_RUNG = 'belfry_bell_rung';
const BELFRY_RESPONSE_SECONDS = 1.2;

interface ZoneRt {
  site: Site;
  inside: boolean;
}

/** Continue is offered when player progress is readable, including before the director's first write. */
export function hasDirectorSave(storage: StorageLike): boolean {
  return deserialize(readSavePair(storage).rpg) !== null;
}

const _v = new Vector3();
const _w = new Vector3();
const _respawnView = new Vector3();
const byRadiusDesc = (a: ZoneRt, b: ZoneRt) => b.site.radius - a.site.radius;

export class Director {
  /** Innermost zone the player stands in. */
  zone: string | null = null;
  /** Interactable the prompt offers (null = none). */
  prompt: Interactable | null = null;
  /** Boss whose fight is on (for the boss bar). */
  boss: Enemy | null = null;
  /** Where the tracked quest wants the player (refreshed ~4×/s). */
  waypoint: Waypoint | null = null;
  /** Zones entered at least once on this save. */
  readonly discovered = new Set<string>();

  readonly spawner: Spawner;
  private readonly campaign: Campaign;
  private readonly loot: LootOrbs;
  private readonly starfall: Starfall;
  private readonly bus: Emitter<GameEvents>;
  private readonly storage: StorageLike;
  private readonly rng: () => number;
  private readonly runHappenings: boolean;
  private readonly journey: DirectorOptions['journey'];
  private readonly saveTogether = () => this.save();
  private offs: (() => void)[] = [];
  private time = 0;

  private zones: ZoneRt[] = [];
  private zoneById = new Map<string, ZoneRt>();
  private siteCount = -1;
  private scratchZones: ZoneRt[] = [];
  private collectibleCount = -1;

  private froze = false;
  private enteredKeel = false;
  private belfryAnswer = 0;
  private resp = { active: false, reason: 'fell' as RespawnReason, t: 0, dur: 0, shrine: null as string | null, retryKeel: false };

  private stepDirty = true;
  private gateDirty = true;
  private reemitPending = false;
  private gateT = 0;
  private tickT = 0;
  private readonly wantedFlags = new Set<string>();
  private readonly wantedKills = new Set<string>();
  private readonly cleared: string[] = [];
  private readonly done: string[] = [];

  private waypointT = 0;
  private chartPlan: ChartPlan | null = null;
  private readonly suliMarkerLocal = new Vector3();
  private followSuliOnDeck = false;
  private readonly wp: Required<Waypoint> = {
    pos: new Vector3(), label: '', near: WAYPOINT_NEAR, finalLabel: '', target: new Vector3(), kind: null, wayId: null, exit: new Vector3(), legs: 0, onWay: false, hold: '', instruction: '', collar: 0,
  };
  /** The way the waypoint is routing through (kept while she is between places). */
  private leg: Leg | null = null;
  private legKey = '';
  /** She has been out on the kept leg's way (on its planks, in its wind). */
  private legRode = false;
  /** She has been to the top of the updraft she is on. */
  private legTop = false;
  /** Adrift on the board: the place to come down on (looked for again every so many frames). */
  private airLand: { pos: Vector3; label: string; kind: Leg['kind']; legs: number; chart: Extract<ChartPlan, { kind: 'air' }> } | null = null;
  private airTick = 0;

  private readonly markers: QuestMarker[] = [];
  private readonly markerPool: QuestMarker[] = [];
  private markerKey = [-1, -1, -1, -1, -1];
  private markerT = 0;

  private nextHappening: number;
  private balloonOpen: boolean | null = null;
  private balloonSeen = -1;
  private readonly candidates: string[] = [];

  private saveAt = -1;
  private sinceSave = 0;
  /** The stamp of the world this director runs in (see DirectorOptions.worldStamp). */
  readonly worldStamp: string;

  constructor(readonly host: DirectorHost, opts: DirectorOptions = {}) {
    this.worldStamp = opts.worldStamp ?? '';
    this.bus = opts.bus ?? globalBus;
    this.storage = opts.storage ?? defaultStorage();
    this.rng = opts.rng ?? Math.random;
    this.runHappenings = opts.happenings ?? true;
    this.journey = opts.journey;
    this.host.rpg.saveTogether = this.saveTogether;
    this.host.combat.setCrownCheckpoint(this.host.rpg.crownCheckpoint);
    this.syncRamFence();
    this.spawner = new Spawner(host, this.bus, opts.ambient ?? AMBIENT_SPAWNS);
    this.campaign = new Campaign(host, this.spawner, this.bus);
    this.loot = new LootOrbs(host, this.bus, this.rng);
    this.starfall = new Starfall(host, this.bus, this.rng);
    this.nextHappening = 200 + this.rng() * 100;
    this.subscribe();
  }

  /** Live loot orbs (stable array; read-only). */
  get orbs(): readonly LootOrb[] {
    return this.loot.orbs;
  }
  get odaFlight() { return this.campaign.odaFlight; }
  get lookout() { return this.campaign.lookout; }
  get windfallStillness(): number { return this.campaign.windfallStillness; }
  get mossbackLine() { return this.campaign.mossbackLine; }
  get ferryWatch() { return this.campaign.ferryWatch.view; }
  /** The moving ferry attracting the warning kites. */
  get raidCenter(): Vector3 | null {
    return this.host.rpg.ferry.status === 'at_risk' || this.campaign.ferryWatch.warning ? this.host.sites.pos('ferry_deck') : null;
  }
  /** Starfall shard pool (skip inactive entries). */
  get shards(): readonly StarShard[] {
    return this.starfall.shards;
  }
  /** A fall / death fade is running. */
  get respawning(): boolean {
    return this.resp.active;
  }

  /** The destination of this return, including the two boss shortcuts. */
  get respawnSite(): string {
    const r = this.resp;
    if (r.active && r.retryKeel && this.keelRetryPoint(_respawnView) !== null) return 'rootvault_g3';
    return (r.active && r.shrine) || this.host.rpg.lastShrine;
  }

  // ───────────────────────── wiring ─────────────────────────

  private subscribe(): void {
    const on = <K extends keyof GameEvents>(k: K, fn: (p: GameEvents[K]) => void) => this.offs.push(this.bus.on(k, fn));
    const stepChanged = () => {
      this.stepDirty = true;
      // The step event precedes its onStart rewards. Save the settled pair
      // at the end of this update, before the next objective is shown.
      this.saveSoon(0);
    };
    on('questStarted', stepChanged);
    on('questStepChanged', stepChanged);
    on('questCompleted', () => {
      this.gateDirty = true;
      this.saveSoon(0);
    });
    on('encounterRequested', (p) => {
      this.spawner.arm(p.id);
      this.gateDirty = true;
    });
    on('encounterStarted', ({ id }) => {
      if (id === 'windfall_raid') this.host.rpg.core.toast('Red kites on the wind! Turn their sail or drive them off.', 'quest');
    });
    on('questFlag', ({ flag }) => {
      const { input, player, rpg } = this.host;
      if (flag !== 'mossback_landed' || player.mode !== 'board' || player.platform?.id !== 'mossback' || !rpg.quests.isActive('mq07')) return;
      const stepOff = input.scheme === 'touch' ? 'Tap Board' : input.scheme === 'gamepad' ? 'Press LB' : 'Press R';
      rpg.core.toast(`${stepOff} to step off and speak with Suli.`, 'info');
    });
    on('interacted', () => (this.gateDirty = true));
    on('playerGust', (event) => this.campaign.practiceGust(event));
    on('shrineUnlocked', () => this.saveSoon(0.5));
    on('levelUp', () => this.saveSoon(1));
    on('lootDropped', (p) => void this.loot.spawn(p.dropId, p.pos, p.drops));
    on('lootCollected', (p) => this.loot.granted(p.dropId));
    on('playerFell', () => this.beginRespawn('fell'));
    on('playerDied', () => this.beginRespawn('died'));
    on('bossPhase', (p) => this.onBossPhase(p.enemy, p.phase));
    on('rpgRestored', () => this.syncRamFence());
    on('ramFenceBroken', ({ enemy, point }) => {
      const fence = this.host.sites.pos('butterhorn_fence');
      const { rpg } = this.host;
      if (enemy.defId !== 'elite_butterhorn' || !fence || fence.distanceToSquared(point) > 0.25 || rpg.flag('butterhorn_fence_broken')) return;
      rpg.flagEvent('butterhorn_fence_broken');
      this.syncRamFence();
      this.saveSoon(0.5);
    });
    on('graskAnchorCaught', ({ enemy, point }) => {
      const ring = this.host.sites.pos('gull_louvers');
      const { rpg } = this.host;
      if (enemy.defId !== 'boss_grask' || !ring || ring.distanceToSquared(point) > 1 || rpg.flag('gull_louvers')) return;
      rpg.flagEvent('gull_louvers');
      rpg.flagEvent('grask_anchor_caught');
      this.saveSoon(0.5);
    });
    on('zephraLockBroken', () => {
      this.host.combat.setCrownCheckpoint(this.host.rpg.crownCheckpoint);
      this.save();
    });
    on('enemyKilled', (p) => this.onEnemyKilled(p.enemy));
    on('enemyRemoved', (p) => {
      if (this.boss === p.enemy) {
        this.boss = null;
        this.bus.emit('bossDisengaged', { enemy: p.enemy });
      }
    });
    on('happeningStarted', (p) => {
      if (p.id === 'starfall') this.starfall.start();
      this.reemitPending = true; // reach-type happenings count zones you already stand in
    });
    on('happeningEnded', (p) => {
      if (p.id === 'kite_raid' && this.host.rpg.ferry.status === 'lost' && !this.host.rpg.quests.isActive('sq_ferry')) this.spawner.disarm('ferry_escort');
      if (p.id === 'ferry_watch') this.campaign.ferryWatch.ended(p.success);
      if (p.id === 'starfall') this.starfall.stop();
    });
    on('reachReplied', (p) => {
      if (p.id === 'ferry_watch') this.campaign.ferryWatch.reply(p.reply);
    });
    on('reachTrackingChanged', () => {
      // The player can choose a different marker while the world clock is paused.
      this.airTick = 0;
      this.refreshWaypoint();
    });
    on('bountiesChanged', () => { this.waypointT = 0; });
    on('courierChanged', () => { this.waypointT = 0; });
  }

  private syncRamFence(): void {
    const { combat, rpg, sites } = this.host;
    combat.setRamFence(rpg.flag('butterhorn_fence_broken') ? null : sites.pos('butterhorn_fence'));
  }

  dispose(): void {
    if (this.host.rpg.saveTogether === this.saveTogether) this.host.rpg.saveTogether = null;
    for (const off of this.offs) off();
    this.offs.length = 0;
    this.spawner.dispose();
    this.loot.clear();
    this.starfall.stop();
    if (this.froze) this.host.player.frozen = false;
    this.froze = false;
  }

  // ───────────────────────── frame ─────────────────────────

  update(dt: number): void {
    if (!(dt > 0)) return;
    if (dt > 0.25) dt = 0.25;
    this.time += dt;
    const pl = this.host.player;
    const live = pl.alive && !this.resp.active && !this.host.rpg.dead;
    if (live) this.host.rpg.courier.observe(pl.pos, dt);
    if (live) this.tryCrownCatch();

    this.spawner.update(dt);
    if (this.resp.active) this.updateRespawn(dt);
    if (live) {
      this.updateZones();
      if (pl.grounded) this.enteredKeel = this.inZone('rootvault_heart');
      this.updateShrineArrival(dt);
      this.campaign.update(dt, this.canStartHappening());
      this.startCrewHappening();
    }
    this.updateBelfryAnswer(dt);
    if (this.stepDirty) {
      this.stepDirty = false;
      this.gateDirty = true;
      this.reemitPending = true;
      this.waypointT = 0;
      this.markerT = 0;
    }
    if (this.reemitPending && live) {
      this.reemitPending = false;
      this.reemitZones();
    }
    this.updateInteract();
    this.updateFreeze();
    this.updateCollectibles(live);

    this.gateT -= dt;
    if (this.gateDirty || this.gateT <= 0) {
      this.gateDirty = false;
      this.gateT = 0.5;
      this.refreshGates();
    }
    this.tickT += dt;
    if (this.tickT >= 0.1) {
      const step = this.tickT;
      this.tickT = 0;
      this.updateScripted(step, live);
    }
    this.loot.update(dt, live);
    this.starfall.update(dt, live);

    this.waypointT -= dt;
    // Refresh a moving aim point at combat speed. A quest route normally
    // updates four times a second and can lag several metres behind her.
    if (this.wp.collar && !this.trackCollar(this.wp)) this.waypointT = 0;
    if (this.waypointT <= 0) {
      this.waypointT = 0.25;
      this.refreshWaypoint();
    }
    if (this.followSuliOnDeck) this.moveSuliWaypoint();
    this.updateBalloon();
    if (this.runHappenings) this.updateHappenings();
    this.updateAutosave(dt);
  }

  // ───────────────────────── zones ─────────────────────────

  private rebuildZones(): void {
    const old = this.zoneById;
    this.zones = [];
    this.zoneById = new Map();
    for (const s of this.host.sites.sites.values()) {
      const prev = old.get(s.id);
      const z = prev && prev.site === s ? prev : { site: s, inside: false };
      this.zones.push(z);
      this.zoneById.set(s.id, z);
    }
    this.siteCount = this.host.sites.sites.size;
  }

  private updateZones(): void {
    if (this.host.sites.sites.size !== this.siteCount) this.rebuildZones();
    const p = this.host.player.pos;
    let inner: ZoneRt | null = null;
    // nobody arrives anywhere while plunging through the sky; they arrive when they land or catch themselves
    const pm = this.host.player.mode;
    const plunging = (pm === 'dive' || pm === 'foot') && this.host.player.vel.y < -10;
    for (const z of this.zones) {
      const s = z.site;
      const r = s.radius;
      if (r <= 0) {
        if (z.inside) this.leave(z);
        continue;
      }
      const dx = p.x - s.pos.x;
      const dz = p.z - s.pos.z;
      // a place is its ground and the air over it: falling past underneath is not arriving
      // (a ship's decks hang below its mark, so anything that moves keeps its full height)
      const up = s.halfHeight > 0 ? s.halfHeight : r;
      const hh = p.y >= s.pos.y || s.platform ? up : Math.min(up, 14);
      const dy = Math.abs(p.y - s.pos.y);
      const d2 = dx * dx + dz * dz;
      if (!z.inside) {
        if (d2 <= r * r && dy <= hh && !plunging) {
          z.inside = true;
          this.bus.emit('locationReached', { id: s.id });
          this.attuneOnArrival(s.id);
        }
      } else {
        // hysteresis: leave only well outside the edge
        const ro = r * 1.1 + 1;
        if (d2 > ro * ro || dy > hh * 1.1 + 1) this.leave(z);
      }
      if (z.inside && (!inner || r < inner.site.radius)) inner = z;
    }
    const id = inner ? inner.site.id : null;
    if (id !== this.zone) {
      this.zone = id;
      if (id) {
        const first = !this.discovered.has(id);
        if (first) {
          this.discovered.add(id);
          this.saveSoon(3);
        }
        this.bus.emit('zoneEntered', { id, first });
      }
    }
  }

  private shrinePending: string | null = null;
  private shrineT = 0;

  /**
   * Setting foot somewhere that keeps a wind shrine makes it the place you wake after a fall: no detour
   * to touch the crystal. Only once you have stood there a moment; riding past overhead does not count.
   */
  private attuneOnArrival(siteId: string): void {
    if (this.host.rpg.lastShrine === siteId) return;
    const want = SHRINE_PREFIX + siteId;
    const list = this.host.sites.interactables;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === want) {
        this.shrinePending = siteId;
        this.shrineT = 0;
        return;
      }
    }
  }

  private updateShrineArrival(dt: number): void {
    const id = this.shrinePending;
    if (!id) return;
    const z = this.zoneById.get(id);
    if (!z || !z.inside || this.host.rpg.lastShrine === id) {
      this.shrinePending = null;
      return;
    }
    const pl = this.host.player;
    // on its ground, not on a ship or a ferry passing over it
    // (a mover's own shrine, Mossback's, is a site on that mover: standing on him there still counts)
    if (pl.mode !== 'foot' || Math.abs(pl.vel.y) > 4 || Math.abs(pl.pos.y - z.site.pos.y) > 8 || (pl.platform && z.site.platform !== pl.platform)) {
      this.shrineT = 0;
      return;
    }
    this.shrineT += dt;
    if (this.shrineT < 1.5) return;
    this.shrinePending = null;
    this.host.rpg.unlockShrine(id);
    this.saveSoon(3);
  }

  private leave(z: ZoneRt): void {
    z.inside = false;
    this.bus.emit('zoneLeft', { id: z.site.id });
  }

  /** Let a newly acquired reach objective count when the player is already there. */
  private reemitZones(): void {
    const list = this.scratchZones;
    list.length = 0;
    for (const z of this.zones) if (z.inside) list.push(z);
    list.sort(byRadiusDesc);
    const { quests, happenings } = this.host.rpg;
    for (const z of list) {
      const id = z.site.id;
      if (quests.wantsReach(id) || happenings.wantsReach(id)) this.bus.emit('locationReached', { id });
    }
    if (this.zone !== null) quests.lastLocation = this.zone;
    list.length = 0;
  }

  /** Is the player inside site `id`'s zone (plain points: within 14 m)? */
  inZone(id: string): boolean {
    const z = this.zoneById.get(id);
    if (z && z.site.radius > 0) return z.inside;
    const s = this.host.sites.get(id);
    return !!s && s.pos.distanceToSquared(this.host.player.pos) <= POINT_TRIGGER_R * POINT_TRIGGER_R;
  }

  // ───────────────────────── interaction ─────────────────────────

  /** Name of the live elite holding an interactable ('' when it is free). */
  private holderName(id: string): string {
    const g = HELD_BY[id];
    if (!g || this.host.combat.groupAlive(g) === 0) return '';
    for (const rec of this.spawner.all) if (rec.g.id === g) return ENEMY_DEFS[rec.g.defId]?.name ?? 'its warden';
    return 'its warden';
  }

  /** Set by resolve(): who holds the objective it just placed. */
  private holder = '';
  private instruction = '';

  private heldOk(it: Interactable): boolean {
    const g = HELD_BY[it.id];
    return !g || this.host.combat.groupAlive(g) === 0;
  }

  private canTalkHere(includeArmed = true): boolean {
    const { combat, player } = this.host;
    return !this.spawner.encounterThreatNear(player.pos, includeArmed) &&
      !combat.enemies.some((enemy) => enemy.alive && enemy.engaged && enemy.pos.distanceToSquared(player.pos) < 25 ** 2);
  }

  private updateInteract(): void {
    const { rpg, player: pl, sites } = this.host;
    let best: Interactable | null = null;
    if (pl.mode === 'foot' && pl.alive && !rpg.dead && !this.resp.active && rpg.dialog.current === null) {
      const p = pl.pos;
      let bd = Infinity;
      let canTalk: boolean | undefined;
      for (const it of sites.interactables) {
        if (!it.enabled) continue;
        if (it.id === BELFRY_BELL && rpg.flag(BELFRY_RUNG)) continue;
        const dy = it.pos.y - p.y;
        if (dy > 2.5 || dy < -2.5) continue;
        const dx = it.pos.x - p.x;
        const dz = it.pos.z - p.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > it.radius * it.radius || d2 >= bd) continue;
        if (it.canUse && !it.canUse()) continue;
        if (!this.heldOk(it) || !this.campaign.canUse(it)) continue;
        if (it.kind === 'npc' && !(canTalk ??= this.canTalkHere())) continue;
        if (it.kind === 'shrine') {
          // a shrine you already woke at is a place to rest, and nobody rests in the middle of a fight
          const mine = it.id === SHRINE_PREFIX + rpg.lastShrine;
          if (mine && (this.host.combat.inCombat() || rpg.hp >= rpg.maxHp)) continue;
          it.verb = mine ? 'Rest at' : 'Attune';
        }
        bd = d2;
        best = it;
      }
    }
    if (best !== this.prompt) {
      this.prompt = best;
      this.bus.emit('promptChanged', { prompt: best });
    }
    if (best && this.host.input.pressed('interact')) this.use(best);
  }

  /** Use an interactable (what the interact button does). */
  use(it: Interactable): void {
    const rpg = this.host.rpg;
    if ((it.canUse && !it.canUse()) || !this.campaign.canUse(it)) return;
    if (it.kind === 'npc' && (rpg.dialog.current || !this.canTalkHere())) return;
    if (it.id === BELFRY_BELL) {
      if (rpg.flag(BELFRY_RUNG)) return;
      it.onUse?.();
      rpg.flagEvent(BELFRY_RUNG);
      this.belfryAnswer = BELFRY_RESPONSE_SECONDS;
      this.saveSoon(.25);
      return;
    }
    it.onUse?.();
    this.campaign.use(it);
    switch (it.kind) {
      case 'npc':
        // dialog.open emits npcTalked itself (rpg's quests listen to that)
        this.campaign.beforeTalk(it.id);
        rpg.dialog.open(it.id);
        if (it.id === 'bartleby') this.bus.emit('interacted', { id: 'merchant_balloon' });
        break;
      case 'shrine': {
        const siteId = it.id.startsWith(SHRINE_PREFIX) ? it.id.slice(SHRINE_PREFIX.length) : it.id;
        rpg.unlockShrine(siteId);
        rpg.heal(rpg.maxHp);
        this.bus.emit('interacted', { id: it.id });
        this.saveSoon(0.3);
        break;
      }
      default:
        this.bus.emit('interacted', { id: it.id });
    }
    this.markerT = 0;
  }

  private updateBelfryAnswer(dt: number): void {
    const { rpg } = this.host;
    if (!rpg.flag(BELFRY_RUNG)) return;
    const quest = rpg.quests.progress('mq06');
    if (!quest || rpg.quests.currentStep(quest)?.id !== 'bell') return;
    this.belfryAnswer = Math.max(0, this.belfryAnswer - dt);
    if (this.belfryAnswer === 0) this.bus.emit('interacted', { id: BELFRY_BELL });
  }

  private updateFreeze(): void {
    const { player: pl, rpg } = this.host;
    // A briefing can arm an encounter; let the already open conversation finish
    // unless enemies are actually on the scene. An armed encounter blocks reopening it.
    if (rpg.dialog.current && !this.campaign.showingLookout && !this.canTalkHere(false)) rpg.dialog.close();
    const want = rpg.dialog.current !== null || this.resp.active;
    if (want) {
      if (!pl.frozen) {
        pl.frozen = true;
        this.froze = true;
      }
    } else if (this.froze) {
      pl.frozen = false;
      this.froze = false;
    }
  }

  /** The npc's quest marker (proxy of rpg.npcMarker). */
  markerFor(npcId: string): NpcMarker {
    return this.host.rpg.npcMarker(npcId);
  }

  /** Quest markers over npc interactables (reused array; recomputed only when quests change). */
  questMarkers(): readonly QuestMarker[] {
    const rpg = this.host.rpg;
    const its = this.host.sites.interactables;
    const k = this.markerKey;
    const k0 = rpg.quests.version, k1 = rpg.bounties.version, k2 = rpg.level, k3 = rpg.inventory.version(), k4 = its.length;
    if (this.time - this.markerT < 1 && k[0] === k0 && k[1] === k1 && k[2] === k2 && k[3] === k3 && k[4] === k4) return this.markers;
    k[0] = k0;
    k[1] = k1;
    k[2] = k2;
    k[3] = k3;
    k[4] = k4;
    this.markerT = this.time;
    this.markers.length = 0;
    for (const it of its) {
      if (it.kind !== 'npc' || !it.enabled) continue;
      const m = rpg.npcMarker(it.id);
      if (!m) continue;
      const n = this.markers.length;
      const qm = this.markerPool[n] ?? (this.markerPool[n] = { pos: it.pos, npcId: it.id, kind: 'questActive' });
      qm.pos = it.pos;
      qm.npcId = it.id;
      qm.kind = MARKER_KIND[m];
      qm.markerY = it.markerY;
      qm.availableAt = m === 'later' ? rpg.quests.futureLevel(it.id) : null;
      this.markers.push(qm);
    }
    return this.markers;
  }

  // ───────────────────────── collectibles ─────────────────────────

  private syncCollectibles(): void {
    const rpg = this.host.rpg;
    for (const c of this.host.sites.collectibles) {
      if (c.found || !rpg.hasCollected(c.kind, c.id)) continue;
      c.found = true;
      c.onFound?.();
    }
    this.collectibleCount = this.host.sites.collectibles.length;
  }

  private updateCollectibles(live: boolean): void {
    const list = this.host.sites.collectibles;
    if (list.length !== this.collectibleCount) this.syncCollectibles();
    if (!live) return;
    const p = this.host.player.pos;
    for (const c of list) {
      if (c.found) continue;
      const dx = c.pos.x - p.x;
      const dy = c.pos.y - (p.y + CHEST);
      const dz = c.pos.z - p.z;
      if (dx * dx + dy * dy + dz * dz > c.radius * c.radius) continue;
      c.found = true;
      this.host.rpg.collect(c.kind, c.id, c.pos);
      c.onFound?.();
    }
  }

  // ───────────────────────── falling, death, respawn ─────────────────────────

  private beginRespawn(reason: RespawnReason): void {
    const r = this.resp;
    if (r.active) {
      if (reason === 'died' && r.reason === 'fell') {
        r.reason = 'died';
        r.dur = Math.max(r.dur, RESPAWN_SECONDS.died);
        this.host.player.die();
      }
      return;
    }
    // rpg charges the cloud-catch itself on playerFell; a death is charged on playerDied
    if (reason === 'fell' && this.host.rpg.dead) return;
    r.active = true;
    r.reason = reason;
    r.t = 0;
    r.dur = RESPAWN_SECONDS[reason];
    r.shrine = this.liveHarrow() ? 'storm_crown' : null;
    r.retryKeel = !r.shrine && this.enteredKeel && this.killWanted('boss_keelwarden');
    if (reason === 'died') this.host.player.die();
    this.host.rpg.dialog.close();
    this.bus.emit('respawnBegin', { reason, seconds: r.dur });
    // fights in progress reset (cleared galleries stay cleared)
    this.spawner.resetEncounters();
    this.spawner.resetGalleries();
    this.resetBossFight();
    this.campaign.resetAttempt();
  }

  private resetBossFight(): void {
    const b = this.boss;
    this.spawner.resetBosses();
    if (b) {
      this.boss = null;
      this.bus.emit('bossDisengaged', { enemy: b });
    }
  }

  private updateRespawn(dt: number): void {
    const r = this.resp;
    r.t += dt;
    if (r.t < r.dur) return;
    const rpg = this.host.rpg;
    const retryYaw = r.retryKeel ? this.keelRetryPoint(_v) : null;
    const yaw = retryYaw ?? this.shrinePoint(_v, r.shrine ?? rpg.lastShrine);
    if (r.reason === 'died' || rpg.dead) rpg.respawn();
    this.host.player.revive(_v, yaw);
    this.enteredKeel = false;
    r.active = false;
    this.bus.emit('playerRespawned', {});
  }

  private liveHarrow(): boolean {
    return this.host.combat.enemies.some((e) => e.kind === 'vane' && e.alive && e.engaged);
  }

  private keelRetryPoint(out: Vector3): number | null {
    const vent = this.host.ways?.ways.find((way) => way.id === 'vent:rootvault_g3-rootvault_heart');
    const gallery = this.host.sites.pos('rootvault_g3');
    if (!vent?.open() || !gallery) return null;
    const edge = vent.from.pos;
    const yaw = Math.atan2(edge.x - gallery.x, edge.z - gallery.z);
    out.set(edge.x - Math.sin(yaw) * 3.2, edge.y + 0.06, edge.z - Math.cos(yaw) * 3.2);
    return this.host.ground?.isOpenGround(out) ? yaw : null;
  }

  private tryCrownCatch(): void {
    const arena = this.host.sites.get('storm_crown_arena');
    const shrine = this.host.sites.get('storm_crown');
    if (!arena || !shrine) return;
    const p = this.host.player.pos;
    if (p.y >= arena.pos.y - 7 || Math.hypot(p.x - arena.pos.x, p.z - arena.pos.z) > arena.radius + 18) return;
    if (!this.liveHarrow()) return;
    const from = p.clone();
    const yaw = this.shrinePoint(_v, 'storm_crown');
    const to = _v.clone();
    this.host.player.teleport(to, yaw);
    this.bus.emit('crownFallCaught', { from, to });
  }

  /**
   * A wind shrine of this world: it has a `windshrine_<id>` to attune. (A world that registers
   * no shrines at all, a flat test rig, takes any site it has.)
   */
  isShrine(id: string): boolean {
    const want = SHRINE_PREFIX + id;
    const list = this.host.sites.interactables;
    let any = false;
    for (let i = 0; i < list.length; i++) {
      if (list[i].kind !== 'shrine') continue;
      if (list[i].id === want) return true;
      any = true;
    }
    return !any && !!this.host.sites.get(id);
  }

  /**
   * Respawn point: the last wind shrine's waking spot, else Westgate's, checked for open ground
   * (docs/SAVES.md): buried or groundless, the nearest open ground within 10 m, else Westgate.
   * Only ids of this world's shrines are honoured. Writes `out`, returns yaw.
   */
  shrinePoint(out: Vector3, shrine = this.host.rpg.lastShrine): number {
    const id = this.isShrine(shrine) ? shrine : 'westgate';
    const yaw = this.rawShrinePoint(out, id);
    const g = this.host.ground;
    if (!g || g.isOpenGround(out)) return yaw;
    if (g.findOpenGround(out, _w.copy(out), 10)) {
      out.copy(_w);
      return yaw;
    }
    if (id !== 'westgate') return this.shrinePoint(out, 'westgate');
    return yaw;
  }

  /** The designed waking spot of a site, unchecked. Writes `out`, returns yaw. */
  rawShrinePoint(out: Vector3, shrine: string): number {
    const s = this.host.sites.get(shrine) ?? this.host.sites.get('westgate');
    if (s) {
      out.copy(s.pos);
      out.y += 0.05;
      return s.yaw;
    }
    const wg = this.host.islands.get('westgate');
    if (wg) {
      const x = wg.def.x - 14;
      const z = wg.def.z;
      out.set(x, (wg.topY(x, z) ?? wg.def.y) + 0.05, z);
      return Math.PI / 2;
    }
    out.set(0, 260, 0);
    return 0;
  }

  // ───────────────────────── bosses ─────────────────────────

  private onBossPhase(enemy: Enemy, phase: number): void {
    if (enemy.kind === 'zephra') this.waypointT = 0;
    if ((enemy.kind === 'vane' && phase === 2) || (enemy.kind === 'zephra' && phase === 3)) {
      this.host.combat.setCrownCheckpoint(this.host.rpg.crownCheckpoint);
      this.save();
    }
    if (enemy.kind === 'zephra') {
      if (phase === 2 && enemy.alive) {
        this.boss = enemy;
        this.bus.emit('bossEngaged', { enemy });
      }
      return;
    }
    if (phase === 0) {
      if (this.boss === enemy) {
        this.boss = null;
        this.bus.emit('bossDisengaged', { enemy });
      }
      return;
    }
    if (this.boss !== enemy && enemy.alive) {
      this.boss = enemy;
      this.bus.emit('bossEngaged', { enemy });
    }
  }

  private onEnemyKilled(enemy: Enemy): void {
    if (enemy.rank !== 'boss' || enemy.kind === 'zephra') return;
    if (this.spawner.bossFor(enemy.spawnId)) this.spawner.spentBosses.add(enemy.spawnId);
    if (this.boss === enemy) this.boss = null;
    this.bus.emit('bossCleared', { defId: enemy.defId });
    if (enemy.kind === 'vane') {
      this.host.combat.setCrownCheckpoint(this.host.rpg.crownCheckpoint);
      this.save();
    } else {
      this.saveSoon(3);
    }
  }

  // ───────────────────────── quest gates ─────────────────────────

  /** Recompute what active quest steps want: gallery flags, boss kills, encounters. */
  private refreshGates(): void {
    const rpg = this.host.rpg;
    const q = rpg.quests;
    this.wantedFlags.clear();
    this.wantedKills.clear();
    for (const qp of rpg.core.state.quests.active) {
      const step = q.currentStep(qp);
      if (!step) continue;
      for (let i = 0; i < step.objectives.length; i++) {
        const o = step.objectives[i];
        if (q.objectiveDone(o, qp.progress[i] ?? 0)) continue;
        if (o.type === 'flag') this.wantedFlags.add(o.flag);
        else if (o.type === 'kill' && o.defIds) for (const d of o.defIds) this.wantedKills.add(d);
      }
    }
    this.spawner.updateBosses(this.killWanted);
    const pending = rpg.pendingEncounters;
    for (const e of this.spawner.encounters.values()) {
      if (e.state === 'armed' && !pending.includes(e.def.id)) e.state = 'idle';
    }
    for (const id of pending) {
      const e = this.spawner.encounters.get(id);
      if (e && e.state === 'idle') e.state = 'armed';
    }
  }

  private readonly killWanted = (defId: string): boolean =>
    this.wantedKills.has(defId) && !this.host.rpg.flag(`boss_defeated:${ENEMY_DEFS[defId]?.kind}`);
  private readonly flagWanted = (flag: string): boolean => this.wantedFlags.has(flag) && this.campaign.galleryReadyToFight(flag);
  private liveNow = false;
  private readonly insideNow = (site: string): boolean => this.liveNow && this.inZone(site);

  private updateScripted(dt: number, live: boolean): void {
    const cleared = this.cleared;
    cleared.length = 0;
    this.liveNow = live;
    this.spawner.updateGalleries(dt, this.flagWanted, this.insideNow, cleared);
    for (const id of cleared) {
      this.campaign.galleryCleared(id);
      this.saveSoon(1);
    }
    const done = this.done;
    done.length = 0;
    const ready = live && !this.host.rpg.dialog.current && !this.campaign.lookoutHoldingRaid;
    this.spawner.updateEncounters(dt, ready, done);
    for (const id of done) {
      this.bus.emit('encounterCleared', { id });
      this.saveSoon(1);
    }
  }

  // ───────────────────────── waypoint ─────────────────────────

  /** A detached snapshot of the live waypoint and its known itinerary. */
  chartRoute(): ChartRoute | null {
    const wp = this.waypoint;
    if (!wp) return null;
    const { player, rpg, ways, sites } = this.host;
    return describeChart(wp, player.pos, ways, this.chartPlan, (leg) => {
      if (!leg.way.open() || (leg.way.needs === 'board' && !rpg.unlocked('board'))) return false;
      if (leg.kind !== 'shrine') return true;
      return !rpg.inCombat && rpg.shrines.some((id) => {
        const at = sites.pos(id);
        return !!at && Math.hypot(at.x - leg.to.pos.x, at.z - leg.to.pos.z) < 0.15;
      });
    });
  }

  private refreshWaypoint(): void {
    this.wp.instruction = '';
    this.wp.collar = 0;
    const rpg = this.host.rpg;
    this.chartPlan = null;
    this.wp.near = WAYPOINT_NEAR;
    this.followSuliOnDeck = false;
    const trial = rpg.courier.active;
    const call = rpg.reach.following;
    if (!trial && call) {
      const wp = this.wp;
      const label = this.reachDestination(call, wp.pos);
      if (label) {
        wp.label = label;
        wp.hold = '';
        this.routeWaypoint(wp, `reach:${call.id}`);
        if (!wp.kind && label !== call.goal) {
          wp.instruction = label;
          wp.near = 2.5;
        }
        this.waypoint = wp;
        return;
      }
    }
    if (!trial && this.refreshBountyWaypoint()) return;
    const tq = trial ? null : rpg.trackedQuest;
    const step = tq ? QUESTS[tq.id]?.steps[tq.stepIndex] : undefined;
    if (!tq || !step) {
      const courier = trial ? { id: 'kitewick_dock', label: 'Race to the Kitewick dock' } : null;
      const crew = rpg.crewVoyage ? rpg.crew.nextTask ?? { id: 'kitewick_helm', label: rpg.crewVoyageReady ? 'Return to the bridle and sail home' : 'Take the bridle to depart' } : null;
      const happening = this.starfall.mouth ? { id: this.starfall.mouth, label: 'Catch the falling windglass in the current' }
        : rpg.happenings.isActive('mossback_song') ? { id: 'mossback_listen', label: 'Listen by Mossback’s shrine' }
        : rpg.happenings.active.some(h => h.id === 'merchant_balloon' && h.have < h.need) ? { id: 'merchant_current_berth', label: 'Meet the merchant balloon at its mooring' }
        : null;
      const task = courier ?? crew ?? this.campaign.repeatRideTarget ?? this.campaign.ferryRecoveryTarget ?? this.campaign.ferryWatch.target ?? happening;
      const wp = this.wp;
      if (!task || !this.placePos(task.id, wp.pos)) {
        this.waypoint = null;
        return;
      }
      wp.label = task.label;
      wp.hold = '';
      this.routeWaypoint(wp, task.id);
      this.waypoint = wp;
      return;
    }
    const qp = rpg.quests.progress(tq.id);
    const wp = this.wp;
    const p = this.host.player.pos;
    const hint = step.hint ?? null;
    if (tq.id === 'mq10' && step.id === 'vane' && this.trackCollar(wp)) {
      this.waypoint = wp;
      return;
    }
    if (tq.id === 'mq10' && step.id === 'homeward' && this.holdCrownWaypoint(wp, p)) {
      this.waypoint = wp;
      return;
    }
    // nearest open objective (required ones first; optional only when nothing else is open)
    let any = false;
    let found = false;
    let bd = Infinity;
    // The gallery brakes open in order. A fall below them can make the last
    // controls closer in a straight line while the first room is still shut.
    const focus = tq.id === 'mq05' && step.id === 'galleries'
      ? tq.objectives.findIndex(objective => !objective.done)
      : tq.focusObjective;
    wp.hold = '';
    for (let pass = 0; pass < 2 && !any; pass++) {
      for (let i = 0; i < step.objectives.length; i++) {
        const o = step.objectives[i];
        if (focus !== undefined && i !== focus) continue;
        if (!!o.optional !== (pass === 1) || tq.objectives[i]?.done) continue;
        any = true;
        if (!this.resolve(o, qp?.progress[i] ?? 0, hint, _w)) continue;
        const d = _w.distanceToSquared(p);
        if (d < bd) {
          bd = d;
          wp.pos.copy(_w);
          wp.label = o.text;
          wp.hold = this.holder;
          wp.instruction = this.instruction;
          if (wp.instruction) wp.label = wp.instruction;
          found = true;
        }
      }
    }
    if (!any) {
      found = this.placePos(hint, wp.pos);
      wp.label = step.title;
    }
    if (found) {
      const openingCrossing = tq.id === 'mq01' && (step.id === 'goats' || step.id === 'bridges');
      this.routeWaypoint(wp, `${tq.id}#${tq.stepIndex}`, openingCrossing);
      if (tq.id === 'mq07' && (step.id === 'land' || step.id === 'suli' || step.id === 'gifts')) {
        const shell = this.guideMossbackShell(wp, p, step.id === 'land');
        if (!shell && step.id === 'land') this.guideMossbackWake(wp, p);
        if (!shell && !wp.kind && step.id !== 'land') this.guideSuliApproach(wp, p);
      }
      this.stairsUp(wp);
    }
    this.waypoint = found ? wp : null;
  }

  /** Resolve the same live destination for the quest marker and the chart. */
  reachDestination(call: Readonly<ReachCall>, out: Vector3): string | null {
    if (!call.active) return null;
    const { player, sites, ways } = this.host;
    let id = call.site;
    let label = call.goal;
    if (call.id === 'merchant_balloon') {
      id = 'merchant_current_berth';
      const shore = sites.pos(id);
      if (player.platform?.id === 'merchant_balloon') {
        id = 'bartleby';
        label = 'Talk to Bartleby aboard the basket';
      } else if (shore && player.pos.distanceToSquared(shore) < 11 ** 2 &&
        ways?.ways.some(way => way.kind === 'rope' && way.to.place === 'merchant_balloon' && way.open())) {
        id = 'merchant_basket_lip';
        label = 'Board the balloon at the basket opening';
      }
    }
    if (call.id === 'starfall') {
      if (this.starfall.localLanding(out)) return 'Catch windglass where the shards land';
      id = this.starfall.mouth ?? id;
    }
    if (call.id === 'first_road') id = this.campaign.flagTarget('first_road_passenger') ?? id;
    if (call.id === 'ferry_warning') id = 'ferry_deck';
    if (call.id === 'ferry_saved') id = 'ilse';
    const ferry = call.id === 'ferry_watch' ? this.campaign.ferryWatch.target
      : call.id === 'ferry_lost' ? this.campaign.ferryRecoveryTarget : null;
    if (ferry) {
      id = ferry.id;
      label = ferry.label;
    }
    return (this.placePos(id, out) || (id !== call.site && this.placePos(call.site, out))) ? label : null;
  }

  /** Take the near side of the shrine when its base crosses a walking line to Suli. */
  private guideSuliApproach(wp: Required<Waypoint>, player: Vector3): void {
    if (this.host.player.platform?.id !== 'mossback') return;
    const deck = this.host.sites.get('mossback')?.anchor;
    if (!deck) return;
    const from = deck.worldToLocal(_v.copy(player));
    const to = deck.worldToLocal(_w.copy(wp.target));
    this.suliMarkerLocal.copy(to);
    this.followSuliOnDeck = true;
    const front = 6;
    const back = 2;
    const halfWidth = 2;
    if (from.z <= back || to.z >= back) return;
    const changeX = (to.x - from.x) / (from.z - to.z);
    const enterX = from.x + changeX * Math.max(0, from.z - front);
    const leaveX = from.x + changeX * (from.z - back);
    if (Math.min(enterX, leaveX) >= halfWidth || Math.max(enterX, leaveX) <= -halfWidth) return;

    const side = from.x < -0.6 ? -1 : 1;
    const corner = from.z > front && Math.abs(from.x) < 2.6;
    deck.localToWorld(wp.pos.set(side * 3.45, 0, corner ? 7 : 0.75));
    wp.pos.y = this.host.world.groundY(wp.pos.x, wp.pos.z, wp.pos.y + 1, 4) ?? wp.pos.y;
    deck.worldToLocal(this.suliMarkerLocal.copy(wp.pos));
    wp.near = 1.1;
    wp.label = 'Walk around the shrine to Suli';
  }

  private guideMossbackWake(wp: Required<Waypoint>, player: Vector3): void {
    const { sites, player: rider } = this.host;
    const mouth = sites.pos('mossback_tow_mouth');
    if (!mouth || rider.currentRiver !== 'great_updraft') return;
    wp.kind = 'updraft';
    wp.wayId = 'great_updraft';
    wp.onWay = false;
    wp.exit.copy(wp.target);
    const low = player.y < mouth.y - 4;
    const ahead = _v.copy(wp.target).sub(mouth).setY(0).normalize();
    const inWake = ahead.dot(_w.copy(player).sub(mouth)) > 1.5;
    wp.pos.copy(inWake && !low ? wp.target : mouth);
    wp.label = low ? 'Ride the updraft to the wake' : 'Follow the wake onto Mossback’s meadow';
    wp.instruction = wp.label;
  }

  private guideMossbackShell(wp: Required<Waypoint>, pos: Vector3, landing: boolean): boolean {
    const { player, sites } = this.host;
    const deck = sites.get('mossback')?.anchor;
    if (player.platform?.id !== 'mossback' || !deck) return false;
    const from = deck.worldToLocal(_v.copy(pos));
    const approach = mossbackShellApproach(from, _w);
    if (!approach) return false;
    if (approach === 'wedged') wp.pos.copy(pos);
    else deck.localToWorld(wp.pos.copy(_w));
    wp.kind = null;
    wp.wayId = null;
    wp.legs = 0;
    wp.onWay = false;
    wp.near = 1.1;
    wp.label = approach === 'wedged' ? 'Use Unstuck in Settings to leave the shell'
      : approach === 'jump' ? 'Jump from Mossback’s nose onto the meadow'
      : 'Walk up Mossback’s tail gangway';
    wp.instruction = wp.label;
    if (!landing) {
      deck.worldToLocal(this.suliMarkerLocal.copy(wp.pos));
      this.followSuliOnDeck = true;
    }
    return true;
  }

  private moveSuliWaypoint(): void {
    const { sites, player } = this.host;
    if (player.platform?.id !== 'mossback') {
      this.followSuliOnDeck = false;
      this.waypointT = 0;
      return;
    }
    const suli = sites.interactable('suli');
    const deck = sites.get('mossback')?.anchor;
    if (!suli || !deck) return;
    this.wp.target.copy(suli.pos);
    this.wp.exit.copy(suli.pos);
    deck.localToWorld(this.wp.pos.copy(this.suliMarkerLocal));
  }

  private refreshBountyWaypoint(): boolean {
    const bounty = this.host.rpg.bounties.tracked;
    if (!bounty) return false;
    const wp = this.wp;
    if (bounty.done) {
      if (!this.placePos('bounty_board', wp.pos) && !this.npcPos('wick', wp.pos)) return false;
      wp.label = 'Collect the bounty at Wick’s board';
    } else {
      const def = BOUNTIES.find(({ id }) => id === bounty.id);
      if (!def || !this.quarryPos(def, wp.pos)) return false;
      wp.label = `Hunt ${bounty.title.replace(/^(Hunt|Cull): /, '')}`;
    }
    wp.hold = '';
    this.routeWaypoint(wp, `bounty:${bounty.id}:${bounty.done ? 'wick' : 'quarry'}`);
    this.waypoint = wp;
    return true;
  }

  private quarryPos(bounty: BountyDef, out: Vector3): boolean {
    const posted = this.spawner.ambient.find((rec) => rec.fromBounty === bounty.id && rec.added);
    if (posted) {
      if (!this.foePos([posted], out)) out.copy(posted.g.center);
      return true;
    }
    const player = this.host.player.pos;
    let distance = Infinity;
    for (const enemy of this.host.combat.enemies) {
      if (!enemy.alive || !killMatches(bounty, enemy)) continue;
      const d = enemy.pos.distanceToSquared(player);
      if (d >= distance) continue;
      distance = d;
      out.copy(enemy.pos);
    }
    return distance < Infinity || this.killPos(bounty, out) || this.placePos(bounty.location ?? null, out);
  }

  /** The locks move over open air. Never route a shot via the ship below. */
  private trackCollar(wp: Required<Waypoint>): boolean {
    const z = this.boss;
    if (!z || z.kind !== 'zephra' || !z.alive || z.fx.freed || z.fx.openLock < 0) return false;
    const n = z.fx.openLock + 1;
    zephraLockPos(z, z.fx.openLock, wp.pos);
    wp.exit.copy(wp.pos);
    wp.target.copy(wp.pos);
    if (wp.collar === n) return true;
    wp.collar = n;
    wp.kind = wp.wayId = null;
    wp.legs = wp.near = 0;
    wp.onWay = false;
    wp.hold = '';
    wp.instruction = wp.finalLabel = wp.label = `Shoot the open collar · ${n} of 3`;
    this.chartPlan = this.leg = this.airLand = null;
    this.airTick = 0;
    return true;
  }

  private holdCrownWaypoint(wp: Required<Waypoint>, player: Vector3): boolean {
    const { rpg, ways } = this.host;
    if (!ways || !rpg.flag('boss_defeated:vane') || ways.placeOf(player, this.host.player.platform?.id) !== 'storm_crown') return false;
    const look = ways.ways.filter((way) => way.id.startsWith('kitewick_crown_return'));
    if (!look.length || look.some((way) => way.open()) || !this.placePos('kitewick_helm', wp.target)) return false;
    wp.pos.copy(player);
    wp.exit.copy(player);
    wp.label = 'Wait for the homeward current';
    wp.finalLabel = 'Return to Kitewick';
    wp.kind = null;
    wp.wayId = null;
    wp.legs = 0;
    wp.onWay = false;
    wp.hold = '';
    this.chartPlan = { kind: 'wait' };
    return true;
  }

  /** A new road does not exist in Ways until the far pennant accepts
   * it. While it carries the rider its curve is the route. A landing or
   * a real carve out of the wind hands routing back to the quest. */
  private followFirstFlight(wp: Required<Waypoint>, opening: boolean): boolean {
    const { player, rpg } = this.host;
    const id = player.currentRiver;
    if (!id) return false;
    const run = id === 'line:practice:skyward' || (id === 'road:practice' && rpg.quests.isActive('mq02'));
    const reed = id === 'orchard_reed';
    const orchard = (opening || rpg.quests.isActive('mq01')) &&
      (reed || id === 'orchard_overpass' || id === 'orchard_underpass' || id === 'orchard_shoulder');
    if (!run && !orchard) return false;
    const path = player.ridingPath;
    if (!path || path.length < 2) return false;
    this.leg = null;
    this.legRode = this.legTop = false;
    this.airTick = 0;
    wp.kind = 'river';
    wp.onWay = true;
    wp.wayId = id;
    wp.pos.copy(path[path.length - 1]);
    wp.exit.copy(wp.pos);
    wp.legs = 1;
    wp.label = run ? 'Ride the Kite Run to the lake'
      : reed ? 'Follow the wind over the rope bridge'
      : rpg.flag(STARTER_RAM_FLAG) ? 'Let go to land in Kitewick' : 'Let go to land by the ram';
    this.chartPlan = { kind: 'ride', id, path, toPlace: run ? 'windfall' : reed ? 'orchard1' : 'kitewick' };
    return true;
  }

  /**
   * `wp` holds the objective; when it is on another place than the one the
   * player stands on, point at the first way of the cheapest open route
   * instead. Between places (on a bridge, in a wind, in the air) the way she
   * set out on is kept, pointing at where it comes out once she is on it.
   */
  private routeWaypoint(wp: Required<Waypoint>, key: string, openingCrossing = false): void {
    wp.target.copy(wp.pos);
    wp.finalLabel = wp.label;
    wp.exit.copy(wp.pos);
    wp.kind = null;
    wp.wayId = null;
    wp.legs = 0;
    wp.onWay = false;
    const ways = this.host.ways;
    if (!ways) return;
    const pl = this.host.player;
    if (this.followFirstFlight(wp, openingCrossing)) return;
    // The basket can overlap the shore footprint. A visit already aboard
    // leads straight to the trader instead of sending the rider back across.
    if (key === 'reach:merchant_balloon' && pl.platform?.id === 'merchant_balloon') return;
    const p = pl.pos;
    if (pl.platform?.id === 'rootvault_lift_car') {
      const gangway = this.host.sites.pos('rootvault_lift_gangway');
      const shore = this.host.sites.pos('rootvault_lift_exit');
      if (gangway && shore && p.y >= gangway.y - 0.15) {
        wp.pos.copy(shore);
        wp.exit.copy(shore);
        wp.kind = 'mover';
        wp.wayId = 'rootvault_return_lift';
        wp.label = 'Cross the gangway onto Anchorhold';
        this.chartPlan = { kind: 'gangway' };
        return;
      }
    }
    const board = this.host.rpg.unlocked('board') && (!openingCrossing || pl.mode !== 'foot');
    const span = { mode: pl.mode, launched: pl.launched };
    const movingWithRiver = this.leg?.kind === 'river' && this.leg.way.open() &&
      pl.currentRiver === this.leg.way.id && (pl.mode === 'board' || pl.mode === 'dive');
    if (key !== this.legKey) {
      const divider = key.indexOf('#');
      const sameQuest = divider > 0 && this.legKey.startsWith(key.slice(0, divider + 1));
      const current = this.leg;
      const bridge = current && (current.kind === 'rope' || current.kind === 'glow');
      // A reach objective can count while the rider is still over the gap.
      if (!sameQuest || !(movingWithRiver || (bridge && ways.onSpan(current, p, span)))) this.leg = null;
      this.legKey = key;
    }
    // A river can reach a place's footprint before the board has finished the transfer.
    const finishRiver = movingWithRiver && this.leg !== null && !pl.platform;
    let here = finishRiver ? null : ways.placeOf(p, pl.platform?.id ?? null);
    // standing on a pier, a rim or a deck by an island counts as on it, unless she stands on the way itself (a bridge's planks)
    const standing = pl.mode === 'foot' && (pl.grounded ?? Math.abs(pl.vel.y) < 0.5);
    if (!here && standing && !(this.leg && ways.onSpan(this.leg, p, span))) here = ways.nearestPlace(p, false);
    let leg: Leg | null = null;
    let legs = 1;
    let onward: readonly Leg[] = [];
    let onwardFrom = 0;
    if (here) {
      const dest = ways.targetPlaces(wp.target);
      const homeGangway = here === 'kitewick_deck' && dest.includes('westgate') && this.host.rpg.flag('kitewick_home')
        ? this.host.sites.pos('kitewick_boarding_west') : null;
      const route = dest.length ? ways.route(here, dest, {
        board,
        shrines: this.host.rpg.shrines,
        inCombat: this.host.rpg.inCombat,
        origin: homeGangway ?? p,
      }) : null;
      leg = route?.[0] ?? (board && dest.includes(here) ? ways.localLift(here, p, wp.target) : null);
      legs = route?.length || (leg ? 1 : 0);
      if (route) { onward = route; onwardFrom = 1; }
      if (!leg || leg.way !== this.leg?.way || leg.reversed !== this.leg.reversed) this.legRode = false;
      this.leg = leg;
    } else if (this.leg && this.leg.way.open()) {
      // mid-way: keep the way she is on rather than flicker to the straight line
      leg = this.leg;
      // carried straight from one way into the next without setting down (a glide that ends in an updraft): follow the next
      const dest = ways.targetPlaces(wp.target);
      const route = dest.length && leg.to.place ? ways.route(leg.to.place, dest, {
        board,
        shrines: this.host.rpg.shrines,
        inCombat: this.host.rpg.inCombat,
      }) : null;
      const next = route?.[0];
      if (route) onward = route;
      if (!finishRiver && next && next.kind !== 'glide' && ways.onSpan(next, p, span)) {
        leg = next;
        this.leg = next;
        this.legRode = true;
        onwardFrom = 1;
      }
    }
    // adrift on the board: with no way under her (the objective changed in the air), or too far below or wide of the
    // one she was making for to get to it. The marker goes to the best place still in reach to come down on.
    if (!here && (pl.mode === 'board' || pl.mode === 'dive')) {
      // (the end of the way the marker would stand on: out of the board's reach across the sky, or all of it overhead)
      const glide = leg?.kind === 'glide';
      const at = leg && (glide || this.legRode ? leg.to.pos : leg.from.pos);
      const liftedPastBridge = leg && (leg.kind === 'glow' || leg.kind === 'rope') && p.y > Math.max(leg.from.pos.y, leg.to.pos.y) + 10;
      const lost = !leg || !at || liftedPastBridge
        || ((glide || !ways.onSpan(leg, p, span))
          && (p.y < (glide ? at.y - 10 : Math.min(leg.from.pos.y, leg.to.pos.y) - 12)
            || Math.hypot(at.x - p.x, at.z - p.z) > Math.max(0, p.y - at.y) * 6 + (glide ? 50 : 30)));
      if (lost) {
        this.leg = null;
        this.legRode = false;
        this.legTop = false;
        if (this.airTick-- <= 0) {
          this.airTick = 20;
          const r = ways.routeFromAir(p, ways.targetPlaces(wp.target), {
            board,
            shrines: this.host.rpg.shrines,
            inCombat: this.host.rpg.inCombat,
          });
          const on = r?.legs[0];
          this.airLand = null;
          if (r && on) {
            const chart = { kind: 'air', landing: r.land, legs: r.legs } as const;
            // A shrine wind is available from the map without landing first.
            this.airLand = on.kind === 'shrine'
              ? { pos: on.from.pos, label: ways.label(on), kind: 'shrine', legs: r.legs.length, chart }
              : { pos: r.land.pos, label: ways.landLabel(r.land), kind: 'glide', legs: r.legs.length + 1, chart };
          }
        }
        const a = this.airLand;
        if (!a) return;
        wp.pos.copy(a.pos);
        wp.label = a.label;
        wp.kind = a.kind;
        wp.exit.copy(a.pos);
        wp.legs = a.legs;
        this.chartPlan = a.chart;
        return;
      }
    }
    this.airTick = 0;
    if (!leg) {
      const entrance = here === 'anchorhold' && key.startsWith('mq05#') && this.host.sites.pos('rootvault_entrance');
      if (entrance && wp.target.distanceToSquared(entrance) < 0.01) this.guideRootvaultRim(wp, p);
      return;
    }
    // out on the way (or carried on from it, not yet set down anywhere): show where it comes out
    if (!here && (finishRiver || ways.onSpan(leg, p, span))) this.legRode = true;
    // The fixed town ramps sit above the wharf but inside its footprint.
    // Once a walker is climbing, point up the ramp even while the map
    // still identifies the ground below them as the old wharf.
    const climbingGangway = standing && leg.kind === 'rope' && leg.to.place === 'kitewick_deck' &&
      p.y > leg.from.pos.y + 1.2 && ways.onSpan(leg, p, span);
    const on = climbingGangway || (!here && this.legRode);
    // lifted to the top of an updraft and held there: the wind has done its part, the marker goes on to the objective itself
    // (and stays there while she glides down to it; sunk well below it, she needs the wind again)
    if (!on || leg.kind !== 'updraft' || p.y < Math.min(wp.target.y, leg.to.pos.y) - 15) this.legTop = false;
    else if (p.y > leg.to.pos.y - 8) this.legTop = true;
    if (this.legTop) {
      const end = leg.to.place ? ways.place(leg.to.place) : undefined;
      if (!end || end.kind !== 'mover' || ways.targetPlaces(wp.target).includes(end.id)) return;
      // the objective lies further on, by way of a mover that comes to this wind: the marker rides on its back
      wp.pos.copy(end.pos);
      wp.label = `Land on ${end.name}`;
      wp.kind = leg.kind;
      wp.wayId = leg.way.id;
      wp.exit.copy(end.pos);
      wp.legs = legs;
      this.chartPlan = { kind: 'way', first: leg, onward, onwardFrom, onWay: true, exit: end.pos };
      return;
    }
    wp.pos.copy(on ? leg.to.pos : leg.from.pos);
    wp.label = ways.label(leg);
    wp.kind = leg.kind;
    wp.wayId = leg.way.id;
    wp.exit.copy(leg.to.pos);
    wp.legs = legs;
    wp.onWay = on;
    this.chartPlan = { kind: 'way', first: leg, onward, onwardFrom, onWay: on };
    if (!on && here && leg.kind === 'glow') {
      this.guideGlowBridge(wp, leg, pl.mode === 'foot', p);
    }
    if (!on && leg.way.id === 'rootvault_return_lift' && here === 'rootvault_heart') {
      this.guideLiftDoor(wp, leg, p);
    }
    if (!on && leg.kind === 'vent' && leg.to.place?.startsWith('rootvault_')) {
      wp.label = 'Step into the gust vent';
      wp.near = 0.9;
      if (here === 'anchorhold') this.guideRootvaultRim(wp, p);
    }
    if (!on && leg.way.id.startsWith('gull_departure')) {
      const ascent = this.campaign.gullDepartureGuide(wp.pos);
      if (ascent) {
        wp.label = ascent;
        wp.near = 0.85;
      }
    }
  }

  /** The cage has two solid side rails. Walk around the nearest post
   * before turning through the open end facing the arena floor. */
  private guideLiftDoor(wp: Required<Waypoint>, leg: Leg, p: Vector3): void {
    const base = leg.from.pos;
    const axis = _v.copy(base).sub(leg.to.pos).setY(0).normalize();
    const dx = p.x - base.x, dz = p.z - base.z;
    const along = dx * axis.x + dz * axis.z;
    const side = dx * axis.z - dz * axis.x;
    wp.near = .57;
    if (Math.abs(side) <= .52 || this.host.player.platform?.id === 'rootvault_lift_car') return;
    wp.pos.addScaledVector(axis, 3.85);
    wp.label = 'Enter the lift from the painted steps';
    if (along < 2.6 && Math.abs(side) > 1) {
      wp.pos.x += Math.sign(side) * 2.47 * axis.z;
      wp.pos.z -= Math.sign(side) * 2.47 * axis.x;
      wp.label = 'Go around the lift railing';
    }
  }

  /** The first vent is on the south lip. Keep the approach around the shaft and outside its pillars. */
  private guideRootvaultRim(wp: Required<Waypoint>, player: Vector3): void {
    const shaft = this.host.sites.pos('rootvault_heart');
    if (!shaft) return;
    const x = player.x - shaft.x;
    const z = player.z - shaft.z;
    const range = Math.hypot(x, z);
    if (range < 19 || (Math.abs(x) < 2.5 && z > 21)) return;
    const angle = Math.atan2(x, z);
    const sector = Math.PI / 6;
    const next = range < 25 ? angle : Math.sign(angle) * Math.max(0, Math.ceil((Math.abs(angle) - 0.14) / sector) - 1) * sector;
    const px = shaft.x + 30 * Math.sin(next);
    const pz = shaft.z + 30 * Math.cos(next);
    const ground = this.host.world.groundY(px, pz, player.y + 5, 18);
    if (ground === null) return;
    wp.pos.set(px, ground, pz);
    wp.near = 1.2;
    wp.label = 'Go around the shaft to the signed arch';
  }

  /** Line up on level ground before the shelf drops below the glow bridge. */
  private guideGlowBridge(wp: Required<Waypoint>, leg: Leg, onFoot: boolean, player: Vector3): void {
    const entry = leg.from.pos;
    const approach = glowBridgeApproach(leg.way, leg.reversed, wp.pos);
    const direction = _v.copy(entry).sub(approach).divideScalar(GLOW_APPROACH_DISTANCE);
    const dx = player.x - entry.x;
    const dz = player.z - entry.z;
    const along = dx * direction.x + dz * direction.z;
    const across = Math.abs(dx * direction.z - dz * direction.x);
    const aligned = along >= -8 && across <= glowHalfWidth(along);
    if (!onFoot && aligned) {
      wp.pos.copy(leg.to.pos);
      wp.label = 'Ride straight along the glow bridge';
      return;
    }
    wp.pos.y = this.host.world.groundY(wp.pos.x, wp.pos.z, entry.y + 1, 3) ?? entry.y;
    wp.near = 1.1;
    if (onFoot && aligned && along <= .55 && Math.abs(player.y - entry.y) <= 1.75) {
      wp.pos.lerp(entry, .36);
      wp.near = 3;
      wp.label = 'Walk onto the light to mount your board';
    } else if (onFoot && along > 0 && player.y < entry.y - 2 && across < 4.6) {
      wp.label = 'Catch wind back to the bridge';
    } else wp.label = 'Line up at the glow bridge';
  }

  private resolve(o: Objective, prog: number, hint: string | null, out: Vector3): boolean {
    this.holder = '';
    this.instruction = '';
    switch (o.type) {
      case 'talk': {
        if (o.npc === 'tam' && hint === 'kitewick_boardwright') {
          const service = this.host.sites.get(hint);
          const tam = this.host.sites.interactable('tam');
          // Aim for the customer's side of the counter while Tam can still
          // answer from there. Follow him if he goes out on a job.
          if (service && tam && service.anchor === tam.anchor && service.pos.distanceToSquared(tam.pos) < (tam.radius - 0.5) ** 2) {
            out.copy(service.pos);
            return true;
          }
        }
        return this.npcPos(o.npc, out) || this.placePos(hint, out);
      }
      case 'reach':
        return this.placePos(o.location, out) || this.placePos(hint, out);
      case 'collect': {
        if (o.item === 'windglass' && hint === 'goatfell') {
          let nearest: Vector3 | null = null;
          const p = this.host.player.pos;
          for (const id of WINDGLASS_LINES) {
            if (this.host.rpg.flag(`found:${id}`)) continue;
            const pos = this.host.sites.interactable(id)?.pos ?? this.host.sites.pos(id);
            if (pos && (!nearest || pos.distanceToSquared(p) < nearest.distanceToSquared(p))) nearest = pos;
          }
          if (nearest) {
            out.copy(nearest);
            return true;
          }
        }
        return this.placePos(hint, out);
      }
      case 'interact': {
        const p = this.host.player.pos;
        let bd = Infinity;
        let found = false;
        for (let i = 0; i < o.ids.length; i++) {
          if (prog & (1 << i)) continue;
          const id = o.ids[i];
          const target = this.campaign.interactionTarget(id);
          const it = this.host.sites.interactable(target);
          const defense = id === 'shrine_ember' ? this.spawner.encounters.get('ember_tow_defense') : null;
          const raiders = defense?.state === 'running' && this.foePos(defense.waves[defense.wave], _v);
          const pos = raiders ? _v : it?.pos ?? this.host.sites.pos(target);
          if (!pos) continue;
          const d = pos.distanceToSquared(p);
          if (d < bd) {
            bd = d;
            out.copy(pos);
            found = true;
            this.instruction = raiders ? '' : this.campaign.interactionCue(target);
            this.holder = raiders ? 'the raiders at the towline' : this.instruction ? '' : this.holderName(id);
          }
        }
        return found || this.placePos(hint, out);
      }
      case 'kill':
        return this.killPos(o, out) || this.placePos(hint, out);
      case 'encounter': {
        const e = this.spawner.encounters.get(o.id);
        return (!!e && ((e.state === 'running' && this.foePos(e.waves[e.wave], out)) || this.placePos(e.def.site, out))) || this.placePos(hint, out);
      }
      case 'flag': {
        const target = this.campaign.flagTarget(o.flag);
        if (target && this.placePos(target, out)) return true;
        if (o.flag === 'zephra_lock') {
          const zephra = this.host.combat.enemies.find((e) => e.kind === 'zephra' && e.alive && e.fx.openLock >= 0);
          if (zephra) {
            zephraLockPos(zephra, zephra.fx.openLock, out);
            return true;
          }
        }
        if (o.flag === 'board_mounted') return false;
        const h = this.host.sites.get(`hint_${o.flag}`);
        if (h) {
          out.copy(h.pos);
          return true;
        }
        if (o.flag === STARTER_RAM_FLAG) {
          const local = this.spawner.ambient.find((g) => g.g.id === 'westgate_road');
          const { ways, player } = this.host;
          if (local && (this.zone === 'westgate' || ways?.placeOf(player.pos, player.platform?.id) === 'westgate')) {
            if (!this.foePos([local], out) || (ways && !ways.targetPlaces(out).includes('westgate'))) {
              out.copy(local.g.center);
            }
            return true;
          }
          if (this.placePos(hint, out)) return true;
          if (local) {
            out.copy(local.g.center);
            return true;
          }
        }
        const gal = this.spawner.galleries.find((g) => g.def.id === o.flag);
        if (gal) {
          // a deck below her on the same ship: the marker stands on the stairs down to it (a `<site>_way` point)
          const way = this.host.sites.get(`${gal.def.site}_way`);
          const pl = this.host.player;
          if (way && way.platform && pl.platform === way.platform && pl.pos.y > way.pos.y + 1.5) {
            out.copy(way.pos);
            return true;
          }
          return (gal.active && this.foePos(gal.recs, out)) || this.placePos(gal.def.site, out) || this.placePos(hint, out);
        }
        if (HINT_FLAGS.includes(o.flag)) return false;
        if (o.flag.endsWith('_found')) return this.collectiblePos(o.flag.slice(0, -6), out) || this.placePos(hint, out);
        return this.placePos(hint, out);
      }
      default:
        return this.placePos(hint, out);
    }
  }

  /** Site, interactable or island by id. */
  private placePos(id: string | null, out: Vector3): boolean {
    if (!id) return false;
    const s = this.host.sites.get(id);
    if (s) {
      out.copy(s.pos);
      return true;
    }
    const it = this.host.sites.interactable(id);
    if (it) {
      out.copy(it.pos);
      return true;
    }
    const isl = this.host.islands.get(id);
    return !!isl && islandPoint(isl, 0, 0, out);
  }

  private npcPos(npc: string, out: Vector3): boolean {
    const it = this.host.sites.interactable(npc);
    if (it && it.kind === 'npc') {
      out.copy(it.pos);
      return true;
    }
    return this.placePos(NPCS[npc]?.location ?? null, out);
  }

  /**
   * Below decks on a ship with the marker above her: it stands on the stairs up instead
   * (the lowest `<deck site>_way` point that is above her and below where she is going).
   */
  private stairsUp(wp: Required<Waypoint>): void {
    const pl = this.host.player;
    const plat = pl.platform;
    if (!plat || wp.pos.y < pl.pos.y + 2.5) return;
    let best: Site | null = null;
    for (const way of this.host.sites.sites.values()) {
      if (way.platform !== plat || !way.id.endsWith('_way')) continue;
      if (way.pos.y < pl.pos.y + 1.5 || way.pos.y > wp.pos.y - 1) continue;
      if (!best || way.pos.y < best.pos.y) best = way;
    }
    if (!best) return;
    wp.pos.copy(best.pos);
    // The two companionways are open underneath. A returning boarder
    // can be standing directly below the marker, facing a low ceiling.
    if (!best.anchor || !best.local || (best.id !== 'gull_gundeck_way' && best.id !== 'gull_hold_way')) return;
    const local = best.anchor.worldToLocal(_v.copy(pl.pos));
    const stair = best.local;
    const lower = stair.y - 2.75;
    const foot = stair.z - 3.75;
    const rise = Math.min(1, Math.max(0, (local.z - foot) / 7.5));
    if (local.y >= lower + 5.5 * rise - .65) return;
    best.anchor.localToWorld(wp.pos.set(stair.x, lower, foot - 1.3));
    wp.near = 1;
    wp.label = wp.instruction = best.id === 'gull_hold_way' ? 'Take the stairs to the gun deck' : 'Take the stairs to the main deck';
  }

  /** In a running fight: the nearest of its foes still standing, so the marker leads to the last one rather than sitting on the site. */
  private foePos(recs: readonly GroupRec[] | undefined, out: Vector3): boolean {
    if (!recs) return false;
    const p = this.host.player.pos;
    let bd = Infinity;
    let found = false;
    for (const e of this.host.combat.enemies) {
      if (!e.alive) continue;
      let mine = false;
      for (const r of recs) {
        if (r.added && r.g.id === e.spawnId) {
          mine = true;
          break;
        }
      }
      if (!mine) continue;
      const d = e.pos.distanceToSquared(p);
      if (d < bd) {
        bd = d;
        out.copy(e.pos);
        found = true;
      }
    }
    return found;
  }

  private killPos(o: Pick<Extract<Objective, { type: 'kill' }>, 'defIds' | 'kinds' | 'area'>, out: Vector3): boolean {
    const p = this.host.player.pos;
    let bd = Infinity;
    let found = false;
    for (const rec of this.spawner.all) {
      if (o.area && !rec.g.id.startsWith(o.area)) continue;
      if (!this.recMatches(rec, o)) continue;
      let c: Vector3 | null = rec.g.center;
      if (!rec.added) {
        if (!rec.site) continue;
        const s = this.host.sites.get(rec.site);
        if (!s) continue;
        c = _v.copy(s.pos).add(rec.off);
      }
      const d = c.distanceToSquared(p);
      if (d < bd) {
        bd = d;
        out.copy(c);
        found = true;
      }
    }
    return found;
  }

  private recMatches(rec: GroupRec, o: { defIds?: string[]; kinds?: string[] }): boolean {
    const def = ENEMY_DEFS[rec.g.defId];
    if (!def) return false;
    if (o.defIds && o.defIds.length) {
      for (const id of o.defIds) if (rec.g.defId === id || def.baseId === id || rec.g.defId === `${id}_rare`) return true;
    }
    return !!o.kinds && o.kinds.includes(def.kind);
  }

  private collectiblePos(kind: string, out: Vector3): boolean {
    const p = this.host.player.pos;
    const note = kind === 'chime' ? this.host.rpg.oraChimeNote : null;
    const notedChime = note ? `chime_${note.chime}` : null;
    let bd = Infinity;
    for (const c of this.host.sites.collectibles) {
      if (c.found || c.kind !== kind) continue;
      if (c.id === notedChime) {
        out.copy(c.pos);
        return true;
      }
      const d = c.pos.distanceToSquared(p);
      if (d < bd) {
        bd = d;
        out.copy(c.pos);
      }
    }
    return bd < Infinity;
  }

  // ───────────────────────── happenings ─────────────────────────

  /** Start a happening now (scheduler / dev). Returns false if it cannot run here. */
  startHappening(id: string): boolean {
    const rpg = this.host.rpg;
    if (!this.canStartHappening() || rpg.happenings.isActive(id)) return false;
    if (id === 'kite_raid') return this.campaign.startFerryWarning();
    if (id === 'ferry_watch') return this.campaign.ferryWatch.offer();
    if (id !== 'starfall') return rpg.happenings.start(id);
    const salvage = rpg.crew.selected === 'salvage' && rpg.crew.ashore && !rpg.crew.ready;
    const announcement = this.starfall.prepare(salvage);
    return this.starfall.forSalvageOrder ? rpg.happenings.startSalvageStarfall(rpg.crew.salvageCount, announcement) : rpg.happenings.start(id, announcement);
  }

  private canStartHappening(): boolean {
    const { combat, rpg, player } = this.host;
    if (this.resp.active || !player.alive || rpg.dead) return false;
    return !combat.enemies.some((e) => e.alive && e.engaged && (e.rank === 'boss' || e.rank === 'elite') &&
      e.pos.distanceToSquared(player.pos) < 80 * 80);
  }

  private startCrewHappening(): void {
    const { rpg, sites, player } = this.host;
    const { crew } = rpg;
    if (!crew.ashore || crew.hasHappening || !crew.nextTask || (crew.selected !== 'salvage' && crew.selected !== 'song')) return;
    const target = sites.pos(crew.nextTask.id);
    if (!target || target.distanceToSquared(player.pos) > 48 ** 2) return;
    const id = crew.selected === 'salvage' ? 'starfall' : 'mossback_song';
    if (rpg.happenings.isActive(id)) {
      if (id !== 'starfall' || this.starfall.courseId === SALVAGE_RETURN_WIND) crew.noteHappening(false);
    } else if (!rpg.happenings.active.length && this.startHappening(id)) crew.noteHappening(true);
  }

  /** The merchant balloon (and Bartleby) can be used only while its happening runs. */
  private updateBalloon(): void {
    const open = this.host.rpg.happenings.isActive('merchant_balloon');
    const n = this.host.sites.interactables.length;
    if (open === this.balloonOpen && n === this.balloonSeen) return;
    this.balloonOpen = open;
    this.balloonSeen = n;
    for (const id of BALLOON_IDS) {
      const it = this.host.sites.interactable(id);
      if (it) it.enabled = open;
    }
  }

  private updateHappenings(): void {
    const rpg = this.host.rpg;
    if (this.time < this.nextHappening) return;
    this.nextHappening = this.time + 30; // retry soon when nothing fits
    for (const id of HAPPENING_IDS) if (rpg.happenings.isActive(id)) return;
    if (rpg.ferry.status === 'at_risk' || this.campaign.ferryWatch.pending) return;
    if (this.resp.active || rpg.dead || rpg.inCombat || rpg.dialog.current || this.campaign.windfallStillness > 0 ||
      rpg.level < 2 || !rpg.flag('board_patch')) return;
    // Keep the one-shot board lesson and Brisa's first crossing audible.
    // Defer optional visitors without disabling their voluntary starts.
    if (rpg.quests.isActive('mq02') && !rpg.flag('first_road_passenger')) return;
    const y = this.host.player.pos.y;
    const tier = y < 212 ? 'low' : y < 292 ? 'road' : 'high';
    const c = this.candidates;
    c.length = 0;
    if (tier === 'road' && rpg.level >= 3) c.push(rpg.ferry.status === 'waiting' ? 'kite_raid' : 'ferry_watch');
    if (tier !== 'low' && rpg.flag('first_road_passenger')) c.push('starfall');
    const whale = this.host.sites.pos('mossback');
    if (rpg.quests.isComplete('mq07') && whale && whale.distanceToSquared(this.host.player.pos) < 140 ** 2) c.push('mossback_song');
    if (tier === 'road' && (this.host.sites.interactable('merchant_balloon') || this.host.sites.interactable('bartleby'))) c.push('merchant_balloon');
    while (c.length) {
      const i = Math.floor(this.rng() * c.length);
      if (this.startHappening(c[i])) {
        this.nextHappening = this.time + 240 + this.rng() * 120;
        return;
      }
      c.splice(i, 1);
    }
  }

  // ───────────────────────── save / load ─────────────────────────

  private saveSoon(delay: number): void {
    const at = this.time + delay;
    if (this.saveAt < 0 || at < this.saveAt) this.saveAt = at;
  }

  /** A menu can change the character while the simulation clock is paused. */
  flushPendingSave(): boolean {
    if (this.resp.active || this.host.rpg.dead || !this.host.player.alive) return false;
    if (this.saveAt < 0 && !this.host.rpg.core.dirty) return false;
    return this.save();
  }

  private updateAutosave(dt: number): void {
    this.sinceSave += dt;
    if (this.resp.active || this.host.rpg.dead || !this.host.player.alive) return;
    if (this.saveAt >= 0 && this.time >= this.saveAt) {
      this.save();
      return;
    }
    if (this.sinceSave >= AUTOSAVE_EVERY && !this.host.combat.inCombat() && !this.host.rpg.inCombat) this.save();
  }

  private nearestShrine(): string | null {
    const p = this.host.player.pos;
    let best: string | null = null;
    let bd = Infinity;
    const g = this.host.ground;
    for (const id of this.host.rpg.shrines) {
      const s = this.host.sites.get(id);
      if (!s || !this.isShrine(id)) continue;
      // never write a spot that is not open ground (a deck or rock passing over it, a buried point)
      if (g && !g.isOpenGround(_w.copy(s.pos).setY(s.pos.y + 0.05))) continue;
      // A nearby shrine well below the rider can take a circuit of the Reach to return from.
      const d = (p.x - s.pos.x) ** 2 + (2 * (p.y - s.pos.y)) ** 2 + (p.z - s.pos.z) ** 2;
      if (d < bd) {
        bd = d;
        best = id;
      }
    }
    return best;
  }

  /** Save rpg + director state now. Returns false, writing nothing, over a newer build's save (rpg/save.ts newerSave). */
  save(): boolean {
    this.saveAt = -1;
    this.sinceSave = 0;
    const rpg = this.host.rpg;
    if (newerSave(this.storage)) {
      rpg.saved();
      return false;
    }
    const data: DirectorSave = {
      v: DIRECTOR_SAVE_VERSION,
      world: this.worldStamp,
      savedAt: Date.now(),
      discovered: [...this.discovered],
      cleared: this.spawner.galleries.filter((g) => g.cleared).map((g) => g.def.id),
      at: this.host.player.alive && !this.resp.active ? this.nearestShrine() : null,
      journey: this.journey?.snapshot(),
    };
    const wrote = writeSavePair(this.storage, rpg.savePayload(), data);
    rpg.saved(wrote);
    return wrote;
  }

  /**
   * The save, or null. An unusable one (bad JSON, an older version) is dropped: never half-loaded.
   * A newer build's is left alone.
   */
  private readSave(raw: string | null): DirectorSave | null {
    const d = parseDirectorSave(raw);
    if (!d && raw !== null) {
      try {
        this.storage.removeItem(DIRECTOR_SAVE_KEY);
      } catch {
        // ignore
      }
    }
    return d;
  }

  /** Forget runtime state (encounters, galleries, orbs, zones). */
  private resetRuntime(): void {
    this.campaign.resetAttempt();
    this.loot.clear();
    this.starfall.stop();
    this.spawner.clearScripted();
    for (const z of this.zones) z.inside = false;
    this.zone = null;
    this.prompt = null;
    if (this.boss) this.bus.emit('bossDisengaged', { enemy: this.boss });
    this.boss = null;
    this.resp.active = false;
    this.enteredKeel = false;
    this.belfryAnswer = 0;
    this.stepDirty = true;
    this.gateDirty = true;
    this.markerT = -1e9;
    this.saveAt = -1;
    this.sinceSave = 0;
  }

  /** Load rpg + director state, place the player at the saved shrine. Returns whether a save existed. */
  load(): boolean {
    // a newer build's save: not loaded, not removed (several builds share one origin)
    if (newerSave(this.storage)) return false;
    const pair = readSavePair(this.storage);
    const rpg = this.host.rpg;
    const had = rpg.load(pair.rpg);
    this.host.combat.setCrownCheckpoint(rpg.crownCheckpoint);
    const parsed = this.readSave(pair.director);
    const d = had ? parsed : null;
    this.journey?.restore(d?.journey ?? {});
    // Read a moving shrine where its deck now stands.
    this.host.sites.update();
    // only this world's shrines: an id the world no longer has (or never had) is not a place to wake
    const st = rpg.core.state;
    st.shrines = st.shrines.filter((id) => this.isShrine(id));
    if (!st.shrines.includes('westgate') && this.isShrine('westgate')) st.shrines.unshift('westgate');
    if (!this.isShrine(st.lastShrine)) st.lastShrine = 'westgate';
    // the "where" is trusted only in the world it was written in; elsewhere she wakes at her last shrine
    if (d && (d.world !== this.worldStamp || (d.at !== null && !st.shrines.includes(d.at)))) d.at = null;
    this.resetRuntime();
    this.discovered.clear();
    if (d) for (const id of d.discovered) this.discovered.add(id);
    for (const g of this.spawner.galleries) {
      if (rpg.flag(g.def.id) > 0 || d?.cleared.includes(g.def.id)) this.spawner.markCleared(g.def.id);
    }
    this.collectibleCount = -1;
    this.syncCollectibles();
    for (const id of rpg.pendingEncounters) this.spawner.arm(id);
    const existed = had || !!d;
    const pl = this.host.player;
    if (existed || !pl.alive) {
      // a fresh game keeps the world's own start spot
      const yaw = this.shrinePoint(_v, d?.at ?? rpg.lastShrine);
      if (pl.alive) pl.teleport(_v, yaw);
      else pl.revive(_v, yaw);
    }
    return existed;
  }

  /** Wipe the save and start over at Westgate. */
  reset(): void {
    this.host.rpg.reset(false);
    this.host.combat.setCrownCheckpoint(this.host.rpg.crownCheckpoint);
    this.journey?.restore({});
    this.host.sites.update();
    this.resetRuntime();
    this.discovered.clear();
    for (const c of this.host.sites.collectibles) c.found = false;
    this.collectibleCount = this.host.sites.collectibles.length;
    const yaw = this.shrinePoint(_v, 'westgate');
    const pl = this.host.player;
    if (pl.alive) pl.teleport(_v, yaw);
    else pl.revive(_v, yaw);
    this.save();
  }
}

export function createDirector(host: DirectorHost, opts?: DirectorOptions): Director {
  return new Director(host, opts);
}
