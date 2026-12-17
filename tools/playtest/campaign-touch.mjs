// Guided campaign play using only the game's ordinary touch controls.
// Usage: node tools/playtest/campaign-touch.mjs http://127.0.0.1:5396/ /tmp/campaign-touch [minutes] [--landscape]
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { appendFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const options = process.argv.slice(2);
const landscape = options.includes('--landscape');
const [address, output, limit = '45', extra] = options.filter((option) => option !== '--landscape');
const url = new URL(address);
const minutes = Number(limit);
assert(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && url.port);
assert(!url.search && !url.hash && !url.username && !url.password, 'Open the ordinary title screen on a private origin');
assert(output && !extra && Number.isFinite(minutes) && minutes > 0, 'Supply an output directory and a run length in minutes');
for (const key of ['AGENT_BROWSER_RESTORE', 'AGENT_BROWSER_RESTORE_SAVE', 'AGENT_BROWSER_INIT_SCRIPTS', 'AGENT_BROWSER_SESSION_NAME']) delete process.env[key];
if (process.env.CAMPAIGN_TOUCH_PROFILE) process.env.AGENT_BROWSER_PROFILE = resolve(process.env.CAMPAIGN_TOUCH_PROFILE);
else delete process.env.AGENT_BROWSER_PROFILE;
process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS = String((minutes + 15) * 60000);
mkdirSync(output, { recursive: true });

const layout = landscape ? 'landscape' : 'portrait';
const [W, H] = landscape ? [874, 402] : [402, 874];
const stickOrigin = landscape ? [120, H - 104] : [92, H - 128];
const lookOrigin = landscape ? [Math.round(W * 0.64), Math.round(H * 0.40)] : [295, 357];
const existing = process.env.CAMPAIGN_TOUCH_RESUME === '1';
const liveEndpoint = process.env.CAMPAIGN_TOUCH_CDP ? new URL(process.env.CAMPAIGN_TOUCH_CDP) : null;
const continueFromTitle = process.env.CAMPAIGN_TOUCH_CONTINUE === '1';
const keep = process.env.CAMPAIGN_TOUCH_KEEP === '1';
const plainTam = process.env.CAMPAIGN_TOUCH_PLAIN_TAM === '1';
const stopAt = process.env.CAMPAIGN_TOUCH_STOP_AT || '';
// Optional second check only after the recorded journey reaches its goal.
const verifyContinue = process.env.CAMPAIGN_TOUCH_VERIFY_CONTINUE === '1';
let revisit;
const session = process.env.CAMPAIGN_TOUCH_SESSION ?? `sky-campaign-${randomUUID()}`;
assert(!existing || process.env.CAMPAIGN_TOUCH_SESSION, 'Resume requires the name of an existing campaign browser');
assert(!liveEndpoint || (existing && liveEndpoint.protocol === 'ws:' &&
  ['127.0.0.1', 'localhost', '[::1]'].includes(liveEndpoint.hostname)), 'An explicit CDP endpoint is only for a local live resume');
assert(!continueFromTitle || (!existing && process.env.CAMPAIGN_TOUCH_PROFILE), 'Continue requires the retained profile and a fresh title connection');
if (!existing && !process.env.AGENT_BROWSER_PROFILE) {
  process.env.AGENT_BROWSER_PROFILE = mkdtempSync(join(tmpdir(), 'sky-campaign-profile-'));
}
let connection;
let page;
const errors = [];
const consoleLog = [];
const changes = [];
const descriptors = new Set();
let latest = null;
let traces = 0;
const start = performance.now();
let outcome = 'driver-error';
let navigationStart;
let titleReady;
let inputReady;
let stop = false;
process.on('SIGINT', () => { stop = true; });
const mark = (kind, detail = {}) => {
  const row = { seconds: Number(((performance.now() - start) / 1000).toFixed(2)), kind, ...detail };
  appendFileSync(join(output, 'trace.ndjson'), JSON.stringify(row) + '\n');
  if (kind !== 'sample' && kind !== 'touch') console.log(JSON.stringify(row));
};

function logConsole(event) {
  if (event.method === 'Runtime.consoleAPICalled') {
    const { type, args } = event.params;
    const entry = { seconds: Number(((performance.now() - start) / 1000).toFixed(2)), type,
      text: args.map((arg) => arg.value ?? arg.description ?? '').join(' ') };
    consoleLog.push(entry);
    appendFileSync(join(output, 'console.ndjson'), JSON.stringify(entry) + '\n');
    return;
  }
  if (event.method !== 'Runtime.exceptionThrown') return;
  const information = event.params.exceptionDetails;
  errors.push(information.exception?.description ?? information.text);
  mark('exception', { error: errors.at(-1) });
}

// Read the HUD, authored marker, movement and nearby encounter state. This expression never acts on the game.
const SAMPLE = `(() => {
  const g = window.__dbg?.game;
  if (!g) return null;
  const p = g.player, q = g.rpg.trackedQuest, route = g.director.waypoint;
  const progress = q ? g.rpg.quests.progress(q.id) : null;
  const beat = progress ? g.rpg.quests.currentStep(progress)?.id ?? '' : '';
  const routeWay = route?.wayId ? g.zone.ways.ways.find((way) => way.id === route.wayId) : null;
  const entry = routeWay && route?.exit
    ? (routeWay.from.pos.distanceToSquared(route.exit) < routeWay.to.pos.distanceToSquared(route.exit) ? routeWay.to.pos : routeWay.from.pos)
    : route?.pos;
  let ribbonAim = null;
  let ribbon = null;
  if (routeWay?.kind === 'glow' && route?.exit) {
    const points = routeWay.to.pos.distanceToSquared(route.exit) < routeWay.from.pos.distanceToSquared(route.exit)
      ? routeWay.path : [...routeWay.path].reverse();
    ribbon = points.map((point) => point.toArray());
    let closest = 0;
    for (let i = 1; i < points.length; i++) {
      if (points[i].distanceToSquared(p.pos) < points[closest].distanceToSquared(p.pos)) closest = i;
    }
    ribbonAim = points[Math.min(closest + 2, points.length - 1)].toArray();
  }
  const real = g.director.prompt;
  const visible = (selector) => document.querySelector(selector)?.innerText ?? '';
  const actions = [...document.querySelectorAll('.dialog:not(.hidden) .choice')].map((node, index) =>
    !node.offsetWidth ? null : { index, text: node.innerText, classes: node.className }).filter(Boolean);
  const get = (id) => (g.sites.interactable(id)?.pos ?? g.sites.pos(id))?.toArray() ?? null;
  const place = g.zone.ways.placeOf(p.pos, p.platform?.id ?? null);
  const walking = place && q?.id === 'mq01' && q.stepIndex >= 2
    ? g.zone.ways.route(place, ['kitewick_deck'], { board: false, origin: p.pos })?.[0] : null;
  const headingHome = q?.id === 'mq10' && q.stepIndex === 4 && g.rpg.flag('kitewick_home');
  const homeGangway = headingHome && p.platform?.id === 'kitewick_deck'
    ? g.zone.ways.ways.find(way => way.id === 'kitewick:gangway_west' && way.open()) : null;
  const homeWind = headingHome ? g.flows.river('orchard_brisa_home') : null;
  const homeRoad = homeWind?.active ? homeWind.pts.map(point => point.toArray()) : null;
  const draft = g.zone.windRoads.active;
  const lookoutLift = g.zone.ways.ways.find((way) => way.id === 'windfall_updraft')?.from.pos.toArray() ?? null;
  const windfall = route?.wayId === 'kite_return' && place === 'windfall' ? g.zone.isl('windfall').def : null;
  const pond = windfall?.ponds?.[0];
  const windfallShore = pond ? (() => {
    const x = windfall.x + pond.x, z = windfall.z + pond.z;
    if (Math.abs(p.pos.x - x) > pond.r + 2 || p.pos.z < z || p.pos.z > z + pond.r + 1.8 || p.pos.y > windfall.y + 0.45) return null;
    const bank = z + pond.r + 2.8;
    return [p.pos.x, g.physics.groundY(p.pos.x, bank, windfall.y + 4, 8) ?? windfall.y, bank];
  })() : null;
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
    .map((e) => {
      const aim = g.combat.aimPoint(e, g.rig.aimOrigin, p.pos.clone());
      return { id: e.id, group: e.spawnId, kind: e.kind, def: e.defId, x: e.pos.x, y: e.pos.y, z: e.pos.z, hp: e.hp,
        engaged: e.engaged, attack: e.attackId, rank: e.rank, state: e.state, tell: e.stateDur - e.stateTime,
        velocity: e.vel.toArray(), aim: aim.toArray(), visible: g.physics.lineOfSight(g.rig.aimOrigin, aim) };
    });
  const diversion = beat === 'raid' && place === 'windfall' ? 'windfall_raider_sail'
    : beat === 'boarding' && p.platform?.id === 'mossback' ? 'mossback_approach_line' : null;
  const aimTargets = beat === 'kites' ? g.zone.targets.filter((target) => target.alive).map((target) => target.pos.toArray()) : [];
  const arenaVane = beat === 'keelwarden' ? get('rootvault_turn_wind') : null;
  const keelCenter = arenaVane && place === 'rootvault_heart' ? get('rootvault_heart') : null;
  const zephra = beat === 'vane' && g.combat.enemies.find((enemy) => enemy.kind === 'zephra' && enemy.alive && enemy.fx.openLock >= 0);
  const collar = zephra && g.combat.aimPoint(zephra, g.rig.aimOrigin, p.pos.clone());
  const town = beat === 'launch' ? g.zone.kitewick : null;
  const launch = town ? { phase: town.state.phase, leading: town.state.leading, local: town.node.worldToLocal(p.pos.clone()).toArray(),
    pier: town.node.localToWorld(new p.pos.constructor(20, 0.05, -0.2)).toArray(),
    air: town.node.localToWorld(new p.pos.constructor(31, 2.4, 0.9)).toArray() } : null;
  const recall = g.rpg.flag('shrine_gale_recall');
  const galeVane = beat === 'shrines' && place === 'shrine_gale' && !g.rpg.flag('shrine_order:gale') &&
    ((!g.rpg.flag('shrine_gale_aligned') && !g.rpg.flag('shrine_gale_ready')) ||
     (recall === 1 && g.combat.groupAlive('shrine_gale_warden'))) ? get('shrine_gale_vane') : null;
  const galeCircuit = beat === 'shrines' && g.flows.river('shrine_gale_circuit');
  const gale = galeCircuit?.active ? { start: galeCircuit.pts[0].toArray(), approach: galeCircuit.pts[2].toArray(),
    check: (recall ? recall === 3 : g.rpg.flag('shrine_gale_check')) ? get('shrine_gale_finish') : get('shrine_gale_check') } : null;
  const beforeEmberTow = beat === 'shrines' && place === 'shrine_ember' && !g.rpg.flag('shrine_ember_tow_started');
  const shrineCenter = beat === 'shrines' && place?.startsWith('shrine_') ? g.zone.ways.place(place)?.pos.toArray() : null;
  const emberDefense = place === 'shrine_ember' && !g.rpg.flag('shrine_ember_ready');
  const shrineClear = !!shrineCenter && (g.rpg.shrineOrder.includes(place.slice(7)) ||
    (!emberDefense && g.combat.groupAlive(place + '_warden') === 0));
  const galeDanger = place === 'shrine_gale' && !shrineClear ? g.combat.offscreenDangers(() => false)[0] : null;
  const incoming = galeDanger ? { pos: galeDanger.pos.toArray(), eta: galeDanger.eta, attack: galeDanger.attackId } : null;
  const mossbackTow = q?.id === 'mq07' && beat === 'land' ? g.flows.river('great_updraft') : null;
  const mossbackLanding = mossbackTow ? (() => {
    const flow = { strength: 0, vel: new p.pos.constructor(), center: new p.pos.constructor() };
    g.flows.sample(p.pos, flow, p.currentRiver);
    return { active: mossbackTow.active, inWake: flow.id === 'great_updraft' && flow.kind === 'river',
      mouth: mossbackTow.pts[0].toArray(), meadow: get('hint_mossback_landed') };
  })() : null;
  const echoDeck = route?.wayId === 'kitewick:echo' ? g.zone.kitewick?.node : null;
  const echoAligned = !!echoDeck && !!g.flows.river('kitewick_echo_return')?.alignedEntry;
  const echoRail = echoAligned && routeWay
    ? routeWay.from.pos.clone().addScaledVector(routeWay.to.pos.clone().sub(routeWay.from.pos).setY(0).normalize(), -1.1).toArray()
    : echoDeck?.localToWorld(new p.pos.constructor(24.1, 0.05, -2.7)).toArray() ?? null;
  const echoAway = echoDeck?.localToWorld(new p.pos.constructor(61, 3, -2.7)).toArray() ?? null;
  const echoWind = route?.wayId === 'kitewick_echo_return' ? g.flows.river('kitewick_echo_return') : null;
  const echoReturn = echoWind ? {
    start: echoWind.pts[0].toArray(), heading: echoWind.pts[1].toArray(), inside: echoWind.pts[0].clone()
      .addScaledVector(echoWind.pts[1].clone().sub(echoWind.pts[0]).setY(0).normalize(), -0.65).toArray(),
  } : null;
  const heskWind = q?.id === 'mq08' && beat === 'hesk' ? g.flows.river('gale_ring_4') : null;
  const heskRoad = heskWind ? { mouth: heskWind.pts[0].toArray(), dockSide: heskWind.pts.at(-1).toArray(), dock: get('hesk') } : null;
  const gullWind = route?.wayId?.startsWith('gull_departure') ? g.flows.river(route.wayId) : null;
  // A second boarding can put us one floor below the last gunner.
  const returnToDeck = q?.id === 'mq09' && (q.stepIndex === 1 || q.stepIndex === 2) && route?.target?.y > p.pos.y + 1;
  const gull = (gullWind || returnToDeck) && p.platform?.id === 'cinder_gull' ? p.platform.object : null;
  const gullExit = gull ? (() => {
    const local = gull.worldToLocal(p.pos.clone());
    const vent = g.sites.interactable('gull_vent');
    const holdVent = vent?.canUse?.() && Math.abs(local.y - vent.local.y) < 1.1 ? vent.pos.toArray() : null;
    const gallery = local.y > -0.17 && local.z < -7 && Math.abs(local.x) > 6.5
      ? local.clone().set(Math.sign(local.x) * 8.15, 0, -6.4) : null;
    let approach = null;
    for (const [stairId, upperId] of [['gull_hold_way', 'gull_gundeck'], ['gull_gundeck_way', 'gull_deck']]) {
      const stairs = g.sites.get(stairId).local;
      const upper = g.sites.get(upperId).local;
      const highZ = stairs.z + 3.75;
      const lowerY = 2 * stairs.y - upper.y;
      const lowZ = stairs.z - 3.75;
      const onRamp = Math.abs(local.x - stairs.x) < 2.75 && local.z > lowZ - 0.5 && local.z < highZ + 0.65;
      if (local.y >= upper.y - 0.15 && !onRamp) continue;
      const rise = Math.max(0, Math.min(1, (local.z - lowZ) / 7.5));
      const underRamp = local.y < lowerY + (upper.y - lowerY) * rise - 0.65;
      approach = stairs.clone();
      if (underRamp) approach.set(stairs.x, lowerY, lowZ - 1.3);
      else if (Math.abs(local.x - stairs.x) > 1.35 && local.z < lowZ + 0.85) approach.set(stairs.x, local.y, local.z);
      else approach.set(stairs.x, upper.y, highZ + 1.6);
      break;
    }
    if (!gullWind) return approach ? { stairs: gull.localToWorld(approach).toArray() } : null;
    const mouth = gull.worldToLocal(routeWay.from.pos.clone());
    const rail = g.sites.get(mouth.x < 0 ? 'gull_off_port' : 'gull_off_starboard').local;
    const side = Math.sign(rail.x);
    const footZ = rail.z - 3.4;
    const stageZ = rail.z - 0.45;
    const oppositeStage = local.y > 0.82 && side * local.x < -7.1 && local.z > footZ;
    const onStage = side * local.x > 7.05 && local.y > rail.y - 0.14 && local.z > stageZ - 0.27;
    const ramp = !approach && !onStage ? rail.clone().setX(side * 8.1) : null;
    if (ramp) {
      if (oppositeStage) ramp.set(-side * 8.1, 0, footZ);
      else if (Math.abs(local.x - ramp.x) > 0.72 || local.z < footZ - 0.62 || local.z > rail.z + 0.65) ramp.setY(0).setZ(footZ);
      else ramp.setZ(stageZ);
    }
    const lane = onStage && Math.abs(local.z - rail.z) > 0.43 ? rail.clone().setX(side * Math.max(8.1, side * local.x)) : null;
    return { vent: holdVent, gallery: gallery ? gull.localToWorld(gallery).toArray() : null,
      stairs: approach ? gull.localToWorld(approach).toArray() : null,
      ramp: ramp ? gull.localToWorld(ramp).toArray() : null, lane: lane ? gull.localToWorld(lane).toArray() : null,
      onStage, rail: routeWay.from.pos.toArray(), wind: gullWind.pts[1].toArray() };
  })() : null;
  const galeRoad = route?.wayId === 'gale_road' ? g.flows.river('gale_road') : null;
  const crownEntry = galeRoad ? { mouth: galeRoad.pts[0].toArray(), heading: galeRoad.pts[2].toArray() } : null;
  const odaActive = beat === 'last_ride' && route?.target && ['oda_ride_watch', 'oda_ride_finish']
    .some((id) => g.sites.pos(id)?.distanceToSquared(route.target) < 1);
  const odaRoad = odaActive && g.flows.river('orchard_overpass');
  const oda = odaRoad ? { start: odaRoad.pts[0].toArray(), approach: odaRoad.pts[2].toArray() } : null;
  let gear = [];
  if (q && ['mq08', 'mq09', 'mq10'].includes(q.id) && p.mode === 'foot' && !g.rpg.dialog.current) {
    const pack = g.rpg.inventory.list().filter((item) => item.equippable);
    for (const [slot, candidates] of [
      ['melee', ['glaive_tempest', 'glaive_heights', 'glaive_keel']],
      ['charm', ['charm_ironlung', 'charm_keelheart']],
    ]) {
      const current = candidates.indexOf(g.rpg.equipped[slot]?.itemId);
      const upgrades = current < 0 ? candidates : candidates.slice(0, current);
      const option = upgrades.map((id) => pack.find((item) => item.itemId === id)).find(Boolean);
      if (option) gear.push(option.name);
    }
  }
  return { time: g.time, layout: g.hud.layout, scheme: g.input.scheme, overlay: g.overlay, title: !!document.querySelector('.tt'),
    position: p.pos.toArray(), velocity: p.vel.toArray(), yaw: g.rig.yaw, facing: p.yaw, pitch: g.rig.pitch, airborne: !p.grounded,
    mode: p.mode, launched: p.launched, support: p.platform?.id ?? null, place, river: p.currentRiver ?? '', onGlow: p.onGlow,
    hp: g.rpg.hp, maxHp: g.rpg.maxHp, stamina: p.stamina,
    skillReady: p.skillReady >= 1 && !!p.skillName,
    floor: g.physics.groundY(p.pos.x, p.pos.z, p.pos.y + 0.6, 3),
    level: g.rpg.level, marks: g.rpg.marks, board: g.rpg.equipped.board?.itemId ?? '', melee: g.rpg.equipped.melee?.itemId ?? '', gear,
    beat, diversion: diversion ? { id: diversion, pos: get(diversion) } : null, aimTargets, arenaVane, keelCenter, collar: collar ? collar.toArray() : null,
    launch, gale, galeVane, mossbackLanding, echoRail, echoAway, echoAligned, echoReturn, heskRoad, gullExit, crownEntry, homeRoad, oda, beforeEmberTow, shrineCenter, shrineClear, incoming,
    firstPerson: p.firstPerson, eye: g.engine.camera.position.toArray(), aimBlend: g.rig.fp,
    step: q ? q.id + '/' + q.stepIndex : '', objective: visible('.tracker'), hint: visible('.hint.show'), dialog: g.rpg.dialog.current?.npcId ?? null,
    prompt: real ? { id: real.id, kind: real.kind, name: real.name, pos: real.pos.toArray() } : null,
    marker: route ? { id: route.wayId ?? '', kind: route.kind, pos: route.pos.toArray(), goal: (route.target ?? route.pos).toArray(),
      entry: entry?.toArray(), exit: (route.exit ?? route.pos).toArray(), onWay: route.onWay, name: route.label, final: route.finalLabel, ribbonAim, ribbon } : null,
    walking: homeGangway ? { id: homeGangway.id, kind: 'rope', pos: homeGangway.to.pos.toArray(), entry: homeGangway.to.pos.toArray(),
      exit: homeGangway.from.pos.toArray(), goal: route?.target?.toArray() ?? homeGangway.from.pos.toArray() }
      : walking?.kind === 'rope' ? { id: walking.way.id, kind: 'rope', pos: walking.from.pos.toArray(), entry: walking.from.pos.toArray(),
        exit: walking.to.pos.toArray(), goal: route?.target?.toArray() ?? walking.to.pos.toArray() } : null,
    drawing: line && next ? { id: line.id, next, end: draft.definition.end.toArray(), progress: draft.progress } : null,
    goatfellReturn, lookoutLift, windfallShore,
    actors: nearby, actions, firstRoad: g.rpg.flag('first_road_drawn') > 0, firstPassenger: g.rpg.flag('first_road_passenger') > 0,
    slivers: g.rpg.inventory.count('windglass'), patch: g.rpg.boardPatch,
    pins: ['oda', 'maren', 'tam', 'windglass_line_1', 'windglass_line_2', 'kite_run_pennant', 'kitewick_helm'].map(get),
    done: g.rpg.quests.isComplete('mq10'),
    ending: ['boss_defeated:vane', 'zephra_lock', 'kitewick_home', 'brisa_home_road_taken', 'oda_last_ride'].map((flag) => g.rpg.flag(flag)),
    storage: Object.keys(localStorage), seen: visible('.hint:not(.hidden)') };
})()`;

const sample = () => page.eval(SAMPLE, 6000);
const touch = (type, points) => page.send('Input.dispatchTouchEvent', { type, touchPoints: points });
const point = (x, y, id = 1) => ({ x: Math.round(x), y: Math.round(y), id });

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

function riderAligned(state, yaw, tolerance) {
  if (Math.abs(angle(state.facing - yaw)) >= tolerance) return false;
  const [vx, , vz] = state.velocity;
  return Math.hypot(vx, vz) <= 2 || Math.abs(angle(Math.atan2(vx, vz) - yaw)) < tolerance;
}

function approachPoint(entry, exit, setback) {
  const span = Math.max(0.2, horizontal(entry, exit));
  return [entry[0] - (exit[0] - entry[0]) * setback / span,
    entry[1], entry[2] - (exit[2] - entry[2]) * setback / span];
}

async function face(state, target, pitch = -0.14, yawTolerance = 0.27) {
  const yaw = angle(bearing(state, target) - state.yaw);
  const dy = pitch - state.pitch;
  if (Math.abs(yaw) > yawTolerance || Math.abs(dy) > 0.32) {
    await drag('look', ...lookOrigin, clamp(-yaw * 62, -153, 86), clamp(-dy * 86, -88, 88), 25);
    return sample();
  }
  return state;
}

async function aimCrossbow(state, target, tolerance = 0.025) {
  const yaw = Math.atan2(target[0] - state.eye[0], target[2] - state.eye[2]);
  const pitch = Math.atan2(target[1] - state.eye[1], horizontal(target, state.eye));
  const turn = angle(yaw - state.yaw), elevation = pitch - state.pitch;
  if (Math.abs(turn) <= tolerance && Math.abs(elevation) <= tolerance) return true;
  await drag('aim', ...lookOrigin, clamp(-turn * 120, -153, 86), clamp(-elevation * 142, -88, 88), 20);
  return false;
}

async function stick(state, target, duration, strength = 1) {
  const yaw = angle(bearing(state, target) - state.yaw);
  await drag('stick', ...stickOrigin, -Math.sin(yaw) * 58 * strength, -Math.cos(yaw) * 58 * strength, duration);
}

async function directionalDodge(state, target) {
  const dodge = await hitPoint('.actions .b-dodge');
  if (!dodge) return false;
  const side = angle(bearing(state, target) - state.yaw);
  const [x, y] = stickOrigin;
  const direction = point(x - Math.sin(side) * 58, y - Math.cos(side) * 58);
  mark('touch', { action: 'directional-dodge', stick: stickOrigin, toward: [direction.x, direction.y], at: dodge.map(Math.round) });
  await touch('touchStart', [point(x, y)]);
  try {
    await touch('touchMove', [direction]);
    await wait(25);
    await touch('touchStart', [direction, point(...dodge, 2)]);
    await wait(65);
  } finally { await touch('touchEnd', []); }
  return true;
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

async function planOnFoot(target) {
  return page.eval(`(() => {
    const g = window.__dbg.game, p = g.player.pos, physics = g.physics, Vector = p.constructor;
    const goal = ${JSON.stringify(target)};
    const step = 0.9, key = (x, z) => x + ',' + z;
    const heuristic = (x, y, z) => Math.hypot(x - goal[0], z - goal[2]) + Math.abs(y - goal[1]) * 1.25;
    const neighbors = [[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]];
    const origin = { ix: 0, iz: 0, x: p.x, y: p.y, z: p.z, cost: 0, h: heuristic(p.x,p.y,p.z), prev: null };
    const seen = new Map([[key(0,0), origin]]), open = [origin];
    let best = origin;
    for (let i = 0; open.length && i < 1050; i++) {
      open.sort((a,b) => b.cost + b.h - a.cost - a.h);
      const base = open.pop();
      if (base.h < best.h) best = base;
      if (base.h < 1.65) break;
      for (const [ix, iz] of neighbors) {
        const tx = base.ix + ix, tz = base.iz + iz;
        if (Math.hypot(tx,tz) > 39) continue;
        const id = key(tx,tz), old = seen.get(id);
        const x = p.x + tx * step, z = p.z + tz * step;
        const floor = physics.groundY(x,z,base.y + 1.35,2.85);
        if (floor === null || Math.abs(floor - base.y) > 0.97) continue;
        const y = floor + 0.045;
        if (physics.embeddedSpot(new Vector(x,y,z))) continue;
        const ray = new Vector(x - base.x, y - base.y, z - base.z);
        const distance = ray.length();
        const cost = base.cost + distance;
        if (old && old.cost <= cost) continue;
        ray.multiplyScalar(1 / distance);
        const horizontal = Math.hypot(ray.x,ray.z);
        const cross = [ray.z / horizontal, -ray.x / horizontal];
        let clear = true;
        for (const lane of [-0.29,0,0.29]) {
          for (const shoulder of [0.5,1.1,1.6]) {
            if (physics.cast(new Vector(base.x + cross[0] * lane, base.y + shoulder, base.z + cross[1] * lane), ray, distance + 0.13, 3) < 0) continue;
            clear = false; break;
          }
          if (!clear) break;
        }
        if (!clear) continue;
        const node = {ix:tx,iz:tz,x,y,z,cost,h:heuristic(x,y,z),prev:base};
        seen.set(id,node);
        open.push(node);
      }
    }
    const path = [];
    for (let at = best; at?.prev; at = at.prev) path.push([at.x,at.y,at.z]);
    return path.reverse();
  })()`, 8000);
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
  const wanted = choices.find((choice) => /orchard green|take the board|cast off|let the crew|go ahead|take us home, maren/i.test(choice.text));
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
let ropeApproach = null;
let boardedAt = -60;
let currentLeg = '';
let footPlan = [];
let footGoal = null;
let lastShot = -60;
let leavingLookoutLift = false;
let lastHop = -60;
let lastDodge = -60;
let mountedRibbon = null;
let glidingToHesk = false;
let ridingMossbackWake = false;
let heightsRunupReady = false;
let echoRunupReady = false;
let lastGearCheck = -60;

async function equipEarned(name) {
  const bag = '.mn[data-screen="bag"]:not(.hidden)';
  const item = `${bag} .grid [title=${JSON.stringify(name)}]`;
  const equip = `${bag} .mn-acts .gold:not(.off):not(:disabled)`;
  if (!await tap('.menus .mbtn:first-child')) return false;
  await wait(160);
  try {
    for (let attempt = 0; attempt < 6; attempt++) {
      if (await tap(item)) {
        await wait(220);
        return await tap(equip) && !(await sample()).gear.includes(name);
      }
      if (attempt === 0 && await tap(`${bag} .mn-list .chips .chip`, 1)) { await wait(180); continue; }
      const swipe = await page.eval(`(() => {
        const item = document.querySelector(${JSON.stringify(item)})?.getBoundingClientRect();
        const pane = document.querySelector(${JSON.stringify(`${bag} .mn-list`)});
        if (!pane) return null;
        const list = pane.getBoundingClientRect();
        const down = !item || item.bottom >= list.top + 12;
        const x = list.left + list.width * 0.75;
        const y = list.top + list.height * (down ? 0.78 : 0.28);
        return pane.contains(document.elementFromPoint(x, y)) ? [x, y, down ? -128 : 128] : null;
      })()`);
      if (!swipe) return false;
      await drag('scroll-bag', swipe[0], swipe[1], 0, swipe[2], 65);
      await wait(220);
    }
    return false;
  } finally {
    await tap(`${bag} .mn-x`);
    await wait(100);
  }
}

async function fireCrossbow(state, target, hold, tolerance) {
  if (!await aimCrossbow(state, target, tolerance)) return;
  if (state.time - lastShot < 0.32) { await wait(115); return; }
  if (await tap('.actions .b-attack', 0, hold)) lastShot = (await sample()).time;
}

async function trackChargedShot(enemyId = null, hold = 920) {
  const at = await hitPoint('.actions .b-attack');
  if (!at) return;
  const attack = point(...at, 2);
  let [x, y] = lookOrigin;
  mark('touch', { action: 'track-while-charging', at: at.map(Math.round), hold });
  await touch('touchStart', [point(x, y)]);
  try {
    await touch('touchStart', [point(x, y), attack]);
    const until = performance.now() + hold;
    while (!stop && performance.now() < until) {
      const aim = await page.eval(`(() => {
        const g = window.__dbg.game, origin = g.rig.aimOrigin;
        const id = ${JSON.stringify(enemyId)};
        if (id !== null && g.player.stamina >= 22 && g.combat.offscreenDangers(() => false).some((cue) => cue.eta >= 0 && cue.eta < 0.18)) return null;
        const target = g.combat.enemies.find((enemy) => enemy.alive && (id === null
          ? enemy.kind === 'zephra' && enemy.fx.openLock >= 0 : enemy.id === id));
        if (!target) return null;
        const delta = g.combat.aimPoint(target, origin, origin.clone()).sub(origin);
        if (id !== null) delta.addScaledVector(target.vel, Math.min(delta.length() / 75, 0.35));
        return [g.rig.yaw - Math.atan2(delta.x, delta.z), g.rig.pitch - Math.atan2(delta.y, Math.hypot(delta.x, delta.z)), g.input.aiming];
      })()`, 3000);
      if (!aim) break;
      const [yaw, pitch, aiming] = aim;
      const gain = aiming ? 0.007272 : Math.PI / 240;
      x = clamp(x + clamp(angle(yaw) * 0.62 / gain, -33, 33), 3, W - 3);
      y = clamp(y + clamp(pitch * 0.62 / (gain * 0.75), -47, 47), 105, H - 8);
      await touch('touchMove', [point(x, y), attack]);
      await wait(48);
    }
  } finally { await touch('touchEnd', []); }
  await wait(350);
}

async function jumpFromEchoPier(state, exit) {
  const faced = await face(state, exit, -0.18, 0.1);
  if (Math.abs(angle(bearing(faced, exit) - faced.yaw)) > 0.16) return 'align-echo-camera';
  const jump = await hitPoint('.actions .b-jump');
  if (!jump || !await tap('.actions .b-board')) return 'wait-for-echo-controls';
  const mounted = await sample();
  if (mounted.mode !== 'board') return 'wait-for-echo-board';
  const origin = point(...stickOrigin);
  const forward = point(stickOrigin[0], stickOrigin[1] - 58);
  mark('touch', { action: 'echo-running-jump', stick: stickOrigin, jump: jump.map(Math.round),
    departure: faced.position, facing: faced.facing, camera: faced.yaw });
  let reached = false;
  await touch('touchStart', [origin]);
  try {
    await touch('touchMove', [forward]);
    const runupDeadline = performance.now() + 950;
    do {
      await wait(35);
    } while (await page.eval('window.__dbg.game.time') - mounted.time < 0.28 && performance.now() < runupDeadline);
    await touch('touchStart', [forward, point(...jump, 2)]);
    await wait(55);
    await touch('touchEnd', [forward]);
    for (let attempts = 0; attempts < 36 && !stop; attempts++) {
      const progress = await sample();
      if (!progress || progress.mode !== 'board' || progress.position[1] < exit[1] - 3) break;
      if (horizontal(progress.position, exit) < 4) {
        reached = true;
        break;
      }
      await wait(95);
    }
  } finally { await touch('touchEnd', []); }
  if (reached) await tap('.actions .b-board');
  return reached ? 'echo-jump-crossed' : 'echo-jump-missed';
}

async function move(state) {
  if (state.overlay) { await wait(240); return 'overlay'; }
  if (state.dialog) {
    const option = chooseDialog(state);
    if (option) await tap('.dialog:not(.hidden) .choice', option.index);
    else await tap('.dialog:not(.hidden) p');
    await wait(120);
    return 'dialog';
  }
  if (state.mode === 'dead' || state.launched) { await wait(380); return state.launched ? 'gust' : 'recovering'; }
  if (state.gear?.length && !state.airborne && state.time - lastGearCheck > 9 &&
      !state.actors.some((enemy) => enemy.engaged && horizontal(state.position, [enemy.x, enemy.y, enemy.z]) < 11)) {
    lastGearCheck = state.time;
    const [name] = state.gear;
    const equipped = await equipEarned(name);
    mark('gear', { name, equipped });
    return 'choose-earned-gear';
  }
  if (state.hp < state.maxHp * 0.38 && state.time - lastHeal > 4) {
    if (await tap('.actions .b-use')) lastHeal = state.time;
  }
  if (state.incoming && state.mode === 'foot' && !state.airborne && state.incoming.eta < 0.31 &&
      state.stamina >= 22 && state.time - lastDodge > 1.25) {
    const source = bearing(state, state.incoming.pos);
    const sides = [source - Math.PI / 2, source + Math.PI / 2].map((yaw) => [
      state.position[0] + 3.5 * Math.sin(yaw), state.position[1], state.position[2] + 3.5 * Math.cos(yaw),
    ]).sort((a, b) => horizontal(a, state.shrineCenter) - horizontal(b, state.shrineCenter));
    for (const side of sides) {
      const safe = await safeFootHeading(state, side);
      if (safe && await directionalDodge(state, safe)) {
        lastDodge = state.time;
        return `dodge:${state.incoming.attack}`;
      }
    }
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
  if (state.launch && state.launch.phase !== 'moored') {
    const launch = state.launch;
    if (launch.leading || state.river.startsWith('kitewick_pilot_') || launch.phase === 'berth') {
      await wait(375);
      return 'hold-kitewick-bridle';
    }
    if (state.support === 'kitewick_deck' && state.mode === 'foot') {
      if (launch.local[0] > 15) {
        await tap('.actions .b-jump');
        await stick(state, launch.air, 160, 0.92);
        await tap('.actions .b-board');
      } else await stick(state, launch.pier, 540);
      return 'run-to-kitewick-pier';
    }
    if (state.mode === 'board' && launch.local[0] > 14 && launch.local[0] < 33) {
      await stick(state, launch.air, 260);
      return 'catch-kitewick-load';
    }
  }
  // Let the squadron carry the turn. A stick correction here steers
  // away from the arc and the player's set-down beyond the second flag.
  if (state.gale && state.river === 'shrine_gale_circuit') {
    await wait(215);
    return 'lead-swallows';
  }
  if (state.gale && state.place === 'shrine_gale') {
    if (state.mode === 'foot' && horizontal(state.position, state.gale.start) < 3) {
      await face(state, state.gale.approach);
      await tap('.actions .b-board');
    } else {
      const target = state.mode === 'board' ? state.gale.approach : state.gale.start;
      await stick(state, target, 355, 0.88);
    }
    return 'carry-gale-signal';
  }
  if (state.oda && (state.place === 'orchard1' || state.river === 'orchard_overpass')) {
    if (state.river === 'orchard_overpass') await wait(390);
    else if (state.mode === 'foot' && horizontal(state.position, state.oda.start) < 2.6) {
      await face(state, state.oda.approach);
      await tap('.actions .b-board');
    } else {
      const target = state.mode === 'board' ? state.oda.approach : state.oda.start;
      await stick(state, target, 340, 0.9);
    }
    return 'cross-orchard-with-oda';
  }
  if (state.step === 'mq02/4' && state.firstRoad && !state.firstPassenger) {
    await wait(380);
    return 'wait-for-first-passenger';
  }
  const bridge = !state.place && onBridge && bridgeExit ? { id: onBridge, kind: 'rope', pos: bridgeEntry,
    entry: bridgeEntry, exit: bridgeExit, goal: bridgeExit, onWay: true } : null;
  let route = state.walking ?? bridge ?? state.marker;
  if (state.mode === 'board' && mountedRibbon && mountedRibbon.id !== route?.id && horizontal(state.position, mountedRibbon.exit) > 2.4) {
    const { ribbon } = mountedRibbon;
    let nearest = 0;
    for (let i = 1; i < ribbon.length; i++) {
      if (horizontal(state.position, ribbon[i]) < horizontal(state.position, ribbon[nearest])) nearest = i;
    }
    if (state.onGlow || (state.position[1] >= ribbon[nearest][1] - 0.9 && horizontal(state.position, ribbon[nearest]) < 2.5)) {
      route = { ...mountedRibbon, ribbonAim: ribbon[Math.min(nearest + 2, ribbon.length - 1)] };
    }
  }
  if (state.mode !== 'board') mountedRibbon = null;
  const prompt = state.prompt;
  if (state.mossbackLanding && prompt?.id === 'mossback_horn' && await tap('.prompt:not(.hidden)')) {
    return 'use:mossback_horn';
  }
  // Earlier archives ask the player to wait at the wrong stop before
  // the first landing. Skirt the pier and climb the column again.
  if (state.mossbackLanding?.active && route?.id === 'mossback:heights_dock-board' &&
      state.position[0] > 112 && state.position[1] > 195) {
    if (state.mode === 'foot') await tap('.actions .b-board');
    else {
      const wake = state.mossbackLanding.mouth;
      const faceUp = await face(state,[105,wake[1],106],-.15,.17);
      await stick(faceUp,[105,wake[1],106],390,.95);
    }
    return 'move:rejoin-great-updraft';
  }
  if (state.step.startsWith('mq07/') && state.support === 'mossback' && route) {
    const walkShell = route.name === 'Walk up Mossback’s tail gangway';
    const jumpShell = route.name === 'Jump from Mossback’s nose onto the meadow';
    if (walkShell || jumpShell) {
      if (state.mode === 'board') await tap('.actions .b-board');
      else {
        if (jumpShell && !state.airborne && state.time - lastHop > 0.64 && await tap('.actions .b-jump')) lastHop = state.time;
        await stick(state, route.pos, clamp(horizontal(state.position, route.pos) * 115, 105, 460), 0.78);
      }
      return jumpShell ? 'move:jump-onto-mossback-meadow' : 'move:walk-mossback-tail-gangway';
    }
  }
  if (!state.mossbackLanding || state.mode !== 'board') ridingMossbackWake = false;
  if (state.mossbackLanding && state.mode === 'board' && !state.support) {
    const { active, inWake, mouth, meadow } = state.mossbackLanding;
    if (inWake) ridingMossbackWake = true;
    if (inWake || (ridingMossbackWake && state.position[1] > meadow[1] - 1 && horizontal(state.position, meadow) < 25)) {
      await wait(320);
      return 'ride-mossback-wake';
    }
    if (state.river === 'great_updraft') {
      if (active && state.position[1] > mouth[1] - 4.5) await stick(state, mouth, 330, 0.86);
      else await wait(335);
      return 'approach-mossback-wake';
    }
    if (active && state.position[1] > meadow[1] + 0.65 && horizontal(state.position, meadow) < 38) {
      await stick(state, meadow, 240, 0.76);
      return 'board-toward-mossback-meadow';
    }
  }
  if (state.step.startsWith('mq03/') && state.lookoutLift && route && !prompt &&
      (state.place === 'windfall' || state.river === 'windfall_updraft' || leavingLookoutLift)) {
    const goal = route.goal;
    const ridingLift = state.river === 'windfall_updraft';
    if (ridingLift && state.position[1] > goal[1] + 4) leavingLookoutLift = true;
    if (leavingLookoutLift && state.mode === 'board') {
      if (!ridingLift && horizontal(state.position, goal) < 6.1) await tap('.actions .b-board');
      else await stick(state, goal, 250, 0.78);
      return 'leave-lookout-updraft';
    }
    if (ridingLift) { await wait(370); return 'ride-lookout-updraft'; }
    if (!leavingLookoutLift && goal[1] - state.position[1] > 3.6) {
      if (horizontal(state.position, state.lookoutLift) < 2.8 && state.mode === 'foot') await tap('.actions .b-board');
      else await stick(state, state.lookoutLift, 520, 0.85);
      return 'approach-lookout-updraft';
    }
  }
  if (state.place === 'shrine_echo' && state.mode === 'foot' && !state.airborne && route?.name === 'Answer the pipe downwind'
      && horizontal(state.position, route.goal) < 6.7 && !prompt && state.time-lastHop > 1.8) {
    lastHop = state.time;
    footPlan = [];
    await tap('.actions .b-jump');
    await stick(state, route.goal, 490);
    return 'jump-down-the-pipe-steps';
  }
  if (state.diversion?.pos && state.mode === 'foot') {
    if (prompt?.id === state.diversion.id) await tap('.prompt:not(.hidden)');
    else await stick(state, state.diversion.pos, 510);
    return `divert:${state.diversion.id}`;
  }
  if (route?.id === 'rootvault_return_lift' && state.support === 'rootvault_lift_car' &&
      state.position[1] < route.exit[1] - .05) {
    if (prompt?.id === 'rootvault_lift') await tap('.prompt:not(.hidden)');
    await wait(340);
    return 'ride-return-lift';
  }
  if (route?.id === 'rootvault_return_lift' && state.place === 'rootvault_heart' && state.mode === 'foot') {
    const door = approachPoint(route.entry, route.exit, 3.85);
    const dx = (door[0] - route.entry[0]) / 3.85, dz = (door[2] - route.entry[2]) / 3.85;
    const u = state.position[0] - route.entry[0], v = state.position[2] - route.entry[2];
    const rail = u * dz - v * dx;
    const corner = [door[0] + Math.sign(rail) * 2.47 * dz, door[1], door[2] - Math.sign(rail) * 2.47 * dx];
    const target = Math.abs(rail) < .47 ? route.entry :
      (u * dx + v * dz < 2.6 && Math.abs(rail) > 1 ? corner : door);
    await stick(state, target, clamp(horizontal(state.position, target) * 113, 80, 480), .72);
    return 'enter-lift-through-open-end';
  }
  if (route?.kind === 'glow' && state.mode === 'foot' &&
      (prompt?.id.startsWith('ride:' + route.id) || prompt?.id.startsWith('recover:' + route.id))) {
    if (await tap('.prompt:not(.hidden)')) {
      if (prompt.id.startsWith('ride:')) {
        currentLeg = route.id;
        mountedRibbon = route;
        await wait(Math.min(9000, 670 + horizontal(route.entry, route.exit) * 75));
      } else await wait(1180);
      return 'use:' + prompt.id;
    }
  }
  const nearTask = prompt && (!route || horizontal(prompt.pos, route.goal) < 8 || horizontal(prompt.pos, route.pos) < 5);
  const welcome = prompt && ['oda', 'maren', 'tam', 'pim', 'corwin', 'ilse', 'nan', 'suli', 'hesk'].includes(prompt.id);
  const arenaPrompt = prompt && ['rootvault_turn_wind', 'gull_louvers', 'crown_gale_vane', 'belfry_lure_bell_1', 'belfry_lure_bell_2'].includes(prompt.id);
  const promptRetry = arenaPrompt ? 0.55 : 4;
  const unrelatedTalk = prompt?.kind === 'npc' && ((state.beat === 'hesk' && prompt.id !== 'hesk') ||
    (state.beat === 'launch' && prompt.id === 'maren'));
  if (prompt && !unrelatedTalk && !prompt.id.startsWith('tide:') && state.beat !== 'kites' && (nearTask || welcome || arenaPrompt) &&
      !(prompt.id === lastPrompt && state.time - lastPromptTime < promptRetry)) {
    if (await tap('.prompt:not(.hidden)')) {
      lastPrompt = prompt.id;
      lastPromptTime = state.time;
      await wait(140);
      return `use:${prompt.id}`;
    }
  }
  if (state.beat === 'kites' && state.place === 'kitewick' && route && horizontal(state.position, route.goal) < 15 && state.aimTargets.length) {
    if (!state.firstPerson) {
      await tap('.actions .b-swap');
      await wait(440);
      return 'draw-crossbow';
    }
    const target = [...state.aimTargets].sort((a,b) => horizontal(a, state.eye) - horizontal(b, state.eye))[0];
    await fireCrossbow(state, target, 310);
    return 'shoot-dock-kite';
  }
  const keelwarden = state.arenaVane && state.place === 'rootvault_heart' && state.actors.find((enemy) => enemy.kind === 'keelwarden');
  const closeKeelAdds = keelwarden && state.actors.find((enemy) => enemy.kind === 'rootling' && enemy.engaged &&
    Math.abs(enemy.y - state.position[1]) < 3 && horizontal(state.position, [enemy.x, enemy.y, enemy.z]) < 4.8);
  if (keelwarden && state.keelCenter && state.mode === 'foot' &&
      horizontal(state.position, state.keelCenter) > horizontal(state.arenaVane, state.keelCenter) + 2.4) {
    const inward = await safeFootHeading(state, state.keelCenter);
    if (inward) {
      if (state.firstPerson) await tap('.actions .b-swap');
      else if (state.time - lastDodge > 1.1 && await directionalDodge(state, inward)) lastDodge = state.time;
      else await stick(state, inward, 320, 0.83);
      return 'move:inside-keel-arena';
    }
  }
  if (keelwarden && closeKeelAdds && state.mode === 'foot') {
    if (state.firstPerson) await tap('.actions .b-swap');
    else {
      // Stay by the vane. Pursuing a summoned rootling across the outer
      // edge can cost the whole attempt even when the Warden takes no hit.
      const target = [closeKeelAdds.x, closeKeelAdds.y, closeKeelAdds.z];
      const faced = await face(state, target);
      if (horizontal(faced.position, target) < 4.1) {
        if (!faced.skillReady || !await tap('.actions .b-skill')) await tap('.actions .b-attack');
      } else await wait(120);
    }
    return 'defend-keel-vane';
  }
  if (keelwarden && !closeKeelAdds && state.mode === 'foot') {
    const target = [keelwarden.x, keelwarden.y + 3.7, keelwarden.z];
    if (horizontal(state.position, state.arenaVane) > 2.3 && keelwarden.state !== 'stagger') {
      await stick(state, state.arenaVane, 470, 0.86);
      return 'approach-keel-vane';
    }
    if (!state.firstPerson) {
      await tap('.actions .b-swap');
      await wait(420);
      return 'bring-crossbow-to-keel-vane';
    }
    if (keelwarden.state === 'windup' && keelwarden.tell < 0.55 && state.time - lastDodge > 1.1) {
      if (await tap('.actions .b-dodge')) lastDodge = state.time;
      return 'dodge-keelwarden';
    }
    if (keelwarden.state === 'stagger' || keelwarden.state === 'recover' || keelwarden.state === 'chase') {
      const charge = keelwarden.state === 'stagger' || keelwarden.tell > 1.1 ? 1250 : 310;
      await fireCrossbow(state, target, charge, 0.036);
      return 'shoot-keelwarden';
    }
    await wait(125);
    return 'watch-keelwarden';
  }
  if (state.galeVane && state.mode === 'foot' && !state.airborne) {
    const vane = state.galeVane;
    if (state.firstPerson) {
      await tap('.actions .b-swap');
      return 'stow-at-signal';
    }
    if (!footGoal || horizontal(footGoal, vane) > 1 ||
        (footPlan.length && horizontal(state.position, footPlan[0]) > 4)) footPlan = [];
    if (!footPlan.length) {
      footGoal = vane;
      footPlan = await planOnFoot(vane);
    }
    while (footPlan.length && horizontal(state.position, footPlan[0]) < .84) footPlan.shift();
    const next = footPlan[1] ?? footPlan[0] ?? vane;
    if (horizontal(state.position, vane) > 6 && state.stamina >= 45 && state.time - lastDodge > 1.16 &&
        await directionalDodge(state, next)) lastDodge = state.time;
    else await stick(state, next, 246, .84);
    return 'move:signal-vane';
  }
  if (state.shrineCenter && !state.shrineClear && state.mode === 'foot' && state.actors.some((enemy) => enemy.engaged) &&
      horizontal(state.position, state.shrineCenter) > (state.place === 'shrine_gale' ? 13 : 14)) {
    if (!footGoal || horizontal(footGoal, state.shrineCenter) > 1 ||
        (footPlan.length && horizontal(state.position, footPlan[0]) > 3.2)) footPlan = [];
    if (!footPlan.length) {
      footGoal = state.shrineCenter;
      footPlan = await planOnFoot(footGoal);
    }
    while (footPlan.length && horizontal(state.position, footPlan[0]) < 0.85) footPlan.shift();
    const step = footPlan[1] ?? footPlan[0];
    if (step) {
      if (state.firstPerson) await tap('.actions .b-swap');
      else {
        const centerDistance = horizontal(state.position, state.shrineCenter);
        const inward = state.place === 'shrine_gale' && centerDistance > 14 && state.stamina >= 45 && state.time - lastDodge > 1.25
          ? await safeFootHeading(state, step) : null;
        if (inward && horizontal(inward, state.shrineCenter) < centerDistance - 0.9 && await directionalDodge(state, inward)) {
          lastDodge = state.time;
        } else await stick(state, step, 265, 0.82);
      }
      return 'fight:move-to-shrine-center';
    }
  }
  if (!state.shrineClear && state.mode === 'foot') {
    const atGale = state.place === 'shrine_gale' && !!state.shrineCenter;
    const closeThreat = state.actors.some((enemy) => enemy.engaged && enemy.def !== 'bombardier' &&
      Math.abs(enemy.y - state.position[1]) < 3 &&
      horizontal(state.position, [enemy.x, enemy.y, enemy.z]) < (atGale ? 3.2 : 4.7));
    const galeWarden = (enemy) => atGale && enemy.group === 'shrine_gale_warden';
    const outsideGale = (enemy) => horizontal([enemy.x, enemy.y, enemy.z], state.shrineCenter) > 12;
    const aimingInward = (enemy) => (enemy.x - state.shrineCenter[0]) * (enemy.x - state.position[0]) +
      (enemy.z - state.shrineCenter[2]) * (enemy.z - state.position[2]) < 0;
    const ranged = state.actors.filter((enemy) => enemy.visible && (!galeWarden(enemy) || !outsideGale(enemy) || aimingInward(enemy)) && (
      // The rare gunner can hold the far side of a gun carriage while the
      // Warden strafes against it. Shoot across the deck once it's clear.
      (state.step === 'mq09/1' && state.support === 'cinder_gull' && !closeThreat &&
        enemy.kind === 'gunner' && enemy.engaged && enemy.group === 'gull_deck_1') ||
      (state.beat === 'gloomwings' && state.place === 'sunken_belfry' && enemy.def === 'gloomwing' && enemy.y > state.position[1] + 4) ||
      (state.beat === 'shrines' && state.place?.startsWith('shrine_') && !state.beforeEmberTow && !closeThreat && enemy.engaged &&
        (['bombardier', 'gunner'].includes(enemy.kind) || enemy.group.startsWith('ember_tow_defense') ||
          (atGale && enemy.group === 'shrine_gale_warden') ||
          (['stormcrow', 'skyray', 'gloomwing'].includes(enemy.kind) && enemy.y > state.position[1] + 1.6)) &&
        horizontal(state.position, [enemy.x, enemy.y, enemy.z]) > 4)
    )).sort((a, b) => {
      if (state.beat === 'shrines') {
        const rank = (enemy) => enemy.kind === 'gunner' ? 2 : enemy.group.endsWith('_warden') ? 1 : 0;
        const guard = rank(b) - rank(a);
        if (guard) return guard;
        if (atGale && a.kind === 'gunner' && b.kind === 'gunner' && a.hp !== b.hp) return a.hp - b.hp;
      }
      return horizontal(state.position, [a.x, a.y, a.z]) - horizontal(state.position, [b.x, b.y, b.z]);
    })[0];
    if (ranged) {
      if (!state.firstPerson) {
        await tap('.actions .b-swap');
        await wait(420);
      } else {
        const travel = horizontal(state.position, [ranged.x, ranged.y, ranged.z]) / 72;
        const chest = atGale || state.support === 'cinder_gull' ? ranged.aim : [ranged.x, ranged.y + 0.8, ranged.z];
        const target = chest.map((axis, i) => axis + ranged.velocity[i] * (travel + 0.12));
        if (atGale || state.support === 'cinder_gull') {
          // Full pumps can send the light Warden over the edge and refill its health as it flees.
          const hold = ranged.kind === 'gunner' ? 1180 : galeWarden(ranged) && aimingInward(ranged) ? 920 : 520;
          if (await aimCrossbow(state, target, 0.62)) await trackChargedShot(ranged.id, hold);
        } else await fireCrossbow(state, target, ranged.kind === 'gunner' ? 920 : 310, 0.058);
      }
      return `shoot:${ranged.def}`;
    }
  }
  if (state.collar && state.mode === 'foot') {
    if (!state.firstPerson) {
      await tap('.actions .b-swap');
      await wait(420);
    } else if (await aimCrossbow(state, state.collar, 0.11)) await trackChargedShot();
    return 'shoot-zephra-collar';
  }
  if (state.firstPerson && state.beat !== 'kites') {
    if (await tap('.actions .b-swap')) return 'stow-crossbow';
  }

  const openingRam = state.step === 'mq01/1' && state.position[0] < -202;
  const vent = state.goatfellReturn;
  if (state.step === 'mq02/2' && state.place === 'goatfell' && state.slivers >= 2 && vent &&
      state.position[2] > vent[2] - 4 && state.position[0] > vent[0] - 1.1) {
    await stick(state, [Math.max(state.position[0], vent[0] + 4.6), state.position[1], vent[2] - 5.5], 560);
    return 'go-around-return-vent';
  }
  const walkingIntro = state.step === 'mq01/2' || state.step === 'mq01/3';
  const returningToKeel = state.beat === 'keelwarden' && state.place !== 'rootvault_heart';
  // The last bombardier can stay engaged through the solid deck overhead.
  // Follow the same stair marker the HUD offers until we share a floor.
  const onGullStairs = state.support === 'cinder_gull' && state.gullExit?.stairs;
  const fight = state.actors.filter((enemy) => Math.abs(enemy.y - state.position[1]) < 6 &&
      !(onGullStairs && enemy.y - state.position[1] > 1) &&
      (openingRam ? enemy.group === 'westgate_road' : !walkingIntro && !returningToKeel && enemy.engaged &&
        (enemy.rank !== 'elite' || (state.beat === 'shrines' && enemy.group.endsWith('_warden'))) &&
        (state.step !== 'mq01/1' || enemy.group === 'westgate_duel')))
    .map((enemy) => {
      const distance = horizontal([enemy.x, enemy.y, enemy.z], state.position);
      const warden = state.beat === 'shrines' && enemy.group.endsWith('_warden') && distance < 9;
      return { ...enemy, priority: distance - (warden ? 5.5 : 0) };
    }).sort((a, b) => a.priority - b.priority)[0];
  if (fight && !state.beforeEmberTow && !state.shrineClear && horizontal([fight.x, fight.y, fight.z], state.position) < (openingRam ? 29 : 13) && state.mode === 'foot') {
    const target = [fight.x, fight.y, fight.z];
    const distance = horizontal(target, state.position);
    if (state.support === 'cinder_gull' && walkStalls > 1 && distance > 3.6) {
      const sign = Math.floor(state.time / 2.2) % 2 ? 1 : -1;
      const yaw = bearing(state, target);
      for (const turn of [sign * 1.55, -sign * 1.55]) {
        const side = [state.position[0] + Math.sin(yaw + turn) * 4, state.position[1], state.position[2] + Math.cos(yaw + turn) * 4];
        const escape = await safeFootHeading(state, side);
        if (!escape) continue;
        if (state.time - lastHop > 1.8 && await tap('.actions .b-jump')) lastHop = state.time;
        await stick(state, escape, 420, 0.8);
        return 'fight:change-deck-angle';
      }
    }
    if (fight.rank !== 'normal' && fight.state === 'windup' && fight.tell < 0.54 && distance < 9 && state.time - lastDodge > 1.1 &&
        (state.place !== 'shrine_gale' || (state.stamina >= 22 && fight.tell < 0.31))) {
      const sidesteps = [0.64, -0.64].map((turn) => {
        const side = bearing(state, target) + Math.PI * turn;
        return [state.position[0] + 4 * Math.sin(side), state.position[1], state.position[2] + 4 * Math.cos(side)];
      });
      if (state.shrineCenter) sidesteps.sort((a,b) => horizontal(a, state.shrineCenter) - horizontal(b, state.shrineCenter));
      const supported = await safeFootHeading(state, sidesteps[0]);
      if (supported) await stick(state, supported, 80);
      if (await tap('.actions .b-dodge')) lastDodge = state.time;
      return `dodge:${fight.attack}`;
    }
    const plan = distance > 3.4 && walkStalls > 0 ? await planOnFoot(target) : [];
    let aim = plan[1] ?? plan[0] ?? target;
    if (distance > 3.4 && (state.place?.startsWith('rootvault_') || state.place?.startsWith('shrine_') || state.support === 'cinder_gull')) {
      const supported = await safeFootHeading(state, aim);
      if (!supported) {
        await wait(160);
        return 'fight:hold-supported-ground';
      }
      aim = supported;
    }
    const facing = await face(state, aim);
    if (distance > 3.4) await stick(facing, aim, 150, 0.78);
    if (distance < 7 && state.time - lastAttack > 0.32) {
      const special = fight.kind === 'goat' || fight.kind === 'wisp' || fight.group.endsWith('_warden') || /ram|puff|charge/.test(fight.attack);
      const usedSkill = special && state.skillReady && await tap('.actions .b-skill', 0, 70);
      if (usedSkill || await tap('.actions .b-attack', 0, 80)) lastAttack = state.time;
    } else if (distance <= 3.4) await wait(100);
    return `fight:${fight.def}`;
  }

  if (!route) { await wait(240); return 'no-marker'; }
  if (state.windfallShore && state.mode === 'foot') {
    // Leave the lake around the side of the jetty before heading west to the current.
    if (walkStalls > 0 && state.time - lastHop > 1.6 && await tap('.actions .b-jump')) lastHop = state.time;
    await stick(state, state.windfallShore, 550, 0.86);
    return 'move:leave-windfall-lake';
  }
  if (state.heskRoad?.dock && state.mode === 'board' && state.place === 'heights_dock' && state.river !== 'gale_ring_4') {
    if (state.floor !== null && state.position[1] - state.floor < 2.3) await tap('.actions .b-board');
    else await stick(state, state.heskRoad.dock, 160, 0.87);
    return 'land-on-heights-dock';
  }
  if (state.beat === 'hesk' && state.mode === 'board' && !state.place &&
      (state.river === 'great_updraft' || (glidingToHesk && state.position[1] > route.goal[1] - 1))) {
    if (state.river === 'great_updraft' && state.position[1] < route.goal[1] + 9) await wait(360);
    else {
      if (!glidingToHesk) {
        await face(state, route.goal);
        glidingToHesk = true;
      }
      if (!state.river && horizontal(state.position, route.goal) < 13) await tap('.actions .b-board');
      else await stick(state, route.goal, 575, 0.9);
    }
    return 'recover-from-heights-updraft';
  }
  if (route.id !== 'gale_ring_4' || state.place !== 'shrine_echo' || state.mode !== 'foot') heightsRunupReady = false;
  if (state.heskRoad && route.id === 'gale_ring_4' && state.place === 'shrine_echo' && state.mode === 'foot' && !state.airborne) {
    const { mouth, dockSide } = state.heskRoad;
    if (horizontal(state.position, mouth) < 11) {
      // The first bend is above the cliff. Mount facing across the gap from the dry approach.
      const yaw = bearing({ position: mouth }, dockSide);
      const launch = approachPoint(mouth, dockSide, 2.6);
      const remaining = horizontal(state.position, launch);
      if (remaining < 0.72 && riderAligned(state, yaw, 0.24)) {
        const facing = await face(state, dockSide, -0.14, 0.18);
        if (Math.abs(angle(bearing(facing, dockSide) - facing.yaw)) > 0.25) return 'align-heights-current';
        if (await tap('.actions .b-board')) await wait(200);
        return 'board:heights-current';
      }
      const staging = approachPoint(mouth, dockSide, 5.7);
      if (remaining < 0.72) heightsRunupReady = false;
      if (horizontal(state.position, staging) < 0.55) heightsRunupReady = true;
      const target = heightsRunupReady ? launch : staging;
      await stick(state, target, clamp(horizontal(state.position, target) * 113, 75, 370), 0.72);
      return 'move:line-up-for-heights-current';
    }
  }
  if (route.id !== 'kitewick:echo' || state.support !== 'kitewick_deck') echoRunupReady = false;
  if (route.id === 'kitewick:echo' && state.echoRail && state.support === 'kitewick_deck') {
    const walkup = horizontal(state.position, state.echoRail);
    if (state.mode === 'board') {
      echoRunupReady = false;
      await tap('.actions .b-board');
    } else if (state.echoAligned) {
      // Board mount inherits rider heading. Start the last few steps from behind
      // the rail so the rider and camera are both aimed before the board moves.
      const departure = bearing({ position: state.echoRail }, route.exit);
      if (!state.airborne && walkup < 0.63 && riderAligned(state, departure, 0.23)) {
        const result = await jumpFromEchoPier(state, route.exit);
        if (result === 'echo-jump-missed') echoRunupReady = false;
        return result;
      }
      const staging = approachPoint(state.echoRail, route.exit, 2.7);
      const setback = horizontal(state.position, staging);
      if (walkup < 0.63) echoRunupReady = false;
      if (!echoRunupReady && setback > 0.5) {
        await stick(state, staging, clamp(setback * 105, 70, 380), setback < 4 ? 0.64 : 1);
        return 'move:stage-echo-run-up';
      }
      echoRunupReady = true;
      const facing = await face(state, route.exit, -0.18, 0.18);
      await stick(facing, state.echoRail, clamp(walkup * 115, 65, 325), 0.64);
      return 'move:run-up-to-echo-rail';
    } else if (walkup > 1.5) {
      await stick(state, state.echoRail, clamp(walkup * 105, 85, 390), walkup < 4 ? 0.64 : 1);
    } else {
      const facing = await face(state, state.echoAway);
      await tap('.actions .b-jump');
      await stick(facing, state.echoAway, 130);
      await tap('.actions .b-jump');
      await stick(facing, state.echoAway, 440);
      await tap('.actions .b-board');
      await tap('.actions .b-dodge');
    }
    return 'jump-from-kitewick-to-echo';
  }
  if (route.id === 'kitewick:echo' && state.mode === 'board' && Math.abs(state.position[1] - route.exit[1]) < 25 &&
      horizontal(state.position, route.exit) < 7) {
    await tap('.actions .b-board');
    return 'land-at-echo';
  }
  if (state.echoReturn && state.place === 'shrine_echo' && state.river !== 'kitewick_echo_return') {
    const { start, heading, inside } = state.echoReturn;
    if (state.mode === 'board' && currentLeg !== route.id) {
      if (state.floor !== null && state.position[1] - state.floor < 4.5) await tap('.actions .b-board');
      else await wait(230);
      return 'set-down-at-echo';
    }
    if (state.mode === 'foot' && !state.airborne && horizontal(state.position, start) < 1.8) {
      const facing = await face(state, heading, -0.16);
      if (await tap('.actions .b-board')) {
        currentLeg = route.id;
        await stick(facing, heading, 380, 0.9);
      }
      return 'take-echo-return-current';
    }
    if (state.mode === 'foot') route = { ...route, kind: null, pos: inside };
  }
  if (state.gullExit && (!route.id || state.river !== route.id)) {
    const { vent, gallery, stairs, ramp, lane, onStage, rail, wind } = state.gullExit;
    if (vent) {
      if (state.prompt?.id === 'gull_vent' && await tap('.prompt:not(.hidden)')) return 'use:gull_vent';
      const target = walkStalls > 0 ? await safeFootHeading(state, vent) ?? vent : vent;
      await stick(state, target, clamp(horizontal(state.position, target) * 105, 100, 410), 0.72);
      return 'move:approach-gallery-vent';
    }
    if (gallery && state.mode === 'foot') {
      await stick(state, gallery, clamp(horizontal(state.position, gallery) * 110, 110, 430), 0.75);
      return 'move:follow-gull-gallery';
    }
    if (stairs) {
      if (state.mode === 'board') await tap('.actions .b-board');
      else {
        const target = walkStalls > 0 ? await safeFootHeading(state, stairs) ?? stairs : stairs;
        if (walkStalls > 1 && state.time - lastHop > 1.6 && await tap('.actions .b-jump')) lastHop = state.time;
        await stick(state, target, 410, 0.8);
      }
      return 'move:climb-gull-stairs';
    }
    if (ramp && state.mode === 'board' && state.support === 'cinder_gull' && !onStage &&
        state.floor !== null && state.position[1] - state.floor < 2 && state.time - lastHop > .9) {
      // A missed launch can return us to the wrong side of the rail.
      // Stow the board before walking back to the jump stage.
      if (await tap('.actions .b-board')) lastHop = state.time;
      return 'move:stow-on-gull';
    }
    if (ramp && state.mode === 'foot') {
      const target = walkStalls > 0 ? await safeFootHeading(state, ramp) ?? ramp : ramp;
      if (walkStalls > 2 && state.time - lastHop > 1.6 && await tap('.actions .b-jump')) lastHop = state.time;
      await stick(state, target, clamp(horizontal(state.position, target) * 110, 100, 410), 0.75);
      return 'move:climb-gull-jump-stage';
    }
    if (lane && state.mode === 'foot') {
      await stick(state, lane, clamp(horizontal(state.position, lane) * 155, 120, 290), 0.67);
      return 'move:align-gull-stage';
    }
    if (state.mode === 'foot' && onStage) {
      const distance = horizontal(state.position, rail);
      if (distance < 0.85) {
        const facing = await face(state, wind, -0.14, 0.14);
        if (Math.abs(angle(bearing(facing, wind) - facing.yaw)) > 0.25) return 'align-gull-departure';
        await tap('.actions .b-board');
        await stick(facing, wind, 350, 0.85);
        return 'board:gull-departure';
      }
      await stick(state, rail, clamp(distance * 120, 100, 380), 0.72);
      return 'move:walk-to-gull-rail';
    }
    if (state.mode === 'foot') route = { ...route, kind: null, pos: rail };
  }
  if (state.crownEntry && state.place === 'shrine_gale' && state.river !== 'gale_road') {
    const { mouth, heading } = state.crownEntry;
    if (state.mode === 'board' && currentLeg !== route.id) {
      if (state.floor !== null && state.position[1] - state.floor < 4.5) await tap('.actions .b-board');
      else await wait(220);
      return 'land-before-gale-road';
    }
    if (state.mode === 'foot' && !state.airborne && horizontal(state.position, mouth) < 2.3) {
      const facing = await face(state, heading, -0.16);
      if (await tap('.actions .b-board')) {
        currentLeg = route.id;
        await stick(facing, heading, 330, 0.78);
      }
      return 'take-gale-road';
    }
    if (state.mode === 'foot') route = { ...route, kind: null, pos: mouth };
  }
  if (state.homeRoad && !state.support && (state.place !== 'westgate' || state.mode === 'board')
      && (state.place === 'kitewick' || state.river === 'orchard_brisa_home'
      || (currentLeg === 'orchard_brisa_home' && state.position[1] > 240 && horizontal(state.position, state.homeRoad.at(-1)) < 52))) {
    const course = state.homeRoad;
    if (state.river === 'orchard_brisa_home') await wait(325);
    else if (state.mode === 'foot' && !state.airborne && horizontal(state.position, course[0]) < (walkStalls ? 2.8 : 1.85)) {
      const facing = await face(state, course[2], -0.14);
      if (walkStalls) await tap('.actions .b-jump');
      if (await tap('.actions .b-board')) {
        currentLeg = 'orchard_brisa_home';
        await stick(facing, course[3], 375, 0.76);
      }
    } else if (state.mode === 'board' && currentLeg === 'orchard_brisa_home') {
      if (state.place === 'westgate' && state.floor !== null && state.position[1] - state.floor < 4) await tap('.actions .b-board');
      else {
        const nearest = course.reduce((best, point, index) => horizontal(state.position, point) < horizontal(state.position, course[best]) ? index : best, 0);
        await stick(state, course[Math.min(course.length - 1, nearest + 2)], 250, 0.8);
      }
    } else {
      if (state.mode === 'board' && state.floor !== null && state.position[1] - state.floor < 4) await tap('.actions .b-board');
      else await stick(state, course[0], clamp(horizontal(state.position, course[0]) * 85, 105, 620), 0.85);
    }
    return 'move:follow-brisa-home';
  }
  const glow = route.kind === 'glow' && route.entry && route.exit;
  const readyToMount = glow && horizontal(route.pos, route.exit) < 0.2;
  // Use the same six-metre dry approach as the painted launch strip.
  // The marker switches to the far bank once lined up, long before
  // a player on foot should be walking out to the rim.
  const mountAt = readyToMount ? approachPoint(route.entry, route.ribbon?.[1] ?? route.exit, 6) : route.pos;
  const distance = horizontal(state.position, state.mode === 'foot' ? mountAt : route.pos);
  const airWay = route.kind === 'river' || route.kind === 'glide' || route.kind === 'updraft' || route.kind === 'glow';
  if (route.kind === 'glow' && state.mode === 'foot' && !state.airborne && route.entry &&
      state.position[1] < route.entry[1] - 2.3 && horizontal(state.position, route.entry) < 12 && state.time - lastHop > 1.4) {
    lastHop = state.time;
    await tap('.actions .b-jump');
    await stick(state, route.entry, 225, 0.85);
    await tap('.actions .b-jump');
    await stick(state, route.entry, 420, 0.88);
    return 'jump-back-to-glow-entrance';
  }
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
  const mountRadius = route.kind === 'glow' ? 1.55 : 5;
  if (airWay && (!glow || readyToMount) && distance < mountRadius && state.mode === 'foot' && state.time - boardedAt > 1.1) {
    const faced = await face(state, route.ribbonAim ?? route.exit);
    if (glow && Math.abs(angle(bearing(faced, route.ribbonAim ?? route.exit) - faced.yaw)) > 0.33) return 'align-glow-mouth';
    // Older builds mount along the last walking tangent, even after a free look.
    if (glow && horizontal(state.position, route.entry) > 4) {
      await stick(faced, route.entry, 270, 0.84);
    }
    if (await tap('.actions .b-board')) {
      boardedAt = state.time;
      currentLeg = route.id;
      if (route.ribbon) {
        mountedRibbon = route;
        await stick(faced, route.ribbon[Math.min(3, route.ribbon.length - 1)], 510, .91);
      }
      if (route.kind === 'glide' && faced.support) await tap('.actions .b-jump');
      return `board:${route.kind}`;
    }
  }

  let target = state.mode === 'foot' ? mountAt : route.pos;
  const tam = state.pins[2];
  if (!plainTam && state.support === 'kitewick_deck' && tam && state.step.startsWith('mq02/') && horizontal(route.goal, tam) < 1.4) {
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
  if (route.kind === 'rope' && route.entry) {
    // Back away from a side rail before rounding its post. Repeated
    // diagonal steps into the same corner cannot reach the approach.
    if (state.support === 'kitewick_deck' && state.mode === 'foot' &&
        route.id === 'kitewick:gangway_west' && !state.airborne &&
        Math.abs(state.position[2] - route.entry[2]) > 1.15 &&
        state.position[0] < route.entry[0] + 2.75 && state.position[0] > route.entry[0] - 3.5) {
      const [x,y] = route.entry;
      const inside = [x + 4.1, y, state.position[2]];
      if (walkStalls > 0 && state.time - lastHop > 1 && await tap('.actions .b-jump')) lastHop = state.time;
      footPlan = [];
      await stick(state, inside, 425, .84);
      return 'move:inside-wharf-rail';
    }
    const [sx, sy, sz] = route.entry;
    const [ex, ey, ez] = route.exit;
    const dx = ex - sx, dz = ez - sz;
    const [px, py, pz] = state.position;
    const span = Math.max(0.2, Math.hypot(dx, dz));
    const along = ((px - sx) * dx + (pz - sz) * dz) / span;
    const across = Math.abs((px - sx) * dz - (pz - sz) * dx) / span;
    const progress = clamp(along / span, 0, 1);
    const below = py < sy + (ey - sy) * progress - 2;
    const atMouth = horizontal(state.position, route.entry) < 1.45 && across < 0.85;
    if (!below && (atMouth || route.onWay || onBridge === route.id)) {
      onBridge = route.id;
      ropeApproach = null;
      bridgeEntry = route.entry;
      bridgeExit = route.exit;
      const extension = span > 2 ? 1.65 / span : 0;
      target = [ex + dx * extension, ey, ez + dz * extension];
    } else {
      onBridge = '';
      bridgeEntry = bridgeExit = null;
      // A diagonal walk can pin the capsule against the side rail before
      // it reaches the bridge. Step onto the approach while still on land.
      if (ropeApproach?.id !== route.id) ropeApproach = null;
      const needsRunup = state.mode === 'foot' && !state.airborne && span > 2 && across > 0.8 && along > -3.3;
      if (!ropeApproach && needsRunup) ropeApproach = { id: route.id, linedUp: false };
      if (ropeApproach) {
        const runup = approachPoint(route.entry, route.exit, 3.8);
        if (horizontal(state.position, runup) < 0.85) ropeApproach.linedUp = true;
        if (!ropeApproach.linedUp) target = runup;
        else {
          const faced = await face(state, route.exit);
          await stick(faced, route.entry, 270, 0.68);
          return 'move:rope-runup';
        }
      } else target = route.entry;
    }
  } else if (route.id !== onBridge) { onBridge = ''; bridgeEntry = bridgeExit = null; }
  if (state.mode === 'board' && (distance < 5 || state.airborne) && airWay) target = route.exit;
  if (state.mode === 'board' && route.ribbonAim) target = route.ribbonAim;

  const remaining = horizontal(state.position, target);
  if (remaining < 0.65) { await wait(220); return 'at-marker'; }
  if (route.kind === 'glow' && state.mode === 'board') {
    await stick(state, target, 145, 0.74);
    return 'follow-glow-ribbon';
  }
  if (state.mode === 'foot' && !state.airborne && (route.kind !== 'rope' || !onBridge)) {
    if (!footGoal || horizontal(footGoal, target) > 2.1) footPlan = [];
    if (walkStalls > 0 && !footPlan.length) {
      footPlan = await planOnFoot(target);
      footGoal = target;
    }
    while (footPlan.length && horizontal(state.position, footPlan[0]) < 0.85) footPlan.shift();
    if (footPlan.length) {
      const hop = walkStalls > 1 && state.time - lastHop > 2.3;
      const lead = footPlan[Math.min(hop ? 3 : 1, footPlan.length - 1)];
      if (hop && await tap('.actions .b-jump')) lastHop = state.time;
      await stick(state, lead, clamp(horizontal(state.position, lead) * 108, 105, hop ? 420 : 270), hop ? 1 : 0.7);
      return 'walk-planned';
    }
    if (walkStalls > 0) {
      const detour = await safeFootHeading(state, target);
      if (detour) { await stick(state, detour, 410); return 'walk-around'; }
    }
  }
  if (walkStalls > 0 && state.mode === 'foot' && !state.airborne) {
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
  mark('browser', { session, existing, continueFromTitle, origin: url.origin, layout, width: W, height: H, dpr: 2 });
  connection = liveEndpoint?.href ?? (existing ? (await ab(session, 'get', 'cdp-url')).split('\n').at(-1) : await browserUrlAsync(session));
  page = await connect(connection);
  page.on(logConsole);
  await page.viewport(W, H, 2);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  assert.deepEqual(await page.eval('[innerWidth, innerHeight, devicePixelRatio]'), [W, H, 2]);
  if (existing) {
    assert.equal(await page.eval('location.href'), url.href);
    latest = await startReady(3000, async () => {
      const state = await sample();
      return state && !state.title && state.layout === layout ? state : null;
    });
    try { await touch('touchCancel', []); }
    catch (error) { if (!String(error).includes('Must send a TouchStart first')) throw error; }
    mark('resumed-live', { state: latest });
  } else {
    mark('navigate', { url: url.href });
    navigationStart = performance.now();
    await page.open(url.href);
    assert.equal(await page.eval('location.origin'), url.origin);
    latest = await startReady(45000, async () => {
      const state = await sample();
      return state?.title ? state : null;
    });
    titleReady = performance.now();
    assert(latest.overlay);
    const titleAction = continueFromTitle ? 'Continue' : 'Begin your journey';
    assert.equal(await page.eval('document.querySelector(".tt-btns .tt-btn.gold")?.textContent'), titleAction);
    mark('title', { state: latest });
    await screen('title');
    assert.equal(await tap('.tt .tt-btn.gold'), true);
    latest = await startReady(15000, async () => {
      const state = await sample();
      return state && !state.title && !state.overlay ? state : null;
    });
    inputReady = performance.now();
    mark(continueFromTitle ? 'continued-native-save' : 'began', { state: latest });
  }
  assert.equal(latest.scheme, 'touch');
  assert.equal(latest.layout, layout);
  const end = performance.now() + minutes * 60000;
  let progressAt = latest.time;
  let photoAt = 0;
  let previousAction = '';
  let previousMode = latest.mode;
  let refreshedAt = performance.now();
  const bestBossHealth = new Map();
  const retries = new Map();
  while (!stop && performance.now() < end) {
    if (!liveEndpoint && performance.now() - refreshedAt > 60000) {
      // The daemon sees the CLI heartbeat while the gestures go over CDP directly.
      const live = (await ab(session, 'get', 'cdp-url')).split('\n').at(-1);
      assert.equal(live, connection, 'The dedicated browser restarted during this recording');
      refreshedAt = performance.now();
    }
    latest = await sample();
    if (latest.done || errors.length) break;
    if (latest.mode === 'dead' && previousMode !== 'dead') {
      progressAt = latest.time;
      bestBossHealth.clear();
      mark('checkpoint-loss', { step: latest.step, time: latest.time, position: latest.position });
    }
    previousMode = latest.mode;
    if (latest.step !== lastStep) {
      lastStep = latest.step;
      progressAt = latest.time;
      changes.push({ step: lastStep, time: latest.time, position: latest.position, objective: latest.objective });
      mark('chapter', changes.at(-1));
      await screen(lastStep || 'between-chapters');
    }
    if (stopAt && latest.step === stopAt) break;
    const description = `${latest.step}|${latest.objective}|${latest.marker?.id}|${latest.marker?.name}`;
    if (!descriptors.has(description)) {
      descriptors.add(description);
      progressAt = latest.time;
      mark('objective', { state: latest });
    }
    for (const enemy of latest.actors) {
      if (enemy.rank !== 'boss' && !(latest.beat === 'shrines' && enemy.group.endsWith('_warden'))) continue;
      const key = `${latest.step}:${enemy.def}`;
      const best = bestBossHealth.get(key) ?? Infinity;
      // A ring-out can restore the encounter without killing the pilot.
      // Record two real retries before falling back to the best HP mark.
      if (enemy.hp > best * 1.35 && (retries.get(key) ?? 0) < 2) {
        retries.set(key, (retries.get(key) ?? 0) + 1);
        bestBossHealth.set(key, enemy.hp);
        mark('boss-retry', { enemy: enemy.def, hp: enemy.hp, previous: best, time: latest.time });
        continue;
      }
      if (enemy.hp + 12 >= best) continue;
      bestBossHealth.set(key, enemy.hp);
      progressAt = latest.time;
      mark('boss-progress', { enemy: enemy.def, hp: enemy.hp, time: latest.time });
    }
    if (latest.time - photoAt > 30) { photoAt = latest.time; await screen(`t${Math.round(photoAt)}-${lastStep}`); }
    const still = lastPos && horizontal(latest.position, lastPos) < 0.42;
    if (still && !latest.airborne && (previousAction.startsWith('move:') || previousAction.startsWith('fight:') || previousAction === 'walk-planned')) noProgress++;
    else noProgress = 0;
    if (still && latest.airborne && previousAction.startsWith('move:')) airStalls++;
    else if (previousAction !== 'carve-off-cliff' || !still) airStalls = 0;
    walkStalls = noProgress >= 3 ? (walkStalls + 1) || 1 : 0;
    if (walkStalls > 2) footPlan = [];
    lastPos = latest.position;
    if (latest.time - progressAt > 125) {
      outcome = 'progress-stalled';
      mark('blocker', { since: progressAt, state: latest, input: previousAction });
      break;
    }
    previousAction = await move(latest);
    mark('sample', { input: previousAction, state: latest });
  }
  if (latest.done) {
    await wait(650);
    latest = await sample();
  }
  if (errors.length) outcome = 'browser-error';
  else if (latest.done) outcome = 'victory';
  else if (stopAt && latest.step === stopAt) outcome = 'requested-checkpoint';
  else if (stop) outcome = 'interrupted';
  else if (outcome !== 'progress-stalled') outcome = 'time-limit';
  if (outcome !== 'victory' && outcome !== 'requested-checkpoint') process.exitCode = 1;
  await screen(latest.done ? 'home' : 'last');
  if (verifyContinue && (outcome === 'victory' || outcome === 'requested-checkpoint')) {
    const view = state => ({
      step: state.step, done: state.done, level: state.level, board: state.board,
      marks: state.marks, ending: state.ending,
    });
    const stored = () => page.eval(`(() => {
      const s = JSON.parse(localStorage.getItem('skyreach.save.v2'));
      const d = JSON.parse(localStorage.getItem('skyreach.director.v2'));
      return { active: s?.quests.active.map(q => [q.id,q.stepId]), complete: s?.quests.completed,
        marks: s?.marks, at: d?.at, saved: s?.savedAt, director: d?.savedAt };
    })()`);
    revisit = { before: view(latest), saved: await stored() };
    mark('leaving', revisit);
    await page.open(url.href);
    await startReady(45000, () => page.eval(`!!window.__dbg?.game &&
      document.querySelector('.tt-btns .tt-btn.gold')?.textContent === 'Continue'`));
    await screen('return-title');
    revisit.loaded = await stored();
    assert.equal(await tap('.tt .tt-btn.gold'), true);
    const next = await startReady(15000, async () => {
      const state = await sample();
      return state && !state.title && !state.overlay ? state : null;
    });
    revisit.after = view(next);
    await screen('return-play');
    mark('revisited', revisit);
    assert.deepEqual(revisit.after, revisit.before, 'Continue must retain the quest, gear and earned rewards');
    assert.deepEqual(errors, []);
  }
  mark('finished', { outcome, state: latest, chapters: changes.length, errors });
} catch (error) {
  outcome = 'driver-error';
  errors.push(error instanceof Error ? error.message : String(error));
  mark('driver-error', { error: errors.at(-1) });
  process.exitCode = 1;
} finally {
  const firstLoad = navigationStart === undefined ? null : {
    titleMs: titleReady === undefined ? null : Math.round(titleReady - navigationStart),
    controlsMs: inputReady === undefined ? null : Math.round(inputReady - navigationStart),
  };
  writeFileSync(join(output, 'summary.json'), JSON.stringify({ build: url.href, category: 'assisted read-only sensing and ordinary touch inputs',
    session, existing, continueFromTitle, layout, viewport: [W, H, 2], minutes, plainTam, stopAt,
    outcome, durationSeconds: Number(((performance.now() - start) / 1000).toFixed(2)), firstLoad, changes, last: latest, errors,
    revisit, console: consoleLog }, null, 2) + '\n');
  page?.close();
  if (!keep && connection) await closeSession(session);
}
