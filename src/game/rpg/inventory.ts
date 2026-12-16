/** Bag (40 slots, stacking) + equipment (melee, ranged, board, charm). */
import type { Rarity } from '../contracts';
import { ITEMS, itemDef, isGear, type EquipSlot, type IconKey, type ItemDef, type ItemKind } from '../data/items';
import { WINDGLASS_NEED } from '../data/journey';
import type { RpgCore } from './core';

export const BAG_CAPACITY = 40;
export const EQUIP_SLOTS: readonly EquipSlot[] = ['melee', 'ranged', 'board', 'charm'];

export interface InvSlotView {
  index: number;
  itemId: string;
  name: string;
  count: number;
  rarity: Rarity;
  kind: ItemKind;
  icon: IconKey;
  level: number;
  desc: string;
  sell: number;
  /** Gear the player could equip now. */
  equippable: boolean;
  /** Consumable usable now (ignores cooldown). */
  usable: boolean;
  /** Gear only: compared to the currently equipped item in that slot, by power / stat sum. */
  upgrade: boolean;
}

export interface ItemView {
  itemId: string;
  name: string;
  rarity: Rarity;
  icon: IconKey;
  level: number;
  desc: string;
  def: ItemDef;
}

export interface Result {
  ok: boolean;
  reason?: string;
}

export function itemView(id: string | null): ItemView | null {
  if (!id) return null;
  const d = ITEMS[id];
  if (!d) return null;
  return { itemId: id, name: d.name, rarity: d.rarity, icon: d.icon, level: d.level, desc: d.desc, def: d };
}

/** Crude gear score for upgrade arrows. */
export function gearScore(d: ItemDef): number {
  const s = d.stats;
  return (
    (s.power ?? 0) * (s.speed ?? 1) +
    (s.crit ?? 0) * 100 +
    (s.critMult ?? 0) * 40 +
    (s.knock ?? 0) * 20 +
    (s.defense ?? 0) +
    (s.maxHp ?? 0) / 3 +
    (s.boardSpeed ?? 0) * 50 +
    (s.boosts ?? 0) * 5 +
    (s.markFind ?? 0) * 30 +
    (s.regen ?? 0) * 20 +
    (s.stamina ?? 0) * 40 +
    (d.level * 0.5)
  );
}

export class Inventory {
  /** Increments on every change; list() is memoised against it. */
  version = 0;
  private cache: { v: number; list: InvSlotView[] } | null = null;

  constructor(private core: RpgCore) {}

  get capacity(): number {
    return BAG_CAPACITY;
  }
  get used(): number {
    return this.core.state.slots.length;
  }
  bump(): void {
    this.version++;
    this.cache = null;
  }

  /** Count in the bag. */
  count(itemId: string): number {
    let n = 0;
    for (const s of this.core.state.slots) if (s.itemId === itemId) n += s.count;
    return n;
  }
  /** Count in bag + equipped. */
  owned(itemId: string): number {
    let n = this.count(itemId);
    const eq = this.core.state.equipped;
    for (const k of EQUIP_SLOTS) if (eq[k] === itemId) n++;
    return n;
  }

  /** Keep Tam's five slivers through hand-in, including any picked up before meeting him. */
  private reserve(itemId: string): number {
    return itemId === 'windglass' && !this.core.isUnlocked('threaded_line') ? WINDGLASS_NEED : 0;
  }

  sellable(itemId: string): number {
    return Math.max(0, this.count(itemId) - this.reserve(itemId));
  }

  /** How many of `itemId` fit right now. */
  spaceFor(itemId: string): number {
    const d = itemDef(itemId);
    let room = 0;
    for (const s of this.core.state.slots) if (s.itemId === itemId) room += d.stack - s.count;
    room += Math.max(0, BAG_CAPACITY - this.used) * d.stack;
    return d.kind === 'quest' ? Number.MAX_SAFE_INTEGER : Math.max(0, room, this.reserve(itemId) - this.count(itemId));
  }

