import { Group, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';

it('keeps a solid blocker in the HUD visibility check and passes through a single moving collision face', async () => {
  const physics = await Physics.create(-100);
  try {
    const points = new Float32Array([0, 0, -1, 0, 3, -1, 0, 3, 1, 0, 0, 1]);
    physics.addPlatform('skin', new Group(), points, new Uint32Array([0, 1, 2, 0, 2, 3]));
    physics.addPlatformBoxes('cargo', new Group(), [{ x: 0, y: 1.5, z: 4, hx: 0.7, hy: 1.5, hz: 0.7, yaw: 0 }]);
    physics.addBox(1, 1.5, 0, 0.1, 1.5, 0.1);
    physics.addBox(0, 1.5, 8, 0.7, 1.5, 0.7);
    physics.step(1 / 60);
    const eye = new Vector3(-2, 1.4, 0);
    const target = new Vector3(2, 1.4, 0);
    expect(physics.lineOfSight(eye, target)).toBe(false);
    expect(physics.occludesCamera(eye, target)).toBe(false);
    expect(physics.occludesCamera(eye.setZ(4), target.setZ(4))).toBe(true);
    expect(physics.occludesCamera(eye.setZ(8), target.setZ(8))).toBe(true);
    expect(physics.lineOfSight(eye.setZ(8.65), target.setZ(8.65))).toBe(false);
    expect(physics.occludesCamera(eye, target)).toBe(false);
    expect(physics.occludesCamera(eye.setZ(12), target.setZ(12))).toBe(false);
  } finally {
    physics.dispose();
  }
});
