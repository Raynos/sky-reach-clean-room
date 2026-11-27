/** Shared rpg core: state, bus, xp/marks/flags/unlocks and the inventory. */
import { bus as globalBus, type Emitter, type GameEvents } from '../../core/events';
import '../../world/worldEvents';
import './events';
import type { ToastKind, XpSource } from './events';
import { newState, type RpgState } from './state';
import {
  computeCombatStats, levelForXp, MAX_LEVEL, xpForLevel, type RpgCombatStats,
} from './progression';
import { Inventory } from './inventory';

export type Rng = () => number;

export interface CoreOpts {
  bus?: Emitter<GameEvents>;
  rng?: Rng;
  now?: () => number;
}

export class RpgCore {
  readonly bus: Emitter<GameEvents>;
  readonly rng: Rng;
  readonly now: () => number;
  state: RpgState = newState();
  readonly inventory: Inventory;
  /** Set whenever something worth saving changed. */
  dirty = false;
  private statsCache: RpgCombatStats | null = null;
  /** Called after level changes / equipment changes (vitals hooks in). */
  onStatsChanged: (() => void)[] = [];

  constructor(o: CoreOpts = {}) {
    this.bus = o.bus ?? globalBus;
    this.rng = o.rng ?? Math.random;
    this.now = o.now ?? (() => Date.now());
    this.inventory = new Inventory(this);
  }

  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    this.bus.emit(type, payload);
  }

  markDirty(): void {
    this.dirty = true;
  }

  toast(text: string, kind: ToastKind = 'info'): void {
    this.emit('toast', { text, kind });
  }

  // ── stats ──
  combatStats(): RpgCombatStats {
    if (!this.statsCache) this.statsCache = computeCombatStats(this.state.level, this.state.equipped);
    return this.statsCache;
  }
  invalidateStats(): void {
    this.statsCache = null;
    for (const f of this.onStatsChanged) f();
  }

  // ── xp / level ──
  addXp(amount: number, source: XpSource): void {
    amount = Math.round(amount);
    if (amount <= 0) return;
    const s = this.state;
    const cap = xpForLevel(MAX_LEVEL);
    if (s.xp >= cap) return;
    s.xp = Math.min(cap, s.xp + amount);
    const lvl = levelForXp(s.xp);
    this.emit('xpGained', { amount, source, xp: s.xp, level: lvl });
    if (lvl > s.level) this.applyLevel(lvl, true);
    this.markDirty();
  }

  applyLevel(level: number, announce: boolean): void {
    const s = this.state;
    const from = s.level;
    s.level = level;
    this.invalidateStats();
    const maxHp = this.combatStats().maxHp;
    s.hp = maxHp; // level-up restores health
    if (announce) {
      for (let l = from + 1; l <= level; l++) {
        this.emit('levelUp', { level: l, maxHp });
        this.toast(`Level ${l}! The wind knows your name a little better.`, 'level');
      }
    }
    this.markDirty();
  }

  // ── marks ──
  addMarks(delta: number): void {
    delta = Math.round(delta);
    if (delta === 0) return;
    const s = this.state;
    const next = Math.max(0, s.marks + delta);
    delta = next - s.marks;
    s.marks = next;
    this.emit('marksChanged', { marks: next, delta });
    this.markDirty();
  }

  // ── flags / unlocks ──
  flag(flag: string): number {
    return this.state.flags[flag] ?? 0;
  }
  setFlag(flag: string, value = 1): void {
    if (this.state.flags[flag] === value) return;
    this.state.flags[flag] = value;
    this.emit('flagChanged', { flag, value });
    this.markDirty();
  }
  addFlag(flag: string, n = 1): void {
    this.setFlag(flag, this.flag(flag) + n);
  }
  isUnlocked(id: string): boolean {
    return this.state.unlocks.includes(id);
  }
  unlock(id: string): void {
    if (this.isUnlocked(id)) return;
    this.state.unlocks.push(id);
    this.emit('unlocked', { id });
    this.markDirty();
  }

  /** Reset to a fresh state (no events). */
  resetState(): void {
    this.state = newState();
    this.statsCache = null;
    this.inventory.bump();
    this.invalidateStats();
  }
}
