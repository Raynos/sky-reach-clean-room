/** Declarative quest engine: ordered steps, parallel objectives, actions. */
import type { Enemy } from '../contracts';
import { ENEMY_DEFS } from '../data/enemies';
import { ITEMS } from '../data/items';
import { QUESTS, QUEST_LIST, type Objective, type QuestAction, type QuestDef, type QuestStep } from '../data/quests';
import { crownCheckpoint } from '../data/crown';
import type { RpgCore } from './core';
import { CHIME_QUEST } from './ora';
import type { QuestProgress } from './state';

export interface ObjectiveView {
  text: string;
  have: number;
  need: number;
  done: boolean;
  optional: boolean;
}

export interface TrackedQuestView {
  id: string;
  title: string;
  kind: 'main' | 'side';
  stepTitle: string;
  stepIndex: number;
  stepCount: number;
  objectives: ObjectiveView[];
  /** Which objective deserves the compact tracker during a staged encounter. */
  focusObjective?: number;
  /** Location id to pin on the map / compass. */
  hint: string | null;
  /** Seconds left on a timed step (whole seconds), else null. */
  timeLeft: number | null;
}

export interface QuestLogEntry {
  id: string;
  title: string;
  kind: 'main' | 'side';
  level: number;
  summary: string;
  giver: string | null;
  zone: string;
  status: 'active' | 'complete' | 'available';
  tracked: boolean;
  step: TrackedQuestView | null;
  rewards: QuestDef['rewards'];
}

export type NpcMarker = 'available' | 'turnin' | 'progress' | 'later' | null;

/** A kill as the quest engine sees it (subset of Enemy). */
export type KillLike = Pick<Enemy, 'defId' | 'kind' | 'rank'> & { spawnId?: string };

function popcount(n: number): number {
  let c = 0;
  while (n) {
    n &= n - 1;
    c++;
  }
  return c;
}

export function objectiveNeed(o: Objective): number {
  switch (o.type) {
    case 'kill':
    case 'collect':
      return o.count;
    case 'interact':
      return o.count ?? o.ids.length;
    case 'flag':
      return o.count ?? 1;
    case 'encounter':
      return o.kills ?? 1;
    default:
      return 1;
  }
}

/**
 * A base id matches itself, its `<id>_rare` variant and named elites built on
 * it (`ENEMY_DEFS[elite].baseId`), so Mother Gloom counts as a gloomwing.
 * Exact ids (e.g. 'goat_rare', 'elite_meg') match only themselves.
 */
export function killMatches(o: { defIds?: string[]; kinds?: string[] }, e: KillLike): boolean {
  if (o.defIds && o.defIds.length) {
    const base = ENEMY_DEFS[e.defId]?.baseId;
    const hit = o.defIds.some((id) => e.defId === id || e.defId === `${id}_rare` || base === id);
    if (!hit && !(o.kinds && o.kinds.includes(e.kind))) return false;
    return true;
  }
  if (o.kinds && o.kinds.length) return o.kinds.includes(e.kind);
  return true;
}

export class QuestEngine {
  /** Increments on every quest change (views are memoised against it). */
  version = 0;
  /** Last location reached (used for kill `area` matching). */
  lastLocation: string | null = null;
  private settling = false;
  private trackedCache: { v: number; view: TrackedQuestView | null } | null = null;
  private logCache: { v: number; log: QuestLogEntry[] } | null = null;

  constructor(private core: RpgCore) {}

  private get st() {
    return this.core.state.quests;
  }

  bump(): void {
    this.version++;
  }

  // ───────── queries ─────────
  isActive(id: string): boolean {
    return this.st.active.some((q) => q.id === id);
  }
  isComplete(id: string): boolean {
    return this.st.completed.includes(id);
  }
  progress(id: string): QuestProgress | undefined {
    return this.st.active.find((q) => q.id === id);
  }
  currentStep(qp: QuestProgress): QuestStep | undefined {
    return QUESTS[qp.id]?.steps[qp.step];
  }

  minLevel(def: QuestDef): number {
    return def.requires?.level ?? Math.max(1, def.level - 2);
  }

  requirementsMet(def: QuestDef): boolean {
    const r = def.requires;
    if (r?.quests && !r.quests.every((q) => this.isComplete(q))) return false;
    if (r?.flags && !r.flags.every((f) => this.core.flag(f) > 0)) return false;
    return true;
  }

