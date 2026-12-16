import { afterEach, describe, expect, it } from 'vitest';
import type { MeleeSweep } from '../../src/game/contracts';
import { ENEMY_DEFS, enemyMaxHp, getEnemyDef, playerPowerAt } from '../../src/game/data/enemies';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | null = null;
afterEach(() => {
  h?.dispose();
  h = null;
});

function sweep(o: Partial<MeleeSweep> = {}): MeleeSweep {
  return {
    origin: v(0, ISLAND_Y + 1, 0),
    dir: v(1, 0, 0),
    range: 3,
    arcDeg: 120,
    height: 1.5,
    power: 1,
    knock: 4,
    lift: 0,
    stagger: 0,
    tag: 'fan',
    ...o,
  };
}

describe('activation / despawn / respawn', () => {
  it('wakes within 110 m, despawns beyond 150 m and keeps respawn timers', () => {
    h = harness({ px: 200, pz: 0, level: 2 });
    const { combat, player } = h;
    combat.addSpawnGroup({ id: 'g1', defId: 'goat', center: v(0, ISLAND_Y, 0), radius: 6, count: 3, level: 2, respawn: 30, rareChance: 0 });
    h.run(0.2);
    expect(combat.enemies.length).toBe(0);
    player.pos.x = 100;
    h.run(0.2);
    expect(combat.enemies.length).toBe(3);
    expect(combat.groupAlive('g1')).toBe(3);
    // kill one
    const target = combat.enemies[0];
    h.stats.meleePower = 1e6;
    player.pos.set(target.pos.x - 1, ISLAND_Y, target.pos.z);
    const n = combat.playerMelee(sweep({ origin: v(target.pos.x - 1, ISLAND_Y + 1, target.pos.z), arcDeg: 30, range: 1.5 }));
    expect(n).toBeGreaterThanOrEqual(1);
    expect(h.of('enemyKilled').length).toBe(n);
    h.stats.meleePower = playerPowerAt(2);
    // leave → despawn
    player.pos.set(0, ISLAND_Y, 160);
    h.run(2);
    expect(combat.enemies.length).toBe(0);
    // come back: the dead one has not respawned yet
    player.pos.set(0, ISLAND_Y, 100);
    h.run(1);
    expect(combat.groupAlive('g1')).toBe(3 - n);
    h.run(30);
    expect(combat.groupAlive('g1')).toBe(3);
  });

  it('dormant groups wait for activateGroup; kite raiders glide in', () => {
    h = harness({ px: 0, pz: 5, level: 4 });
    const { combat } = h;
    combat.addSpawnGroup({ id: 'raid', defId: 'kite_raider', center: v(0, ISLAND_Y, 0), radius: 8, count: 3, level: 4, respawn: 0, dormant: true, arriveFrom: v(0, 20, -40) });
    h.run(1);
    expect(combat.enemies.length).toBe(0);
    combat.activateGroup('raid');
    expect(combat.enemies.length).toBe(3);
    const e = combat.enemies[0];
    expect(e.state).toBe('spawn');
    expect(e.fx.kite).toBe(1);
    expect(e.pos.y).toBeGreaterThan(ISLAND_Y + 10);
    expect(e.engaged).toBe(true);
    h.run(6);
    expect(e.fx.kite).toBe(0);
    expect(e.grounded).toBe(true);
    expect(combat.groupAlive('raid')).toBe(3);
    combat.resetGroup('raid');
    h.run(0.1);
    expect(combat.enemies.length).toBe(0);
  });
});

