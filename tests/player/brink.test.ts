/**
 * The brink guard (src/player/player.ts): a knock from anything but a boss
 * dies at an edge instead of throwing her off it. For 0.9 s after such a hit,
 * on foot and moving faster than 1.5 m/s horizontally, if there is ground
 * under her but none max(0.8, speed * 0.3) m ahead along her velocity, her
 * horizontal velocity is zeroed. The real Player on real (Rapier) physics: a
 * 10 x 10 m box with its top at y = 0, over 40 m of nothing.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import type { Enemy, IncomingHit } from '../../src/game/contracts';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { seeded } from '../combat/helpers';

const DT = 1 / 60;
/** Half the box's side: its edges are at x, z = ±HALF. */
const HALF = 5;
const CLOUD_Y = -40;

class Pad {
  readonly move = { x: 0, y: 0 };
  readonly look = { x: 0, y: 0 };
  readonly scheme = 'keyboard';
  private down = new Set<string>();
  pressed = (a: string): boolean => this.down.has(a);
  held = (a: string): boolean => this.down.has(a);
  press(a: string): void {
    this.down.add(a);
  }
  endFrame(): void {
    this.down.clear();
  }
}

// forward = (sin yaw, cos yaw): yaw π/2 makes the stick's forward +x, toward the east edge
const rig = {
  yaw: Math.PI / 2, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
  look() {}, shake() {}, dip() {}, recoil() {},
};

let physics: Physics;
let rpg: Rpg;
let player: Player;
const pad = new Pad();

beforeAll(async () => {
  physics = await Physics.create(CLOUD_Y);
  physics.addBox(0, -0.5, 0, HALF, 0.5, HALF);
  physics.step(DT);
  rpg = createRpg({ storage: memoryStorage(), rng: seeded(3), now: () => 0, autoload: false });
  rpg.dev.setLevel(10); // plenty of health: a few test hits must not kill her
  player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
});

afterAll(() => {
  rpg?.dispose();
});

function frames(seconds: number, each?: () => void): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    each?.();
    physics.step(DT);
    player.update(DT);
    pad.endFrame();
  }
}

/** Stand her at (x, z) on the box, settled, stick released, no lingering guard or i-frames. */
function standAt(x: number, z: number): void {
  pad.move.x = pad.move.y = 0;
  rpg.heal(1e6);
  player.teleport(new Vector3(x, 0.05, z), Math.PI / 2);
  frames(1.2);
  expect(player.grounded).toBe(true);
  expect(Math.abs(player.pos.y)).toBeLessThan(0.1);
}

const source = (rank: 'normal' | 'elite' | 'boss'): Enemy => ({ rank }) as unknown as Enemy;

/** A hit of `knock` m/s horizontally along (dx, dz) with `lift` m/s up. */
function knock(dx: number, dz: number, h: number, lift: number, rank: 'normal' | 'elite' | 'boss' = 'normal', heavy = true): IncomingHit {
  const l = Math.hypot(dx, dz);
  return { damage: 1, knock: new Vector3((dx / l) * h, lift, (dz / l) * h), kind: 'ram', source: source(rank), heavy };
}

const onBox = () => Math.abs(player.pos.x) <= HALF && Math.abs(player.pos.z) <= HALF && player.pos.y > -0.5;

