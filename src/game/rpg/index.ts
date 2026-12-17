/**
 * RPG facade: progression, vitals, inventory/equipment, loot, quests, dialog,
 * shops, bounties, happenings, collectibles, shrines and save/load.
 *
 *   const rpg = createRpg();
 *   // each frame: rpg.update(dt)
 *
 * Inputs come from the bus (npcTalked, locationReached, interacted, questFlag,
 * encounterCleared, playerFell, enemyKilled) and the methods below.
 */
import type { Vector3 } from 'three';
import { CAMPAIGN_CHIMES } from '../../core/audio/music/chimes';
import type { Emitter, GameEvents } from '../../core/events';
import type { Enemy, WeaponClass } from '../contracts';
import { ITEMS, type EquipSlot } from '../data/items';
import {
  BOARD_FITTINGS, BOARD_PATCHES, HEIGHTS_SHRINES, OUTFITS, SIDE_ENDINGS, STARTER_RAM_FLAG, STARTER_RAM_MARKS, STARTER_RAM_XP,
  WINDGLASS_LINES, WINDGLASS_NEED, type BoardFitting, type BoardPatch, type HeightsShrine, type Outfit,
} from '../data/journey';
import { ALL_CROWN_LOCKS, crownCheckpoint, type CrownCheckpoint } from '../data/crown';
import { COLLECTIBLES, type CollectibleDef } from '../data/quests';
import { BountyBoard } from './bounties';
import { RpgCore, type Rng } from './core';
import { DialogEngine } from './dialog';
import type { CollectKind } from './events';
import { Happenings } from './happenings';
import { FerryShipment } from './ferry';
import { ReachChannel } from './reach';
import { CourierTrials } from './courier';
import { CrewOutings } from './crew';
import { TownKeepsakes } from './keepsakes';
import { EQUIP_SLOTS, itemView, type InvSlotView, type ItemView, type Result } from './inventory';
import { LootManager, rollCache, rollLoot } from './loot';
import {
  mobXp, xpForKill, xpForLevel, xpToNext, MAX_LEVEL, type RpgCombatStats,
} from './progression';
import { QuestEngine, type NpcMarker, type QuestLogEntry, type TrackedQuestView } from './quests';
import { chimeNote } from './ora';
import { defaultStorage, deserialize, newerSave, readSavePair, SAVE_KEY, serialize, type StorageLike } from './save';
import { Shops } from './shops';
import { Vitals } from './vitals';

export type { StorageLike } from './save';
export type { RpgCombatStats } from './progression';
export type { TrackedQuestView, QuestLogEntry, ObjectiveView, NpcMarker } from './quests';
export type { InvSlotView, ItemView, Result } from './inventory';
export type { DialogView, DialogChoice, LootEntry, CollectKind, ToastKind } from './events';
export type { ShopView, ShopItemView } from './shops';
export type { BountyView } from './bounties';
export type { HappeningView } from './happenings';

/** Payload combat emits; typed locally so this module does not depend on its declaration. */
export interface EnemyKilledPayload {
  enemy: Pick<Enemy, 'defId' | 'kind' | 'rank' | 'level'> & { spawnId?: string };
  pos: Vector3;
  knockedOff: boolean;
  byPlayer: boolean;
}

/** Payload of combat's bossPhase. */
export interface BossPhasePayload {
  enemy: Pick<Enemy, 'defId' | 'kind'>;
  phase: number;
}

export interface RpgOptions {
  storage?: StorageLike;
  now?: () => number;
  rng?: Rng;
  /** Defaults to the global bus. */
  bus?: Emitter<GameEvents>;
  /** Load an existing save on creation (default true). */
  autoload?: boolean;
  /** Seconds after a meaningful change before autosaving (default 2). */
  autosaveDelay?: number;
}

export interface WeaponView extends ItemView {
  weaponClass: WeaponClass;
  power: number;
  speed: number;
  critChance: number;
  critMult: number;
  maxPumps: number;
  hawkCount: number;
  magazine: number;
}

export interface CollectibleSummary {
  kind: CollectKind;
  name: string;
  have: number;
  total: number;
  found: readonly string[];
  nextMilestone: number | null;
}

