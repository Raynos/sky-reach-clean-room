/**
 * Director rig: real rpg + real combat on the global bus, a flat disc world
 * (y = 100, radius 230), a Sites registry the test populates, fake islands
 * and a scripted player whose hits go through rpg.takeDamage.
 */
import { Vector3 } from 'three';
import { bus, type GameEvents } from '../../src/core/events';
import type { Enemy, IncomingHit, MeleeSweep, PlayerMode } from '../../src/game/contracts';
import { createCombat, zephraLockPos, type Combat } from '../../src/game/combat';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { Sites, type InteractKind } from '../../src/world/sites';
import { createDirector, type Director, type DirectorIsland, type DirectorPlayer } from '../../src/game/director';
import { AMBIENT_SPAWNS, type AmbientSpawn } from '../../src/game/data/spawns';
import { discWorld, ISLAND_Y, seeded } from '../combat/helpers';
import type { Platform, PlayerPort } from '../../src/game/contracts';

export { ISLAND_Y };
export const DISC_R = 230;

export interface RigPlayer extends DirectorPlayer, PlayerPort {
  pos: Vector3;
  vel: Vector3;
  yaw: number;
  mode: PlayerMode;
  /** The deck she stands on (a test sets it to stand her on a ship). */
  platform: Platform | null;
  invulnerable: boolean;
  frozen: boolean;
  readonly alive: boolean;
}

export interface Rig {
  rpg: Rpg;
  combat: Combat;
  sites: Sites;
  player: RigPlayer;
  director: Director;
  islands: Map<string, DirectorIsland>;
  rpgStorage: ReturnType<typeof memoryStorage>;
  dirStorage: ReturnType<typeof memoryStorage>;
  log: { type: keyof GameEvents; payload: any }[];
  of<K extends keyof GameEvents>(type: K): GameEvents[K][];
  /** Press interact on the next director update. */
  press(): void;
  /** Advance everything by `seconds` at 60 Hz. */
  run(seconds: number, each?: () => void): void;
  /** Put the player at (x, z) on the ground. */
  at(x: number, z: number): void;
  /** Stand on a site. */
  goto(siteId: string): void;
  /** Walk onto an interactable and press interact. */
  use(id: string): void;
  /** Talk to an npc and close the dialog. */
  talk(npcId: string): void;
  /** Kill every live enemy whose spawnId starts with `prefix` (walks to each and hits hard). */
  kill(prefix: string, maxSeconds?: number): number;
  /** Fight a boss with sustained damage until it dies (handles Zephra's locks). */
  bossKill(spawnId: string): Enemy;
  site(id: string, x: number, z: number, radius?: number, yaw?: number): void;
  npc(id: string, x: number, z: number, kind?: InteractKind): void;
  dispose(): void;
}

const LOGGED: (keyof GameEvents)[] = [
  'locationReached', 'zoneEntered', 'zoneLeft', 'npcTalked', 'interacted', 'questFlag', 'encounterCleared',
  'encounterStarted', 'encounterWave', 'encounterReset', 'promptChanged', 'lootOrbSpawned', 'lootOrbCollected',
  'lootDropped', 'lootCollected', 'respawnBegin', 'playerRespawned', 'bossEngaged', 'bossCleared', 'bossDisengaged', 'galeSignal',
  'enemyKilled', 'questStepChanged', 'questCompleted', 'marksChanged', 'playerDied', 'dialogChanged',
  'crownFallCaught', 'zephraLockBroken',
];

export interface RigOptions {
  seed?: number;
  ambient?: readonly AmbientSpawn[];
  /** Island id → (x, z) on the disc. */
  islands?: Record<string, [number, number]>;
  rpgStorage?: ReturnType<typeof memoryStorage>;
  dirStorage?: ReturnType<typeof memoryStorage>;
  /** Run the happening scheduler (default false). */
  happenings?: boolean;
}

export function ambient(...ids: string[]): AmbientSpawn[] {
  return ids.map((id) => {
    const a = AMBIENT_SPAWNS.find((x) => x.id === id);
    if (!a) throw new Error(`no ambient spawn ${id}`);
    return a;
  });
}

