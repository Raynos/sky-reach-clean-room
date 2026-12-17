/** Versioned JSON save in localStorage (or any Storage-like object). See docs/SAVES.md. */
import { ITEMS } from '../data/items';
import { QUESTS } from '../data/quests';
import { ALL_CROWN_LOCKS } from '../data/crown';
import { HEIGHTS_SHRINES, SIDE_ENDINGS } from '../data/journey';
import { SHOPS } from '../data/shops';
import { levelForXp } from './progression';
import { readQuest, writeQuest } from './questSave';
import { BUYBACK_LIMIT, newState, SAVE_VERSION, type RpgState } from './state';

/** Stable keys let existing builds inspect the versions before writing. */
export const SAVE_KEY = 'skyreach.save.v2';
/** The director's save (its world stamp, zones and shrine), written beside this one (game/director). */
export const DIRECTOR_KEY = 'skyreach.director.v2';
export const DIRECTOR_VERSION = 3;
const TRANSACTION_KEY = 'skyreach.save.transaction';

export interface JourneySnapshot {
  roads?: unknown;
  voyage?: unknown;
}

export interface DirectorSave {
  v: typeof DIRECTOR_VERSION;
  world: string;
  savedAt: number;
  discovered: string[];
  cleared: string[];
  at: string | null;
  journey?: JourneySnapshot;
}

interface SavePair<T extends string | null = string | null> {
  rpg: T;
  director: T;
}

/**
 * A newer build wrote one of this room's saves: a higher version under either key. All nine rooms,
 * and every build of each, share one origin, and an older build cached in a tab must never eat a
 * newer save: it is left alone, not loaded, not removed (by a load, a reset or New game), never
 * written over, and Continue does not offer it (docs/SAVES.md). An older version is dropped.
 */
export function newerSave(storage: StorageLike): boolean {
  return newerUnder(storage, SAVE_KEY, SAVE_VERSION) || newerUnder(storage, DIRECTOR_KEY, DIRECTOR_VERSION) ||
    newerUnder(storage, TRANSACTION_KEY, SAVE_VERSION);
}

export function parseDirectorSave(raw: string | null): DirectorSave | null {
  if (!raw) return null;
  let d: Partial<Omit<DirectorSave, 'v'>> & { v?: number };
  try {
    d = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!d || typeof d !== 'object' || (d.v !== 2 && d.v !== DIRECTOR_VERSION)) return null;
  const strings = (value: unknown) => Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];
  const journey = d.v === DIRECTOR_VERSION && d.journey && typeof d.journey === 'object'
    ? { roads: d.journey.roads, voyage: d.journey.voyage } : undefined;
  return {
    v: DIRECTOR_VERSION,
    world: typeof d.world === 'string' ? d.world : '',
    savedAt: typeof d.savedAt === 'number' && Number.isFinite(d.savedAt) ? d.savedAt : 0,
    discovered: strings(d.discovered),
    cleared: strings(d.cleared),
    at: typeof d.at === 'string' ? d.at : null,
    journey,
  };
}

/** A complete journal is authoritative if a write was interrupted between the two keys. */
export function readSavePair(storage: StorageLike): SavePair {
  if (newerSave(storage)) return { rpg: null, director: null };
  try {
    const pending = storage.getItem(TRANSACTION_KEY);
    if (pending) {
      const { rpg, director, v } = JSON.parse(pending) as Partial<SavePair<string>> & { v?: number };
      if (v === SAVE_VERSION && typeof rpg === 'string' && typeof director === 'string' &&
          deserialize(rpg) && parseDirectorSave(director)) return { rpg, director };
    }
  } catch {
    // A malformed or unavailable journal leaves the previous pair in place.
  }
  try {
    return { rpg: storage.getItem(SAVE_KEY), director: storage.getItem(DIRECTOR_KEY) };
  } catch {
    return { rpg: null, director: null };
  }
}

