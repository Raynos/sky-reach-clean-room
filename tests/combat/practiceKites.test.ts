import { Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { movingSphereEntry } from '../../src/game/combat/math';
import { PRACTICE_KITE_RADIUS, practiceKitePosition, type PracticeKite } from '../../src/game/combat/practiceKites';
import { discWorld, harness, v, type Harness } from './helpers';

let w: Harness | undefined;
afterEach(() => w?.dispose());

const east = v(1, 0, 0);
const target = (x: number, z = 0): PracticeKite => ({ base: v(x, 104, z - 2.2), phase: 0, alive: true });

describe('Corwin’s practice kites', () => {
  it.each([{ kind: 'bolt', speed: 90 }, { kind: 'spark', speed: 160 }] as const)(
    'catches a $kind whose endpoints miss at 20 Hz', ({ kind, speed }) => {
      w = harness();
      const kite = target(0);
      const dt = 1 / 20;
      const start = practiceKitePosition(kite, 0, new Vector3());
      const end = practiceKitePosition(kite, dt, new Vector3());
      const origin = v(-speed * dt / 2, 104, 0);
      expect(origin.distanceTo(start)).toBeGreaterThan(PRACTICE_KITE_RADIUS);
      expect(origin.clone().addScaledVector(east, speed * dt).distanceTo(end)).toBeGreaterThan(PRACTICE_KITE_RADIUS);
      w.combat.setPracticeKites([kite], 0);
      const shot = w.combat.playerShoot({ kind, origin, dir: east, charge: 1 });
      w.combat.update(dt);
      expect(shot.alive).toBe(false);
      expect(kite.alive).toBe(false);
      expect(kite.impact?.kind).toBe(kind);
      expect(kite.impact!.pos.distanceTo(start)).toBeGreaterThan(0);
      expect(kite.impact!.pos.distanceTo(end)).toBeLessThan(0.08);
      expect(w.of('projectileHit')).toHaveLength(0);
    },
  );

  it('uses simultaneous motion rather than a capsule around the whole kite path', () => {
    const from = v(-2, 0, 0), to = v(2, 0, 0);
    expect(movingSphereEntry(from, to, v(0, -2, 0), v(0, 2, 0), 0.2)).toBeCloseTo(0.46464466);
    expect(movingSphereEntry(from, to, v(1.5, -2, 0), v(1.5, 2, 0), 0.2)).toBe(-1);
  });

  it('lets the closest kite stop a shot and accepts only one hit before it returns', () => {
    w = harness();
    const near = target(-0.8), far = target(1.8);
    w.combat.setPracticeKites([far, near], 0);
    const shot = w.combat.playerShoot({ kind: 'spark', origin: v(-4, 104, 0), dir: east, charge: 1 });
    w.combat.update(1 / 20);
    expect(shot.alive).toBe(false);
    expect(near.alive).toBe(false);
    expect(far.alive).toBe(true);
    const impact = near.impact;
    const second = w.combat.playerShoot({ kind: 'spark', origin: v(-4, 104, 0), dir: east, charge: 1 });
    w.combat.update(1 / 20);
    expect(second.alive).toBe(false);
    expect(near.impact).toBe(impact);
    expect(far.impact?.kind).toBe('spark');
  });

  it('blocks the padded kite hit at cover even when its front edge is nearer', () => {
    const world = discWorld(20);
    const clear = world.raycast;
    const wall = -0.4;
    world.raycast = (o, d, max, out, normal) => {
      const dist = (wall - o.x) / d.x;
      if (!(dist >= 0 && dist <= max)) return clear(o, d, max, out, normal);
      out?.copy(o).addScaledVector(d, dist);
      normal?.set(-Math.sign(d.x), 0, 0);
      return dist;
    };
    world.lineOfSight = (a, b) => (a.x - wall) * (b.x - wall) > 0;
    w = harness({ world });
    const kite = target(0);
    w.combat.setPracticeKites([kite], 0);
    const shot = w.combat.playerShoot({ kind: 'spark', origin: v(-4, 104, 0), dir: east, charge: 1 });
    w.combat.update(1 / 20);
    expect(shot.alive).toBe(false);
    expect(kite.alive).toBe(true);
    expect(w.of('projectileHit')[0].pos.x).toBeCloseTo(wall);
  });

  it('takes an aimed Hawk through its ordinary orbit and dive at the empty range', () => {
    w = harness();
    const kite = target(33);
    w.combat.setPracticeKites([kite], 0);
    const shot = w.combat.playerShoot({ kind: 'hawk', origin: v(0, 104, 0), dir: east, charge: 1 });
    w.run(2.4);
    expect(shot.fx.phase).toBe(0);
    expect(kite.alive).toBe(true);
    w.run(2.6);
    expect(shot.fx.phase).toBe(1);
    expect(shot.alive).toBe(false);
    expect(kite.impact?.kind).toBe('hawk');
  });

  it('keeps an explicitly aimed kite against an off-axis roaming enemy', () => {
    w = harness({ R: 50 });
    const kite = target(33);
    w.combat.spawnOne('sentinel', v(10, 100, 10), 3);
    w.combat.setPracticeKites([kite], 0);
    w.combat.playerShoot({ kind: 'hawk', origin: v(0, 104, 0), dir: east, charge: 1 });
    w.run(4.5);
    expect(kite.impact?.kind).toBe('hawk');
    expect(w.of('projectileHit').filter((hit) => hit.enemy)).toHaveLength(0);
  });

  it('keeps the normal dive when the launch points at an enemy in front of the kite', () => {
    w = harness({ R: 50 });
    const kite = target(33);
    const enemy = w.combat.spawnOne('sentinel', v(10, 100, 0), 3);
    const origin = v(0, enemy.pos.y + enemy.height * 0.65, 0);
    kite.base.y = origin.y;
    w.combat.setPracticeKites([kite], 0);
    w.combat.playerShoot({ kind: 'hawk', origin, dir: east, charge: 1 });
    w.run(4.5);
    expect(kite.alive).toBe(true);
    expect(w.of('projectileHit').some((hit) => hit.enemy === enemy && hit.p.kind === 'hawk')).toBe(true);
  });

  it('finds a normal enemy when the orbit loses a clear line to the aimed kite', () => {
    const world = discWorld(50);
    let closed = false;
    world.lineOfSight = (_from, to) => !closed || to.x < 25;
    w = harness({ world });
    const kite = target(33);
    const enemy = w.combat.spawnOne('sentinel', v(10, 100, 10), 3);
    w.combat.setPracticeKites([kite], 0);
    w.combat.playerShoot({ kind: 'hawk', origin: v(0, 104, 0), dir: east, charge: 1 });
    w.run(1.5);
    closed = true;
    w.run(3);
    expect(kite.alive).toBe(true);
    expect(w.of('projectileHit').some((hit) => hit.enemy === enemy && hit.p.kind === 'hawk')).toBe(true);
  });
});
