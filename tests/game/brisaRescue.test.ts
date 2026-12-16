import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import { createCombat } from '../../src/game/combat';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { createDirector } from '../../src/game/director';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { ZoneCtx } from '../../src/world/zone';
import { buildRealWorld } from '../world/harness';

const DT = 1 / 60;

async function rescueWorld() {
  const world = await buildRealWorld();
  const { physics, zone, sites } = world;
  const rpg = createRpg({ storage: memoryStorage(), autoload: false });
  const input = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, scheme: 'keyboard', interact: false, jump: false,
    pressed(action: string) { return action === 'interact' ? this.interact : action === 'jump' && this.jump; }, held() { return false; } };
  const rig = { yaw: 0, pitch: 0, ads: 0, adsTarget: 0, fp: 0,
    position: new Vector3(), camera: { fov: 60, aspect: 1 },
    look() {}, shake() {}, dip() {}, recoil() {}, snapBehind(yaw: number) { this.yaw = yaw; } };
  const player = new Player(physics, input as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = world.flows;
  const combat = createCombat({ world: physics, player, stats: () => rpg.combatStats() });
  player.combat = combat;
  const director = createDirector({ rpg, player, combat, input, sites, world: physics, ground: physics, islands: world.world.byId },
    { storage: memoryStorage(), ambient: [], happenings: false });
  zone.bind({ player, combat, rpg, fx: new Proxy({}, { get: () => () => {} }) as ZoneCtx['fx'] });
  const run = (seconds: number, stop?: () => boolean) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      physics.step(DT);
      player.update(DT);
      sites.update();
      combat.update(DT);
      rpg.update(DT);
      director.update(DT);
      zone.update(DT);
      if (stop?.()) break;
    }
  };
  return { ...world, player, rpg, director, input, rig, run };
}

describe('Brisa and Corwin', () => {
  it('lets the starter board take the Orchard rescue line onto Corwin’s moving skiff', async () => {
    const { zone, sites, physics, player, rpg, director, input, rig, run } = await rescueWorld();
    const net = sites.pos('brisa_rescue_line')!;
    const heard: string[] = [];
    const off = bus.on('brisaRescue', (event) => heard.push(event.beat));
    try {
      player.resetRide(zone.orchardRun.start, zone.orchardRun.yaw);
      run(0.5);
      expect(heard).toContain('missed_ferry');
      player.resetRide(net, 0.25);
      run(3);
      input.interact = true;
      run(DT);
      input.interact = false;
      expect(zone.h.flows.river('orchard_brisa_rescue')?.active).toBe(true);
      player.toggleBoard();
      run(7, () => !!rpg.flag('brisa_helped'));
      expect(rpg.flag('brisa_helped'), `at ${player.pos.toArray()} on ${player.platform?.id}`).toBe(1);
      expect(heard).toContain('rescued');
      expect(player.platform?.id).toBe('corwin_rescue_skiff');
      expect(player.mode).toBe('foot');
      run(6.5);
      expect(player.platform?.id, `at ${player.pos.toArray()}`).toBe('corwin_rescue_skiff');
      const shore = sites.pos('corwin_rescue_wharf')!;
      expect(physics.isOpenGround(shore), `shore ${shore.toArray()}`).toBe(true);
      expect(player.pos.distanceTo(shore)).toBeLessThan(6.5);
      rig.yaw = Math.atan2(shore.x - player.pos.x, shore.z - player.pos.z);
      input.move.y = 1;
      input.jump = true;
      run(DT);
      input.jump = false;
      run(1.2);
      expect(player.grounded).toBe(true);
      expect(player.platform).toBeNull();
      expect(player.pos.distanceTo(shore)).toBeLessThan(6);
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  });

  it('sends Corwin for Brisa if the player keeps going and distinguishes both later Gull recoveries', async () => {
    const { zone, player, rpg, director, run } = await rescueWorld();
    const heard: string[] = [];
    const off = bus.on('brisaRescue', (event) => heard.push(event.beat));
    try {
      player.resetRide(zone.orchardRun.start, zone.orchardRun.yaw);
      run(0.5);
      rpg.dev.completeQuest('mq01');
      run(21.5);
      expect(rpg.flag('brisa_corwin_recovered')).toBe(1);
      expect(rpg.flag('brisa_helped')).toBe(0);
      expect(heard).toContain('corwin_late');
      for (const id of MAIN_QUEST_IDS.slice(1, 8)) rpg.dev.completeQuest(id);
      expect(rpg.quests.isActive('mq09')).toBe(true);
      zone.kitewick!.restore({ phase: 'broadside' });
      run(2);
      const marks = rpg.marks;

      function miss() {
        player.resetRide(new Vector3(-78, 453, -26), Math.PI / 2);
        player.placeUnchecked(new Vector3(-78, 453, -26));
        player.vel.y = -11;
      }

      miss();
      run(9, () => !!rpg.flag('corwin_gull_recovery'));
      expect(heard).toContain('gull_skiff');
      expect(rpg.flag('corwin_gull_recovery')).toBe(1);
      expect(rpg.marks).toBe(marks);

      rpg.dev.setFlag('brisa_helped');
      run(13);
      miss();
      run(11, () => !!rpg.flag('brisa_returned_favor'));
      expect(heard).toContain('gull_line');
      expect(rpg.flag('brisa_returned_favor'), `at ${player.pos.toArray()} on ${player.platform?.id}`).toBe(1);
      expect(rpg.marks).toBe(marks);
    } finally {
      off();
      director.dispose();
      rpg.dispose();
    }
  });
});
