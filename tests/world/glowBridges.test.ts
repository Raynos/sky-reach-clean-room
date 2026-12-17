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
import { G, type MovingPlatform } from '../../src/core/physics';
import { swimPath } from '../../src/world/zoneMovers';
import { glowBridgeApproach } from '../../src/world/ways';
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

  it('keeps both sides of the high arch above Mossback through his whole swim', () => {
    const way = B.zone.ways.ways.find(w => w.id === 'glow:heights_dock-kite_camp')!;
    const whale = B.sites.get('mossback')!.platform as MovingPlatform;
    const node = whale.object;
    const axis = way.to.pos.clone().sub(way.from.pos).setY(0).normalize();
    const side = new Vector3(axis.z, 0, -axis.x);
    const at = new Vector3(), forward = new Vector3(), ray = new Vector3();
    const line = way.path;
    const gaps = line.map(() => Infinity);
    node.updateMatrixWorld(true);
    // Express the bridge samples in the whale's frame for each metre of
    // his lap, query his real shell collider, include his full 1.6 m bob.
    for (let i = 0; i < 1000; i++) {
      const u = i / 1000;
      swimPath(u, at);
      if (at.x < 30 || at.z < 30) continue;
      swimPath(u + .004, forward).sub(at).setY(0).normalize();
      for (let j = 0; j < line.length; j++) for (const offset of [-1.55, 0, 1.55]) {
        ray.copy(line[j]).addScaledVector(side, offset).sub(at);
        const x = ray.x * forward.z - ray.z * forward.x;
        const z = ray.dot(forward);
        if (Math.abs(x) > 39 || Math.abs(z) > 48) continue;
        ray.set(x, 24, z).applyMatrix4(node.matrixWorld);
        const d = B.physics.cast(ray, DOWN, 56, G.PLATFORM);
        if (d < 0 || B.physics.platformOf(B.physics.lastHandle) !== whale) continue;
        gaps[j] = Math.min(gaps[j], line[j].y - (at.y + 1.6 + 24 - d));
      }
    }
    const profile = line.map((p,j) => [p.clone().sub(line[0]).dot(axis).toFixed(1), p.y.toFixed(1), gaps[j].toFixed(1)].join(' ')).join('\n');
    expect(gaps.filter(Number.isFinite).length).toBeGreaterThan(12);
    expect(Math.min(...gaps), profile).toBeGreaterThan(3);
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
        const runway = glowBridgeApproach(bridge, reversed);
        const along = start.pos.clone().sub(runway).normalize();
        const y = B.physics.groundY(runway.x, runway.z, start.pos.y + 1, 3);
        expect(y, `${bridge.id} from ${start.place}`).not.toBeNull();
        expect(B.physics.isOpenGround(runway.setY(y! + 0.06))).toBe(true);
        const light = start.pos.clone().addScaledVector(along, 2).add(new Vector3(0, 2, 0));
        expect(B.physics.cast(light, DOWN, 3, G.GLOW), `${bridge.id} from ${start.place}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
