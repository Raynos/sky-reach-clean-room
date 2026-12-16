import { describe, expect, it } from 'vitest';
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { MeshBuilder } from '../../src/util/meshBuilder';

describe('the reusable face buffers', () => {
  it('preserves every byte of alternating indexed cloth, creased cloth and angled tiles', () => {
    const baked = new MeshBuilder(), reference = new MeshBuilder();
    for (let i = 0; i < 32; i++) {
      const quad = !!(i & 1), flat = !!(i & 2), reverse = !!(i & 4);
      const p = [
        new Vector3(i * 0.37, 0.28, 0.4), new Vector3(2.3, 0.8, 0),
        new Vector3(0.2, i * 0.144, 0.3), new Vector3(0.4, 0.22, 1.3),
      ];
      const paint = { color: [0x662343, 0xbabb22] as [number, number], finish: 16, flat, jitter: 0.147 };
      for (const b of [baked, reference]) b.reset().rotateY(i * 7.313).rotateX(0.4).translate(i / 3, 0, 0);
      if (quad) baked.quad(p[0], p[1], p[2], p[3], paint, reverse);
      else baked.tri(p[0], p[1], p[2], paint, reverse);
      for (let side = 0; side <= Number(reverse); side++) {
        const pts = p.slice(0, quad ? 4 : 3);
        if (side) pts.reverse();
        const geo = new BufferGeometry();
        geo.setAttribute('position', new BufferAttribute(new Float32Array(pts.flatMap(v => v.toArray())), 3));
        geo.setIndex(quad ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
        geo.computeVertexNormals();
        reference.add(geo, paint);
        geo.dispose();
      }
    }
    const got = baked.build(), expected = reference.build();
    expect(got.index?.array).toEqual(expected.index?.array);
    for (const key of Object.keys(expected.attributes)) {
      expect(got.getAttribute(key).array, key).toEqual(expected.getAttribute(key).array);
    }
  });
});
