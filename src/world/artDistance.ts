import type { BufferGeometry, Object3D } from 'three';
import type { MeshBuilder } from '../util/meshBuilder';
import type { World } from './world';

export type ViewTier = 0 | 1 | 2;
export type TierSwitch = (tier: ViewTier) => void;
const range = { near: 0, throughMid: 1, always: 2, beyondNear: 3, far: 4 } as const;
type Range = keyof typeof range;
type Slice = { start: number; end: number; slot: number };
const slices = new WeakMap<MeshBuilder, Slice[]>();

/** Mark whole decorations, never a triangle within a surface. The close
 * bench and the street at a distance can share the same draw call. */
export function detail(b: MeshBuilder, layer: Range): () => void {
  let list = slices.get(b);
  if (!list) slices.set(b, list = []);
  const part = { start: b.vertexCount, end: b.vertexCount, slot: range[layer] };
  list.push(part);
  return () => { part.end = b.vertexCount; };
}

/**
 * Prefixes disappear and replacements become visible at the other end
 * of the index buffer. Each of the three ranges is contiguous:
 *
 *   close     near | throughMid | always
 *   middle           throughMid | always | beyondNear
 *   distant                       always | beyondNear | far
 *
 * Keep attributes and vertex order intact for the cloth animator.
 */
export function packDetails(b: MeshBuilder, geo: BufferGeometry): TierSwitch {
  const marks = slices.get(b);
  const indices = geo.index?.array;
  if (!marks || !indices) return () => {};
  const flags = new Uint8Array(b.vertexCount).fill(range.always);
  for (const mark of marks) flags.fill(mark.slot, mark.start, mark.end);
  const end = [0, 0, 0, 0, 0];
  for (let j = 0; j < indices.length; j += 3) end[flags[indices[j]]] += 3;
  for (let i = 1; i < end.length; i++) end[i] += end[i - 1];
  const start = [0, ...end.slice(0, 4)];
  const cursor = start.slice();
  const copy = indices.slice();
  for (let j = 0; j < copy.length; j += 3) {
    const slot = flags[copy[j]];
    const dst = cursor[slot];
    indices[dst] = copy[j];
    indices[dst + 1] = copy[j + 1];
    indices[dst + 2] = copy[j + 2];
    cursor[slot] += 3;
  }
  const set: TierSwitch = (tier) => geo.setDrawRange(start[tier], end[tier + 2] - start[tier]);
  set(0);
  return set;
}

/** Stay on one side of a boundary while the ship and viewer are bobbing. */
export function tierAt(last: ViewTier, meters: number, first: number, second: number): ViewTier {
  if (meters < first * (last === 0 ? 1.04 : 0.96)) return 0;
  if (meters < second * (last === 2 ? 0.96 : 1.04)) return 1;
  return 2;
}

/** Keep existing static island batches. Ignore unmarked kits entirely. */
export function stageIslandArt(world: World, id: string, b: MeshBuilder, geo: BufferGeometry): void {
  if (!slices.has(b) || !geo.boundingSphere) return;
  const { radius } = geo.boundingSphere;
  const footprint = world.byId.get(id)?.def.r ?? radius;
  stageArt(world, b, geo, Math.max(footprint, radius));
}

/** Keep the range test centred on a moving deck even if the hull is
 * parented to another moving object. Collision indices never change. */
export function stageMobileArt(world: World, anchor: Object3D, b: MeshBuilder, geo: BufferGeometry): void {
  if (slices.has(b) && geo.boundingSphere) stageArt(world, b, geo, geo.boundingSphere.radius, anchor);
}

function stageArt(world: World, b: MeshBuilder, geo: BufferGeometry, footprint: number, anchor?: Object3D): void {
  const center = geo.boundingSphere!.center;
  const worldCenter = center.clone();
  const first = 48 + Math.min(75, footprint);
  const view = packDetails(b, geo);
  let tier: ViewTier = 0;
  world.onView.push((camera) => {
    if (anchor) anchor.localToWorld(worldCenter.copy(center));
    const next = tierAt(tier, camera.distanceTo(worldCenter), first, first + 80);
    if (tier === next) return;
    view(next);
    tier = next;
  });
}
