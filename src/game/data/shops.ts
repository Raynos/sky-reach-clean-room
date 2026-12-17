/** Shops. Stock lines unlock by player level, completed quests and flags. */
import type { ItemKind } from './items';

export interface ShopEntry {
  /** Item sold (price = item.buy × shop.priceMult unless `price`). */
  item?: string;
  /** Or a service the world acts on (bought → `serviceBought` event). */
  service?: string;
  label?: string;
  description?: string;
  price?: number;
  minLevel?: number;
  /** Quest that must be completed. */
  quest?: string;
  flag?: string;
  unlock?: string;
  /** At most one purchase per journey. */
  once?: boolean;
  material?: string;
}

export interface ShopDef {
  id: string;
  npc: string;
  title: string;
  entries: ShopEntry[];
  priceMult?: number;
  /** Pays more for these item kinds when the player sells here. */
  sellBonus?: { kinds: ItemKind[]; mult: number };
  /** Only open while this happening runs. */
  happening?: string;
}

export const SHOPS: Readonly<Record<string, ShopDef>> = {
  ilse: {
    id: 'ilse', npc: 'ilse', title: 'Fennick Fans',
    entries: [
      { item: 'fan_paper' },
      { item: 'glaive_pruning' },
      { item: 'glaive_drift', minLevel: 3 },
      { item: 'fan_hornrib', minLevel: 4, quest: 'mq04' },
      { item: 'fan_lantern', minLevel: 5 },
      { item: 'glaive_lamplighter', minLevel: 5 },
      { item: 'fan_mossleaf', minLevel: 6, quest: 'mq05' },
      { item: 'glaive_gloamreed', minLevel: 7 },
      { item: 'fan_storm', minLevel: 8 },
      { item: 'glaive_heights', minLevel: 9, quest: 'mq08' },
      { item: 'fan_heights', minLevel: 11, quest: 'mq09' },
      { service: 'cloth_commission', label: 'Commission a village sail patch', description: 'Ilse sets the balloon’s salvage weave into the market sail.',
        price: 40, material: 'gale_weave', flag: 'ferry_weave_stock', once: true },
      { service: 'outfit_courier', label: 'Courier’s Flight Coat', description: 'Brisa’s cut, with a mail loop and short sleeves.', price: 50, quest: 'mq04' },
      { service: 'outfit_warden', label: 'Warden’s Evening Coat', description: 'A heavier riding coat, stitched at the Heights.', price: 100, quest: 'mq08' },
      { service: 'outfit_road', label: 'Road Warden’s Kit', price: 0 },
    ],
  },
  tam: {
    id: 'tam', npc: 'tam', title: 'Barrow\'s Boards',
    entries: [
      { service: 'fit_quick_turn', label: 'Quick-turn Fitting', description: 'Pivots more tightly at low speed and turns more sharply in flight.', price: 24, quest: 'mq01' },
      { service: 'fit_long_glide', label: 'Long-glide Fitting', description: 'Loses height more slowly in a free glide. Gives you more room to reach the next landing.', price: 32, quest: 'mq01' },
      { service: 'fit_stock', label: 'Stock Fitting', description: 'Put the board back to its original handling for free. Tam keeps your other fittings ready.', price: 0, quest: 'mq01' },
      { item: 'board_swift', minLevel: 4, quest: 'mq02' },
      { item: 'board_kite', minLevel: 7, quest: 'mq06' },
      { item: 'board_gale', minLevel: 9, quest: 'mq07' },
    ],
  },
  corwin: {
    id: 'corwin', npc: 'corwin', title: 'Kitewick Sky Dock',
    entries: [
      { service: 'skiff', label: 'Kestrel · Windskiff charter', price: 15, quest: 'mq02',
        description: 'Take the helm at the east pier. Corwin opens the racing fans on this boat and keeps her ready for you. Pay once. Launch here again for free.' },
      { item: 'xbow_reed', quest: 'mq04' },
      { item: 'xbow_dock', minLevel: 5, quest: 'mq04' },
      { item: 'pistol_spark', minLevel: 6, quest: 'mq05' },
      { item: 'xbow_thunder', minLevel: 8, quest: 'mq07' },
    ],
  },
  ora: {
    id: 'ora', npc: 'ora', title: 'Pell\'s General Goods',
    entries: [
      { item: 'tonic_minor' },
      { item: 'gustberry' },
      { item: 'charm_acorn' },
      { item: 'tonic', minLevel: 4 },
      { item: 'charm_bell', minLevel: 7, quest: 'sq_chimes', price: 96, once: true },
      { item: 'tonic_major', minLevel: 8 },
    ],
  },
  quill: {
    id: 'quill', npc: 'jory', title: 'The Hollow Exchange',
    priceMult: 1.15,
    sellBonus: { kinds: ['material'], mult: 1.5 },
    entries: [
      { item: 'charm_compass' },
      { item: 'charm_gloomdust', minLevel: 6 },
      { item: 'charm_rope', minLevel: 7 },
      { item: 'pistol_spark', minLevel: 6 },
      { item: 'charm_mossback', minLevel: 9, flag: 'quill_friend' },
      { item: 'pistol_deadeye', minLevel: 9, flag: 'quill_friend' },
    ],
  },
  balloon: {
    id: 'balloon', npc: 'bartleby', title: 'Gusset\'s Flying Emporium', happening: 'merchant_balloon',
    priceMult: 1.3,
    entries: [
      { item: 'gustberry', price: 8 },
      { item: 'tonic_minor', price: 12 },
      { item: 'tonic', price: 24 },
      { item: 'charm_basket_clasp', minLevel: 2, price: 28, once: true },
      { item: 'gale_weave', price: 20, flag: 'ferry_weave_stock', once: true },
      { item: 'tonic_major' },
      { item: 'board_kite', minLevel: 6 },
      { item: 'fan_moonmoth', minLevel: 8 },
      { item: 'hawk_silkwing', minLevel: 8 },
      { item: 'charm_mossback', minLevel: 8 },
      { item: 'maul_thunder', minLevel: 10 },
      { item: 'xbow_galebreaker', minLevel: 10 },
    ],
  },
};
