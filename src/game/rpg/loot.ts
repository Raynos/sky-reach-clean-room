/** Loot rolls (pure) and pending-drop bookkeeping. */
import { Vector3 } from 'three';
import type { EnemyKind, Rank, Rarity } from '../contracts';
import { ITEM_LIST, ITEMS, RARITY_ORDER } from '../data/items';
import {
  baseMarks, CACHE_MATERIALS, CACHE_RULE, GEAR_WINDOW, KIND_DROPS, NO_RANDOM_GEAR, RANK_RULES, RARE_DROPS,
  SIGNATURE_DROPS, tonicForLevel, type DropEntry, type RankRule,
} from '../data/loot';
import type { RpgCore, Rng } from './core';
import type { LootEntry } from './events';

export const AUTO_COLLECT_SECONDS = 20;

export interface KillInfo {
  defId: string;
  kind: EnemyKind;
  rank: Rank;
  level: number;
}

export interface RollCtx {
  rng: Rng;
  markFind?: number;
  /** True if an active quest still wants this quest-gated item. */
  questWants?: (itemId: string) => boolean;
}

export interface LootRoll {
  drops: LootEntry[];
  marks: number;
}

function randInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickWeighted<T extends string>(rng: Rng, weights: Partial<Record<T, number>>): T {
  let total = 0;
  for (const k in weights) total += weights[k] ?? 0;
  let r = rng() * total;
  let last: T | null = null;
  for (const k in weights) {
    last = k;
    r -= weights[k] ?? 0;
    if (r < 0) return k;
  }
  return last as T;
}

/** Random gear item of a rolled rarity near `level`. */
export function rollGear(level: number, rule: RankRule, rng: Rng): string | null {
  const want = pickWeighted<Rarity>(rng, rule.rarity);
  const lo = level - GEAR_WINDOW.below;
  const hi = level + GEAR_WINDOW.above;
  const droppable = ITEM_LIST.filter(
    (d) => (d.kind === 'weapon' || d.kind === 'charm') && !d.noDrop && d.level >= lo && d.level <= hi,
  );
  // try the rolled rarity, then step down, then up
  const order = [want, ...RARITY_ORDER.slice(0, RARITY_ORDER.indexOf(want)).reverse(), ...RARITY_ORDER.slice(RARITY_ORDER.indexOf(want) + 1)];
  for (const r of order) {
    const pool = droppable.filter((d) => d.rarity === r);
    if (pool.length) return pool[Math.floor(rng() * pool.length)].id;
  }
  return null;
}

function rollEntries(entries: DropEntry[] | undefined, boost: number, extra: number, ctx: RollCtx, out: Map<string, number>): void {
  if (!entries) return;
  for (const e of entries) {
    if (e.quest && !(ctx.questWants?.(e.item) ?? false)) continue;
    const gear = ITEMS[e.item]?.stack === 1;
    const chance = Math.min(1, e.chance * (e.quest || gear ? 1 : boost));
    if (ctx.rng() >= chance) continue;
    const n = randInt(ctx.rng, e.min ?? 1, e.max ?? 1) + (gear || e.quest ? 0 : extra);
    out.set(e.item, (out.get(e.item) ?? 0) + n);
  }
}

/** Highest rarity among the drops, or null for a marks-only drop. */
export function bestRarity(drops: readonly LootEntry[]): Rarity | null {
  let best = -1;
  for (const d of drops) best = Math.max(best, RARITY_ORDER.indexOf(d.rarity));
  return best >= 0 ? RARITY_ORDER[best] : null;
}

function finish(out: Map<string, number>): LootEntry[] {
  const drops: LootEntry[] = [];
  for (const [itemId, count] of out) drops.push({ itemId, count, rarity: ITEMS[itemId].rarity });
  return drops;
}

