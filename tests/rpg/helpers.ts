import { Vector3 } from 'three';
import { Emitter, type GameEvents } from '../../src/core/events';
import type { EnemyKind, Rank } from '../../src/game/contracts';
import { createRpg, type EnemyKilledPayload, type Rpg } from '../../src/game/rpg';
import { memoryStorage, type StorageLike } from '../../src/game/rpg/save';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Harness {
  rpg: Rpg;
  bus: Emitter<GameEvents>;
  storage: StorageLike & { data: Map<string, string> };
  log: { type: string; payload: unknown }[];
  kill(defId: string, kind: EnemyKind, level: number, o?: { rank?: Rank; knockedOff?: boolean; spawnId?: string; byPlayer?: boolean }): void;
  /** Collect every loot drop as soon as it is announced (default on). */
  autoCollect: boolean;
  events(type: string): unknown[];
}

const LOGGED = [
  'xpGained', 'levelUp', 'lootDropped', 'itemAdded', 'itemRemoved', 'marksChanged', 'equipmentChanged',
  'playerDamaged', 'playerHealed', 'playerDied', 'cloudCaught', 'questStarted', 'questUpdated', 'questStepChanged',
  'questCompleted', 'unlocked', 'flagChanged', 'toast', 'encounterRequested', 'happeningStarted',
  'happeningUpdated', 'happeningEnded', 'bountiesChanged', 'collectibleFound', 'dialogChanged', 'serviceBought',
  'itemUsed', 'questFailedStep',
] as const;

export function makeHarness(o: { seed?: number; rng?: () => number; storage?: StorageLike & { data: Map<string, string> }; bus?: Emitter<GameEvents> } = {}): Harness {
  const bus = o.bus ?? new Emitter<GameEvents>();
  const storage = o.storage ?? memoryStorage();
  const log: { type: string; payload: unknown }[] = [];
  for (const t of LOGGED) bus.on(t, (p: unknown) => log.push({ type: t, payload: p }));
  const h: Harness = {
    rpg: null as unknown as Rpg,
    bus,
    storage,
    log,
    autoCollect: true,
    kill(defId, kind, level, k = {}) {
      const anyBus = bus as unknown as Emitter<{ enemyKilled: EnemyKilledPayload }>;
      anyBus.emit('enemyKilled', {
        enemy: { defId, kind, level, rank: k.rank ?? 'normal', spawnId: k.spawnId ?? '' },
        pos: new Vector3(1, 250, 2),
        knockedOff: k.knockedOff ?? false,
        byPlayer: k.byPlayer ?? true,
      });
    },
    events(type) {
      return log.filter((e) => e.type === type).map((e) => e.payload);
    },
  };
  bus.on('lootDropped', (p) => {
    if (h.autoCollect) h.rpg?.collectLoot(p.dropId);
  });
  h.rpg = createRpg({ storage, bus, rng: o.rng ?? mulberry32(o.seed ?? 7), now: () => 0 });
  return h;
}
