/**
 * Nobody stands inside a boss: combat's separation() shoulders the hero out
 * of a boss's body by setting the outward part of her velocity (within
 * radius * 0.8 + her radius, at most 9 m/s, only while she is within the
 * boss's height). Ordinary mobs give way to her instead and leave her
 * velocity alone.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { Mob } from '../../src/game/combat/types';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | null = null;
afterEach(() => {
  h?.dispose();
  h = null;
});

const DT = 1 / 60;

function spawn(hx: Harness, defId: string, level: number): Mob {
  hx.combat.addSpawnGroup({ id: 'g', defId, center: v(0, ISLAND_Y, 0), radius: 1, count: 1, level, respawn: 0, rareChance: 0 });
  hx.run(0.5);
  const m = hx.combat.enemies.find((e) => e.defId === defId) as Mob | undefined;
  expect(m, defId).toBeTruthy();
  return m!;
}

function keelwarden(): Mob {
  h = harness({ R: 30, level: 6, px: 0, pz: 20 });
  const b = spawn(h, 'boss_keelwarden', 6);
  expect(b.boss).toBeTruthy();
  return b;
}

/**
 * Put the hero at (dx, dy, dz) from the mob with velocity `vel`, step combat
 * once, and return her velocity and the outward direction she was put at.
 */
function stepAt(m: Mob, dx: number, dy: number, dz: number, vel = v(0, 0, 0)): { vel: Vector3; out: Vector3; dist: number } {
  // separation needs the mob on its feet and in charge of its own position
  expect(m.alive && !m.kinematic && !m.buried && m.state !== 'airborne', `${m.defId} state ${m.state}`).toBe(true);
  const p = h!.player;
  p.pos.set(m.pos.x + dx, m.pos.y + dy, m.pos.z + dz);
  p.vel.copy(vel);
  const dist = Math.hypot(dx, dz);
  const out = v(dx, 0, dz).normalize();
  h!.combat.update(DT);
  return { vel: p.vel.clone(), out, dist };
}

/** The push separation() asks for at a distance `d` from the boss's axis. */
const wantAt = (m: Mob, d: number) => Math.min(9, (m.radius * 0.8 + h!.player.radius - d) * 12);

describe("a boss shoulders the hero out of its body", () => {
  it('a hero standing inside the boss gets an outward velocity, capped at 9 m/s', () => {
    const b = keelwarden();
    for (const [dx, dz] of [[1, 0], [0, -0.6], [-1.2, 1.2], [0.3, 0.2]]) {
      const r = stepAt(b, dx, 0, dz);
      const outward = r.vel.dot(r.out);
      expect(outward, `at (${dx}, ${dz})`).toBeCloseTo(wantAt(b, r.dist), 4);
      expect(outward, `at (${dx}, ${dz})`).toBeLessThanOrEqual(9);
      // only the outward part is set: nothing sideways, nothing vertical
      expect(r.vel.clone().addScaledVector(r.out, -outward).length(), `at (${dx}, ${dz})`).toBeLessThan(1e-6);
    }
    // deep inside it is the 9 m/s cap
    expect(stepAt(b, 0.5, 0, 0).vel.x).toBeCloseTo(9, 4);
    // near the rim the push is gentler: (radius*0.8 + 0.4 - d) * 12
    const rim = b.radius * 0.8 + 0.4 - 0.2;
    const r = stepAt(b, 0, 0, rim);
    expect(r.vel.z).toBeCloseTo(0.2 * 12, 4);
  });

  it('also while standing on its feet or up its flank (within its height)', () => {
    const b = keelwarden();
    for (const dy of [-1.5, 0, 3, b.height - 0.5]) {
      const r = stepAt(b, 1, dy, 0);
      expect(r.vel.x, `dy ${dy}`).toBeCloseTo(9, 4);
    }
  });

  it('keeps what she already has when she is moving outward faster, and overrides an inward run', () => {
    const b = keelwarden();
    const fast = stepAt(b, 1, 0, 0, v(12, 0, 3));
    expect(fast.vel.toArray()).toEqual([12, 0, 3]);
    // running straight in at 6 m/s: the outward part becomes the push, the rest is kept
    const inward = stepAt(b, 1, 0, 0, v(-6, 2, 4));
    expect(inward.vel.x).toBeCloseTo(9, 4);
    expect(inward.vel.y).toBe(2);
    expect(inward.vel.z).toBe(4);
  });

  it('a hero outside the radius is not pushed', () => {
    const b = keelwarden();
    const br = b.radius * 0.8 + 0.4;
    for (const d of [br + 0.05, br + 1, b.radius + 0.5]) {
      const r = stepAt(b, 0, 0, d);
      expect(r.vel.length(), `at ${d.toFixed(2)} m (push radius ${br.toFixed(2)})`).toBe(0);
    }
  });

  it('a hero far above the boss (or well below it) is not pushed', () => {
    const b = keelwarden();
    for (const dy of [b.height + 0.1, b.height + 5, 30, -2.5, -10]) {
      const r = stepAt(b, 0.5, dy, 0);
      expect(r.vel.length(), `dy ${dy}`).toBe(0);
    }
  });
});

describe('ordinary mobs give way instead', () => {
  it("a normal mob overlapping the hero does not touch her velocity, and steps aside itself", () => {
    h = harness({ R: 30, level: 3, px: 0, pz: 20 });
    const g = spawn(h, 'goat', 3);
    expect(g.boss).toBeFalsy();
    const before = g.pos.clone();
    const r = stepAt(g, 0.2, 0, 0.1);
    expect(r.vel.length()).toBe(0);
    // its own separation push points away from the hero
    expect(g.sep.dot(r.out)).toBeLessThan(0);
    h.run(0.25, () => {
      h!.player.vel.set(0, 0, 0);
      h!.player.pos.copy(before).add(v(0.2, 0, 0.1));
    });
    expect(h.player.vel.length()).toBe(0);
    expect(Math.hypot(g.pos.x - h.player.pos.x, g.pos.z - h.player.pos.z)).toBeGreaterThan(Math.hypot(0.2, 0.1));
  });
});
