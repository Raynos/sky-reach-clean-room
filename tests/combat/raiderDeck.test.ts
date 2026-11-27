/**
 * Kite raiders gliding onto a moving deck: the glide path (home, aux, aux2)
 * rides with the platform, so the raider lands where the deck is now, not
 * where it was when he set off.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { Vector3 } from 'three';
import type { Platform } from '../../src/game/contracts';
import type { Mob } from '../../src/game/combat/types';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | null = null;
afterEach(() => {
  h?.dispose();
  h = null;
});

const DT = 1 / 60;
/** Deck velocity (m/s); the harness steps combat at exactly one 1/60 s tick per frame. */
const DECK_VEL = v(6, 0, 2);

/** A platform moving at a constant velocity: every carry shifts by DECK_VEL * DT. */
function movingDeck(): Platform {
  return {
    id: 'test_ferry',
    carry(pos: Vector3) {
      pos.addScaledVector(DECK_VEL, DT);
      return 0;
    },
  };
}

interface Landing {
  /** The mob's home (landing spot) right after it spawned. */
  home0: Vector3;
  /** Where the mob stood on the tick its glide ended. */
  landed: Vector3 | null;
  /** Ticks from spawn to the end of the glide (inclusive). */
  ticks: number;
}

/** Spawn a kite raider group arriving from `arriveFrom` and run each raider until its glide ends. */
function glideIn(platform: Platform | null): { raiders: Mob[]; landings: Landing[] } {
  h = harness({ R: 200, level: 4, px: 0, pz: 0 });
  const { combat } = h;
  combat.addSpawnGroup({
    id: 'raid', defId: 'kite_raider', center: v(0, ISLAND_Y, 0), radius: 4, count: 3, level: 4,
    respawn: 0, rareChance: 0, dormant: true, arriveFrom: v(0, 20, -40), platform,
  });
  combat.activateGroup('raid');
  const raiders = [...combat.enemies] as Mob[];
  const landings: Landing[] = raiders.map((e) => {
    expect(e.state).toBe('spawn');
    expect(e.attackId).toBe('glide');
    return { home0: e.home.clone(), landed: null, ticks: 0 };
  });
  for (let i = 0; i < 6 * 60 && landings.some((l) => !l.landed); i++) {
    combat.update(DT);
    raiders.forEach((e, k) => {
      const l = landings[k];
      if (l.landed) return;
      l.ticks++;
      if (e.state !== 'spawn') l.landed = e.pos.clone();
    });
  }
  return { raiders, landings };
}

describe('kite raiders gliding onto a moving deck', () => {
  it('land on the carried landing spot, where the deck is when the glide ends', () => {
    const { raiders, landings } = glideIn(movingDeck());
    expect(raiders.length).toBe(3);
    for (const l of landings) {
      expect(l.landed).not.toBeNull();
      const expected = l.home0.clone().addScaledVector(DECK_VEL, DT * l.ticks);
      expect(l.landed!.distanceTo(expected)).toBeLessThan(0.05);
      // and well away from the spawn-time spot (glides last 2.5-5 s at ~6.3 m/s)
      expect(l.landed!.distanceTo(l.home0)).toBeGreaterThan(10);
    }
    for (const e of raiders) expect(e.grounded).toBe(true);
  });

  it('without a platform the landing spot is the spawn-time spot', () => {
    const { raiders, landings } = glideIn(null);
    expect(raiders.length).toBe(3);
    for (const l of landings) {
      expect(l.landed).not.toBeNull();
      expect(l.landed!.distanceTo(l.home0)).toBeLessThan(0.05);
    }
    for (const e of raiders) expect(e.grounded).toBe(true);
  });
});
