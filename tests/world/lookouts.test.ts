import { Vector3 } from 'three';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { startAngle } from '../../src/world/windfall/lookout';
import { buildRealWorld, type BuiltWorld } from './harness';

let world: BuiltWorld;
let rpg: Rpg;
beforeAll(async () => {
  world = await buildRealWorld();
  rpg = createRpg({ storage: memoryStorage(), autoload: false });
}, 30_000);
afterAll(() => rpg.dispose());

const towers = [
  { id: 'windfall', kind: 'windfall', x: 29, z: -19.5, h: 8, r: 2.2, yaw: 0 },
  { id: 'kitewick', kind: 'coast', x: -6, z: -33, h: 7.2, r: 2.1, yaw: 0 },
  { id: 'highmeadow', kind: 'meadow', x: -14, z: 8, h: 8, r: 2.2, yaw: 1.1 },
] as const;

// The old uncut deck blocked ascent through the last two metres.
// Steer from ordinary ground into the opening and back with no jumps.
it.each(towers)('climbs and descends the $id spiral with only the movement stick', ({id,kind,x,z,h,r,yaw}) => {
  const { physics, flows, zone } = world;
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm',
    pressed: () => false, held: () => false,
  };
  const rig = {
    yaw: 0, pitch: -0.1, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = flows;
  const step = () => {
    physics.step(1/60);
    player.update(1/60);
  };
  const center = zone.pt(id,x,z);
  const radius = r + 0.65;
  const turn = Math.PI * 2.5;
  for (const direction of [-1, 1]) for (const speed of [0.46, 0.72, 1]) {
    const up = direction < 0;
    const initial = startAngle(kind) - yaw + (up ? 0.161 : -turn - 0.262);
    const entry = center.clone().add(new Vector3(Math.cos(initial)*radius, 0, Math.sin(initial)*radius));
    entry.y = physics.groundY(entry.x, entry.z, center.y + (up ? 1.04 : h+0.66), 12)! + 0.045;
    pad.move.y = 0;
    player.revive(entry, up ? Math.PI-yaw : -yaw);
    for (let i=0; i<8; i++) step();
    pad.move.y = speed;
    let theta = initial;
    let nearest = Infinity, farthest = 0;
    for (let frame=0; frame<1200 && direction*(theta-initial)<turn+0.013; frame++) {
      const dx = player.pos.x-center.x, dz = player.pos.z-center.z;
      const d = Math.hypot(dx,dz);
      nearest = Math.min(nearest,d);
      farthest = Math.max(farthest,d);
      const error = Math.max(-0.88, Math.min(0.88,(d-radius)*1.06 + 0.104*speed));
      rig.yaw = Math.atan2(-direction*dz-dx*error,direction*dx-dz*error);
      step();
      const next = Math.atan2(player.pos.z-center.z,player.pos.x-center.x);
      theta += Math.atan2(Math.sin(next-theta),Math.cos(next-theta));
    }
    const trial = [direction, speed].join(', ');
    expect(direction*(theta-initial),trial).toBeGreaterThanOrEqual(turn);
    expect(nearest,trial).toBeGreaterThan(radius-0.506);
    expect(farthest,trial).toBeLessThan(radius+0.554);
    if (up) expect(player.pos.y,trial).toBeGreaterThan(center.y+h-0.108);
    else expect(player.pos.y,trial).toBeLessThan(center.y+0.675);
  }
},30_000);
