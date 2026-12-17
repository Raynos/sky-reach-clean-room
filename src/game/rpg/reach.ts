import { REACH_CALLS, type ReachCallId } from '../data/reach';
import type { RpgCore } from './core';
import type { HappeningAnnouncement } from './events';
import type { TrackedQuestView } from './quests';

export type ReachReply = 'meet' | 'go_ahead';

export interface ReachCall {
  id: ReachCallId;
  npc: string;
  name: string;
  site: string;
  goal: string;
  text: string;
  heard: boolean;
  reply: ReachReply | null;
  active: boolean;
}

interface Entry {
  call: ReachCall;
  deadline: number;
}

/** Overheard local calls. Their meetings expire independently of story quest progress. */
export class ReachChannel {
  private entries = new Map<ReachCallId, Entry>();
  private clock = 0;
  private followed: ReachCallId | null = null;

  constructor(private readonly core: RpgCore) {}

  get muted(): boolean { return this.core.flag('reach_muted') > 0; }

  setMuted(muted: boolean): void {
    this.core.setFlag('reach_muted', muted ? 1 : 0);
    this.changed();
  }

  get unread(): number {
    if (this.muted) return 0;
    for (const { call } of this.entries.values()) if (call.active && !call.heard) return 1;
    return 0;
  }

  get calls(): readonly ReachCall[] {
    return [...this.entries.values()].reverse().map(({ call }) => ({ ...call }));
  }

  get following(): Readonly<ReachCall> | null {
    return this.followed ? this.entries.get(this.followed)?.call ?? null : null;
  }

  get tracker(): TrackedQuestView | null {
    const call = this.following;
    if (!call) return null;
    return {
      id: `reach:${call.id}`, title: `${call.name}’s call`, kind: 'side',
      stepTitle: call.goal, stepIndex: 0, stepCount: 1, hint: call.site,
      timeLeft: this.secondsLeft(call.id),
      objectives: [{ text: call.goal, have: 0, need: 1, done: false, optional: false }],
    };
  }

  /** A reply leaves the current quest in place until the player chooses to follow. */
  follow(id: ReachCallId): boolean {
    const call = this.entries.get(id)?.call;
    if (!call?.active || !call.reply || this.followed === id) return false;
    this.setFollowing(id);
    return true;
  }

  stopFollowing(): void {
    this.setFollowing(null);
  }

  /** Time remaining in the world. Menus hold the same clock as the invitation. */
  secondsLeft(id: ReachCallId): number {
    const entry = this.entries.get(id);
    return entry?.call.active ? Math.max(0, Math.ceil(entry.deadline - this.clock)) : 0;
  }

  post(id: ReachCallId, announcement?: HappeningAnnouncement): boolean {
    const entry = this.entries.get(id);
    if (entry?.call.active) return false;
    if (entry) this.entries.delete(id);
    const { expires, ...def } = REACH_CALLS[id];
    this.entries.set(id, { call: { id, ...def, ...announcement, active: true, heard: this.muted, reply: null }, deadline: this.clock + expires });
    this.changed();
    return true;
  }

  markRead(): void {
    for (const { call } of this.entries.values()) call.heard = true;
    this.changed();
  }

  reply(id: ReachCallId, reply: ReachReply): boolean {
    const call = this.entries.get(id)?.call;
    if (!call?.active || call.reply || (reply !== 'meet' && reply !== 'go_ahead')) return false;
    call.reply = reply;
    call.heard = true;
    this.core.emit('reachReplied', { ...call, reply });
    this.changed();
    return true;
  }

  waitingAt(npc: string): string | null {
    for (const { call } of this.entries.values()) {
      if (call.active && call.npc === npc && call.reply === 'meet') return call.site;
    }
    return null;
  }

  close(id: ReachCallId): void {
    const call = this.entries.get(id)?.call;
    if (!call?.active) return;
    call.active = false;
    if (this.followed === id) this.stopFollowing();
    this.changed();
  }

  update(dt: number): void {
    this.clock += dt;
    for (const [id, entry] of this.entries) if (entry.call.active && entry.deadline <= this.clock) this.close(id);
  }

  clear(): void {
    this.entries.clear();
    this.clock = 0;
    this.stopFollowing();
    this.changed();
  }

  private setFollowing(id: ReachCallId | null): void {
    if (id === this.followed) return;
    this.followed = id;
    this.core.emit('reachTrackingChanged', { id });
  }

  private changed(): void {
    this.core.emit('reachChanged', { unread: this.unread });
  }
}
