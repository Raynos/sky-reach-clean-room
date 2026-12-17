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

describe('offscreen danger cues', () => {
  const hidden = () => false;

  it('warns from the first ram tell, yields to a visible source, and clears when the charge can miss', () => {
    h = harness({ level: 1 });
    const { combat, player } = h;
    const goat = combat.spawnOne('goat', v(6, ISLAND_Y, 0), 1, { engaged: true });
    h.run(0.6);
    const cues = combat.offscreenDangers(hidden);
    expect(cues).toHaveLength(1);
    expect(cues[0]).toMatchObject({ sourceId: goat.id, attackId: 'ram', kind: 'tell' });
    expect(cues[0].eta).toBeGreaterThan(0.5);
    expect(combat.offscreenDangers(() => true)).toHaveLength(0);
    expect(combat.offscreenDangers(hidden)).toHaveLength(1);
    player.pos.z = 7;
    expect(combat.offscreenDangers(hidden)).toHaveLength(0);
    player.pos.z = 0;
    strike(h, goat.pos.x, goat.pos.z, 1);
    expect(combat.offscreenDangers(hidden)).toHaveLength(0);
  });

  it('orders the two live sources by contact time and leaves visible enemies unmarked', () => {
    h = harness({ level: 4 });
    const { combat } = h;
    const west = combat.spawnOne('wisp', v(-8, ISLAND_Y, 0), 4, { engaged: true });
    const east = combat.spawnOne('goat', v(6, ISLAND_Y, 0), 4, { engaged: true });
    h.run(0.65);
    const cues = combat.offscreenDangers(hidden);
    expect(cues.map(cue => cue.sourceId)).toEqual([east.id, west.id]);
    expect(cues[0].eta).toBeLessThan(cues[1].eta);
    expect(combat.offscreenDangers(pos => pos.x > 0).map(cue => cue.sourceId)).toEqual([west.id]);
  });

  it('hands a real tell from the edge to the attacker, drops a sidestepped lane and never labels a spent windup', () => {
    h = harness({ level: 4 });
    const { combat, player } = h;
    const west = combat.spawnOne('wisp', v(-8, ISLAND_Y, 0), 4, { engaged: true });
    const east = combat.spawnOne('goat', v(6, ISLAND_Y, 0), 4, { engaged: true });
    h.run(0.65);
    const seen = new Map<Enemy, number>();
    const onTell = (e: Enemy, eta: number) => seen.set(e, eta);
    const edges = combat.offscreenDangers(hidden, onTell);
    const ramTime = edges[0].eta;
    expect(seen.size).toBe(0);
    expect(combat.offscreenDangers(pos => pos.x > 0, onTell).map(c => c.sourceId)).toEqual([west.id]);
    expect([...seen.keys()]).toEqual([east]);
    expect(seen.get(east)).toBe(ramTime);
    expect(combat.offscreenDangers(() => true, onTell)).toHaveLength(0);
    expect(seen.get(west)).toBeGreaterThan(ramTime);
    seen.clear();
    player.pos.z = 7;
    combat.offscreenDangers(() => true, onTell);
    expect(seen.has(east)).toBe(false);
    seen.clear();
    player.pos.z = 0;
    h.run(east.stateDur - east.stateTime + 1 / 30);
    expect(east.state).toBe('attack');
    combat.offscreenDangers(() => true, onTell);
    expect(seen.get(east)).toBeLessThan(ramTime);
    seen.clear();
    h.run(0.52);
    combat.offscreenDangers(() => true, onTell);
    expect(seen.size).toBe(0);
  });

  it('points at a lingering puff instead of its dead caster and clears on the real fan reversal', () => {
    h = harness({ R: 30, level: 2 });
    const { combat, player } = h;
    const wisp = combat.spawnOne('wisp', v(6, ISLAND_Y, 0), 2, { engaged: true });
    const origin = player.pos.clone().add(v(0, 1.05, 0));
    let reflected = false;
    h.run(2.5, () => {
      if (reflected) return;
      const puff = combat.projectiles.find(projectile => projectile.kind === 'enemyPuff' && projectile.pos.distanceTo(origin) < 2.6);
      if (!puff) return;
      h!.stats.meleePower = 10000;
      strike(h!, wisp.pos.x, wisp.pos.z, 1);
      expect(wisp.alive).toBe(false);
      const cues = combat.offscreenDangers(hidden);
      expect(cues).toHaveLength(1);
      expect(cues[0]).toMatchObject({ sourceId: wisp.id, kind: 'projectile', attackId: 'puff' });
      expect(cues[0].pos.distanceTo(puff.pos)).toBeLessThan(0.01);
      const dir = puff.pos.clone().sub(origin).setY(0).normalize();
      combat.playerMelee({ origin, dir, range: 2.7, arcDeg: 150, height: 2.4,
        power: 1, knock: 4.5, lift: 1, stagger: 0.25, tag: 'fan' });
      reflected = h!.of('puffReversed').length > 0;
      expect(combat.offscreenDangers(hidden)).toHaveLength(0);
    });
    expect(reflected).toBe(true);
  });

  it('warns about a live floor wave and clears once the rider jumps clear', () => {
    h = harness({ R: 40, level: 6, px: 0, pz: 13 });
    const { combat, player } = h;
    const boss = combat.spawnOne('boss_keelwarden', v(0, ISLAND_Y, 0), 6);
    h.run(2.72);
    const [cue] = combat.offscreenDangers(hidden);
    expect(cue).toMatchObject({ sourceId: boss.id, kind: 'hazard' });
    const wave = combat.hazards.find((hazard) => hazard.kind === 'ring' && hazard.sourceId === boss.id)!;
    const front = player.pos.clone().sub(wave.pos).setY(0).normalize().multiplyScalar(wave.r).add(wave.pos);
    expect(cue.pos.distanceTo(front.add(v(0, 0.22, 0)))).toBeLessThan(1e-6);
    expect(combat.offscreenDangers((p) => Math.hypot(p.x - wave.pos.x, p.z - wave.pos.z) < 0.1)).toHaveLength(1);
    expect(combat.offscreenDangers((p) => p.distanceTo(front) < 0.1)).toHaveLength(0);
    player.pos.y += 0.8;
    expect(combat.offscreenDangers(hidden)).toHaveLength(0);
  });

  it('follows the moving breath impact during Zephra’s active sweep', () => {
    h = harness({ R: 50, level: 12, pz: 5 });
    const { combat } = h;
    combat.setCrownCheckpoint({ phase: 'locks', broken: 0, galeTurned: false });
    combat.addSpawnGroup({ id: 'storm_crown', defId: 'boss_vane', center: v(0, ISLAND_Y, 0), count: 1, level: 12, radius: 28, respawn: 0 });
    let observed = false;
    h.run(10, () => {
      if (observed) return;
      const zephra = combat.enemies.find((e) => e.kind === 'zephra' && e.state === 'attack' && e.attackId === 'breath');
      if (!zephra) return;
      const cue = combat.offscreenDangers(hidden).find(({ sourceId }) => sourceId === zephra.id);
      if (!cue) return;
      expect(cue.kind).toBe('contact');
      expect(cue.pos.toArray()).toEqual([zephra.fx.bx, zephra.fx.by + 0.6, zephra.fx.bz]);
      expect(cue.pos.distanceTo(zephra.pos)).toBeGreaterThan(4);
      observed = true;
    });
    expect(observed).toBe(true);
  });

  it('follows a lobbed keg onto the floor and stops when its fuse ends', () => {
    h = harness({ R: 30, level: 8 });
    const { combat } = h;
    const bomber = combat.spawnOne('bombardier', v(11, ISLAND_Y, 0), 8, { engaged: true });
    let airborne = false;
    let fuse = false;
    let finished = false;
    h.run(4.0, () => {
      if (finished) return;
      const keg = combat.projectiles.find(projectile => projectile.kind === 'enemyBomb');
      const cue = combat.offscreenDangers(hidden).find(cue => cue.sourceId === bomber.id && cue.kind === 'projectile');
      if (cue && keg?.fx.armed) {
        if (!fuse) expect(cue.eta).toBeCloseTo(0.85);
        expect(cue.pos.distanceTo(keg.pos)).toBeLessThan(0.01);
        fuse = true;
      } else if (cue && keg) airborne = true;
      if (h!.of('projectileHit').some(({ p }) => p.kind === 'enemyBomb')) {
        expect(cue).toBeUndefined();
        finished = true;
      }
    });
    expect([airborne, fuse, finished]).toEqual([true, true, true]);
  });
});
