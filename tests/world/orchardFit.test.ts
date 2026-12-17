import { Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { createCombat } from '../../src/game/combat';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { ZoneCtx } from '../../src/world/zone';
import { buildRealWorld } from './harness';

const DT = 1 / 60;
let rpg: Rpg | undefined;

afterEach(() => { rpg?.dispose(); rpg = undefined; });

async function orchard() {
  const built = await buildRealWorld();
  const { physics, flows, sites, zone } = built;
  const kit = rpg = createRpg({ storage: memoryStorage(), autoload: false });
  let jumping = false;
  const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'touch', pressed: (key: string) => jumping && key === 'jump', held: () => false };
  const rig = {
    yaw: 0, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, kit);
  player.flow = flows;
  const combat = createCombat({ world: physics, player, stats: () => kit.combatStats() });
  player.combat = combat;
  zone.bind({ player, combat, rpg: kit, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const run = (seconds: number, done?: () => boolean | void) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      physics.step(DT);
      player.update(DT);
      jumping = false;
      sites.update();
      combat.update(DT);
      kit.update(DT);
      zone.update(DT);
      if (done?.()) break;
    }
  };
  return { ...built, player, pad, rig, run, kit, jump: () => { jumping = true; } };
}

describe('the Orchard launch, crossing and recovery', () => {
  it.each([
    { crossing: 'overpass', pitch: -0.12 },
    { crossing: 'underpass', pitch: -0.65 },
  ])('lands a Deep Carve board on Kitewick via the $crossing', async ({ crossing, pitch }) => {
    const { zone, player, rig, pad, run } = await orchard();
    zone.orchardRun.reset(player);
    expect(player.boardHandling).toBe('deep-carve');
    expect(player.boardHold).toBe(true);
    rig.pitch = pitch;
    pad.move.y = 0.85;
    let caught = false;
    run(6, () => {
      if (player.currentRiver === `orchard_${crossing}`) caught = true;
      return player.platform?.id === 'kitewick_deck';
    });
    expect(caught).toBe(true);
    expect(player.platform?.id).toBe('kitewick_deck');
    pad.move.y = 0;
    expect(player.holdBoardOnDeck()).toBe(true);
    run(0.8);
    expect(player.platform?.id).toBe('kitewick_deck');
    expect(player.boardHold).toBe(true);
  });

  it('lands a hop under the Orchard wind on foot, but still catches a fall over the gap', async () => {
    const { player, rig, run, kit, jump, flows } = await orchard();
    kit.core.unlock('board');
    kit.dev.give('board_plank');
    kit.equip('board_plank');
    player.teleport(new Vector3(-123, 258.05, 17.6), -2.08);
    rig.yaw = -2.08;
    run(.23);
    expect(player.platform?.id).toBe('kitewick_deck');
    jump();
    run(.215);
    expect(player.grounded).toBe(false);
    run(.72);
    expect(player.mode).toBe('foot');
    expect(player.grounded).toBe(true);
    expect(player.platform?.id).toBe('kitewick_deck');

    const mid = flows.river('orchard_overpass')!.curve.getPointAt(.39);
    player.placeUnchecked(mid.clone().add(new Vector3(0, 3.64, 0)));
    run(.67, () => player.mode === 'board');
    expect(player.mode).toBe('board');
  });

  it('catches a drop on the Orchard net and returns the rider to open ground', async () => {
    const { zone, player, rig, pad, run, world, physics } = await orchard();
    const net = zone.orchardRun.recovery;
    // A drop off the side of the current misses its automatic catch and lands on the net.
    player.placeUnchecked(net.clone().add(new Vector3(-1.35, 4.7, 2.1)));
    run(2);
    expect(player.grounded, player.pos.toArray().join(', ')).toBe(true);
    expect(Math.abs(player.pos.x - net.x)).toBeLessThan(4.4);
    expect(Math.abs(player.pos.z - net.z)).toBeLessThan(2.95);
    expect(player.pos.y).toBeCloseTo(net.y, 1);

    const mouth = zone.ways.ways.find((way) => way.id === 'orchard:recovery')!.from.pos;
    rig.yaw = Math.atan2(mouth.x - player.pos.x, mouth.z - player.pos.z);
    pad.move.y = 1;
    run(1.8, () => player.launched);
    expect(player.launched).toBe(true);
    pad.move.y = 0;
    run(2.2);
    expect(player.launched).toBe(false);
    expect(player.grounded).toBe(true);
    expect(physics.isOpenGround(player.pos)).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('orchard1');
  });
});

