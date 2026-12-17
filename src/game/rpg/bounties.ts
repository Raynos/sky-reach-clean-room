/** Wick's bounty board: 3 offered at a time, the turned-in slot re-rolls. */
import { BOUNTIES, type BountyDef } from '../data/quests';
import { SIGHTINGS } from '../data/sightings';
import type { RpgCore } from './core';
import { mobXp } from './progression';
import { killMatches, type KillLike, type TrackedQuestView } from './quests';
import type { Result } from './inventory';

export const BOARD_SIZE = 3;

export interface BountyView {
  id: string;
  title: string;
  desc: string;
  have: number;
  need: number;
  accepted: boolean;
  done: boolean;
  elite: boolean;
  location: string | null;
  rewardXp: number;
  rewardMarks: number;
  tracker: TrackedQuestView | null;
}

const BY_ID: Record<string, BountyDef> = Object.fromEntries(BOUNTIES.map((b) => [b.id, b]));

export class BountyBoard {
  version = 0;
  private cache: { state: RpgCore['state']; v: number; list: BountyView[] } | null = null;

  constructor(private core: RpgCore) {}

  private get board() {
    return this.core.state.bounties.board;
  }

  eligible(level: number): BountyDef[] {
    const home = this.core.state.quests.completed.includes('mq10');
    return BOUNTIES.filter((b) => level >= b.minLevel && (home || level <= b.maxLevel));
  }

  /** Fill empty slots and drop unaccepted offers that fell out of the level band. */
  refresh(): void {
    const lvl = this.core.state.level;
    const eligible = new Set(this.eligible(lvl).map(({ id }) => id));
    let changed = false;
    for (let i = this.board.length - 1; i >= 0; i--) {
      const s = this.board[i];
      const def = BY_ID[s.id];
      if (!def || (!s.accepted && !eligible.has(s.id))) {
        this.board.splice(i, 1);
        changed = true;
      }
    }
    while (this.board.length < BOARD_SIZE) {
      const id = this.roll();
      if (!id) break;
      this.board.push({ id, accepted: false, have: 0 });
      changed = true;
    }
    const state = this.core.state.bounties;
    if (state.tracked && !this.board.some((slot) => slot.id === state.tracked && slot.accepted)) {
      state.tracked = null;
      changed = true;
    }
    if (changed) this.changed();
  }

  private roll(): string | null {
    const taken = new Set(this.board.map((b) => b.id));
    const pool = this.eligible(this.core.state.level).filter((b) => !taken.has(b.id));
    if (!pool.length) return null;
    // elites are rarer on the board than culls
    let total = 0;
    for (const b of pool) total += b.elite ? 1 : 2;
    let r = this.core.rng() * total;
    for (const b of pool) {
      r -= b.elite ? 1 : 2;
      if (r < 0) return b.id;
    }
    return pool[pool.length - 1].id;
  }

  private changed(): void {
    this.version++;
    this.core.markDirty();
    this.core.emit('bountiesChanged', {});
  }

  rewardXp(def: BountyDef): number {
    return def.xpKills * mobXp(this.core.state.level);
  }

  list(): BountyView[] {
    const v = this.version * 16 + this.core.state.level;
    if (this.cache?.state === this.core.state && this.cache.v === v) return this.cache.list;
    const tracked = this.core.state.bounties.tracked;
    const list = this.board.map((s): BountyView => {
      const def = BY_ID[s.id];
      const have = Math.min(s.have, def.count);
      const done = s.accepted && have >= def.count;
      const stepTitle = done ? 'Collect the reward at Wick’s board' : 'Find the quarry';
      return {
        id: s.id, title: def.title, desc: def.desc, have, need: def.count,
        accepted: s.accepted, done, elite: !!def.elite,
        location: def.location ?? null, rewardXp: this.rewardXp(def), rewardMarks: def.marks,
        tracker: s.accepted && tracked === s.id ? {
          id: s.id, title: def.title, kind: 'side', stepTitle, stepIndex: done ? 1 : 0, stepCount: 2,
          objectives: [{ text: stepTitle, have: done ? 0 : have, need: done ? 1 : def.count, done: false, optional: false }],
          hint: done ? 'kitewick_bounty' : def.location ?? null, timeLeft: null,
        } : null,
      };
    });
    this.cache = { state: this.core.state, v, list };
    return list;
  }