  canAccept(id: string): boolean {
    const def = QUESTS[id];
    if (!def || this.isActive(id) || this.isComplete(id)) return false;
    if (!this.requirementsMet(def)) return false;
    return this.core.state.level >= this.minLevel(def);
  }

  /** Quests this npc could offer right now. */
  offersFor(npcId: string): QuestDef[] {
    return QUEST_LIST.filter((q) => q.giver === npcId && !q.autoStart && this.canAccept(q.id));
  }

  objectiveHave(o: Objective, p: number): number {
    switch (o.type) {
      case 'talk':
        return o.orFlag && this.core.flag(o.orFlag) > 0 ? 1 : Math.min(p, 1);
      case 'flag':
        return Math.min(o.remember ? Math.max(this.core.flag(o.flag), p) : p, objectiveNeed(o));
      case 'collect':
        return Math.min(o.count, this.core.inventory.owned(o.item));
      case 'interact':
        return popcount(p);
      default:
        return Math.min(p, objectiveNeed(o));
    }
  }

  objectiveDone(o: Objective, p: number): boolean {
    return this.objectiveHave(o, p) >= objectiveNeed(o);
  }

  stepDone(qp: QuestProgress): boolean {
    const step = this.currentStep(qp);
    if (!step) return false;
    return step.objectives.every((o, i) => o.optional || this.objectiveDone(o, qp.progress[i] ?? 0));
  }

  /** Does any active step want more of this (quest-gated) item? */
  questWants(itemId: string): boolean {
    for (const qp of this.st.active) {
      const step = this.currentStep(qp);
      if (!step) continue;
      for (const o of step.objectives) {
        if (o.type === 'collect' && o.item === itemId && this.core.inventory.owned(itemId) < o.count) return true;
      }
    }
    return false;
  }

  /** Encounter ids that active steps are waiting on (the world should be running these). */
  pendingEncounters(): string[] {
    const out: string[] = [];
    for (const qp of this.st.active) {
      const step = this.currentStep(qp);
      step?.objectives.forEach((o, i) => {
        if (o.type === 'encounter' && !this.objectiveDone(o, qp.progress[i] ?? 0)) out.push(o.id);
      });
    }
    return out;
  }

  /** Open talk objectives for an npc: [quest progress, objective index]. */
  openTalks(npcId: string): { qp: QuestProgress; index: number; ready: boolean }[] {
    const out: { qp: QuestProgress; index: number; ready: boolean }[] = [];
    for (const qp of this.st.active) {
      const step = this.currentStep(qp);
      if (!step) continue;
      step.objectives.forEach((o, i) => {
        if (o.type !== 'talk' || o.npc !== npcId || this.objectiveDone(o, qp.progress[i] ?? 0)) return;
        const ready = step.objectives.every(
          (o2, j) => j === i || o2.optional || this.objectiveDone(o2, qp.progress[j] ?? 0),
        );
        out.push({ qp, index: i, ready });
      });
    }
    return out;
  }

  /** Only advertise future work once its story prerequisites are met. */
  futureLevel(npcId: string): number | null {
    let lowest = Infinity;
    for (const q of QUEST_LIST) {
      if (q.giver !== npcId || q.autoStart || this.isComplete(q.id) || this.isActive(q.id) || !this.requirementsMet(q)) continue;
      const level = this.minLevel(q);
      if (this.core.state.level < level) lowest = Math.min(lowest, level);
    }
    return lowest < Infinity ? lowest : null;
  }

  npcMarker(npcId: string): NpcMarker {
    const talks = this.openTalks(npcId);
    if (talks.some((t) => t.ready)) return 'turnin';
    if (this.offersFor(npcId).length) return 'available';
    if (talks.length) return 'progress';
    if (this.st.active.some((qp) => QUESTS[qp.id]?.giver === npcId)) return 'progress';
    if (this.futureLevel(npcId) !== null) return 'later';
    return null;
  }

  // ───────── views ─────────
  stepView(qp: QuestProgress): TrackedQuestView | null {
    const def = QUESTS[qp.id];
    const step = def?.steps[qp.step];
    if (!def || !step) return null;
    const focusObjective = qp.id === 'mq10' && step.id === 'vane'
      ? (crownCheckpoint(this.core.state.flags).phase === 'locks' ? 1 : 0) : undefined;
    return {
      id: def.id,
      title: def.title,
      kind: def.kind,
      stepTitle: step.title,
      stepIndex: qp.step,
      stepCount: def.steps.length,
      objectives: step.objectives.map((o, i) => {
        const p = qp.progress[i] ?? 0;
        return {
          text: o.text,
          have: this.objectiveHave(o, p),
          need: objectiveNeed(o),
          done: this.objectiveDone(o, p),
          optional: !!o.optional,
        };
      }),
      focusObjective,
      hint: step.hint ?? null,
      timeLeft: qp.timeLeft !== undefined ? Math.ceil(qp.timeLeft) : null,
    };
  }

