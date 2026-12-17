/** Happenings: timed public-event style objectives started by the world layer. */
import { HAPPENINGS, SALVAGE_STARFALL, type HappeningDef, type HappeningTier } from '../data/quests';
import { RANK_RULES } from '../data/loot';
import type { RpgCore } from './core';
import { rollGear } from './loot';
import { mobXp } from './progression';
import { killMatches, type KillLike } from './quests';
import type { HappeningAnnouncement } from './events';

export interface HappeningView {
  id: string;
  title: string;
  description: string;
  objectiveText: string;
  have: number;
  need: number;
  /** Whole seconds left. */
  timeLeft: number;
  duration: number;
  /** Index of the best tier reached (−1 = none yet). */
  tier: number;
  tiers: { name: string; at: number }[];
  shop: string | null;
}

interface Running {
  def: HappeningDef;
  have: number;
  timeLeft: number;
  tier: number;
}

export function happeningNeed(def: HappeningDef): number {
  return def.tiers[def.tiers.length - 1].at;
}

export class Happenings {
  version = 0;
  private running = new Map<string, Running>();
  private cache: { v: number; list: HappeningView[] } | null = null;

  constructor(private core: RpgCore) {}

  get defs(): Readonly<Record<string, HappeningDef>> {
    return HAPPENINGS;
  }

  isActive(id: string): boolean {
    return this.running.has(id);
  }

  /** Start a happening (world layer decides when/where). Returns false if unknown or already running. */
  start(id: string, announcement?: HappeningAnnouncement): boolean {
    const def = HAPPENINGS[id];
    return !!def && this.begin(def, announcement);
  }

  startSalvageStarfall(alreadyGathered: number, announcement?: HappeningAnnouncement): boolean {
    if (!this.begin(SALVAGE_STARFALL, announcement)) return false;
    this.creditSalvageGather(alreadyGathered);
    return true;
  }

  private begin(def: HappeningDef, announcement?: HappeningAnnouncement): boolean {
    if (this.running.has(def.id)) return false;
    this.running.set(def.id, { def, have: 0, timeLeft: def.duration, tier: -1 });
    this.version++;
    // no toast: the HUD shows a banner with the description from this event
    this.core.emit('happeningStarted', { id: def.id, title: def.title, description: def.description, duration: def.duration, announcement });
    return true;
  }

  /** Stop early. With `grant` the tier reached so far still pays out. */
  stop(id: string, grant = true): void {
    const r = this.running.get(id);
    if (r) this.end(r, grant);
  }

  get active(): HappeningView[] {
    if (this.cache && this.cache.v === this.version) return this.cache.list;
    const list: HappeningView[] = [];
    for (const r of this.running.values()) {
      list.push({
        id: r.def.id, title: r.def.title, description: r.def.description, objectiveText: r.def.objectiveText,
        have: r.have, need: happeningNeed(r.def), timeLeft: Math.ceil(r.timeLeft), duration: r.def.duration,
        tier: r.tier, tiers: r.def.tiers.map((t) => ({ name: t.name, at: t.at })), shop: r.def.shop ?? null,
      });
    }
    this.cache = { v: this.version, list };
    return list;
  }

  /** Shops opened by running happenings. */
  shopOpen(shopId: string): boolean {
    for (const r of this.running.values()) if (r.def.shop === shopId) return true;
    return false;
  }

  private progress(r: Running, n: number, grantItems = true): void {
    const need = happeningNeed(r.def);
    if (r.have >= need) return;
    r.have = Math.min(need, r.have + n);
    if (grantItems && r.def.perTick) this.core.inventory.add(r.def.perTick.item, (r.def.perTick.count ?? 1) * n, { silent: true });
    let tier = -1;
    r.def.tiers.forEach((t, i) => {
      if (r.have >= t.at) tier = i;
    });
    if (tier > r.tier) {
      r.tier = tier;
      // one short line ("Kite Raid: Silver!"); skipped when this tier also ends it, the result says it
      const ends = r.have >= need && !r.def.shop;
      if (!ends) this.core.toast(`${r.def.title.replace(/[!?.]+$/, '')}: ${r.def.tiers[tier].name}!`, 'reward');
    }
    this.version++;
    this.core.emit('happeningUpdated', { id: r.def.id, have: r.have, need, timeLeft: Math.ceil(r.timeLeft) });
    // shop happenings stay open until the clock runs out
    if (r.have >= need && !r.def.shop) this.end(r, true);
  }

