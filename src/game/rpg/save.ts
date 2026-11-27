/** Versioned JSON save in localStorage (or any Storage-like object). */
import { ITEMS } from '../data/items';
import { QUESTS } from '../data/quests';
import { levelForXp } from './progression';
import { newState, SAVE_VERSION, type RpgState } from './state';

export const SAVE_KEY = 'skyreach.save.v1';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

export function defaultStorage(): StorageLike {
  try {
    const ls = (globalThis as { localStorage?: StorageLike }).localStorage;
    if (ls) {
      const probe = '__skyreach_probe__';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return ls;
    }
  } catch {
    // private mode / blocked storage: fall through
  }
  return memoryStorage();
}

export function serialize(state: RpgState): string {
  return JSON.stringify({ ...state, v: SAVE_VERSION, savedAt: Date.now() });
}

/** Parse and sanitise a save. Returns null when it is unusable. */
export function deserialize(json: string | null): RpgState | null {
  if (!json) return null;
  let raw: Partial<RpgState> & { v?: number };
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || typeof raw.v !== 'number' || raw.v > SAVE_VERSION) return null;
  const s = newState();
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  s.xp = Math.max(0, num(raw.xp, 0));
  s.level = levelForXp(s.xp);
  s.marks = Math.max(0, Math.floor(num(raw.marks, s.marks)));
  s.hp = Math.max(1, num(raw.hp, s.hp));
  s.slots = (Array.isArray(raw.slots) ? raw.slots : [])
    .filter((x) => x && ITEMS[x.itemId] && num(x.count, 0) > 0)
    .map((x) => ({ itemId: x.itemId, count: Math.floor(x.count) }));
  if (raw.equipped) {
    for (const k of ['melee', 'ranged', 'board', 'charm'] as const) {
      const id = raw.equipped[k];
      s.equipped[k] = id && ITEMS[id]?.slot === k ? id : null;
    }
  }
  s.quickSlot = raw.quickSlot && ITEMS[raw.quickSlot] ? raw.quickSlot : null;
  if (raw.quests) {
    s.quests.completed = (raw.quests.completed ?? []).filter((id) => QUESTS[id]);
    s.quests.active = (raw.quests.active ?? [])
      .filter((q) => q && QUESTS[q.id] && q.step >= 0 && q.step < QUESTS[q.id].steps.length)
      .map((q) => ({
        id: q.id,
        step: q.step,
        progress: QUESTS[q.id].steps[q.step].objectives.map((_, i) => num(q.progress?.[i], 0)),
        timeLeft: typeof q.timeLeft === 'number' ? q.timeLeft : undefined,
      }));
    s.quests.tracked = raw.quests.tracked && s.quests.active.some((q) => q.id === raw.quests!.tracked)
      ? raw.quests.tracked : (s.quests.active[0]?.id ?? null);
  }
  if (raw.flags && typeof raw.flags === 'object') {
    for (const [k, v] of Object.entries(raw.flags)) if (typeof v === 'number') s.flags[k] = v;
  }
  s.unlocks = Array.isArray(raw.unlocks) ? raw.unlocks.filter((x) => typeof x === 'string') : [];
  if (raw.bounties) {
    s.bounties.board = Array.isArray(raw.bounties.board) ? raw.bounties.board.map((b) => ({ ...b })) : [];
    s.bounties.turnedIn = num(raw.bounties.turnedIn, 0);
  }
  if (raw.collectibles) {
    for (const k of ['chime', 'vista', 'cache'] as const) {
      const list = raw.collectibles[k];
      if (Array.isArray(list)) s.collectibles[k] = list.filter((x) => typeof x === 'string');
    }
  }
  if (Array.isArray(raw.shrines)) s.shrines = raw.shrines.filter((x) => typeof x === 'string');
  if (typeof raw.lastShrine === 'string') s.lastShrine = raw.lastShrine;
  if (raw.uncollected) {
    s.uncollected = {
      items: (raw.uncollected.items ?? []).filter((x) => ITEMS[x.itemId]),
      marks: num(raw.uncollected.marks, 0),
    };
  }
  return s;
}