export function rollLoot(k: KillInfo, ctx: RollCtx): LootRoll {
  const rule = RANK_RULES[k.rank];
  const rng = ctx.rng;
  const out = new Map<string, number>();
  const isRare = k.defId.endsWith('_rare');
  rollEntries(KIND_DROPS[k.kind], rule.materialBoost, isRare ? 1 : 0, ctx, out);
  if (isRare) rollEntries(RARE_DROPS[k.defId], 1, 0, ctx, out);
  rollEntries(SIGNATURE_DROPS[k.defId], 1, 0, ctx, out);
  if (!NO_RANDOM_GEAR.has(k.defId)) {
    for (let i = 0; i < rule.gearRolls; i++) {
      if (rng() >= rule.gearChance) continue;
      const g = rollGear(k.level, rule, rng);
      if (g) out.set(g, (out.get(g) ?? 0) + 1);
    }
  }
  if (rng() < rule.tonicChance) {
    const t = tonicForLevel(k.level);
    out.set(t, (out.get(t) ?? 0) + 1);
  }
  if (rng() < rule.berryChance) out.set('gustberry', (out.get('gustberry') ?? 0) + 1);
  const marks = Math.max(1, Math.round(baseMarks(k.level) * rule.marks * (0.7 + 0.6 * rng()) * (1 + (ctx.markFind ?? 0))));
  return { drops: finish(out), marks };
}

/** A treasure cache at the player's level. */
export function rollCache(level: number, ctx: RollCtx): LootRoll {
  const rng = ctx.rng;
  const out = new Map<string, number>();
  const nMat = 1 + Math.floor(rng() * 2);
  for (let i = 0; i < nMat; i++) {
    const pool = CACHE_MATERIALS.filter((m) => ITEMS[m].level <= level + 1);
    const m = pool[Math.floor(rng() * pool.length)];
    out.set(m, (out.get(m) ?? 0) + randInt(rng, 1, 3));
  }
  if (rng() < CACHE_RULE.gearChance) {
    const g = rollGear(level, CACHE_RULE, rng);
    if (g) out.set(g, 1);
  }
  if (rng() < CACHE_RULE.tonicChance) out.set(tonicForLevel(level), 1 + Math.floor(rng() * 2));
  if (rng() < CACHE_RULE.berryChance) out.set('gustberry', 1 + Math.floor(rng() * 2));
  const marks = Math.round(baseMarks(level) * CACHE_RULE.marks * (0.8 + 0.4 * rng()) * (1 + (ctx.markFind ?? 0)));
  return { drops: finish(out), marks };
}

interface PendingDrop {
  drops: LootEntry[];
  marks: number;
  age: number;
}

export class LootManager {
  private pending = new Map<number, PendingDrop>();
  private nextId = 1;

  constructor(private core: RpgCore) {}

  /** Register a drop and announce it. Returns the drop id. */
  spawn(pos: Vector3, roll: LootRoll): number {
    const dropId = this.nextId++;
    this.pending.set(dropId, { drops: roll.drops, marks: roll.marks, age: 0 });
    this.core.markDirty();
    this.core.emit('lootDropped', { dropId, pos: pos.clone(), drops: roll.drops, marks: roll.marks });
    return dropId;
  }

  /** Grant a pending drop. Returns false if it was already collected. */
  collect(dropId: number, auto = false): boolean {
    const p = this.pending.get(dropId);
    if (!p) return false;
    this.pending.delete(dropId);
    this.grant(p.drops, p.marks);
    this.core.emit('lootCollected', { dropId, auto, rarity: bestRarity(p.drops), marks: p.marks });
    return true;
  }

  grant(drops: { itemId: string; count: number }[], marks: number): void {
    if (marks > 0) this.core.addMarks(marks);
    for (const d of drops) {
      const item = ITEMS[d.itemId];
      const signature = !!item.slot && item.noDrop && !this.core.inventory.owned(d.itemId);
      this.core.inventory.add(d.itemId, d.count, { required: signature });
    }
  }

  collectAll(): void {
    for (const id of [...this.pending.keys()]) this.collect(id, true);
  }

  get pendingCount(): number {
    return this.pending.size;
  }

  /** Everything not yet collected, for saving. */
  snapshot(): { items: { itemId: string; count: number }[]; marks: number } {
    const items: { itemId: string; count: number }[] = [];
    let marks = 0;
    for (const p of this.pending.values()) {
      marks += p.marks;
      for (const d of p.drops) items.push({ itemId: d.itemId, count: d.count });
    }
    return { items, marks };
  }

  clear(): void {
    this.pending.clear();
  }

  update(dt: number): void {
    if (this.pending.size === 0) return;
    for (const [id, p] of this.pending) {
      p.age += dt;
      if (p.age >= AUTO_COLLECT_SECONDS) this.collect(id, true);
    }
  }
}
