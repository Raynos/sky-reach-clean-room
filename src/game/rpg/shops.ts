/** Buying and selling. */
import type { Rarity } from '../contracts';
import { ITEMS, itemDef, type IconKey } from '../data/items';
import { BOARD_FITTINGS, OUTFITS } from '../data/journey';
import { SHOPS, type ShopDef, type ShopEntry } from '../data/shops';
import type { RpgCore } from './core';
import type { Happenings } from './happenings';
import type { Result } from './inventory';
import type { QuestEngine } from './quests';
import { BUYBACK_LIMIT } from './state';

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
  /** Units still held by the seller for a buyback row. */
  remaining?: number;
}

export interface ShopView {
  id: string;
  npc: string;
  title: string;
  open: boolean;
  items: ShopItemView[];
  buybacks: ShopItemView[];
}

/** Base fraction of item.sell paid by ordinary shops. */
export const SELL_MULT = 1;
const JUNK = ['goat_horn', 'gloom_dust', 'powder_pouch'];

export class Shops {
  constructor(private core: RpgCore, private quests: QuestEngine, private happenings: Happenings) {}

  isOpen(def: ShopDef): boolean {
    return !def.happening || this.happenings.isActive(def.happening);
  }

  private visible(e: ShopEntry): boolean {
    if (e.quest && !this.quests.isComplete(e.quest)) return false;
    if (e.flag && !(this.core.flag(e.flag) > 0)) return false;
    if (e.unlock && !this.core.isUnlocked(e.unlock)) return false;
    // preview stock up to 2 levels ahead
    if (e.minLevel && e.minLevel > this.core.state.level + 2) return false;
    return true;
  }

  price(def: ShopDef, e: ShopEntry): number {
    if (e.service === 'skiff' && this.core.flag('service:skiff')) return 0;
    if (e.service && (e.service.startsWith('fit_') || e.service.startsWith('outfit_')) && this.core.flag(`service:${e.service}`)) return 0;
    if (e.price !== undefined) return e.price;
    return Math.round(itemDef(e.item!).buy * (def.priceMult ?? 1));
  }

  private stockFlag(def: ShopDef, e: ShopEntry): string {
    return `stock:${def.id}:${e.item ?? e.service}`;
  }

  private locked(def: ShopDef, e: ShopEntry): string | null {
    if (e.minLevel && e.minLevel > this.core.state.level) return `Stocked at level ${e.minLevel}`;
    if (e.once && this.core.flag(this.stockFlag(def, e))) return e.service ? 'Commission finished' : 'Sold out';
    if (e.once && e.item && this.core.inventory.owned(e.item)) return 'Already owned';
    if (e.material && !this.core.inventory.owned(e.material)) return `Bring ${itemDef(e.material).name}`;
    return null;
  }

  view(shopId: string): ShopView | null {
    const def = SHOPS[shopId];
    if (!def) return null;
    const marks = this.core.state.marks;
    const items: ShopItemView[] = [];
    for (const e of def.entries) {
      if (!this.visible(e)) continue;
      const price = this.price(def, e);
      const locked = this.locked(def, e);
      if (e.service) {
        items.push({
          id: `service:${e.service}`, itemId: null, name: e.label ?? e.service, desc: e.description ?? '', rarity: 'common',
          icon: 'board', level: 1, price, canAfford: marks >= price, locked, owned: this.core.flag(`service:${e.service}`),
        });
      } else if (e.item) {
        const d = itemDef(e.item);
        items.push({
          id: d.id, itemId: d.id, name: d.name, desc: d.desc, rarity: d.rarity, icon: d.icon, level: d.level,
          price, canAfford: marks >= price, locked, owned: this.core.inventory.owned(d.id),
        });
      }
    }
    const buybacks = this.core.state.sales.filter((sale) => sale.shopId === shopId).slice().reverse().map((sale) => {
      const d = itemDef(sale.itemId);
      return {
        id: `buyback:${sale.serial}`, itemId: d.id, name: d.name, desc: d.desc, rarity: d.rarity,
        icon: d.icon, level: d.level, price: sale.unit, canAfford: marks >= sale.unit, locked: null,
        owned: this.core.inventory.owned(d.id), remaining: sale.count,
      };
    });
    return { id: def.id, npc: def.npc, title: def.title, open: this.isOpen(def), items, buybacks };
  }

