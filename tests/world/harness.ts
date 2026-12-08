/**
 * Build the real world headlessly: islands, the hand-made zone, flora and
 * colliders, everything Game's constructor builds before the player exists
 * (see src/game/game.ts), minus the renderer, the grass and the player.
 */
import { Scene, Vector3 } from 'three';
import { Physics } from '../../src/core/physics';
import { createCombat, type Combat } from '../../src/game/combat';
import type { IncomingHit, Platform, PlayerMode } from '../../src/game/contracts';
import { createDirector, type Director } from '../../src/game/director';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { Flows } from '../../src/world/flow';
import { ZONE } from '../../src/world/layout';
import { Sites } from '../../src/world/sites';
import { World } from '../../src/world/world';
import { Zone } from '../../src/world/zone';

export interface BuiltWorld {
  scene: Scene;
  world: World;
  physics: Physics;
  flows: Flows;
  sites: Sites;
  zone: Zone;
}

/** What Game's constructor does up to the colliders, without a renderer. */
export async function buildRealWorld(o: { grassDensity?: number } = {}): Promise<BuiltWorld> {
  const physics = await Physics.create(ZONE.cloudY);
  const scene = new Scene();
  const flows = new Flows();
  const sites = new Sites();
  // grass is view-only (and its own rng stream runs after flora), so skip it
  const world = new World(scene, { grassDensity: o.grassDensity ?? 0 });
  for (const isl of world.islands) {
    const d = isl.def;
    sites.set(d.id, new Vector3(d.x, isl.topY(d.x, d.z) ?? d.y, d.z), { radius: d.r, halfHeight: 34, yaw: Math.PI / 2 });
  }
  const zone = new Zone({ scene, world, physics, sites, flows });
  zone.build();
  world.dress();
  for (const isl of world.islands) physics.addTrimesh(isl.colliderVerts, isl.colliderIndices, { surface: 'grass' });
  for (const isl of world.rockIslands) physics.addTrimesh(isl.colliderVerts, isl.colliderIndices, { surface: 'stone' });
  for (const t of world.trunkColliders) {
    physics.addCylinder(t.x, t.y - 0.3, t.z, t.r, t.h + 0.3);
    if (t.cap) physics.addCylinder(t.cap.x, t.cap.y, t.cap.z, t.cap.r, t.cap.h);
  }
  physics.windFn = flows.windAt;
  physics.step(1 / 60);
  sites.update();
  return { scene, world, physics, flows, sites, zone };
}

/** A scripted hero for the real world: no capsule, she is where she is put (riding `platform` if set). */
export interface StandIn {
  pos: Vector3;
  vel: Vector3;
  yaw: number;
  radius: number;
  height: number;
  mode: PlayerMode;
  platform: Platform | null;
  invulnerable: boolean;
  frozen: boolean;
  launched: boolean;
  readonly alive: boolean;
  applyHit(h: IncomingHit): boolean;
  teleport(p: Vector3, yaw?: number): void;
  revive(p: Vector3, yaw: number): void;
  die(): void;
  rideGust(): void;
}

export interface Bound {
  player: StandIn;
  rpg: Rpg;
  combat: Combat;
  /** Null with `director: false`. */
  director: Director | null;
  /** Advance at 60 Hz in Game.frame's order (physics, carry, sites, combat, rpg, director, zone). */
  run(seconds: number, each?: () => void): void;
}

/**
 * The real rpg, combat, director and zone ticks around a stand-in hero
 * (invulnerable, at the zone's start), as tests/world/ways.test.ts sets them up.
 */
export function bindStandIn(B: BuiltWorld, o: { director?: boolean } = {}): Bound {
  const rpg = createRpg({ storage: memoryStorage(), rng: seeded(5), now: () => 0, autoload: false });
  const pos = B.zone.start.clone();
  const player: StandIn = {
    pos, vel: new Vector3(), yaw: 0, radius: 0.4, height: 1.8, mode: 'foot', platform: null, invulnerable: true, frozen: false, launched: false,
    get alive() {
      return player.mode !== 'dead';
    },
    applyHit: () => false,
    teleport(p, yaw) {
      pos.copy(p);
      player.vel.set(0, 0, 0);
      player.platform = null;
      if (yaw !== undefined) player.yaw = yaw;
    },
    revive(p, yaw) {
      player.mode = 'foot';
      player.teleport(p, yaw);
    },
    die() {
      player.mode = 'dead';
    },
    rideGust() {},
  };
  const combat = createCombat({ world: B.physics, player, stats: () => rpg.combatStats(), rng: seeded(16) });
  const noop = () => undefined;
  B.zone.bind({ player: player as unknown as ZoneCtx['player'], combat, rpg, fx: new Proxy({}, { get: () => noop }) as ZoneCtx['fx'] });
  const director = o.director === false ? null : createDirector(
    { rpg, combat, sites: B.sites, player, input: { pressed: () => false }, islands: B.world.byId, world: B.physics, ways: B.zone.ways },
    { storage: memoryStorage(), rng: seeded(28), happenings: false, ambient: [] },
  );
  const DT = 1 / 60;
  const run = (seconds: number, each?: () => void) => {
    const n = Math.max(1, Math.round(seconds / DT));
    for (let i = 0; i < n; i++) {
      B.physics.step(DT);
      if (player.platform) player.platform.carry(player.pos);
      B.sites.update();
      combat.update(DT);
      rpg.update(DT);
      director?.update(DT);
      B.zone.update(DT);
      each?.();
    }
  };
  return { player, rpg, combat, director, run };
}

/** Write straight to stdout (vitest hides console output of passing tests). */
export function printOut(text: string): void {
  const out = (globalThis as { process?: { stdout?: { write(s: string): unknown } } }).process?.stdout;
  if (out) out.write(`${text}\n`);
  else console.log(text);
}