  /**
   * Add items. Quest items and reserved materials always fit. Anything else that does not fit is sold on
   * the spot (so nothing is ever silently lost). Returns how many went into the bag.
   */
  add(itemId: string, count = 1, opts: { equip?: boolean; silent?: boolean; required?: boolean } = {}): number {
    const d = itemDef(itemId);
    const slots = this.core.state.slots;
    const reserved = Math.max(0, this.reserve(itemId) - this.count(itemId));
    let left = count;
    for (const s of slots) {
      if (left <= 0) break;
      if (s.itemId !== itemId || s.count >= d.stack) continue;
      const n = Math.min(left, d.stack - s.count);
      s.count += n;
      left -= n;
    }
    while (left > 0) {
      const room = slots.length < BAG_CAPACITY || d.kind === 'quest' || opts.required ? left : reserved - (count - left);
      if (room <= 0) break;
      const n = Math.min(left, d.stack, room);
      slots.push({ itemId, count: n });
      left -= n;
    }
    const added = count - left;
    if (left > 0) {
      const marks = left * d.sell;
      this.core.addMarks(marks);
      this.core.toast(`Pack full: sold ${left}× ${d.name} for ${marks} marks.`, 'warn');
    }
    if (added > 0) {
      this.bump();
      this.core.markDirty();
      this.core.emit('itemAdded', { itemId, count: added, total: this.owned(itemId) });
      if (!opts.silent) this.core.toast(added > 1 ? `${d.name} ×${added}` : d.name, 'loot');
      if (isGear(d) && d.slot) {
        const cur = this.core.state.equipped[d.slot];
        if ((opts.equip || !cur) && d.level <= this.core.state.level) this.equip(itemId);
      }
    }
    return added;
  }

  /** Remove up to `count` from the bag. Returns removed count. */
  remove(itemId: string, count = 1): number {
    const slots = this.core.state.slots;
    let left = count;
    for (let i = slots.length - 1; i >= 0 && left > 0; i--) {
      const s = slots[i];
      if (s.itemId !== itemId) continue;
      const n = Math.min(left, s.count);
      s.count -= n;
      left -= n;
      if (s.count <= 0) slots.splice(i, 1);
    }
    const removed = count - left;
    if (removed > 0) {
      this.bump();
      this.core.markDirty();
      this.core.emit('itemRemoved', { itemId, count: removed, total: this.owned(itemId) });
      if (this.core.state.quickSlot === itemId && this.count(itemId) === 0) this.core.state.quickSlot = null;
    }
    return removed;
  }

  removeAt(index: number, count = 1): number {
    const s = this.core.state.slots[index];
    if (!s) return 0;
    const n = Math.min(count, s.count);
    s.count -= n;
    if (s.count <= 0) this.core.state.slots.splice(index, 1);
    this.bump();
    this.core.markDirty();
    this.core.emit('itemRemoved', { itemId: s.itemId, count: n, total: this.owned(s.itemId) });
    return n;
  }

  /** Equip by item id (first in bag) or bag slot index. */
  equip(ref: string | number): Result {
    const slots = this.core.state.slots;
    const idx = typeof ref === 'number' ? ref : slots.findIndex((s) => s.itemId === ref);
    const s = slots[idx];
    if (!s) return { ok: false, reason: 'Not in your pack.' };
    const d = itemDef(s.itemId);
    if (!isGear(d) || !d.slot) return { ok: false, reason: 'That cannot be equipped.' };
    if (d.level > this.core.state.level) return { ok: false, reason: `Requires level ${d.level}.` };
    const eq = this.core.state.equipped;
    const prev = eq[d.slot];
    // take it out of the bag
    s.count--;
    if (s.count <= 0) slots.splice(idx, 1);
    eq[d.slot] = d.id;
    if (prev) slots.push({ itemId: prev, count: 1 }); // swapping never needs extra room
    this.bump();
    this.core.markDirty();
    this.core.invalidateStats();
    this.core.emit('equipmentChanged', { slot: d.slot, itemId: d.id });
    return { ok: true };
  }

  unequip(slot: EquipSlot): Result {
    const eq = this.core.state.equipped;
    const id = eq[slot];
    if (!id) return { ok: false, reason: 'Nothing equipped.' };
    if (this.used >= BAG_CAPACITY) return { ok: false, reason: 'Your pack is full.' };
    eq[slot] = null;
    this.core.state.slots.push({ itemId: id, count: 1 });
    this.bump();
    this.core.markDirty();
    this.core.invalidateStats();
    this.core.emit('equipmentChanged', { slot, itemId: null });
    return { ok: true };
  }

  list(): InvSlotView[] {
    if (this.cache && this.cache.v === this.version) return this.cache.list;
    const lvl = this.core.state.level;
    const eq = this.core.state.equipped;
    const list = this.core.state.slots.map((s, index): InvSlotView => {
      const d = itemDef(s.itemId);
      const gear = isGear(d) && !!d.slot;
      const cur = gear && d.slot ? eq[d.slot] : null;
      return {
        index,
        itemId: s.itemId,
        name: d.name,
        count: s.count,
        rarity: d.rarity,
        kind: d.kind,
        icon: d.icon,
        level: d.level,
        desc: d.desc,
        sell: d.sell,
        equippable: gear && d.level <= lvl,
        usable: d.kind === 'consumable',
        upgrade: gear && (!cur || gearScore(d) > gearScore(itemDef(cur))),
      };
    });
    this.cache = { v: this.version, list };
    return list;
  }
}