  private each(fn: (r: Running) => void): void {
    for (const r of [...this.running.values()]) fn(r);
  }

  /** Score a world interaction with its own completion conditions. */
  advance(id: string, n: number): void {
    const r = this.running.get(id);
    if (r && n > 0) this.progress(r, n);
  }

  creditSalvageGather(n = 1): void {
    const r = this.running.get('starfall');
    if (r?.def === SALVAGE_STARFALL && n > 0) this.progress(r, n, false);
  }

  onKill(e: KillLike): void {
    this.each((r) => {
      const o = r.def.objective;
      if (o.type === 'kill' && (!o.area || e.spawnId?.startsWith(o.area)) && killMatches(o, e)) this.progress(r, 1);
    });
  }
  onFlag(flag: string, n: number): void {
    this.each((r) => {
      const o = r.def.objective;
      if (o.type === 'flag' && o.flag === flag) this.progress(r, n);
    });
  }
  onReach(id: string): void {
    this.each((r) => {
      const o = r.def.objective;
      if (o.type === 'reach' && o.location === id) this.progress(r, 1);
    });
  }

  wantsReach(id: string): boolean {
    for (const { def, have } of this.running.values()) {
      if (have < 1 && def.objective.type === 'reach' && def.objective.location === id) return true;
    }
    return false;
  }

  secureFerryCargo(): void {
    const raid = this.running.get('kite_raid');
    if (!raid) return;
    const silver = raid.def.tiers[1].at;
    this.progress(raid, Math.max(0, silver - raid.have));
    this.end(raid, true);
  }
  onInteract(id: string): void {
    this.each((r) => {
      const o = r.def.objective;
      if (o.type === 'interact' && o.id === id) this.progress(r, 1);
    });
  }

  private grantTier(t: HappeningTier): void {
    this.core.addMarks(t.marks);
    for (const it of t.items ?? []) this.core.inventory.add(it.item, it.count ?? 1);
    if (t.gear) {
      const g = rollGear(this.core.state.level, RANK_RULES.elite, this.core.rng);
      if (g) this.core.inventory.add(g, 1);
    }
    this.core.addXp(t.xpKills * mobXp(this.core.state.level), 'happening');
  }

  private end(r: Running, grant: boolean): void {
    if (!this.running.delete(r.def.id)) return;
    // a shop happening "succeeds" just by running out its clock
    const success = r.tier >= 0;
    const rewardFlag = r.def.rewardOnce ? `happening_reward:${r.def.id}` : null;
    const pays = grant && success && !(rewardFlag && this.core.flag(rewardFlag));
    if (pays) {
      if (rewardFlag) this.core.setFlag(rewardFlag);
      this.grantTier(r.def.tiers[r.tier]);
    }
    this.version++;
    this.core.emit('happeningEnded', { id: r.def.id, success, tier: r.tier });
    const missed = r.def.id === 'starfall' && !success && grant;
    const result = missed
      ? `Starfall faded. ${r.have}/${r.def.tiers[0].at} caught for ${r.def.tiers[0].name}.`
      : `${r.def.title} is over.`;
    this.core.toast(
      pays ? `${r.def.title} is over. ${r.def.tiers[r.tier].name} reward!` : result,
      pays ? 'reward' : 'info',
    );
  }

  update(dt: number): void {
    if (this.running.size === 0) return;
    for (const r of this.running.values()) {
      const before = Math.ceil(r.timeLeft);
      r.timeLeft -= dt;
      if (r.timeLeft <= 0) this.end(r, true);
      else if (Math.ceil(r.timeLeft) !== before) this.version++;
    }
  }

  clear(): void {
    this.running.clear();
    this.version++;
  }
}
