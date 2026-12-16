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
