import { afterEach, describe, expect, it } from 'vitest';
import type { MeleeSweep } from '../../src/game/contracts';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

let h: Harness | undefined;
afterEach(() => h?.dispose());

function reedFan(origin: MeleeSweep['origin'], target: MeleeSweep['origin']): MeleeSweep {
  return {
    origin, dir: target.clone().sub(origin).setY(0).normalize(), range: 2.7, arcDeg: 150, height: 2.4,
    power: 1, knock: 4.5, lift: 1, stagger: 0.25, tag: 'fan',
  };
}

describe('Zephyrlings and the reed fan', () => {
  it('can be sidestepped, drops onto reachable ground, and stays there through a normal starter hit', () => {
    h = harness({ R: 20, level: 2 });
    const { combat, player } = h;
    const wisp = combat.spawnOne('wisp', v(6, ISLAND_Y, 0), 2, { engaged: true });
    let dodged = false;
    let touched = false;
    h.run(3, () => {
      if (wisp.state === 'windup' && wisp.stateTime >= 0.5) {
        dodged = true;
        player.pos.z = 1.8;
      }
      if (!dodged || touched || wisp.state !== 'recover') return;
      player.pos.x += 4.8 / 60;
      if (!wisp.grounded || player.pos.distanceTo(wisp.pos) > 2.82) return;
      const origin = player.pos.clone().add(v(0, 1.05, 0));
      touched = combat.playerMelee(reedFan(origin, wisp.pos)) > 0;
    });
    expect(dodged).toBe(true);
    expect(touched).toBe(true);
    expect(wisp.hp).toBeLessThan(wisp.maxHp);
    expect(player.hits).toHaveLength(0);
    const opening = h.of('enemyHit').find(({ enemy }) => enemy === wisp);
    expect(opening?.tag).toBe('fan');
  });

  it('can redirect the same puff into two foes, ending its hostile commitment immediately', () => {
    h = harness({ R: 20, level: 2 });
    const { combat, player } = h;
    const a = combat.spawnOne('wisp', v(6, ISLAND_Y, 0), 2, { engaged: true });
    h.run(0.7);
    const b = combat.spawnOne('wisp', v(6, ISLAND_Y, 1.8), 2, { engaged: true });
    const origin = player.pos.clone().add(v(0, 1.05, 0));
    h.run(3, () => {
      if (h!.of('puffReversed').length) return;
      const puff = combat.projectiles.find((p) => p.kind === 'enemyPuff' && p.pos.distanceTo(origin) < 2.6);
      if (puff) expect(combat.playerMelee(reedFan(origin, puff.pos))).toBe(1);
    });
    const reversals = h.of('puffReversed');
    expect(reversals).toHaveLength(1);
    expect(reversals[0].source).toBe(a);
    expect(h.of('enemyThreatEnded').some(({ enemy, attackId }) => enemy === a && attackId === 'puff')).toBe(true);
    const hits = h.of('enemyHit').filter(({ tag }) => tag === 'puff_reversal');
    expect(hits.map(({ enemy }) => enemy)).toEqual(expect.arrayContaining([a, b]));
    expect(player.hits).toHaveLength(0);
  });

  it('searches back toward land before attacking from just outside the meadow rim', () => {
    h = harness({ R: 12, level: 2, px: 8.5, pz: 0 });
    const { combat } = h;
    const wisp = combat.spawnOne('wisp', v(15, ISLAND_Y, 0), 2, { engaged: true });
    let earliest = Infinity;
    let grounding = 0;
    h.run(5.6, () => {
      if (wisp.state === 'windup') earliest = Math.min(earliest, Math.hypot(wisp.pos.x, wisp.pos.z));
      if (wisp.grounded && wisp.fx.groundedOpening) grounding += 1 / 60;
    });
    expect(earliest).toBeLessThan(12);
    expect(grounding).toBeGreaterThanOrEqual(1.5);
    expect(wisp.alive).toBe(true);
  });
});

