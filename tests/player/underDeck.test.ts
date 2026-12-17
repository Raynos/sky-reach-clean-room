import { Group, Mesh, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import type { Physics } from '../../src/core/physics';
import { CameraRig } from '../../src/player/camera';
import type { Engine } from '../../src/render/engine';
import { Kit } from '../../src/world/kit';
import { lattice } from '../../src/world/kitewick/hull';
import { keel } from '../../src/world/kitewick/keel';
import { KITEWICK_HOME } from '../../src/world/kitewickRoutes';

function follow(aspect: number, yaw: number, fp = false): CameraRig {
  const camera = new PerspectiveCamera(56, aspect, 0.12, 2000);
  const rig = new CameraRig(
    { camera, baseFov: 56, applyFov() {} } as unknown as Engine,
    // The fabric is deliberately non-solid. Test the whole boom without walls cutting in.
    { sweepSphere: (_x: Vector3, _y: Vector3, d: number) => d } as unknown as Physics,
  );
  rig.mode = 'board';
  rig.snapBehind(yaw, -0.13);
  if (fp) rig.fp = rig.fpTarget = 1;
  return rig;
}

it('keeps the rider in sight on the crossing beneath the folded fins in both directions', () => {
  const deck = new Group();
  deck.position.copy(KITEWICK_HOME);
  const rig = keel(deck, []);
  rig.animate(0, 0);
  const kit = new Kit();
  lattice(kit);
  const hull = new Mesh(kit.b.build(), (deck.children[0] as Mesh).material);
  deck.add(hull);
  deck.updateMatrixWorld();
  const ray = new Raycaster();
  const blocked: number[][] = [];
  for (const sign of [-1, 1])
    for (const aspect of [0.46, 1.6]) {
      const yaw = (sign * Math.PI) / 2;
      const lens = follow(aspect, yaw);
      const vel = new Vector3(sign * 14.4, 0, 0);
      let last = 0,
        step = 0;
      for (let i = -80; i <= 80; i++) {
        const x = i * 0.48 * sign;
        const pos = new Vector3(x, -4.25, -7.46).add(deck.position);
        lens.update(1 / 30, { pos, vel, yaw, eye: 1.66, mooring: deck.position }, 1);
        const eye = lens.position;
        if (last) step = Math.max(step, Math.abs(eye.y - last));
        last = eye.y;
        const dir = pos
          .clone()
          .add(new Vector3(0, 1.1, 0))
          .sub(eye);
        ray.far = dir.length();
        ray.set(eye, dir.normalize());
        if (ray.intersectObject(deck).length) blocked.push([sign, aspect, x]);
      }
      expect(step).toBeLessThan(0.28);
    }
  expect(blocked).toEqual([]);
  (deck.children[0] as Mesh).geometry.dispose();
  hull.geometry.dispose();
});

it('leaves input, first-person aiming and views on the deck untouched', () => {
  for (const height of [-4.25, 0.02])
    for (const fp of [false, true]) {
      const a = follow(1.6, 0.22, fp),
        b = follow(1.6, 0.22, fp);
      const pos = new Vector3(2, height, -7).add(KITEWICK_HOME);
      for (let i = 0; i < 30; i++) {
        const target = { pos, vel: new Vector3(7, 0, 0), yaw: 0.22, eye: 1.66 };
        a.look(0.017, -0.011);
        b.look(0.017, -0.011);
        a.update(1 / 30, target, 1);
        b.update(1 / 30, { ...target, mooring: KITEWICK_HOME }, 1);
        expect(a.shotDirection(new Vector3())).toEqual(b.shotDirection(new Vector3()));
        if (fp || height > 0) {
          expect(a.position).toEqual(b.position);
          expect(a.forward).toEqual(b.forward);
        }
      }
    }
});
