// Fresh-game input smoke on a built, locally served game schemed for touch.
// Usage: node tools/playtest/touch.mjs http://127.0.0.1:5394/ /tmp/output [--legacy]
// Page evaluations read the rendered UI and diagnostics. All actions use CDP touch events.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, out, option] = process.argv.slice(2);
const url = new URL(address);
assert(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.port, 'Serve a build on a private loopback port');
assert(!url.search && !url.hash && !url.username && !url.password, 'Use a normal new-game URL');
assert(out, 'Supply an output directory');
assert(!option || option === '--legacy', 'The only supported option is --legacy');
const legacy = option === '--legacy';
delete process.env.AGENT_BROWSER_RESTORE;
delete process.env.AGENT_BROWSER_SESSION_NAME;
mkdirSync(out, { recursive: true });

const status = `(() => {
  const g = __dbg.game, p = g.player;
  const task = g.rpg.trackedQuest;
  const visible = (selector) => document.querySelector(selector)?.innerText ?? '';
  return {
    ms: performance.now(), time: g.engine.time, scheme: g.input.scheme, layout: g.hud.layout, overlay: g.overlay,
    title: !!document.querySelector('.tt'),
    yaw: g.rig.yaw, pitch: g.rig.pitch, position: p.pos.toArray(), mode: p.mode, grounded: p.grounded,
    input: g.input.joystickActive, speed: Math.hypot(p.vel.x, p.vel.z),
    step: task && task.id + '/' + task.stepIndex, objective: visible('.tracker'),
    prompt: g.director.prompt?.id ?? null, dialog: g.rpg.dialog.current?.npcId ?? null,
    marker: g.director.waypoint?.pos.toArray() ?? null, oda: g.sites.interactable('oda')?.pos.toArray(),
    board: g.rpg.equipped.board?.itemId ?? null, weapon: g.rpg.equipped.melee?.itemId ?? null,
    storage: Object.keys(localStorage), draws: __dbg.stats().calls
  };
})()`;
const rows = [];

