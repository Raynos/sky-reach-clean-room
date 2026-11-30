/**
 * Old Mossback's swim on the real world (src/world/zoneMovers.ts): round his
 * lap (layout.leviathanPath) he rests beside Heights Dock (STOP_DOCK) and just
 * past the Great Updraft (STOP_UP). He used to re-arrive at a stop he had
 * rested at for ever (`before <= stop`); and with a rider aboard who is not
 * fighting he swims faster than his cruise.
 */
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { MovingPlatform } from '../../src/core/physics';
import { leviathanPath } from '../../src/world/layout';
import { STOP_DOCK, STOP_UP } from '../../src/world/zoneMovers';
import { buildRealWorld, bindStandIn, type Bound, type BuiltWorld } from './harness';

let B: BuiltWorld;
let S: Bound;
let him: MovingPlatform;

const xz = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * Run `seconds`, sampling where he is once a second: the seconds he spent at
 * each stop, and the fastest he went over any one second (metres, level).
 */
function swim(seconds: number): { dock: number; up: number; fastest: number; firstUp: number } {
  const dock = leviathanPath(STOP_DOCK, new Vector3());
  const up = leviathanPath(STOP_UP, new Vector3());
  const at = him.object.position;
  const prev = at.clone();
  const out = { dock: 0, up: 0, fastest: 0, firstUp: -1 };
  for (let t = 1; t <= seconds; t++) {
    S.run(1);
    if (xz(at, dock) < 0.5) out.dock++;
    if (xz(at, up) < 0.5) {
      out.up++;
      if (out.firstUp < 0) out.firstUp = t;
    }
    out.fastest = Math.max(out.fastest, xz(at, prev));
    prev.copy(at);
  }
  return out;
}

beforeAll(async () => {
  B = await buildRealWorld();
  // (no director: nothing spawns, so nobody is in a fight)
  S = bindStandIn(B, { director: false });
  him = B.sites.get('mossback')!.platform as MovingPlatform;
}, 120_000);

describe('Old Mossback', () => {
  it('rests at the dock, leaves it, and reaches his stop by the Great Updraft (he used to stay at the dock for ever)', () => {
    // a full lap at his cruise is under two minutes, and he rests 34 s at the dock and 26 s by the updraft
    const s = swim(200);
    expect(s.dock, 'rested at the dock').toBeGreaterThanOrEqual(30);
    expect(s.dock, 'and left it').toBeLessThanOrEqual(36);
    expect(s.firstUp, 'reached his stop by the Great Updraft').toBeGreaterThan(0);
    expect(s.up, 'and rested there').toBeGreaterThanOrEqual(20);
    expect(s.up).toBeLessThanOrEqual(28);
    // nobody aboard: his cruise, 9 m/s
    expect(s.fastest).toBeGreaterThan(7);
    expect(s.fastest).toBeLessThan(11);
    expect(S.rpg.inCombat).toBe(false);
  });

  it('with a rider aboard who is not fighting he swims faster than his cruise', () => {
    // on the back of his island, riding him
    S.player.teleport(B.sites.get('hint_mossback_landed')!.pos.clone());
    S.player.platform = him;
    const s = swim(60);
    expect(S.player.platform).toBe(him);
    expect(S.rpg.inCombat).toBe(false);
    expect(s.fastest).toBeGreaterThan(14);
  });
});
