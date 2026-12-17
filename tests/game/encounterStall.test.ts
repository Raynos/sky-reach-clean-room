/**
 * The Windfall raid (mq04 "Defeat the kite raiders") on the REAL world,
 * headless: the lookout site sits on the mound's crown beside the lookout
 * tower, and the ground round the mound's foot is 6-9 m lower. A hunter who
 * waits down there, a few metres aside of the site and well inside the
 * encounter's start radius, swinging at whatever reaches her, must not be
 * left with a raider that never comes: wave 2 is centred 2 m from the tower,
 * and its raiders can land on the tower's spiral ramp or in its drum, where
 * the AI (straight at her, refusing every drop) can never close on her; and
 * a wave-1 raider chasing her straight across the crown climbs onto the ramp
 * the same way. Edge-blocked, 6-14 m above her, it cannot swing at her (melee
 * wants |dy| <= 2.5) and she is inside its leash, so it stays in 'chase' for
 * ever. Encounter groups now hold her (combat: SpawnGroup.hold), and such a
 * straggler is brought down to her after STRAGGLER_AFTER seconds.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import { createCombat } from '../../src/game/combat';
import { STRAGGLER_AFTER } from '../../src/game/combat/combat';
import type { Mob } from '../../src/game/combat/types';
import type { Enemy, IncomingHit, MeleeSweep, Platform, PlayerMode } from '../../src/game/contracts';
import { ENCOUNTERS } from '../../src/game/data/spawns';
import { createDirector } from '../../src/game/director';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld, printOut } from '../world/harness';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const PRINT = !!env?.STALL_PRINT;
const DT = 1 / 60;

interface Outcome {
  /** Seconds from the encounter's start to encounterCleared (Infinity: never). */
  clearedAt: number;
  /** Longest stretch (s) a living raider stayed out of her reach (not engaged, or > 4 m aside / > 2.5 m above or below). */
  worstAway: number;
  worstWho: string;
  /** Where the player stood, relative to the site. */
  dy: number;
  rows: string[];
}

