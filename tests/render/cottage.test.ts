import { Vector3 } from 'three';
import { describe, it, expect } from 'vitest';
import { Kit, ROOFS } from '../../src/world/kit';
import { Rng } from '../../src/util/rng';

const office = { w: 5.2, d: 4.4, floors: 1, roof: ROOFS[0], sign: 0x3f9aa0, office: true };

describe('cottage construction', () => {
  it('leaves the map RNG at the same point as the original cottage kit', () => {
    const stream = new Rng(4177);
    const sequence = [{}, office, { floors: 2, porch: true }, { thatch: true, chimney: false }];
    const values = sequence.map((o) => {
      new Kit().cottage(stream, o);
      return stream.next();
    });
    expect(values).toEqual([0.2278610833454877, 0.9085420363117009, 0.19035541824996471, 0.6655546415131539]);
  });

  it('has two slopes meeting at the boarding surface even when the house turns', () => {
    const yaw = 0.599;
    const k = new Kit().at(-11.2, 250, 6.1, yaw);
    const peak = k.cottage(new Rng(71), office) + 250.157;
    const { vertices, indices } = k.walk.collider();
    let upward = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => new Vector3().fromArray(vertices, 3 * indices[i + j]));
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      if (normal.y < 0.7) continue;
      expect(normal.y).toBeCloseTo(Math.cos(43 * Math.PI / 180), 4);
      for (const v of [a, b, c]) {
        const z = Math.sin(yaw) * (v.x + 11.2) + Math.cos(yaw) * (v.z - 6.1);
        expect(v.y + Math.abs(z) * Math.tan(43 * Math.PI / 180)).toBeCloseTo(peak, 4);
      }
      upward++;
    }
    expect(upward).toBe(4);
  });
});