export function writeSavePair(storage: StorageLike, rpg: string, director: DirectorSave): boolean {
  if (newerSave(storage)) return false;
  try {
    const rawDirector = JSON.stringify(director);
    if (!deserialize(rpg) || !parseDirectorSave(rawDirector)) return false;
    storage.setItem(TRANSACTION_KEY, JSON.stringify({ v: SAVE_VERSION, rpg, director: rawDirector }));
    storage.setItem(SAVE_KEY, rpg);
    storage.setItem(DIRECTOR_KEY, rawDirector);
    storage.removeItem(TRANSACTION_KEY);
  } catch {
    return false;
  }
  return true;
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
const fallbackStorage = memoryStorage();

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
  return fallbackStorage;
}

export function serialize(state: RpgState): string {
  const quests = { ...state.quests, active: state.quests.active.map(writeQuest).filter((q) => q !== null) };
  return JSON.stringify({ ...state, quests, v: SAVE_VERSION, savedAt: Date.now() });
}

/** Parse and sanitise a save. Returns null when it is unusable. */
export function deserialize(json: string | null): RpgState | null {
  if (!json) return null;
  let raw: Partial<RpgState>;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object' || (raw.v !== 2 && raw.v !== SAVE_VERSION)) return null;
  const s = newState();
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const str = (v: unknown): v is string => typeof v === 'string';
  s.xp = Math.max(0, num(raw.xp, 0));
  s.level = levelForXp(s.xp);
  s.marks = Math.max(0, Math.floor(num(raw.marks, s.marks)));
  const seenSales = new Set<number>();
  for (const sale of Array.isArray(raw.sales) ? raw.sales.slice(-BUYBACK_LIMIT) : []) {
    if (!sale || !Number.isSafeInteger(sale.serial) || sale.serial < 1 || seenSales.has(sale.serial) ||
        !Object.hasOwn(ITEMS, sale.itemId) || !Object.hasOwn(SHOPS, sale.shopId) || !ITEMS[sale.itemId].sell ||
        !Number.isSafeInteger(sale.count) || sale.count < 1 || !Number.isSafeInteger(sale.unit) || sale.unit < 1) continue;
    s.sales.push({ serial: sale.serial, shopId: sale.shopId, itemId: sale.itemId, count: sale.count, unit: sale.unit });
    seenSales.add(sale.serial);
  }
  s.nextSale = Math.max(1, Math.floor(num(raw.nextSale, 1)), ...s.sales.map((sale) => sale.serial + 1));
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
    const completed = Array.isArray(raw.quests.completed) ? raw.quests.completed : [];
    s.quests.completed = [...new Set(completed.filter((id) => str(id) && Object.hasOwn(QUESTS, id)))];
    const seen = new Set(s.quests.completed);
    for (const entry of Array.isArray(raw.quests.active) ? raw.quests.active : []) {
      const q = readQuest(entry, raw.v);
      if (!q || seen.has(q.id)) continue;
      s.quests.active.push(q);
      seen.add(q.id);
    }
    const tracked = raw.quests.tracked;
    s.quests.tracked = tracked === null ? null : s.quests.active.some((q) => q.id === tracked)
      ? tracked : (s.quests.active.find((q) => QUESTS[q.id].kind === 'main')?.id ?? s.quests.active[0]?.id ?? null);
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
    const tracked = raw.bounties.tracked;
    s.bounties.tracked = str(tracked) && s.bounties.board.some((b) => b.id === tracked && b.accepted) ? tracked : null;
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
  if (raw.v === 2) {
    migrateOpening(s, raw.quests?.active);
    migrateVoyage(s, raw.quests?.active);
  }
  for (const id of s.quests.completed) if (SIDE_ENDINGS[id]) s.flags[SIDE_ENDINGS[id]] = 1;
  if (s.quests.completed.includes('mq01')) s.flags.opening_maren_met = 1;
  reconcileCrown(s, raw.v === 2 ? raw.quests?.active : undefined);
  return s;
}