export function makeRig(o: RigOptions = {}): Rig {
  const seed = o.seed ?? 7;
  const rpgStorage = o.rpgStorage ?? memoryStorage();
  const dirStorage = o.dirStorage ?? memoryStorage();
  const rpg = createRpg({ storage: rpgStorage, rng: seeded(seed), now: () => 0, autoload: false });
  const world = discWorld(DISC_R);
  const sites = new Sites();
  const pos = new Vector3(0, ISLAND_Y, 0);
  const player: RigPlayer = {
    pos,
    vel: new Vector3(),
    yaw: 0,
    radius: 0.4,
    height: 1.8,
    mode: 'foot',
    platform: null,
    invulnerable: false,
    frozen: false,
    get alive() {
      return player.mode !== 'dead';
    },
    applyHit(h: IncomingHit) {
      if (player.invulnerable || player.mode === 'dead' || rpg.dead) return false;
      rpg.takeDamage(h.damage, h.source);
      if (rpg.dead) player.die();
      return true;
    },
    teleport(p: Vector3, yaw?: number) {
      pos.copy(p);
      player.vel.set(0, 0, 0);
      if (yaw !== undefined) player.yaw = yaw;
    },
    revive(p: Vector3, yaw: number) {
      player.mode = 'foot';
      player.teleport(p, yaw);
    },
    die() {
      player.mode = 'dead';
    },
  };
  const combat = createCombat({ world, player, stats: () => rpg.combatStats(), rng: seeded(seed + 11) });

  const islands = new Map<string, DirectorIsland>();
  for (const [id, [x, z]] of Object.entries(o.islands ?? {})) {
    const def = { x, y: ISLAND_Y, z, r: 20, tier: 'road' };
    islands.set(id, {
      def,
      topY: (wx, wz) => (Math.hypot(wx - x, wz - z) <= def.r && Math.hypot(wx, wz) <= DISC_R ? ISLAND_Y : null),
    });
  }

  let pressed = false;
  const input = { pressed: (a: 'interact') => a === 'interact' && pressed };
  const director = createDirector(
    { rpg, combat, sites, player, input, islands, world },
    { storage: dirStorage, rng: seeded(seed + 23), ambient: o.ambient ?? [], happenings: o.happenings ?? false },
  );

  const log: Rig['log'] = [];
  const offs = LOGGED.map((t) => bus.on(t, (payload: any) => log.push({ type: t, payload })));

  const dt = 1 / 60;
  const run = (seconds: number, each?: () => void) => {
    const n = Math.max(1, Math.round(seconds * 60));
    for (let i = 0; i < n; i++) {
      sites.update();
      combat.update(dt);
      rpg.update(dt);
      director.update(dt);
      pressed = false;
      each?.();
    }
  };
  const at = (x: number, z: number) => player.teleport(new Vector3(x, ISLAND_Y, z));
  const goto = (id: string) => {
    const s = sites.get(id);
    if (!s) throw new Error(`no site ${id}`);
    player.teleport(s.pos.clone());
    run(0.1);
  };
  const use = (id: string) => {
    const it = sites.interactable(id);
    if (!it) throw new Error(`no interactable ${id}`);
    player.teleport(it.pos.clone().add(new Vector3(0.5, 0, 0)));
    run(2 / 60);
    if (director.prompt !== it) throw new Error(`no prompt for ${id} (prompt: ${director.prompt?.id ?? 'none'})`);
    pressed = true;
    run(1 / 60);
  };
  const talk = (npcId: string) => {
    use(npcId);
    if (!rpg.dialog.current) throw new Error(`no dialog with ${npcId}`);
    rpg.dialog.close();
    run(1 / 60);
  };

  const sweep: MeleeSweep = {
    origin: new Vector3(), dir: new Vector3(1, 0, 0), range: 5, arcDeg: 360, height: 30,
    power: 40, knock: 0, lift: 0, stagger: 0, tag: 'glaive',
  };
  const hitAround = () => {
    sweep.origin.set(pos.x, pos.y + 1, pos.z);
    return combat.playerMelee(sweep);
  };
  const kill = (prefix: string, maxSeconds = 60) => {
    let kills = 0;
    const was = player.invulnerable;
    player.invulnerable = true;
    for (let t = 0; t < maxSeconds * 4; t++) {
      const target = combat.enemies.find((e) => e.alive && e.spawnId.startsWith(prefix));
      if (!target) break;
      player.teleport(new Vector3(target.pos.x - 1.5, ISLAND_Y, target.pos.z));
      if (hitAround() > 0) kills++;
      run(0.25);
    }
    player.invulnerable = was;
    run(0.5);
    return kills;
  };
  const lp = new Vector3();
  const big: MeleeSweep = { ...sweep, range: 60, power: 1, origin: new Vector3() };
  const bossKill = (spawnId: string) => {
    const was = player.invulnerable;
    player.invulnerable = true;
    let boss: Enemy | undefined;
    for (let t = 0; t < 4000; t++) {
      boss = combat.enemies.find((e) => e.spawnId === spawnId && e.rank === 'boss');
      if (!boss) throw new Error(`no boss ${spawnId}`);
      if (!boss.alive) break;
      big.origin.set(pos.x, pos.y + 1, pos.z);
      combat.playerMelee(big);
      const z = combat.enemies.find((e) => e.kind === 'zephra' && e.alive);
      if (z) {
        for (let i = 0; i < 3; i++) {
          if ((z.fx[`lock${i}`] ?? 0) <= 0) continue;
          zephraLockPos(z, i, lp);
          combat.playerShoot({ kind: 'bolt', origin: new Vector3(lp.x, lp.y - 3, lp.z), dir: new Vector3(0, 1, 0), charge: 1 });
          break;
        }
      }
      run(0.25);
    }
    run(4);
    player.invulnerable = was;
    return boss!;
  };

  return {
    rpg, combat, sites, player, director, islands, rpgStorage, dirStorage, log,
    of(type) {
      return log.filter((e) => e.type === type).map((e) => e.payload);
    },
    press() {
      pressed = true;
    },
    run, at, goto, use, talk, kill, bossKill,
    site(id, x, z, radius = 8, yaw = 0) {
      sites.set(id, new Vector3(x, ISLAND_Y, z), { radius, yaw });
    },
    npc(id, x, z, kind = 'npc') {
      sites.addInteractable({ id, kind, pos: new Vector3(x, ISLAND_Y, z), name: id });
    },
    dispose() {
      for (const off of offs) off();
      director.dispose();
      rpg.dispose();
    },
  };
}

/** Advance the main quest with dev helpers until `questId`'s step `stepId` is current. */
export function advanceTo(rig: Rig, questId: string, stepId: string): void {
  const { rpg } = rig;
  for (let guard = 0; guard < 80; guard++) {
    const qp = rpg.quests.progress(questId);
    if (qp && rpg.quests.currentStep(qp)?.id === stepId) return;
    if (!rpg.dev.completeStep()) break;
  }
  throw new Error(`could not reach ${questId}/${stepId}`);
}