/** Stand at `spot` (metres from the site, xz) on the ground and fight the raid from there for `seconds`. */
async function raidFrom(spot: [number, number], seed: number, seconds: number): Promise<Outcome> {
  const B = await buildRealWorld();
  const rpg = createRpg({ storage: memoryStorage(), rng: seeded(5), now: () => 0, autoload: false });
  const pos = new Vector3();
  const player = {
    pos, vel: new Vector3(), yaw: 0, radius: 0.4, height: 1.8, mode: 'foot' as PlayerMode, platform: null as Platform | null,
    // she dodges everything: this is about whether they come, not about her health
    invulnerable: true, frozen: false, launched: false,
    get alive() { return player.mode !== 'dead'; },
    applyHit(_h: IncomingHit) { return false; },
    teleport(p: Vector3) { pos.copy(p); },
    revive(p: Vector3) { player.mode = 'foot'; pos.copy(p); },
    die() { player.mode = 'dead'; },
    rideGust() {},
  };
  const combat = createCombat({ world: B.physics, player, stats: () => rpg.combatStats(), rng: seeded(seed) });
  const noop = () => undefined;
  const fx = new Proxy({}, { get: () => noop }) as ZoneCtx['fx'];
  B.zone.bind({ player: player as unknown as ZoneCtx['player'], combat, rpg, fx });
  const director = createDirector(
    { rpg, combat, sites: B.sites, player, input: { pressed: () => false }, islands: B.world.byId, world: B.physics },
    { storage: memoryStorage(), rng: seeded(seed + 12), happenings: false },
  );
  rpg.dev.setLevel(6);
  for (let g = 0; g < 80; g++) {
    const qp = rpg.quests.progress('mq04');
    if (qp && rpg.quests.currentStep(qp)?.id === 'raid') break;
    rpg.dev.completeStep();
  }
  const site = B.sites.get('windfall_lookout')!;
  const sx = site.pos.x + spot[0], sz = site.pos.z + spot[1];
  pos.set(sx, B.physics.groundY(sx, sz, site.pos.y + 2, 30)!, sz);
  const startR = ENCOUNTERS.find((e) => e.id === 'windfall_raid')!.startRadius!;
  expect(pos.distanceTo(site.pos)).toBeLessThan(startR - 20);

  let started = -1, cleared = Infinity;
  const offs = [
    bus.on('encounterStarted', (p) => { if (p.id === 'windfall_raid') started = t; }),
    bus.on('encounterCleared', (p) => { if (p.id === 'windfall_raid') cleared = t; }),
  ];
  // her swings: a full circle round her, 3.2 m out, her own level only
  const sweep: MeleeSweep = {
    origin: new Vector3(), dir: new Vector3(1, 0, 0), range: 3.2, arcDeg: 360, height: 1.6,
    power: 6, knock: 0, lift: 0, stagger: 0, tag: 'glaive',
  };
  const away = new Map<Enemy, number>();
  let worstAway = 0, worstWho = '';
  const rows: string[] = [];
  let t = 0;
  try {
    for (let i = 0; i < seconds * 60 && cleared === Infinity; i++) {
      B.physics.step(DT);
      B.sites.update();
      combat.update(DT);
      rpg.update(DT);
      director.update(DT);
      B.zone.update(DT);
      t += DT;
      if (i % 30 === 0) {
        sweep.origin.set(pos.x, pos.y + 1, pos.z);
        combat.playerMelee(sweep);
      }
      for (const e of combat.enemies) {
        if (!e.alive || !e.spawnId.startsWith('windfall_raid')) continue;
        const near = e.engaged && Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z) <= 4 && Math.abs(e.pos.y - pos.y) <= 2.5;
        const a = near || e.state === 'spawn' ? 0 : (away.get(e) ?? 0) + DT;
        away.set(e, a);
        if (a > worstAway) {
          worstAway = a;
          const m = e as Mob;
          worstWho = `${e.spawnId}#${e.id} ${e.state}${m.edgeBlocked ? ' edge-blocked' : ''}${m.wallHit ? ' walled' : ''} at ${e.pos.toArray().map((n) => n.toFixed(1))}, home ${m.home.toArray().map((n) => n.toFixed(1))}`;
        }
      }
      if (PRINT && i % 300 === 0) {
        rows.push(`t=${t.toFixed(0)}`);
        for (const e of combat.enemies) {
          if (!e.alive || !e.spawnId.startsWith('windfall_raid')) continue;
          rows.push(`  ${e.spawnId}#${e.id} ${e.state} eng=${e.engaged} at ${e.pos.toArray().map((n) => n.toFixed(1))} aside ${Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z).toFixed(1)} dy ${(e.pos.y - pos.y).toFixed(1)}`);
        }
      }
    }
  } finally {
    for (const off of offs) off();
    director.dispose();
    rpg.dispose();
  }
  return { clearedAt: started >= 0 ? cleared - started : Infinity, worstAway, worstWho, dy: pos.y - site.pos.y, rows };
}

describe('windfall_raid fought from the foot of the lookout mound', () => {
  // Follow the two old approach rays past the rebuilt landing. Twelve
  // metres west and southeast give at least five metres of height loss.
  // The original positions on the new shoulder are checked separately.
  const cases: [[number, number], number][] = [
    [[10, -6], 16],
    [[-12, 0], 16],
    [[9.6, 7.2], 16],
    [[0, 9], 16],
    [[10, -6], 3],
    [[-12, 0], 9],
  ];
  it.each(cases)('standing %j below the site (seed %i): every raider comes to her and the raid clears', async (spot, seed) => {
    const o = await raidFrom(spot, seed, 150);
    if (PRINT) printOut([`spot ${spot} seed ${seed}: dy ${o.dy.toFixed(1)} cleared ${o.clearedAt.toFixed(1)} s, worst away ${o.worstAway.toFixed(1)} s (${o.worstWho})`, ...o.rows].join('\n'));
    expect(o.dy).toBeLessThan(-5);
    // before the fix: 137-147 s (edge-blocked on the ramp, the tower top or in the drum, 'chase' to the end)
    // after: STRAGGLER_AFTER once it is stuck, plus however long it walked in before it got stuck
    expect(o.worstAway, o.worstWho).toBeLessThan(STRAGGLER_AFTER + 6);
    expect(o.clearedAt).toBeLessThan(90);
  }, 60000);
});

describe('original raid positions on the rebuilt lookout shoulder', () => {
  const cases: [[number, number], number][] = [[[-8, 0], 16], [[8, 6], 16], [[-8, 0], 9]];
  it.each(cases)('answers a low player at %j (seed %i) after the approach changed', async (spot, seed) => {
    const o = await raidFrom(spot, seed, 150);
    expect(o.dy).toBeLessThan(-2.5);
    expect(o.worstAway, o.worstWho).toBeLessThan(STRAGGLER_AFTER + 6);
    expect(o.clearedAt).toBeLessThan(90);
  }, 60000);
});
