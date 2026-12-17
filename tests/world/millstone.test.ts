import { PerspectiveCamera, Vector3 } from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { ReachTravel } from '../../src/game/director/reachTravel';
import { MillerJourney } from '../../src/world/mill/miller';
import { createCombat } from '../../src/game/combat';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { CameraRig } from '../../src/player/camera';
import { EYE, Player } from '../../src/player/player';
import type { Engine } from '../../src/render/engine';
import { MILLSTONE_RACE } from '../../src/world/millstoneJob';
import { MILLSTONE_OUTBOUND, MILLSTONE_RECOVERY, MILLSTONE_RETURN } from '../../src/world/millstoneRoutes';
import type { ZoneCtx } from '../../src/world/zone';
import { buildRealWorld } from './harness';

let rpg: Rpg | undefined;
afterEach(() => { rpg?.dispose(); rpg = undefined; });

async function fixture(hz: number) {
  const built = await buildRealWorld();
  const { physics, flows, sites, zone } = built;
  const storage = memoryStorage();
  const kit = rpg = createRpg({ storage, autoload: false });
  const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: hz === 30 ? 'touch' : 'keyboard', pressed: () => false, held: () => false };
  const view = {
    camera: new PerspectiveCamera(60, hz === 30 ? 402 / 874 : 1440 / 900, 0.25, 6000),
    baseFov: 60,
    applyFov() { this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix(); },
  };
  const rig = new CameraRig(view as Engine, physics);
  const player = new Player(physics, pad as unknown as Input, rig, kit);
  player.flow = flows;
  const combat = createCombat({ world: physics, player, stats: () => kit.combatStats() });
  player.combat = combat;
  zone.bind({ player, combat, rpg: kit, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  kit.core.unlock('threaded_line');
  const roads = zone.windRoads;
  const travel = new ReachTravel(kit, sites, physics, roads);
  const miller = new MillerJourney(zone, travel);
  const run = (seconds: number, each?: (time: number) => boolean | void) => {
    const dt = 1 / hz;
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      physics.step(dt);
      player.update(dt);
      sites.update();
      travel.update(dt);
      combat.update(dt);
      kit.update(dt);
      zone.update(dt);
      rig.mode = player.mode === 'board' ? 'board' : 'follow';
      rig.update(dt, { pos: player.pos, vel: player.vel, yaw: player.yaw, eye: EYE, riverBend: player.riverBend }, Math.hypot(pad.move.x, pad.move.y));
      if (each?.((i + 1) * dt)) break;
    }
  };
  return { ...built, kit, player, pad, rig, roads, run, miller, travel };
}

