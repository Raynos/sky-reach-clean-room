// Guided campaign play using only the game's ordinary touch controls.
// Usage: node tools/playtest/campaign-touch.mjs http://127.0.0.1:5396/ /tmp/campaign-touch [minutes]
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, output, limit = '15'] = process.argv.slice(2);
const url = new URL(address);
const minutes = Number(limit);
assert(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && url.port);
assert(!url.search && !url.hash && !url.username && !url.password, 'Open the ordinary title screen on a private origin');
assert(output && Number.isFinite(minutes) && minutes > 0, 'Supply an output directory and a run length in minutes');
for (const key of ['AGENT_BROWSER_RESTORE', 'AGENT_BROWSER_RESTORE_SAVE', 'AGENT_BROWSER_INIT_SCRIPTS', 'AGENT_BROWSER_SESSION_NAME']) delete process.env[key];
mkdirSync(output, { recursive: true });

const W = 402, H = 874;
const existing = process.env.CAMPAIGN_TOUCH_RESUME === '1';
const keep = process.env.CAMPAIGN_TOUCH_KEEP === '1';
const session = process.env.CAMPAIGN_TOUCH_SESSION ?? `sky-campaign-${randomUUID()}`;
assert(!existing || process.env.CAMPAIGN_TOUCH_SESSION, 'Resume requires the name of an existing campaign browser');
const page = await connect(await browserUrlAsync(session));
const errors = [];
const changes = [];
const descriptors = new Set();
let latest = null;
let traces = 0;
const start = performance.now();
let stop = false;
process.on('SIGINT', () => { stop = true; });
const mark = (kind, detail = {}) => {
  const row = { seconds: Number(((performance.now() - start) / 1000).toFixed(2)), kind, ...detail };
  appendFileSync(join(output, 'trace.ndjson'), JSON.stringify(row) + '\n');
  if (kind !== 'sample' && kind !== 'touch') console.log(JSON.stringify(row));
};

page.on((event) => {
  if (event.method !== 'Runtime.exceptionThrown') return;
  const information = event.params.exceptionDetails;
  errors.push(information.exception?.description ?? information.text);
  mark('exception', { error: errors.at(-1) });
});

// Read the HUD, authored marker, movement and nearby encounter state. This expression never acts on the game.
const SAMPLE = `(() => {
  const g = window.__dbg?.game;
  if (!g) return null;
  const p = g.player, q = g.rpg.trackedQuest, route = g.director.waypoint;
  const real = g.director.prompt;
  const visible = (selector) => document.querySelector(selector)?.innerText ?? '';
  const actions = [...document.querySelectorAll('.dialog:not(.hidden) .choice')].map((node, index) =>
    !node.offsetWidth ? null : { index, text: node.innerText, classes: node.className }).filter(Boolean);
  const get = (id) => (g.sites.interactable(id)?.pos ?? g.sites.pos(id))?.toArray() ?? null;
  const place = g.zone.ways.placeOf(p.pos, p.platform?.id ?? null);
  const walking = place && q?.id === 'mq01' && q.stepIndex >= 2
    ? g.zone.ways.route(place, ['kitewick_deck'], { board: false, origin: p.pos })?.[0] : null;
  const draft = g.zone.windRoads.active;
  const goatfellReturn = g.zone.ways.ways.find((way) => way.id === 'vent:goatfell-kitewick')?.from.pos.toArray() ?? null;
  const line = draft?.flows[0];
  let next = null;
  if (line) {
    let best = Infinity, index = 0;
    for (let i = 0; i < line.pts.length; i++) {
      const distance = line.pts[i].distanceToSquared(p.pos);
      if (distance >= best) continue;
      best = distance;
      index = i;
    }
    next = line.pts[Math.min(line.pts.length - 1, index + 4)].toArray();
  }
  const nearby = g.combat.enemies.filter((e) => e.alive && e.pos.distanceToSquared(p.pos) < 42 ** 2)
    .map((e) => ({ id: e.id, group: e.spawnId, kind: e.kind, def: e.defId, x: e.pos.x, y: e.pos.y, z: e.pos.z, hp: e.hp,
      engaged: e.engaged, attack: e.attack?.id ?? '', rank: e.rank }));
  return { time: g.time, layout: g.hud.layout, scheme: g.input.scheme, overlay: g.overlay, title: !!document.querySelector('.tt'),
    position: p.pos.toArray(), velocity: p.vel.toArray(), yaw: g.rig.yaw, pitch: g.rig.pitch, airborne: !p.grounded,
    mode: p.mode, launched: p.launched, support: p.platform?.id ?? null, place, river: p.currentRiver ?? '', hp: g.rpg.hp, maxHp: g.rpg.maxHp,
    floor: g.physics.groundY(p.pos.x, p.pos.z, p.pos.y + 0.6, 3),
    level: g.rpg.level, marks: g.rpg.marks, board: g.rpg.equipped.board?.itemId ?? '', melee: g.rpg.equipped.melee?.itemId ?? '',
    step: q ? q.id + '/' + q.stepIndex : '', objective: visible('.tracker'), hint: visible('.hint.show'), dialog: g.rpg.dialog.current?.npcId ?? null,
    prompt: real ? { id: real.id, kind: real.kind, name: real.name, pos: real.pos.toArray() } : null,
    marker: route ? { id: route.wayId ?? '', kind: route.kind, pos: route.pos.toArray(), goal: (route.target ?? route.pos).toArray(),
      exit: (route.exit ?? route.pos).toArray(), onWay: route.onWay, name: route.label, final: route.finalLabel } : null,
    walking: walking?.kind === 'rope' ? { id: walking.way.id, kind: 'rope', pos: walking.from.pos.toArray(), exit: walking.to.pos.toArray(),
      goal: route?.target?.toArray() ?? walking.to.pos.toArray() } : null,
    drawing: line && next ? { id: line.id, next, end: draft.definition.end.toArray(), progress: draft.progress } : null, goatfellReturn,
    actors: nearby, actions, firstRoad: g.rpg.flag('first_road_drawn') > 0, firstPassenger: g.rpg.flag('first_road_passenger') > 0,
    slivers: g.rpg.inventory.count('windglass'), patch: g.rpg.boardPatch,
    pins: ['oda', 'maren', 'tam', 'windglass_line_1', 'windglass_line_2', 'kite_run_pennant', 'kitewick_helm'].map(get),
    done: g.rpg.quests.isComplete('mq10'), storage: Object.keys(localStorage), seen: visible('.hint:not(.hidden)') };
})()`;