  get hasTurnIn(): boolean {
    return this.board.some((s) => s.accepted && s.have >= (BY_ID[s.id]?.count ?? 1));
  }
  get hasOffer(): boolean {
    return this.board.some((s) => !s.accepted);
  }

  get tracked(): BountyView | null {
    return this.core.state.bounties.tracked ? this.list().find((b) => b.tracker) ?? null : null;
  }

  track(id: string | null): void {
    const state = this.core.state.bounties;
    if (state.tracked === id || (id !== null && !this.board.some((slot) => slot.id === id && slot.accepted))) return;
    state.tracked = id;
    this.changed();
  }

  wantsQuarry(id: string): boolean {
    return this.board.some((slot) => slot.id === id && slot.accepted && slot.have < (BY_ID[id]?.count ?? 0));
  }

  /** A sighting can replace a loose poster. A signed contract, even a
   * completed one, belongs to the player until Wick has paid it. */
  followLead(id: string): Result {
    const sighting = SIGHTINGS.find((s) => s.id === id);
    if (!sighting || this.core.state.level < sighting.minLevel) return { ok: false, reason: 'Too soon for that hunt.' };
    let slot = this.board.find((s) => s.id === id);
    if (!slot) {
      slot = this.board.find((s) => !s.accepted);
      if (!slot) return { ok: false, reason: 'Three signed posters already. Finish one and I’ll pin this up.' };
      slot.id = id;
      slot.have = 0;
    }
    if (!slot.accepted) this.accept(id);
    this.track(id);
    return { ok: true };
  }

  accept(id: string): Result {
    const s = this.board.find((b) => b.id === id);
    if (!s) return { ok: false, reason: 'Not on the board.' };
    if (s.accepted) return { ok: false, reason: 'Already taken.' };
    s.accepted = true;
    s.have = 0;
    if (!this.core.state.quests.tracked && !this.core.state.bounties.tracked) this.core.state.bounties.tracked = id;
    this.core.toast(`Bounty taken: ${BY_ID[id].title}`, 'quest');
    this.changed();
    return { ok: true };
  }

  turnIn(id: string): Result {
    const i = this.board.findIndex((b) => b.id === id);
    const s = this.board[i];
    const def = BY_ID[id];
    if (!s || !def) return { ok: false, reason: 'Not on the board.' };
    if (!s.accepted || s.have < def.count) return { ok: false, reason: 'Not done yet.' };
    this.board.splice(i, 1);
    if (this.core.state.bounties.tracked === id) this.core.state.bounties.tracked = null;
    this.core.state.bounties.turnedIn++;
    this.core.toast(`Bounty paid: ${def.title}`, 'reward');
    this.core.addMarks(def.marks);
    this.core.addXp(this.rewardXp(def), 'bounty');
    // re-roll the freed slot, in place
    const next = this.roll();
    if (next) this.board.splice(i, 0, { id: next, accepted: false, have: 0 });
    this.changed();
    return { ok: true };
  }

  onKill(e: KillLike): void {
    let changed = false;
    for (const s of this.board) {
      if (!s.accepted) continue;
      const def = BY_ID[s.id];
      if (!def || s.have >= def.count) continue;
      if (killMatches(def, e)) {
        s.have++;
        changed = true;
        if (s.have >= def.count) this.core.toast(`Bounty complete: ${def.title}. See Wick.`, 'quest');
      }
    }
    if (changed) this.changed();
  }
}
