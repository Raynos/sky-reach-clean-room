import { afterEach, describe, expect, it } from 'vitest';
import type { Enemy, MeleeSweep } from '../../src/game/contracts';
import { zephraLockPos, zephraSegmentPos } from '../../src/game/combat';
import { discWorld, harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | null = null;
afterEach(() => {
  h?.dispose();
  h = null;
});

/** Hit everything targetable for exactly `amount` damage (crit-free stats). */
function smash(hx: Harness, amount: number, power = 1): number {
  hx.stats.meleePower = amount / power;
  const s: MeleeSweep = {
    origin: v(hx.player.pos.x, ISLAND_Y + 1, hx.player.pos.z),
    dir: v(1, 0, 0),
    range: 200,
    arcDeg: 360,
    height: 60,
    power,
    knock: 0,
    lift: 0,
    stagger: 0,
    tag: 'fan',
  };
  return hx.combat.playerMelee(s);
}

function phases(hx: Harness, e: Enemy): number[] {
  return hx.of('bossPhase').filter((x) => x.enemy === e).map((x) => x.phase);
}

function boss(hx: Harness, id: string, defId: string, level: number, radius: number): Enemy {
  hx.combat.addSpawnGroup({ id, defId, center: v(0, ISLAND_Y, 0), radius, count: 1, level, respawn: 0 });
  hx.run(0.5);
  const b = hx.combat.enemies.find((e) => e.defId === defId);
  expect(b).toBeTruthy();
  return b!;
}

describe('bosses', () => {
  it('Keelwarden: engages, summons at 66/33 %, enrages at 25 %, poise break, dies', () => {
    h = harness({ R: 30, level: 6, px: 0, pz: 8 });
    const k = boss(h, 'rootvault_heart', 'boss_keelwarden', 6, 18);
    expect(k.fx.phase).toBe(1);
    expect(phases(h, k)).toEqual([1]);
    h.run(6);
    expect(h.of('aoeTelegraph').some((t) => t.source === k)).toBe(true);
    // poise: heavy hits with negligible damage
    for (let i = 0; i < 6; i++) smash(h, 1.5, 1.5);
    expect(k.state).toBe('stagger');
    expect(k.attackId).toBe('poiseBreak');
    expect(k.stateDur).toBe(4);
    h.run(4.5);
    expect(k.fx.poise).toBe(1);
    const max = k.maxHp;
    smash(h, k.hp - max * 0.6);
    expect(k.fx.phase).toBe(2);
    expect(h.combat.groupAlive('rootvault_heart:adds')).toBe(3);
    h.run(1);
    smash(h, k.hp - max * 0.3);
    expect(phases(h, k)).toEqual([1, 2, 3]);
    h.run(1);
    smash(h, k.hp - max * 0.2);
    expect(phases(h, k)).toEqual([1, 2, 3, 4]);
    expect(k.fx.enrage).toBe(1);
    h.run(2);
    smash(h, k.hp + 1);
    expect(h.of('enemyKilled').some((x) => x.enemy === k && !x.knockedOff)).toBe(true);
    h.run(3);
    expect(h.combat.enemies.includes(k)).toBe(false);
  });

  it('Grask: runs his pattern, calls 2 deckhands at 50 %, dies', () => {
    h = harness({ R: 30, level: 10, px: 0, pz: 6 });
    const g = boss(h, 'gull_hold', 'boss_grask', 10, 14);
    const seen = new Set<string>();
    h.run(25, () => {
      if (g.state === 'windup') seen.add(g.attackId);
    });
    expect([...seen].sort()).toEqual(['anchor', 'chain', 'kegs', 'leap']);
    smash(h, g.hp - g.maxHp * 0.45);
    expect(phases(h, g)).toEqual([1, 2]);
    expect(h.combat.groupAlive('gull_hold:adds')).toBe(2);
    h.run(2);
    smash(h, g.hp + 1);
    expect(h.of('enemyKilled').some((x) => x.enemy === g)).toBe(true);
  });

  it('Vane → Zephra (locks) → Vane phase 3 → knocked off the edge', () => {
    h = harness({ R: 30, level: 12, px: 0, pz: 6 });
    const vane = boss(h, 'storm_crown', 'boss_vane', 12, 16);
    expect(vane.fx.phase).toBe(1);
    h.run(5);
    // one huge hit is clamped at 50 %
    smash(h, vane.maxHp * 0.9);
    expect(vane.hp).toBeCloseTo(vane.maxHp * 0.5);
    expect(vane.fx.phase).toBe(2);
    expect(vane.state).toBe('special');
    expect(vane.fx.untargetable).toBe(1);
    expect(smash(h, 1000)).toBe(0);
    h.run(1.5);
    const z = h.combat.enemies.find((e) => e.kind === 'zephra')!;
    expect(z).toBeTruthy();
    expect(z.spawnId).toBe('storm_crown:zephra');
    expect(phases(h, z)).toEqual([2]);
    // orbit geometry: 5 m inside the arena radius (close enough for a thumb to aim at), 10 m up
    expect(Math.hypot(z.pos.x, z.pos.z)).toBeCloseTo(11, 1);
    expect(z.pos.y).toBeCloseTo(ISLAND_Y + 10, 0);
    const head = v(0, 0, 0);
    zephraSegmentPos(z, 0, 24, head);
    expect(head.distanceTo(z.pos)).toBeLessThan(1e-6);
    const a0 = z.fx.angle;
    h.run(4);
    expect(z.fx.angle - a0).toBeCloseTo(0.2 * 4, 2);
    // melee does nothing to Zephra; shoot each lock with sparks
    h.stats.rangedPower = 1e6;
    const lp = v(0, 0, 0);
    for (let i = 0; i < 3; i++) {
      for (let tries = 0; tries < 5 && (z.fx[`lock${i}`] ?? 1) > 0; tries++) {
        zephraLockPos(z, i, lp);
        h.combat.playerShoot({ kind: 'spark', origin: v(lp.x, lp.y - 3, lp.z), dir: v(0, 1, 0), charge: 0 });
        h.run(1 / 60);
      }
      expect(z.fx[`lock${i}`]).toBe(0);
    }
    expect(phases(h, z)).toEqual([2, 3]);
    expect(z.state).toBe('dying');
    expect(z.fx.freed).toBe(1);
    expect(h.of('enemyKilled').some((x) => x.enemy === z)).toBe(false);
    h.run(2);
    expect(phases(h, vane)).toEqual([1, 2, 3]);
    expect(vane.fx.untargetable).toBe(0);
    const r0 = vane.fx.arenaR;
    expect(r0).toBeCloseTo(16, 0);
    h.run(10);
    expect(vane.fx.arenaR).toBeLessThan(r0);
    smash(h, vane.hp + 1);
    const k = h.of('enemyKilled').find((x) => x.enemy === vane);
    expect(k?.knockedOff).toBe(true);
    expect(h.of('enemyLeftEdge').some((x) => x.enemy === vane)).toBe(true);
    h.run(4);
    expect(h.combat.enemies.includes(vane)).toBe(false);
    expect(h.combat.enemies.includes(z)).toBe(false);
  });

  it('bosses reset when the player dies', () => {
    h = harness({ R: 30, level: 6, px: 0, pz: 8 });
    const k = boss(h, 'rv', 'boss_keelwarden', 6, 18);
    smash(h, k.maxHp * 0.5);
    expect(h.combat.groupAlive('rv:adds')).toBe(3);
    h.player.alive = false;
    h.player.mode = 'dead';
    h.run(5);
    expect(k.hp).toBe(k.maxHp);
    expect(k.fx.phase).toBe(0);
    expect(h.combat.groupAlive('rv:adds')).toBe(0);
  });
});

describe('arena mechanisms', () => {
  it('Grask catches the ring only when the committed anchor line meets it', () => {
    h = harness({ R: 30, level: 10, px: 0, pz: 8 });
    const ring = v(0, ISLAND_Y, 5.5);
    const g = boss(h, 'gull_hold', 'boss_grask', 10, 14);
    h.combat.setGraskAnchorRing(ring);
    let baited = false;
    h.run(3, () => {
      if (baited || g.attackId !== 'anchor' || g.state !== 'windup') return;
      expect(h!.combat.canUseArenaAction('gull_louvers', ring)).toBe(false);
      baited = true;
      h!.player.pos.x = 4;
    });
    expect(baited).toBe(true);
    expect(h.of('graskAnchorCaught').map(({ enemy }) => enemy)).toEqual([g]);
    expect(h.player.hits).toHaveLength(0);
    expect(g.attackId).toBe('gull_louvers');
    expect(g.stateDur).toBe(6);
    expect(h.combat.canUseArenaAction('gull_louvers', ring)).toBe(true);
    h.run(6.1);
    expect(h.combat.canUseArenaAction('gull_louvers', ring)).toBe(false);
  });

  it('Grask recovers normally when his anchor is baited away from the ring', () => {
    h = harness({ R: 30, level: 10, px: 0, pz: 8 });
    const ring = v(4.5, ISLAND_Y, -1.5);
    const g = boss(h, 'gull_hold', 'boss_grask', 10, 14);
    h.combat.setGraskAnchorRing(ring);
    h.run(3.3);
    expect(g.state).toBe('recover');
    expect(g.attackId).toBe('anchor');
    expect(h.of('graskAnchorCaught')).toHaveLength(0);
    expect(h.combat.canUseArenaAction('gull_louvers', ring)).toBe(false);
  });

  it('interrupts the Keelwarden’s tell when the wind vane turns', () => {
    h = harness({ R: 30, level: 6, px: 0, pz: 8 });
    const g = boss(h, 'rootvault_heart', 'boss_keelwarden', 6, 18);
    const control = v(7, ISLAND_Y, 6);
    expect(h.combat.useArenaAction('rootvault_turn_wind', control)).toBe(false);
    h.run(1);
    expect(g.state).toBe('windup');
    expect(h.combat.useArenaAction('rootvault_turn_wind', control)).toBe(true);
    expect(g.state).toBe('stagger');
    expect(g.stateDur).toBe(4);
    expect(g.attackId).toBe('rootvault_turn_wind');
    h.run(2.5);
    expect(h.player.hits).toHaveLength(0);
    expect(h.of('enemyAttack').some(({ enemy, phase }) => enemy === g && phase === 'active')).toBe(false);
  });
});

describe('the Crown’s punish windows', () => {
  it('Harrow commits to the shown lane and gives a clean punish after a sidestep', () => {
    h = harness({ R: 45, level: 12, px: 0, pz: 8 });
    const harrow = boss(h, 'storm_crown', 'boss_vane', 12, 28);
    let dodged = false;
    h.run(4, () => {
      const lane = h!.of('aoeTelegraph').find((t) => t.source === harrow && t.kind === 'line');
      if (dodged || !lane || harrow.attackId !== 'dash' || harrow.state !== 'windup') return;
      const d = lane.dir!;
      h!.player.pos.x += d.z * 3.2;
      h!.player.pos.z -= d.x * 3.2;
      dodged = true;
    });
    expect(dodged).toBe(true);
    expect(h.player.hits).toHaveLength(0);
    expect(h.of('enemyAttack').filter((event) => event.enemy === harrow && event.attackId === 'dash').map((event) => event.phase))
      .toEqual(['windup', 'active']);
    expect(h.of('enemyThreatEnded').some((event) => event.enemy === harrow && event.attackId === 'dash')).toBe(true);
  });

  it('turns the final gale into a real landing and a stronger player punish', () => {
    h = harness({ R: 40, level: 12, px: -13, pz: 9 });
    h.combat.setCrownCheckpoint({ phase: 'final', broken: 7, galeTurned: false });
    const harrow = boss(h, 'storm_crown', 'boss_vane', 12, 28);
    const vane = v(-13, ISLAND_Y, 9);
    expect(harrow.attackId).toBe('gale_sweep');
    const hp = harrow.hp;
    expect(h.combat.useArenaAction('crown_gale_vane', vane)).toBe(true);
    expect(harrow.state).toBe('airborne');
    expect(harrow.attackId).toBe('crown_gale_vane');
    expect(h.combat.useArenaAction('crown_gale_vane', vane)).toBe(false);
    h.run(0.45);
    expect(harrow.pos.y).toBeGreaterThan(ISLAND_Y + 1);
    expect(h.of('crownGaleCounter').map(e => e.phase)).toEqual(['release']);
    h.run(1);
    expect(harrow.grounded).toBe(true);
    expect(harrow.state).toBe('stagger');
    expect(harrow.stateDur).toBe(8);
    const [release, land] = h.of('crownGaleCounter');
    expect(land).toMatchObject({ phase: 'land', duration: 8, enemy: harrow });
    expect(land.landing.distanceTo(release.landing)).toBeLessThan(0.4);
    expect(land.landing.distanceTo(vane)).toBeLessThan(5.5);
    expect(release.from.distanceTo(land.landing)).toBeGreaterThan(6);
    expect(harrow.hp).toBe(hp);

    h.player.pos.copy(harrow.pos).z += 2;
    expect(smash(h, 100)).toBe(1);
    expect(hp - harrow.hp).toBe(200);
    h.run(7.8);
    expect(harrow.state).not.toBe('stagger');
    expect(h.of('enemyAttack').some((event) => event.attackId === 'gale_sweep' && event.phase === 'active')).toBe(false);
    expect(h.player.hits).toHaveLength(0);
  });

  it('cancels a launched wave and lets a rider who already earned the story flag use the wheel after a lost attempt', () => {
    h = harness({ R: 40, level: 12, px: -13, pz: 9 });
    h.combat.setCrownCheckpoint({ phase: 'final', broken: 7, galeTurned: true });
    const harrow = boss(h, 'storm_crown', 'boss_vane', 12, 28);
    const vane = v(-13, ISLAND_Y, 9);
    let caught = false;
    h.run(2, () => {
      if (caught || !h!.combat.hazards.some(wave => wave.sourceId === harrow.id && wave.alive)) return;
      caught = h!.combat.useArenaAction('crown_gale_vane', vane);
      expect(h!.combat.hazards.some(wave => wave.sourceId === harrow.id && wave.alive)).toBe(false);
    });
    expect(caught).toBe(true);
    expect(h.player.hits).toHaveLength(0);
    expect(h.combat.useArenaAction('crown_gale_vane', vane)).toBe(false);
    h.player.alive = false;
    h.run(4.2);
    expect(harrow.fx.phase).toBe(0);
    h.player.alive = true;
    h.run(0.5);
    expect(harrow.fx.phase).toBe(3);
    expect(h.combat.useArenaAction('crown_gale_vane', vane)).toBe(true);
    expect(h.of('crownGaleCounter').filter(e => e.phase === 'release')).toHaveLength(2);
  });

  it('keeps Harrow on the original footing if every inward lane is blocked', () => {
    const world = { ...discWorld(40), lineOfSight: () => false };
    h = harness({ world, level: 12, px: -13, pz: 9 });
    h.combat.setCrownCheckpoint({ phase: 'final', broken: 7, galeTurned: false });
    const harrow = boss(h, 'storm_crown', 'boss_vane', 12, 28);
    const at = harrow.pos.clone();
    expect(h.combat.useArenaAction('crown_gale_vane', h.player.pos)).toBe(true);
    h.run(1.1);
    expect(harrow.grounded).toBe(true);
    expect(harrow.state).toBe('stagger');
    expect(harrow.pos.toArray()).toEqual(at.toArray());
    expect(h.of('crownGaleCounter').map(e => e.landing.toArray())).toEqual([at.toArray(), at.toArray()]);
  });

  it('lets the ordinary reed fan reverse the final gale at close range', () => {
    h = harness({ R: 40, level: 12, pz: 3 });
    h.combat.setCrownCheckpoint({ phase: 'final', broken: 7, galeTurned: true });
    const harrow = boss(h, 'storm_crown', 'boss_vane', 12, 28);
    let reversed = false;
    const power = h.stats.meleePower;
    h.run(1.6, () => {
      if (reversed || harrow.attackId !== 'gale_sweep' || harrow.state !== 'windup' || harrow.stateTime < harrow.stateDur * 0.6) return;
      const origin = h!.player.pos.clone().add(v(0, 1.05, 0));
      const dir = harrow.pos.clone().sub(origin).setY(0).normalize();
      reversed = h!.combat.playerMelee({
        origin, dir, power: 1, arcDeg: 150, height: 2.4, knock: 4.5, lift: 1, range: 2.7, stagger: 0.25, tag: 'fan',
      }) > 0;
    });
    expect(reversed).toBe(true);
    expect(h.of('enemyHit').find((event) => event.tag === 'harrow_reversal')?.amount).toBeCloseTo(1.65 * power);
    expect(harrow.attackId).toBe('harrow_reversal');
    expect(harrow.stateDur).toBe(3.8);
    expect(h.combat.hazards).toHaveLength(0);
  });

  it('Zephra’s breath follows the announced floor line, which can be sidestepped', () => {
    h = harness({ R: 40, level: 12, pz: 5 });
    const zephra = h.combat.spawnOne('boss_zephra', v(0, ISLAND_Y, 0), 12);
    let laneReady = false;
    h.run(6.6, () => {
      if (laneReady) return;
      const line = h!.of('aoeTelegraph').find((t) => t.source === zephra && t.kind === 'line');
      if (!line) return;
      const d = line.dir!;
      h!.player.pos.x += d.z * 3.2;
      h!.player.pos.z -= d.x * 3.2;
      laneReady = true;
      expect(line.time).toBeCloseTo(1.2);
    });
    expect(laneReady).toBe(true);
    expect(h.of('enemyAttack').some((event) => event.enemy === zephra && event.attackId === 'breath' && event.phase === 'active')).toBe(true);
    expect(h.player.hits).toHaveLength(0);
  });
});
