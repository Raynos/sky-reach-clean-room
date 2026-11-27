/**
 * Integration rig: a real rpg + a real combat system on the shared global bus,
 * a flat-disc world and a scripted player whose hits go through rpg.takeDamage.
 */
import { Vector3 } from 'three';
import { bus, type GameEvents } from '../../src/core/events';
import type { Enemy, IncomingHit, MeleeSweep, PlayerMode, PlayerPort } from '../../src/game/contracts';
import { createCombat, zephraLockPos, type Combat } from '../../src/game/combat';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { discWorld, ISLAND_Y, seeded } from '../combat/helpers';

export { ISLAND_Y } from '../combat/helpers';

export interface ScriptedPlayer extends PlayerPort {
  pos: Vector3;
  vel: Vector3;
  mode: PlayerMode;
  invulnerable: boolean;
}

export interface Rig {
  rpg: Rpg;
  combat: Combat;
  player: ScriptedPlayer;
  /** Every event of the listed types, in order. */
  log: { type: keyof GameEvents; payload: any }[];
  of<K extends keyof GameEvents>(type: K): GameEvents[K][];
  /** Advance combat + rpg by `seconds` at 60 Hz. */
  run(seconds: number, each?: () => void): void;
  /** A light hit of the equipped melee weapon at `e` (pinned 1.5 m in front of the player). */
  swing(e: Enemy): number;
  /** Spawn `defId` next to the player and swing until it dies. Returns the swings it took. */
  fight(defId: string, level: number, spawnId?: string): number;
  /** Sustained damage on a boss (and its adds) until `done()`; handles Vane's Zephra phase with bolts. */
  bossFight(defId: string, level: number, spawnId: string): Enemy;
  dispose(): void;
}

const LOGGED: (keyof GameEvents)[] = [
  'enemySpawned', 'enemyKilled', 'enemyHit', 'bossPhase', 'enemyLeftEdge', 'xpGained', 'levelUp', 'lootDropped',
  'lootCollected', 'playerDamaged', 'playerDied', 'questCompleted', 'questStepChanged', 'itemAdded',
];

export function makeRig(o: { seed?: number } = {}): Rig {
  const rpg = createRpg({ storage: memoryStorage(), rng: seeded(o.seed ?? 3), now: () => 0, autoload: false });
  const player: ScriptedPlayer = {
    pos: new Vector3(0, ISLAND_Y, 0),
    vel: new Vector3(),
    yaw: 0,
    radius: 0.4,
    height: 1.8,
    mode: 'foot',
    get alive() {
      return !rpg.dead;
    },
    invulnerable: false,
    platform: null,
    applyHit(h: IncomingHit) {
      if (player.invulnerable || rpg.dead) return false;
      rpg.takeDamage(h.damage, h.source);
      return true;
    },
  };
  const combat = createCombat({ world: discWorld(220), player, stats: () => rpg.combatStats(), rng: seeded((o.seed ?? 3) + 11) });
  const log: Rig['log'] = [];
  const offs = LOGGED.map((t) => bus.on(t, (payload: any) => log.push({ type: t, payload })));
  // the view flies every drop to the player and then reports the pickup
  offs.push(bus.on('lootDropped', (p) => rpg.collectLoot(p.dropId)));

  const dt = 1 / 60;
  const run = (seconds: number, each?: () => void) => {
    const n = Math.round(seconds * 60);
    for (let i = 0; i < n; i++) {
      combat.update(dt);
      rpg.update(dt);
      each?.();
    }
  };

  const sweep: MeleeSweep = {
    origin: new Vector3(), dir: new Vector3(1, 0, 0), range: 2.6, arcDeg: 110, height: 1.5,
    power: 1, knock: 3, lift: 0, stagger: 0.1, tag: 'fan',
  };
  const swing = (e: Enemy) => {
    e.pos.set(player.pos.x + 1.5, ISLAND_Y, player.pos.z);
    e.vel.set(0, 0, 0);
    sweep.origin.set(player.pos.x, ISLAND_Y + 1, player.pos.z);
    sweep.tag = rpg.weapon('melee')?.weaponClass ?? 'fan';
    return combat.playerMelee(sweep);
  };

  const fight = (defId: string, level: number, spawnId = '') => {
    if (rpg.dead) rpg.respawn();
    rpg.heal(rpg.maxHp); // rested between fights
    const e = combat.spawnOne(defId, new Vector3(player.pos.x + 1.5, ISLAND_Y, player.pos.z), level, { spawnId, engaged: true });
    let n = 0;
    while (e.alive && n < 40) {
      swing(e);
      n++;
      if (e.alive) run(0.2);
    }
    if (e.alive) throw new Error(`${defId} L${level} survived ${n} swings`);
    run(1); // death animation, removal
    return n;
  };

  const big: MeleeSweep = {
    origin: new Vector3(), dir: new Vector3(1, 0, 0), range: 60, arcDeg: 360, height: 30,
    power: 1, knock: 0, lift: 0, stagger: 0, tag: 'glaive',
  };
  const lp = new Vector3();
  const bossFight = (defId: string, level: number, spawnId: string) => {
    player.invulnerable = true; // perfect dodging: this checks the boss scripts, not survival
    const b = combat.spawnOne(defId, new Vector3(player.pos.x, ISLAND_Y, player.pos.z + 6), level, { spawnId });
    for (let t = 0; t < 4000 && b.alive; t++) {
      big.origin.set(player.pos.x, ISLAND_Y + 1, player.pos.z);
      combat.playerMelee(big);
      const z = combat.enemies.find((e) => e.kind === 'zephra' && e.alive);
      if (z) {
        // shoot the nearest unbroken chain-lock with full-pump bolts from just below it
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
    player.invulnerable = false;
    return b;
  };

  return {
    rpg,
    combat,
    player,
    log,
    of(type) {
      return log.filter((e) => e.type === type).map((e) => e.payload);
    },
    run,
    swing,
    fight,
    bossFight,
    dispose() {
      for (const off of offs) off();
      rpg.dispose();
    },
  };
}