it('carries the loaned board from the ram meadow and catches a missed first step', async () => {
  const { player, rig, pad, kit, physics, run, flows } = await orchard();
  kit.flagEvent('westgate_departed');
  kit.flagEvent('starter_ram');
  expect(kit.quests.currentStep(kit.quests.progress('mq01')!)?.id).toBe('bridges');
  for (const [x, z, yaw, walk] of [
    [-216, -10, 2.04, false], [-214, -12, 2.15, true],
    [-212, -9, 1.61, true], [-217, -12.6, -1.26, false],
    [-220, -7.1, 1.36, false], [-213, 1.8, 1.6, false],
  ] as const) {
    const y = physics.groundY(x, z, 253, 5)!;
    expect(y).toBeGreaterThan(248);
    player.resetRide(new Vector3(x, y + .06, z), yaw);
    rig.yaw = yaw;
    pad.move.x = pad.move.y = 0;
    run(.3);
    expect(player.grounded).toBe(true);
    if (!walk) player.toggleBoard();
    pad.move.y = .94;
    let frames = 0;
    const trace: string[] = [];
    const currents = new Set<string>();
    run(9, () => {
      currents.add(player.currentRiver);
      if (++frames === (walk ? 162 : 67)) pad.move.y = 0;
      if (frames % 20 === 0) trace.push(`${player.pos.toArray().map(n => n.toFixed(1))}, ${player.mode} ${player.currentRiver}`);
    });
    const why = `${x} ${z} ${yaw} ${walk}\n` + trace.join('\n');
    expect(currents, why).toContain('orchard_reed');
    expect(currents, why).toContain('orchard_overpass');
    expect(player.platform?.id, why).toBe('kitewick_deck');
    expect(player.boardHold, why).toBe(true);
    expect(flows.river('orchard_reed')).toBeUndefined();
  }
}, 30_000);

it('leaves jumps, step-offs and the return to Westgate in the rider’s hands', async () => {
  const { player, rig, pad, kit, physics, run, jump, flows } = await orchard();
  kit.flagEvent('westgate_departed');
  kit.flagEvent('starter_ram');
  const meadow = new Vector3(-214, physics.groundY(-214, -12, 253, 5)! + .06, -12);
  const depart = () => {
    player.resetRide(meadow, 2.15);
    rig.yaw = 2.15;
    pad.move.y = 0;
    run(.26);
    expect(player.grounded).toBe(true);
    pad.move.y = .96;
  };
  depart();
  run(.66);
  expect(player.grounded).toBe(true);
  jump();
  run(1.24);
  expect(player.pos.y).toBeLessThan(245);
  expect(player.mode).not.toBe('board');
  expect(flows.river('orchard_reed')).toBeUndefined();
  depart();
  player.toggleBoard();
  run(.4);
  expect(player.currentRiver).toBe('orchard_reed');
  player.toggleBoard();
  run(.32);
  expect(player.mode).not.toBe('board');
  expect(flows.river('orchard_reed')).toBeUndefined();
  depart();
  player.toggleBoard();
  run(.4);
  pad.move.x = -1;
  pad.move.y = 0;
  run(.66);
  expect(flows.river('orchard_reed')).toBeUndefined();
  kit.flagEvent('opening_kitewick');
  depart();
  player.toggleBoard();
  run(.26);
  expect(player.mode).toBe('board');
  expect(flows.river('orchard_reed')).toBeUndefined();
}, 30_000);
