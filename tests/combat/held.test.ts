/**
 * Held groups (SpawnGroup.hold: encounters, galleries): while the player is
 * inside the hold, an activated group's members never leash or lose her,
 * and one that has not been fighting her for STRAGGLER_AFTER seconds
 * (stranded on a cliff above or below her) is brought to her. Ambient
 * groups keep their leash and are never moved.
 */
import { Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import { createCombat, type Combat } from '../../src/game/combat';
import { RECALL_MAX, RECALL_MIN, STRAGGLER_AFTER } from '../../src/game/combat/combat';
import type { Mob } from '../../src/game/combat/types';
import type { Platform, SpawnGroup, WorldQuery } from '../../src/game/contracts';
import { fakePlayer, ISLAND_Y, seeded, statsAt, v, type FakePlayer } from './helpers';

/** The plateau: a cliff-sided mesa 7 m above the ground disc, too steep for anything to walk up or down. */
const MESA = { x: 30, z: 0, r: 14, h: 7 };
const MESA_Y = ISLAND_Y + MESA.h;
const GROUND_R = 120;

function mesaWorld(mesaR = MESA.r): WorldQuery {
  const onMesa = (x: number, z: number) => Math.hypot(x - MESA.x, z - MESA.z) <= mesaR;
  return {
    cloudY: 12,
    groundY(x, z, yFrom, maxDrop = 6) {
      if (Math.hypot(x, z) > GROUND_R) return null;
      if (onMesa(x, z)) {
        // below the mesa top it is rock: nothing to stand on
        return yFrom >= MESA_Y && yFrom - MESA_Y <= maxDrop ? MESA_Y : null;
      }
      return yFrom >= ISLAND_Y && yFrom - ISLAND_Y <= maxDrop ? ISLAND_Y : null;
    },
    raycast: () => -1,
    lineOfSight: () => true,
    windAt: (_p, out) => out.set(0, 0, 0),
    locate: () => null,
  };
}

interface Rig {
  combat: Combat;
  player: FakePlayer;
  run(seconds: number, each?: (t: number) => void): void;
  dispose(): void;
}

let rig: Rig | null = null;
afterEach(() => {
  rig?.dispose();
  rig = null;
});

function makeRig(px: number, py: number, pz: number, mesaR = MESA.r): Rig {
  const player = fakePlayer(px, pz);
  player.pos.y = py;
  const stats = statsAt(8);
  const combat = createCombat({ world: mesaWorld(mesaR), player, stats: () => stats, rng: seeded(5) });
  let t = 0;
  const offs: (() => void)[] = [];
  return {
    combat,
    player,
    run(seconds, each) {
      const n = Math.round(seconds * 60);
      for (let i = 0; i < n; i++) {
        combat.update(1 / 60);
        t += 1 / 60;
        each?.(t);
      }
    },
    dispose() {
      for (const off of offs) off();
    },
  };
}

function group(id: string, defId: string, center: Vector3, count: number, o: Partial<SpawnGroup> = {}): SpawnGroup {
  return { id, defId, center, radius: 3, count, level: 8, respawn: 0, rareChance: 0, dormant: true, ...o };
}

const mobsOf = (c: Combat, id: string) => c.enemies.filter((e) => e.spawnId === id) as Mob[];
const aside = (m: Mob, p: Vector3) => Math.hypot(m.pos.x - p.x, m.pos.z - p.z);

/** Track one mob: when it first stood on the player's level within reach, and whether it ever jumped. */
function watch(m: Mob) {
  return { prev: m.pos.clone(), maxJump: 0, spawnsAfterFirst: 0, wasOut: m.state !== 'spawn' };
}

describe('a held group member stranded off her level is brought to her', () => {
  it.each([
    ['deckhand', 'reappears'],
    ['kite_raider', 'glides down'],
  ])('above her on the mesa: a %s %s beside her once STRAGGLER_AFTER has passed, then fights', (defId) => {
    // she waits at the mesa's foot, 7 m below its rim
    rig = makeRig(MESA.x - MESA.r - 4, ISLAND_Y, 0);
    const { combat, player } = rig;
    combat.addSpawnGroup(group('held', defId, v(MESA.x, MESA_Y, 0), 1, { hold: 50 }));
    combat.activateGroup('held');
    const [m] = mobsOf(combat, 'held');
    // it arrives on the mesa, runs at her and is stopped at the rim
    let outAt = -1, onRim = -1, landed = -1, landedAside = 0, hitAt = -1;
    rig.run(STRAGGLER_AFTER + 16, (t) => {
      if (outAt < 0 && m.state !== 'spawn') outAt = t;
      if (onRim < 0 && m.state === 'chase' && m.pos.y === MESA_Y && m.edgeBlocked) onRim = t;
      if (landed < 0 && outAt > 0 && m.state !== 'spawn' && m.grounded && m.pos.y === ISLAND_Y) {
        landed = t;
        landedAside = aside(m, player.pos);
      }
      if (hitAt < 0 && player.hits.length > 0) hitAt = t;
    });
    expect(outAt).toBeGreaterThan(0);
    expect(onRim).toBeGreaterThan(outAt);
    expect(landed).toBeGreaterThan(onRim);
    // stuck at the rim, not moved early (its last step nearer her was a moment before it got there)...
    expect(landed - onRim).toBeGreaterThan(STRAGGLER_AFTER - 0.6);
    // ...and brought down once STRAGGLER_AFTER has passed (+ a glide of at most 5 s)
    expect(landed - onRim).toBeLessThan(STRAGGLER_AFTER + (defId === 'kite_raider' ? 5.5 : 1));
    expect(landedAside).toBeGreaterThanOrEqual(RECALL_MIN - 0.5);
    expect(landedAside).toBeLessThanOrEqual(RECALL_MAX + 0.5);
    expect(m.alive && m.engaged).toBe(true);
    expect(hitAt).toBeGreaterThan(landed);
  });

  it('below her: she stands on the mesa, the deckhands at its foot are brought up onto it', () => {
    rig = makeRig(MESA.x, MESA_Y, 0);
    const { combat, player } = rig;
    combat.addSpawnGroup(group('held', 'deckhand', v(MESA.x - MESA.r - 6, ISLAND_Y, 0), 2, { hold: 50 }));
    combat.activateGroup('held');
    const ms = mobsOf(combat, 'held');
    rig.run(STRAGGLER_AFTER + 4);
    for (const m of ms) {
      expect(m.pos.y).toBe(MESA_Y);
      expect(aside(m, player.pos)).toBeLessThan(RECALL_MAX + 0.5);
      expect(m.engaged).toBe(true);
    }
  });

  it('never onto her, never over the void: with no ground at her level 8-12 m out it comes nearer, but not within 3.5 m', () => {
    // a small mesa top (radius 6): from its middle, 8-12 m out is the ground 7 m below
    const R = 6;
    rig = makeRig(MESA.x, MESA_Y, 0, R);
    const { combat, player } = rig;
    combat.addSpawnGroup(group('held', 'deckhand', v(MESA.x - R - 8, ISLAND_Y, 0), 3, { hold: 60 }));
    combat.activateGroup('held');
    const ms = mobsOf(combat, 'held');
    const firstOnMesa = new Map<Mob, number>();
    rig.run(STRAGGLER_AFTER + 3, () => {
      for (const m of ms) if (!firstOnMesa.has(m) && m.pos.y === MESA_Y) firstOnMesa.set(m, aside(m, player.pos));
    });
    for (const m of ms) {
      const d = firstOnMesa.get(m);
      expect(d).toBeDefined();
      expect(d!).toBeGreaterThanOrEqual(3.5);
      expect(d!).toBeLessThan(R);
      expect(m.alive).toBe(true);
    }
  });

  it('a held group riding a deck waits while she is off it, then glides to her onto her deck', () => {
    // the "deck" carries everything riding it 0.4 m/s along +z (the world under it is static and wide)
    const deck: Platform = { id: 'deck', carry: (p) => (p.z += 0.4 / 60, 0) };
    rig = makeRig(MESA.x, MESA_Y, 0);
    const { combat, player } = rig;
    combat.addSpawnGroup(group('held', 'kite_raider', v(MESA.x - MESA.r - 6, ISLAND_Y, 0), 1, { hold: 50, platform: deck }));
    combat.activateGroup('held');
    const [m] = mobsOf(combat, 'held');
    rig.run(STRAGGLER_AFTER + 6);
    // she is on the mesa with no platform: he stays below, riding his deck
    expect(m.pos.y).toBe(ISLAND_Y);
    expect(m.platform).toBe(deck);
    (player as { platform: Platform | null }).platform = deck;
    let glided = false;
    rig.run(8, () => {
      deck.carry(player.pos);
      if (m.state === 'spawn' && m.attackId === 'glide') glided = true;
    });
    expect(glided).toBe(true);
    expect(m.pos.y).toBe(MESA_Y);
    expect(m.platform).toBe(deck);
    expect(aside(m, player.pos)).toBeLessThan(RECALL_MAX + 1);
  });
});

describe('a held group that is fighting her is left alone', () => {
  it('raiders taking turns for the melee tokens and gunners at range: nothing reappears or jumps in 40 s', () => {
    rig = makeRig(0, ISLAND_Y, 0);
    const { combat } = rig;
    combat.addSpawnGroup(group('raiders', 'kite_raider', v(6, ISLAND_Y, 4), 4, { hold: 40 }));
    combat.addSpawnGroup(group('guns', 'gunner', v(-12, ISLAND_Y, -6), 2, { hold: 40 }));
    combat.activateGroup('raiders');
    combat.activateGroup('guns');
    const ms = [...mobsOf(combat, 'raiders'), ...mobsOf(combat, 'guns')];
    const w = ms.map(watch);
    let spawned = 0;
    const off = bus.on('enemySpawned', () => void spawned++);
    rig.run(40, () => {
      ms.forEach((m, i) => {
        const s = w[i];
        if (m.state !== 'spawn') s.wasOut = true;
        else if (s.wasOut) s.spawnsAfterFirst++;
        if (!m.kinematic) s.maxJump = Math.max(s.maxJump, m.pos.distanceTo(s.prev));
        s.prev.copy(m.pos);
      });
    });
    off();
    expect(spawned).toBe(0);
    for (const [i, m] of ms.entries()) {
      expect(m.alive).toBe(true);
      expect(w[i].spawnsAfterFirst).toBe(0);
      expect(w[i].maxJump).toBeLessThan(0.5);
    }
    expect(rig.player.hits.length).toBeGreaterThan(5);
  });
});

describe('leashes', () => {
  it('ambient mobs keep theirs: stranded on the mesa they stay there, and they go home when she runs', () => {
    rig = makeRig(MESA.x - MESA.r - 3, ISLAND_Y, 0);
    const { combat, player } = rig;
    // an ambient group (never activated): it wakes by distance
    combat.addSpawnGroup({ id: 'amb', defId: 'kite_raider', center: v(MESA.x - MESA.r + 3, MESA_Y, 0), radius: 2, count: 2, level: 8, respawn: 45, rareChance: 0 });
    rig.run(1);
    const ms = mobsOf(combat, 'amb');
    expect(ms).toHaveLength(2);
    rig.run(STRAGGLER_AFTER * 3);
    for (const m of ms) {
      expect(m.engaged).toBe(true);
      expect(m.pos.y).toBe(MESA_Y);
    }
    // she runs: past `lose` they give up and walk home
    player.pos.set(-40, ISLAND_Y, 0);
    rig.run(3);
    for (const m of ms) {
      expect(m.engaged).toBe(false);
      expect(['flee', 'idle', 'wander']).toContain(m.state);
    }
  });

  it('an activated group without a hold leashes exactly as before', () => {
    rig = makeRig(0, ISLAND_Y, 0);
    const { combat, player } = rig;
    combat.addSpawnGroup(group('forced', 'deckhand', v(5, ISLAND_Y, 0), 2));
    combat.activateGroup('forced');
    rig.run(3);
    player.pos.set(-70, ISLAND_Y, 0);
    rig.run(3);
    for (const m of mobsOf(combat, 'forced')) expect(m.engaged).toBe(false);
  });

  it('a held group follows her anywhere inside the hold, and leashes once she leaves it', () => {
    rig = makeRig(0, ISLAND_Y, 0);
    const { combat, player } = rig;
    combat.addSpawnGroup(group('held', 'deckhand', v(5, ISLAND_Y, 0), 2, { hold: 70 }));
    combat.activateGroup('held');
    const ms = mobsOf(combat, 'held');
    rig.run(3);
    // 60 m off: past `lose` (45-50 m) and the leash (45), inside the hold
    player.pos.set(-55, ISLAND_Y, 0);
    rig.run(20);
    for (const m of ms) {
      expect(m.engaged).toBe(true);
      expect(aside(m, player.pos)).toBeLessThan(6);
    }
    player.pos.set(-90, ISLAND_Y, 0);
    rig.run(3); // (a swing already started is finished first)
    for (const m of ms) expect(m.engaged).toBe(false);
  });
});
