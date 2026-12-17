import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { buildRealWorld } from './harness';

it('keeps the rider out of Kitewick’s ramp treads and leaves the high openings walkable', async () => {
  const { physics, zone } = await buildRealWorld();
  const island = zone.isl('kitewick');
  const width = 2.64;
  const length = 14.08;
  for (const side of [-1, 1]) {
    const foot = zone.pt('kitewick', side * 39, 0, -0.32);
    const rise = 258 - foot.y;
    const at = (across: number, along: number, y: number) => new Vector3(foot.x - side * along, y, foot.z + side * across);
    const tread = (along: number) => foot.y + rise * along / length;
    const shore = (across: number, along: number) => {
      const position = at(across, along, 0);
      position.y = island.topY(position.x, position.z)! + 0.085;
      return position;
    };

    for (const hz of [30, 60]) {
      const local = (p: Vector3) => [side * (p.z - foot.z), side * (foot.x - p.x)];
      const traverse = (p: Vector3, across: number, along: number, seconds: number, stop?: () => boolean) => {
        const step = new Vector3(-side * along * 3.9 / hz, -3 / hz, side * across * 3.9 / hz);
        let middle = false;
        let intersection = '';
        for (let i = 0; i < seconds * hz; i++) {
          physics.movePlayer(p, step);
          const [x, z] = local(p);
          const gap = tread(z) - p.y;
          if (Math.abs(x) < 0.85 && z > 9 && z < length && gap > physics.playerHeight + 0.18) middle = true;
          if (Math.abs(x) < width - 0.25 && z > 0.35 && z < length - 0.35 &&
              gap > 0.2 && gap < physics.playerHeight - 0.07) {
            intersection ||= p.toArray().map(value => value.toFixed(2)).join(', ');
          }
          if (stop?.()) break;
        }
        return { middle, intersection };
      };
      for (const flank of [-1, 1]) {
        for (const depth of [2.2, 4.3, 6.4, 8.5, 10.6, 12.7]) {
          const walk = traverse(shore(flank * 3.45, depth), -flank, 0, 2);
          expect(walk.intersection, `ramp ${side}, flank ${flank}, depth ${depth}, ${hz} Hz`).toBe('');
          if (depth === 10.6) expect(walk.middle, `high side opening ${side}, ${flank}, ${hz} Hz`).toBe(true);
        }
        const fromAbove = at(flank * (width + 0.45), 3.4, tread(3.4) + 1.05);
        expect(traverse(fromAbove, -flank, 0, 2, () => Math.abs(local(fromAbove)[0]) < 0.85).intersection).toBe('');
        expect(Math.abs(local(fromAbove)[0])).toBeLessThan(0.85);
        expect(fromAbove.y).toBeGreaterThan(tread(local(fromAbove)[1]));
      }

      const uphill = shore(0, -1);
      expect(traverse(uphill, 0, 1, 10, () => local(uphill)[1] > length + 0.1).intersection).toBe('');
      expect(local(uphill)[1], `uphill mouth ${side}, ${hz} Hz`).toBeGreaterThan(length);
      expect(uphill.y).toBeGreaterThan(257.8);

      const downhill = at(0, length + 0.24, 258.07);
      expect(traverse(downhill, 0, -1, 8, () => local(downhill)[1] < -0.2).intersection).toBe('');
      expect(local(downhill)[1], `downhill mouth ${side}, ${hz} Hz`).toBeLessThan(0);

      const underneath = shore(0, length + 0.65);
      expect(traverse(underneath, 0, -1, 5).intersection, `under the high end ${side}, ${hz} Hz`).toBe('');
      expect(local(underneath)[1]).toBeLessThan(13);
      expect(local(underneath)[1]).toBeGreaterThan(5);
      expect(underneath.y).toBeLessThan(tread(local(underneath)[1]) - physics.playerHeight);
      const beforeRetreat = local(underneath)[1];
      expect(traverse(underneath, 0, 1, 2).intersection).toBe('');
      expect(local(underneath)[1]).toBeGreaterThan(beforeRetreat + 2);
    }
  }
});
