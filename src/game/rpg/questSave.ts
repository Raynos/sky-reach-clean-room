import { QUESTS, type Objective } from '../data/quests';
import type { QuestProgress } from './state';
import { V2_QUEST_STEPS } from './v2QuestSteps';

interface StoredQuest {
  id: string;
  stepId: string;
  progress: Record<string, number | string[]>;
  timeLeft?: number;
}

/** Use objective meaning, independent of the text, order, and required count. */
export function objectiveId(o: Objective): string {
  switch (o.type) {
    case 'talk': return 'talk:' + o.npc;
    case 'kill': return 'kill:' + [o.defIds?.slice().sort().join(',') ?? '', o.kinds?.slice().sort().join(',') ?? '', o.area ?? ''].join(':');
    case 'collect': return 'collect:' + o.item;
    case 'reach': return 'reach:' + o.location;
    case 'interact': return 'interact:' + o.ids.slice().sort().join(',');
    case 'flag': return 'flag:' + o.flag;
    case 'encounter': return 'encounter:' + o.id;
  }
}

export function writeQuest(q: QuestProgress): StoredQuest | null {
  const step = QUESTS[q.id]?.steps[q.step];
  if (!step) return null;
  const progress: StoredQuest['progress'] = {};
  step.objectives.forEach((o, index) => {
    const have = q.progress[index] ?? 0;
    progress[objectiveId(o)] = o.type === 'interact' ? unpackInteractions(o.ids, have) : have;
  });
  return { id: q.id, stepId: step.id, progress, timeLeft: q.timeLeft };
}

function unpackInteractions(ids: string[], value: number): string[] {
  return ids.filter((_, index) => (value & (1 << index)) !== 0);
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function migrateV2Quest(id: string, raw: Record<string, unknown>): StoredQuest | null {
  if (typeof raw.step !== 'number' || !Number.isInteger(raw.step)) return null;
  const old = V2_QUEST_STEPS[id]?.[raw.step];
  if (!old) return null;
  const [oldStepId, ...ids] = old;
  let stepId = oldStepId;
  if (id === 'mq03' && oldStepId === 'lookout') stepId = 'roads';
  if (id === 'mq10' && oldStepId === 'epilogue') stepId = 'homeward';
  const counts = Array.isArray(raw.progress) ? raw.progress : [];
  const progress: StoredQuest['progress'] = {};
  ids.forEach((id, index) => {
    const have = count(counts[index]);
    if (id.startsWith('interact:')) {
      const interactions = id.slice('interact:'.length).split(',');
      progress['interact:' + interactions.slice().sort().join(',')] = unpackInteractions(interactions, have);
    } else {
      progress[id] = have;
    }
  });
  return { id, stepId, progress, timeLeft: typeof raw.timeLeft === 'number' ? raw.timeLeft : undefined };
}

export function readQuest(value: unknown, version: number): QuestProgress | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const id = raw.id;
  if (typeof id !== 'string' || !Object.hasOwn(QUESTS, id)) return null;
  const saved = version === 2 ? migrateV2Quest(id, raw) : raw;
  if (!saved) return null;
  const step = QUESTS[id].steps.findIndex((s) => s.id === saved.stepId);
  if (step < 0) return null;
  const def = QUESTS[id].steps[step];
  const values = saved.progress && typeof saved.progress === 'object' ? saved.progress as Record<string, unknown> : {};
  const progress = def.objectives.map((o) => {
    const have = values[objectiveId(o)];
    if (o.type !== 'interact') return count(have);
    if (!Array.isArray(have)) return 0;
    return o.ids.reduce((mask, id, index) => have.includes(id) ? mask | (1 << index) : mask, 0);
  });
  const timeLeft = def.timeLimit === undefined ? undefined :
    typeof saved.timeLeft === 'number' && Number.isFinite(saved.timeLeft)
      ? Math.min(def.timeLimit, saved.timeLeft) : def.timeLimit;
  return { id, step, progress, timeLeft };
}
