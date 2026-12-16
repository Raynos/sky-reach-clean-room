import { afterEach, describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import type { Enemy } from '../../src/game/contracts';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | undefined;
const subscriptions: (() => void)[] = [];

afterEach(() => {
  h?.dispose();
  h = undefined;
  for (const off of subscriptions.splice(0)) off();
});

/** Observe all starts and finishes on the production combat clock. */
function trace() {
  const live = new Map<Enemy, { id: string; time: number }>();
  const attacks = new Set<string>();
  let peak = 0;
  let shortest = Infinity;
  subscriptions.push(bus.on('enemyAttack', ({ enemy, phase, attackId, time }) => {
    if (phase === 'windup') {
      expect(live.has(enemy), `${enemy.name} began another tell with an unresolved attack`).toBe(false);
      live.set(enemy, { id: attackId, time: time! });
      attacks.add(attackId);
      peak = Math.max(peak, live.size);
    } else {
      const committed = live.get(enemy);
      expect(committed?.id).toBe(attackId);
      shortest = Math.min(shortest, time! - committed!.time);
    }
  }));
  subscriptions.push(bus.on('enemyThreatEnded', ({ enemy, attackId }) => {
    expect(live.get(enemy)?.id).toBe(attackId);
    live.delete(enemy);
  }));
  return { live, attacks, get peak() { return peak; }, get shortest() { return shortest; } };
}

function strike(h: Harness, x: number, z: number, power: number): void {
  h.combat.playerMelee({
    origin: v(x, ISLAND_Y + 1, z), dir: v(1, 0, 0), range: 1, arcDeg: 360, height: 3,
    power, knock: 0, lift: 0, stagger: 0, tag: 'fan',
  });
}

describe('shared attack budget', () => {
  it.each([[1, 1], [3, 1], [4, 2], [11, 2]])('shares level %i budget of %i between melee, aim, and swarm', (level, limit) => {
    h = harness({ R: 60, level, seed: 42 });
    const { combat } = h;
    const t = trace();
    combat.spawnOne('gunner', v(-12, ISLAND_Y, 0), level, { engaged: true });
    combat.spawnOne('gloomwing', v(0, ISLAND_Y, 3), level, { engaged: true });
    combat.spawnOne('deckhand', v(0, ISLAND_Y, -2), level, { engaged: true });
    h.run(22);
    expect(t.peak).toBe(limit);
    expect(t.shortest).toBeGreaterThanOrEqual(0.5 - 1e-9);
    expect([...t.attacks].sort()).toEqual(['bite', 'shot', 'slash2']);
  });

  it('allows the full flock a turn even when earlier spawns can already attack again', () => {
    h = harness({ R: 30, level: 2, seed: 120 });
    const t = trace();
    const flock = new Set<Enemy>();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      flock.add(h.combat.spawnOne('gloomwing', v(3.4 * Math.cos(a), ISLAND_Y, 3.4 * Math.sin(a)), 2, { engaged: true }));
    }
    h.run(17);
    const tried = new Set(h.of('enemyAttack').filter(({ phase }) => phase === 'windup').map(({ enemy }) => enemy));
    expect(tried).toEqual(flock);
    expect(t.peak).toBe(1);
  });

  it('holds a dead caster’s slot until a missed slow puff expires', () => {
    h = harness({ R: 80, level: 3 });
    const { combat, player } = h;
    const t = trace();
    const wisp = combat.spawnOne('wisp', v(8, ISLAND_Y, 0), 2, { engaged: true });
    h.run(0.85);
    const guard = combat.spawnOne('deckhand', v(0, ISLAND_Y, -2), 3, { engaged: true });
    h.run(0.5);
    const puff = combat.projectiles.find((p) => p.kind === 'enemyPuff');
    expect(puff).toBeDefined();
    player.pos.z = -2;
    h.stats.meleePower = 10000;
    strike(h, wisp.pos.x, wisp.pos.z, 1);
    expect(wisp.alive).toBe(false);
    expect(t.live.has(wisp)).toBe(true);
    h.run(1);
    expect(puff!.alive).toBe(true);
    expect(t.live.has(guard)).toBe(false);
    expect(h.of('enemyAttack').some((e) => e.enemy === guard)).toBe(false);
    h.run(6);
    expect(h.of('enemyThreatEnded').some((e) => e.enemy === wisp)).toBe(true);
    expect(h.of('enemyAttack').some((e) => e.enemy === guard)).toBe(true);
    expect(t.peak).toBe(1);
  });

  it('frees an interrupted tell before another attacker starts', () => {
    h = harness({ level: 1 });
    const { combat } = h;
    const t = trace();
    const goat = combat.spawnOne('goat', v(6, ISLAND_Y, 0), 1, { engaged: true });
    h.run(0.6);
    expect(goat.state).toBe('windup');
    expect(t.live.has(goat)).toBe(true);
    strike(h, goat.pos.x, goat.pos.z, 1);
    expect(t.live.has(goat)).toBe(false);
    const guard = combat.spawnOne('deckhand', v(0, ISLAND_Y, -2), 1, { engaged: true });
    h.run(0.7);
    expect(t.live.has(guard)).toBe(true);
    expect(h.of('enemyAttack').some((e) => e.enemy === goat && e.phase === 'active')).toBe(false);
  });

  it('removing an encounter clears its missile view and slot even after the caster’s body is gone', () => {
    h = harness({ R: 60, level: 2 });
    const { combat, player } = h;
    const t = trace();
    combat.addSpawnGroup({
      id: 'puff_training', defId: 'wisp', center: v(8, ISLAND_Y, 0), radius: 1,
      count: 1, level: 2, respawn: 0, rareChance: 0,
    });
    combat.activateGroup('puff_training');
    h.run(1.4);
    const wisp = combat.enemies[0];
    const puff = combat.projectiles.find((shot) => shot.sourceId === wisp.id)!;
    expect(puff).toBeDefined();
    player.pos.z = 2;
    h.stats.meleePower = 10000;
    strike(h, wisp.pos.x, wisp.pos.z, 1);
    h.run(0.95);
    expect(combat.enemies.includes(wisp)).toBe(false);
    expect(puff.alive).toBe(true);
    expect(t.live.has(wisp)).toBe(true);
    combat.removeSpawnGroup('puff_training');
    expect(puff.alive).toBe(false);
    expect(t.live.has(wisp)).toBe(false);
    expect(h.of('projectileRemoved').map(({ p }) => p)).toContain(puff);
  });

  it('keeps shockwaves across an add-phase transition within the same budget', () => {
    h = harness({ R: 40, level: 6, px: 0, pz: 17 });
    const { combat, player } = h;
    const t = trace();
    const boss = combat.spawnOne('boss_keelwarden', v(0, ISLAND_Y, 0), 6);
    // Travel into the arena, then step above the wave while the adds approach.
    player.pos.z = 13;
    h.run(2.72);
    expect(combat.hazards.some((wave) => wave.kind === 'ring' && wave.alive)).toBe(true);
    expect(t.live.has(boss)).toBe(true);
    player.pos.y += 0.8;
    h.stats.meleePower = boss.maxHp * 0.4;
    strike(h, boss.pos.x, boss.pos.z, 1);
    expect(boss.fx.phase).toBe(2);
    expect(t.live.has(boss)).toBe(true);
    h.run(18);
    expect([...t.attacks]).toContain('hop');
    expect(t.peak).toBe(2);
  });
});