const sample = () => page.eval(SAMPLE, 6000);
const touch = (type, points) => page.send('Input.dispatchTouchEvent', { type, touchPoints: points });
const point = (x, y) => ({ x: Math.round(x), y: Math.round(y), id: 1 });

async function hitPoint(selector, index = 0) {
  return page.eval(`(() => {
    const item = document.querySelectorAll(${JSON.stringify(selector)})[${index}];
    if (!item?.offsetWidth) return null;
    const b = item.getBoundingClientRect();
    for (const fraction of [0.5, 0.3, 0.7]) {
      const x = b.left + b.width * fraction, y = b.top + b.height / 2;
      if (item.contains(document.elementFromPoint(x, y))) return [x, y];
    }
    return null;
  })()`);
}

async function tap(selector, index = 0, hold = 60) {
  const where = await hitPoint(selector, index);
  if (!where) return false;
  mark('touch', { action: 'tap', selector, index, at: where.map(Math.round), hold });
  await touch('touchStart', [point(...where)]);
  try { await wait(hold); } finally { await touch('touchEnd', []); }
  return true;
}

async function drag(label, x, y, dx, dy, hold) {
  mark('touch', { action: label, from: [x, y], delta: [Math.round(dx), Math.round(dy)], hold: Math.round(hold) });
  await touch('touchStart', [point(x, y)]);
  try {
    for (let i = 1; i <= 4; i++) {
      await touch('touchMove', [point(x + dx * i / 4, y + dy * i / 4)]);
      await wait(16);
    }
    await wait(hold);
  } finally { await touch('touchEnd', []); }
}

async function screen(name) {
  const n = String(++traces).padStart(3, '0');
  const safe = name.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 72);
  writeFileSync(join(output, `${n}-${safe}.jpg`), await page.shot(W, H, 0.5, 89));
}

const horizontal = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const angle = (n) => Math.atan2(Math.sin(n), Math.cos(n));

function bearing(state, target) {
  return Math.atan2(target[0] - state.position[0], target[2] - state.position[2]);
}

async function face(state, target, pitch = -0.14) {
  const yaw = angle(bearing(state, target) - state.yaw);
  const dy = pitch - state.pitch;
  if (Math.abs(yaw) > 0.27 || Math.abs(dy) > 0.32) {
    await drag('look', 295, 357, clamp(-yaw * 62, -153, 86), clamp(-dy * 86, -88, 88), 25);
    return sample();
  }
  return state;
}

async function stick(state, target, duration, strength = 1) {
  const yaw = angle(bearing(state, target) - state.yaw);
  await drag('stick', 92, H - 128, -Math.sin(yaw) * 58 * strength, -Math.cos(yaw) * 58 * strength, duration);
}

