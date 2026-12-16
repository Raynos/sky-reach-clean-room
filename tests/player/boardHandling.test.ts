import { Group, PerspectiveCamera, Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { Flows } from '../../src/world/flow';
import type { Engine } from '../../src/render/engine';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;
let rpg: Rpg | null = null;
afterEach(() => { rpg?.dispose(); rpg = null; });

function rigFor(physics: Physics): CameraRig {
  const engine = { camera: new PerspectiveCamera(56, 1, 0.12, 200), baseFov: 56, applyFov() {} };
  return new CameraRig(engine as unknown as Engine, physics);
}

async function course(onGround = true) {
  const physics = await Physics.create(-100);
  if (onGround) physics.addBox(0, -1, 0, 90, 1, 120);
  physics.step(DT);
  const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'keyboard', pressed: () => false, held: () => false };
  rpg = createRpg({ storage: memoryStorage(), rng: seeded(2), now: () => 0, autoload: false });
  const rig = rigFor(physics);
  const player = new Player(physics, pad as unknown as Input, rig, rpg);
  player.resetRide(new Vector3(0, onGround ? 0.06 : 12, 0), 0);
  player.toggleBoard();
  return {
    pad, player, rig, run(seconds: number) {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        physics.step(DT);
        player.update(DT);
      }
    },
  };
}

describe('two hoverboard tunes', () => {
  it('stays at the launch lip until movement and brakes before turning', async () => {
    const { pad, player, run } = await course();
    player.boardHold = true;
    run(2);
    expect(player.boardHold).toBe(true);
    expect(player.pos.z).toBeCloseTo(0);
    pad.move.y = 1;
    run(1.4);
    expect(player.boardHold).toBe(false);
    expect(player.vel.z).toBeGreaterThan(13);
    const speed = player.vel.z;
    pad.move.y = -1;
    run(0.28);
    expect(player.vel.z).toBeLessThan(speed - 5.5);
    expect(Math.abs(player.vel.x)).toBeLessThan(0.1);
    run(1.25);
    expect(Math.abs(player.yaw)).toBeGreaterThan(1.6);
  });

  it('lets a deep carve exit an established river on a sustained sideways input', async () => {
    const { pad, player, run } = await course(false);
    const flows = new Flows();
    flows.addRiver('test_river', [new Vector3(0, 12, -8), new Vector3(0, 12, 34), new Vector3(0, 12, 95)], 6, 22);
    const flow = { strength: 0, vel: new Vector3(), kind: null, id: '', center: new Vector3() };
    player.flow = flows;
    player.boardHandling = 'deep-carve';
    pad.move.y = 1;
    run(0.65);
    flows.sample(player.pos, flow);
    expect(flow.id).toBe('test_river');
    pad.move.y = 0;
    pad.move.x = 1;
    run(1.25);
    expect(player.pos.x).toBeLessThan(-6.2);
    expect(flows.sample(player.pos, flow).id).toBe('');
    expect(player.mode).toBe('board');
  });
});

it('moves the camera to the clear side of a deck wall on the frame the wall closes the boom', async () => {
  const physics = await Physics.create(-100);
  const node = new Group();
  node.position.set(8, 0, 0);
  const deck = physics.addPlatformBoxes('deck', node, [
    { x: 0, y: 1.7, z: -2, hx: 2.6, hy: 1.6, hz: 0.18, yaw: 0 },
  ]);
  const rig = rigFor(physics);
  rig.snapBehind(0, 0);
  const target = { pos: new Vector3(), vel: new Vector3(), yaw: 0, eye: 1.6 };
  physics.step(DT);
  rig.update(DT, target, 0);
  expect(rig.position.z).toBeLessThan(-4);

  node.position.set(0, 0, 0);
  deck.sync(DT);
  physics.step(DT);
  rig.update(DT, target, 0);
  expect(rig.position.z).toBeGreaterThan(-1.52);

  node.position.set(8, 0, 0);
  deck.sync(DT);
  physics.step(DT);
  rig.update(DT, target, 0);
  expect(rig.position.z).toBeGreaterThan(-2.2);
});
