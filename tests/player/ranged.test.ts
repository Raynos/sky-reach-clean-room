import { PerspectiveCamera, Vector3 } from 'three';
import { afterEach, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { createCombat } from '../../src/game/combat';
import type { PlayerShot } from '../../src/game/contracts';
import { ITEMS } from '../../src/game/data/items';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { CameraRig } from '../../src/player/camera';
import { EYE, Player } from '../../src/player/player';
import type { Engine } from '../../src/render/engine';

let cleanup: (() => void) | null = null;
afterEach(() => {
  cleanup?.();
  cleanup = null;
});

async function range(hz: number, wall = false, itemId = 'xbow_reed') {
  const dt = 1 / hz;
  const physics = await Physics.create(-100);
  physics.addBox(0, -1, 0, 20, 1, 20);
  if (wall) physics.addBox(0, 1, 0.531, 3, 1, 0.023);
  physics.step(dt);
  const engine = { camera: new PerspectiveCamera(56, 1, 0.12, 200), baseFov: 56, applyFov() {} };
  const rig = new CameraRig(engine as unknown as Engine, physics);
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm',
    attack: false, aim: false, aiming: false, uiOpen: false, trigger: '',
    settings: { aimMode: 'toggle' as 'toggle' | 'hold' },
    pressed(action: string) { return this.trigger === action; },
    held(action: string) { return (this.attack && action === 'attack') || (this.aim && action === 'aim'); },
  };
  const rpg = createRpg({ storage: memoryStorage(), autoload: false });
  rpg.dev.setLevel(Math.max(6, ITEMS[itemId].level));
  rpg.dev.give(itemId);
  expect(rpg.equipped.ranged?.itemId).toBe(itemId);
  const player = new Player(physics, pad as unknown as Input, rig, rpg);
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats() });
  player.combat = combat;
  player.resetRide(new Vector3(0, 0.05, 0), 0);
  rig.snapBehind(0, 0);
  const shots: PlayerShot[] = [];
  const wallHits: Vector3[] = [];
  const offShot = bus.on('playerShot', (event) => shots.push(event));
  const offHit = bus.on('projectileHit', ({ p, enemy, pos }) => {
    if (p.fromPlayer && !enemy) wallHits.push(pos);
  });
  cleanup = () => {
    offShot();
    offHit();
    player.dispose();
    rpg.dispose();
    physics.dispose();
  };
  function run(frames: number, trigger = '') {
    pad.trigger = trigger;
    for (let f = 0; f < frames; f++) {
      physics.step(dt);
      player.update(dt);
      combat.update(dt);
      rig.fpTarget = player.firstPerson ? 1 : 0;
      rig.update(dt, { pos: player.pos, vel: player.vel, yaw: player.yaw, eye: EYE }, 0);
      pad.trigger = '';
      pad.look.x = pad.look.y = 0;
    }
  }
  run(5);
  return { player, pad, rig, combat, shots, wallHits, run };
}

it('toggles fine aim only with a drawn ranged weapon and clears it on interruption or holster', async () => {
  const { player, pad, rig, run } = await range(60);
  run(1, 'aim');
  expect(rig.adsTarget).toBe(0);
  run(1, 'swap');
  expect(player.firstPerson).toBe(true);
  run(1, 'aim');
  run(24);
  expect(rig.adsTarget).toBe(1);
  expect(rig.ads).toBeGreaterThan(0.9);
  expect(pad.aiming).toBe(true);
  run(1, 'aim');
  expect(rig.adsTarget).toBe(0);
  run(1, 'skill'); // The existing touch fine-aim button uses this action while ranged is out.
  expect(rig.adsTarget).toBe(1);
  pad.uiOpen = true;
  run(1);
  expect(rig.adsTarget).toBe(0);
  pad.uiOpen = false;
  run(1, 'aim');
  run(1, 'swap');
  expect(player.firstPerson).toBe(false);
  expect(pad.aiming).toBe(false);
  run(1, 'swap');
  expect(rig.adsTarget).toBe(0);
});