describe('the brink guard', () => {
  for (const [h, lift] of [[15, 6], [11, 5]] as const) {
    for (const inside of [1, 2, 4]) {
      it(`a knock of (${h}, ${lift}) toward the edge from ${inside} m inside does not take her off`, () => {
        standAt(HALF - inside, 0);
        expect(player.applyHit(knock(1, 0, h, lift))).toBe(true);
        let lowest = Infinity;
        frames(3, () => void (lowest = Math.min(lowest, player.pos.y)));
        expect(onBox()).toBe(true);
        expect(lowest).toBeGreaterThan(-0.5);
        expect(player.grounded).toBe(true);
      });
    }
    it(`a knock of (${h}, ${lift}) toward a corner, diagonally, does not take her off either`, () => {
      standAt(HALF - 1.5, HALF - 1.5);
      player.applyHit(knock(1, 1, h, lift));
      frames(3);
      expect(onBox()).toBe(true);
    });
  }

  it('a knock along the platform still moves her', () => {
    // from the west edge's middle, eastward: 10 m of box ahead
    standAt(-HALF + 1, 0);
    const x0 = player.pos.x;
    player.applyHit(knock(1, 0, 11, 5));
    let maxSpeed = 0;
    frames(0.3, () => void (maxSpeed = Math.max(maxSpeed, Math.hypot(player.vel.x, player.vel.z))));
    expect(maxSpeed).toBeGreaterThan(8);
    frames(2);
    expect(player.pos.x - x0).toBeGreaterThan(2.5);
    expect(onBox()).toBe(true);
  });

  it('a knock along an edge (parallel to it, 1 m inside) still moves her along it', () => {
    standAt(HALF - 1, -HALF + 1);
    const z0 = player.pos.z;
    player.applyHit(knock(0, 1, 11, 5));
    frames(2);
    expect(player.pos.z - z0).toBeGreaterThan(2.5);
    expect(onBox()).toBe(true);
  });

  it("a boss's knock can take her off", () => {
    standAt(HALF - 1, 0);
    player.applyHit(knock(1, 0, 15, 6, 'boss'));
    frames(2);
    expect(player.pos.x).toBeGreaterThan(HALF + 2);
    expect(player.pos.y).toBeLessThan(-3);
  });

  it('her own walking off an edge is not stopped', () => {
    standAt(HALF - 3, 0);
    pad.move.y = 1; // forward: +x
    frames(2.5);
    pad.move.y = 0;
    expect(player.pos.x).toBeGreaterThan(HALF + 1);
    expect(player.pos.y).toBeLessThan(-3);
  });

  it('a knock received while already over open air does not freeze her mid-jump', () => {
    standAt(HALF - 2, 0);
    // she runs at the east edge and jumps off it; out past the edge, mid-jump, a raider's kick lands
    pad.move.y = 1;
    let jumped = false, vx0 = -1, vxAfter = -1, xHit = 0, yHit = 0, frame = -1;
    frames(1.5, () => {
      if (!jumped && player.pos.x > HALF - 1) {
        pad.press('jump');
        jumped = true;
      }
      if (vx0 >= 0 && frame === 0) vxAfter = player.vel.x;
      if (frame >= 0) frame++;
      if (vx0 < 0 && player.pos.x > HALF + 0.6) {
        pad.move.y = 0;
        expect(player.grounded).toBe(false);
        vx0 = player.vel.x;
        xHit = player.pos.x;
        yHit = player.pos.y;
        player.applyHit(knock(1, 0, 11, 5));
        frame = 0;
      }
    });
    expect(jumped).toBe(true);
    expect(vx0).toBeGreaterThan(0);
    expect(yHit).toBeGreaterThan(-0.5); // still about the height she jumped from
    // the knock is added, and nothing zeroes it at the brink she has already passed
    expect(vxAfter).toBeGreaterThan(vx0 + 8);
    expect(player.pos.x - xHit).toBeGreaterThan(4);
  });
  it('right after a hit her own walk off the edge is held at the brink only while the guard runs (0.9 s); a dodge is not held', () => {
    const offAfter = (hitFirst: boolean, dodge: boolean): number => {
      standAt(HALF - 1.2, 0);
      // a light shove along the edge (not heavy: its stagger, 0.18 s, is over before she moves)
      if (hitFirst) player.applyHit(knock(0, 1, 2, 0, 'normal', false));
      frames(0.25);
      pad.move.y = 1;
      if (dodge) pad.press('dodge');
      let t = 0, off = -1;
      frames(2, () => {
        if (off < 0 && player.pos.x > HALF + 0.5) off = t;
        t += DT;
      });
      pad.move.y = 0;
      return off;
    };
    const free = offAfter(false, false);
    const held = offAfter(true, false);
    expect(free).toBeGreaterThan(0);
    expect(free).toBeLessThan(0.5);
    // held, not stopped: off once the guard has run out (0.9 s from the hit, 0.25 s of it spent standing)
    expect(held).toBeGreaterThan(0.65 - 0.1);
    expect(held).toBeLessThan(0.65 + 0.4);
    expect(offAfter(true, true)).toBeLessThan(0.5);
  });
});
