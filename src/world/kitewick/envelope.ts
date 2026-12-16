import type { Kit } from '../kit';
import { C } from '../kit';

export function envelope(k: Kit, y: number, rx: number, ry: number, rz: number, c1: number, c2: number): void {
  const b = k.b;
  b.blob(rx, ry, rz, 3, { color: [c1, 0xfff0d8], ao: [0.75, 1], sss: 0.4 }, 0, y, 0);
  // gores: stripes of the second colour hugging the bag
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    b.push().translate(0, y, 0).rotateZ(a);
    b.blob(rx * 1.012, ry * 0.16, rz * 1.012, 2, { color: [c2, c2], ao: [0.8, 1] });
    b.pop();
  }
  b.cyl(rx * 0.22, rx * 0.3, ry * 0.3, 10, { color: C.timber }, 0, y - ry * 1.08, 0);
}
