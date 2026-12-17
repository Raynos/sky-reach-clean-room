import { Object3D, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { audio } from '../../src/core/audio';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { HERO_LOOK, Humanoid } from '../../src/entities/humanoid';
import { GroundGait } from '../../src/entities/movement/gait';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { seeded } from '../combat/helpers';

const dt = 1 / 60;
let dispose: (() => void) | undefined;
afterEach(() => { dispose?.(); dispose = undefined; });

/** A moving rigid floor pitched like the boards at Tam's house. */
async function course(grade = 0, wall = false) {
  const physics = await Physics.create(-100);
  const floor = new Object3D();
  floor.rotation.x = -Math.atan(grade);
  // Use the width and thickness of the roof run, extended for a full
  // three-second sprint and the same number of samples at walking speed.
  const deck = physics.addPlatformBoxes('street', floor, [
    { x: 0, y: -.12, z: 0, hx: 1.35, hy: .12, hz: 27, yaw: 0 },
  ]);
  if (wall) physics.addBox(0, 2, 5, 3, 2, .5);
  physics.step(dt);
  const input = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'keyboard', sprint: false,
    held(action: string) { return action === 'sprint' && this.sprint; }, pressed() { return false; },
  };
  const rig = {
    yaw: 0, pitch: -.12, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(0, 3, -5),
    camera: { fov: 60, aspect: 1 }, look() {}, shake() {}, dip() {}, recoil() {},
  };
  const rpg = createRpg({ storage: memoryStorage(), rng: seeded(3), now: () => 0, autoload: false });
  const player = new Player(physics, input as unknown as Input, rig as unknown as CameraRig, rpg);
  dispose = () => { player.dispose(); rpg.dispose(); physics.dispose(); };
  player.teleport(new Vector3(0, .16, 0), 0);
  function step(delta = dt) {
    deck.sync(delta);
    physics.step(delta);
    player.update(delta);
    player.root.updateMatrixWorld(true);
  }
  for (let i = 0; i < 45; i++) step();
  const body = player.hero.rig;
  function soles() {
    return ['footL', 'footR'].map(name => {
      const foot = body.bone(name);
      return [new Vector3(0, -.09, -.060), new Vector3(0, -.080, .164)]
        .map(v => floor.worldToLocal(v.applyMatrix4(foot.matrixWorld)));
    });
  }
  return { floor, player, input, step, soles, body };
}

// Measure the rendered heel and toe, without consulting stance flags or
// animation targets. During flight neither point is obliged to stay still.
it.each([
  { motion: 'walk', stick: .245, grade: 0, contact: .93 },
  { motion: 'run', stick: 1, grade: 0, contact: .38 },
  { motion: 'sprint', stick: 1, grade: 0, contact: .29 },
  { motion: 'climb', stick: 1, grade: .6, contact: .47 },
  { motion: 'descent', stick: 1, grade: -.6, contact: .23 },
])('loads the sole on a $motion and keeps both knees flexed', async ({ motion, stick, grade, contact }) => {
  const { player, input, step, soles, body } = await course(grade);
  input.move.y = stick;
  input.sprint = motion === 'sprint';
  const last = player.pos.clone();
  let prev = soles(), drift = 0, travel = 0, support = 0, worst = 0, straight = 180, folded = 0, fastest = 0;
  const joints = ['legL', 'shinL', 'footL', 'legR', 'shinR', 'footR'].map(name => body.bone(name));
  const prior = joints.map(j => j.quaternion.clone());
  for (let i = 0; i < 180; i++) {
    step();
    const now = soles();
    const d = last.distanceTo(player.pos);
    last.copy(player.pos);
    if (i >= 20 && now.some(pair => pair.some(p => Math.abs(p.y) < .02))) support++;
    for (const [j, pair] of now.entries()) {
      const low = pair[0].y < pair[1].y ? 0 : 1;
      const p = pair[low], q = prev[j][low];
      worst = Math.min(worst, p.y);
      if (i >= 20 && Math.max(p.y, q.y) < .035) {
        drift += Math.hypot(p.x - q.x, p.z - q.z);
        travel += d;
      }
      const knee = joints[3 * j + 1].quaternion;
      const flex = 2 * Math.atan2(knee.x, knee.w) * 180 / Math.PI;
      straight = Math.min(straight, flex);
      folded = Math.max(folded, flex);
    }
    joints.forEach((joint, j) => {
      fastest = Math.max(fastest, prior[j].angleTo(joint.quaternion));
      prior[j].copy(joint.quaternion);
    });
    prev = now;
  }
  expect(player.pos.z).toBeGreaterThan(3);
  expect(support / 160).toBeGreaterThan(contact);
  expect(worst).toBeGreaterThan(-.012);
  expect(drift / travel).toBeLessThan(.18);
  expect(straight).toBeGreaterThan(10);
  expect(folded).toBeLessThan(145);
  expect(fastest).toBeLessThan(.56);
});

