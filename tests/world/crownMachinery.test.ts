import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { crownSocket } from '../../src/world/crown/sockets';
import { bindStandIn, buildRealWorld } from './harness';

it('fits the Crown chain sockets, seats the Chimes and resumes each visible change after Continue', async () => {
  const world = await buildRealWorld();
  const { scene, sites } = world;
  const { rpg, run, player } = bindStandIn(world, { director: false });
  const center = sites.pos('storm_crown_arena')!;
  player.teleport(center);
  const part = (name: string) => scene.getObjectByName('Windheart • ' + name)!;
  const bell = part('bell');
  const notes = ['Depths', 'Tides', 'Gales'].map(part);
  const petals = Array.from({ length: 6 }, (_, i) => part('petal ' + (i + 1)));
  const sockets = [0,1,2].map(i => scene.getObjectByName('Crown guide ' + (i + 1))!);
  const height = (i: number) => sockets[i].position.y - center.y;
  const installed = () => notes.every(note => note.visible && note.scale.x > 0.53);
  try {
    run(1/60);
    expect(notes.every(note => !note.visible)).toBe(true);
    expect(petals.every(p => p.rotation.x < 0)).toBe(true);
    sockets.forEach((s, i) => {
      expect(s.position.distanceTo(crownSocket(new Vector3(), center, i))).toBeLessThan(1e-6);
    });
    rpg.core.setFlag('chimes_set');
    run(0.15);
    expect(notes.map(note => note.visible)).toEqual([true, false, false]);
    run(0.9);
    expect(installed()).toBe(true);
    expect(bell.rotation.x).toBeGreaterThan(0.17);
    expect(part('clapper').rotation.x).toBeLessThan(-0.17);
    rpg.core.setFlag('crown_locks', 1);
    run(1.5);
    expect(height(0)).toBeCloseTo(0.224);
    expect(height(1)).toBeCloseTo(0.5);
    expect(height(2)).toBeCloseTo(0.5);
    const one = rpg.savePayload();
    rpg.core.setFlag('crown_locks', 7);
    rpg.core.setFlag('zephra_freed');
    run(1.5);
    expect(petals.every(p => p.rotation.x > 0.8)).toBe(true);
    const released = rpg.savePayload();
    expect(rpg.load(one)).toBe(true);
    run(1/60);
    expect(height(0)).toBeCloseTo(0.224);
    expect(height(1)).toBeCloseTo(0.5);
    expect(height(2)).toBeCloseTo(0.5);
    expect(installed()).toBe(true);
    expect(Math.abs(bell.rotation.x)).toBeLessThan(0.001);
    expect(petals.every(p => p.rotation.x < 0)).toBe(true);
    expect(rpg.load(released)).toBe(true);
    run(1/60);
    expect(petals.every(p => p.rotation.x > 0.8)).toBe(true);
    for (let i = 0; i < 3; i++) expect(height(i)).toBeCloseTo(0.224);
  } finally {
    rpg.dispose();
  }
}, 30_000);
