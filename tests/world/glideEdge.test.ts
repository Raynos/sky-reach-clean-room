/**
 * Where a derived board glide sets off (Ways.edgeToward via legsFrom): from a
 * mover, the one of its leaving points (`addMover(..., off)`, the Cinder
 * Gull's jump stages) that faces the landing now, re-chosen as it turns; from
 * an island, its outer rim toward the landing, even when the island has a
 * shaft through its middle (Anchorhold, hole 19).
 */
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { Ways, type IslandLike, type Leg } from '../../src/world/ways';
import { buildRealWorld, type BuiltWorld } from './harness';

/** A flat round island of radius r with its top at y. */
const flat = (id: string, x: number, y: number, z: number, r: number): IslandLike => ({
  def: { id, x, y, z, r },
  topY: (px, pz) => (Math.hypot(px - x, pz - z) <= r ? y : null),
});

const glideTo = (w: Ways, from: string, to: string): Leg => {
  const l = w.legsFrom(from, { board: true }).find((x) => x.kind === 'glide' && x.to.place === to);
  if (!l) throw new Error(`no glide ${from} > ${to}`);
  return l;
};

describe('a glide off a mover', () => {
  it('sets off from the leaving point nearer the landing, and follows the mover as it turns', () => {
    const w = new Ways([flat('east', 200, 0, 0, 20), flat('west', -200, 0, 0, 20)]);
    const centre = new Vector3(0, 50, 0);
    // live points, moved in place as the ship goes (as Sites moves an anchored site's pos)
    const port = new Vector3(-8, 50, 0);
    const starboard = new Vector3(8, 50, 0);
    w.addMover('ship', 'The Ship', { pos: centre, radius: 10, halfHeight: 10 }, () => true, [port, starboard]);
    expect(glideTo(w, 'ship', 'east').from.pos).toBe(starboard);
    expect(glideTo(w, 'ship', 'west').from.pos).toBe(port);
    // she comes about: port now faces east
    port.set(8, 50, 0.5);
    starboard.set(-8, 50, -0.5);
    const east = glideTo(w, 'ship', 'east');
    expect(east.from.pos).toBe(port);
    expect(east.from.pos.x).toBe(8);
    expect(glideTo(w, 'ship', 'west').from.pos).toBe(starboard);
    // and back
    port.set(-8, 50, 0);
    starboard.set(8, 50, 0);
    expect(glideTo(w, 'ship', 'east').from.pos).toBe(starboard);
  });

  it('a mover with no leaving points sets off from its centre', () => {
    const w = new Ways([flat('east', 200, 0, 0, 20)]);
    const centre = new Vector3(0, 50, 0);
    w.addMover('back', 'A Back', { pos: centre, radius: 10, halfHeight: 10 });
    expect(glideTo(w, 'back', 'east').from.pos).toBe(centre);
  });
});

describe('a glide off an island (real world)', () => {
  let B: BuiltWorld;
  beforeAll(async () => {
    B = await buildRealWorld();
  }, 120_000);

  it('Anchorhold (a shaft through its middle) glides off its outer rim, not the lip of its shaft', () => {
    const W = B.zone.ways;
    const isl = B.world.byId.get('anchorhold')!;
    const d = isl.def as { x: number; z: number; r: number; hole?: number };
    expect(d.hole).toBe(19);
    const glides = W.legsFrom('anchorhold', { board: true }).filter((l) => l.kind === 'glide');
    expect(glides.length).toBeGreaterThan(0);
    for (const l of glides) {
      const p = l.from.pos;
      const out = Math.hypot(p.x - d.x, p.z - d.z);
      // the outermost ground along the same line, found independently
      const dx = (p.x - d.x) / out;
      const dz = (p.z - d.z) / out;
      let rim = 0;
      for (let s = 0; s < d.r * 2; s += 0.25) if (isl.topY(d.x + dx * s, d.z + dz * s) !== null) rim = s;
      expect(rim, l.way.id).toBeGreaterThan(d.hole! + 10);
      expect(out, `${l.way.id} sets off ${out.toFixed(1)} m out, the rim is ${rim.toFixed(1)}`).toBeGreaterThan(rim * 0.85);
      expect(out, l.way.id).toBeLessThanOrEqual(rim);
      expect(isl.topY(p.x, p.z), `${l.way.id} on ground`).not.toBe(null);
    }
  });
});