async function safeFootHeading(state, target) {
  const direction = bearing(state, target);
  return page.eval(`(() => {
    const g = window.__dbg.game, p = g.player.pos;
    const v = p.constructor;
    const toward = ${direction};
    const length = Math.min(3.2, ${horizontal(state.position, target)});
    for (const extra of [0, -0.35, 0.35, -0.72, 0.72, -1.12, 1.12, -1.55, 1.55]) {
      const yaw = toward + extra, dx = Math.sin(yaw), dz = Math.cos(yaw);
      const ray = new v(dx, 0, dz);
      const clear = [-0.3, 0, 0.3].every(lane => [0.4, 1, 1.62].every(height =>
        g.physics.cast(new v(p.x + dz * lane, p.y + height, p.z - dx * lane), ray, length + 0.25, 3) < 0));
      if (!clear) continue;
      const floor = g.physics.groundY(p.x + dx * length, p.z + dz * length, p.y + 1.55, 2.9);
      if (floor !== null) return [p.x + dx * length, floor, p.z + dz * length];
    }
    return null;
  })()`);
}

async function startReady(maximum, probe) {
  const end = performance.now() + maximum;
  do {
    const result = await probe();
    if (result) return result;
    await wait(90);
  } while (performance.now() < end);
  throw new Error('Timed out waiting for the title or the opening scene');
}

function chooseDialog(state) {
  const choices = state.actions;
  const wanted = choices.find((choice) => /orchard green|take the board|cast off|let the crew|go ahead/i.test(choice.text));
  return wanted ?? choices.find((choice) => /k-bye/.test(choice.classes)) ?? choices.at(-1);
}

let lastPrompt = '';
let lastPromptTime = -60;
let lastStep = '';
let lastPos;
let lastAttack = -60;
let lastHeal = -60;
let noProgress = 0;
let walkStalls = 0;
let airStalls = 0;
let onBridge = '';
let bridgeExit = null;
let bridgeEntry = null;
let boardedAt = -60;
let currentLeg = '';