  private viewVersion(): number {
    return this.version * 4096 + this.core.inventory.version;
  }

  get tracked(): TrackedQuestView | null {
    const v = this.viewVersion();
    if (this.trackedCache && this.trackedCache.v === v) return this.trackedCache.view;
    const id = this.st.tracked;
    const qp = id ? this.progress(id) : undefined;
    const view = qp ? this.stepView(qp) : null;
    this.trackedCache = { v, view };
    return view;
  }

  get log(): QuestLogEntry[] {
    const v = this.viewVersion() * 16 + this.core.state.level;
    if (this.logCache && this.logCache.v === v) return this.logCache.log;
    const out: QuestLogEntry[] = [];
    const entry = (def: QuestDef, status: QuestLogEntry['status'], qp?: QuestProgress): QuestLogEntry => ({
      id: def.id, title: def.title, kind: def.kind, level: def.level, summary: def.summary,
      giver: def.giver ?? null, zone: def.zone, status, tracked: this.st.tracked === def.id,
      step: qp ? this.stepView(qp) : null, rewards: def.rewards,
    });
    for (const qp of this.st.active) {
      const def = QUESTS[qp.id];
      if (def) out.push(entry(def, 'active', qp));
    }
    for (const def of QUEST_LIST) if (!def.autoStart && this.canAccept(def.id)) out.push(entry(def, 'available'));
    for (const id of this.st.completed) {
      const def = QUESTS[id];
      if (def) out.push(entry(def, 'complete'));
    }
    this.logCache = { v, log: out };
    return out;
  }

  track(id: string | null): void {
    if (id !== null && !this.isActive(id)) return;
    this.st.tracked = id;
    this.bump();
    this.core.markDirty();
  }

  // ───────── lifecycle ─────────
  accept(id: string): boolean {
    if (!this.canAccept(id)) return false;
    this.start(id);
    return true;
  }

  private start(id: string): void {
    const def = QUESTS[id];
    const qp: QuestProgress = { id, step: 0, progress: [] };
    this.st.active.push(qp);
    if (!this.st.tracked) this.st.tracked = this.pickTracked();
    this.core.emit('questStarted', { questId: id, title: def.title });
    this.core.toast(`${def.kind === 'main' ? 'Main quest' : 'Quest'} started: ${def.title}`, 'quest');
    this.bump();
    this.core.markDirty();
    this.guarded(() => this.enterStep(qp));
    this.settle();
  }

  /** Run `fn` with settling suppressed (actions may emit events that call settle). */
  private guarded(fn: () => void): void {
    if (this.settling) return fn();
    this.settling = true;
    try {
      fn();
    } finally {
      this.settling = false;
    }
  }

  abandon(id: string): boolean {
    const i = this.st.active.findIndex((q) => q.id === id);
    if (i < 0 || QUESTS[id].kind === 'main') return false;
    this.st.active.splice(i, 1);
    if (this.st.tracked === id) this.st.tracked = this.pickTracked();
    this.bump();
    this.core.markDirty();
    this.core.emit('questUpdated', { questId: id });
    return true;
  }

  private pickTracked(): string | null {
    const main = this.st.active.find((q) => QUESTS[q.id]?.kind === 'main');
    // Searching by Ora’s note stays unpinned until the player requests a marker.
    return main?.id ?? this.st.active.find(q => q.id !== CHIME_QUEST)?.id ?? null;
  }

  private enterStep(qp: QuestProgress): void {
    const step = this.currentStep(qp);
    if (!step) return;
    qp.progress = step.objectives.map(() => 0);
    qp.timeLeft = step.timeLimit;
    this.core.emit('questStepChanged', { questId: qp.id, stepIndex: qp.step, stepId: step.id, title: step.title });
    if (step.onStart) this.runActions(step.onStart);
    this.bump();
    this.core.markDirty();
  }