describe('Old Butterhorn’s fence', () => {
  it('breaks when a readable ram crosses the rail after a sidestep', () => {
    h = harness({ R: 30, level: 4, pz: 3 });
    const { combat, player } = h;
    combat.setRamFence(v(0, ISLAND_Y, 0));
    const goat = combat.spawnOne('elite_butterhorn', v(0, ISLAND_Y, -8), 4, { engaged: true });
    let told = false;
    h.run(3, () => {
      if (told || goat.state !== 'windup') return;
      told = true;
      player.pos.x = 3.5;
    });
    expect(h.of('ramFenceBroken')).toHaveLength(1);
    expect(h.of('ramFenceBroken')[0].enemy).toBe(goat);
    expect(player.hits).toHaveLength(0);
  });

  it('can be broken by turning Butterhorn’s shoulder with the starter fan', () => {
    h = harness({ R: 30, level: 3, pz: -2.2 });
    const { combat, player } = h;
    const fence = v(6, ISLAND_Y, 0);
    combat.setRamFence(fence);
    const goat = combat.spawnOne('elite_butterhorn', v(4.2, ISLAND_Y, -2.2), 4, { engaged: true });
    let turned = false;
    h.run(2.4, () => {
      if (turned || goat.attackId !== 'ram' || goat.state !== 'windup' || goat.stateTime < goat.stateDur * 0.5) return;
      const origin = player.pos.clone().add(v(0, 1.05, 0));
      turned = combat.playerMelee(reedFan(origin, fence)) > 0;
    });
    expect(turned).toBe(true);
    expect(h.of('enemyHit').some(({ tag }) => tag === 'fan_reversal')).toBe(true);
    expect(h.of('ramFenceBroken').map(({ point }) => point.toArray())).toEqual([fence.toArray()]);
    expect(player.hits).toHaveLength(0);
  });

  it('does not open when Butterhorn charges alongside the fence', () => {
    h = harness({ R: 30, level: 4, px: 5, pz: -1.2 });
    const { combat } = h;
    combat.setRamFence(v(0, ISLAND_Y, 0));
    combat.spawnOne('elite_butterhorn', v(-7, ISLAND_Y, -1.2), 4, { engaged: true });
    h.run(3);
    expect(h.of('enemyAttack').some(({ attackId, phase }) => attackId === 'ram' && phase === 'active')).toBe(true);
    expect(h.of('ramFenceBroken')).toHaveLength(0);
  });
});

it('a shoulder ram completes its tell, then returns home instead of pursuing into town', () => {
  h = harness({ R: 50, level: 1, px: 5 });
  const { combat, player } = h;
  combat.addSpawnGroup({
    id: 'westgate_duel', defId: 'goat', center: v(0, ISLAND_Y, 0), radius: 1, count: 1,
    level: 1, respawn: 0, leash: 8, rareChance: 0,
  });
  h.run(1);
  const goat = combat.enemies[0];
  expect(goat.state).toBe('windup');
  player.pos.x = 14;
  h.run(8);
  expect(goat.engaged).toBe(false);
  expect(goat.pos.x).toBeLessThan(8);
  expect(h.of('enemyAttack').filter(({ enemy, phase }) => enemy === goat && phase === 'windup')).toHaveLength(1);
  expect(player.hits).toHaveLength(0);
});

it('can catch a charge on the trailing edge without giving the swing a second hit', () => {
  h = harness({ R: 35, level: 1 });
  const { combat, player } = h;
  const ram = combat.spawnOne('goat', v(6.6, ISLAND_Y, 0), 1, { spawnId: 'westgate_duel', engaged: true });
  const arc = reedFan(player.pos.clone().add(v(0, 1.05, 0)), ram.pos);
  let intercepted = 0;
  let grazed = false;
  h.run(1.65, () => {
    if (ram.state === 'windup' && ram.stateTime > ram.stateDur - .08 && !grazed) {
      grazed = true;
      expect(combat.playerMelee(arc)).toBe(0);
    }
    if (!grazed) return;
    expect(combat.playerMelee({ ...arc, tag: 'maul' }, 'followThrough')).toBe(0);
    expect(combat.playerMelee({ ...arc, dir: v(-1, 0, 0) }, 'followThrough')).toBe(0);
    intercepted += combat.playerMelee(arc, 'followThrough');
  });
  expect(grazed).toBe(true);
  expect(intercepted).toBe(1);
  expect(h.of('enemyHit').map(hit => hit.tag)).toEqual(['fan_reversal']);
  expect(player.hits).toHaveLength(0);
  const neighbour = combat.spawnOne('goat', v(1.8, ISLAND_Y, 0), 1);
  expect(combat.playerMelee(arc, 'followThrough')).toBe(0);
  expect(neighbour.hp).toBe(neighbour.maxHp);
});

