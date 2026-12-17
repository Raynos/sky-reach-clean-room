import { Vector3 } from 'three';
import { Game, type GameCreationStage } from './game/game';
import { audio } from './core/audio';
import { bus } from './core/events';
import { hasDirectorSave } from './game/director';
import { defaultStorage, useMemorySaveStorage } from './game/rpg/save';
import { endingStats, showEnding, showTitle } from './hud/title';

const canvas = document.getElementById('gl') as HTMLCanvasElement;
const root = document.getElementById('app') as HTMLElement;
const loadingLabels: Record<GameCreationStage, string> = {
  physics: 'Preparing movement',
  world: 'Raising the islands',
};

/** Let the arrival card paint before a synchronous build or first render. */
function waitForArrivalPaint(): Promise<void> {
  if (document.hidden) return Promise.resolve();
  return new Promise((resolve) => {
    let frame = 0;
    const finish = () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visibility);
      resolve();
    };
    const visibility = () => { if (document.hidden) finish(); };
    const timeout = window.setTimeout(finish, 100);
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(finish); });
  });
}

export async function boot(step: (label: string) => void) {
  const t0 = performance.now();
  const params = new URLSearchParams(location.search);
  const studio = (import.meta.env.DEV || import.meta.env.MODE === 'studio') && params.has('studio');
  // The private build also hosts the complete adventure at its bare URL.
  // Only that entry can continue or replace an existing journey. Keep every
  // workshop, capture and instant-start link isolated from its storage.
  const shortcut = ['fresh', 'continue', 'play'].some(key => params.has(key));
  const showArrivalStages = !studio && !params.has('media') && !shortcut;
  const announce = (label: string) => {
    step(label);
    return showArrivalStages ? waitForArrivalPaint() : undefined;
  };
  if (studio || params.has('media') || (import.meta.env.MODE === 'studio' && shortcut)) useMemorySaveStorage();
  const game = await Game.create(canvas, root, undefined, (stage) => announce(loadingLabels[stage]));
  console.log(`boot ${(performance.now() - t0).toFixed(0)}ms`);
  const unlock = () => audio.unlock();
  addEventListener('pointerup', unlock);
  addEventListener('keydown', unlock);
  const hudRoot = game.hud.root;
  // read after Game.create: the pre-fix saves are purged by then, so Continue is never stale
  const hasSave = hasDirectorSave(defaultStorage());
  const overlay = (on: boolean) => {
    game.overlay = on;
    game.input.uiOpen = on;
  };
  if ((import.meta.env.DEV || import.meta.env.MODE === 'studio') && studio) {
    game.newGame();
    const { openStudio } = await import('./studio/studio');
    openStudio(game, params);
  } else if (params.has('fresh')) game.newGame();
  else if (params.has('continue') || params.has('play')) game.continueGame();
  else {
    // the title sits over the live world: the camera drifts while you choose
    if (hasSave) game.continueGame();
    else game.newGame();
    overlay(true);
    game.titleCam = true;
    showTitle(hudRoot, {
      hasSave,
      chapter: hasSave ? (game.rpg.trackedQuest?.title ?? 'Free flight') : '',
      level: game.rpg.level,
      onTug: (x, y, down) => game.tugKite(x, y, down),
      onContinue: () => {
        game.enterWorld(true);
        overlay(false);
      },
      onNew: () => {
        game.newGame();
        game.enterWorld(false);
        overlay(false);
      },
    });
  }
  // The next tick may never come when a mobile browser suspends this tab.
  // Never persist the title preview, or a workshop and its temporary gear.
  if (!studio && !params.has('media') && !shortcut) {
    const flush = () => { if (!game.titleCam) game.director.flushPendingSave(); };
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }
  bus.on('questCompleted', (e) => {
    if (e.questId !== 'mq10') return;
    setTimeout(() => {
      overlay(true);
      showEnding(hudRoot, { stats: endingStats(game.rpg, game.director.discovered.size), onClose: () => overlay(false) });
    }, 2600);
  });
  await announce('Preparing the first view');
  game.frame(0);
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
    /** Line up one of each foe in front of the player, frozen, for a look. */
    gallery(ids: string[], state = 'idle', spacing = 2.2, attackId = '') {
      const p = game.player;
      const fwd = new Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      const right = new Vector3(-fwd.z, 0, fwd.x);
      ids.forEach((id, i) => {
        const def = game.combat.def(id);
        const pos = p.pos.clone().addScaledVector(fwd, 5).addScaledVector(right, (i - (ids.length - 1) / 2) * spacing);
        if (def.flying) pos.y += 1.2;
        const e = { id: 9000 + i + Math.floor(Math.random() * 1e6), kind: def.kind, defId: id, name: def.name, level: 3, rank: def.rank, pos, vel: new Vector3(), yaw: p.yaw + Math.PI, hp: 10, maxHp: 10, state, stateTime: 0.3, stateDur: 0.6, attackId, grounded: !def.flying, radius: def.radius, height: def.height, scale: def.scale, flying: def.flying, alive: true, engaged: false, spawnId: 'gallery', platform: null, fx: {} };
        game.enemyViews.add(e as never);
      });
    },
    spawn(id: string, n = 1, level = 1, dist = 7) {
      const p = game.player;
      for (let i = 0; i < n; i++) {
        const a = p.yaw + (i - (n - 1) / 2) * 0.5;
        game.combat.spawnOne(id, new Vector3(p.pos.x + Math.sin(a) * dist, p.pos.y + 0.5, p.pos.z + Math.cos(a) * dist), level, { engaged: true });
      }
    },
    /** Free camera for looks: eye and target; call with no args to release. */
    fly(x?: number, y?: number, z?: number, lx = 0, ly = 0, lz = 0) {
      const r = game.rig;
      if (x === undefined) {
        r.cineTarget = 0;
        return;
      }
      r.cinePos.set(x, y!, z!);
      r.cineLook.set(lx, ly, lz);
      r.cineTarget = 1;
      r.cine = 1;
    },
    slow(k: number) {
      game.timeScale = k;
    },
    stats() {
      const i = game.engine.renderer.info;
      const p = game.player;
      return {
        fps: Math.round(game.fps), calls: i.render.calls, tris: i.render.triangles, w: game.engine.pixelW, h: game.engine.pixelH, tier: game.engine.quality.name,
        pos: [+p.pos.x.toFixed(1), +p.pos.y.toFixed(1), +p.pos.z.toFixed(1)], mode: p.mode, grounded: p.grounded,
        hp: Math.round(game.rpg.hp), level: game.rpg.level, enemies: game.combat.enemies.length,
      };
    },
  };
  (window as never as { __dbg: typeof dbg }).__dbg = dbg;
}
