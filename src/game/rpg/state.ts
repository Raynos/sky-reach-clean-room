/** Serializable rpg state (what save.ts writes). */
import type { CollectKind } from './events';
import type { Equipped } from './progression';

/** Bump when the progress schema changes; a save of another version is migrated or dropped (docs/SAVES.md). */
export const SAVE_VERSION = 3;

export interface InvSlot {
  itemId: string;
  count: number;
}

export interface QuestProgress {
  id: string;
  step: number;
  /** Per objective "have" counts for the current step. */
  progress: number[];
  /** Seconds left on a timed step (undefined = untimed). */
  timeLeft?: number;
}

export interface BountySlot {
  id: string;
  accepted: boolean;
  have: number;
}

export interface ShopSale {
  serial: number;
  shopId: string;
  itemId: string;
  count: number;
  unit: number;
}

export const BUYBACK_LIMIT = 14;

export interface RpgState {
  v: number;
  xp: number;
  level: number;
  marks: number;
  sales: ShopSale[];
  nextSale: number;
  hp: number;
  slots: InvSlot[];
  equipped: Equipped;
  quickSlot: string | null;
  quests: { active: QuestProgress[]; completed: string[]; tracked: string | null };
  flags: Record<string, number>;
  unlocks: string[];
  bounties: { board: BountySlot[]; turnedIn: number; tracked: string | null };
  collectibles: Record<CollectKind, string[]>;
  shrines: string[];
  lastShrine: string;
  /** Pending loot that was never collected: granted on load. */
  uncollected: { items: { itemId: string; count: number }[]; marks: number };
}

export function newState(): RpgState {
  return {
    v: SAVE_VERSION,
    xp: 0,
    level: 1,
    marks: 25,
    sales: [],
    nextSale: 1,
    hp: 120,
    slots: [],
    equipped: { melee: null, ranged: null, board: null, charm: null },
    quickSlot: null,
    quests: { active: [], completed: [], tracked: null },
    flags: {},
    unlocks: [],
    bounties: { board: [], turnedIn: 0, tracked: null },
    collectibles: { chime: [], vista: [], cache: [] },
    shrines: ['westgate'],
    lastShrine: 'westgate',
    uncollected: { items: [], marks: 0 },
  };
}