async function move(state) {
  if (state.overlay) return 'overlay';
  if (state.dialog) {
    const option = chooseDialog(state);
    if (option) await tap('.dialog:not(.hidden) .choice', option.index);
    else await tap('.dialog:not(.hidden) p');
    await wait(120);
    return 'dialog';
  }
  if (state.mode === 'dead' || state.launched) { await wait(380); return state.launched ? 'gust' : 'recovering'; }
  if (state.hp < state.maxHp * 0.38 && state.time - lastHeal > 4) {
    if (await tap('.actions .b-use')) lastHeal = state.time;
  }
  if (state.drawing) {
    if (state.mode === 'foot') {
      await face(state, state.drawing.next);
      await tap('.actions .b-board');
      return 'mount-at-pennant';
    }
    if (state.river === state.drawing.id) await wait(440);
    else await stick(state, state.drawing.next, 330, 0.8);
    return 'draw-wind-road';
  }
  if (state.step === 'mq02/4' && state.firstRoad && !state.firstPassenger) {
    await wait(380);
    return 'wait-for-first-passenger';
  }
  const bridge = !state.place && onBridge && bridgeExit ? { id: onBridge, kind: 'rope', pos: bridgeEntry,
    exit: bridgeExit, goal: bridgeExit, onWay: true } : null;
  const route = state.walking ?? bridge ?? state.marker;
  const prompt = state.prompt;
  const nearTask = prompt && (!route || horizontal(prompt.pos, route.goal) < 8 || horizontal(prompt.pos, route.pos) < 5);
  const welcome = prompt && ['oda', 'maren', 'tam', 'pim', 'corwin', 'ilse', 'nan', 'suli', 'hesk'].includes(prompt.id);
  if (prompt && (nearTask || welcome) && !(prompt.id === lastPrompt && state.time - lastPromptTime < 4)) {
    if (await tap('.prompt:not(.hidden)')) {
      lastPrompt = prompt.id;
      lastPromptTime = state.time;
      await wait(140);
      return `use:${prompt.id}`;
    }
  }

  const openingRam = state.step === 'mq01/1' && state.position[0] < -202;
  const vent = state.goatfellReturn;
  if (state.step === 'mq02/2' && state.place === 'goatfell' && state.slivers >= 2 && vent &&
      state.position[2] > vent[2] - 4 && state.position[0] > vent[0] - 1.1) {
    await stick(state, [Math.max(state.position[0], vent[0] + 4.6), state.position[1], vent[2] - 5.5], 560);
    return 'go-around-return-vent';
  }
  const walkingIntro = state.step === 'mq01/2' || state.step === 'mq01/3';
  const fight = state.actors.filter((enemy) => Math.abs(enemy.y - state.position[1]) < 6 &&
      (openingRam ? enemy.group === 'westgate_road' : !walkingIntro && enemy.engaged && (state.step !== 'mq01/1' || enemy.group === 'westgate_duel')))
    .sort((a, b) => horizontal([a.x, a.y, a.z], state.position) - horizontal([b.x, b.y, b.z], state.position))[0];
  if (fight && horizontal([fight.x, fight.y, fight.z], state.position) < (openingRam ? 29 : 13) && state.mode === 'foot') {
    const target = [fight.x, fight.y, fight.z];
    const distance = horizontal(target, state.position);
    const facing = await face(state, target);
    if (distance > 3.4) await stick(facing, target, 150, 0.78);
    if (distance < 7 && state.time - lastAttack > 0.32) {
      const special = fight.kind === 'goat' || fight.kind === 'wisp' || /ram|puff|charge/.test(fight.attack);
      const usedGust = special && /^mq(0[4-9]|10)/.test(state.step) && await tap('.actions .b-skill', 0, 70);
      if (usedGust || await tap('.actions .b-attack', 0, 80)) lastAttack = state.time;
    }
    return `fight:${fight.def}`;
  }

  if (!route) { await wait(240); return 'no-marker'; }
  const distance = horizontal(state.position, route.pos);
  const airWay = route.kind === 'river' || route.kind === 'glide' || route.kind === 'updraft' || route.kind === 'glow';
  if (state.river && airWay && state.river === route.id && route.kind !== 'glow' &&
      (route.kind !== 'updraft' || state.position[1] < route.exit[1] - 10)) {
    currentLeg = route.id;
    await wait(430);
    return `flow:${state.river}`;
  }
  if (state.airborne && state.mode === 'board' && !route.kind && horizontal(state.position, route.goal) < 20) {
    if (state.river) {
      await wait(250);
      return 'leave-current';
    }
    await tap('.actions .b-board');
    return 'land';
  }
  if (state.airborne && state.mode !== 'board' && route.kind === 'glide' && state.time - boardedAt > 1.1) {
    if (await tap('.actions .b-board')) boardedAt = state.time;
    return 'catch-board';
  }
  if (airStalls >= 3 && state.mode === 'board' && state.airborne && !state.river) {
    const yaw = bearing(state, route.exit) - Math.PI * 0.48;
    const away = [state.position[0] + Math.sin(yaw) * 9, state.position[1], state.position[2] + Math.cos(yaw) * 9];
    await stick(state, away, 770);
    return 'carve-off-cliff';
  }
  const nearFloor = state.floor !== null && state.position[1] - state.floor < 1.45;
  if ((!state.airborne || nearFloor) && state.mode === 'board' && (!airWay || (distance > 13 && !state.river && currentLeg !== route.id))) {
    await tap('.actions .b-board');
    return 'foot';
  }
  if (airWay && distance < 5 && state.mode === 'foot' && state.time - boardedAt > 1.1) {
    const faced = await face(state, route.exit);
    if (await tap('.actions .b-board')) {
      boardedAt = state.time;
      currentLeg = route.id;
      if (route.kind === 'glide' && faced.support) await tap('.actions .b-jump');
      return `board:${route.kind}`;
    }
  }

  let target = route.pos;
  const tam = state.pins[2];
  if (state.support === 'kitewick_deck' && tam && state.step.startsWith('mq02/') && horizontal(route.goal, tam) < 1.4) {
    // Use the open front apron when the straight marker crosses the workshop wall.
    const dx = state.position[0] - tam[0];
    const apron = tam[2] + 4.15;
    if (Math.abs(dx) > 1.18) {
      target = state.position[2] < apron - 0.75
        ? [state.position[0] + Math.sign(dx) * 0.55, state.position[1], apron]
        : [tam[0], state.position[1], apron];
    }
  }
  const glass = state.pins[3];
  if (state.step === 'mq02/2' && state.place === 'goatfell' && glass && horizontal(route.goal, glass) < 1 &&
      state.position[2] > glass[2] + 0.2 && state.position[0] > glass[0] + 1.3) {
    // Approach the first broken line on the clear side of the return vent.
    target = [Math.max(state.position[0], glass[0] + 4.4), glass[1], glass[2] - 0.4];
  }
  if (route.kind === 'rope' && (distance < 2.4 || route.onWay) && onBridge !== route.id) {
    onBridge = route.id;
    bridgeEntry = route.pos;
    bridgeExit = route.exit;
  }
  if (onBridge && route.id === onBridge && bridgeExit) {
    const span = horizontal(bridgeEntry, bridgeExit);
    const extension = span > 2 ? 1.8 / span : 0;
    target = [bridgeExit[0] + (bridgeExit[0] - bridgeEntry[0]) * extension, bridgeExit[1],
      bridgeExit[2] + (bridgeExit[2] - bridgeEntry[2]) * extension];
  } else if (route.id !== onBridge) { onBridge = ''; bridgeEntry = bridgeExit = null; }
  if (state.mode === 'board' && (distance < 5 || state.airborne) && airWay) target = route.exit;

  const remaining = horizontal(state.position, target);
  if (remaining < 0.65) { await wait(220); return 'at-marker'; }
  if (walkStalls > 0 && state.mode === 'foot' && !state.airborne) {
    if (route.kind !== 'rope') {
      const detour = await safeFootHeading(state, target);
      if (detour) { await stick(state, detour, 410); return 'walk-around'; }
    }
    const side = walkStalls % 2 ? 0.87 : -0.87;
    const yaw = bearing(state, target) + side;
    await tap('.actions .b-jump');
    await stick(state, [state.position[0] + Math.sin(yaw) * 6, state.position[1], state.position[2] + Math.cos(yaw) * 6], 330);
    return 'recover-path';
  }
  await stick(state, target, clamp(remaining * 66, 95, 690), remaining < 2 ? 0.58 : 1);
  return `move:${route.kind ?? 'objective'}`;
}

