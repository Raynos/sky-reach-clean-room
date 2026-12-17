import { Group, PerspectiveCamera, Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { Flows } from '../../src/world/flow';
import type { Engine } from '../../src/render/engine';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;
let rpg: Rpg | null = null;
let disposeCourse: (() => void) | null = null;
afterEach(() => {
  disposeCourse?.();
  disposeCourse = null;
  rpg?.dispose();
  rpg = null;
});

function rigFor(physics: Physics): CameraRig {
  const engine = { camera: new PerspectiveCamera(56, 1, 0.12, 200), baseFov: 56, applyFov() {} };
  return new CameraRig(engine as unknown as Engine, physics);
}

async function course(onGround = true) {
  const physics = await Physics.create(-100);
  if (onGround) physics.addBox(0, -1, 0, 90, 1, 120);
  physics.step(DT);
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'keyboard', attack: false,
    pressed(action: string) { return action === 'attack' && this.attack; },
    held() { return false; },
  };
  rpg = createRpg({ storage: memoryStorage(), rng: seeded(2), now: () => 0, autoload: false });
  const rig = rigFor(physics);
  const player = new Player(physics, pad as unknown as Input, rig, rpg);
  disposeCourse = () => {
    player.dispose();
    physics.dispose();
  };
  player.resetRide(new Vector3(0, onGround ? 0.06 : 12, 0), 0);
  player.toggleBoard();
  return {
    pad, player, rig, physics, rpg, run(seconds: number) {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        physics.step(DT);
        player.update(DT);
      }
    },
  };
}

it('rides all four stock board tiers with the equipped speed and refill count', async () => {
  const { pad, player, rpg, run } = await course();
  for (const id of MAIN_QUEST_IDS.slice(0, 7)) rpg.dev.completeQuest(id);
  rpg.dev.setLevel(9);
  rpg.dev.addMarks(800);
  const tiers = [
    { id: 'board_plank', speed: 1, boosts: 2 },
    { id: 'board_swift', speed: 1.15, boosts: 3 },
    { id: 'board_kite', speed: 1.22, boosts: 3 },
    { id: 'board_gale', speed: 1.3, boosts: 4 },
  ];
  let plankSpeed = 0;
  for (const { id, speed, boosts } of tiers) {
    if (id !== 'board_plank') expect(rpg.shop.buy('tam', id).ok, id).toBe(true);
    if (rpg.equipped.board?.itemId !== id) expect(rpg.equip(id).ok, id).toBe(true);
    expect(rpg.equipped.board?.itemId).toBe(id);
    player.resetRide(new Vector3(0, 0.06, 0), 0);
    player.toggleBoard();
    expect(player.boosts, id).toBe(boosts);
    expect(player.boardHandling).toBe('deep-carve');
    pad.move.y = 1;
    run(3.2);
    expect(player.mode, id).toBe('board');
    expect(player.pos.y, id).toBeGreaterThanOrEqual(0);
    expect(player.pos.y, id).toBeLessThan(1);
    if (id === 'board_plank') {
      plankSpeed = player.vel.z;
      expect(plankSpeed).toBeGreaterThan(13);
    } else {
      expect(player.vel.z, id).toBeCloseTo(plankSpeed * speed, 3);
    }
  }
});

describe('two hoverboard tunes', () => {
  it.each([
    { tune: 'easy-catch', speedLost: 5.5 },
    { tune: 'deep-carve', speedLost: 4 },
  ] as const)('holds the launch lip and brakes before turning with $tune', async ({ tune, speedLost }) => {
    const { pad, player, run } = await course();
    player.boardHandling = tune;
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
    expect(player.vel.z).toBeLessThan(speed - speedLost);
    expect(Math.abs(player.vel.x)).toBeLessThan(0.1);
    run(1.25);
    expect(Math.abs(player.yaw)).toBeGreaterThan(1.6);
  });

  it('parks relative to the moving deck once the stick is released and leaves the wind', async () => {
    const { pad, player, run, physics } = await course(false);
    const node = new Group();
    const deck = physics.addPlatformBoxes('deck', node, [
      { x: 0, y: -0.5, z: 0, hx: 10, hy: 0.5, hz: 20, yaw: 0 },
    ]);
    const flows = new Flows();
    flows.addRiver('kitewick_pilot_high', [new Vector3(0, 0.6, -10), new Vector3(0, 0.6, 19)], 5, 14);
    player.flow = flows;
    physics.step(DT);
    player.resetRide(new Vector3(0, 0.06, 0), 0);
    run(0.16);
    player.toggleBoard();
    run(0.22);
    expect(player.platform).toBe(deck);
    expect(player.currentRiver).toBe('kitewick_pilot_high');

    pad.move.y = 0.2;
    expect(player.holdBoardOnDeck()).toBe(false);
    pad.move.y = 0;
    const exits: string[] = [];
    const off = bus.on('playerFlow', ({ id, enter }) => { if (!enter) exits.push(id); });
    try {
      expect(player.holdBoardOnDeck()).toBe(true);
      expect(player.holdBoardOnDeck()).toBe(false);
      expect(exits).toEqual(['kitewick_pilot_high']);
      expect(player.currentRiver).toBe('');
      const parked = node.worldToLocal(player.pos.clone());
      for (let i = 0; i < 60; i++) {
        node.position.x += 0.035;
        node.rotation.y += 0.002;
        deck.sync(DT);
        run(DT);
      }
      const carried = node.worldToLocal(player.pos.clone());
      expect(Math.hypot(carried.x - parked.x, carried.z - parked.z)).toBeLessThan(0.04);
      expect(player.platform).toBe(deck);
      expect(player.currentRiver).toBe('');

      pad.attack = true;
      run(DT);
      expect(player.mode).toBe('foot');
      expect(player.boardHold).toBe(false);
    } finally {
      off();
    }
  });

  it('coasts in Deep Carve and finishes a deliberate stop when the stick returns to neutral', async () => {
    const { pad, player, run } = await course();
    expect(player.boardHandling).toBe('deep-carve');
    pad.move.y = 1;
    run(1.5);
    pad.move.y = 0;
    run(2);
    expect(player.vel.z).toBeCloseTo(4.5);

    pad.move.y = -1;
    for (let i = 0; i < 40 && player.vel.length() > 1; i++) run(DT);
    expect(player.vel.length()).toBeLessThanOrEqual(1);
    pad.move.y = 0;
    const stoppedAt = player.pos.clone();
    run(1.5);
    expect(player.pos.distanceTo(stoppedAt)).toBeLessThan(0.12);
    expect(player.vel.length()).toBeLessThan(0.05);

    pad.move.y = 1;
    run(0.4);
    expect(player.pos.distanceTo(stoppedAt)).toBeGreaterThan(0.6);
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