describe('knock-off', () => {
  it('a timed reed fan sweep cancels the road ram and turns it across the shoulder', () => {
    h = harness({ R: 30, level: 1 });
    const { combat, player } = h;
    const goat = combat.spawnOne('goat', v(6, ISLAND_Y, 0), 1, { spawnId: 'westgate_duel', engaged: true });
    let reversed = false;
    h.run(2, () => {
      if (reversed || goat.state !== 'attack' || goat.attackId !== 'ram' || goat.pos.x > 4.8) return;
      reversed = combat.playerMelee(sweep({ range: 2.8 })) > 0;
    });
    expect(reversed).toBe(true);
    expect(h.of('enemyHit').filter((hit) => hit.tag === 'fan_reversal')).toHaveLength(1);
    expect(Math.abs(goat.pos.z)).toBeGreaterThan(0.5);
    expect(player.hits.filter((hit) => hit.kind === 'ram')).toHaveLength(0);
  });

  it('a goat charges itself off the edge when the player sidesteps', () => {
    h = harness({ R: 20, px: 14, pz: 0, level: 2 });
    const { combat, player } = h;
    const goat = combat.spawnOne('goat', v(6, ISLAND_Y, 0), 2, { engaged: true });
    let sawWindup = false;
    let sidestepped = false;
    h.run(4, () => {
      if (goat.state === 'windup' && goat.attackId === 'ram') sawWindup = true;
      if (goat.state === 'attack' && goat.attackId === 'ram' && !sidestepped) {
        sidestepped = true;
        player.pos.z = 4;
      }
    });
    expect(sawWindup).toBe(true);
    expect(sidestepped).toBe(true);
    expect(player.hits.length).toBe(0);
    expect(h.of('enemyLeftEdge').map((e) => e.enemy)).toContain(goat);
    const killed = h.of('enemyKilled').find((e) => e.enemy === goat);
    expect(killed?.knockedOff).toBe(true);
    expect(killed?.byPlayer).toBe(true);
  });

  it('a goat ram that connects carries big knock and is heavy', () => {
    h = harness({ R: 40, px: 8, pz: 0, level: 2 });
    const { combat, player } = h;
    combat.spawnOne('goat', v(0, ISLAND_Y, 0), 2, { engaged: true });
    h.run(3);
    const ram = player.hits.find((x) => x.kind === 'ram');
    expect(ram).toBeTruthy();
    expect(ram!.heavy).toBe(true);
    expect(Math.hypot(ram!.knock.x, ram!.knock.z)).toBeGreaterThan(10);
  });

  it("the goat's ram is knock 11 / lift 5 (it bowls her over, it does not launch her off), and that is what lands", () => {
    for (const id of ['goat', getEnemyDef('goat').rareId!]) {
      const ram = getEnemyDef(id).attacks.find((a) => a.id === 'ram')!;
      expect([ram.knock, ram.lift], id).toEqual([11, 5]);
    }
    h = harness({ R: 40, px: 8, pz: 0, level: 2 });
    const { combat, player } = h;
    combat.spawnOne('goat', v(0, ISLAND_Y, 0), 2, { engaged: true });
    h.run(3);
    const hit = player.hits.find((x) => x.kind === 'ram')!;
    expect(Math.hypot(hit.knock.x, hit.knock.z)).toBeCloseTo(11, 5);
    expect(hit.knock.y).toBe(5);
  });

  it('a gust shoves an enemy off the edge → enemyKilled.knockedOff', () => {
    h = harness({ R: 20, px: 14, pz: 0, level: 5 });
    const { combat } = h;
    const e = combat.spawnOne('deckhand', v(17, ISLAND_Y, 0), 5);
    const n = combat.playerMelee(sweep({ origin: v(14, ISLAND_Y + 1, 0), range: 4, arcDeg: 90, power: 0.2, knock: 10, lift: 2, tag: 'gust', isGust: true }));
    expect(n).toBe(1);
    const hit = h.of('enemyHit')[0];
    expect(hit.shove).toBeGreaterThanOrEqual(29);
    h.run(4);
    expect(h.of('enemyLeftEdge').some((x) => x.enemy === e)).toBe(true);
    const k = h.of('enemyKilled').find((x) => x.enemy === e);
    expect(k?.knockedOff).toBe(true);
  });

  it('a light hit near the edge only slides a little; brutes ignore light shoves', () => {
    h = harness({ R: 20, px: 0, pz: 0, level: 7 });
    const { combat } = h;
    const d = combat.spawnOne('deckhand', v(2, ISLAND_Y, 0), 7);
    const b = combat.spawnOne('brute', v(0, ISLAND_Y, 2.2), 7);
    combat.playerMelee(sweep({ arcDeg: 360, knock: 5 }));
    const hits = h.of('enemyHit');
    expect(hits.find((x) => x.enemy === d)!.shove).toBeCloseTo(5);
    expect(hits.find((x) => x.enemy === b)!.shove).toBe(0);
    const x0 = d.pos.x;
    h.run(1);
    expect(d.pos.x - x0).toBeLessThan(2);
    expect(d.alive).toBe(true);
  });
});

