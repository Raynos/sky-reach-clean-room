import { Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import type { MovingPlatform } from '../../src/core/physics';
import { createCombat } from '../../src/game/combat';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { KITEWICK_PATHS } from '../../src/world/kitewickRoutes';
import type { ZoneCtx } from '../../src/world/zone';
import { swimPath } from '../../src/world/zoneMovers';
import { seeded } from '../combat/helpers';
import { buildRealWorld } from './harness';

const DT = 1 / 60;
let rpg: Rpg | null = null;
afterEach(() => { rpg?.dispose(); rpg = null; });

async function flightWorld() {
  const world = await buildRealWorld();
  const { physics, flows, sites, zone } = world;
  rpg = createRpg({ storage: memoryStorage(), rng: seeded(5), now: () => 0, autoload: false });
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'keyboard', jump: false, boost: false,
    pressed(a: string) { return a === 'jump' ? this.jump : a === 'dodge' && this.boost; },
    held(a: string) { return a === 'jump' && this.jump; },
  };
  const rig = {
    yaw: Math.PI / 2, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = flows;
  const combat = createCombat({ world: physics, player, stats: () => rpg!.combatStats(), rng: seeded(16) });
  player.combat = combat;
  zone.bind({ player, combat, rpg, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const run = (seconds: number, each?: () => boolean | void) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      physics.step(DT);
      player.update(DT);
      sites.update();
      combat.update(DT);
      rpg!.update(DT);
      zone.update(DT);
      if (each?.()) break;
    }
  };
  return { ...world, player, pad, rig, run, town: zone.kitewick! };
}

describe('Kitewick in flight', () => {
  it('keeps the market and roofs out of Mossback’s route throughout both ascents and the descent', async () => {
    const { sites } = await buildRealWorld();
    const whale = sites.get('mossback')!.platform as MovingPlatform;
    const vertices = whale.body.collider(0).vertices()!;
    const center = new Vector3(), forward = new Vector3();
    const towns = Object.values(KITEWICK_PATHS).flatMap((path) => path.getSpacedPoints(Math.ceil(path.getLength() / 2.4)));
    const low = towns.filter((p) => p.y < 365 && p.y > 263);
    let overlap = 0;
    for (let i = 0; i < 180; i++) {
      const u = i / 180;
      swimPath(u, center);
      swimPath(u + 0.004, forward);
      const yaw = Math.atan2(forward.x - center.x, forward.z - center.z);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (let j = 0; j < vertices.length; j += 3) {
        const x = center.x + vertices[j] * c + vertices[j + 2] * s;
        const y = center.y + vertices[j + 1];
        const z = center.z - vertices[j] * s + vertices[j + 2] * c;
        if (low.some((p) => Math.abs(x - p.x) < 31 && Math.abs(z - p.z) < 26 && y > p.y - 9 && y < p.y + 22)) overlap++;
      }
    }
    expect(overlap).toBe(0);
  });

  it('carries a customer and Tam’s prompt through the whole ascent and a jump', async () => {
    const { player, pad, run, town, sites, zone } = await flightWorld();
    const shop = sites.get('kitewick_boardwright')!;
    player.resetRide(shop.pos.clone().setY(shop.pos.y + 0.06), Math.PI / 2);
    run(0.1);
    expect(player.platform?.id).toBe(town.platform.id);
    expect(town.launch('passenger')).toBe(true);
    run(12);
    expect(town.state.phase).toBe('sailing');
    expect(player.pos.y).toBeGreaterThan(295);
    expect(player.pos.distanceTo(shop.pos)).toBeLessThan(0.2);
    const tam = zone.npcs.get('tam')!;
    expect(tam.it.pos.distanceTo(tam.node.getWorldPosition(new Vector3()))).toBeLessThan(0.01);

    const street = town.node.localToWorld(new Vector3(18, 0.06, 0));
    player.resetRide(street, Math.PI / 2);
    run(0.25);
    pad.jump = true;
    run(DT);
    pad.jump = false;
    expect(player.platform).toBeNull();
    expect(player.vel.y).toBeGreaterThan(9);
    run(2);
    expect(player.platform?.id).toBe(town.platform.id);
    expect(town.node.worldToLocal(player.pos.clone()).distanceTo(new Vector3(18, 0, 0))).toBeLessThan(1.5);

    run(20);
    expect(town.state.phase).toBe('berth');
    const snapshot = town.export();
    town.reset();
    expect(town.state.phase).toBe('moored');
    town.restore(snapshot);
    expect(town.state.phase).toBe('berth');
    expect(shop.pos.y).toBeGreaterThan(425);
  });

  it('holds the pilot launch at the wharf until a board takes the line', async () => {
    const { player, pad, run, town } = await flightWorld();
    const lip = town.boardingPoint(new Vector3());
    player.resetRide(lip, Math.PI / 2);
    run(0.1);
    town.launch('pilot');
    run(3.6);
    expect(town.state.phase).toBe('unfurling');
    expect(town.node.position.y).toBeCloseTo(258);
    player.toggleBoard();
    pad.move.y = 1;
    pad.boost = true;
    run(DT);
    pad.boost = false;
    run(1.35, () => town.state.leading);
    expect(town.state.leading).toBe(true);
    expect(town.state.phase).toBe('sailing');
    expect(player.platform).toBeNull();
    pad.move.y = 0;
    run(5);
    expect(player.pos.y).toBeGreaterThan(290);
    expect(town.node.position.y).toBeGreaterThan(265);
  });

  it('crosses onto the real Cinder Gull, then boards Kitewick again while both decks drift', async () => {
    const { player, pad, run, town, sites } = await flightWorld();
    town.restore({ phase: 'berth', variant: 'passenger' });
    expect(town.dock()).toBe(true);
    run(27);
    expect(town.state.phase).toBe('broadside');
    const side = sites.get('gull_off_starboard')!;
    const townLip = town.boardingPoint(new Vector3());
    expect(townLip.distanceTo(side.pos)).toBeLessThan(14);
    const wind = town.broadsideWake[2];
    const yaw = Math.atan2(wind.x - townLip.x, wind.z - townLip.z);
    player.resetRide(townLip, yaw);
    run(0.12);
    player.toggleBoard();
    pad.move.y = 1;
    pad.jump = true;
    run(DT);
    pad.jump = false;
    const rigging = sites.get('gull_rigging')!;
    run(3.3, () => {
      if (player.pos.x > rigging.pos.x - 6) pad.move.y = 0;
    });
    expect(player.platform?.id).toBe('cinder_gull');
    expect(player.pos.distanceTo(rigging.pos)).toBeLessThan(rigging.radius);
    pad.move.y = 0;
    player.toggleBoard();
    run(1);
    expect(player.grounded).toBe(true);

    // Walk to the jump stage before taking a board jump back across the gap.
    const start = side.pos.clone().add(new Vector3(0, 0.06, 0));
    const landing = town.boardingPoint(new Vector3());
    player.resetRide(start, Math.atan2(landing.x - start.x, landing.z - start.z));
    run(0.1);
    expect(player.platform?.id).toBe('cinder_gull');
    player.toggleBoard();
    pad.move.y = 1;
    pad.jump = true;
    run(DT);
    pad.jump = false;
    run(3, () => {
      if (player.pos.x < landing.x - 5) pad.move.y = -1;
      return player.platform?.id === town.platform.id;
    });
    expect(player.platform?.id).toBe(town.platform.id);
  });

  it('rides the recovery skiff from the fixed wharf onto the town at the Heights berth', async () => {
    const { player, run, town, sites, scene } = await flightWorld();
    town.restore({ phase: 'berth' });
    player.resetRide(sites.pos('kitewick_return')!, Math.PI / 2);
    const call = sites.interactable('kitewick_skiff')!;
    expect(call.canUse?.()).toBe(true);
    call.onUse?.();
    run(2);
    expect(player.ridingSkiff).toBe(true);
    const skiff = scene.getObjectByName('Kitewick return skiff')!;
    expect(skiff.visible).toBe(true);
    expect(skiff.position.distanceTo(player.pos)).toBeLessThan(0.4);
    run(11);
    expect(player.ridingSkiff).toBe(false);
    expect(player.grounded).toBe(true);
    expect(player.platform?.id).toBe(town.platform.id);
  });
});

it('takes the Orchard underpass when the rider leans into the dive at the lip', async () => {
  const { rig, player, pad, run, zone } = await flightWorld();
  zone.orchardRun.reset(player);
  pad.move.y = 0.83;
  rig.pitch = -0.65;
  let below = false;
  run(5, () => {
    if (player.pos.x > -179 && player.pos.x < -173 && player.pos.y < 248.8) below = true;
    if (player.pos.x > -131) pad.move.y = -1;
    return player.platform?.id === 'kitewick_deck';
  });
  expect(below).toBe(true);
  expect(player.platform?.id).toBe('kitewick_deck');
});

describe('wind roads', () => {
  it('finishes the first road through normal board movement and sees its rider arrive', async () => {
    const { player, run, zone } = await flightWorld();
    const roads = zone.windRoads;
    const course = roads.definitions.get('practice')!;
    const [a, b] = course.lanes[0].points;
    player.resetRide(course.start, Math.atan2(b.x - a.x, b.z - a.z));
    roads.begin(course.id, 'trace');
    player.toggleBoard();
    run(12);
    expect(roads.get(course.id)?.mode).toBe('trace');
    expect(rpg?.flag('first_road_drawn')).toBeGreaterThan(0);
    expect(rpg?.flag('first_road_passenger')).toBeGreaterThan(0);
  });

  it('preserves a trace and keeps an existing freight passenger on their curve while a post route replaces it', async () => {
    const { zone } = await flightWorld();
    const roads = zone.windRoads;
    const course = roads.definitions.get('millstone')!;
    const [freight, post] = course.lanes;
    roads.begin(course.id, 'branch');
    for (const p of freight.curve.getSpacedPoints(160)) roads.sample(p, DT);
    const old = roads.get(course.id)!;
    expect(old?.cargo).toBe('freight');
    roads.update(2);
    const carrier = roads.rides[0];
    expect(carrier.road).toBe(old);
    expect(carrier.progress).toBeGreaterThan(0);

    roads.begin(course.id, 'trace');
    const path = post.curve.getSpacedPoints(160);
    for (let i = 0; i < path.length; i++) {
      path[i].z += Math.sin(Math.PI * i / 160) * 2;
      roads.sample(path[i], DT);
    }
    const replacement = roads.get(course.id)!;
    expect(replacement.lane).toBe('post');
    expect(replacement.mode).toBe('trace');
    expect(replacement.points.length).toBeGreaterThan(post.points.length);
    expect(roads.send(course.id, 'freight')).toBeNull();
    expect([...roads.roads]).toContain(old);
    roads.update(12);
    expect(carrier.arrived).toBe(true);
    expect([...roads.roads]).not.toContain(old);

    const saved = roads.export();
    roads.restore(saved);
    expect(roads.export()).toEqual(saved);
  });
});
