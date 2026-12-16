/** Versioned JSON save in localStorage (or any Storage-like object). See docs/SAVES.md. */
import { ITEMS } from '../data/items';
import { QUESTS } from '../data/quests';
import { levelForXp } from './progression';
import { newState, SAVE_VERSION, type RpgState } from './state';

/** v2 (2026-12-08): the save fix. Progress only: where she stands lives in the director's save. */
export const SAVE_KEY = 'skyreach.save.v2';
/** The director's save (its world stamp, zones and shrine), written beside this one (game/director). */
export const DIRECTOR_KEY = 'skyreach.director.v2';
export const DIRECTOR_VERSION = 2;

/**
 * A newer build wrote one of this room's saves: a higher version under either key. All nine rooms,
 * and every build of each, share one origin, and an older build cached in a tab must never eat a
 * newer save: it is left alone, not loaded, not removed (by a load, a reset or New game), never
 * written over, and Continue does not offer it (docs/SAVES.md). An older version is dropped.
 */
export function newerSave(storage: StorageLike): boolean {
  return newerUnder(storage, SAVE_KEY, SAVE_VERSION) || newerUnder(storage, DIRECTOR_KEY, DIRECTOR_VERSION);
}

function newerUnder(storage: StorageLike, key: string, version: number): boolean {
  try {
    const raw = storage.getItem(key);
    if (!raw) return false;
    const v = (JSON.parse(raw) as { v?: unknown } | null)?.v;
    return typeof v === 'number' && v > version;
  } catch {
    return false;
  }
}

/**
 * Keys the builds before the save fix wrote: progress and the shrine she saved at. Removed on
 * boot before anything reads a save, so every player starts clean once and no pre-fix save is
 * ever read again. Preferences (skyreach.input.v1, skyreach.audio) are kept. Every room on the
 * showcase shares one origin's localStorage: touch only this room's keys.
 */
export const LEGACY_SAVE_KEYS: readonly string[] = ['skyreach.save.v1', 'skyreach.director.v1'];

/** Remove the legacy save keys (see LEGACY_SAVE_KEYS). Returns the keys that were there. */
export function purgeLegacySaves(storage: StorageLike): string[] {
  const gone: string[] = [];
  for (const k of LEGACY_SAVE_KEYS) {
    try {
      if (storage.getItem(k) === null) continue;
      storage.removeItem(k);
      gone.push(k);
    } catch {
      // blocked storage: nothing to purge
    }
  }
  return gone;
}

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

let memorySaveStorage: StorageLike | undefined;

/** Isolate the current session's saves before constructing or reading the game. */
export function useMemorySaveStorage(): StorageLike {
  return memorySaveStorage ??= memoryStorage();
}

export function defaultStorage(): StorageLike {
  if (memorySaveStorage) return memorySaveStorage;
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
  // another version: no migration exists yet, so it is dropped (never half-loaded)
  if (!raw || typeof raw !== 'object' || raw.v !== SAVE_VERSION) return null;
  const s = newState();
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const str = (v: unknown): v is string => typeof v === 'string';
  s.xp = Math.max(0, num(raw.xp, 0));
  s.level = levelForXp(s.xp);
  s.marks = Math.max(0, Math.floor(num(raw.marks, s.marks)));
  s.hp = Math.max(1, num(raw.hp, s.hp));
  s.slots = (Array.isArray(raw.slots) ? raw.slots : [])
    .filter((x) => x && str(x.itemId) && ITEMS[x.itemId] && num(x.count, 0) > 0)
    .map((x) => ({ itemId: x.itemId, count: Math.floor(x.count) }));
  if (raw.equipped) {
    for (const k of ['melee', 'ranged', 'board', 'charm'] as const) {
      const id = raw.equipped[k];
      s.equipped[k] = id && ITEMS[id]?.slot === k ? id : null;
    }
  }
  s.quickSlot = raw.quickSlot && ITEMS[raw.quickSlot] ? raw.quickSlot : null;
  if (raw.quests) {
    s.quests.completed = (Array.isArray(raw.quests.completed) ? raw.quests.completed : []).filter((id) => str(id) && QUESTS[id]);
    s.quests.active = (Array.isArray(raw.quests.active) ? raw.quests.active : [])
      .filter((q) => q && str(q.id) && QUESTS[q.id] && Number.isInteger(q.step) && q.step >= 0 && q.step < QUESTS[q.id].steps.length)
      .map((q) => ({
        id: q.id,
        step: q.step,
        progress: QUESTS[q.id].steps[q.step].objectives.map((_, i) => num(q.progress?.[i], 0)),
        timeLeft: typeof q.timeLeft === 'number' && Number.isFinite(q.timeLeft) ? q.timeLeft : undefined,
      }));
    s.quests.tracked = raw.quests.tracked && s.quests.active.some((q) => q.id === raw.quests!.tracked)
      ? raw.quests.tracked : (s.quests.active[0]?.id ?? null);
  }
  if (raw.flags && typeof raw.flags === 'object') {
    for (const [k, v] of Object.entries(raw.flags)) if (typeof v === 'number' && Number.isFinite(v)) s.flags[k] = v;
  }
  s.unlocks = Array.isArray(raw.unlocks) ? raw.unlocks.filter((x) => typeof x === 'string') : [];
  if (raw.bounties) {
    s.bounties.board = (Array.isArray(raw.bounties.board) ? raw.bounties.board : [])
      .filter((b) => b && str(b.id))
      .map((b) => ({ id: b.id, accepted: b.accepted === true, have: Math.max(0, num(b.have, 0)) }));
    s.bounties.turnedIn = num(raw.bounties.turnedIn, 0);
  }
  if (raw.collectibles) {
    for (const k of ['chime', 'vista', 'cache'] as const) {
      const list = raw.collectibles[k];
      if (Array.isArray(list)) s.collectibles[k] = list.filter((x) => typeof x === 'string');
    }
  }
  // shrine ids are checked against the built world by the director on load
  if (Array.isArray(raw.shrines)) s.shrines = raw.shrines.filter(str);
  if (str(raw.lastShrine)) s.lastShrine = raw.lastShrine;
  if (raw.uncollected) {
    s.uncollected = {
      items: (Array.isArray(raw.uncollected.items) ? raw.uncollected.items : [])
        .filter((x) => x && str(x.itemId) && ITEMS[x.itemId] && num(x.count, 0) > 0)
        .map((x) => ({ itemId: x.itemId, count: Math.floor(x.count) })),
      marks: num(raw.uncollected.marks, 0),
    };
  }
  return s;
}
