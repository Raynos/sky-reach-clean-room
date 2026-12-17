import { PerspectiveCamera, Vector3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { audio } from '../../src/core/audio';
import { AppleTree } from '../../src/fx/appleTree';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import type { MovingPlatform } from '../../src/core/physics';
import { createCombat } from '../../src/game/combat';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { createDirector } from '../../src/game/director';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { Engine } from '../../src/render/engine';
import { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { HARP } from '../../src/world/heights/approach';
import { RUN_TO_PIER } from '../../src/world/kitewickJourney';
import { CREW_VOYAGES, KITEWICK_PATHS } from '../../src/world/kitewickRoutes';
import { GREAT_UPDRAFT, HEIGHT_LEGS } from '../../src/world/layout';
import { OUTER_BRIDGES } from '../../src/world/trails/outer';
import type { Zone, ZoneCtx } from '../../src/world/zone';
import { previewWake, STOP_DOCK, swimPath } from '../../src/world/zoneMovers';
import { seeded } from '../combat/helpers';
import { buildRealWorld } from './harness';

const DT = 1 / 60;
const WORLD_TEST_TIMEOUT = 30_000;
let rpg: Rpg | null = null;
afterEach(() => { rpg?.dispose(); rpg = null; });

async function flightWorld(dt = DT) {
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
    for (let i = 0; i < Math.round(seconds / dt); i++) {
      physics.step(dt);
      player.update(dt);
      sites.update();
      combat.update(dt);
      rpg!.update(dt);
      zone.update(dt);
      if (each?.()) break;
    }
  };
  return { ...world, player, pad, rig, run, combat, town: zone.kitewick! };
}

it('finds Oda’s talk prompt by walking straight along the opening road', async () => {
  const { physics, world, zone, sites, combat, player, pad, run } = await flightWorld();
  const director = createDirector({
    rpg: rpg!, combat, player, sites, islands: world.byId, world: physics, ways: zone.ways,
    input: { pressed: () => false },
  }, { storage: memoryStorage(), happenings: false, ambient: [] });
  try {
    player.resetRide(zone.start, zone.startYaw);
    pad.move.y = 0.82;
    run(2.6, () => {
      director.update(DT);
      return director.prompt?.id === 'oda';
    });
    expect(director.prompt?.id).toBe('oda');
    // Measure the same straight line in the new game heading.
    const step = player.pos.clone().sub(zone.start);
    expect(Math.abs(step.x * Math.cos(zone.startYaw) - step.z * Math.sin(zone.startYaw))).toBeLessThan(0.2);
  } finally {
    director.dispose();
  }
});

it.each([30, 60])('can leave the Westgate arch on foot, cross the first rope and come back at %i Hz', async (hz) => {
  const { physics, zone, player, pad, run } = await flightWorld(1 / hz);
  const camera = new PerspectiveCamera(56, 1.6, .01, 700);
  const lens = new CameraRig({ camera, baseFov: 56, applyFov() {} } as unknown as Engine, physics);
  const crossing = zone.ways.ways.find(w => w.id === 'rope:westgate-orchard1')!;
  for (const [yaw, stick] of [[zone.startYaw, 1], [zone.startYaw, .48], [Math.PI / 2, .82], [zone.startYaw - .046, .48]]) {
    player.resetRide(zone.start, yaw);
    pad.move.y = stick;
    let low = Infinity, distance = Infinity;
    lens.snapBehind(yaw, -.1);
    run(11 / stick, () => {
      low = Math.min(low, player.pos.y);
      if (yaw === zone.startYaw) {
        lens.update(1 / hz, { pos: player.pos, vel: player.vel, yaw: player.yaw, eye: 1.64 }, stick);
        if (player.pos.x >= crossing.from.pos.x - 6) {
          distance = Math.min(distance, Math.hypot(camera.position.x - player.pos.x, camera.position.z - player.pos.z));
        }
      }
      return player.pos.x > crossing.to.pos.x + 1.3 || low < 248;
    });
    if (yaw === zone.startYaw) expect(distance, 'the handrope should not close the camera').toBeGreaterThan(4.4);
    expect(low, 'a straight run should not need a rescue').toBeGreaterThan(249);
    expect(player.pos.x).toBeGreaterThan(crossing.to.pos.x + 1.3);
    expect(player.mode).toBe('foot');
  }
  const back = crossing.from.pos.clone().sub(crossing.to.pos).setY(0).normalize();
  const p = crossing.to.pos.clone().addScaledVector(back, -2);
  p.y = zone.isl('orchard1').topY(p.x, p.z)! + .05;
  player.resetRide(p, Math.atan2(back.x, back.z));
  pad.move.y = .66;
  run(8, () => player.pos.x < crossing.from.pos.x - 6);
  expect(player.pos.x).toBeLessThan(crossing.from.pos.x - 6);
  expect(player.pos.y).toBeGreaterThan(249);
}, WORLD_TEST_TIMEOUT);

it('walks each new outer bridge from either bank at a light stick position', async () => {
  const { physics, player, pad, zone } = await flightWorld();
  for (const [a, b] of OUTER_BRIDGES) {
    const way = zone.ways.ways.find((candidate) => candidate.id === `rope:${a}-${b}`)!;
    for (const [from, to] of [[way.from, way.to], [way.to, way.from]]) {
      const axis = to.pos.clone().sub(from.pos).setY(0);
      const length = axis.length();
      axis.normalize();
      const start = from.pos.clone().addScaledVector(axis, from.place === 'harrowmere' ? -6.1 : -2.45);
      const surface = physics.groundY(start.x, start.z, from.pos.y + 3, 7);
      const label = `${way.id} from ${from.place}`;
      expect(surface, label).not.toBeNull();
      start.y = surface! + .06;
      player.resetRide(start, Math.atan2(axis.x, axis.z));
      pad.move.y = .37;
      const distance = () => player.pos.clone().sub(from.pos).dot(axis);
      for (let frame = 0; frame < (length + 10) * 50 && distance() < length + 1.28; frame++) {
        physics.step(DT);
        player.update(DT);
      }
      expect(distance(), label).toBeGreaterThanOrEqual(length + 1.28);
      expect(player.grounded, label).toBe(true);
    }
  }
}, WORLD_TEST_TIMEOUT);

it.each([30, 60])('catches a footstep, a sideways mount and a neutral ride at all six glow bridge mouths at %i Hz', async (hz) => {
  const { physics, player, pad, run, sites } = await flightWorld(1 / hz);
  rpg!.core.unlock('board');
  expect(player.glowStrips).toHaveLength(6);
  for (const strip of player.glowStrips) {
    const source = strip.way.from.pos === strip.entry ? strip.way.from.place : strip.way.to.place;
    const post = sites.interactable(`ride:${strip.way.id}:${source}`)!;
    for (const [lateral, method] of [[0, 'walk'], [-1.25, 'ride'], [1.25, 'mount'], [2.4, 'ride'], [-2.4, 'walk'], [2.4, 'walk']] as const) {
      const here = strip.start.clone();
      here.x += strip.z * lateral;
      here.z -= strip.x * lateral;
      const ground = physics.groundY(here.x, here.z, here.y + 3, 6);
      expect(ground, post.id).not.toBeNull();
      player.resetRide(here.setY(ground! + .04), strip.yaw + (method === 'walk' ? 0 : Math.PI / 2));
      run(.17);
      const desc = () => [post.id, method, player.mode, player.pos.toArray().map(n => n.toFixed(2)),
        strip.along(player.pos).toFixed(2), strip.length.toFixed(2), strip.across(player.pos).toFixed(2)].join(' ');
      expect(post.canUse?.(), desc()).toBe(true);
      if (method === 'walk') {
        pad.move.y = .89;
        run(1.15, () => player.mode === 'board');
        pad.move.y = 0;
      } else if (method === 'ride') post.onUse!();
      else player.toggleBoard();
      expect(player.mode, desc()).toBe('board');
      run(strip.length / 10 + 2.5, () => player.boardHold);
      expect(strip.along(player.pos), desc()).toBeGreaterThan(strip.length + 1.6);
      expect(player.boardHold, desc()).toBe(true);
      expect(player.pos.y, desc()).toBeGreaterThan(strip.exit.y - 1.3);
      expect(Math.abs(strip.across(player.pos)), desc()).toBeLessThan(1);
    }
  }
}, WORLD_TEST_TIMEOUT);

it('lends the glow heading only on the tiles and recovers a walker from the lower shelf', async () => {
  const { physics, world, zone, sites, combat, player, pad, run } = await flightWorld();
  const director = createDirector({
    rpg: rpg!, combat, player, sites, islands: world.byId, world: physics, ways: zone.ways,
    input: { pressed: () => false },
  }, { storage: memoryStorage(), happenings: false, ambient: [] });
  try {
    const strip = player.glowStrips.find(s => s.way.id === 'glow:kitewick-anchorhold' && s.entry === s.way.from.pos)!;
    const tiles = strip.start.clone().lerp(strip.entry, .32);
    player.resetRide(tiles, strip.yaw);
    run(.33);
    expect(player.mode).toBe('foot');
    pad.move.y = .9;
    player.resetRide(tiles, strip.yaw + Math.PI);
    run(.45);
    expect(player.mode).toBe('foot');
    pad.move.y = 0;
    player.resetRide(new Vector3(-58.788, 246.603, 47.102), -2.4);
    run(.25);
    director.update(DT);
    const recover = sites.interactable('recover:glow:kitewick-anchorhold:kitewick');
    expect(director.prompt?.id, JSON.stringify([player.pos, player.grounded, recover?.pos, recover?.canUse?.()])).toBe('recover:glow:kitewick-anchorhold:kitewick');
    director.use(director.prompt!);
    run(1.3);
    expect(player.grounded).toBe(true);
    expect(strip.ready(player.pos)).toBe(true);
    director.update(DT);
    expect(director.prompt?.id).toBe('ride:glow:kitewick-anchorhold:kitewick');
    director.use(director.prompt!);
    run(.32);
    expect(player.mode).toBe('board');
    pad.move.x = 1;
    run(.95);
    expect(Math.abs(strip.across(player.pos))).toBeGreaterThan(2.5);
  } finally {
    director.dispose();
  }
}, WORLD_TEST_TIMEOUT);

it('carries a neutral board from Gale’s vane through both signal marks', async () => {
  const { physics, world, zone, sites, flows, combat, player, pad, run } = await flightWorld();
  const director = createDirector({
    rpg: rpg!, combat, player, sites, islands: world.byId, world: physics, ways: zone.ways,
    input: { pressed: () => false },
  }, { storage: memoryStorage(), happenings: false, ambient: [] });
  try {
    const vane = sites.pos('shrine_gale_vane')!;
    const wind = flows.river('shrine_gale_circuit')!;
    const direction = wind.pts[2].clone().sub(vane);
    const mouthYaw = Math.atan2(direction.x, direction.z);
    pad.scheme = 'touch';
    for (const [offset, yaw] of [[0, mouthYaw], [1.5, mouthYaw], [2.3, -2.53]]) {
      rpg!.core.setFlag('shrine_gale_check', 0);
      rpg!.core.setFlag('shrine_gale_ready', 0);
      rpg!.flagEvent('shrine_gale_aligned');
      const start = vane.clone().add(new Vector3(offset, 0, 0));
      start.y = physics.groundY(start.x, start.z, vane.y + 3, 6)! + .06;
      player.resetRide(start, yaw);
      run(.1);
      expect(player.grounded).toBe(true);
      player.toggleBoard();
      run(7, () => {
        director.update(DT);
        return !!rpg!.flag('shrine_gale_ready');
      });
      expect(rpg!.flag('shrine_gale_check'), `${offset}: ${player.pos.toArray()}`).toBe(1);
      expect(rpg!.flag('shrine_gale_ready'), `${offset}: ${player.pos.toArray()}`).toBe(1);
    }
  } finally {
    director.dispose();
  }
});

describe('Kitewick in flight', () => {
  it('keeps the market and roofs out of Mossback’s route throughout both ascents and the descent', async () => {
    const { sites } = await buildRealWorld();
    const whale = sites.get('mossback')!.platform as MovingPlatform;
    const vertices = whale.body.collider(0).vertices()!;
    const center = new Vector3(), forward = new Vector3();
    const paths = [...Object.entries(KITEWICK_PATHS), ...Object.entries(CREW_VOYAGES).map(([id, voyage]) => [id, voyage.path] as const)];
    const low = paths.flatMap(([id, path]) =>
      path.getSpacedPoints(Math.ceil(path.getLength() / 2.4)).filter((p) => p.y < 365).map((p) => ({ id, p })),
    );
    const overlap = new Set<string>();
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
        for (const { id, p } of low) {
          if (Math.abs(x - p.x) < 31 && Math.abs(z - p.z) < 26 && y > p.y - 9 && y < p.y + 22) {
            overlap.add(`${id} at ${p.toArray().map((n) => n.toFixed(1)).join(',')}`);
          }
        }
      }
    }
    expect([...overlap]).toEqual([]);
  });

  it('carries a customer and Tam’s prompt through the whole ascent and a jump', async () => {
    const { player, pad, run, town, sites, zone } = await flightWorld();
    const shop = sites.get('kitewick_boardwright')!;
    player.resetRide(shop.pos.clone().setY(shop.pos.y + 0.06), Math.PI / 2);
    run(0.1);
    expect(player.platform?.id).toBe(town.platform.id);
    const bolts = zone.h.scene.getObjectByName('Wharf • four spring bolts')!;
    const blinds = ['west', 'east'].map(side => zone.h.scene.getObjectByName(`Wharf • ${side} departure blind`)!);
    const locked = bolts.position.y;
    expect(town.launch('passenger')).toBe(true);
    run(2);
    expect(town.state.phase).toBe('unfurling');
    expect(bolts.position.y).toBeLessThan(locked - 0.38);
    for (const blind of blinds) expect(blind.rotation.x).toBe(0);
    run(10);
    for (const blind of blinds) expect(blind.rotation.x).toBeCloseTo(Math.PI);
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
    run(0.8);
    expect(town.state.phase).toBe('moored');
    expect(bolts.position.y).toBeCloseTo(locked);
    for (const blind of blinds) expect(blind.rotation.x).toBeCloseTo(0);
    town.restore(snapshot);
    expect(town.state.phase).toBe('berth');
    expect(shop.pos.y).toBeGreaterThan(425);
  });

  it('runs from Tam to the pier, takes the load and comes back to the moving street on a neutral stick', async () => {
    const { player, pad, run, town, sites } = await flightWorld();
    const start = sites.get('kitewick_helm')!;
    expect(start.pos.distanceTo(sites.get('kitewick_boardwright')!.pos)).toBeLessThan(2);
    player.resetRide(start.pos.clone(), RUN_TO_PIER);
    run(.1);
    expect(town.launch()).toBe(true);
    pad.move.y = 1;
    run(7, () => town.node.worldToLocal(player.pos.clone()).x > 15);
    expect(player.platform?.id).toBe(town.platform.id);
    pad.jump = true;
    run(.2);
    pad.jump = false;
    player.toggleBoard();
    run(1.4, () => town.state.leading);
    expect(town.state.leading).toBe(true);
    pad.move.y = 0;
    run(21);
    expect(town.state.phase).toBe('berth');
    expect(player.platform?.id).toBe(town.platform.id);
    expect(player.boardHold).toBe(true);
    const p = town.node.worldToLocal(player.pos.clone());
    expect(p.x).toBeGreaterThan(15);
    expect(Math.abs(p.z)).toBeLessThan(3);
    expect(sites.interactable('kitewick_helm')!.pos.distanceTo(player.pos)).toBeLessThan(3.5);
    run(5);
    expect(town.node.worldToLocal(player.pos.clone()).distanceTo(p)).toBeLessThan(.16);
    pad.move.y = 1;
    run(.1);
    expect(player.boardHold).toBe(false);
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

  it.each([
    ['starboard', .44, false], ['starboard', 1, true],
    ['port', .44, false], ['port', 1, true],
  ] as const)('crosses onto the Cinder Gull at %s with %s stick and boost %s, then boards Kitewick again', async (berth, move, boost) => {
    const { player, pad, run, town, sites } = await flightWorld();
    town.restore({ phase: 'berth', variant: 'passenger' });
    rpg!.flagEvent('shrine_order:gale', berth === 'port' ? 3 : 1);
    rpg!.flagEvent('shrine_order:echo', berth === 'port' ? 1 : 3);
    const announcements: string[] = [];
    const off = bus.on('toast', ({ text }) => announcements.push(text));
    try {
      expect(town.dock()).toBe(true);
    } finally {
      off();
    }
    expect(announcements).toEqual(berth === 'port' ? ['Maren: We’ll hold here until the Gull comes round to our west rail.'] : []);
    run(48, () => town.state.phase === 'broadside');
    expect(town.state.phase).toBe('broadside');
    expect(town.state.side).toBe(berth);
    run(0.5);
    const side = sites.get(`gull_off_${berth}`)!;
    const townLip = town.boardingPoint(new Vector3());
    expect(townLip.distanceTo(side.pos)).toBeLessThan(16);
    const wind = town.broadsideWake[2];
    const yaw = Math.atan2(wind.x - townLip.x, wind.z - townLip.z);
    player.resetRide(townLip, yaw);
    run(0.12);
    player.toggleBoard();
    pad.move.y = move;
    pad.boost = boost;
    pad.jump = true;
    run(DT);
    pad.boost = false;
    pad.jump = false;
    const rigging = sites.get('gull_rigging')!;
    const east = berth === 'starboard' ? 1 : -1;
    run(3.3, () => {
      if (east * (player.pos.x - rigging.pos.x) > -6) pad.move.y = 0;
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
    pad.move.y = move;
    pad.boost = boost;
    pad.jump = true;
    run(DT);
    pad.boost = false;
    pad.jump = false;
    run(3, () => {
      if (east * (player.pos.x - landing.x) < -5) pad.move.y = -1;
      return player.platform?.id === town.platform.id;
    });
    expect(player.platform?.id).toBe(town.platform.id);
  });

  it.each(['starboard', 'port'] as const)('rides the departing gale from %s into the Shrine of Gales', async (side) => {
    const { player, pad, run, town, sites, flows, physics, world } = await flightWorld();
    for (const quest of MAIN_QUEST_IDS) {
      rpg!.dev.completeQuest(quest);
      if (quest === 'mq09') break;
    }
    town.restore({ phase: 'broadside', side });
    run(0.2);
    const wind = flows.river(side === 'port' ? 'gull_departure_port' : 'gull_departure')!;
    expect(wind.active).toBe(true);
    expect(flows.river(side === 'port' ? 'kitewick_gull_wake_return_port' : 'kitewick_gull_wake_return')?.active).toBe(false);
    const rail = sites.get('gull_off_starboard')!.pos.clone().add(new Vector3(0, 0.08, 0));
    const direction = wind.curve.getTangentAt(0);
    player.resetRide(rail, Math.atan2(direction.x, direction.z));
    run(0.15);
    expect(player.platform?.id).toBe('cinder_gull');
    player.toggleBoard();
    pad.move.y = 1;
    run(0.35);
    pad.move.y = 0;
    let embedded = false;
    run(13, () => {
      embedded ||= physics.embeddedSpot(player.pos);
      return player.pos.distanceTo(wind.pts.at(-1)!) < 4;
    });
    expect(embedded).toBe(false);
    expect(player.pos.distanceTo(wind.pts.at(-1)!)).toBeLessThan(5);
    if (player.mode === 'board') player.toggleBoard();
    run(1.5);
    expect(player.grounded).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('shrine_gale');
  });

  it.each(['starboard', 'port'] as const)('rejoins Kitewick at the %s berth from the Crown', async (side) => {
    const { player, pad, run, town, flows, physics } = await flightWorld();
    rpg!.flagEvent('boss_defeated:vane');
    town.restore({ phase: 'broadside', side });
    const wind = flows.river(side === 'port' ? 'kitewick_crown_return_port' : 'kitewick_crown_return')!;
    const direction = wind.curve.getTangentAt(0);
    const lip = wind.pts[0].clone();
    lip.y = physics.groundY(lip.x, lip.z, lip.y + 2, 8)! + 0.06;
    player.resetRide(lip, Math.atan2(direction.x, direction.z));
    run(0.16);
    expect(player.grounded, player.pos.toArray().join(', ')).toBe(true);
    player.toggleBoard();
    pad.move.y = 1;
    run(0.45);
    pad.move.y = 0;
    run(10, () => player.platform === town.platform);
    expect(player.platform?.id, player.pos.toArray().join(', ')).toBe(town.platform.id);
  });

  it('lands on Kitewick from Echo with a neutral board as the berth bobs', async () => {
    const { player, pad, run, town, flows, physics } = await flightWorld();
    town.restore({ phase: 'berth', variant: 'handoff' });
    const wind = flows.river('kitewick_echo_return')!;
    const dir = wind.curve.getTangentAt(0);
    for (const offset of [0, -0.7, 0.7]) {
      const lip = wind.pts[0].clone().add(new Vector3(dir.z * offset, 0, -dir.x * offset));
      lip.y = physics.groundY(lip.x, lip.z, lip.y + 2, 8)! + 0.06;
      player.resetRide(lip, Math.atan2(dir.x, dir.z));
      run(0.2);
      expect(player.grounded).toBe(true);
      player.toggleBoard();
      pad.move.y = 1;
      run(0.4);
      pad.move.y = 0;
      const trace: string[] = [];
      let frames = 0;
      run(10, () => {
        if (++frames % 20 === 0) trace.push(`${player.currentRiver || 'air'} at ${player.pos.toArray().map((n) => n.toFixed(1)).join(', ')}`);
        return player.platform === town.platform;
      });
      expect(player.platform?.id, `entry ${offset}, rider ${player.pos.toArray()}\n${trace.join('\n')}`).toBe(town.platform.id);
      player.toggleBoard();
      run(1);
      expect(player.grounded).toBe(true);
      expect(player.platform?.id).toBe(town.platform.id);
    }
  });

  it.each([30, 60])('board-jumps out of Kitewick toward Echo without being pulled back at %s Hz', async (hz) => {
    const { player, pad, rig, run, town, sites, zone, world } = await flightWorld(1 / hz);
    town.restore({ phase: 'berth', variant: 'handoff' });
    run(0.13);
    const edge = sites.pos('kitewick_boarding_edge')!;
    const echo = zone.ways.ways.find(way => way.id === 'kitewick:echo')!.to.pos;
    const direction = echo.clone().sub(edge).setY(0).normalize();
    const start = edge.clone().addScaledVector(direction, -1.1).add(new Vector3(0, 0.08, 0));
    rig.yaw = Math.atan2(direction.x, direction.z);
    rig.pitch = -0.18;
    player.resetRide(start, rig.yaw);
    run(0.16);
    expect(player.platform).toBe(town.platform);
    player.toggleBoard();
    pad.move.y = 1;
    run(0.3);
    pad.jump = true;
    run(1 / hz);
    pad.jump = false;
    let reversed = player.currentRiver === 'kitewick_echo_return';
    const near = () => Math.hypot(player.pos.x - echo.x, player.pos.z - echo.z) < 4;
    run(4.0, () => {
      if (player.currentRiver === 'kitewick_echo_return') reversed = true;
      return near();
    });
    expect(reversed, `Reached ${player.pos.toArray().join(',')}`).toBe(false);
    expect(near(), `Echo lip ${echo.toArray().join(',')}, rider ${player.pos.toArray().join(',')}`).toBe(true);
    pad.move.y = 0;
    player.toggleBoard();
    run(1.2);
    expect(player.grounded).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('shrine_echo');
  });

  it('gives a live victory a breath before opening the home current', async () => {
    const { town, flows, run } = await flightWorld();
    town.restore({ phase: 'broadside', side: 'port' });
    const wind = flows.river('kitewick_crown_return_port')!;
    rpg!.flagEvent('boss_defeated:vane');
    run(2);
    expect(wind.active).toBe(false);
    run(0.6);
    expect(wind.active).toBe(true);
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

  it('takes the mail, salvage and song voyages to their own berths and returns the shop home', { timeout: WORLD_TEST_TIMEOUT }, async () => {
    const { player, run, town, sites, zone } = await flightWorld();
    const shop = sites.get('kitewick_boardwright')!;
    player.resetRide(shop.pos.clone().add(new Vector3(0, 0.06, 0)), Math.PI / 2);
    run(0.2);
    for (const voyage of ['mail', 'salvage', 'song'] as const) {
      expect(town.launch('passenger', 'high', voyage)).toBe(true);
      run(48, () => town.state.phase === 'berth');
      const destination = CREW_VOYAGES[voyage];
      expect(town.state.phase, voyage).toBe('berth');
      expect(town.node.position.distanceTo(destination.berth), voyage).toBeLessThan(0.5);
      expect(player.platform?.id, voyage).toBe(town.platform.id);
      expect(player.pos.distanceTo(shop.pos), voyage).toBeLessThan(0.55);
      expect(zone.ways.ways.find((w) => w.id === `kitewick_voyage_${voyage}:return`)?.open()).toBe(true);
      const saved = town.export();
      expect(saved.voyage).toBe(voyage);
      expect(town.sailHome()).toBe(true);
      run(40, () => town.state.phase === 'moored');
      expect(town.state.phase, voyage).toBe('moored');
      expect(player.platform?.id, voyage).toBe(town.platform.id);
      expect(player.pos.distanceTo(shop.pos), voyage).toBeLessThan(0.55);
    }
  });

  it.each(['mail', 'salvage', 'song'] as const)('boards Kitewick again after setting out at the %s berth', async (voyage) => {
    const { player, pad, rig, run, town, zone, flows, world } = await flightWorld();
    town.restore({ phase: 'berth', voyage });
    const { island } = CREW_VOYAGES[voyage];
    const id = `kitewick_voyage_${voyage}`;
    const leg = zone.ways.ways.find((w) => w.id === (voyage === 'song' ? `${id}:outbound` : id))!;
    const ashore = leg.to.pos;
    const lip = town.boardingPoint(new Vector3());
    player.resetRide(lip, Math.atan2(ashore.x - lip.x, ashore.z - lip.z));
    run(0.15);
    player.toggleBoard();
    pad.move.y = 1;
    pad.jump = true;
    run(DT);
    pad.jump = false;
    run(5, () => {
      rig.yaw = Math.atan2(ashore.x - player.pos.x, ashore.z - player.pos.z);
      return Math.hypot(player.pos.x - ashore.x, player.pos.z - ashore.z) < 5;
    });
    expect(Math.hypot(player.pos.x - ashore.x, player.pos.z - ashore.z), `shore ${ashore.toArray()}, rider ${player.pos.toArray()}`).toBeLessThan(6);
    pad.move.y = 0;
    player.toggleBoard();
    run(3);
    expect(player.grounded).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe(island);

    const wind = flows.river(`${id}:return`)!;
    const dir = wind.curve.getTangentAt(0);
    player.resetRide(wind.pts[0], Math.atan2(dir.x, dir.z));
    run(0.15);
    player.toggleBoard();
    pad.move.y = 1;
    run(0.35);
    pad.move.y = 0;
    const approaches: string[] = [];
    let frames = 0;
    run(10, () => {
      if (++frames % 30 === 0) approaches.push(`${(frames / 60).toFixed(1)}s ${player.currentRiver} ${player.pos.toArray().map((n) => n.toFixed(1)).join(',')}`);
      return player.platform === town.platform;
    });
    expect(player.platform?.id, approaches.join('\n')).toBe(town.platform.id);
  });
});

describe('First Orchard flight', () => {
  it('offers the ram real windfalls clear of the bridge lamp at different frame rates', async () => {
    const { zone, player, combat, sites, physics } = await flightWorld();
    const ram = sites.pos('westgate_duel')!;
    const tree = new AppleTree(zone);
    const foot = sites.pos('westgate_apple')!;
    const plate: Vector3[] = [];
    vi.spyOn(combat, 'setShoulderApple').mockImplementation(v => { if (v) plate.push(v.clone()); });
    player.pos.copy(sites.pos('orchard_shoulder_landing')!).add(new Vector3(1.8, 0, 0));
    for (const hz of [24, 30, 60, 90]) for (const offset of [[.9,.3],[.2,1.4],[-.3,-.5]]) {
      tree.reset();
      plate.length = 0;
      const pos = ram.clone().add(new Vector3(offset[0], 0, offset[1]));
      pos.y = physics.groundY(pos.x, pos.z, pos.y + 2, 5)!;
      tree.shake(pos);
      const e = combat.spawnOne('goat', pos, 1);
      e.fx.shoulderRest = 1;
      e.grounded = true;
      const view = { e } as Parameters<AppleTree['feed']>[0];
      for (let i = 0; i < 4 * hz && !plate.length; i++) {
        tree.update(1 / hz, player.pos);
        tree.feed(view, 1 / hz);
      }
      expect(plate, 'at ' + hz + ' Hz from ' + pos.toArray()).toHaveLength(1);
      expect(plate[0].distanceTo(pos)).toBeLessThan(4);
      expect(plate[0].x > foot.x - 4.7 || plate[0].z > foot.z + 7.5).toBe(true);
    }
  }, WORLD_TEST_TIMEOUT);

  // A fresh Warden walks up the centre of the road from Oda. The hint
  // sign sits several metres before the workshop take-off marker.
  it.each([30, 60])('clears the wheel from the road sign on both stories of the bridge at %s Hz', async hz => {
    const { player, pad, rig, run, zone, sites } = await flightWorld(1 / hz);
    rpg!.flagEvent('westgate_departed');
    const landing = sites.pos('orchard_shoulder_landing')!;
    for (const lane of ['orchard_overpass', 'orchard_underpass']) {
      player.resetRide(zone.start, zone.startYaw);
      rpg!.core.setFlag('opening_orchard_ride', 0);
      pad.move.y = 1;
      rig.pitch = -0.12;
      run(12, () => player.pos.x >= -191.2);
      expect(player.pos.x).toBeCloseTo(-191.1, 0);
      rig.pitch = lane === 'orchard_underpass' ? -0.66 : -0.12;
      player.toggleBoard();
      const seen = new Set<string>();
      let clearance = Infinity;
      run(4, () => {
        seen.add(player.currentRiver);
        if (Math.abs(player.pos.x + 175.4) < 2.4) clearance = Math.min(clearance, player.pos.z);
        if (player.pos.x > -171) pad.move.y = 0;
        return player.boardHold;
      });
      expect(clearance).toBeGreaterThan(2.8);
      expect(clearance).toBeLessThan(Infinity);
      expect(seen).toContain(lane);
      expect(player.boardHold).toBe(true);
      expect(player.pos.distanceTo(landing)).toBeLessThan(1.5);
    }
  }, WORLD_TEST_TIMEOUT);

  it.each([
    ['orchard_overpass', 30], ['orchard_overpass', 60], ['orchard_underpass', 30], ['orchard_underpass', 60],
  ] as const)('parks at the ram shoulder from %s at %s Hz, then restores the usual landing', async (lane, hz) => {
    const { player, run, pad, rig, zone, sites, physics } = await flightWorld(1 / hz);
    rpg!.flagEvent('westgate_departed');
    const landing = sites.pos('orchard_shoulder_landing')!;
    const takeoff = () => {
      player.resetRide(zone.orchardRun.start, zone.orchardRun.yaw);
      rig.pitch = lane === 'orchard_underpass' ? -0.65 : -0.12;
      run(0.15);
      player.toggleBoard();
      pad.move.y = 0.75;
      run(0.68);
      pad.move.y = 0;
    };
    takeoff();
    const seen = new Set<string>();
    const trace: string[] = [];
    let frames = 0;
    run(7, () => {
      seen.add(player.currentRiver);
      if (frames++ % (hz / 5) === 0) trace.push(`${player.pos.toArray().map(n => n.toFixed(1))}, ${player.currentRiver}, ${player.vel.y.toFixed(1)}`);
      return !!rpg!.flag('opening_orchard_ride') && player.boardHold;
    });
    expect(seen).toContain(lane);
    expect(seen, trace.join('\n')).toContain('orchard_shoulder');
    expect(player.boardHold, trace.join('\n')).toBe(true);
    expect(player.pos.distanceTo(landing), trace.join('\n')).toBeLessThan(1.45);
    expect(physics.feetSunk(player.pos)).toBe(false);
    expect(rpg!.flag('starter_ram')).toBe(0);
    run(0.8);
    expect(Math.hypot(player.vel.x, player.vel.z)).toBeLessThan(0.2);

    takeoff();
    seen.clear();
    run(8, () => {
      seen.add(player.currentRiver);
      return player.pos.x > -126;
    });
    expect(seen).toContain(lane);
    expect(seen).not.toContain('orchard_shoulder');
    expect(player.pos.x).toBeGreaterThan(-126);
  });

  it.each(['climb', 'boost', 'trial'] as const)('takes the full standard line when opting out by %s', async (choice) => {
    const { player, run, pad, rig, zone } = await flightWorld();
    rpg!.flagEvent('westgate_departed');
    if (choice === 'trial') zone.orchardRun.setOpeningArrival(false);
    player.resetRide(zone.orchardRun.start, zone.orchardRun.yaw);
    run(0.15);
    player.toggleBoard();
    pad.move.y = 0.75;
    run(2, () => player.pos.x > -174);
    rig.pitch = choice === 'climb' ? 0.43 : -0.12;
    pad.boost = choice === 'boost';
    run(DT);
    pad.boost = false;
    run(0.38);
    pad.move.y = 0;
    const seen = new Set<string>();
    run(8, () => {
      seen.add(player.currentRiver);
      return player.pos.x > -126;
    });
    expect(seen).toContain('orchard_overpass');
    expect(seen).not.toContain('orchard_shoulder');
    expect(player.pos.x).toBeGreaterThan(-126);
    expect(rpg!.flag('opening_orchard_ride')).toBe(choice === 'trial' ? 0 : 1);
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

it('reaches both Goatfell slivers directly after the arrival vent without being sent back', async () => {
  const { zone, sites, player, pad, rig, world, run } = await flightWorld();
  const way = zone.ways.ways.find((entry) => entry.id === 'vent:kitewick-goatfell')!;
  player.resetRide(way.from.pos.clone().add(new Vector3(0, 0.06, 0)), 0);
  run(0.18);
  expect(player.launched).toBe(true);
  run(5, () => player.grounded && !player.launched);
  expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('goatfell');

  for (const id of ['windglass_line_1', 'windglass_line_2']) {
    const target = sites.pos(id)!;
    pad.move.y = 0.67;
    let reached = false;
    run(5, () => {
      rig.yaw = Math.atan2(target.x - player.pos.x, target.z - player.pos.z);
      reached = Math.hypot(target.x - player.pos.x, target.z - player.pos.z) < 1.2;
      return reached || player.launched;
    });
    expect(player.launched, id).toBe(false);
    expect(reached, id).toBe(true);
  }
});

it.each([
  { id: 'low_road', island: 'sunken_belfry', time: 7 },
  { id: 'gale_road', island: 'storm_crown', time: 10 },
])('lands a real rider at the end of $id', async ({ id, island, time }) => {
  const { zone, flows, player, pad, run, world, physics } = await flightWorld();
  const river = flows.river(id)!;
  zone.setWind(id, true);
  const origin = river.curve.getPointAt(0);
  const facing = river.curve.getTangentAt(0);
  player.resetRide(origin, Math.atan2(facing.x, facing.z));
  player.toggleBoard();
  pad.move.y = 0.72;
  run(0.4);
  pad.move.y = 0;
  run(time);
  if (player.mode === 'board') player.toggleBoard();
  run(1.5);
  expect(player.grounded).toBe(true);
  expect(physics.isOpenGround(player.pos)).toBe(true);
  expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe(island);
}, WORLD_TEST_TIMEOUT);

it.each([30, 60])('lands the Tides wake after early and late departures from Heights Dock at %s Hz', async (hz) => {
  const { zone, flows, player, pad, run, world, physics, sites } = await flightWorld(1 / hz);
  const river = flows.river('tides_home_wake')!;
  const whale = sites.get('mossback')!.platform as MovingPlatform;
  const origin = river.curve.getPointAt(0);
  const end = river.pts.at(-1)!;
  const facing = river.curve.getTangentAt(0);
  const dock = swimPath(STOP_DOCK, new Vector3());
  for (const wait of [0, 29, 36, 43, 56, 63, 84]) {
    rpg!.reset(false);
    previewWake(zone, 'belfry');
    rpg!.flagEvent('mossback_called');
    rpg!.flagEvent('mossback_landed');
    rpg!.dev.give('chime_tides');
    player.resetRide(origin, Math.atan2(facing.x, facing.z));
    for (let i = 0; i < (6 + wait) * 4; i++) zone.update(.25);
    if (wait === 0) expect(whale.object.position.distanceTo(dock)).toBeLessThan(1.7);
    run(0.45);
    expect(player.grounded, `${wait}s wait`).toBe(true);
    expect(river.active).toBe(true);
    player.toggleBoard();
    let boarded = false;
    let embedded = false;
    let entered = false;
    const watch = () => {
      boarded ||= player.platform === whale;
      embedded ||= physics.embeddedSpot(player.pos);
      entered ||= player.currentRiver === river.id;
      return entered && player.currentRiver !== river.id && player.pos.distanceTo(end) < 7;
    };
    pad.move.y = .72;
    run(0.4, watch);
    pad.move.y = 0;
    run(21, watch);
    expect(entered && player.pos.distanceTo(end) < 7, `${wait}s wait`).toBe(true);
    if (player.mode === 'board') player.toggleBoard();
    run(1.5, () => { watch(); });
    expect(boarded, `${wait}s wait`).toBe(false);
    expect(embedded, `${wait}s wait`).toBe(false);
    expect(player.grounded, `${wait}s wait`).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('kitewick');
    if (wait === 0) expect(whale.object.position.x).toBeLessThan(75);
  }
}, WORLD_TEST_TIMEOUT);

it.each([30, 60])('holds the Gale Road or Meadow Rise through their junction at %s Hz', async (hz) => {
  const { zone, flows, player, pad, run, world, physics } = await flightWorld(1 / hz);
  zone.setWind('gale_road', true);
  const road = flows.river('gale_road')!;
  const rise = flows.river('meadow_rise')!;
  expect(rise.active).toBe(true);
  for (const [current, destination] of [[road, 'storm_crown'], [rise, 'shrine_gale']] as const) {
    const progress = current === road ? 0 : 0.78;
    const start = current.curve.getPointAt(progress);
    const facing = current.curve.getTangentAt(progress);
    if (current === road) {
      start.x -= 2.25;
      start.y = physics.groundY(start.x, start.z, start.y + 2, 6)! + 0.08;
    }
    player.resetRide(start, Math.atan2(facing.x, facing.z));
    player.toggleBoard();
    const seen = new Set<string>();
    const record = () => {
      if (player.currentRiver) seen.add(player.currentRiver);
    };
    pad.move.y = 0.75;
    run(0.39, record);
    pad.move.y = 0;
    run(14, () => {
      record();
      const floor = physics.groundY(player.pos.x, player.pos.z, player.pos.y + 0.12, 9);
      return floor !== null && world.islandAt(player.pos.x, player.pos.z, floor)?.def.id === destination;
    });
    expect(seen, player.pos.toArray().join(', ')).toContain(current.id);
    expect(seen).not.toContain(current === road ? rise.id : road.id);
    if (player.mode === 'board') player.toggleBoard();
    run(1.5);
    expect(player.grounded, `${current.id}: ${player.pos.toArray()}`).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe(destination);
  }
});

it.each([30, 60])('lands every Heights excursion in the faced direction at %s Hz', async (hz) => {
  const { flows, physics, player, pad, run, world } = await flightWorld(1 / hz);
  rpg!.reset(false);
  for (const [id, , destination] of HEIGHT_LEGS) {
    const river = flows.river(id)!;
    const mouth = river.pts[0];
    const face = river.curve.getTangentAt(0).setY(0).normalize();
    const start = mouth.clone().addScaledVector(face, -3.6);
    const ground = physics.groundY(start.x, start.z, mouth.y + 4, 10);
    expect(ground, id).not.toBeNull();
    start.y = ground! + .06;
    player.resetRide(start, Math.atan2(face.x, face.z));
    run(.12);
    player.toggleBoard();
    pad.move.y = .83;
    run(2.4, () => player.currentRiver === id);
    expect(player.currentRiver, id).toBe(id);
    pad.move.y = 0;
    const currents = new Set<string>();
    run(20, () => {
      if (player.currentRiver) currents.add(player.currentRiver);
      const floor = physics.groundY(player.pos.x, player.pos.z, player.pos.y + .15, 6);
      return !player.currentRiver && floor !== null && world.islandAt(player.pos.x, player.pos.z, floor)?.def.id === destination;
    });
    if (player.mode === 'board') player.toggleBoard();
    run(1.25);
    expect([...currents].filter((current) => current !== id), id).toEqual([]);
    expect(player.grounded, id).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id, id).toBe(destination);
  }
}, WORLD_TEST_TIMEOUT);

it.each([30, 60])('plays the Galespine strings on foot and on a moving board at %s Hz', async hz => {
  const { zone, sites, player, pad, rig, run } = await flightWorld(1 / hz);
  rpg!.reset(false);
  const { x, z, yaw } = HARP;
  const origin = zone.pt('galespine', x, z);
  const along = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const across = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const notes: number[] = [];
  const sound = vi.spyOn(audio, 'play').mockImplementation((name, opts) => {
    if (name === 'galespine_note' && opts?.pos && opts.pos.y < origin.y + 2.1) notes.push(Math.round(opts.power! * 8));
  });
  const approach = (u: number, v: number, heading: number) => {
    rig.yaw = heading;
    const at = zone.pt('galespine', x + u * along.x + v * across.x, z + u * along.z + v * across.z, .086);
    player.resetRide(at, heading);
    run(.35);
    notes.length = 0;
  };
  const ride = (axis: Vector3, end: number) => {
    const offset = new Vector3();
    const reached = () => offset.subVectors(player.pos, origin).dot(axis) * Math.sign(end) > Math.abs(end);
    player.toggleBoard();
    pad.move.y = .89;
    run(1.87, reached);
    pad.move.y = 0;
    expect(player.mode).toBe('board');
    expect(reached()).toBe(true);
  };
  try {
    for (const side of [-1, 1]) {
      for (const line of [-.831, 1.043]) {
        approach(-side * 5, line, yaw + side * Math.PI / 2);
        ride(along, side * 5.5);
        expect(notes.join('')).toBe(side === 1 ? '012345678' : '876543210');
      }
      approach(0, -side * 4, yaw + (side === 1 ? 0 : Math.PI));
      ride(across, side * 3.45);
      expect(notes).toEqual([4]);
    }
    const harp = sites.interactable('galespine_harp')!;
    for (let i = 0; i < 9; i++) {
      approach((i - 4) * .489, -.81, yaw);
      expect(harp.canUse!()).toBe(true);
      harp.onUse!();
      expect(notes).toEqual([i]);
    }
  } finally {
    sound.mockRestore();
  }
}, WORLD_TEST_TIMEOUT);

describe('Galespine Bellwings', () => {
  function spot(zone: Zone, u: number, v: number) {
    const { x, z, yaw } = HARP;
    return zone.pt('galespine', x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw), .086);
  }

  function fromHarp(session: Awaited<ReturnType<typeof flightWorld>>, side: number, v: number) {
    const { player, zone, pad, rig, run, flows } = session;
    const yaw = HARP.yaw + side * Math.PI / 2;
    player.resetRide(spot(zone, -side * 5.21, v), yaw);
    rig.yaw = yaw;
    pad.move.x = pad.move.y = 0;
    run(.35);
    const ray = flows.river(side > 0 ? 'galespine_ray_east' : 'galespine_ray_west')!;
    player.toggleBoard();
    pad.move.y = .89;
    run(2, () => player.currentRiver === ray.id);
    expect(player.currentRiver, ray.id).toBe(ray.id);
    return ray;
  }

  it.each([30, 60])('takes both strokes back to the meadow on both boards at %s Hz', async hz => {
    const session = await flightWorld(1 / hz);
    const { physics, zone, player, pad, run } = session;
    const notes: number[] = [];
    const origin = zone.pt('galespine', HARP.x, HARP.z);
    const sound = vi.spyOn(audio, 'play').mockImplementation((name, opts) => {
      if (name === 'galespine_note' && opts?.pos && opts.pos.y < origin.y + 2.1) notes.push(Math.round(opts.power! * 8));
    });
    try {
      for (const side of [-1, 1]) {
        for (const board of ['board_plank', 'board_swift']) {
          for (const forward of [false, true]) {
            rpg!.reset(false);
            rpg!.dev.setLevel(11);
            rpg!.dev.give(board);
            expect(rpg!.equip(board).ok).toBe(true);
            notes.length = 0;
            const ray = fromHarp(session, side, board === 'board_plank' ? -.831 : 1.043);
            const label = `${ray.id} on ${board}, ${forward ? 'forward' : 'neutral'}`;
            if (!forward) pad.move.y = 0;
            let peak = player.pos.y;
            let frames = 0;
            run(14, () => {
              peak = Math.max(peak, player.pos.y);
              frames++;
              return player.currentRiver !== ray.id;
            });
            expect(frames / hz, label).toBeGreaterThan(10);
            expect(frames / hz, label).toBeLessThan(13);
            expect(peak, label).toBeGreaterThan(453);
            expect(peak, label).toBeLessThan(458);
            run(forward ? 1 : .25);
            expect(zone.ways.placeOf(player.pos), label).toBe('galespine');
            expect(player.mode, label).toBe('board');
            expect(player.boardHold, label).toBe(!forward);
            const surface = physics.groundY(player.pos.x, player.pos.z, player.pos.y + 1, 5);
            expect(surface, label).not.toBeNull();
            expect(player.pos.y - surface!, label).toBeLessThan(forward ? 2.4 : 1.25);
            if (!forward) {
              const settled = player.pos.clone();
              run(5);
              expect(player.pos.distanceTo(settled), label).toBeLessThan(.08);
              expect(player.boardHold, label).toBe(true);
              pad.move.y = .38;
              run(.28);
              expect(player.pos.distanceTo(settled), label).toBeGreaterThan(.2);
              expect(player.boardHold, label).toBe(false);
            }
            expect(notes.join(''), label).toBe(side < 0 ? '876543210' : '012345678');
            expect(ray.active).toBe(false);
          }
        }
      }
    } finally {
      sound.mockRestore();
    }
  }, WORLD_TEST_TIMEOUT);

  it.each([30, 60])('respects an intentional brake or sideways carve at %s Hz', async hz => {
    const session = await flightWorld(1 / hz);
    const { player, flows, pad, rig, run } = session;
    for (const side of [1, -1]) {
      rpg!.reset(false);
      const ray = fromHarp(session, side, 1.043);
      pad.move.y = 0;
      run(2.4);
      expect(player.currentRiver).toBe(ray.id);
      if (side === 1) {
        pad.move.y = -1;
      } else {
        rig.yaw = player.yaw;
        const flow = flows.sample(player.pos, { strength: 0, vel: new Vector3(), kind: null, id: '', center: new Vector3() }, ray.id);
        const outward = player.pos.clone().sub(flow.center);
        pad.move.x = outward.dot(new Vector3(-Math.cos(rig.yaw), 0, Math.sin(rig.yaw))) < 0 ? -1 : 1;
      }
      run(.33);
      expect(player.currentRiver).not.toBe(ray.id);
      expect(ray.active).toBe(false);
      pad.move.x = pad.move.y = 0;
      run(.8);
      expect(player.currentRiver).not.toBe(ray.id);
    }
  }, WORLD_TEST_TIMEOUT);

  it('requires nine real plucks, waits for an aligned board and releases on death', async () => {
    const { zone, world, physics, sites, combat, player, flows, pad, rig, run } = await flightWorld();
    rpg!.reset(false);
    let interact = false;
    const director = createDirector({ rpg: rpg!, combat, sites, player, world: physics, ways: zone.ways,
      islands: world.byId, input: { pressed: () => interact } }, { storage: memoryStorage(), ambient: [], happenings: false });
    const ray = flows.river('galespine_ray_east')!;
    const stage = (u: number, heading = 1) => {
      rig.yaw = HARP.yaw + heading * Math.PI / 2;
      pad.move.x = pad.move.y = 0;
      player.resetRide(spot(zone, u, 1.043), rig.yaw);
      run(.31, () => { director.update(DT); });
    };
    const pluck = (i: number) => {
      stage((i - 4) * .489);
      expect(director.prompt?.id).toBe('galespine_harp');
      interact = true;
      run(DT, () => { director.update(DT); });
      interact = false;
    };
    try {
      for (let i = 0; i < 8; i++) pluck(i);
      stage(3.55);
      player.toggleBoard();
      pad.move.y = .86;
      run(.55);
      expect(player.currentRiver).not.toBe(ray.id);
      expect(ray.active).toBe(false);

      pluck(8);
      stage(3.55);
      pad.move.y = .92;
      run(.42);
      expect(player.mode).toBe('foot');
      expect(ray.active).toBe(false);
      stage(7.65, -1);
      player.toggleBoard();
      pad.move.y = .86;
      run(.48);
      expect(player.currentRiver).not.toBe(ray.id);
      expect(ray.active).toBe(false);

      stage(1.6);
      run(15);
      pluck(8);
      player.toggleBoard();
      pad.move.y = .86;
      run(1.2);
      expect(player.currentRiver).not.toBe(ray.id);
      for (let i = 0; i < 9; i++) pluck(i);
      player.toggleBoard();
      pad.move.y = .86;
      run(2, () => player.currentRiver === ray.id);
      expect(player.currentRiver).toBe(ray.id);
      player.die();
      run(.2);
      expect(ray.active).toBe(false);
      expect(player.currentRiver).not.toBe(ray.id);
    } finally {
      director.dispose();
    }
  }, WORLD_TEST_TIMEOUT);
});

it('walks into the Aerie egg basket, steps onto the high nest and rides the waiting basket down', async () => {
  const { zone, sites, player, rig, pad, run } = await flightWorld(1 / 30);
  const floor = sites.get('aerie_haul')!;
  const prompt = sites.interactable('aerie_haul')!;
  const base = zone.pt('aerie', 0, 0);
  const walk = (x: number) => {
    const sign = Math.sign(base.x + x - player.pos.x);
    rig.yaw = sign * Math.PI / 2;
    pad.move.y = .39;
    run(2, () => (player.pos.x - base.x - x) * sign >= 0);
    pad.move.y = 0;
    run(.3);
    expect(player.grounded).toBe(true);
    expect(Math.abs(player.pos.x - base.x - x)).toBeLessThan(.28);
  };
  const ride = (verb: string) => {
    expect(prompt.verb).toBe(verb);
    expect(prompt.canUse!()).toBe(true);
    prompt.onUse!();
    expect(prompt.canUse!()).toBe(false);
    let unsupported = 0;
    run(4.25, () => { if (player.platform !== floor.platform) unsupported++; });
    expect(unsupported).toBe(0);
    expect(prompt.canUse!()).toBe(true);
    expect(Math.abs(player.pos.y - floor.pos.y)).toBeLessThan(.05);
  };
  for (const offset of [-.465, .465]) {
    player.resetRide(zone.pt('aerie', 10.57, -2.31 + offset, .07), -Math.PI / 2);
    run(.4);
    expect(prompt.canUse!()).toBe(false);
    walk(5.93);
    ride('Ride up');
    walk(2.941);
    expect(player.platform).toBeFalsy();
    expect(player.pos.y - base.y).toBeGreaterThan(11);
    run(5);
    walk(5.401);
    ride('Ride down');
    expect(player.pos.y - base.y).toBeLessThan(1.4);
    walk(8.75);
    expect(player.platform).toBeFalsy();
  }
}, WORLD_TEST_TIMEOUT);

it('walks the low shoulder of the fishers’ pier at partial stick and boards the Low Road', async () => {
  const { zone, player, pad, rig, run, physics } = await flightWorld();
  const cove = zone.isl('fisher_cove').def;
  const edge = zone.rim(cove.id, cove.x + 300, cove.z + 60, .9);
  const yaw = Math.atan2(300, 60);
  const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const start = edge.clone().addScaledVector(forward, -9.5).addScaledVector(right, .95);
  start.y = physics.groundY(start.x, start.z, 129, 12)! + .064;
  player.resetRide(start, yaw);
  rig.yaw = yaw;
  run(.16);
  pad.move.y = .46;
  const gate = edge.clone().addScaledVector(forward, .5);
  run(4.5, () => player.pos.clone().sub(gate).dot(forward) >= 0);
  expect(player.grounded).toBe(true);
  expect(player.pos.clone().sub(gate).dot(forward)).toBeGreaterThanOrEqual(0);
  player.toggleBoard();
  run(1.5, () => player.currentRiver === 'low_road');
  expect(player.currentRiver).toBe('low_road');
});

it('catches the last stretch of the Low Road from above and lands at the Belfry', async () => {
  const { flows, player, pad, run, world, physics } = await flightWorld();
  const road = flows.river('low_road')!;
  const late = road.curve.getPointAt(0.76).add(new Vector3(0, 8.5, 0));
  const facing = road.curve.getTangentAt(0.76);
  player.resetRide(late, Math.atan2(facing.x, facing.z));
  player.toggleBoard();
  pad.move.y = 0.45;
  run(3.5, () => player.currentRiver === 'low_road');
  expect(player.currentRiver, player.pos.toArray().join(', ')).toBe('low_road');
  pad.move.y = 0;
  run(5);
  if (player.mode === 'board') player.toggleBoard();
  run(1.5);
  expect(player.grounded).toBe(true);
  expect(physics.isOpenGround(player.pos)).toBe(true);
  expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('sunken_belfry');
});

it('takes the Gale Road from the shrine approach while facing across the wind', async () => {
  const { zone, physics, player, pad, run, world } = await flightWorld();
  zone.setWind('gale_road', true);
  const start = new Vector3(-57.9, 397, -66);
  start.y = physics.groundY(start.x, start.z, start.y, 5)! + .05;
  player.resetRide(start, Math.PI / 2);
  pad.move.y = 1;
  run(.75, () => player.pos.x > -54.9);
  player.toggleBoard();
  pad.move.y = 0;
  run(2.2, () => player.currentRiver === 'gale_road' && player.pos.y > 408);
  expect(player.currentRiver).toBe('gale_road');
  expect(player.pos.y).toBeGreaterThan(408);
  run(13, () => player.grounded && world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id === 'storm_crown');
  expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('storm_crown');
});

it('lands below the Low Road and rides the lower net’s recovery vent to the Belfry', async () => {
  const { rig, sites, player, pad, run, world, physics } = await flightWorld();
  const net = sites.pos('belfry_west_net')!;
  const vent = sites.pos('belfry_west_net_vent')!;
  const marks = rpg!.marks;
  const miss = net.clone().add(new Vector3(0, 8, 0));
  player.resetRide(miss, -Math.PI / 2);
  player.placeUnchecked(miss);
  player.vel.y = -8;
  let caught = false;
  expect(physics.groundY(net.x, net.z, net.y + 1, 3)).toBeCloseTo(net.y);
  run(3.5, () => {
    caught ||= player.currentRiver === 'low_road';
    return player.grounded;
  });
  expect(player.grounded, player.pos.toArray().join(', ')).toBe(true);
  expect(caught).toBe(false);
  expect(player.pos.distanceTo(net)).toBeLessThan(1.2);
  if (player.mode === 'board') player.toggleBoard();
  rig.yaw = Math.atan2(vent.x - player.pos.x, vent.z - player.pos.z);
  pad.move.y = 0.6;
  run(2, () => player.launched);
  expect(player.launched).toBe(true);
  pad.move.y = 0;
  const embedded: string[] = [];
  run(4, () => {
    if (player.launched && physics.embeddedSpot(player.pos) && embedded.length < 4) embedded.push(player.pos.toArray().join(', '));
    return player.grounded;
  });
  expect(embedded).toEqual([]);
  expect(player.grounded).toBe(true);
  expect(physics.isOpenGround(player.pos)).toBe(true);
  expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe('sunken_belfry');
  expect(rpg!.marks).toBe(marks);
});

it('travels the lower isles and returns to Fisher’s Cove before the Great Updraft opens', async () => {
  const { flows, physics, player, pad, run, world, zone } = await flightWorld();
  rpg!.reset(false);
  const ways = zone.ways.ways.filter((way) => way.id.startsWith('deep_'));
  const circuit = ['fisher_cove', 'driftwood', 'mushroom_terraces', 'lowmere', 'smugglers_hollow', 'rootfall', 'fisher_cove'];
  expect(flows.updraft('great_updraft')?.active).toBe(false);
  expect(ways.map((way) => way.from.place)).toEqual(circuit.slice(0, -1));
  expect(ways.map((way) => way.to.place)).toEqual(circuit.slice(1));
  for (const way of ways) {
    const river = flows.river(way.id);
    const from = way.from.pos;
    const bearing = (river?.curve.getTangentAt(0) ?? way.to.pos.clone().sub(from)).setY(0).normalize();
    const yaw = Math.atan2(bearing.x, bearing.z);
    const start = from.clone().addScaledVector(bearing, -3.6);
    const surface = physics.groundY(start.x, start.z, from.y + 4, 10);
    expect(surface, way.id).not.toBeNull();
    start.y = surface! + .06;
    player.resetRide(start, yaw);
    run(.12);
    if (river) player.toggleBoard();
    const riding = () => river ? player.currentRiver === way.id : player.launched;
    pad.move.y = river ? .83 : .62;
    run(2.4, riding);
    expect(riding(), way.id).toBe(true);
    pad.move.y = 0;
    let embedded = false;
    run(22, () => {
      embedded ||= physics.embeddedSpot(player.pos);
      if (player.currentRiver || player.launched) return false;
      const floor = physics.groundY(player.pos.x, player.pos.z, player.pos.y + .15, 6);
      return floor !== null && world.islandAt(player.pos.x, player.pos.z, floor)?.def.id === way.to.place;
    });
    if (player.mode === 'board') player.toggleBoard();
    run(.8);
    expect(embedded, way.id).toBe(false);
    expect(player.grounded, way.id).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id, way.id).toBe(way.to.place);
  }
});

it.each([30, 60])('walks from Mossback’s lower tail to Suli with a real meadow landing at %i Hz', async (hz) => {
  const dt = 1 / hz;
  const { world, physics, zone, sites, combat, player, pad, rig, run } = await flightWorld(dt);
  const director = createDirector({
    rpg: rpg!, combat, player, sites, islands: world.byId, world: physics, ways: zone.ways,
    input: { pressed: () => false },
  }, { storage: memoryStorage(), ambient: [], happenings: false });
  try {
    for (const id of MAIN_QUEST_IDS.slice(0, 6)) rpg!.dev.completeQuest(id);
    rpg!.flagEvent('mossback_called');
    const mossback = sites.get('mossback')!;
    const deck = mossback.anchor!;
    player.resetRide(zone.start, 0);
    run(38);
    const tail = deck.localToWorld(new Vector3(1.4, -9.98, -65.55));
    player.resetRide(tail, deck.rotation.y);
    run(0.25, () => { director.update(dt); });
    expect(player.platform).toBe(mossback.platform);
    expect(rpg!.flag('mossback_landed')).toBe(0);
    expect(director.waypoint?.label).toBe('Walk up Mossback’s tail gangway');

    let usedGangway = false;
    run(30, () => {
      director.update(dt);
      if (director.prompt?.id === 'suli') return true;
      const marker = director.waypoint;
      if (!marker) return;
      const dx = marker.pos.x - player.pos.x, dz = marker.pos.z - player.pos.z;
      rig.yaw = Math.atan2(dx, dz);
      pad.move.y = Math.min(0.8, Math.hypot(dx, dz));
      const place = deck.worldToLocal(player.pos.clone());
      if (place.z > -34 && place.z < -31 && place.y > -4.6 && player.platform === mossback.platform) usedGangway = true;
    });
    const place = deck.worldToLocal(player.pos.clone());
    expect(usedGangway, place.toArray().join(', ')).toBe(true);
    expect(rpg!.flag('mossback_landed')).toBeGreaterThan(0);
    expect(director.prompt?.id, place.toArray().join(', ')).toBe('suli');
  } finally {
    director.dispose();
  }
}, WORLD_TEST_TIMEOUT);

it('leaves the Great Updraft, parks a neutral board on Mossback and lets the rider steer away', async () => {
  const { rig, player, pad, run, zone, sites, flows } = await flightWorld();
  const { x, z } = GREAT_UPDRAFT;
  const beckon = sites.get('mossback')!;
  player.resetRide(zone.start, 0);
  rpg!.core.unlock('great_updraft');
  rpg!.flagEvent('mossback_called');
  run(38);
  const lip = zone.pt('sunken_belfry', -6.75, -4, 0.1);
  expect(Math.hypot(lip.x - x, lip.z - z)).toBeLessThan(GREAT_UPDRAFT.r);
  player.resetRide(lip, 0);
  player.toggleBoard();
  run(16, () => player.pos.y > 367);
  expect(player.pos.y).toBeGreaterThan(366);
  const handoff = flows.river('great_updraft')!;
  expect(handoff.active).toBe(true);
  const mouth = handoff.pts[0];
  rig.yaw = Math.atan2(mouth.x - player.pos.x, mouth.z - player.pos.z);
  pad.move.y = 1;
  const current = { strength: 0, vel: new Vector3(), kind: null, id: '', center: new Vector3() };
  run(3.2, () => {
    rig.yaw = Math.atan2(mouth.x - player.pos.x, mouth.z - player.pos.z);
    return flows.sample(player.pos, current).kind === 'river' && current.id === 'great_updraft';
  });
  expect(current.kind, player.pos.toArray().join(', ')).toBe('river');
  pad.move.y = 0;
  run(6, () => player.platform === beckon.platform);
  expect(player.platform?.id).toBe('mossback');
  expect(rpg?.flag('mossback_landed')).toBeGreaterThan(0);
  run(1.1);
  expect(player.boardHold).toBe(true);
  const spot = beckon.anchor!.worldToLocal(player.pos.clone());
  run(12);
  expect(player.platform).toBe(beckon.platform);
  expect(beckon.anchor!.worldToLocal(player.pos.clone()).distanceTo(spot)).toBeLessThan(1.2);

  pad.move.y = 0.65;
  run(0.2);
  expect(player.boardHold).toBe(false);
  expect(player.mode).toBe('board');
  pad.move.y = 0;
  run(0.3);
  expect(player.boardHold).toBe(false);
}, WORLD_TEST_TIMEOUT);

describe('wind roads', () => {
  it.each([30, 60])('takes the first road from the pennant with one interact at %i Hz', async (hz) => {
    const dt = 1 / hz;
    const { physics, world, zone, sites, combat, player, rig, run } = await flightWorld(dt);
    const roads = zone.windRoads;
    const road = roads.definitions.get('practice')!;
    const pennant = sites.interactable(road.pennant)!;
    const tangent = road.lanes[0].curve.getTangent(0);
    const yaw = Math.atan2(tangent.x, tangent.z);
    rpg!.core.unlock('board');
    rpg!.core.unlock('threaded_line');
    let interact = false;
    const director = createDirector({
      rpg: rpg!, combat, player, sites, islands: world.byId, world: physics, ways: zone.ways,
      input: { pressed: (action) => action === 'interact' && interact },
    }, { storage: memoryStorage(), ambient: [], happenings: false });
    let completed = 0;
    try {
      const starts = [road.start.clone()];
      for (let i = 0; i < 12; i++) {
        const direction = yaw + (i / 12) * Math.PI * 2;
        starts.push(road.start.clone().add(new Vector3(Math.sin(direction), 0, Math.cos(direction)).multiplyScalar(pennant.radius - 0.05)));
      }
      for (const point of starts) {
        const floor = physics.groundY(point.x, point.z, point.y + 2.4, 7);
        if (floor === null) continue;
        point.y = floor + 0.035;
        player.resetRide(point, yaw + Math.PI);
        rig.yaw = yaw + Math.PI;
        run(0.12);
        const at = player.pos.toArray().map(n => n.toFixed(2)).join(', ');
        const distance = Math.hypot(player.pos.x - pennant.pos.x, player.pos.z - pennant.pos.z);
        if (distance > pennant.radius || Math.abs(player.pos.y - pennant.pos.y) > 2.5) continue;
        director.update(dt);
        expect(director.prompt?.id, at).toBe(pennant.id);
        const serial = Math.max(0, ...roads.rides.map(ride => ride.serial));
        const oldRoad = roads.get(road.id);
        interact = true;
        director.update(dt);
        interact = false;
        expect(player.mode, at).toBe('board');
        expect(roads.active?.started, at).toBe(true);
        run(19, () => roads.rides.some(ride => ride.serial > serial && ride.arrived));
        expect(roads.get(road.id), at).toBeDefined();
        expect(roads.get(road.id), at).not.toBe(oldRoad);
        expect(roads.rides.some(ride => ride.serial > serial && ride.arrived), at).toBe(true);
        expect(rpg!.flag('first_road_drawn'), at).toBe(1);
        expect(rpg!.flag('first_road_passenger'), at).toBe(1);
        run(3);
        const surface = physics.groundY(player.pos.x, player.pos.z, player.pos.y + 0.4, 2.5);
        expect(surface, `landing from ${at} at ${player.pos.toArray()}`).not.toBeNull();
        expect(world.islandAt(player.pos.x, player.pos.z, surface!)?.def.id, at).toBe(road.to);
        completed++;
      }
      expect(completed).toBeGreaterThanOrEqual(7);
    } finally { director.dispose(); }
  }, WORLD_TEST_TIMEOUT);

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
  }, WORLD_TEST_TIMEOUT);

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
  }, WORLD_TEST_TIMEOUT);
});

it.each([30,60])('the three low pipes at Echo lift a missed crossing out from under the rim at %s Hz',async hz=>{
  const { player, physics, world, run, town, rig }=await flightWorld(1/hz);
  town.restore({phase:'berth',variant:'handoff'});
  const marks=[
    [-96.3,411.3,76.3],[-90.62,415.15,68.19],[-86.39,410.99,72.06],[-76.1,411,62.3],[-77.8,413.6,64.5],
    [-75.467,408.97,68.358],
  ];
  for(const [x,y,z] of marks){
    const start=new Vector3(x,y,z);
    rig.yaw=.7;
    player.resetRide(start,.7);
    if(x===-90.62)player.toggleBoard();
    player.vel.y=-9;
    let caught=false,crest=-Infinity;
    const hits:string[]=[];
    run(3.33,()=>{
      if(!player.launched)return;
      caught=true;
      crest=Math.max(crest,player.pos.y);
      if(physics.embedded(player.pos))hits.push(player.pos.toArray().map(a=>a.toFixed(1)).join('/'));
    });
    const where=`${start.toArray()} → ${player.pos.toArray()}`;
    expect(caught,where).toBe(true);
    expect(hits,where).toEqual([]);
    expect(crest,where).toBeGreaterThan(422);
    expect(world.islandAt(player.pos.x,player.pos.z,player.pos.y)?.def.id,where).toBe('shrine_echo');
  }
},WORLD_TEST_TIMEOUT);