describe('the Millstone round trip', () => {
  it.each([30, 60])('draws both traced lines at %i Hz with the Deep Carve board', async (hz) => {
    const { kit, player, pad, physics, roads, run, sites, world, miller, travel } = await fixture(hz);
    const ride = (id: string, cargo: 'post' | 'freight', racing = false) => {
      const leg = roads.definitions.get(id)!;
      const reverse = id === MILLSTONE_RETURN;
      player.resetRide(racing ? MILLSTONE_RACE : leg.start, reverse ? Math.PI : -.2);
      if (racing) {
        const race = sites.interactable('millstone_race')!;
        expect(race.canUse?.()).toBe(true);
        race.onUse?.();
      } else expect(roads.millstone.turn(id)).toBe(true);
      player.toggleBoard();
      player.boardHold = true;
      pad.move.y = 1;
      const samples: unknown[] = [];
      run(10, (time) => {
        if (cargo === 'post' && time > .26 && time < 1.63) {
          // Overshooting a floating 58 px stick by 20 px, then pulling
          // diagonally, yields 55:35 from its new centre.
          const extended = hz === 30 && reverse;
          pad.move.x = (reverse ? -1 : 1) * (extended ? 55 / Math.hypot(55, 35) : .7);
          pad.move.y = extended ? 35 / Math.hypot(55, 35) : .7;
        } else {
          pad.move.x = 0;
          pad.move.y = 0;
        }
        if (Math.round(time * hz) % 12 === 0) samples.push([time, player.pos.toArray(), player.currentRiver, roads.active?.progress]);
        return !roads.active;
      });
      expect(roads.active, JSON.stringify(samples)).toBeNull();
      expect(roads.get(id)?.cargo, JSON.stringify(samples)).toBe(cargo);
      expect(roads.get(id)?.mode).toBe('trace');
      expect(player.pos.distanceTo(leg.end)).toBeLessThan(5.6);
      expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe(leg.to);
      pad.move.x = pad.move.y = 0;
      run(1.2, () => physics.isOpenGround(player.pos));
      expect(physics.isOpenGround(player.pos), `${id} ${cargo} coasted to ${player.pos.toArray()}`).toBe(true);
      pad.move.y = -1;
      run(2, () => Math.hypot(player.vel.x, player.vel.z) < 0.6 && physics.isOpenGround(player.pos));
      pad.move.x = pad.move.y = 0;
      const stopped = player.pos.clone();
      run(0.75);
      expect(player.pos.distanceTo(stopped), `${id} ${cargo}: ${stopped.toArray()} → ${player.pos.toArray()}`).toBeLessThan(1);
      if (!reverse && !racing) {
        run(2.6);
        const basket = roads.millstone.state.carrier!;
        expect(miller.aboard(basket)).toBe(true);
        const pose = travel.pose('dell')!;
        expect(pose.canTalk).toBe(false);
        expect(pose.pos.distanceTo(miller.hull)).toBeLessThan(.62);
        expect(sites.interactable('dell')!.pos.equals(pose.pos)).toBe(true);
        run(7.4);
      } else run(10);
    };
    expect(roads.millstone.canTurn(MILLSTONE_RETURN)).toBe(false);
    ride(MILLSTONE_OUTBOUND, 'freight');
    expect(roads.millstone.state.freightArrived).toBe(true);
    const town = sites.interactable('millstone_receipt')!;
    expect(town.canUse?.()).toBe(true);
    expect(sites.interactable('dell')!.pos.distanceTo(town.pos)).toBeLessThan(3);
    expect(travel.pose('dell')?.canTalk).toBe(true);
    town.onUse?.();
    expect(town.canUse?.()).toBe(false);
    ride(MILLSTONE_RETURN, 'post');
    expect(roads.millstone.state.postReturned).toBe(true);
    const farm = sites.interactable('millstone_home_receipt')!;
    farm.onUse?.();
    const cache = sites.interactable('millstone_high_cache')!;
    expect(cache.canUse?.()).toBe(true);
    cache.onUse?.();
    expect(roads.millstone.state.cacheOpened).toBe(true);
    expect(roads.send(MILLSTONE_RETURN, 'freight')).toBeNull();
    expect(roads.sendFreight(MILLSTONE_RETURN)?.kind).toBe('freight');
    run(10);
    expect(roads.millstone.state.freightReturned).toBe(true);
    ride(MILLSTONE_OUTBOUND, 'post', true);
    expect(roads.millstone.state.race).toBe('won');
    expect(roads.millstone.state.raceBest).toBeGreaterThan(0);
    expect(roads.millstone.state.postArrived).toBe(true);
    ride(MILLSTONE_RETURN, 'freight');
    expect(roads.millstone.state.return).toBe('freight');
    const save = roads.export();
    const playerSave = kit.savePayload();
    const marks = kit.marks;
    kit.core.setFlag('millstone_cache_opened', 0);
    expect(kit.load(playerSave)).toBe(true);
    roads.restore(save);
    expect(roads.export()).toEqual(save);
    expect(roads.millstone.state.race).toBeNull();
    expect(roads.millstone.state.raceBest).toBeGreaterThan(0);
    expect(roads.millstone.state.cacheOpened).toBe(true);
    expect(kit.flag('millstone:return:post:signed')).toBe(1);
    cache.onUse?.();
    expect(kit.marks).toBe(marks);
  }, 20000);

  it.each(['millstone', 'kitewick'] as const)('catches a slack rider and walks onto the gust back to %s', async (place) => {
    const { player, pad, rig, run, world, zone } = await fixture(60);
    const { floor } = MILLSTONE_RECOVERY;
    player.placeUnchecked(floor.clone().add(new Vector3(1.5, 6, 0)));
    run(2);
    expect(player.grounded, player.pos.toArray().join(', ')).toBe(true);
    expect(player.pos.y).toBeCloseTo(floor.y, 1);
    const mouth = zone.ways.ways.find((way) => way.id === `millstone_recovery:${place}`)!.from.pos;
    rig.yaw = Math.atan2(mouth.x - player.pos.x, mouth.z - player.pos.z);
    pad.move.y = 1;
    run(2.2, () => player.launched);
    expect(player.launched).toBe(true);
    pad.move.y = 0;
    run(4.2);
    expect(player.grounded).toBe(true);
    expect(world.islandAt(player.pos.x, player.pos.z, player.pos.y)?.def.id).toBe(place);
  });
});
