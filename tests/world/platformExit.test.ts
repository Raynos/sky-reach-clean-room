import { Group, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';

it.each([false, true])('keeps support at Kitewick’s east fairlead and respects obstructions (wall %s)', async (wall) => {
  const world = await Physics.create(0);
  try {
    const deck = new Group();
    deck.position.set(-110, 258, 20);
    const boxes = [{ x: 0, y: -0.14, z: 0, hx: 25, hy: 0.14, hz: 3, yaw: 0 }];
    if (wall) boxes.push({ x: 24.767, y: 1, z: 2, hx: 0.06, hy: 1, hz: 1, yaw: 0 });
    const hull = world.addPlatformBoxes('kitewick_deck', deck, boxes);
    world.step(1 / 60);
    // Real 60 Hz footstep. At these coordinates, Rapier repeats 20 up-normal
    // contacts on the unobstructed floor even after a 3 cm clearance retry.
    const feet = new Vector3(-85.65390248200099, 257.99998690159504, 21.97984996572941);
    const delta = new Vector3(0.105, -0.05, Math.cos(Math.PI / 2) * 0.105);
    const start = feet.clone();
    const hit = world.movePlayer(feet, delta);
    if (wall) expect(feet.x - start.x).toBeLessThan(0.01);
    else expect(feet.x - start.x).toBeGreaterThan(0.103);
    expect(hit.grounded).toBe(true);
    expect(world.platformOf(hit.groundHandle)).toBe(hull);
    expect(Math.abs(feet.y - start.y)).toBeLessThan(0.04);
  } finally {
    world.dispose();
  }
});
