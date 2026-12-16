// Staged route diagnosis. This deliberately sets up a fixture before the action.
// Usage: node tools/playtest/approaches.mjs http://127.0.0.1:5394/ /tmp/routes [archived-bot.js]
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, out, archivedBot] = process.argv.slice(2);
const url = new URL(address);
assert(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.port && out);
const routes = [
  { id: 'low_road', destination: 'sunken_belfry', through: 5, level: 6 },
  { id: 'gale_road', destination: 'storm_crown', through: 9, level: 11 },
];
const bot = readFileSync(archivedBot ?? new URL('./bot.js', import.meta.url), 'utf8');
const results = [];
const w = 402, h = 874;
mkdirSync(out, { recursive: true });

async function run(route, input) {
  const session = 'sky-route-' + randomUUID();
  const page = await connect(await browserUrlAsync(session));
  const filename = route.id + '-' + input;
  const trace = [], errors = [];
  page.on((event) => {
    if (event.method === 'Runtime.exceptionThrown') errors.push(event.params.exceptionDetails.exception?.description ?? event.params.exceptionDetails.text);
  });
  let setup, success = false;
  try {
    await page.viewport(w, h, 2);
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const target = new URL(url);
    target.search = 'media&fresh&nogov&tier=phone';
    await page.open(target.href);
    let ready = false;
    for (let i = 0; i < 300 && !ready; i++) {
      ready = await page.eval('!!window.__dbg');
      if (!ready) await wait(75);
    }
    assert(ready, 'waited for a real frame');
    setup = await page.eval(`(() => {
      const { game:g } = __dbg;
      for(let n = 1; n <= ${route.through}; n++) g.rpg.dev.completeQuest('mq' + String(n).padStart(2, '0'));
      if ('${route.id}' === 'low_road') g.rpg.dev.completeStep('mq06');
      g.rpg.dev.setLevel(${route.level});
      g.zone.setWind('${route.id}', true);
      const river = g.flows.river('${route.id}');
      const entry = river.curve.getPointAt(0);
      const direction = river.curve.getTangentAt(0);
      const start = entry.clone();
      if ('${input}' === 'bot') {
        for (let back = 6; back >= 2; back--) {
          start.copy(entry).addScaledVector(direction, -back);
          const floor = g.physics.groundY(start.x, start.z, entry.y + 2, 8);
          if (floor === null) continue;
          start.y = floor + 0.03;
          break;
        }
      }
      __dbg.tp(start.x, start.y, start.z, Math.atan2(direction.x, direction.z) * 180 / Math.PI);
      return { entry: entry.toArray(), start: start.toArray(), exit: river.pts.at(-1).toArray(), unlocked: g.rpg.unlocked('board') };
    })()`);
    assert(setup.unlocked, 'the staged traveller has earned her board');
    await wait(800);
    const observe = () => page.eval(`(() => {
      const g=__dbg.game,p=g.player,w=g.director.waypoint;
      return { time:g.time, pos:p.pos.toArray(), mode:p.mode, grounded:p.grounded, height:p.pos.y,
        support:p.platform?.id ?? (p.grounded ? g.zone.ways.placeOf(p.pos) : null),
        flow:p.inFlow, marker:w?.label, entry:w?.pos?.toArray(), exit:w?.exit?.toArray(),
        onWay:!!w?.onWay, action:window.__doing, log:window.BLOG?.slice(-4) };
    })()`);
    const initial = await observe();
    trace.push(initial);
    writeFileSync(join(out, filename + '-entry.jpg'), await page.shot(w, h, 0.5, 85));
    let latestAction = null;
    const touch = (type, points) => page.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const board = async () => {
      const point = await page.eval(`(() => {
        const r=document.querySelector('.actions .b-board').getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2,id:2};
      })()`);
      await touch('touchStart', [point]);
      await wait(90);
      await touch('touchEnd', []);
      latestAction = 'tap board';
    };
    if (input === 'bot') {
      await page.eval(bot + '\nBOT({ fight:0 });');
    } else if (initial.mode === 'board' && initial.flow === route.id) {
      latestAction = 'let the current carry the board';
    } else {
      if (initial.mode !== 'board') await board();
      await touch('touchStart', [{ x: 92, y: 746, id: 1 }]);
      await touch('touchMove', [{ x: 92, y: 700, id: 1 }]);
      latestAction = 'forward on the stick';
      await wait(400);
      await touch('touchEnd', []);
      latestAction = 'release the stick';
    }
    const end = performance.now() + (input === 'bot' ? 19000 : 13000);
    let letGo = false;
    do {
      const sample = await observe();
      sample.action = input === 'guided' ? latestAction : sample.action;
      trace.push(sample);
      success = sample.grounded && sample.support === route.destination;
      if (success) break;
      if (input === 'guided' && !letGo && sample.mode === 'board' &&
          (sample.support === route.destination || Math.hypot(sample.pos[0] - setup.exit[0], sample.pos[2] - setup.exit[2]) < 6)) {
        await board();
        letGo = true;
      }
      await wait(200);
    } while (performance.now() < end);
    writeFileSync(join(out, filename + '-end.jpg'), await page.shot(w, h, 0.5, 85));
    console.log(filename, success ? 'landed' : 'did not land', JSON.stringify(trace.at(-1)));
  } finally {
    results.push({ route: route.id, input, setup, success, trace, errors });
    writeFileSync(join(out, 'approaches.json'), JSON.stringify(results, null, 2) + '\n');
    page.close();
    await closeSession(session);
  }
}

for (const route of routes) {
  await run(route, 'guided');
  await run(route, 'bot');
}
