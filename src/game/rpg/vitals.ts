/** Player hp, damage, death, cloud-catch, regen and consumables. */
import { itemDef, ITEMS } from '../data/items';
import type { RpgCore } from './core';
import type { Result } from './inventory';

export const TONIC_COOLDOWN = 12;
export const BERRY_COOLDOWN = 6;
export const REGEN_DELAY = 6;
export const REGEN_RATE = 0.04; // of maxHp per second
export const DEATH_MARK_LOSS = 0.1;
export const FALL_MARK_LOSS = 0.05;
export const FALL_HP_LOSS = 0.2;

/** Tonics from smallest to biggest. */
export const TONICS = ['tonic_minor', 'tonic', 'tonic_major'] as const;

interface Hot {
  perSec: number;
  left: number;
}

export class Vitals {
  dead = false;
  /** Seconds since the last damage taken. */
  sinceDamage = 999;
  private lastHitWasFall = false;
  tonicCooldown = 0;
  berryCooldown = 0;
  private hots: Hot[] = [];
  private lastFallAt = -1e9;
  private regenAcc = 0;

  constructor(private core: RpgCore) {
    core.onStatsChanged.push(() => {
      const max = this.maxHp;
      if (core.state.hp > max) core.state.hp = max;
    });
  }

  get hp(): number {
    return this.core.state.hp;
  }
  get maxHp(): number {
    return this.core.combatStats().maxHp;
  }
  get inCombat(): boolean {
    return this.combatSeconds > 0;
  }

  get combatSeconds(): number {
    return this.lastHitWasFall ? 0 : Math.max(0, REGEN_DELAY - this.sinceDamage);
  }

  /** Apply raw damage through defense. Returns damage actually taken. */
  takeDamage(raw: number, source?: unknown): number {
    if (this.dead || raw <= 0) return 0;
    const def = this.core.combatStats().defense;
    const amount = Math.max(1, Math.round((raw * 100) / (100 + def)));
    const s = this.core.state;
    s.hp = Math.max(0, s.hp - amount);
    this.lastHitWasFall = false;
    this.sinceDamage = 0;
    this.core.emit('playerDamaged', { amount, raw, hp: s.hp, maxHp: this.maxHp, source });
    if (s.hp <= 0) this.die();
    return amount;
  }

  heal(amount: number): number {
    if (this.dead) return 0;
    const s = this.core.state;
    const before = s.hp;
    s.hp = Math.min(this.maxHp, s.hp + amount);
    const healed = s.hp - before;
    if (healed > 0) this.core.emit('playerHealed', { amount: healed, hp: s.hp, maxHp: this.maxHp });
    return healed;
  }

  private die(): void {
    this.dead = true;
    this.hots.length = 0;
    const lost = Math.floor(this.core.state.marks * DEATH_MARK_LOSS);
    this.core.addMarks(-lost);
    this.core.emit('playerDied', { marksLost: lost });
    this.core.markDirty();
  }

  /** The cloud sea caught the player: −5% marks, −20% max hp (never lethal on its own). */
  onCloudCatch(): void {
    const t = this.core.now();
    if (t - this.lastFallAt < 1000 || this.dead) return; // de-dupe bus + direct call
    this.lastFallAt = t;
    // A rescue ends the fight. The HP penalty still delays regeneration,
    // but it mustn't lock shrine travel while the map has paused the clock.
    this.lastHitWasFall = true;
    const lost = Math.floor(this.core.state.marks * FALL_MARK_LOSS);
    this.core.addMarks(-lost);
    const s = this.core.state;
    const dmg = Math.round(this.maxHp * FALL_HP_LOSS);
    const amount = Math.min(dmg, s.hp - 1);
    if (amount > 0) {
      s.hp -= amount;
      this.sinceDamage = 0;
      this.core.emit('playerDamaged', { amount, raw: dmg, hp: s.hp, maxHp: this.maxHp, source: 'cloud' });
    }
    this.core.emit('cloudCaught', { marksLost: lost });
    this.core.markDirty();
  }

  respawn(): void {
    this.dead = false;
    this.hots.length = 0;
    const s = this.core.state;
    const before = s.hp;
    s.hp = this.maxHp;
    this.sinceDamage = 999;
    this.lastHitWasFall = false;
    if (s.hp > before) this.core.emit('playerHealed', { amount: s.hp - before, hp: s.hp, maxHp: this.maxHp });
  }

  /** The tonic the "use" button would drink: quick-slot if stocked, else best fit for missing hp. */
  pickTonic(): string | null {
    const st = this.core.state;
    const inv = this.core.inventory;
    if (st.quickSlot && inv.count(st.quickSlot) > 0) return st.quickSlot;
    const missing = this.maxHp - st.hp;
    let biggest: string | null = null;
    for (const id of TONICS) {
      if (inv.count(id) <= 0) continue;
      biggest = id;
      if ((ITEMS[id].heal?.fraction ?? 0) * this.maxHp >= missing) return id;
    }
    return biggest;
  }

  useTonic(): Result {
    const id = this.pickTonic();
    if (!id) return { ok: false, reason: 'No tonics.' };
    return this.use(id);
  }

  use(itemId: string): Result {
    const d = itemDef(itemId);
    if (d.kind !== 'consumable') return { ok: false, reason: 'That is not something you can drink.' };
    if (this.dead) return { ok: false, reason: 'You are down.' };
    if (this.core.inventory.count(itemId) <= 0) return { ok: false, reason: 'None left.' };
    if (d.heal) {
      if (this.tonicCooldown > 0) return { ok: false, reason: 'Tonic still settling.' };
      this.core.inventory.remove(itemId, 1);
      this.tonicCooldown = TONIC_COOLDOWN;
      this.hots.push({ perSec: (d.heal.fraction * this.maxHp) / d.heal.duration, left: d.heal.duration });
      this.core.emit('itemUsed', { itemId, effect: 'heal' });
      return { ok: true };
    }
    if (d.stamina) {
      if (this.berryCooldown > 0) return { ok: false, reason: 'Still fizzing.' };
      this.core.inventory.remove(itemId, 1);
      this.berryCooldown = BERRY_COOLDOWN;
      this.core.emit('itemUsed', { itemId, effect: 'stamina' });
      return { ok: true };
    }
    return { ok: false, reason: 'Nothing happens.' };
  }

  update(dt: number): void {
    if (this.tonicCooldown > 0) this.tonicCooldown = Math.max(0, this.tonicCooldown - dt);
    if (this.berryCooldown > 0) this.berryCooldown = Math.max(0, this.berryCooldown - dt);
    this.sinceDamage += dt;
    if (this.dead) return;
    const s = this.core.state;
    const max = this.maxHp;
    let heal = 0;
    for (let i = this.hots.length - 1; i >= 0; i--) {
      const h = this.hots[i];
      const step = Math.min(dt, h.left);
      heal += h.perSec * step;
      h.left -= step;
      if (h.left <= 0) this.hots.splice(i, 1);
    }
    if (this.sinceDamage >= REGEN_DELAY && s.hp < max) {
      heal += max * REGEN_RATE * (1 + this.core.combatStats().regenBonus) * dt;
    }
    if (heal > 0 && s.hp < max) {
      // accumulate fractional healing; emit at most once per whole point
      this.regenAcc += heal;
      const whole = Math.floor(this.regenAcc);
      if (whole >= 1) {
        this.regenAcc -= whole;
        this.heal(whole);
      }
    } else {
      this.regenAcc = 0;
    }
  }
}
