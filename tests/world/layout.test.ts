import { describe, expect, it } from 'vitest';
import { buildLayout } from '../../src/world/layout';
import { Island } from '../../src/world/island';

/** Furthest walkable reach of an island along a world direction. */
function reach(isl: Island, dx: number, dz: number): number {
  let r = 0;
  for (let d = 0; d < isl.def.r * 2.2; d += 0.5) {
    if (isl.r01(dx * d, dz * d) <= 1) r = d;
  }
  return r;
}

describe('zone layout', () => {
  const layout = buildLayout();
  const hand = layout.islands.filter((d) => !/^(road|low|high)_\d+$/.test(d.id));
  const isl = new Map(hand.map((d) => [d.id, new Island(d)]));

  it('keeps named islands apart', () => {
    const rows: string[] = [];
    const bad: string[] = [];
    for (let i = 0; i < hand.length; i++) {
      for (let j = i + 1; j < hand.length; j++) {
        const a = hand[i];
        const b = hand[j];
        if (Math.abs(a.y - b.y) > 30) continue;
        const dh = Math.hypot(b.x - a.x, b.z - a.z);
        if (dh > a.r + b.r + 60) continue;
        const dx = (b.x - a.x) / dh;
        const dz = (b.z - a.z) / dh;
        const gap = dh - reach(isl.get(a.id)!, dx, dz) - reach(isl.get(b.id)!, -dx, -dz);
        rows.push(`${a.id} -> ${b.id}: gap ${gap.toFixed(1)} m, rise ${(b.y - a.y).toFixed(1)}`);
        if (gap < 3) bad.push(rows[rows.length - 1]);
      }
    }
    const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
    if (env?.LAYOUT_PRINT) console.log(rows.join('\n'));
    expect(bad).toEqual([]);
  });
});