export class Rpg {
  readonly core: RpgCore;
  readonly vitals: Vitals;
  readonly loot: LootManager;
  readonly quests: QuestEngine;
  readonly bounties: BountyBoard;
  readonly happenings: Happenings;
  readonly ferry: FerryShipment;
  readonly reach: ReachChannel;
  readonly courier: CourierTrials;
  readonly crew: CrewOutings;
  readonly keepsakes: TownKeepsakes;
  readonly shop: Shops;
  readonly dialog: DialogEngine;
  private storage: StorageLike;
  private offs: (() => void)[] = [];
  private saveTimer = 0;
  private autosaveDelay: number;
  /** The director installs its paired save writer after the world is built. */
  saveTogether: (() => boolean) | null = null;
  private eqCache: { v: number; eq: Record<EquipSlot, ItemView | null> } | null = null;

  constructor(opts: RpgOptions = {}) {
    this.core = new RpgCore({ bus: opts.bus, rng: opts.rng, now: opts.now });
    this.storage = opts.storage ?? defaultStorage();
    this.autosaveDelay = opts.autosaveDelay ?? 2;
    this.vitals = new Vitals(this.core);
    this.loot = new LootManager(this.core);
    this.quests = new QuestEngine(this.core);
    this.bounties = new BountyBoard(this.core);
    this.happenings = new Happenings(this.core);
    this.ferry = new FerryShipment(this.core);
    this.reach = new ReachChannel(this.core);
    this.courier = new CourierTrials(this.core);
    this.crew = new CrewOutings(this.core);
    this.keepsakes = new TownKeepsakes(this.core);
    this.shop = new Shops(this.core, this.quests, this.happenings);
    this.dialog = new DialogEngine(this.core, this.quests, this.bounties, this.shop, this.ferry, this.courier, this.crew, this.keepsakes, (patch) => this.chooseBoardPatch(patch));
    this.subscribe();
    if (opts.autoload === false || !this.load()) this.newGame();
  }

  // ───────────────────────── wiring ─────────────────────────
  private subscribe(): void {
    const bus = this.core.bus;
    const on = <K extends keyof GameEvents>(k: K, fn: (p: GameEvents[K]) => void) => this.offs.push(bus.on(k, fn));
    on('npcTalked', (p) => {
      this.dialog.onTalk(p.npcId);
      if (p.npcId === 'ilse') this.reach.close('ferry_saved');
    });
    on('locationReached', (p) => {
      if (['westgate_duel', 'orchard1', 'orchard2', 'kitewick', 'kitewick_square'].includes(p.id)) {
        this.milestone('westgate_departed');
      }
      if (p.id === 'kitewick' || p.id === 'kitewick_square') this.milestone('opening_kitewick');
      if (p.id === 'kitewick_dock') this.courier.finish();
      this.quests.onReach(p.id);
      this.happenings.onReach(p.id);
    });
    on('interacted', (p) => {
      if (WINDGLASS_LINES.some((id) => id === p.id) && this.milestone(`found:${p.id}`)) {
        this.core.inventory.add('windglass');
      }
      const heights = this.quests.progress('mq08');
      if (heights && this.quests.currentStep(heights)?.id === 'shrines') {
        const shrine = HEIGHTS_SHRINES.find((name) => p.id === `shrine_${name}`);
        if (shrine && !this.flag(`shrine_order:${shrine}`)) this.core.setFlag(`shrine_order:${shrine}`, this.shrineOrder.length + 1);
      }
      this.quests.onInteract(p.id);
      this.happenings.onInteract(p.id);
      if (p.id === 'windheart' && this.flag('chimes_set')) {
        this.unlockShrine('storm_crown');
        this.ensureCrownTool();
      }
    });
    on('questFlag', (p) => this.flagEvent(p.flag, p.count ?? 1));
    on('kitewickVoyageArrived', ({ voyage, berth }) => this.crew.arrive(voyage, berth));
    on('kitewickVoyageReturned', ({ voyage }) => {
      const ownsHappening = this.crew.ownsHappening;
      if (this.crew.returnHome(voyage) && ownsHappening) this.happenings.stop(voyage === 'salvage' ? 'starfall' : 'mossback_song');
    });
    on('encounterCleared', (p) => {
      this.core.setFlag(`encounter:${p.id}`);
      if (p.id === 'ember_tow_defense') this.milestone('shrine_ember_ready');
      this.quests.onEncounterCleared(p.id);
    });
    on('happeningEnded', (p) => {
      if (p.id === 'kite_raid') this.ferry.finish(p.tier === 2);
      if (p.id === 'starfall' || p.id === 'mossback_song' || p.id === 'merchant_balloon') this.reach.close(p.id);
    });
    on('happeningStarted', (p) => {
      if (p.id === 'starfall' || p.id === 'mossback_song' || p.id === 'merchant_balloon') this.reach.post(p.id, p.announcement);
    });
    on('happeningUpdated', ({ id, have, need }) => {
      // The visit is complete, even while Bartleby stays open for trade.
      if (id === 'merchant_balloon' && have >= need) this.reach.close(id);
    });
    on('ferryCargoChanged', (p) => {
      if (p.status === 'at_risk') this.reach.post('ferry_warning');
      else this.reach.close('ferry_warning');
      if (p.status === 'lost') this.reach.post('ferry_lost');
      else this.reach.close('ferry_lost');
      if (p.status === 'saved') this.reach.post('ferry_saved');
    });
    on('questStepChanged', (p) => {
      if (p.questId === 'mq02' && p.stepId === 'mount' && !this.flag('first_road_passenger')) this.reach.post('first_road');
    });
    on('questCompleted', (p) => {
      const ending = SIDE_ENDINGS[p.questId];
      if (ending) this.milestone(ending);
      if (p.questId === 'sq_courier') this.courier.recordPost();
      if (p.questId === 'mq10') this.bounties.refresh();
    });
    on('playerFell', () => this.vitals.onCloudCatch());
    on('playerDied', () => this.courier.cancel());
    on('playerFell', () => this.courier.cancel());
    on('itemAdded', () => this.quests.onInventory());
    on('itemRemoved', () => this.quests.onInventory());
    on('levelUp', () => this.bounties.refresh());
    // enemyKilled / bossPhase are declared by the combat layer; subscribe through local types.
    const anyBus = bus as unknown as Emitter<{ enemyKilled: EnemyKilledPayload; bossPhase: BossPhasePayload }>;
    this.offs.push(anyBus.on('enemyKilled', (p) => this.onEnemyKilled(p)));
    this.offs.push(anyBus.on('bossPhase', (p) => this.onBossPhase(p)));
    on('zephraLockBroken', (p) => this.onZephraLock(p.index));
  }

