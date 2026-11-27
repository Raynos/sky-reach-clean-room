/**
 * Build the real world headlessly: islands, the hand-made zone, flora and
 * colliders, everything Game's constructor builds before the player exists
 * (see src/game/game.ts), minus the renderer, the grass and the player.
 */
import { Scene, Vector3 } from 'three';
import { Physics } from '../../src/core/physics';
import { Flows } from '../../src/world/flow';
import { ZONE } from '../../src/world/layout';
import { Sites } from '../../src/world/sites';
import { World } from '../../src/world/world';
import { Zone } from '../../src/world/zone';

export interface BuiltWorld {
  scene: Scene;
  world: World;
  physics: Physics;
  flows: Flows;
  sites: Sites;
  zone: Zone;
}

/** What Game's constructor does up to the colliders, without a renderer. */
export async function buildRealWorld(): Promise<BuiltWorld> {
  const physics = await Physics.create(ZONE.cloudY);
  const scene = new Scene();
  const flows = new Flows();
  const sites = new Sites();
  // grass is view-only (and its own rng stream runs after flora), so skip it
  const world = new World(scene, { grassDensity: 0 });
  for (const isl of world.islands) {
    const d = isl.def;
    sites.set(d.id, new Vector3(d.x, isl.topY(d.x, d.z) ?? d.y, d.z), { radius: d.r, halfHeight: 34, yaw: Math.PI / 2 });
  }
  const zone = new Zone({ scene, world, physics, sites, flows });
  zone.build();
  world.dress();
  for (const isl of world.islands) physics.addTrimesh(isl.colliderVerts, isl.colliderIndices, { surface: 'grass' });
  for (const isl of world.rockIslands) physics.addTrimesh(isl.colliderVerts, isl.colliderIndices, { surface: 'stone' });
  for (const t of world.trunkColliders) {
    physics.addCylinder(t.x, t.y - 0.3, t.z, t.r, t.h + 0.3);
    if (t.cap) physics.addCylinder(t.cap.x, t.cap.y, t.cap.z, t.cap.r, t.cap.h);
  }
  physics.windFn = flows.windAt;
  physics.step(1 / 60);
  sites.update();
  return { scene, world, physics, flows, sites, zone };
}

/** Write straight to stdout (vitest hides console output of passing tests). */
export function printOut(text: string): void {
  const out = (globalThis as { process?: { stdout?: { write(s: string): unknown } } }).process?.stdout;
  if (out) out.write(`${text}\n`);
  else console.log(text);
}
