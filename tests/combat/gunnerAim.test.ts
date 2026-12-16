/**
 * A gunner taking aim publishes its sight line for the view: fx.aim runs
 * 0 -> 1 over the windup, fx.ax/ay/az hold the lock point (the end of the
 * line) and fx.aim drops back to 0 when the shot goes off.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { Mob } from '../../src/game/combat/types';
import { discWorld, harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | null = null;
afterEach(() => {
  h?.dispose();
  h = null;
});

describe('gunner sight line', () => {
  it('fx.aim ramps 0 -> 1 with fx.ax/ay/az at the lock point, and resets when the shot fires', () => {
    h = harness({ R: 60, level: 6 });
    const { combat, player } = h;
    const g = combat.spawnOne('gunner', v(14, ISLAND_Y, 0), 6, { engaged: true }) as Mob;
    const chestY = player.pos.y + player.height * 0.55;

    let windups = 0;
    let aims: number[] = [];
    let wasAiming = false;
    for (let i = 0; i < 5 * 60 && windups < 2; i++) {
      combat.update(1 / 60);
      const aiming = g.state === 'windup' && g.attackId === 'shot';
      if (aiming) {
        const aim = g.fx.aim;
        expect(aim).toBeGreaterThanOrEqual(0);
        expect(aim).toBeLessThanOrEqual(1);
        if (aims.length) expect(aim).toBeGreaterThanOrEqual(aims[aims.length - 1]);
        aims.push(aim);
        expect(g.lock.x).toBeCloseTo(player.pos.x, 6);
        expect(g.lock.y).toBeCloseTo(chestY, 6);
        expect(g.lock.z).toBeCloseTo(player.pos.z, 6);
        if (aims.length === 1) {
          // the tick the windup begins (beginWindup) publishes aim = 0 but not yet the end point;
          // the view draws nothing at aim 0, so a stale/unset ax/ay/az there is never seen
          expect(aim).toBe(0);
        } else {
          // the sight line ends at the lock point, which is the (stationary) player's chest
          expect(aim).toBeGreaterThan(0);
          expect(g.fx.ax).toBe(g.lock.x);
          expect(g.fx.ay).toBe(g.lock.y);
          expect(g.fx.az).toBe(g.lock.z);
        }
      } else if (wasAiming) {
        // the windup ended: the shot is away and the sight line is gone
        expect(g.state).toBe('attack');
        expect(g.attackId).toBe('shot');
        expect(g.fx.aim).toBe(0);
        expect(aims[0]).toBeLessThan(0.1);
        expect(aims[aims.length - 1]).toBeGreaterThan(0.9);
        windups++;
        aims = [];
      }
      wasAiming = aiming;
    }
    expect(windups).toBeGreaterThanOrEqual(1);
  });
});

describe('gunner firing ground', () => {
  it('leaves a lip that has no walkable line and fires when the player reaches the same bank', () => {
    const world = discWorld(60);
    const baseGround = world.groundY.bind(world);
    world.groundY = (x, z, from, drop) => x > 2 && x < 6 && z < 10 ? null : baseGround(x, z, from, drop);
    h = harness({ world, level: 6 });
    const { combat, player } = h;
    const gunner = combat.spawnOne('gunner', v(12, ISLAND_Y, 0), 6, { engaged: true });
    let ledgeStep = 0;
    h.run(3.5, () => { ledgeStep = Math.max(ledgeStep, Math.abs(gunner.pos.z)); });
    expect(h.of('enemyAttack').some(({ attackId }) => attackId === 'shot')).toBe(false);
    expect(gunner.pos.x).toBeLessThan(8);
    expect(ledgeStep).toBeGreaterThan(1);
    player.pos.set(14, ISLAND_Y, 2);
    h.run(2.6);
    expect(h.of('enemyAttack').some(({ attackId }) => attackId === 'shot')).toBe(true);
  });
});