it('brakes and pivots, then stands still when pushing against a wall', async () => {
  const { input, player, step, soles, body } = await course(0, true);
  const hips = body.bone('hips');
  const standing = hips.position.y;
  let low = standing;
  for (const direction of [1, -1, 1]) {
    input.move.y = direction;
    for (let i = 0; i < 23; i++) {
      step();
      low = Math.min(low, hips.position.y);
    }
  }
  expect(low).toBeLessThan(standing - .035);
  for (let i = 0; i < 130; i++) step();
  expect(player.pos.z).toBeGreaterThan(4);
  expect(player.vel.z).toBeGreaterThan(6);
  const halt = soles();
  for (let i = 0; i < 60; i++) {
    step();
    expect(player.footfall).toBeUndefined();
    soles().forEach(([heel, toe], j) => {
      expect(Math.min(heel.y, toe.y)).toBeCloseTo(0, 2);
      expect(heel.distanceTo(halt[j][0])).toBeLessThan(.004);
    });
  }
});

it('carries both contacts through translation, lift and yaw without walking in place', async () => {
  const { floor, player, step, soles } = await course();
  const start = soles();
  for (let i = 1; i < 120; i++) {
    floor.position.set(i * .069, .9 * Math.sin(i * .028), -i * .035);
    floor.rotation.y = .021 * i;
    step(i % 2 ? 1 / 30 : 1 / 90);
    expect(player.footfall).toBeUndefined();
    soles().forEach(([heel, toe], j) => {
      expect(heel.distanceTo(start[j][0])).toBeLessThan(.004);
      expect(toe.distanceTo(start[j][1])).toBeLessThan(.004);
    });
  }
  expect(player.pos.distanceTo(floor.position)).toBeLessThan(.06);
});

it.each([false, true])('places each step sound and effect under the alternating boot at speed (sprint %s)', async sprint => {
  const { input, player, step, soles } = await course();
  const sound = vi.spyOn(audio, 'play');
  const steps: Vector3[] = [];
  const off = bus.on('playerStep', e => steps.push(e.pos));
  input.move.y = 1;
  input.sprint = sprint;
  try {
    for (let i = 0; i < 132; i++) {
      const before = steps.length;
      step();
      if (steps.length === before) continue;
      const hit = steps.at(-1)!;
      expect(hit).toBe(player.footfall);
      expect(hit.y).toBeCloseTo(0, 3);
      expect(Math.min(...soles().flat().map(p => p.distanceTo(hit)))).toBeLessThan(.009);
      if (before) expect(steps[before - 1].x * hit.x).toBeLessThan(0);
    }
    const expected = (2.1 + .42 * (sprint ? 8.8 : 6.3)) * 132 * dt;
    expect(Math.abs(steps.length - expected)).toBeLessThan(1);
    expect(sound.mock.calls.filter(([id]) => id === 'step_wood').map(([, opts]) => opts?.pos)).toEqual(steps);
  } finally {
    sound.mockRestore();
    off();
  }
});

it('only checks support on steps, restores the previous cast and yields to full-body actions', () => {
  const gait = new GroundGait();
  const pos = new Vector3(0, .03, 0), up = new Vector3(0, 1, 0);
  let probes = 0;
  const floor = {
    lastHandle: 123,
    cast(origin: Vector3, _dir: Vector3, _max: number, _mask?: number, normal?: Vector3) {
      probes++;
      this.lastHandle = 7;
      normal?.copy(up);
      return origin.y;
    },
  };
  const lead = new Humanoid(HERO_LOOK, 0), authored = new Humanoid(HERO_LOOK, 0);
  for (const action of ['', 'galeThrow', 'galeKneel', 'fan4', 'dodge', 'whirl']) {
    lead.anim.action = authored.anim.action = action;
    lead.anim.actionT = authored.anim.actionT = .48;
    for (let i = 0; i < 40; i++) {
      gait.track(dt, pos, 0, -3, true, null, up, floor);
      lead.update(dt, gait);
      authored.update(dt);
    }
    if (!action) continue;
    for (const name of ['hips', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']) {
      const a = lead.rig.bone(name), b = authored.rig.bone(name);
      expect(a.quaternion.angleTo(b.quaternion), action + name).toBeLessThan(.0001);
      expect(a.position.distanceTo(b.position)).toBeLessThan(.0001);
    }
  }
  expect(probes).toBe(4);
  for (let i = 0; i < 120; i++) {
    pos.z += 8.8 * dt;
    gait.track(dt, pos, 0, -3, true, null, up, floor);
  }
  expect(probes).toBeLessThan(46);
  expect(floor.lastHandle).toBe(123);
  lead.rig.dispose();
  authored.rig.dispose();
});
