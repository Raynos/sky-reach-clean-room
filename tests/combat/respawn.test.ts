/**
 * Respawn patience (src/game/combat/combat.ts): a killed slot does not come
 * back while the player is within RESPAWN_CLEAR of it, unless it is overdue
 * by RESPAWN_PATIENCE and she is at least RESPAWN_NEAR away.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { RESPAWN_CLEAR, RESPAWN_NEAR, RESPAWN_PATIENCE } from '../../src/game/combat/combat';
import type { Enemy } from '../../src/game/contracts';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

const RESPAWN = 10;

let h: Harness | null = null;
afterEach(() => {
  h?.dispose();
  h = null;
});

/** One goat on a big disc, killed; returns the slot's spawn point and a "has it come back" probe. */
function killedGoat(): { spot: { x: number; z: number }; back: () => boolean; at: (d: number) => void } {
  h = harness({ R: 150, px: 60, pz: 0 });
  const { combat, player } = h;
  combat.addSpawnGroup({ id: 'g', defId: 'goat', center: v(0, ISLAND_Y, 0), radius: 0.2, count: 1, level: 3, respawn: RESPAWN, rareChance: 0 });
  h.run(1);
  const goat = combat.enemies.find((e) => e.spawnId === 'g')!;
  expect(goat).toBeDefined();
  const spot = { x: goat.pos.x, z: goat.pos.z };
  goat.hp = 1;
  combat.playerMelee({
    origin: v(goat.pos.x - 1, ISLAND_Y + 1, goat.pos.z), dir: v(1, 0, 0), range: 3, arcDeg: 360, height: 3,
    power: 10, knock: 0, lift: 0, stagger: 0, tag: 'glaive',
  });
  expect(goat.alive).toBe(false);
  h.run(1.5); // the body is gone (due back RESPAWN s after the kill)
  expect(combat.enemies.filter((e: Enemy) => e.spawnId === 'g')).toHaveLength(0);
  return {
    spot,
    back: () => combat.enemies.some((e) => e.spawnId === 'g' && e.alive),
    // stand `d` m from the spawn point (along -x)
    at: (d) => void player.pos.set(spot.x - d, ISLAND_Y, spot.z),
  };
}

describe('respawn patience', () => {
  it('constants', () => {
    expect([RESPAWN_CLEAR, RESPAWN_PATIENCE, RESPAWN_NEAR]).toEqual([25, 20, 8]);
  });

  it('she is beyond RESPAWN_CLEAR: it comes back on time', () => {
    const g = killedGoat();
    g.at(RESPAWN_CLEAR + 5);
    // killedGoat returns 1.5 s after the kill: due RESPAWN - 1.5 s from here
    h!.run(RESPAWN - 1.5 - 0.5);
    expect(g.back()).toBe(false);
    h!.run(1);
    expect(g.back()).toBe(true);
  });

  it('she is inside RESPAWN_CLEAR (but not within RESPAWN_NEAR): it waits while it is less than RESPAWN_PATIENCE overdue...', () => {
    const g = killedGoat();
    g.at((RESPAWN_CLEAR + RESPAWN_NEAR) / 2);
    h!.run(RESPAWN - 1.5 + RESPAWN_PATIENCE - 1);
    expect(g.back()).toBe(false);
  });

  it('...and comes back once it is RESPAWN_PATIENCE overdue, with her still there', () => {
    const g = killedGoat();
    g.at((RESPAWN_CLEAR + RESPAWN_NEAR) / 2);
    h!.run(RESPAWN - 1.5 + RESPAWN_PATIENCE + 1);
    expect(g.back()).toBe(true);
  });

  it('she is within RESPAWN_NEAR: never, however overdue, until she steps back past RESPAWN_NEAR', () => {
    const g = killedGoat();
    g.at(RESPAWN_NEAR - 3);
    h!.run(RESPAWN + RESPAWN_PATIENCE * 3);
    expect(g.back()).toBe(false);
    g.at(RESPAWN_NEAR + 1);
    h!.run(0.1);
    expect(g.back()).toBe(true);
  });
});
