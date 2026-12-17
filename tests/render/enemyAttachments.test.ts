import { Mesh, Scene, type BufferGeometry, type Material, type Object3D } from 'three';
import { expect, it } from 'vitest';
import { EnemyViews } from '../../src/entities/enemyViews';
import type { Fx } from '../../src/fx/fx';
import { harness, v } from '../combat/helpers';

type Resource = BufferGeometry | Material;

function meshResources(root: Object3D): Set<Resource> {
  const resources = new Set<Resource>();
  root.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    resources.add(part.geometry);
    for (const material of Array.isArray(part.material) ? part.material : [part.material]) resources.add(material);
  });
  return resources;
}

it('releases attached equipment on every combat despawn and preserves shared bodies and sails', () => {
  const { combat, dispose } = harness();
  const scene = new Scene();
  const views = new EnemyViews(scene, {} as Fx);
  try {
    for (const defId of ['gunner', 'boss_vane', 'boss_grask', 'kite_raider']) {
      const id = `test:${defId}`;
      combat.addSpawnGroup({ id, defId, center: v(4, 100, 0), radius: 1, count: 1, level: 12, respawn: 0, rareChance: 0 });
      let cached: Set<Resource> | undefined;
      for (let i = 0; i < 3; i++) {
        combat.activateGroup(id);
        const view = [...views.views.values()].find(({ e }) => e.spawnId === id)!;
        expect(view).toBeDefined();
        const shared = new Set<Resource>([view.rigs[0].mesh.geometry]);
        const sail = view.root.getObjectByName('Crimson Kite');
        if (sail) for (const resource of meshResources(sail)) shared.add(resource);
        if (cached) expect(shared).toEqual(cached);
        cached = shared;
        const disposal = new Map<Resource, number>();
        for (const resource of meshResources(view.root)) {
          disposal.set(resource, 0);
          resource.addEventListener('dispose', () => disposal.set(resource, disposal.get(resource)! + 1));
        }
        expect(disposal.size).toBeGreaterThan(shared.size + 1); // equipment, in addition to the rig

        combat.resetGroup(id);
        combat.update(1 / 60);
        expect(view.root.parent).toBeNull();
        expect(views.views.has(view.e.id)).toBe(false);
        for (const [resource, count] of disposal) expect(count).toBe(shared.has(resource) ? 0 : 1);
      }
      combat.removeSpawnGroup(id);
    }
  } finally {
    dispose();
  }
});
