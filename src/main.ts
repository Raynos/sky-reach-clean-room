import { Vector3 } from 'three';
import { Game } from './game/game';
import { audio } from './core/audio';

const canvas = document.getElementById('gl') as HTMLCanvasElement;
const root = document.getElementById('app') as HTMLElement;

async function boot() {
  const t0 = performance.now();
  const game = await Game.create(canvas, root);
  console.log(`boot ${(performance.now() - t0).toFixed(0)}ms`);
  const unlock = () => audio.unlock();
  addEventListener('pointerup', unlock);
  addEventListener('keydown', unlock);
  game.start();

  // automation / debugging surface
  const dbg = {
    game,
    tp(x: number, y: number, z: number, yawDeg = 90) {
      game.player.teleport(new Vector3(x, y, z), (yawDeg * Math.PI) / 180);
      game.rig.snapBehind((yawDeg * Math.PI) / 180);
    },
    cam(yawDeg: number, pitchDeg: number) {
      game.rig.yaw = (yawDeg * Math.PI) / 180;
      game.rig.pitch = (pitchDeg * Math.PI) / 180;
      game.rig.idleLook = 0;
    },
    move(x: number, y: number) {
      game.input.injectMove(x, y);
    },
    press(a: string, ms = 60) {
      game.input.inject(a as never, true);
      setTimeout(() => game.input.inject(a as never, false), ms);
    },
    hold(a: string, down: boolean) {
      game.input.inject(a as never, down);
    },
    kit(level = 3) {
      const r = game.rpg as never as { core: { unlock(id: string): void } };
      game.rpg.dev.setLevel(level);
      for (const id of ['fan_gale', 'xbow_bellows', 'board_plank']) {
        game.rpg.dev.give(id);
        game.rpg.equip(id);
      }
      r.core.unlock('board');
      r.core.unlock('gust');
    },
    stats() {
      const i = game.engine.renderer.info;
      const p = game.player;
      return {
        fps: Math.round(game.fps), calls: i.render.calls, tris: i.render.triangles, w: game.engine.pixelW, h: game.engine.pixelH,
        pos: [+p.pos.x.toFixed(1), +p.pos.y.toFixed(1), +p.pos.z.toFixed(1)], mode: p.mode, grounded: p.grounded,
        hp: Math.round(game.rpg.hp), level: game.rpg.level, enemies: game.combat.enemies.length,
      };
    },
  };
  (window as never as { __dbg: typeof dbg }).__dbg = dbg;
}
boot();