  /** Complete the current step regardless of objectives (dev / internal). */
  advance(qp: QuestProgress): void {
    const def = QUESTS[qp.id];
    const step = def.steps[qp.step];
    if (step?.elapsedFlag && step.timeLimit !== undefined && qp.timeLeft !== undefined) {
      this.core.setFlag(step.elapsedFlag, Math.max(1, Math.round((step.timeLimit - qp.timeLeft) * 1000)));
    }
    if (step?.onComplete) this.runActions(step.onComplete);
    qp.step++;
    qp.timeLeft = undefined;
    if (qp.step >= def.steps.length) {
      this.complete(qp);
    } else {
      this.enterStep(qp);
    }
    this.bump();
    this.core.markDirty();
  }

  private complete(qp: QuestProgress): void {
    const def = QUESTS[qp.id];
    const i = this.st.active.indexOf(qp);
    if (i >= 0) this.st.active.splice(i, 1);
    if (!this.st.completed.includes(def.id)) this.st.completed.push(def.id);
    if (this.st.tracked === def.id) this.st.tracked = null;
    const r = def.rewards;
    this.core.toast(`Quest complete: ${def.title}`, 'quest');
    if (r.marks) this.core.addMarks(r.marks);
    for (const it of r.items ?? []) this.core.inventory.add(it.item, it.count ?? 1, { required: true });
    if (r.xp) this.core.addXp(r.xp, 'quest');
    this.core.emit('questCompleted', { questId: def.id, title: def.title });
    this.checkAutoStart();
    if (!this.st.tracked) this.st.tracked = this.pickTracked();
    this.bump();
  }

  /** Start every auto-start quest whose requirements are met. */
  checkAutoStart(): void {
    for (const def of QUEST_LIST) {
      if (!def.autoStart || this.isActive(def.id) || this.isComplete(def.id)) continue;
      if (this.requirementsMet(def)) this.start(def.id);
    }
  }

  runActions(actions: QuestAction[]): void {
    for (const a of actions) {
      switch (a.do) {
        case 'giveItem': {
          const reward = ITEMS[a.item];
          const equipped = reward?.slot ? this.core.state.equipped[reward.slot] : null;
          const current = equipped ? ITEMS[equipped] : null;
          const equip = a.equip === 'upgrade' ? !current || (current.weaponClass === reward.weaponClass && current.level < reward.level) : a.equip;
          this.core.inventory.add(a.item, a.count ?? 1, { equip, required: true });
          break;
        }
        case 'takeItem': {
          const want = a.count ?? 1;
          const got = this.core.inventory.remove(a.item, want);
          // quest gear might be equipped: nothing else to do. Materials may have been sold; that's fine.
          if (got < want && ITEMS[a.item]?.kind === 'quest') this.core.markDirty();
          break;
        }
        case 'giveMarks':
          this.core.addMarks(a.amount);
          break;
        case 'giveXp':
          this.core.addXp(a.amount, 'quest');
          break;
        case 'unlock':
          this.core.unlock(a.id);
          break;
        case 'setFlag':
          this.core.setFlag(a.flag, a.value ?? 1);
          break;
        case 'startEncounter':
          this.core.emit('encounterRequested', { id: a.id });
          break;
        case 'toast':
          this.core.toast(a.text, a.kind ?? 'info');
          break;
      }
    }
  }

  /** Advance every step that is complete; repeats until stable. Re-entrant safe. */
  settle(): void {
    if (this.settling) return;
    this.settling = true;
    try {
      for (let guard = 0; guard < 100; guard++) {
        const qp = this.st.active.find((q) => this.stepDone(q));
        if (!qp) break;
        this.advance(qp);
      }
    } finally {
      this.settling = false;
    }
  }

  // ───────── progress inputs ─────────
  private bumpObjectives(
    test: (o: Objective) => boolean,
    apply: (o: Objective, p: number) => number,
  ): boolean {
    let changed = false;
    for (const qp of this.st.active) {
      const step = this.currentStep(qp);
      if (!step) continue;
      let qChanged = false;
      step.objectives.forEach((o, i) => {
        if (!test(o)) return;
        const before = qp.progress[i] ?? 0;
        if (this.objectiveDone(o, before)) return;
        const after = apply(o, before);
        if (after !== before) {
          qp.progress[i] = after;
          qChanged = true;
        }
      });
      if (qChanged) {
        changed = true;
        this.core.emit('questUpdated', { questId: qp.id });
      }
    }
    if (changed) {
      this.bump();
      this.core.markDirty();
      this.settle();
    }
    return changed;
  }