  /** Zephra is freed, never killed: combat signals it with bossPhase 3 on the zephra. */
  onBossPhase(p: BossPhasePayload): void {
    if (p.enemy.kind === 'vane' && p.phase === 2) {
      this.core.setFlag('crown_phase', 2);
      this.ensureCrownTool();
      this.quests.bump();
    }
    if (p.enemy.kind === 'zephra' && p.phase === 3) {
      this.core.setFlag('crown_locks', ALL_CROWN_LOCKS);
      this.core.setFlag('zephra_freed');
      this.core.setFlag('crown_phase', 3);
      const missing = 3 - this.flag('zephra_lock');
      if (missing > 0) this.flagEvent('zephra_lock', missing);
      this.quests.bump();
    }
  }

  private onZephraLock(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index > 2 || this.flag('zephra_freed')) return;
    const current = this.flag('crown_locks');
    const broken = current | (1 << index);
    if (broken === current) return;
    this.core.setFlag('crown_locks', broken);
    this.flagEvent('zephra_lock');
  }

  get crownCheckpoint(): CrownCheckpoint {
    return crownCheckpoint(this.flags);
  }

  ensureCrownTool(): void {
    const inventory = this.core.inventory;
    if (this.core.state.equipped.ranged) return;
    const available = this.core.state.slots.find((s) => ITEMS[s.itemId].slot === 'ranged' && ITEMS[s.itemId].level <= this.level);
    if (available) inventory.equip(available.itemId);
    else inventory.add('xbow_practice', 1, { equip: true, required: true });
  }

  flagEvent(flag: string, n = 1): void {
    if (!Number.isFinite(n) || n <= 0) return;
    if (flag === 'starter_ram_reversal') {
      this.starterRam();
      return;
    }
    if (flag === 'first_road_passenger') this.reach.close('first_road');
    if ((flag === 'first_road_passenger' || flag === 'first_road_drawn') && this.flag(flag)) return;
    this.core.addFlag(flag, n);
    this.quests.onFlag(flag, n);
    this.happenings.onFlag(flag, n);
  }

  private milestone(flag: string): boolean {
    if (this.core.flag(flag) > 0) return false;
    this.flagEvent(flag);
    return true;
  }

  private starterRam(): void {
    this.milestone('westgate_departed');
    if (!this.milestone(STARTER_RAM_FLAG)) return;
    this.core.addXp(STARTER_RAM_XP, 'kill');
    this.core.addMarks(STARTER_RAM_MARKS);
  }

  onEnemyKilled(p: EnemyKilledPayload): void {
    const e = p.enemy;
    // Zephra is freed (bossPhase 3), never killed; ignore any stray kill report.
    if (e.defId === 'boss_zephra') return;
    if (p.byPlayer && e.kind === 'goat' && e.spawnId?.startsWith('westgate_')) this.starterRam();
    // boss_defeated:<kind> (keelwarden, grask, vane) comes only from that boss's kill.
    if (e.rank === 'boss') {
      const defeated = `boss_defeated:${e.kind}`;
      if (this.flag(defeated)) return;
      this.core.setFlag(defeated);
    }
    if (p.byPlayer || e.rank === 'boss') this.quests.onKill(e);
    if (!p.byPlayer && e.rank !== 'boss') return;
    if (e.rank === 'rare' || e.rank === 'elite') this.keepsakes.earn(e.defId);
    this.bounties.onKill(e);
    this.happenings.onKill(e);
    this.core.addXp(xpForKill(e, this.core.state.level, p.knockedOff), 'kill');
    const needSliver = e.kind === 'wisp' && !this.unlocked('threaded_line') && !this.has('windglass', WINDGLASS_NEED);
    if (needSliver) this.core.inventory.add('windglass');
    const roll = rollLoot(e, {
      rng: this.core.rng,
      markFind: this.core.combatStats().markFind,
      questWants: (id) => this.quests.questWants(id),
    });
    if (needSliver) {
      // The guaranteed sliver is credited immediately, including knocks into cloud.
      // Give any surplus from the ordinary loot roll through the usual orb.
      const glass = roll.drops.find((d) => d.itemId === 'windglass');
      if (glass) {
        glass.count--;
        roll.drops = roll.drops.filter((d) => d.count > 0);
      }
    }
    this.loot.spawn(p.pos, roll);
  }

  /** Remove bus subscriptions (tests, hot reload). */
  dispose(): void {
    for (const off of this.offs) off();
    this.offs.length = 0;
  }

  // ───────────────────────── progression ─────────────────────────
  get level(): number {
    return this.core.state.level;
  }
  get xp(): number {
    return this.core.state.xp;
  }
  /** Xp earned inside the current level, and needed for the next (0 at max). */
  get xpIntoLevel(): number {
    return this.core.state.xp - xpForLevel(this.core.state.level);
  }
  get xpToNext(): number {
    return xpToNext(this.core.state.level);
  }
  get marks(): number {
    return this.core.state.marks;
  }
  combatStats(): RpgCombatStats {
    return this.core.combatStats();
  }

  // ───────────────────────── vitals ─────────────────────────
  get hp(): number {
    return this.core.state.hp;
  }
  get maxHp(): number {
    return this.vitals.maxHp;
  }
  get dead(): boolean {
    return this.vitals.dead;
  }
  get inCombat(): boolean {
    return this.vitals.inCombat;
  }
  takeDamage(raw: number, source?: unknown): number {
    return this.vitals.takeDamage(raw, source);
  }
  heal(amount: number): number {
    return this.vitals.heal(amount);
  }
  onCloudCatch(): void {
    this.vitals.onCloudCatch();
  }
  respawn(): void {
    this.vitals.respawn();
  }

  // ───────────────────────── inventory & equipment ─────────────────────────
  readonly inventory = {
    list: (): InvSlotView[] => this.core.inventory.list(),
    count: (itemId: string): number => this.core.inventory.count(itemId),
    capacity: (): number => this.core.inventory.capacity,
    used: (): number => this.core.inventory.used,
    /** Drink / eat a consumable. */
    use: (itemId: string): Result => this.vitals.use(itemId),
    /** The "use" button: quick-slot tonic, or the best fit for missing hp. */
    useTonic: (): Result => this.vitals.useTonic(),
    /** Which tonic the use button would drink right now. */
    nextTonic: (): string | null => this.vitals.pickTonic(),
    quickSlot: (): string | null => this.core.state.quickSlot,
    setQuickSlot: (itemId: string | null): void => {
      this.core.state.quickSlot = itemId && ITEMS[itemId]?.heal ? itemId : null;
      this.core.markDirty();
    },
    tonicCooldown: (): number => this.vitals.tonicCooldown,
    berryCooldown: (): number => this.vitals.berryCooldown,
    /** Bumps on every change; cheap dirty-check for the HUD. */
    version: (): number => this.core.inventory.version,
  };

  get equipped(): Readonly<Record<EquipSlot, ItemView | null>> {
    const v = this.core.inventory.version;
    if (this.eqCache && this.eqCache.v === v) return this.eqCache.eq;
    const s = this.core.state.equipped;
    const eq = {} as Record<EquipSlot, ItemView | null>;
    for (const k of EQUIP_SLOTS) eq[k] = itemView(s[k]);
    this.eqCache = { v, eq };
    return eq;
  }
  equip(ref: string | number): Result {
    return this.core.inventory.equip(ref);
  }
  unequip(slot: EquipSlot): Result {
    return this.core.inventory.unequip(slot);
  }
  weapon(slot: 'melee' | 'ranged'): WeaponView | null {
    const v = this.equipped[slot];
    if (!v || !v.def.weaponClass) return null;
    const st = this.core.combatStats();
    const s = v.def.stats;
    return {
      ...v,
      weaponClass: v.def.weaponClass,
      power: slot === 'melee' ? st.meleePower : st.rangedPower,
      speed: s.speed ?? 1,
      critChance: slot === 'melee' ? st.critChance : st.rangedCritChance,
      critMult: slot === 'melee' ? st.critMult : st.rangedCritMult,
      maxPumps: s.maxPumps ?? 0,
      hawkCount: s.hawkCount ?? 0,
      magazine: s.magazine ?? 0,
    };
  }
  /** In bag or equipped. */
  has(itemId: string, n = 1): boolean {
    return this.core.inventory.owned(itemId) >= n;
  }

  // ───────────────────────── loot ─────────────────────────
  /** The view finished flying a drop to the player. */
  collectLoot(dropId: number): boolean {
    return this.loot.collect(dropId);
  }

  // ───────────────────────── quests ─────────────────────────
  get trackedQuest(): TrackedQuestView | null {
    return this.quests.tracked;
  }
  get trackedActivity(): TrackedQuestView | null {
    return this.courier.tracker ?? this.reach.tracker ?? this.bounties.tracked?.tracker ?? this.trackedQuest;
  }
  get questLog(): QuestLogEntry[] {
    return this.quests.log;
  }
  get oraChimeNote() {
    return chimeNote(this.core.state);
  }
  npcMarker(npcId: string): NpcMarker {
    const m = this.quests.npcMarker(npcId);
    if (npcId !== 'wick' || m === 'turnin') return m;
    if (this.bounties.hasTurnIn || this.keepsakes.nightWatchReady) return 'turnin';
    return m ?? (this.bounties.hasOffer ? 'available' : null);
  }
  /** Encounters active quest steps are waiting on (re-request after loading). */
  get pendingEncounters(): string[] {
    const pending = this.quests.pendingEncounters();
    if (this.happenings.isActive('kite_raid') && !pending.includes('ferry_escort')) pending.push('ferry_escort');
    if (this.flag('shrine_ember_tow_started') && !this.flag('shrine_ember_ready')) pending.push('ember_tow_defense');
    return pending;
  }

  // ───────────────────────── flags & unlocks ─────────────────────────
  get flags(): Readonly<Record<string, number>> {
    return this.core.state.flags;
  }
  flag(name: string): number {
    return this.core.flag(name);
  }
  unlocked(id: string): boolean {
    return this.core.isUnlocked(id);
  }

  get boardPatch(): BoardPatch | null {
    return BOARD_PATCHES[this.flag('board_patch') - 1]?.id ?? null;
  }

  get boardFitting(): BoardFitting | null {
    return BOARD_FITTINGS[this.flag('board_fitting') - 1] ?? null;
  }

  get outfit(): Outfit {
    return OUTFITS[this.flag('outfit')] ?? 'road';
  }

  get crewVoyage() { return this.crew.selected; }
  get crewVoyageReady(): boolean { return this.crew.ready; }

  get shrineOrder(): readonly HeightsShrine[] {
    return HEIGHTS_SHRINES.filter((name) => this.flag(`shrine_order:${name}`) > 0)
      .sort((a, b) => this.flag(`shrine_order:${a}`) - this.flag(`shrine_order:${b}`));
  }

  chooseBoardPatch(patch: BoardPatch): boolean {
    const progress = this.quests.progress('mq02');
    const index = BOARD_PATCHES.findIndex((p) => p.id === patch);
    if (index < 0 || !progress || this.quests.currentStep(progress)?.id === 'tam' || this.boardPatch) return false;
    this.flagEvent('board_patch', index + 1);
    return true;
  }

  private grantStarterKit(): void {
    if (this.core.flag('starter_kit')) return;
    this.core.setFlag('starter_kit');
    const inventory = this.core.inventory;
    if (!this.core.state.equipped.melee && !inventory.owned('fan_reed')) {
      inventory.add('fan_reed', 1, { required: true, silent: true });
    }
    if (!inventory.owned('board_plank') && (!this.core.state.equipped.board || !this.unlocked('threaded_line'))) {
      inventory.add('board_plank', 1, { required: true, silent: true });
    }
    this.core.unlock('board');
  }

  // ───────────────────────── collectibles & shrines ─────────────────────────
  hasCollected(kind: CollectKind, id: string): boolean {
    return this.core.state.collectibles[kind].includes(id);
  }
  /** Player found a chime / vista / cache. Caches roll loot (at `pos` if given). Returns false if already found. */
  collect(kind: CollectKind, id: string, pos?: Vector3): boolean {
    const list = this.core.state.collectibles[kind];
    if (!list || list.includes(id)) return false;
    const def: CollectibleDef = COLLECTIBLES[kind];
    list.push(id);
    this.core.markDirty();
    this.core.emit('collectibleFound', { kind, id, have: list.length, total: def.total });
    this.core.toast(`${def.name}: ${list.length}/${def.total}`, 'discovery');
    this.core.addXp(def.xpKills * mobXp(this.level), 'collect');
    this.flagEvent(`${kind}_found`, 1);
    if (kind === 'cache') {
      const roll = rollCache(this.level, { rng: this.core.rng, markFind: this.core.combatStats().markFind });
      if (pos) this.loot.spawn(pos, roll);
      else this.loot.grant(roll.drops, roll.marks);
    }
    for (const m of def.milestones) {
      if (m.at !== list.length) continue;
      this.core.toast(m.text, 'reward');
      if (m.marks) this.core.addMarks(m.marks);
      for (const it of m.items ?? []) this.core.inventory.add(it.item, it.count ?? 1);
    }
    return true;
  }
  get collectibles(): Record<CollectKind, CollectibleSummary> {
    const out = {} as Record<CollectKind, CollectibleSummary>;
    for (const kind of ['chime', 'vista', 'cache'] as const) {
      const def = COLLECTIBLES[kind];
      const found = this.core.state.collectibles[kind];
      out[kind] = {
        kind, name: def.name, have: found.length, total: def.total, found,
        nextMilestone: def.milestones.find((m) => m.at > found.length)?.at ?? null,
      };
    }
    return out;
  }

  /** Attune to a wind shrine: it becomes the respawn point. */
  unlockShrine(id: string): void {
    const s = this.core.state;
    if (!s.shrines.includes(id)) {
      s.shrines.push(id);
      this.core.emit('shrineUnlocked', { id });
      this.core.toast('Wind shrine attuned. You will return here if you fall.', 'discovery');
    }
    s.lastShrine = id;
    this.core.markDirty();
  }
  get lastShrine(): string {
    return this.core.state.lastShrine;
  }
  get shrines(): readonly string[] {
    return this.core.state.shrines;
  }

  // ───────────────────────── frame ─────────────────────────
  update(dt: number): void {
    if (dt <= 0) return;
    if (dt > 0.25) dt = 0.25;
    this.vitals.update(dt);
    this.loot.update(dt);
    this.quests.update(dt);
    this.happenings.update(dt);
    this.ferry.update(dt);
    this.reach.update(dt);
    this.courier.update(dt);
    if (this.core.dirty) {
      this.saveTimer += dt;
      if (this.saveTimer >= this.autosaveDelay) this.save();
    }
  }

  // ───────────────────────── save / load ─────────────────────────
  /** Write the save. Returns false, writing nothing, when a newer build's save is there (save.ts newerSave). */
  save(): boolean {
    if (this.saveTogether) return this.saveTogether();
    if (newerSave(this.storage)) {
      this.saved();
      return false;
    }
    try {
      this.storage.setItem(SAVE_KEY, this.savePayload());
    } catch {
      this.saved(false);
      return false;
    }
    this.saved();
    return true;
  }

  savePayload(): string {
    return serialize({ ...this.core.state, uncollected: this.loot.snapshot() });
  }

  saved(success = true): void {
    if (success) this.core.dirty = false;
    this.saveTimer = 0;
  }

  load(json: string | null = readSavePair(this.storage).rpg): boolean {
    // a newer build's save: left alone, untouched (an older build cached on the shared origin must not eat it)
    if (newerSave(this.storage)) return false;
    const s = deserialize(json);
    if (!s) {
      // unusable (bad JSON, an older version): drop it, never half-load it
      if (json !== null) {
        try {
          this.storage.removeItem(SAVE_KEY);
        } catch {
          // ignore
        }
      }
      return false;
    }
    const uncollected = s.uncollected;
    s.uncollected = { items: [], marks: 0 };
    this.core.state = s;
    this.core.inventory.bump();
    this.core.invalidateStats();
    this.loot.clear();
    this.happenings.clear();
    this.reach.clear();
    this.courier.cancel();
    this.crew.restore();
    this.ferry.restore();
    this.vitals.respawn();
    this.core.state.hp = Math.min(this.core.state.hp, this.vitals.maxHp);
    this.grantStarterKit();
    this.loot.grant(uncollected.items, uncollected.marks);
    if (this.crownCheckpoint.phase === 'locks') this.ensureCrownTool();
    this.quests.bump();
    this.quests.checkAutoStart();
    this.quests.settle();
    const board = this.quests.progress('mq02');
    if (board && this.quests.currentStep(board)?.id === 'mount' && !this.flag('first_road_passenger')) this.reach.post('first_road');
    this.bounties.refresh();
    this.core.dirty = false;
    this.core.emit('rpgRestored', { ownedChimes: CAMPAIGN_CHIMES.filter(id => this.has(id)) });
    return true;
  }

  private newGame(): void {
    this.core.resetState();
    this.loot.clear();
    this.happenings.clear();
    this.reach.clear();
    this.courier.cancel();
    this.ferry.restore();
    this.vitals.respawn();
    this.grantStarterKit();
    this.core.inventory.add('tonic_minor', 2, { silent: true });
    this.bounties.refresh();
    this.quests.bump();
    this.quests.checkAutoStart();
    this.core.markDirty();
    this.core.emit('rpgRestored', { ownedChimes: [] });
  }

  /** Wipe the save and start a new game (mq01 auto-starts). */
  reset(persist = true): void {
    if (!persist || this.saveTogether) {
      this.newGame();
      if (persist) this.save();
      return;
    }
    try {
      // (never a newer build's save: that one is left alone)
      if (!newerSave(this.storage)) this.storage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    this.newGame();
    this.save();
  }

  // ───────────────────────── dev helpers ─────────────────────────
  readonly dev = {
    setLevel: (n: number): void => {
      n = Math.max(1, Math.min(MAX_LEVEL, Math.floor(n)));
      this.core.state.xp = xpForLevel(n);
      this.core.applyLevel(n, n > this.core.state.level);
      this.bounties.refresh();
    },
    give: (itemId: string, n = 1): number => this.core.inventory.add(itemId, n),
    addXp: (n: number): void => this.core.addXp(n, 'dev'),
    addMarks: (n: number): void => this.core.addMarks(n),
    /** Complete the current step of a quest (default: the tracked one). */
    completeStep: (questId?: string): boolean => this.quests.devCompleteStep(questId),
    /** Complete every remaining step of a quest. */
    completeQuest: (questId: string): void => {
      for (let i = 0; i < 20 && this.quests.isActive(questId); i++) this.quests.devCompleteStep(questId);
    },
    setFlag: (flag: string, value = 1): void => this.core.setFlag(flag, value),
  };
}

export function createRpg(opts?: RpgOptions): Rpg {
  return new Rpg(opts);
}
