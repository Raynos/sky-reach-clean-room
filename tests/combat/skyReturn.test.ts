import { afterEach, expect, it } from 'vitest';
import { harness, ISLAND_Y, v, type Harness } from './helpers';

let run: Harness;
afterEach(() => run.dispose());

it('keeps Galecaller hurt after a full Bellows shot sends it out over the clouds', () => {
  run = harness({ R: 21, level: 10, px: 11 });
  const { combat, player } = run;
  const crow = combat.spawnOne('elite_gale', v(0, ISLAND_Y, 0), 10, { engaged: true, spawnId: 'shrine_gale_warden' });
  // The warden ends its swoop at the rim while the player holds the shrine.
  crow.pos.set(19, ISLAND_Y + 1.5, 0);
  const origin = player.pos.clone().add(v(0, 1.55, 0));
  combat.playerShoot({ kind: 'bolt', origin, dir: v(1, 0, 0), charge: 1 });
  run.run(.15);
  const hitHp = crow.hp;
  expect(hitHp).toBeLessThan(crow.maxHp);
  expect(crow.state).toBe('airborne');
  let low = Infinity, reach = 0, alerted = true, returnTime = Infinity;
  let n = 0;
  run.run(12, () => {
    n++;
    low = Math.min(low, crow.pos.y - ISLAND_Y);
    reach = Math.max(reach, crow.pos.x);
    alerted &&= crow.engaged;
    if (crow.state === 'windup') returnTime = Math.min(returnTime, n / 60);
  });
  expect(reach).toBeGreaterThan(28);
  expect(crow.hp).toBe(hitHp);
  expect(alerted).toBe(true);
  expect(returnTime).toBeLessThan(7);
  expect(low).toBeGreaterThan(-4);
});

it('turns back from beyond the tether, but still gives up when the shrine is empty', () => {
  run = harness({ R: 19, level: 10, px: 8 });
  const { combat, player } = run;
  const crow = combat.spawnOne('elite_gale', v(0, ISLAND_Y, 0), 10, { engaged: true, spawnId: 'shrine_gale_warden' });
  crow.pos.set(49, ISLAND_Y + 2, 0);
  crow.hp -= 313;
  run.run(1.2);
  expect(crow.hp).toBe(crow.maxHp - 313);
  expect(crow.engaged).toBe(true);
  expect(crow.pos.x).toBeLessThan(49);
  player.pos.set(-80, ISLAND_Y, 0);
  run.run(10);
  expect(crow.engaged).toBe(false);
  expect(crow.hp).toBe(crow.maxHp);
});

it('still lands a full shot on solid ground and leaves an opening', () => {
  run = harness({ R: 75, level: 10, px: 11 });
  const { combat, player } = run;
  const crow = combat.spawnOne('elite_gale', v(0, ISLAND_Y, 0), 10, { engaged: true });
  crow.pos.set(16, ISLAND_Y + 1.5, 0);
  combat.playerShoot({ kind: 'bolt', origin: player.pos.clone().add(v(0, 1.55, 0)), dir: v(1, 0, 0), charge: 1 });
  let landed = false;
  run.run(2.2, () => {
    if (crow.pos.y === ISLAND_Y && crow.state === 'stagger') landed = true;
  });
  expect(landed).toBe(true);
  expect(crow.hp).toBeLessThan(crow.maxHp);
});