  buy(shopId: string, id: string, count = 1): Result {
    const def = SHOPS[shopId];
    if (!def) return { ok: false, reason: 'No such shop.' };
    if (!this.isOpen(def)) return { ok: false, reason: 'The shop is closed.' };
    if (!Number.isSafeInteger(count) || count < 1) return { ok: false, reason: 'Choose how many to buy.' };
    if (id.startsWith('buyback:')) return this.buyBack(shopId, Number(id.slice(8)), count);
    const service = id.startsWith('service:') ? id.slice(8) : null;
    const e = def.entries.find((x) => (service ? x.service === service : x.item === id));
    if (!e || !this.visible(e)) return { ok: false, reason: 'Not for sale.' };
    const locked = this.locked(def, e);
    if (locked) return { ok: false, reason: locked };
    if (service || e.once) count = 1;
    const total = this.price(def, e) * count;
    if (this.core.state.marks < total) return { ok: false, reason: 'Not enough marks.' };
    if (service) {
      if (e.material && this.core.inventory.remove(e.material, 1) !== 1) return { ok: false, reason: `Bring ${itemDef(e.material).name}` };
      this.core.addMarks(-total);
      const fitting = BOARD_FITTINGS.findIndex((name) => service === `fit_${name}`);
      if (fitting >= 0 || service === 'fit_stock') this.core.setFlag('board_fitting', fitting + 1);
      const outfit = OUTFITS.findIndex((name) => service === `outfit_${name}`);
      if (outfit >= 0) this.core.setFlag('outfit', outfit);
      if (fitting >= 0 || outfit >= 0 || service === 'skiff' || e.once) this.core.setFlag(`service:${service}`);
      if (e.once) this.core.setFlag(this.stockFlag(def, e));
      this.core.emit('serviceBought', { service, shopId });
      return { ok: true };
    }
    if (this.core.inventory.spaceFor(id) < count) return { ok: false, reason: 'Your pack is full.' };
    this.core.addMarks(-total);
    this.core.inventory.add(id, count, { silent: true });
    if (e.once) this.core.setFlag(this.stockFlag(def, e));
    return { ok: true };
  }

  private buyBack(shopId: string, serial: number, count: number): Result {
    const sales = this.core.state.sales;
    const at = sales.findIndex((sale) => sale.serial === serial && sale.shopId === shopId);
    if (at < 0 || count > sales[at].count) return { ok: false, reason: 'The shop no longer has that sale.' };
    const sale = sales[at];
    const total = sale.unit * count;
    if (this.core.state.marks < total) return { ok: false, reason: 'Not enough marks.' };
    if (this.core.inventory.spaceFor(sale.itemId) < count) return { ok: false, reason: 'Your pack is full.' };
    sale.count -= count;
    if (sale.count === 0) sales.splice(at, 1);
    this.core.addMarks(-total);
    this.core.inventory.add(sale.itemId, count, { silent: true });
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
    if (shopId && (!SHOPS[shopId] || !this.isOpen(SHOPS[shopId]))) return { ok: false, reason: 'The shop is closed.' };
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
    if (shopId) {
      const state = this.core.state;
      state.sales.push({ serial: state.nextSale++, shopId, itemId, count: n, unit });
      if (state.sales.length > BUYBACK_LIMIT) state.sales.shift();
    }
    return { ok: true };
  }

  sellJunk(shopId: string): Result {
    const def = SHOPS[shopId];
    if (!def || !this.isOpen(def)) return { ok: false, reason: 'The shop is closed.' };
    let sold = false;
    for (const itemId of JUNK) {
      const count = this.core.inventory.sellable(itemId);
      if (count) sold = this.sell(itemId, count, shopId).ok || sold;
    }
    return sold ? { ok: true } : { ok: false, reason: 'Your pack has no junk.' };
  }
}