describe('melee arc maths', () => {
  it('hits only enemies inside range, arc and height', () => {
    h = harness({ R: 40, level: 5 });
    const { combat } = h;
    const at = (deg: number, r: number, y = ISLAND_Y) => {
      const a = (deg * Math.PI) / 180;
      return combat.spawnOne('deckhand', v(Math.cos(a) * r, y, Math.sin(a) * r), 5);
    };
    const inFront = at(0, 2.5);
    const inArc = at(50, 2.5);
    const outArc = at(80, 2.5);
    const behind = at(180, 2.5);
    const far = at(0, 4.2);
    const n = combat.playerMelee(sweep({ power: 0.01 }));
    const hitSet = new Set(h.of('enemyHit').map((x) => x.enemy));
    expect(n).toBe(2);
    expect(hitSet.has(inFront)).toBe(true);
    expect(hitSet.has(inArc)).toBe(true);
    expect(hitSet.has(outArc)).toBe(false);
    expect(hitSet.has(behind)).toBe(false);
    expect(hitSet.has(far)).toBe(false);
    // 360° sweep catches everything within range
    expect(combat.playerMelee(sweep({ power: 0.01, arcDeg: 360 }))).toBe(4);
  });
});

describe('projectiles', () => {
  it('bolt damage and knock scale with charge; full pump shoves 3× and moves brutes', () => {
    h = harness({ R: 60, level: 8 });
    const { combat } = h;
    const a = combat.spawnOne('deckhand', v(6, ISLAND_Y, 0), 8);
    const b = combat.spawnOne('deckhand', v(0, ISLAND_Y, 6), 8);
    const br = combat.spawnOne('brute', v(-6, ISLAND_Y, 0), 8);
    combat.playerShoot({ kind: 'bolt', origin: v(0, ISLAND_Y + 1, 0), dir: v(1, 0, 0), charge: 0 });
    combat.playerShoot({ kind: 'bolt', origin: v(0, ISLAND_Y + 1, 0), dir: v(0, 0, 1), charge: 1 });
    h.run(0.5);
    const hits = h.of('enemyHit');
    const ha = hits.find((x) => x.enemy === a)!;
    const hb = hits.find((x) => x.enemy === b)!;
    expect(ha.tag).toBe('bolt');
    expect(hb.amount / ha.amount).toBeCloseTo(2.2 / 0.6, 3);
    expect(ha.shove).toBeCloseTo(4);
    expect(hb.shove).toBeGreaterThan(3 * 14 * 0.7);
    combat.playerShoot({ kind: 'bolt', origin: v(0, ISLAND_Y + 1, 0), dir: v(-1, 0, 0), charge: 0.5 });
    h.run(0.4);
    expect(h.of('enemyHit').find((x) => x.enemy === br)!.shove).toBe(0);
    combat.playerShoot({ kind: 'bolt', origin: v(0, ISLAND_Y + 1, 0), dir: v(-1, 0, 0), charge: 1 });
    h.run(0.4);
    const brHits = h.of('enemyHit').filter((x) => x.enemy === br);
    expect(brHits[brHits.length - 1].shove).toBeGreaterThan(5);
    expect(h.of('projectileRemoved').length).toBe(4);
  });

  it('hawks circle ~2.5 s then dive at the nearest enemy; a 4th hawk sends the oldest', () => {
    h = harness({ R: 60, level: 8 });
    const { combat, player } = h;
    player.mode = 'cutscene'; // keep the target still
    const e = combat.spawnOne('deckhand', v(15, ISLAND_Y, 0), 8);
    const hawk = combat.playerShoot({ kind: 'hawk', origin: v(0, ISLAND_Y + 1, 0), dir: v(1, 0, 0), charge: 0 });
    h.run(2.3);
    expect(hawk.alive).toBe(true);
    expect(hawk.fx.phase).toBe(0);
    expect(hawk.pos.distanceTo(v(2.5, ISLAND_Y + 4, 0))).toBeLessThan(4);
    h.run(0.4);
    expect(hawk.fx.phase).toBe(1);
    h.run(3);
    const hit = h.of('enemyHit').find((x) => x.enemy === e && x.tag === 'hawk');
    expect(hit).toBeTruthy();
    // max 3 circling
    const hs = [0, 1, 2].map(() => combat.playerShoot({ kind: 'hawk', origin: v(0, ISLAND_Y + 1, 0), dir: v(1, 0, 0), charge: 0 }));
    h.run(0.2);
    expect(hs.every((x) => x.fx.phase === 0)).toBe(true);
    const id0 = hs[0].id;
    combat.playerShoot({ kind: 'hawk', origin: v(0, ISLAND_Y + 1, 0), dir: v(1, 0, 0), charge: 0 });
    expect(hs[0].id).toBe(id0);
    expect(hs[0].fx.phase).toBe(1);
    expect(hs[1].fx.phase).toBe(0);
  });

  it('gunners telegraph with fx.aim and their shot hits the player; dodging (invulnerable) avoids it', () => {
    h = harness({ R: 60, level: 6 });
    const { combat, player } = h;
    combat.spawnOne('gunner', v(14, ISLAND_Y, 0), 6, { engaged: true });
    let maxAim = 0;
    h.run(3, () => {
      for (const e of combat.enemies) maxAim = Math.max(maxAim, e.fx.aim ?? 0);
    });
    expect(maxAim).toBeGreaterThan(0.95);
    expect(player.hits.some((x) => x.kind === 'ranged')).toBe(true);
    const before = player.hits.length;
    player.invulnerable = true;
    h.run(4);
    expect(player.hits.length).toBe(before);
  });

  it('bombardiers telegraph their bombs and the blast knocks the player hard', () => {
    h = harness({ R: 60, level: 8 });
    const { combat, player } = h;
    combat.spawnOne('bombardier', v(12, ISLAND_Y, 0), 8, { engaged: true });
    h.run(4);
    expect(h.of('aoeTelegraph').length).toBeGreaterThan(0);
    const blast = player.hits.find((x) => x.kind === 'blast');
    expect(blast).toBeTruthy();
    expect(blast!.knock.y).toBeGreaterThan(3);
  });
});

