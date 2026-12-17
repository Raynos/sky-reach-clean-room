import { Vector3 } from 'three';
import { bus, type GameEvents } from '../../src/core/events';
import type { IncomingHit, PlayerCombatStats, PlayerMode, PlayerPort, WorldQuery } from '../../src/game/contracts';
import { createCombat, type Combat } from '../../src/game/combat';
import { playerPowerAt } from '../../src/game/data/enemies';

export const ISLAND_Y = 100;

/** Flat disc island of radius R at y = 100 centred on the origin; sky elsewhere. */
export function discWorld(R: number): WorldQuery {
  const onDisc = (x: number, z: number) => x * x + z * z <= R * R;
  return {
    cloudY: 12,
    groundY(x, z, yFrom, maxDrop = 6) {
      if (!onDisc(x, z)) return null;
      if (yFrom < ISLAND_Y || yFrom - ISLAND_Y > maxDrop) return null;
      return ISLAND_Y;
    },
    raycast(o, d, maxDist, outPoint, outNormal) {
      if (Math.abs(d.y) < 1e-6) return -1;
      const t = (ISLAND_Y - o.y) / d.y;
      if (t < 0 || t > maxDist) return -1;
      const x = o.x + d.x * t, z = o.z + d.z * t;
      if (!onDisc(x, z)) return -1;
      outPoint?.set(x, ISLAND_Y, z);
      outNormal?.set(0, d.y < 0 ? 1 : -1, 0);
      return t;
    },
    lineOfSight: () => true,
    windAt: (_p, out) => out.set(0, 0, 0),
    locate: () => null,
  };
}

export interface FakePlayer extends PlayerPort {
  pos: Vector3;
  vel: Vector3;
  mode: PlayerMode;
  alive: boolean;
  invulnerable: boolean;
  hits: { damage: number; knock: Vector3; kind: string; heavy: boolean; source: unknown }[];
}

export function fakePlayer(x = 0, z = 0): FakePlayer {
  const p: FakePlayer = {
    pos: new Vector3(x, ISLAND_Y, z),
    vel: new Vector3(),
    yaw: 0,
    radius: 0.4,
    height: 1.8,
    mode: 'foot',
    alive: true,
    invulnerable: false,
    platform: null,
    hits: [],
    applyHit(h: IncomingHit) {
      if (p.invulnerable) return false;
      p.hits.push({ damage: h.damage, knock: h.knock.clone(), kind: h.kind, heavy: h.heavy, source: h.source });
      return true;
    },
  };
  return p;
}

export function statsAt(level: number, over: Partial<PlayerCombatStats> = {}): PlayerCombatStats {
  return {
    level,
    maxHp: 120,
    meleePower: playerPowerAt(level),
    rangedPower: playerPowerAt(level),
    critChance: 0,
    critMult: 1.6,
    defense: 0,
    knockPower: 1,
    ...over,
  };
}

/** Deterministic rng (mulberry32). */
export function seeded(seed = 1): () => number {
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
  combat: Combat;
  player: FakePlayer;
  stats: PlayerCombatStats;
  events: { type: keyof GameEvents; payload: any }[];
  of<K extends keyof GameEvents>(type: K): GameEvents[K][];
  run(seconds: number, each?: () => void): void;
  dispose(): void;
}

const ALL: (keyof GameEvents)[] = [
  'enemySpawned', 'enemyRemoved', 'enemyHit', 'enemyKilled', 'enemyAttack', 'enemyThreatEnded', 'aoeTelegraph',
  'puffReversed', 'projectileSpawned', 'projectileArmed', 'projectileHit', 'projectileRemoved', 'bossPhase', 'enemyLeftEdge', 'ramFenceBroken', 'graskAnchorCaught', 'crownGaleCounter',
];

export function harness(opts: { R?: number; world?: WorldQuery; level?: number; px?: number; pz?: number; seed?: number } = {}): Harness {
  const player = fakePlayer(opts.px ?? 0, opts.pz ?? 0);
  const stats = statsAt(opts.level ?? 3);
  const combat = createCombat({ world: opts.world ?? discWorld(opts.R ?? 20), player, stats: () => stats, rng: seeded(opts.seed ?? 7) });
  const events: { type: keyof GameEvents; payload: any }[] = [];
  const offs = ALL.map((t) => bus.on(t, (payload: any) => events.push({ type: t, payload })));
  return {
    combat,
    player,
    stats,
    events,
    of(type) {
      return events.filter((e) => e.type === type).map((e) => e.payload);
    },
    run(seconds, each) {
      const n = Math.round(seconds * 60);
      for (let i = 0; i < n; i++) {
        combat.update(1 / 60);
        each?.();
      }
    },
    dispose() {
      for (const off of offs) off();
    },
  };
}

export const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
