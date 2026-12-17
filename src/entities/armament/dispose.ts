import { Mesh, type BufferGeometry, type Material, type Object3D } from 'three';

/** Release the geometry and materials owned by a single held tool. */
export function disposeHeldTool(model: Object3D | null | undefined): void {
  if (!model) return;
  model.removeFromParent();
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    geometries.add(part.geometry);
    for (const material of Array.isArray(part.material) ? part.material : [part.material]) materials.add(material);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}
