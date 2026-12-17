/**
 * Glow bridges can be ridden: nothing solid stands on them. On the real world
 * (tests/world/harness.ts), sweep the zone on a 2 m grid, find the glow
 * surface under each point (trimeshes in G.GLOW, only the board touches them)
 * and look for world or platform geometry in the 2.9 m above it. The
 * Kitewick → Anchorhold bridge used to run through the Kitewick sky dock's
 * pier and the ferry's berth; it now leaves Kitewick south of the dock.
 */
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { G } from '../../src/core/physics';
import { buildRealWorld, type BuiltWorld } from './harness';

let B: BuiltWorld;

interface GlowPoint {
  p: Vector3;
  /** Collider handle of the bridge. */
  bridge: number;
}

/** The topmost glow surface point under every 2 m grid point of the zone. */
const points: GlowPoint[] = [];

const DOWN = new Vector3(0, -1, 0);
const SKY = 520;
const fmt = (p: Vector3) => `(${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)})`;

describe('glow bridges (real world, headless)', () => {
  beforeAll(async () => {
    B = await buildRealWorld();
    const o = new Vector3();
    for (let x = -250; x <= 250; x += 2) {
      for (let z = -250; z <= 250; z += 2) {
        const d = B.physics.cast(o.set(x, SKY, z), DOWN, SKY + 100, G.GLOW);
        if (d < 0) continue;
        expect(B.physics.surfaceOf(B.physics.lastHandle)).toBe('glow');
        points.push({ p: new Vector3(x, SKY - d, z), bridge: B.physics.lastHandle });
      }
    }
  }, 120_000);

  it('the sweep finds every bridge: at least three, about 120 points on the 2 m grid', () => {
    const bridges = new Map<number, number>();
    for (const g of points) bridges.set(g.bridge, (bridges.get(g.bridge) ?? 0) + 1);
    expect(bridges.size, 'separate glow bridges').toBeGreaterThanOrEqual(3);
    // each one long enough to ride, not a sliver
    for (const [h, n] of bridges) expect(n, `glow bridge collider ${h}`).toBeGreaterThanOrEqual(15);
    expect(points.length).toBeGreaterThanOrEqual(100);
  });

  it('nothing solid (pier, deck, rock, tree, cap) stands on any glow bridge', () => {
    const blocked: string[] = [];
    const o = new Vector3();
    for (const { p } of points) {
      const d = B.physics.cast(o.set(p.x, p.y + 3, p.z), DOWN, 2.9, G.WORLD | G.PLATFORM);
      if (d < 0) continue;
      const h = B.physics.lastHandle;
      const what = B.physics.platformOf(h)?.id ?? B.physics.surfaceOf(h);
      blocked.push(`${fmt(p)}: ${what} ${(3 - d).toFixed(2)} m above the light`);
    }
    expect(blocked).toEqual([]);
  });

  it('the glow-bridge lesson marker stands on the light', () => {
    const h = B.sites.get('hint_glowbridge_ridden');
    expect(h, 'hint_glowbridge_ridden site').toBeTruthy();
    const p = h!.pos;
    const d = B.physics.cast(new Vector3(p.x, p.y + 2, p.z), DOWN, 2.6, G.GLOW);
    expect(d, `no glow within 0.6 m under the marker at ${fmt(p)}`).toBeGreaterThanOrEqual(0);
    expect(B.physics.surfaceOf(B.physics.lastHandle)).toBe('glow');
    // and the board can stand there: nothing solid over it
    expect(B.physics.cast(new Vector3(p.x, p.y + 3, p.z), DOWN, 2.9, G.WORLD | G.PLATFORM)).toBe(-1);
  });

  it('all six entrances have ground to line up on and light immediately in front', () => {
    for (const bridge of B.zone.ways.ways.filter((way) => way.kind === 'glow')) {
      for (const reversed of [false, true]) {
        const start = reversed ? bridge.to : bridge.from;
        const next = reversed ? bridge.path.at(-2)! : bridge.path[1];
        const across = next.clone().sub(start.pos).setY(0).normalize();
        const runway = start.pos.clone().addScaledVector(across, -6);
        const y = B.physics.groundY(runway.x, runway.z, start.pos.y + 1, 3);
        expect(y, `${bridge.id} from ${start.place}`).not.toBeNull();
        expect(B.physics.isOpenGround(runway.setY(y! + 0.06))).toBe(true);
        const light = start.pos.clone().addScaledVector(across, 2).add(new Vector3(0, 2, 0));
        expect(B.physics.cast(light, DOWN, 3, G.GLOW), `${bridge.id} from ${start.place}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
