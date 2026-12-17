/** Events emitted by the rpg layer (declaration-merged into GameEvents). */
import type { Vector3 } from 'three';
import type { CampaignChime } from '../../core/audio/music/chimes';
import type { Rarity } from '../contracts';
import type { EquipSlot } from '../data/items';
import type { FerryCargoStatus } from './ferry';
import type { ReachCall, ReachReply } from './reach';
import type { ReachCallId } from '../data/reach';
import type { CourierMode } from './courier';
import type { CrewVoyage } from '../data/crew';

export interface LootEntry {
  itemId: string;
  count: number;
  rarity: Rarity;
}

export type ToastKind = 'info' | 'quest' | 'loot' | 'level' | 'warn' | 'reward' | 'discovery';

export type XpSource = 'kill' | 'quest' | 'bounty' | 'happening' | 'collect' | 'dev';

export type CollectKind = 'chime' | 'vista' | 'cache';

export interface HappeningAnnouncement {
  site: string;
  text: string;
}

export interface DialogChoice {
  id: string;
  label: string;
  kind: 'accept' | 'turnin' | 'shop' | 'bounty' | 'bye' | 'more';
}

export interface DialogView {
  npcId: string;
  speaker: string;
  title: string;
  lines: string[];
  choices: DialogChoice[];
}

declare module '../../core/events' {
  interface GameEvents {
    xpGained: { amount: number; source: XpSource; xp: number; level: number };
    levelUp: { level: number; maxHp: number };
    /** Loot burst at `pos`. The view flies it to the player then calls rpg.collectLoot(dropId). */
    lootDropped: { dropId: number; pos: Vector3; drops: LootEntry[]; marks: number };
    /** `rarity`: best rarity in the drop (null = marks only), for pickup sfx / fx. */
    lootCollected: { dropId: number; auto: boolean; rarity: Rarity | null; marks: number };
    itemAdded: { itemId: string; count: number; total: number };
    itemRemoved: { itemId: string; count: number; total: number };
    marksChanged: { marks: number; delta: number };
    equipmentChanged: { slot: EquipSlot; itemId: string | null };
    playerDamaged: { amount: number; raw: number; hp: number; maxHp: number; source?: unknown };
    playerHealed: { amount: number; hp: number; maxHp: number };
    playerDied: { marksLost: number };
    cloudCaught: { marksLost: number };
    /** Tonic / gustberry consumed. 'stamina' means: refill the player's stamina now. */
    itemUsed: { itemId: string; effect: 'heal' | 'stamina' };
    questStarted: { questId: string; title: string };
    questUpdated: { questId: string };
    questStepChanged: { questId: string; stepIndex: number; stepId: string; title: string };
    questCompleted: { questId: string; title: string };
    questFailedStep: { questId: string; stepId: string; reason: string };
    unlocked: { id: string };
    rpgRestored: { ownedChimes?: readonly CampaignChime[] };
    flagChanged: { flag: string; value: number };
    toast: { text: string; kind: ToastKind };
    /** A quest step wants the world to run a scripted encounter. */
    encounterRequested: { id: string };
    happeningStarted: { id: string; title: string; description: string; duration: number; announcement?: HappeningAnnouncement };
    happeningUpdated: { id: string; have: number; need: number; timeLeft: number };
    happeningEnded: { id: string; success: boolean; tier: number };
    ferryCargoChanged: { status: FerryCargoStatus };
    reachChanged: { unread: number };
    reachReplied: ReachCall & { reply: ReachReply };
    reachTrackingChanged: { id: ReachCallId | null };
    courierChanged: { trial: { mode: CourierMode; remaining: number } | null };
    crewVoyageChanged: { voyage: CrewVoyage | null; ashore: boolean; ready: boolean };
    bountiesChanged: {};
    collectibleFound: { kind: CollectKind; id: string; have: number; total: number };
    shrineUnlocked: { id: string };
    dialogChanged: { view: DialogView | null };
    /** A non-item shop purchase the world must act on (e.g. 'skiff'). */
    serviceBought: { service: string; shopId: string };
  }
}
