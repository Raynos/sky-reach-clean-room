import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { Island } from '../../src/world/island';
import { buildLayout } from '../../src/world/layout';
import { stoneDef } from '../../src/world/remnant';

/** A compressed bed may turn through an adjacent face even when both
 * ends of a wall column have fallen. Test every edge against the other
 * faces of the stone, including the fan between the two lowest points. */
function crossedEdge(rock: Island): number {
  const pos = rock.colliderVerts,
    indices = rock.colliderIndices;
  const points = Array.from({ length: pos.length / 3 }, (_, i) => new Vector3().fromArray(pos, i * 3));
  const ray = new Ray(),
    hit = new Vector3();
  for (let i = 0; i < indices.length; i += 3) {
    for (let side = 0; side < 3; side++) {
      const a = indices[i + side],
        b = indices[i + ((side + 1) % 3)];
      if (a > b) continue;
      const p = points[a],
        q = points[b];
      ray.origin.copy(p);
      ray.direction.subVectors(q, p);
      const length = ray.direction.length();
      ray.direction.normalize();
      for (let j = 0; j < indices.length; j += 3) {
        const x = indices[j],
          y = indices[j + 1],
          z = indices[j + 2];
        if (a === x || a === y || a === z || b === x || b === y || b === z) continue;
        if (!ray.intersectTriangle(points[x], points[y], points[z], false, hit)) continue;
        const d = p.distanceTo(hit);
        if (d > 0.0005 && d < length - 0.0005) return i;
      }
    }
  }
  return -1;
}

it('keeps the rock chain landings closed, with one turf edge and no folded faces', () => {
  let shortest = Infinity,
    widestGap = 0,
    triangles = 0;
  const stones = buildLayout().rocks;
  for (const source of stones) {
    const rock = new Island(stoneDef(source));
    rock.build();
    const { rings, segments } = rock.flank;
    const points = rock.colliderVerts;
    for (let j = 0; j < segments; j++) {
      const lip = (rings[0] + j) * 3;
      for (let k = 0; k < 3; k++)
        widestGap = Math.max(widestGap, Math.abs(points[lip + k] - points[lip + k - segments * 3]));
      for (let k = 1; k < rings.length; k++)
        shortest = Math.min(shortest, points[(rings[k - 1] + j) * 3 + 1] - points[(rings[k] + j) * 3 + 1]);
    }
    expect(crossedEdge(rock), rock.def.id).toBe(-1);
    const count = rock.geometry.index!.count;
    expect(count - rock.colliderIndices.length).toBe(segments * 4 * 3);
    triangles += count / 3;
    rock.geometry.dispose();
  }
  expect(shortest).toBeGreaterThan(0.07);
  expect(widestGap).toBe(0);
  expect(triangles / stones.length).toBeLessThan(200);
});