  /**
   * Player talked to an npc. Completes open talk objectives (only those whose
   * step is otherwise done, so turn-ins can't skip work). Returns the lines spoken.
   */
  talk(npcId: string): { questId: string; lines: string[] }[] {
    const spoken: { questId: string; lines: string[] }[] = [];
    const talks = this.openTalks(npcId).filter((t) => t.ready);
    for (const t of talks) {
      const o = this.currentStep(t.qp)!.objectives[t.index];
      if (o.type === 'talk') spoken.push({ questId: t.qp.id, lines: o.lines ?? [] });
      t.qp.progress[t.index] = 1;
      this.core.emit('questUpdated', { questId: t.qp.id });
    }
    if (talks.length) {
      this.bump();
      this.core.markDirty();
      this.settle();
    }
    return spoken;
  }

  /**
   * Kill objectives: `area` matches when the enemy's spawnId starts with it
   * (combat sets spawnId = spawn group id; boss adds get `<boss spawnId>:adds`)
   * or the player's last reached location is that area. Encounter objectives
   * count kills whose spawnId starts with the encounter id (the world names
   * its encounter spawn groups `<encounterId>…`); encounterCleared also
   * completes them.
   */
  onKill(e: KillLike): void {
    const sid = e.spawnId ?? '';
    this.bumpObjectives(
      (o) => (o.type === 'encounter' && sid.startsWith(o.id)) || (o.type === 'kill' && killMatches(o, e) &&
        (!o.area || sid.startsWith(o.area) || this.lastLocation === o.area)),
      (_o, p) => p + 1,
    );
  }

  onReach(location: string): void {
    this.lastLocation = location;
    this.bumpObjectives((o) => o.type === 'reach' && o.location === location, () => 1);
  }

  wantsReach(location: string): boolean {
    return this.st.active.some((q) => this.currentStep(q)?.objectives.some((o, i) =>
      o.type === 'reach' && o.location === location && !this.objectiveDone(o, q.progress[i] ?? 0)));
  }

  onInteract(id: string): void {
    this.bumpObjectives(
      (o) => o.type === 'interact' && o.ids.includes(id),
      (o, p) => (o.type === 'interact' ? p | (1 << o.ids.indexOf(id)) : p),
    );
  }

  onFlag(flag: string, n = 1): void {
    this.bumpObjectives((o) => o.type === 'flag' && o.flag === flag && !o.remember, (_o, p) => p + n);
    if (this.st.active.some((q) => this.currentStep(q)?.objectives.some((o) =>
      (o.type === 'flag' && o.remember && o.flag === flag) || (o.type === 'talk' && o.orFlag === flag)))) {
      this.bump();
      this.settle();
    }
  }

  onEncounterCleared(id: string): void {
    this.bumpObjectives((o) => o.type === 'encounter' && o.id === id, (o) => objectiveNeed(o));
  }

  /** Inventory changed: collect objectives are live, so just re-check completion. */
  onInventory(): void {
    this.bump();
    this.settle();
  }

  update(dt: number): void {
    for (let i = this.st.active.length - 1; i >= 0; i--) {
      const qp = this.st.active[i];
      if (qp.timeLeft === undefined) continue;
      const before = Math.ceil(qp.timeLeft);
      qp.timeLeft -= dt;
      if (qp.timeLeft <= 0) {
        this.fail(qp);
      } else if (Math.ceil(qp.timeLeft) !== before) {
        this.bump();
      }
    }
  }

  private fail(qp: QuestProgress): void {
    const step = this.currentStep(qp);
    const i = this.st.active.indexOf(qp);
    if (i >= 0) this.st.active.splice(i, 1);
    if (this.st.tracked === qp.id) this.st.tracked = this.pickTracked();
    if (step?.onFail) this.runActions(step.onFail);
    this.core.emit('questFailedStep', { questId: qp.id, stepId: step?.id ?? '', reason: 'time' });
    this.core.emit('questUpdated', { questId: qp.id });
    this.bump();
    this.core.markDirty();
  }

  /** Dev: complete the current step of a quest (default: tracked). */
  devCompleteStep(id?: string): boolean {
    const qid = id ?? this.st.tracked ?? this.st.active[0]?.id;
    const qp = qid ? this.progress(qid) : undefined;
    if (!qp) return false;
    this.guarded(() => this.advance(qp));
    this.settle();
    return true;
  }
}