for (const [layout, w, h] of [['portrait', 402, 874], ['landscape', 874, 402]]) {
  const session = 'sky-touch-' + randomUUID();
  const page = await connect(await browserUrlAsync(session));
  const errors = [];
  const consoleErrors = [];
  const row = { layout, width: w, height: h, events: {}, errors, consoleErrors };
  rows.push(row);
  page.on((event) => {
    if (event.method === 'Runtime.exceptionThrown') errors.push(event.params.exceptionDetails.exception?.description ?? event.params.exceptionDetails.text);
    if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') consoleErrors.push(event.params.args.map((arg) => arg.value ?? arg.description).join(' '));
  });

  const read = () => page.eval(status);
  async function until(probe, accepts, label, timeout = 15000) {
    const end = performance.now() + timeout;
    let value;
    do {
      value = await probe();
      if (accepts(value)) return value;
      await wait(80);
    } while (performance.now() < end);
    throw new Error(layout + ' ' + label + ': ' + JSON.stringify(value));
  }
  const touch = (type, points) => page.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  async function tap(selector) {
    const point = await until(() => page.eval(`(() => {
      const element = document.querySelector(${JSON.stringify(selector)});
      if (!element?.offsetWidth) return null;
      const r = element.getBoundingClientRect();
      for (const fraction of [0.5, 0.3, 0.7]) {
        const x = r.left + r.width * fraction, y = r.top + r.height / 2;
        if (element.contains(document.elementFromPoint(x, y))) return { x, y, id: 1 };
      }
      return null;
    })()`), Boolean, 'visible touch target ' + selector, 1000);
    await touch('touchStart', [point]);
    await wait(60);
    await touch('touchEnd', []);
  }
  async function drag(x, y, dx, dy, hold) {
    const start = { x, y, id: 1 };
    await touch('touchStart', [start]);
    try {
      for (let i = 1; i <= 4; i++) {
        await touch('touchMove', [{ ...start, x: x + dx * i / 4, y: y + dy * i / 4 }]);
        await wait(20);
      }
      await wait(hold);
    } finally {
      await touch('touchEnd', []);
    }
  }
  const photo = async (name) => writeFileSync(join(out, layout + '-' + name + '.jpg'), await page.shot(w, h, 0.5, 90));
  const joyOrigin = [layout === 'portrait' ? 92 : 120, h - (layout === 'portrait' ? 128 : 104)];

  try {
    await page.viewport(w, h, 2);
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await page.open(url.href);
    await until(() => page.eval('!!window.__dbg && !!document.querySelector(".tt .tt-btn.gold")'), Boolean, 'boot', 45000);
    const title = await read();
    row.events.titleReady = title;
    assert(title.overlay);
    assert.equal(await page.eval('document.querySelector(".tt-btns .tt-btn.gold")?.textContent'), 'Begin your journey');
    await photo('title');
    await tap('.tt .tt-btn.gold');
    const began = await until(read, (state) => !state.overlay && state.draws > 0 && state.grounded, 'interactive start');
    row.events.began = began;
    assert.equal(began.layout, layout);
    if (!legacy) {
      assert.equal(began.board, 'board_plank');
      assert.equal(began.weapon, 'fan_reed');
    }
    await photo('new-game');

    await until(read, (state) => !state.title, 'title fade');
    const runway = await page.eval(`(() => {
      for (const q of [0.35, 0.45, 0.27, 0.55]) for (const u of [0.75, 0.66, 0.84]) {
        const x = Math.round(innerWidth * u), y = Math.round(innerHeight * q);
        if (document.elementFromPoint(x, y)?.matches('.look-zone')) return [x, y];
      }
      return null;
    })()`);
    assert(runway, 'Look surface should be exposed through the HUD');
    await drag(...runway, -63, 22, 0);
    const look = await until(read, (state) => Math.abs(Math.sin((state.yaw - began.yaw) / 2)) > 0.08, 'camera swipe');
    row.events.look = look;
    assert.equal(look.scheme, 'touch');

    let near = look;
    for (let i = 0; i < 20 && near.prompt !== 'oda'; i++) {
      const [x, , z] = near.position, [tx, , tz] = near.oda;
      const dx = tx - x, dz = tz - z, length = Math.max(1, Math.hypot(dx, dz));
      const sy = Math.sin(near.yaw), cy = Math.cos(near.yaw);
      const right = (-dx * cy + dz * sy) / length, forward = (dx * sy + dz * cy) / length;
      await drag(...joyOrigin, right * 48, -forward * 48, Math.min(560, 55 + length * 32));
      near = await read();
    }
    row.events.walk = near;
    assert.equal(near.prompt, 'oda', 'Oda must be reachable by dragging the stick');
    assert(Math.hypot(near.position[0] - began.position[0], near.position[2] - began.position[2]) > 3);
    assert.equal(near.input, false);
    await tap('.prompt:not(.hidden)');
    const talking = await until(read, (state) => state.dialog === 'oda', 'talk with Oda');
    row.events.talk = talking;
    await photo('oda');
    for (let i = 0; i < 12 && (await read()).dialog; i++) {
      const bye = await page.eval('!!document.querySelector(".dialog:not(.hidden) .choice.k-bye")');
      await tap(bye ? '.dialog .choice.k-bye' : '.dialog:not(.hidden) p');
    }
    const after = await until(read, (state) => !state.dialog && state.step === 'mq01/1', 'opening objective');
    row.events.objective = after;

    if (!legacy) {
      await tap('.actions .b-board');
      row.events.mounted = await until(read, (state) => state.mode === 'board', 'mount starter plank');
      await photo('board');
      await tap('.actions .b-board');
      row.events.dismounted = await until(read, (state) => state.mode === 'foot' && state.grounded, 'dismount to the road');
      assert((row.events.mounted.time - began.time) < 60);
    }
    assert.deepEqual(errors, []);
    console.log(layout, 'title', Math.round(title.ms), 'ms, Oda', talking.position, row.events.mounted ? 'board mounted and dismounted' : 'first objective advanced');
  } finally {
    writeFileSync(join(out, 'touch.json'), JSON.stringify({ url: url.href, legacy, rows }, null, 2) + '\n');
    page.close();
    await closeSession(session);
  }
}
