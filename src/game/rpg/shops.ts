/** Buying and selling. */
import type { Rarity } from '../contracts';
import { ITEMS, itemDef, type IconKey } from '../data/items';
import { SHOPS, type ShopDef, type ShopEntry } from '../data/shops';
import type { RpgCore } from './core';
import type { Happenings } from './happenings';
import type { Result } from './inventory';
import type { QuestEngine } from './quests';

export interface ShopItemView {
  /** Item id or `service:<id>`. */
  id: string;
  itemId: string | null;
  name: string;
  desc: string;
  rarity: Rarity;
  icon: IconKey;
  level: number;
  price: number;
  canAfford: boolean;
  /** Visible but not yet purchasable. */
  locked: string | null;
  owned: number;
}

export interface ShopView {
  id: string;
  npc: string;
  title: string;
  open: boolean;
  items: ShopItemView[];
}

/** Base fraction of item.sell paid by ordinary shops. */
export const SELL_MULT = 1;

export class Shops {
  constructor(private core: RpgCore, private quests: QuestEngine, private happenings: Happenings) {}

  isOpen(def: ShopDef): boolean {
    return !def.happening || this.happenings.isActive(def.happening);
  }

  private visible(e: ShopEntry): boolean {
    if (e.quest && !this.quests.isComplete(e.quest)) return false;
    if (e.flag && !(this.core.flag(e.flag) > 0)) return false;
    // preview stock up to 2 levels ahead
    if (e.minLevel && e.minLevel > this.core.state.level + 2) return false;
    return true;
  }

  price(def: ShopDef, e: ShopEntry): number {
    if (e.price !== undefined) return e.price;
    return Math.round(itemDef(e.item!).buy * (def.priceMult ?? 1));
  }

  view(shopId: string): ShopView | null {
    const def = SHOPS[shopId];
    if (!def) return null;
    const lvl = this.core.state.level;
    const marks = this.core.state.marks;
    const items: ShopItemView[] = [];
    for (const e of def.entries) {
      if (!this.visible(e)) continue;
      const price = this.price(def, e);
      const locked = e.minLevel && e.minLevel > lvl ? `Stocked at level ${e.minLevel}` : null;
      if (e.service) {
        items.push({
          id: `service:${e.service}`, itemId: null, name: e.label ?? e.service, desc: e.label ?? '', rarity: 'common',
          icon: 'board', level: 1, price, canAfford: marks >= price, locked, owned: 0,
        });
      } else if (e.item) {
        const d = itemDef(e.item);
        items.push({
          id: d.id, itemId: d.id, name: d.name, desc: d.desc, rarity: d.rarity, icon: d.icon, level: d.level,
          price, canAfford: marks >= price, locked, owned: this.core.inventory.owned(d.id),
        });
      }
    }
    return { id: def.id, npc: def.npc, title: def.title, open: this.isOpen(def), items };
  }

  buy(shopId: string, id: string, count = 1): Result {
    const def = SHOPS[shopId];
    if (!def) return { ok: false, reason: 'No such shop.' };
    if (!this.isOpen(def)) return { ok: false, reason: 'The shop is closed.' };
    const service = id.startsWith('service:') ? id.slice(8) : null;
    const e = def.entries.find((x) => (service ? x.service === service : x.item === id));
    if (!e || !this.visible(e)) return { ok: false, reason: 'Not for sale.' };
    if (e.minLevel && e.minLevel > this.core.state.level) return { ok: false, reason: `Stocked at level ${e.minLevel}.` };
    count = Math.max(1, Math.floor(count));
    const total = this.price(def, e) * count;
    if (this.core.state.marks < total) return { ok: false, reason: 'Not enough marks.' };
    if (service) {
      this.core.addMarks(-total);
      this.core.emit('serviceBought', { service, shopId });
      return { ok: true };
    }
    if (this.core.inventory.spaceFor(id) < count) return { ok: false, reason: 'Your pack is full.' };
    this.core.addMarks(-total);
    this.core.inventory.add(id, count, { silent: true });
    return { ok: true };
  }

  /** Marks paid per unit of `itemId` at `shopId` (default: an ordinary shop). */
  sellPrice(itemId: string, shopId?: string): number {
    const d = ITEMS[itemId];
    if (!d || d.sell <= 0 || d.kind === 'quest') return 0;
    const def = shopId ? SHOPS[shopId] : undefined;
    const bonus = def?.sellBonus && def.sellBonus.kinds.includes(d.kind) ? def.sellBonus.mult : 1;
    return Math.max(1, Math.round(d.sell * SELL_MULT * bonus));
  }

  /** Sell from the bag by item id or bag slot index. */
  sell(ref: string | number, count = 1, shopId?: string): Result {
    const slots = this.core.state.slots;
    const itemId = typeof ref === 'number' ? slots[ref]?.itemId : ref;
    if (!itemId) return { ok: false, reason: 'Nothing there.' };
    const unit = this.sellPrice(itemId, shopId);
    if (unit <= 0) return { ok: false, reason: 'Nobody would buy that.' };
    if (!Number.isFinite(count) || count < 1) return { ok: false, reason: 'Choose how many to sell.' };
    count = Math.floor(count);
    if (count > this.core.inventory.sellable(itemId) && this.core.inventory.count(itemId) >= count) {
      return { ok: false, reason: 'You set those aside for Tam.' };
    }
    count = Math.min(count, this.core.inventory.sellable(itemId));
    const n = typeof ref === 'number'
      ? this.core.inventory.removeAt(ref, count)
      : this.core.inventory.remove(itemId, count);
    if (n <= 0) return { ok: false, reason: 'You have none.' };
    this.core.addMarks(unit * n);
    return { ok: true };
  }
}
