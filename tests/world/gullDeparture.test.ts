import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import type { MovingPlatform } from '../../src/core/physics';
import { createCombat } from '../../src/game/combat';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { createDirector } from '../../src/game/director';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { ZoneCtx } from '../../src/world/zone';
import { buildRealWorld } from './harness';

it('guides a real rider from the Gull hold through the Gallery Vent and up to the departing gale at both berths', async () => {
  const { world, zone, sites, physics, flows } = await buildRealWorld();
  const gull = sites.get('cinder_gull')!.platform as MovingPlatform;
  const hull = gull.object;
  const stage = sites.get('gull_off_starboard')!;
  const gallery = sites.get('gull_vent_gallery')!;
  const vent = sites.interactable('gull_vent')!;
  const rpg = createRpg({ storage: memoryStorage(), autoload: false });
  const pad = {
    move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'touch', board: false, interact: false,
    pressed(action: string) { return (action === 'board' && this.board) || (action === 'interact' && this.interact); },
    held: () => false,
  };
  const rig = {
    yaw: 0, pitch: -0.1, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; },
  };
  const player = new Player(physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats() });
  player.flow = flows;
  player.combat = combat;
  zone.bind({ player, rpg, combat, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const director = createDirector({
    rpg, combat, sites, player, input: pad, islands: world.byId, world: physics, ways: zone.ways,
  }, { storage: memoryStorage(), ambient: [], happenings: false });
  const neutral = () => { pad.move.x = pad.move.y = 0; };
  const foot = () => hull.worldToLocal(player.pos.clone());
  const walk = (to: Vector3) => {
    const x = to.x - player.pos.x, z = to.z - player.pos.z;
    const yaw = Math.atan2(x, z) - rig.yaw;
    const speed = Math.min(0.94, Math.hypot(x, z) * 0.98);
    pad.move.x = -Math.sin(yaw) * speed;
    pad.move.y = Math.cos(yaw) * speed;
  };
  try {
    for (const id of MAIN_QUEST_IDS) {
      rpg.dev.completeQuest(id);
      if (id === 'mq09') break;
    }
    rpg.core.setFlag('boss_defeated:grask');
    rpg.quests.track('mq10');
    for (const [side, hz] of [['port', 30], ['starboard', 60]] as const) {
      const dt = 1 / hz;
      const frame = () => {
        physics.step(dt);
        player.update(dt);
        sites.update();
        combat.update(dt);
        rpg.update(dt);
        director.update(dt);
        zone.update(dt);
      };
      const run = (seconds: number, each?: () => boolean) => {
        for (let i = 0; i < Math.ceil(seconds / dt); i++) {
          frame();
          if (each?.()) break;
        }
      };
      const stand = (x: number, y: number, z: number) => {
        neutral();
        player.resetRide(hull.localToWorld(new Vector3(x,y,z)), hull.rotation.y);
        run(.3);
        expect(player.platform?.id).toBe(gull.id);
      };
      zone.kitewick!.restore({ phase: 'broadside', side });
      const route = side === 'port' ? 'gull_departure_port' : 'gull_departure';
      const wind = flows.river(route)!;
      rpg.core.setFlag('gull_louvers', 0);
      neutral();
      run(2.3);
      stand(4.4, -10.95, -54.3);
      expect(wind.active).toBe(true);
      expect(director.waypoint?.wayId, JSON.stringify(director.waypoint)).toBe(route);
      expect(vent.canUse?.()).toBe(false);
      expect(director.waypoint?.label).toBe('Climb from the hold to the gun deck');

      rpg.core.setFlag('gull_louvers');
      run(1.6);
      expect(vent.canUse?.()).toBe(true);
      expect(director.waypoint?.label).toBe('Ride the Gallery Vent');
      expect(director.waypoint?.near).toBeLessThan(vent.radius);
      stand(0.1, -8.95, -34.75);
      expect(director.waypoint?.label).toBe('Climb from the hold to the gun deck');
      stand(4.4, -10.95, -54.3);
      run(7, () => {
        if (director.prompt?.id === vent.id) return true;
        expect(director.waypoint?.label).toBe('Ride the Gallery Vent');
        walk(director.waypoint!.pos);
        return false;
      });
      expect(director.prompt?.id).toBe(vent.id);
      neutral();
      pad.interact = true;
      frame();
      pad.interact = false;
      expect(player.launched).toBe(true);
      run(2.2, () => !player.launched && player.platform === gull);
      expect(foot().distanceTo(gallery.local!)).toBeLessThan(0.35);

      const cues = new Set<string>();
      run(16, () => {
        const wp = director.waypoint;
        const local = foot();
        // The seam between two gallery strips can briefly clear grounded.
        expect(local.y, local.toArray().join(', ')).toBeGreaterThan(-0.35);
        expect(wp?.wayId).toBe(route);
        cues.add(wp!.label);
        walk(wp!.pos);
        return player.pos.distanceTo(stage.pos) < 0.6;
      });
      const landed = foot();
      expect(landed.distanceTo(stage.local!), landed.toArray().join(', ')).toBeLessThan(0.65);
      expect([...cues]).toEqual(expect.arrayContaining([
        'Follow the gallery onto the open deck', 'Line up with the departure ramp', 'Walk up the departure ramp',
      ]));

      const dir = wind.curve.getTangentAt(0);
      rig.yaw = player.yaw = Math.atan2(dir.x, dir.z);
      pad.move.x = 0;
      pad.move.y = 1;
      pad.board = true;
      frame();
      pad.board = false;
      run(.35);
      neutral();
      const finish = wind.pts.at(-1)!;
      run(15, () => player.pos.distanceTo(finish) < 5);
      expect(player.pos.distanceTo(finish), `${side} ${hz} Hz`).toBeLessThan(5);
    }
  } finally {
    director.dispose();
    player.dispose();
    rpg.dispose();
  }
});