describe('AI', () => {
  it('limits simultaneous attackers with tokens (2 melee, 2 ranged)', () => {
    h = harness({ R: 60, level: 6 });
    const { combat, player } = h;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      combat.spawnOne('deckhand', v(Math.cos(a) * 3, ISLAND_Y, Math.sin(a) * 3), 6, { engaged: true });
    }
    for (let i = 0; i < 4; i++) combat.spawnOne('gunner', v(-15 + i * 3, ISLAND_Y, 15), 6, { engaged: true });
    let maxMelee = 0, maxRanged = 0;
    const busy = new Set(['windup', 'attack', 'recover']);
    h.run(12, () => {
      let m = 0, r = 0;
      for (const e of combat.enemies) {
        if (!busy.has(e.state)) continue;
        if (e.kind === 'deckhand') m++;
        else if (e.attackId === 'shot') r++;
      }
      maxMelee = Math.max(maxMelee, m);
      maxRanged = Math.max(maxRanged, r);
    });
    expect(maxMelee).toBe(2);
    expect(maxRanged).toBe(2);
    expect(player.hits.length).toBeGreaterThan(0);
  });

  it('a stormcrow dive takes a melee token: of a flock of five at most two are diving at once', () => {
    const dive = ENEMY_DEFS.stormcrow.attacks.find((a) => a.id === 'dive')!;
    expect(dive.token).toBe('melee');
    h = harness({ R: 60, level: 8 });
    const { combat } = h;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      combat.spawnOne('stormcrow', v(Math.cos(a) * 14, ISLAND_Y + 10, Math.sin(a) * 14), 8, { engaged: true });
    }
    const busy = new Set(['windup', 'attack', 'recover']);
    let most = 0;
    let dives = 0;
    h.run(30, () => {
      let n = 0;
      for (const e of combat.enemies) if (e.alive && e.attackId === 'dive' && busy.has(e.state)) n++;
      most = Math.max(most, n);
      dives += n;
    });
    expect(dives, 'the flock dives at all').toBeGreaterThan(0);
    expect(most).toBe(2);
  });

  it('does not attack a dead or cutscene player, and only ranged/swoops reach a board player', () => {
    h = harness({ R: 60, level: 6 });
    const { combat, player } = h;
    combat.spawnOne('deckhand', v(2, ISLAND_Y, 0), 6, { engaged: true });
    player.mode = 'cutscene';
    h.run(4);
    expect(player.hits.length).toBe(0);
    player.mode = 'board';
    h.run(4);
    expect(player.hits.length).toBe(0);
    combat.spawnOne('skyray', v(10, ISLAND_Y, 0), 6, { engaged: true });
    h.run(8);
    expect(player.hits.some((x) => x.source && (x.source as { kind: string }).kind === 'skyray')).toBe(true);
    expect(player.hits.every((x) => (x.source as { kind: string }).kind !== 'deckhand')).toBe(true);
  });

  it('ground enemies do not wander off the island', () => {
    h = harness({ R: 8, px: 0, pz: 200, level: 3 });
    const { combat, player } = h;
    combat.addSpawnGroup({ id: 'w', defId: 'goat', center: v(0, ISLAND_Y, 0), radius: 10, count: 4, level: 3, respawn: 10 });
    player.pos.z = 90;
    h.run(40);
    expect(h.of('enemyKilled').length).toBe(0);
    for (const e of combat.enemies) expect(Math.hypot(e.pos.x, e.pos.z)).toBeLessThanOrEqual(8.2);
  });
});