try {
  mark('browser', { session, existing, origin: url.origin });
  if (existing) {
    assert.equal(await page.eval('location.href'), url.href);
    latest = await sample();
    assert(latest && !latest.title, 'Resume requires a journey already running in this browser');
    mark('resumed-live', { state: latest });
  } else {
    await page.viewport(W, H, 2);
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await page.open(url.href);
    assert.equal(await page.eval('location.origin'), url.origin);
    latest = await startReady(45000, async () => {
      const state = await sample();
      return state?.title ? state : null;
    });
    assert(latest.overlay);
    assert.equal(await page.eval('document.querySelector(".tt-btns .tt-btn.gold")?.textContent'), 'Begin your journey',
      'A clean session shows the new-journey button, before considering the new save created behind the title');
    mark('title', { state: latest });
    await screen('title');
    assert.equal(await tap('.tt .tt-btn.gold'), true);
    latest = await startReady(15000, async () => {
      const state = await sample();
      return state && !state.title && !state.overlay ? state : null;
    });
    mark('began', { state: latest });
  }
  assert.equal(latest.scheme, 'touch');
  const end = performance.now() + minutes * 60000;
  let progressAt = latest.time;
  let photoAt = 0;
  let previousAction = '';
  while (!stop && performance.now() < end) {
    latest = await sample();
    if (latest.done || errors.length) break;
    if (latest.step !== lastStep) {
      lastStep = latest.step;
      progressAt = latest.time;
      changes.push({ step: lastStep, time: latest.time, position: latest.position, objective: latest.objective });
      mark('chapter', changes.at(-1));
      await screen(lastStep || 'between-chapters');
    }
    const description = `${latest.step}|${latest.objective}|${latest.marker?.id}|${latest.marker?.name}`;
    if (!descriptors.has(description)) {
      descriptors.add(description);
      progressAt = latest.time;
      mark('objective', { state: latest });
    }
    if (latest.time - photoAt > 30) { photoAt = latest.time; await screen(`t${Math.round(photoAt)}-${lastStep}`); }
    const still = lastPos && horizontal(latest.position, lastPos) < 0.42;
    if (still && !latest.airborne && previousAction.startsWith('move:')) noProgress++;
    else noProgress = 0;
    if (still && latest.airborne && previousAction.startsWith('move:')) airStalls++;
    else if (previousAction !== 'carve-off-cliff' || !still) airStalls = 0;
    walkStalls = noProgress >= 3 ? (walkStalls + 1) || 1 : 0;
    lastPos = latest.position;
    if (latest.time - progressAt > 125) {
      mark('blocker', { since: progressAt, state: latest, input: previousAction });
      break;
    }
    previousAction = await move(latest);
    mark('sample', { input: previousAction, state: latest });
  }
  await screen(latest.done ? 'home' : 'last');
  mark(stop ? 'stopped' : 'finished', { state: latest, chapters: changes.length, errors });
} finally {
  writeFileSync(join(output, 'summary.json'), JSON.stringify({ build: url.href, category: 'assisted read-only sensing and ordinary touch inputs',
    session, existing, minutes, changes, last: latest, errors }, null, 2) + '\n');
  page.close();
  if (!keep) await closeSession(session);
}
