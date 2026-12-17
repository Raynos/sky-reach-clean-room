import { PerspectiveCamera, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { CameraRig } from '../../src/player/camera';
import type { Engine } from '../../src/render/engine';

it('keeps the street in view when pressed against either shopfront and stops at the opposite wall', async () => {
  const world = await Physics.create(-100);
  try {
    world.addBox(0, -1, 0, 20, 1, 20);
    world.addBox(0, 3, 1, 12, 3, 1);
    world.addBox(0, 3, -4, 12, 3, 1);
    world.step(1 / 60);
    const pos = new Vector3(0, .02, -world.playerRadius - .012);
    const vel = new Vector3();
    for (const aspect of [.46, 1.6]) {
      const camera = new PerspectiveCamera(56, aspect, .12, 200);
      const lens = new CameraRig({ camera, baseFov: 56, applyFov() {} } as unknown as Engine, world);
      const look = (yaw: number) => {
        lens.snapBehind(yaw, -.12);
        lens.update(1 / 30, { pos, vel, yaw, eye: 1.66 }, 0);
        expect(lens.position.z).toBeLessThan(-.17);
        expect(lens.position.z).toBeGreaterThan(-2.83);
      };
      for (const side of [-1, 1]) {
        look(side * Math.PI / 2);
        expect(Math.abs(lens.position.x)).toBeGreaterThan(4.5);
      }
      look(0);
      expect(lens.position.z).toBeLessThan(-2.4);
      look(Math.PI);
      expect(lens.position.z).toBeGreaterThan(-.5);
    }
  } finally {
    world.dispose();
  }
});