it('lets the first shoulder ram finish its skid, nuzzle a nearby apple and take a deliberate rematch', () => {
  h = harness({ R: 35, level: 1 });
  const { combat, player } = h;
  const goat = combat.spawnOne('goat', v(4.4, ISLAND_Y, 0), 1, { spawnId: 'westgate_duel', engaged: true });
  let reversed = false;
  h.run(1.5, () => {
    if (reversed || goat.state !== 'windup' || goat.stateTime < goat.stateDur * 0.55) return;
    const origin = player.pos.clone().add(v(0, 1.05, 0));
    const impact = goat.pos.clone();
    reversed = combat.playerMelee(reedFan(origin, impact)) > 0;
    expect(goat.fx.shoulderRest).toBe(1);
    expect(goat.engaged).toBe(false);
    expect(goat.state).toBe('stagger');
  });
  expect(reversed).toBe(true);
  h.run(1.4);
  expect(goat.engaged).toBe(false);
  const apple = goat.pos.clone().add(v(2.35, 0.1, -0.3));
  combat.setShoulderApple(apple);
  h.run(5.0);
  expect(goat.fx.shoulderRest).toBe(2);
  expect(goat.fx.appleX).toBe(apple.x);
  expect(goat.fx.appleZ).toBe(apple.z);
  expect(goat.pos.distanceTo(apple)).toBeLessThan(1);
  expect(goat.engaged).toBe(false);
  expect(player.hits).toHaveLength(0);
  expect(h.of('enemyAttack').filter(({ enemy, phase }) => enemy === goat && phase === 'windup')).toHaveLength(1);

  player.pos.copy(goat.pos).add(v(-2, 0, 0));
  const origin = player.pos.clone().add(v(0, 1.05, 0));
  expect(combat.playerMelee(reedFan(origin, goat.pos))).toBe(1);
  expect(goat.fx.shoulderRest).toBe(0);
  expect(goat.engaged).toBe(true);
  h.run(3);
  expect(h.of('enemyAttack').filter(({ enemy, phase }) => enemy === goat && phase === 'windup')).toHaveLength(2);
});

it('keeps the first rope approach quiet after a road ram reversal, even if the player waits', () => {
  h = harness({ R: 45, level: 1 });
  const { combat, player } = h;
  const goat = combat.spawnOne('goat', v(4.4, ISLAND_Y, 0), 1, { spawnId: 'westgate_road', engaged: true });
  let reversed = false;
  h.run(1.5, () => {
    if (reversed || goat.state !== 'windup' || goat.stateTime < goat.stateDur * 0.55) return;
    const origin = player.pos.clone().add(v(0, 1.05, 0));
    reversed = combat.playerMelee(reedFan(origin, goat.pos)) > 0;
  });
  expect(reversed).toBe(true);
  h.run(25);
  expect(goat.alive).toBe(true);
  expect(goat.engaged).toBe(false);
  expect(player.hits).toHaveLength(0);

  player.pos.copy(goat.pos).add(v(-21, 0, 0));
  h.run(1);
  expect(goat.fx.shoulderRest).toBe(0);
  player.pos.copy(goat.pos).add(v(-4, 0, 0));
  h.run(2);
  expect(goat.engaged).toBe(true);
});

describe('keg fuse', () => {
  it('warns at the keg’s actual resting point for a full fuse and cannot damage before then', () => {
    h = harness({ R: 30, level: 8 });
    const { combat, player } = h;
    combat.spawnOne('bombardier', v(11, ISLAND_Y, 0), 8, { engaged: true });
    let time = 0;
    let armedAt = -1;
    let detonatedAt = -1;
    h.run(4.4, () => {
      time += 1 / 60;
      const warn = h!.of('aoeTelegraph')[0];
      const armed = h!.of('projectileArmed')[0];
      const hit = h!.of('projectileHit').find((event) => event.p.kind === 'enemyBomb');
      if (warn && armedAt < 0) {
        const keg = combat.projectiles.find((p) => p.kind === 'enemyBomb')!;
        armedAt = time;
        expect(keg.pos.distanceTo(warn.pos)).toBeLessThan(0.001);
        expect(armed.pos.distanceTo(warn.pos)).toBeLessThan(0.001);
        expect(armed.duration).toBe(0.85);
        expect(keg.fx.armed).toBe(1);
        expect(player.hits).toHaveLength(0);
        player.pos.x = warn.pos.x;
        player.pos.z = warn.pos.z;
      }
      if (hit && detonatedAt < 0) detonatedAt = time;
    });
    expect(armedAt).toBeGreaterThan(0);
    expect(detonatedAt).toBeGreaterThan(armedAt + 0.84);
    expect(h.of('projectileHit')[0].hitPlayer).toBe(true);
    expect(h.of('projectileArmed')).toHaveLength(1);
  });
});
