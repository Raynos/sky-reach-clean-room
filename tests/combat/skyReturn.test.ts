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

it('separates the guns from the flock and lands a living Galecaller on the signal run', () => {
  run = harness({ R: 26, level: 10, px: 8 });
  const { combat } = run;
  const place = (def: string, id: string, x: number) =>
    combat.spawnOne(def, v(x, ISLAND_Y, 0), 10, { engaged: true, spawnId: id });
  const guns = place('gunner', 'shrine_gale_guns', -5);
  const bird = place('elite_gale', 'shrine_gale_warden', 2);
  const other = place('gunner', 'kite_camp', -10);
  expect(combat.galeSignal(v(-12, ISLAND_Y, 1), 'vane')).toBe(2);
  expect(guns.alive).toBe(false);
  expect(bird.state).toBe('stagger');
  expect(bird.hp).toBe(bird.maxHp);
  run.run(1.4);
  const flock = place('stormcrow', 'shrine_gale_flock', -2);
  const catchAt = v(3.22, ISLAND_Y, 6.38);
  expect(combat.galeSignal(catchAt, 'wing')).toBe(2);
  expect(flock.alive).toBe(false);
  expect(other.hp).toBe(other.maxHp);
  expect(bird.hp).toBeCloseTo(bird.maxHp * .77);
  run.run(.44);
  expect(bird.pos.y).toBeGreaterThan(ISLAND_Y + 2.5);
  run.run(1.43);
  expect(bird.pos.distanceTo(catchAt)).toBeLessThan(.75);
  expect(bird.state).toBe('stagger');
  expect(bird.fx.groundedOpening).toBe(1);
  run.run(6.1);
  expect(bird.fx.groundedOpening).toBe(0);
});

it('leaves the finishing blow and bounty to the rider', () => {
  run = harness({ R: 20, level: 10, px: 4 });
  const at = v(0, ISLAND_Y, 0);
  const bird = run.combat.spawnOne('elite_gale', at.clone(), 10, { engaged: true, spawnId: 'shrine_gale_warden' });
  bird.hp = 15;
  run.combat.galeSignal(at, 'wing');
  expect(bird.alive).toBe(true);
  expect(bird.hp).toBe(1);
  run.combat.galeSignal(at, 'wing');
  expect(bird.hp).toBe(1);
});
