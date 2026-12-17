import { Group, Ray, Scene, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { audio } from '../../src/core/audio';
import { lastEgg } from '../../src/world/heights/hatching';
import { packDetails } from '../../src/world/artDistance';
import { resident } from '../../src/world/heights/fledgling';
import { cliffNests, highCradle } from '../../src/world/heights/rookery';
import { Kit } from '../../src/world/kit';
import type { Zone } from '../../src/world/zone';

it('keeps the eight landable nests and their willow roots together at all distances', () => {
  const kit = new Kit(),
    home = new Vector3(208, 402.875, 206);
  const put = () => kit.at(home.x, home.y, home.z);
  const pads = [
    [26.94, 2.147 - 1.44 * 0.254, -35.5],
    [22.02, -7.008 - 1.21 * 0.254, -38.69],
    [-7.391, -10.823 - 1.091 * 0.254, -25.227],
  ];
  cliffNests({ put } as unknown as Zone);
  for (let i = 0; i < 5; i++) {
    const phase = i * Math.PI * 0.4 + 0.5,
      d = i ? 13 : 0,
      h = i ? 5 + i * 0.67 : 11;
    const x = 2 + d * Math.cos(phase),
      z = -2 + d * Math.sin(phase);
    highCradle(kit.at(home.x + x, home.y, home.z + z, phase), i, h);
    pads.push([x, h - 0.284, z]);
  }
  const g = kit.b.build(),
    tier = packDetails(kit.b, g);
  // A repeated world transform of a branch would inflate the sphere enough
  // to switch the whole island to its far mesh while the rider is on it.
  expect(g.boundingSphere!.radius).toBeLessThan(59);
  expect(g.boundingSphere!.center.distanceTo(home)).toBeLessThan(32);
  const counts = ([0, 1, 2] as const).map((level) => {
    tier(level);
    return g.drawRange.count / 3;
  });
  expect(counts[0]).toBeLessThan(80000);
  expect(counts[1]).toBeLessThan(60000);
  expect(counts[2]).toBeLessThan(21000);
  const { indices, vertices } = kit.walk.collider();
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    hit = new Vector3();
  for (const [x, y, z] of pads) {
    const ray = new Ray(home.clone().add(new Vector3(x + 0.574, 30, z + 0.911)), new Vector3(0, -1, 0));
    let top = -Infinity;
    for (let j = 0; j < indices.length; j += 3) {
      a.fromArray(vertices, 3 * indices[j]);
      b.fromArray(vertices, 3 * indices[j + 1]);
      c.fromArray(vertices, 3 * indices[j + 2]);
      if (ray.intersectTriangle(a, b, c, true, hit)) top = Math.max(top, hit.y - home.y);
    }
    expect(top).toBeCloseTo(y, 4);
  }
  g.dispose();
});

it('animates a single fledgling near the viewer and releases the skinned mesh with its zone', () => {
  const scene = new Scene(),
    onView: ((p: Vector3) => void)[] = [],
    ticks: Array<(dt: number, ctx: { player: { pos: Vector3 } }) => void> = [],
    disposers: (() => void)[] = [];
  resident({
    h: { scene, world: { onView } },
    ticks,
    pt: () => new Vector3(),
    onDispose: (release: () => void) => disposers.push(release),
  } as unknown as Zone);
  const bird = scene.children[0],
    bill = bird.getObjectByName('mandible')!;
  onView[0](new Vector3(0, 150, 0));
  expect(bird.visible).toBe(false);
  const pos = bird.position.clone().add(new Vector3(-4, 3, -3));
  onView[0](pos);
  expect(bird.visible).toBe(true);
  let call = 0;
  for (let i = 0; i < 210; i++) {
    ticks[0](1 / 30, { player: { pos } });
    call = Math.max(call, bill.rotation.x);
  }
  expect(call).toBeGreaterThan(0.57);
  disposers[0]();
  expect(scene.children).toHaveLength(0);
});

it.each([30, 60])('opens one shell for its visitor, sings once and curls up at %d Hz', (hz) => {
  const scene = new Scene(),
    kit = new Kit();
  const pos = new Vector3(3.73, -11, -0.31),
    player = { pos, alive: true };
  const view: Array<(p: Vector3) => void> = [],
    ticks: Array<(dt: number, ctx: { player: typeof player }) => void> = [];
  const bind: Array<() => void> = [],
    dispose: Array<() => void> = [];
  let restore = () => {};
  const piece = (build: (k: Kit) => void) => {
    build(new Kit());
    const g = new Group();
    scene.add(g);
    return g;
  };
  lastEgg({
    pt: () => new Vector3(),
    kit: () => kit,
    piece,
    h: { scene, world: { onView: view } },
    ticks,
    onBind: bind,
    onDispose: (off: () => void) => dispose.push(off),
    listen: (name: string, cb: () => void) => {
      if (name === 'rpgRestored') restore = cb;
    },
  } as unknown as Zone);
  for (const attach of bind) attach();
  const bird = scene.getObjectByName('Aerie • hatchling')!;
  const cap = scene.getObjectByName('Aerie • shell cap')!,
    start = cap.position.clone();
  const bill = bird.getObjectByName('mandible')!,
    head = bird.getObjectByName('head')!;
  const calls: string[] = [];
  const sound = vi.spyOn(audio, 'play').mockImplementation((name, opts) => {
    if (opts?.pos && start.distanceTo(opts.pos) < 0.001) calls.push(name);
  });
  let first = false,
    notes = 0,
    open = false;
  const frames = (s: number) => {
    for (let i = 0; i < Math.round(s * hz); i++) {
      ticks[0](1 / hz, { player });
      view[0](pos);
      if (!bird.visible) continue;
      if (!first) {
        first = true;
        expect(bird.rotation.y).toBeGreaterThan(1.21);
        expect(bird.position.y).toBeLessThan(start.y - 0.9);
      }
      if (!open && bill.rotation.x > 0.31) notes++;
      open = bill.rotation.x > 0.31;
    }
  };
  try {
    frames(0.625);
    expect(calls).toEqual([]);
    pos.y = 0.23;
    frames(2.4);
    expect(notes).toBe(3);
    expect(calls).toEqual(['shell_crack', 'hatchling']);
    expect(cap.position.distanceTo(start)).toBeGreaterThan(0.85);
    expect(head.rotation.y).toBeGreaterThan(0.03);
    pos.z = 3.17;
    frames(0.87);
    expect(head.rotation.y).toBeLessThan(-0.153);
    const tall = bird.position.y;
    pos.x = 23;
    frames(2);
    expect(bird.position.y).toBeLessThan(tall - 0.067);
    expect(head.rotation.x).toBeGreaterThan(0.49);
    pos.x = 4;
    frames(2);
    expect(calls).toHaveLength(2);
    restore();
    expect(cap.position.distanceTo(start)).toBe(0);
    expect(bird.visible).toBe(false);
    frames(0.1);
    expect(calls).toEqual(['shell_crack', 'hatchling', 'shell_crack']);
  } finally {
    sound.mockRestore();
    for (const release of dispose) release();
  }
});
