// Sample ordinary HUD and camera frames in a local Studio build.
// node tools/playtest/framing.mjs 'http://127.0.0.1:4173/?studio=crown&variant=gale' /tmp/crown-review portrait 12
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, out, layout = 'portrait', seconds = '12'] = process.argv.slice(2);
const url = new URL(address);
assert(out && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
const size = { desktop: [1440, 900, 1], portrait: [402, 874, 2], landscape: [874, 402, 2] }[layout];
assert(size && Number.isFinite(Number(seconds)) && Number(seconds) > 0);
const [width, height, dpr] = size;
const touch = layout !== 'desktop';
const session = `sky-framing-${process.pid}`;
url.searchParams.set('media', '');
url.searchParams.set('tier', touch ? 'phone' : 'desktop');
mkdirSync(out, { recursive: true });

function attachFrameProbe() {
  let debug;
  const frames = [];
  const unseen = () => false;
  Object.defineProperty(window, '__dbg', {
    configurable: true,
    get() { return debug; },
    set(value) {
      debug = value;
      const g = value.game;
      const { engine, player, physics, combat } = g;
      const camera = engine.camera;
      const eyeBall = physics.sphereShape(0.02);
      const rotation = { x: 0, y: 0, z: 0, w: 1 };
      const solid = 0xffff0003; // collision membership all, filter world and platforms
      const point = player.pos.clone();
      const ndc = player.pos.clone();
      const seen = (pos) => {
        ndc.copy(pos).project(camera);
        if (ndc.z < -1 || ndc.z > 1 || Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) return 'outside';
        return physics.occludesCamera(camera.position, pos) ? 'blocked' : 'visible';
      };
      const frame = g.frame.bind(g);
      let last = 0;
      let sampling = false;
      g.frame = (dt) => {
        if (!sampling) return frame(dt);
        const start = performance.now();
        frame(dt);
        const cpu = performance.now() - start;
        const gap = last ? start - last : null;
        last = start;
        camera.updateMatrixWorld();
        const lens = camera.position;
        const surface = physics.world.intersectionWithShape(lens, rotation, eyeBall, undefined, solid);
        // Parity is only meaningful for closed terrain here. A moving ship’s hollow
        // keeps the player and camera inside its broad collision outline.
        const terrain = physics.insideMesh(lens.x, lens.y, lens.z);
        const hero = g.rig.fp < 0.15 && [0.61, 1.05, 1.51].some((y) => {
          point.copy(player.pos).y += y;
          return seen(point) === 'visible';
        });
        const dangers = combat.offscreenDangers(unseen).map(({ sourceId, attackId, kind, pos, eta }) => ({
          sourceId, attackId, kind, pos: pos.toArray(), eta, view: seen(pos),
        }));
        const engaged = combat.enemies.filter((enemy) => enemy.alive && enemy.engaged);
        const source = engaged.find((enemy) => enemy.id === dangers[0]?.sourceId);
        const primary = source ?? engaged.find((enemy) => enemy.rank === 'boss' || enemy.kind === 'zephra') ??
          engaged.reduce((nearest, enemy) => (player.pos.distanceToSquared(enemy.pos) <
            player.pos.distanceToSquared(nearest.pos) ? enemy : nearest), engaged[0]);
        let primaryView = null;
        if (primary) {
          if (primary.kind === 'zephra') combat.aimPoint(primary, camera.position, point);
          else point.copy(primary.pos).y += primary.height * 0.62;
          primaryView = { kind: primary.kind, view: seen(point) };
        }
        const info = engine.renderer.info;
        frames.push({
          gameTime: g.time, dt, gap, cpu, phase: g.zone.kitewick?.state.phase, mode: player.mode,
          deck: player.platform?.id ?? null, river: player.currentRiver, hp: g.rpg.hp,
          pos: player.pos.toArray(), eye: lens.toArray(), embedded: !!(surface || terrain),
          hero: g.rig.fp >= 0.15 ? null : hero, primary: primaryView, dangers,
          pennants: g.hud.danger.marks.filter((mark) => !mark.hidden).length,
          triangles: info.render.triangles, draws: info.render.calls, geometries: info.memory.geometries,
          textures: info.memory.textures, probeMs: performance.now() - start - cpu,
        });
      };
      window.__framing = {
        start() { last = 0; sampling = true; },
        finish() { sampling = false; return frames; },
      };
    },
  });
}

const page = await connect(await browserUrlAsync(session));
try {
  await page.viewport(width, height, dpr);
  if (touch) await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.initScript(`(${attachFrameProbe.toString()})()`);
  await page.open(url.href);
  await page.eval(`new Promise((resolve) => {
    const ready = () => window.__framing ? resolve(true) : setTimeout(ready, 60);
    ready();
  })`, 25000);
  const before = await page.send('Runtime.getHeapUsage');
  await page.eval('__framing.start()');
  const begin = await page.eval(`(() => {
    const rect = document.querySelector('[data-do=begin]')?.getBoundingClientRect();
    return rect?.width ? { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 } : null;
  })()`);
  if (begin && touch) {
    await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...begin, id: 1 }] });
    await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else if (begin) {
    for (const type of ['mousePressed', 'mouseReleased']) {
      await page.send('Input.dispatchMouseEvent', { ...begin, type, button: 'left', clickCount: 1 });
    }
  }
  await wait(Number(seconds) * 1000);
  const frames = await page.eval('__framing.finish()');
  const after = await page.send('Runtime.getHeapUsage');
  writeFileSync(join(out, 'frames.json'), JSON.stringify({ url: url.href, layout, before, after, frames }));
  writeFileSync(join(out, 'last-frame.jpg'), await page.shot(width, height, 0.65, 90));
  console.log(`${frames.length} frames written to ${out}`);
} finally {
  page.close();
  await closeSession(session);
}
