import { beforeAll, expect, it } from 'vitest';
import { Vector3, type Mesh } from 'three';
import type { Input } from '../../src/core/input';
import type { MovingPlatform } from '../../src/core/physics';
import { createCombat } from '../../src/game/combat';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import { gullPath } from '../../src/world/layout';
import { buildRealWorld, type BuiltWorld } from './harness';

const dt = 1 / 60;
let world: BuiltWorld;
beforeAll(async () => { world = await buildRealWorld(); }, 30_000);

function rider() {
  const { physics } = world;
  const rpg = createRpg({ storage: memoryStorage(), autoload: false });
  const pad = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'kbm', pressed: () => false, held: () => false };
  const rig = {
    yaw: 0, pitch: 0, ads: 0, adsTarget: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  return { player, rpg };
}

it('rides from the hold to the upper gallery in the moving frame, including both rendezvous', () => {
  const { physics, sites, zone } = world;
  const ship = sites.get('cinder_gull')!.platform as MovingPlatform;
  const hull = ship.object;
  const origin = hull.position.clone(), turn = hull.quaternion.clone();
  const { player, rpg } = rider();
  const local = new Vector3(), ahead = new Vector3();
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats() });
  zone.bind({ player, rpg, combat, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  rpg.flagEvent('gull_louvers');
  rpg.flagEvent('boss_defeated:grask');
  zone.onUnlock('cinder_gull');
  const vent = sites.interactable('gull_vent')!;
  try {
    for (const [turns, travel, offset] of [[0.28, 1 / 300, 0], [0.411, 0.045, 0], [0.5, 0, 0], [0.5, 0, -94]]) {
      const step = (i: number) => {
        const u = turns + i * dt * travel;
        gullPath(u, hull.position);
        gullPath(u + 0.004, ahead).sub(hull.position);
        hull.rotation.y = Math.atan2(ahead.x, ahead.z);
        hull.position.x += offset + Math.sin(i * 0.011);
        hull.position.y += 0.5 * Math.sin(i * 0.017);
        hull.position.z += offset ? -22 : 0;
        ship.sync(dt, i > 0);
        physics.step(dt);
      };
      step(0);
      sites.update();
      const target = sites.get('gull_vent_gallery')!.local!;
      player.resetRide(vent.pos, hull.rotation.y);
      expect(vent.canUse?.()).toBe(true);
      vent.onUse?.();
      expect(player.launched).toBe(true);
      expect(vent.canUse?.()).toBe(false);
      vent.onUse?.();
      for (let i = 1; i < 124; i++) {
        step(i);
        player.update(dt);
        hull.worldToLocal(local.copy(player.pos));
        if (i < 111) expect(physics.embeddedSpot(player.pos)).toBe(false);
        if (i === 54) expect(local.y).toBeGreaterThan(9.6);
        if (i === 111) expect(local.distanceTo(target)).toBeLessThan(0.02);
      }
      expect(physics.embeddedSpot(player.pos)).toBe(false);
      expect(player.platform).toBe(ship);
    }
  } finally {
    player.dispose();
    rpg.dispose();
    hull.position.copy(origin);
    hull.quaternion.copy(turn);
    ship.sync(dt, false);
    physics.step(dt);
  }
});

it('lands on the moving compass after stepping off above the Gull', () => {
  const { physics, sites, zone } = world;
  const { player, rpg } = rider();
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats(), rng: seeded(86) });
  const ship = sites.get('cinder_gull')!.platform as MovingPlatform;
  player.combat = combat;
  player.flow = world.flows;
  zone.bind({ player, rpg, combat, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  zone.onUnlock('cinder_gull');
  sites.update();
  const rig = sites.pos('gull_rigging')!;
  const before = rig.clone();
  player.resetRide(before.clone().add(new Vector3(9, 28, -3)), 0);
  player.toggleBoard();
  player.toggleBoard();
  try {
    let distance = -1;
    for (let i = 0; i < 126; i++) {
      physics.step(dt);
      player.update(dt);
      sites.update();
      zone.update(dt);
      if (i === 11) expect(player.launched).toBe(true);
      if (!player.launched && distance < 0 && i > 11) {
        expect(rig.distanceTo(before)).toBeGreaterThan(1);
        distance = player.pos.distanceTo(rig);
      }
    }
    expect(distance).toBeGreaterThanOrEqual(0);
    expect(distance).toBeLessThan(0.62);
    expect(physics.embeddedSpot(player.pos)).toBe(false);
    expect(player.platform?.id).toBe(ship.id);

    // Reapplying unlocks on Continue must restore both damaged yards
    // immediately, without leaving the vessel in the pre-fight pose.
    const canvas = (shape: string) =>
      (ship.object.getObjectByName('Gull • ' + shape + ' sail')!.children.at(-1) as Mesh).geometry.drawRange.count;
    const a = canvas('main'), b = canvas('aft');
    rpg.flagEvent('gull_deck');
    zone.onUnlock('cinder_gull');
    expect(canvas('main')).toBeLessThan(a);
    expect(canvas('aft')).toBe(b);
    rpg.flagEvent('gull_gundeck');
    rpg.flagEvent('boss_defeated:grask');
    zone.onUnlock('cinder_gull');
    expect(canvas('main')).toBeLessThan(a);
    expect(canvas('aft')).toBeLessThan(b);
  } finally {
    rpg.dispose();
  }
});
