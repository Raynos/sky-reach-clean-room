import type { Kit } from '../kit';
import { TAU } from '../kitewick/craft';

const MARK = { color: [0x7ae8ff, 0xd8fbff] as [number, number], kind: 4 as const, emissive: 1.6 };

export function buildBlowhole(k: Kit): void {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    k.b.blob(0.6, 0.45, 0.6, 1, { color: [0x9a8088, 0xdcc4b4], kind: 2, lump: [0.12, 1] }, Math.cos(a) * 2.2, 0.1, Math.sin(a) * 2.2);
  }
  k.b.cyl(1.8, 1.8, 0.08, 16, { color: [0x4ad8f0, 0xd0fbff], kind: 4, emissive: 1.4 }, 0, 0.02, 0);
  k.b.ring(1.9, 0.12, 5, 20, MARK, 0, 0.1, 0);
}