function reconcileCrown(state: RpgState, legacyActive: RpgState['quests']['active'] | undefined): void {
  const { flags, quests } = state;
  const legacy = Array.isArray(legacyActive) ? legacyActive.find((q) => q?.id === 'mq10' && q.step === 2) : undefined;
  const count = Math.max(flags.zephra_lock ?? 0, Number(legacy?.progress?.[1]) || 0);
  if (quests.completed.includes('mq10')) flags['boss_defeated:vane'] = 1;
  if (flags['boss_defeated:vane'] || flags.zephra_freed || count >= 3) {
    flags.crown_locks = ALL_CROWN_LOCKS;
    flags.zephra_freed = 1;
    flags.crown_phase = 3;
  } else if (count > 0 && !flags.crown_locks) {
    flags.crown_locks = (1 << Math.min(2, Math.floor(count))) - 1;
    flags.crown_phase = 2;
  }
  const mask = (flags.crown_locks ?? 0) & ALL_CROWN_LOCKS;
  if (mask) flags.zephra_lock = (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
  if (mask === ALL_CROWN_LOCKS) flags.zephra_freed = 1;
  if (flags['boss_defeated:vane']) {
    const active = quests.active.find((q) => q.id === 'mq10' && QUESTS.mq10.steps[q.step]?.id === 'vane');
    if (active) {
      const kill = QUESTS.mq10.steps[active.step].objectives.findIndex((o) => o.type === 'kill' && o.defIds?.includes('boss_vane'));
      if (kill >= 0) active.progress[kill] = 1;
    }
  }
}

function migrateOpening(state: RpgState, active: RpgState['quests']['active'] | undefined): void {
  const opening = Array.isArray(active) ? active.find((q) => q?.id === 'mq01') : undefined;
  const openedTown = state.quests.completed.includes('mq01') || (opening?.step ?? 0) >= 3;
  // Any credited road ram counts. A completed crossing keeps its reach credit.
  if (openedTown || (opening?.step ?? 0) >= 2 || (opening?.step === 1 && (opening.progress?.[0] ?? 0) > 0)) {
    state.flags.starter_ram = 1;
  }
  if (openedTown) state.flags.opening_kitewick = 1;
  const fitted = state.unlocks.includes('board') || state.quests.completed.includes('mq02');
  if (fitted) {
    state.unlocks.push('threaded_line');
    state.flags.board_patch = 1;
  }
  if (state.quests.completed.includes('mq02')) {
    state.flags.first_road_drawn = 1;
    state.flags.first_road_passenger = 1;
  }
}

function migrateVoyage(state: RpgState, active: RpgState['quests']['active'] | undefined): void {
  const { flags, quests, unlocks } = state;
  const prior = (id: string) => Array.isArray(active) ? active.find((q) => q?.id === id) : undefined;
  const done = (id: string) => quests.completed.includes(id);
  const root = prior('mq05');
  for (let i = 0; i < 3; i++) {
    const id = `rootvault_g${i + 1}`;
    if (done('mq05') || flags[id] || (root?.step ?? -1) > 2 || (root?.step === 2 && root.progress?.[i] > 0)) {
      flags[id] = 1;
      flags[`rootvault_air_${i + 1}`] = 1;
    }
  }
  if (done('mq05')) flags.rootvault_lift_open = 1;
  if (done('mq07') || unlocks.includes('cinder_gull')) {
    flags.kitewick_launch_ready = 1;
    flags.kitewick_launched = 1;
  }
  const heights = prior('mq08');
  const passedShrines = done('mq08') || flags.stormwall_thinned || unlocks.includes('cinder_gull') || (heights?.step ?? -1) > 2;
  let rank = 0;
  for (let i = 0; i < HEIGHTS_SHRINES.length; i++) {
    const shrine = HEIGHTS_SHRINES[i];
    if (passedShrines || (heights?.step === 2 && heights.progress?.[i] > 0)) {
      flags[`shrine_order:${shrine}`] = ++rank;
      flags[`shrine_${shrine}_ready`] = 1;
    }
  }
  if (passedShrines) {
    flags.heights_shrines_lit = 1;
    flags.kitewick_broadside = 1;
  }
  const gull = prior('mq09');
  if (done('mq09') || (gull?.step ?? -1) > 0 || flags.gull_rigging) flags.gull_yard = 1;
  if (done('mq09') || (gull?.step ?? -1) > 3 || flags['boss_defeated:grask']) flags.gull_louvers = 1;
  if (done('mq10')) {
    flags.kitewick_home = 1;
    flags.oda_ride_ready = 1;
    flags.oda_last_ride = 1;
    state.lastShrine = 'westgate';
  }
}