describe('balance', () => {
  it('same-level normals die to 4–6 light hits (table)', () => {
    for (const def of Object.values(ENEMY_DEFS)) {
      if (def.rank !== 'normal') continue;
      for (let L = def.levelMin; L <= def.levelMax; L++) {
        const hits = Math.ceil(enemyMaxHp(def, L) / playerPowerAt(L));
        expect(hits, `${def.id} L${L}`).toBeGreaterThanOrEqual(4);
        expect(hits, `${def.id} L${L}`).toBeLessThanOrEqual(6);
      }
    }
  });

  it('time-to-kill in the simulation: a same-level deckhand takes 4–6 light fan hits', () => {
    for (const L of [4, 8, 11]) {
      h?.dispose();
      h = harness({ R: 60, level: L });
      const e = h.combat.spawnOne('deckhand', v(2, ISLAND_Y, 0), L);
      let n = 0;
      while (e.alive && n < 20) {
        e.pos.set(2, ISLAND_Y, 0);
        h.combat.playerMelee(sweep());
        n++;
      }
      expect(n).toBeGreaterThanOrEqual(4);
      expect(n).toBeLessThanOrEqual(6);
    }
  });

  it('enemy hits land around 8–10 % of player hp after assumed mitigation', async () => {
    const { enemyDamage, playerMaxHpAt, playerDefenseAt } = await import('../../src/game/data/enemies');
    for (const L of [1, 6, 12]) {
      const raw = enemyDamage(ENEMY_DEFS.deckhand, L, 1);
      const taken = (raw * 100) / (100 + playerDefenseAt(L));
      expect(taken / playerMaxHpAt(L)).toBeCloseTo(0.09, 3);
    }
  });

  it('nearest / rayEnemies / inCombat', () => {
    h = harness({ R: 60, level: 5 });
    const { combat, player } = h;
    const a = combat.spawnOne('deckhand', v(5, ISLAND_Y, 0), 5);
    const b = combat.spawnOne('deckhand', v(-8, ISLAND_Y, 0), 5);
    expect(combat.nearest(player.pos, 20)).toBe(a);
    expect(combat.nearest(player.pos, 20, { cone: { dir: v(-1, 0, 0), cos: 0.9 } })).toBe(b);
    expect(combat.nearest(player.pos, 3)).toBe(null);
    const out = v(0, 0, 0);
    expect(combat.rayEnemies(v(0, ISLAND_Y + 1, 0), v(1, 0, 0), 30, 0.1, out)).toBe(a);
    expect(out.x).toBeGreaterThan(4);
    expect(out.x).toBeLessThan(5);
    expect(combat.inCombat()).toBe(false);
    combat.playerMelee(sweep({ origin: v(4, ISLAND_Y + 1, 0), power: 0.01 }));
    expect(combat.inCombat()).toBe(true);
  });
});

describe('smoke / performance', () => {
  it('every non-boss def fights for 20 s without NaNs or exceptions', () => {
    h = harness({ R: 40, level: 8 });
    const { combat, player } = h;
    const ids = Object.values(ENEMY_DEFS).filter((d) => d.rank !== 'boss').map((d) => d.id);
    ids.forEach((id, i) => {
      const a = (i / ids.length) * Math.PI * 2;
      combat.spawnOne(id, v(Math.cos(a) * 12, ISLAND_Y, Math.sin(a) * 12), 8, { engaged: true });
    });
    let t = 0;
    h.run(20, () => {
      t += 1 / 60;
      player.pos.set(Math.cos(t * 0.5) * 6, ISLAND_Y, Math.sin(t * 0.5) * 6);
      for (const e of combat.enemies) {
        expect(Number.isFinite(e.pos.x + e.pos.y + e.pos.z + e.hp + e.yaw)).toBe(true);
      }
    });
    expect(player.hits.length).toBeGreaterThan(5);
    for (const p of combat.projectiles) expect(Number.isFinite(p.pos.x + p.pos.y + p.pos.z)).toBe(true);
  });

  it('40 active enemies: 60 s of simulation stays well inside a frame budget', () => {
    h = harness({ R: 60, level: 8 });
    const { combat } = h;
    const kinds = ['deckhand', 'gunner', 'gloomwing', 'goat', 'wisp', 'brute', 'skyray', 'bombardier'];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      combat.spawnOne(kinds[i % kinds.length], v(Math.cos(a) * 20, ISLAND_Y, Math.sin(a) * 20), 8, { engaged: i % 2 === 0 });
    }
    h.player.invulnerable = true;
    const t0 = performance.now();
    h.run(60);
    const msPerFrame = (performance.now() - t0) / 3600;
    expect(msPerFrame).toBeLessThan(2);
  });
});