it('holds fine aim when the Hold setting is selected', async () => {
  const { pad, rig, run } = await range(60);
  pad.settings.aimMode = 'hold';
  run(1, 'swap');
  pad.aim = true;
  run(1, 'aim');
  run(3);
  expect(rig.adsTarget).toBe(1);
  expect(pad.aiming).toBe(true);
  pad.aim = false;
  run(1);
  expect(rig.adsTarget).toBe(0);
  expect(pad.aiming).toBe(false);
});

it.each([30, 60])('keeps a deliberate trigger press during the draw at %s Hz', async (hz) => {
  const { player, pad, shots, run } = await range(hz);
  run(1, 'swap');
  expect(player.firstPerson).toBe(true);
  pad.attack = true;
  run(Math.round(1.5 * hz), 'attack');
  expect(player.pumps).toBe(player.maxPumps);
  expect(shots).toHaveLength(0);
  pad.attack = false;
  run(1);
  expect(shots.map((shot) => shot.charge)).toEqual([1]);
});

it('clears an early tap when a menu interrupts the draw', async () => {
  const { pad, shots, run } = await range(60);
  run(1, 'swap');
  run(1, 'attack');
  pad.uiOpen = true;
  run(20);
  pad.uiOpen = false;
  run(25);
  expect(shots).toHaveLength(0);
  run(1, 'attack');
  expect(shots.map((shot) => shot.charge)).toEqual([0.12]);
});

it.each([30, 60])('fires a tapped flintlock during the draw and repeats on a hold at %s Hz', async (hz) => {
  const { pad, shots, run } = await range(hz, false, 'pistol_spark');
  run(1, 'swap');
  pad.attack = true;
  run(1, 'attack');
  pad.attack = false;
  expect(shots).toHaveLength(0);
  run(Math.ceil(0.55 * hz));
  expect(shots.map((shot) => shot.kind)).toEqual(['spark']);
  pad.attack = true;
  run(Math.ceil(0.65 * hz), 'attack');
  expect(shots.filter((shot) => shot.kind === 'spark').length).toBeGreaterThan(2);
});

it.each([
  { hz: 30, itemId: 'hawk_paper', cap: 3 },
  { hz: 60, itemId: 'hawk_gilded', cap: 4 },
])('keeps $cap Hawks circling at $hz Hz and sends the earliest out on the next launch', async ({ hz, itemId, cap }) => {
  const { combat, shots, run } = await range(hz, false, itemId);
  run(1, 'swap');
  run(1, 'attack');
  expect(shots).toHaveLength(0);
  run(Math.ceil(0.25 * hz));
  expect(shots.map(({ kind }) => kind)).toEqual(['hawk']);
  for (let i = 1; i < cap; i++) {
    run(Math.ceil(0.56 * hz));
    run(1, 'attack');
  }
  const circling = () => combat.projectiles.filter((p) => p.kind === 'hawk' && p.fx.phase === 0);
  expect(circling()).toHaveLength(cap);
  const first = circling()[0];
  run(Math.ceil(0.56 * hz));
  expect(first.fx.phase).toBe(0);
  run(1, 'attack');
  expect(shots).toHaveLength(cap + 1);
  expect(first.fx.phase).toBe(1);
  expect(circling()).toHaveLength(cap);
});

it('uses the look movement on the same update as release', async () => {
  const { pad, shots, run } = await range(30);
  run(30, 'swap');
  pad.attack = true;
  run(35, 'attack');
  pad.attack = false;
  pad.look.x = 0.41;
  pad.look.y = 0.28;
  run(1);
  const shot = shots[0];
  expect(shot.charge).toBe(1);
  expect(Math.atan2(shot.dir.x, shot.dir.z)).toBeCloseTo(-0.41);
  expect(Math.asin(shot.dir.y)).toBeCloseTo(0.28);
});

it('strikes a thin wall between the eye and the normal projectile spawn point', async () => {
  const { rig, shots, wallHits, run } = await range(60, true);
  run(40, 'swap');
  const eye = rig.aimOrigin.clone();
  run(2, 'attack');
  expect(shots).toHaveLength(1);
  expect(shots[0].origin.distanceTo(eye)).toBeLessThan(0.51);
  expect(wallHits).toHaveLength(1);
  expect(wallHits[0].z).toBeCloseTo(0.508);
});
