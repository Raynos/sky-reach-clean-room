/**
 * The main quest travelled for real: mq01 to mq10 on the real built world
 * (tests/world/harness.ts) with the REAL Player (src/player/player.ts, its
 * capsule on the real physics, the real flows and boards), driven only
 * through its inputs: the stick (camera-relative, so `rig.yaw` is where she
 * looks), jump, the board button, boosts and interact. The real rpg, combat,
 * director and zone tick in Game.frame's order.
 *
 * She steers at the route-aware waypoint (`director.waypoint`): while it names
 * a way (`kind` set) she walks to its entry and takes it (crosses the rope
 * bridge, stands in the vent, rides the glow bridge, the wind river, the
 * updraft, glides); when it points at the objective she walks there (an A*
 * over a grid probed with the physics' own rays, in the frame of the deck she
 * stands on when it moves). Talking and using things go through the
 * director's interact prompt. Fights, the windglass farm and the practice
 * kites take the main-quest walk's shortcuts (tests/game/mainquest.test.ts:
 * teleport, strike, come back to where she stood); everything between is
 * walked, ridden or flown.
 *
 * A leg that is not done inside its budget, or that ends in the cloud sea
 * (playerFell), is recorded with where it went wrong; the walk then puts her
 * at that way's far end and carries on, so one broken leg does not hide the
 * rest.
 *
 * A glide off the Cinder Gull starts anywhere on her open deck (grounded on
 * her under open sky); a walk steps round any gust vent it is not making for.
 *
 * TRAVEL_PRINT=1 prints the per-step travel table, the legs and the places
 * where another wind took the board from the one she rode;
 * TRAVEL_LOG=1 also traces every leg as it runs;
 * TRAVEL_DEBUG=<part of a way id or step> traces her frames and plans there
 * (TRAVEL_DEBUG_EVERY=<frames> between lines, TRAVEL_DEBUG_PATH=1 the paths).
 */
import { Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import { G, type MovingPlatform } from '../../src/core/physics';
import type { Input } from '../../src/core/input';
import { createCombat, zephraLockPos, type Combat } from '../../src/game/combat';
import type { Enemy, MeleeSweep } from '../../src/game/contracts';
import { KIND_DROPS } from '../../src/game/data/loot';
import { MAIN_QUEST_IDS, QUESTS, type Objective } from '../../src/game/data/quests';
import { BOSSES, DEFAULT_RESPAWN, ENCOUNTERS, GALLERIES, HELD_BY } from '../../src/game/data/spawns';
import { createDirector, type Director, type Waypoint } from '../../src/game/director';
import { createJourneySaveAdapter } from '../../src/game/director/journeySave';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { killMatches } from '../../src/game/rpg/quests';
import { memoryStorage } from '../../src/game/rpg/save';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { FlowSample } from '../../src/world/flow';
import type { Way, Ways } from '../../src/world/ways';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld, printOut, type BuiltWorld } from '../world/harness';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const PRINT = !!env?.TRAVEL_PRINT;
const TRACE = !!env?.TRAVEL_LOG;
/** TRAVEL_DEBUG=<part of a way id or step>: trace her every TRAVEL_DEBUG_EVERY frames while on it. */
const DEBUG = env?.TRAVEL_DEBUG ?? '';
let debugWay = false;
let debugStep = false;
const EVERY = Number(env?.TRAVEL_DEBUG_EVERY ?? 15);
const DT = 1 / 60;
const MASK = G.WORLD | G.PLATFORM;
const DOWN = new Vector3(0, -1, 0);

// ───────────────────────── the pad and the camera ─────────────────────────

type Action = 'jump' | 'board' | 'sprint' | 'dodge' | 'attack' | 'skill' | 'interact' | 'use' | 'swap' | 'aim';

/** What Input gives the player: a stick, a look stick, and buttons pressed this frame / held. */
class Pad {
  readonly move = { x: 0, y: 0 };
  readonly look = { x: 0, y: 0 };
  readonly scheme = 'keyboard';
  private down = new Set<Action>();
  private hold = new Set<Action>();
  pressed = (a: Action): boolean => this.down.has(a);
  held = (a: Action): boolean => this.hold.has(a) || this.down.has(a);
  press(a: Action): void {
    this.down.add(a);
  }
  setHeld(a: Action, on: boolean): void {
    if (on) this.hold.add(a);
    else this.hold.delete(a);
  }
  stick(x: number, y: number): void {
    this.move.x = x;
    this.move.y = y;
  }
  endFrame(): void {
    this.down.clear();
  }
}

/** The camera rig as the player sees it: a yaw to be relative to, and effects that go nowhere. */
const rig = {
  yaw: 0,
  pitch: -0.12,
  ads: 0,
  adsTarget: 0,
  fp: 0,
  // far away, so the hero never fades for a camera inside her
  position: new Vector3(0, -1e4, 0),
  camera: { fov: 60, aspect: 1 },
  look() {},
  shake() {},
  dip() {},
  recoil() {},
};

// ───────────────────────── the world ─────────────────────────

let B: BuiltWorld;
let W: Ways;
let rpg: Rpg;
let combat: Combat;
let director: Director;
let player: Player;
const pad = new Pad();
let gameTime = 0;
let fellAt: Vector3 | null = null;
const offs: (() => void)[] = [];

function frame(): void {
  // perfect dodging, as in the main-quest walk: this tests the ways, not the balance
  (player as unknown as { respawnGrace: number }).respawnGrace = Math.max((player as unknown as { respawnGrace: number }).respawnGrace, 0.5);
  B.physics.step(DT);
  player.update(DT);
  B.sites.update();
  combat.update(DT);
  rpg.update(DT);
  director.update(DT);
  B.zone.update(DT);
  if ((debugWay || debugStep) && Math.round(gameTime / DT) % EVERY === 0) {
    printOut(`    ${gameTime.toFixed(2)} ${fmt(player.pos)} v${fmt(player.vel)} ${player.mode} g=${player.grounded} l=${player.launched} plat=${player.platform?.id ?? '-'} on=${here() ?? '-'} stick=${pad.move.y.toFixed(1)} flow=${flowAt(player.pos).id}`);
  }
  pad.endFrame();
  gameTime += DT;
}

function idle(seconds: number): void {
  pad.stick(0, 0);
  const n = Math.max(1, Math.round(seconds / DT));
  for (let i = 0; i < n; i++) frame();
}

const fmt = (v: Vector3) => `(${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)})`;
const hdist = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
const trace = (s: string) => {
  if (TRACE) printOut(`  [${gameTime.toFixed(1)}s] ${s}`);
};

/** Where she stands, in the place graph (the deck she is on counts). */
function here(): string | null {
  return W.placeOf(player.pos, player.platform?.id ?? null);
}

function look(at: Vector3): void {
  rig.yaw = Math.atan2(at.x - player.pos.x, at.z - player.pos.z);
}

function press(a: Action): void {
  pad.press(a);
  frame();
}

function mount(): void {
  if (player.mode !== 'board') press('board');
}

function dismount(): void {
  if (player.mode === 'board') press('board');
}

/** Wait (stick centred) until she stands on something, or `seconds` pass. */
function settle(seconds = 8, until?: () => boolean): boolean {
  pad.stick(0, 0);
  for (let t = 0; t < seconds; t += DT) {
    if (fellAt) return false;
    if (until?.()) return true;
    if (player.mode === 'foot' && player.grounded && !player.launched) return true;
    frame();
  }
  return player.mode === 'foot' && player.grounded;
}

// ───────────────────────── walking: A* over a grid the physics' rays probe ─────────────────────────

const CELL = 0.8;
let navStats = '';
const _o = new Vector3();
const _d = new Vector3();

/** Ground under (x, z) within a step of `yRef`, null for none (an edge, a hole). */
function groundAt(x: number, z: number, yRef: number): number | null {
  _o.set(x, yRef + 1.6, z);
  const d = B.physics.cast(_o, DOWN, 3.8, MASK);
  return d < 0 ? null : yRef + 1.6 - d;
}

/** Nothing solid between two standing spots, from just over a step to head height, a body wide. */
function clearBetween(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
  _d.set(bx - ax, by - ay, bz - az);
  const len = _d.length();
  _d.divideScalar(len);
  // sideways, flat
  const sx = -_d.z;
  const sz = _d.x;
  const sl = Math.hypot(sx, sz) || 1;
  for (const [h, s] of [[0.45, 0], [0.95, 0], [1.5, 0], [0.45, 0.3], [0.45, -0.3], [1.1, 0.3], [1.1, -0.3]]) {
    _o.set(ax + (sx / sl) * s, ay + h, az + (sz / sl) * s);
    if (B.physics.cast(_o, _d, len + 0.35, MASK) >= 0) return false;
  }
  return true;
}

/** Spots she got stuck at (in the frame of the deck they are on): plans keep off them. */
const stuckSpots: { plat: MovingPlatform | null; p: Vector3 }[] = [];
const _s = new Vector3();
function isStuckSpot(x: number, y: number, z: number, plat: MovingPlatform | null): boolean {
  for (const s of stuckSpots) {
    if (s.plat !== plat) continue;
    _s.copy(s.p);
    if (plat) plat.object.localToWorld(_s);
    if (Math.hypot(_s.x - x, _s.z - z) < 0.7 && Math.abs(_s.y - y) < 1.5) return true;
  }
  return false;
}

interface NavNode {
  i: number;
  j: number;
  y: number;
  g: number;
  f: number;
  pen: number;
  parent: NavNode | null;
  closed: boolean;
}

/** A path of standing points from `from` toward `goal` (as close as the ground allows). */
function navPath(from: Vector3, goal: Vector3, plat: MovingPlatform | null, maxNodes = 40000): { pts: Vector3[]; reached: boolean } | null {
  const ox = from.x;
  const oz = from.z;
  const nodes = new Map<number, NavNode>();
  // a walker steps round a gust vent (or a blowhole) she is not making for: it would throw her
  const vents = W.ways
    .filter((w) => w.kind === 'vent' && w.from.pos.distanceTo(from) < 80 && hdist(w.from.pos, goal) > 2.5)
    .map((w) => w.from.pos);
  const inVent = (x: number, y: number, z: number) => vents.some((v) => Math.hypot(x - v.x, z - v.z) < 2.4 && Math.abs(y - v.y) < 2.5);
  // a cell per level: a deck over a deck is two cells, not one
  const key = (i: number, j: number, y: number) => ((i + 4096) * 8192 + (j + 4096)) * 1024 + Math.round((y - from.y) / 2.5 + 512);
  const h = (i: number, j: number) => Math.hypot(ox + i * CELL - goal.x, oz + j * CELL - goal.z);
  const heap: NavNode[] = [];
  const push = (n: NavNode) => {
    heap.push(n);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p].f <= heap[k].f) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = (): NavNode => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l].f < heap[m].f) m = l;
        if (r < heap.length && heap[r].f < heap[m].f) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  // how near an edge or a wall a spot is: a path keeps to the middle of a bridge and off the rim
  const penalty = (x: number, z: number, y: number) => {
    let n = 0;
    for (const [dx, dz] of [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) {
      const g = groundAt(x + dx, z + dz, y);
      if (g === null || g < y - 1.6) n++;
    }
    return n ? 2 + n : 0;
  };
  const y0 = groundAt(ox, oz, from.y) ?? from.y;
  const start: NavNode = { i: 0, j: 0, y: y0, g: 0, f: h(0, 0), pen: 0, parent: null, closed: false };
  nodes.set(key(0, 0, y0), start);
  push(start);
  // closest so far, a metre of height counting double (a deck below the goal is not near it)
  const near = (n: NavNode) => h(n.i, n.j) + 2 * Math.max(0, Math.abs(n.y - goal.y) - 2);
  let best = start;
  let bestH = near(start);
  let reached = false;
  let expanded = 0;
  while (heap.length && expanded < maxNodes) {
    const n = pop();
    if (n.closed) continue;
    n.closed = true;
    expanded++;
    const hn = h(n.i, n.j);
    if (hn < 0.9 && Math.abs(n.y - goal.y) < 4.5) {
      best = n;
      reached = true;
      break;
    }
    if (near(n) < bestH) {
      best = n;
      bestH = near(n);
    }
    for (let di = -1; di <= 1; di++) {
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const x = ox + (n.i + di) * CELL;
        const z = oz + (n.j + dj) * CELL;
        const diag = di && dj;
        const y = groundAt(x, z, n.y);
        if (y === null) continue;
        const k = key(n.i + di, n.j + dj, y);
        let m = nodes.get(k);
        if (m?.closed || (!m && (isStuckSpot(x, y, z, plat) || inVent(x, y, z)))) continue;
        const rise = y - n.y;
        if (rise > (diag ? 1.05 : 0.75) || rise < -1.4) continue;
        if (!clearBetween(ox + n.i * CELL, n.y, oz + n.j * CELL, x, y, z)) continue;
        const pen = m ? m.pen : penalty(x, z, y);
        const g = n.g + (diag ? CELL * Math.SQRT2 : CELL) * (1 + pen);
        if (!m) {
          m = { i: n.i + di, j: n.j + dj, y, g: Infinity, f: Infinity, pen, parent: null, closed: false };
          nodes.set(k, m);
        }
        if (g < m.g) {
          m.g = g;
          m.f = g + h(m.i, m.j) * 1.2;
          m.parent = n;
          push(m);
        }
      }
    }
  }
  navStats = `expanded ${expanded}, nodes ${nodes.size}, top ${Math.max(...[...nodes.values()].map((n) => n.y)).toFixed(1)}`;
  if (!reached && best === start) return null;
  const pts: Vector3[] = [];
  for (let n: NavNode | null = best; n; n = n.parent) pts.push(new Vector3(ox + n.i * CELL, n.y, oz + n.j * CELL));
  pts.reverse();
  return { pts, reached };
}

interface Plan {
  /** Points in the frame of `plat` (world space when null). */
  pts: Vector3[];
  plat: MovingPlatform | null;
  i: number;
}

const toWorld = (pl: Plan, k: number, out: Vector3) => {
  out.copy(pl.pts[k]);
  return pl.plat ? pl.plat.object.localToWorld(out) : out;
};

function plan(goal: Vector3): Plan | null {
  const plat = player.grounded ? player.platform : null;
  const r = navPath(player.pos, goal, plat);
  if (!r) return null;
  if (plat) for (const p of r.pts) plat.object.worldToLocal(p);
  return { pts: r.pts, plat, i: 0 };
}

interface WalkResult {
  ok: boolean;
  why: string;
}

const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();
const UP = new Vector3(0, 1, 0);

/**
 * Walk to `target()` (read every frame: it may ride a deck) until within
 * `within` metres of it (or `done()`), on her own feet, inside `budget` seconds.
 */
function walkTo(target: () => Vector3, within: number, budget: number, done?: () => boolean): WalkResult {
  if (done?.()) return { ok: true, why: '' };
  // a fall in an earlier walk is told already: start this one from where she woke
  if (fellAt) waitRespawn();
  dismount();
  if (!settle(6, done)) return { ok: false, why: fellAt ? 'fell' : `never stood still (${player.mode} at ${fmt(player.pos)}, in ${flowAt(player.pos).id || 'no wind'})` };
  // what she learnt about where she gets stuck is for this walk only
  stuckSpots.length = 0;
  const t0 = gameTime;
  let pl: Plan | null = null;
  let planned = -99;
  let planTarget = new Vector3();
  let checkT = gameTime;
  const checkP = new Vector3(1e9, 0, 0);
  let stuck = 0;
  let replans = 0;
  for (;;) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (done?.()) return { ok: true, why: '' };
    // a gust vent she walked into: wherever it throws her is not where this walk was going
    if (player.launched) return { ok: false, why: `thrown by a gust vent at ${fmt(player.pos)}` };
    const tgt = target();
    const d = hdist(player.pos, tgt);
    if (d < within && Math.abs(player.pos.y - tgt.y) < 4.5) return { ok: true, why: '' };
    if (gameTime - t0 > budget) return { ok: false, why: `out of time ${d.toFixed(1)} m short at ${fmt(player.pos)}` };
    if (player.mode === 'board') dismount();
    // plan when there is none, the target moved (on the deck she stands on), or the old one ran out
    const deck = player.grounded ? player.platform : null;
    const tgtLocal = deck ? deck.object.worldToLocal(_c.copy(tgt)) : _c.copy(tgt);
    const moved = hdist(tgtLocal, planTarget) > 2.5;
    if (player.grounded && gameTime - planned > 0.5 && (!pl || moved || pl.i >= pl.pts.length || gameTime - planned > 12)) {
      pl = plan(tgt);
      planned = gameTime;
      planTarget = tgtLocal.clone();
      replans++;
      if (debugStep || debugWay) printOut(`    plan from ${fmt(player.pos)} to ${fmt(tgt)}: ${pl ? `${pl.pts.length} pts, ends ${fmt(toWorld(pl, pl.pts.length - 1, _b))}` : 'none'}${pl?.plat ? ` on ${pl.plat.id}` : ''}`);
      if (debugStep || debugWay) printOut(`      ${navStats}`);
      if ((debugStep || debugWay) && env?.TRAVEL_DEBUG_PATH && pl) printOut(`      local path: ${pl.pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)}`).join(' ')}`);
      if (replans > 40) return { ok: false, why: `kept replanning, ${d.toFixed(1)} m short at ${fmt(player.pos)}` };
    }
    // steer at the path a little ahead, or straight at the target with no path
    let aim = tgt;
    if (pl && pl.pts.length) {
      // a point is passed when she is at it, on its level (not on the deck under it)
      while (pl.i < pl.pts.length - 1 && hdist(player.pos, toWorld(pl, pl.i, _a)) < 1.0 && Math.abs(player.pos.y - _a.y) < 1.6) pl.i++;
      const ahead = Math.min(pl.i + 1, pl.pts.length - 1);
      aim = toWorld(pl, ahead, _b);
      if (pl.i >= pl.pts.length - 1 && hdist(player.pos, aim) < 0.6) {
        // the path ran out short of the target: close the rest straight
        aim = tgt;
        if (within > 0 && d < within + 1.5 && Math.abs(player.pos.y - tgt.y) < 4.5) return { ok: true, why: '' };
      }
    }
    look(aim);
    const close = hdist(player.pos, tgt) < 2;
    pad.stick(0, close ? 0.45 : 1);
    pad.setHeld('sprint', !close && d > 12);
    // stuck (on the deck she stands on): hop; still stuck, keep plans off the spot she was making for
    if (gameTime - checkT > 1.2) {
      const local = deck ? deck.object.worldToLocal(_c.copy(player.pos)) : _c.copy(player.pos);
      if (local.distanceTo(checkP) < 0.5 && player.grounded) {
        stuck++;
        pad.press('jump');
        if (stuck % 2 === 0) {
          const next = pl && pl.pts.length ? pl.pts[Math.min(pl.i + 1, pl.pts.length - 1)].clone() : null;
          if (next) stuckSpots.push({ plat: pl!.plat, p: next });
          pl = null;
        }
        if (stuck > 25) return { ok: false, why: `stuck at ${fmt(player.pos)}, ${d.toFixed(1)} m short` };
      } else {
        stuck = 0;
      }
      checkT = gameTime;
      checkP.copy(local);
    }
    frame();
  }
}

// ───────────────────────── the ways ─────────────────────────

interface LegRecord {
  step: string;
  way: string;
  kind: string;
  from: string;
  to: string;
  seconds: number;
  ok: boolean;
  why: string;
}
const legs: LegRecord[] = [];
/** Where the wind she rode met another that took the board (way meets wind, first spot). */
const crossings = new Map<string, Vector3>();
/** Walks between objectives on one place that did not get there. */
const walkIssues: string[] = [];
/** Anything else the walk could not do on its own (forced with a shortcut, then carried on). */
const blockers: string[] = [];

const _flow: FlowSample = { vel: new Vector3(), center: new Vector3(), strength: 0, kind: null, id: '' };
const flowAt = (p: Vector3): FlowSample => B.flows.sample(p, _flow);

/** In the air on the board: get over `dest` and step off onto it. */
function landOn(dest: string, budget: number, avoid?: string, goal?: Vector3): WalkResult {
  const t0 = gameTime;
  let foreign = 0;
  const destPos = () => goal ?? W.place(dest)!.pos;
  const nearGoal = () => !goal || (hdist(player.pos, goal) < 6.5 && player.pos.y >= goal.y - 3);
  // held up on the board (caught on a hull, a ledge): hop, and if that does not free her, step off
  let checkT = gameTime;
  const checkP = player.pos.clone();
  let held = 0;
  let hopT = 0;
  for (;;) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `never got onto ${dest}: at ${fmt(player.pos)} (${hdist(player.pos, destPos()).toFixed(0)} m off, ${(player.pos.y - destPos().y).toFixed(0)} m above)` };
    const on = here() === dest && nearGoal();
    if (player.mode === 'foot' || player.mode === 'dive') {
      if (player.grounded && on) return { ok: true, why: '' };
      if (player.grounded && !on) {
        // set down short of it: walk on (a pier, a ledge) if it is near, else fail
        const reach = W.place(dest)?.kind === 'mover' ? 0 : 6;
        const w = walkTo(destPos, reach, 60, () => here() === dest && nearGoal());
        return w.ok ? w : { ok: false, why: `landed off ${dest} at ${fmt(player.pos)} (${w.why})` };
      }
      // falling: steer at it
      look(destPos());
      pad.stick(0, 1);
      frame();
      continue;
    }
    // on the board
    const f = flowAt(player.pos);
    if (on && !(f.kind === 'updraft' && f.strength > 0.02)) {
      dismount();
      continue;
    }
    // drifting in some other wind: once over the place, just step off onto it
    foreign = f.strength > 0.02 && f.id !== avoid ? foreign + DT : 0;
    const g = B.physics.groundY(player.pos.x, player.pos.z, player.pos.y, 90);
    const below = g === null ? null : W.placeOf(_a.set(player.pos.x, g, player.pos.z));
    if (below === dest && nearGoal() && (foreign > 1.5 || player.pos.y - g! > 3)) {
      if (foreign > 1.5 || hdist(player.pos, destPos()) < 25) {
        dismount();
        continue;
      }
    }
    if (gameTime - checkT > 1) {
      held = player.pos.distanceTo(checkP) < 3 ? held + 1 : 0;
      if (held === 1) pad.press('jump');
      if (held >= 2) {
        trace(`held up on the board at ${fmt(player.pos)}: stepping off`);
        dismount();
        held = 0;
        continue;
      }
      checkT = gameTime;
      checkP.copy(player.pos);
    }
    look(destPos());
    pad.stick(0, 1);
    // keep up: an air hop every few seconds when the place is above and far
    hopT -= DT;
    if (hopT <= 0 && player.pos.y < destPos().y + 1 && hdist(player.pos, destPos()) > 10 && player.boosts > 0) {
      pad.press('jump');
      hopT = 2;
    }
    frame();
  }
}

/** Ride a wind river from its mouth until it lets go, then land on `dest`. */
function rideRiver(way: Pick<Way, 'id' | 'path'>, dest: string, budget: number, finishRadius = 10, landing?: Vector3): WalkResult {
  const t0 = gameTime;
  mount();
  const pts = way.path;
  // point into the stream until it has the board
  let k = 1;
  while (flowAt(player.pos).id !== way.id) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > 15) return { ok: false, why: `the stream never took the board at ${fmt(player.pos)} (mouth ${fmt(pts[0])})` };
    while (k < pts.length - 1 && player.pos.distanceTo(pts[k]) < 4) k++;
    look(pts[k]);
    pad.stick(0, 1);
    frame();
  }
  trace(`in ${way.id} at ${fmt(player.pos)}`);
  // hands off: the stream holds the board
  let out = 0;
  const end = pts[pts.length - 1];
  for (;;) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `still riding after ${budget} s at ${fmt(player.pos)}` };
    if (player.mode !== 'board') return { ok: false, why: `knocked off the board at ${fmt(player.pos)}` };
    const f = flowAt(player.pos);
    out = f.id === way.id ? 0 : out + DT;
    if (out > 1.2 || player.pos.distanceTo(end) < finishRadius) break;
    while (k < pts.length - 1 && player.pos.distanceTo(pts[k]) > player.pos.distanceTo(pts[k + 1])) k++;
    if (f.id && f.id !== way.id) {
      // another wind has the board where the two cross: steer on along this one, as a rider would
      const key = `${way.id} meets ${f.id}`;
      if (!crossings.has(key)) crossings.set(key, player.pos.clone());
    }
    if (out > 0) {
      look(pts[Math.min(k + 2, pts.length - 1)]);
      pad.stick(0, 1);
    } else pad.stick(0, 0);
    frame();
  }
  trace(`out of ${way.id} at ${fmt(player.pos)}`);
  const left = budget - (gameTime - t0);
  if (W.place(dest)?.kind === 'mover' && dest === 'cinder_gull') return dropOnGull(left);
  return landOn(dest, Math.max(30, left), way.id, landing);
}

/** The Ember Wake circles over the Cinder Gull: step off the board above her and the wind sets you in her rigging. */
function dropOnGull(budget: number): WalkResult {
  const t0 = gameTime;
  const rigSite = B.sites.get('gull_rigging')!;
  for (;;) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `never over the Gull: at ${fmt(player.pos)}, rigging at ${fmt(rigSite.pos)}` };
    if (player.mode === 'board') {
      const d = hdist(player.pos, rigSite.pos);
      const above = player.pos.y - rigSite.pos.y;
      // over her (the wind sets her in the rigging), or already on her deck (the wake swept her aboard)
      if ((d < 40 && above > 16 && above < 55) || here() === 'cinder_gull') {
        dismount();
        continue;
      }
      // hands off in a wind (the wake circles above her), else make for her
      if (flowAt(player.pos).strength > 0.02) pad.stick(0, 0);
      else {
        look(rigSite.pos);
        pad.stick(0, 1);
      }
      frame();
      continue;
    }
    if (player.grounded) return here() === 'cinder_gull' ? { ok: true, why: '' } : { ok: false, why: `dropped onto ${here() ?? 'nothing'} at ${fmt(player.pos)}` };
    pad.stick(0, 0);
    frame();
  }
}

/** Into the column (on the board, hands off it spirals up), then off at the top onto `dest`. */
function rideUpdraft(way: Way, dest: string, budget: number, goal?: Vector3): WalkResult {
  const t0 = gameTime;
  const top = way.to.pos.y;
  const departure = goal ? Math.min(top - 2.8, goal.y + 5.5) : top - 6;
  mount();
  let peak = player.pos.y;
  let still = 0;
  for (;;) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `still in the updraft after ${budget} s at ${fmt(player.pos)} (top ${top.toFixed(0)})` };
    if (player.mode !== 'board') mount();
    if (player.pos.y > peak + 0.5) {
      peak = player.pos.y;
      still = 0;
    } else still += DT;
    if (player.pos.y > departure || still > 4) break;
    pad.stick(0, 0);
    frame();
  }
  trace(`top of ${way.id} at ${fmt(player.pos)} (peak ${peak.toFixed(1)}, top ${top.toFixed(0)})`);
  return landOn(dest, Math.max(40, budget - (gameTime - t0)), way.id, goal);
}

/** Along a glow bridge's path on the board, then off onto `dest`. */
function rideGlow(way: Way, reversed: boolean, dest: string, budget: number): WalkResult {
  const t0 = gameTime;
  const pts = reversed ? [...way.path].reverse() : way.path;
  mount();
  let k = 0;
  while (k < pts.length) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `still on the glow bridge at ${fmt(player.pos)}` };
    if (hdist(player.pos, pts[k]) < 3) {
      k++;
      continue;
    }
    look(pts[k]);
    pad.stick(0, 0.8);
    frame();
  }
  return landOn(dest, Math.max(20, budget - (gameTime - t0)), way.id);
}

/** Along a rope bridge on foot, from end to end. */
function crossRope(entry: Vector3, exit: Vector3, dest: string, budget: number): WalkResult {
  const t0 = gameTime;
  const dir = _d.copy(exit).sub(entry).setY(0);
  const len = dir.length();
  dir.divideScalar(len);
  const along = new Vector3();
  let checkT = gameTime;
  const checkP = player.pos.clone();
  for (;;) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `on the bridge after ${budget} s at ${fmt(player.pos)}` };
    const s = (player.pos.x - entry.x) * dir.x + (player.pos.z - entry.z) * dir.z;
    if (s > len - 0.5 && here() === dest && player.grounded) return { ok: true, why: '' };
    if (s > len + 4) break;
    // a point on the bridge's line, a few metres on
    const t = Math.min(len + 3, Math.max(0, s) + 2.5);
    along.set(entry.x + dir.x * t, 0, entry.z + dir.z * t);
    look(along);
    pad.stick(0, 1);
    if (gameTime - checkT > 1.2) {
      if (player.pos.distanceTo(checkP) < 0.4) pad.press('jump');
      checkT = gameTime;
      checkP.copy(player.pos);
    }
    frame();
  }
  return here() === dest ? { ok: true, why: '' } : walkTo(() => W.place(dest)!.pos, 4, 40, () => here() === dest);
}

/** Stand in a gust vent until it throws her, and wait for the landing. */
function takeVent(entry: () => Vector3, dest: string, budget: number): WalkResult {
  const t0 = gameTime;
  let thrown = false;
  while (!thrown) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `the vent at ${fmt(entry())} never threw her (she stands at ${fmt(player.pos)})` };
    if (player.launched) {
      thrown = true;
      break;
    }
    const e = entry();
    const d = hdist(player.pos, e);
    look(e);
    pad.stick(0, d > 0.25 ? Math.min(1, d) : 0);
    frame();
  }
  while (player.launched) frame();
  if (!settle(10)) return { ok: false, why: fellAt ? 'fell' : `never landed after the vent (at ${fmt(player.pos)})` };
  return here() === dest ? { ok: true, why: '' } : { ok: false, why: `the vent set her down on ${here() ?? 'nothing'} at ${fmt(player.pos)}, not ${dest}` };
}

/** Off the edge on the board, gliding to `dest`. */
function glide(exit: Vector3, dest: string, budget: number): WalkResult {
  const t0 = gameTime;
  const deck = player.grounded ? (player.platform as MovingPlatform | null) : null;
  if (deck) {
    // off a moving deck: walk to the rail on the side (port or starboard) facing the landing, jump it,
    // catch the board in the air and fly clear of the hull before turning for the landing
    const at = deck.object.worldToLocal(player.pos.clone());
    const side = Math.sign(deck.object.worldToLocal(exit.clone()).x - at.x) || 1;
    const outLocal = at.clone().add(new Vector3(side * 40, 0, 0));
    const r = navPath(player.pos, deck.object.localToWorld(outLocal.clone()), deck);
    trace(`off ${deck.id} at local ${fmt(at)} to side ${side}: ${r ? `${r.pts.length} pts to local ${fmt(deck.object.worldToLocal(r.pts[r.pts.length - 1].clone()))}` : 'no path'}`);
    if (r?.pts.length) {
      const rail = deck.object.worldToLocal(r.pts[r.pts.length - 1].clone());
      walkTo(() => deck.object.localToWorld(_b.copy(rail)), 1, 40);
    }
    const out = () => deck.object.localToWorld(_b.copy(outLocal));
    for (let t = 0; t < 1.2; t += DT) {
      look(out());
      pad.stick(0, 1);
      if (t < DT) pad.press('jump');
      if (t > 0.25 && t < 0.25 + DT) pad.press('jump');
      frame();
    }
    mount();
    for (let t = 0; t < 2.5 && player.mode === 'board'; t += DT) {
      look(out());
      pad.stick(0, 1);
      if (t < DT) pad.press('sprint');
      frame();
    }
  }
  mount();
  // a hop off the board clears a rail or a bulwark, then a boost out over the edge
  if (!deck) press('jump');
  pad.press('sprint');
  // held up against something (a rail, a deckhouse): hop and veer off to the side for a moment
  let checkT = gameTime;
  const checkP = new Vector3(1e9, 0, 0);
  let veer = 0;
  let side = 1;
  for (;;) {
    if (fellAt) return { ok: false, why: 'fell' };
    if (gameTime - t0 > budget) return { ok: false, why: `gliding after ${budget.toFixed(0)} s at ${fmt(player.pos)}` };
    if (player.mode !== 'board') break;
    if (hdist(player.pos, exit) < 20 || here() === dest) break;
    const deck = player.platform as MovingPlatform | null;
    if (gameTime - checkT > 0.6) {
      const local = deck ? deck.object.worldToLocal(_c.copy(player.pos)) : _c.copy(player.pos);
      if (local.distanceTo(checkP) < 1.5) {
        pad.press('jump');
        pad.press('sprint');
        veer = 1.5;
        side = -side;
      }
      checkT = gameTime;
      checkP.copy(local);
    }
    look(exit);
    if (veer > 0) {
      rig.yaw += (side * Math.PI) / 2;
      veer -= DT;
    }
    pad.stick(0, 1);
    frame();
  }
  return landOn(dest, Math.max(30, budget - (gameTime - t0)));
}

/** Board up on the marked pier, then clear the gap to Echo in one jump. */
function jumpFromEchoPier(entry: Vector3, exit: Vector3, dest: string): WalkResult {
  const start = new Vector3(), inward = new Vector3();
  const approach = () => start.copy(entry).addScaledVector(inward.copy(entry).sub(exit).setY(0).normalize(), 1.1);
  const walk = walkTo(approach, 0.55, 40);
  if (!walk.ok) return walk;
  look(exit);
  rig.pitch = -0.18;
  mount();
  pad.stick(0, 1);
  for (let t = 0; t < 0.3; t += DT) frame();
  press('jump');
  for (let t = 0; t < 4 && hdist(player.pos, exit) >= 4 && !fellAt; t += DT) frame();
  pad.stick(0, 0);
  dismount();
  if (settle(3) && here() === dest) return { ok: true, why: '' };
  return { ok: false, why: `did not land at ${dest} after the pier jump, at ${fmt(player.pos)}` };
}

/** Nothing over her head for 30 m: an open deck, not a hold or a gun deck. */
function openSky(): boolean {
  return B.physics.cast(_c.copy(player.pos).setY(player.pos.y + 1.2), UP, 30, G.WORLD | G.PLATFORM) < 0;
}

/** The way the waypoint names, from its entry to its far end. */
function takeWay(wp: Waypoint, step: string): void {
  const t0 = gameTime;
  const kind = wp.kind!;
  // A fallback glide can point straight at a place without a named way.
  const id = wp.wayId ?? '(' + wp.label + ')';
  const way = W.ways.find((w) => w.id === id) ?? null;
  const from = here() ?? '?';
  const exit = wp.exit!.clone();
  // The waypoint can show an approach or a crossing, but its exit names the end of the leg.
  const reversed = !!way && !way.oneWay && way.from.pos.distanceTo(exit) < way.to.pos.distanceTo(exit);
  const dest = (way ? (reversed ? way.from.place : way.to.place) : null) ?? W.targetPlaces(exit)[0] ?? W.nearestPlace(exit, true) ?? '?';
  const entry = way ? (reversed ? way.to.pos : way.from.pos) : wp.pos.clone();
  trace(`${step}: ${wp.label} [${id}] ${from} -> ${dest}, entry ${fmt(entry)}`);
  debugWay = !!DEBUG && id.includes(DEBUG);
  const length = way ? way.path.reduce((s, p, i) => (i ? s + p.distanceTo(way.path[i - 1]) : 0), 0) : entry.distanceTo(exit);
  const budget = 60 + 4 * length / Math.max(2, way?.speed ?? 8);
  let r: WalkResult;
  if (kind === 'shrine') {
    // the map's "Ride the wind here": a player action, not a way to walk
    player.teleport(exit.clone(), player.yaw);
    r = settle(5) ? { ok: true, why: '' } : { ok: false, why: 'woke nowhere' };
  } else {
    // a vent takes her as she steps in; an updraft as she walks into its column (or opens round her)
    // a glide off a mover starts from anywhere on her open deck: she is there once grounded on it under open sky
    const fromMover = kind === 'glide' && W.place(from)?.kind === 'mover';
    const taken =
      kind === 'vent'
        ? () => player.launched
        : kind === 'updraft'
          ? () => flowAt(player.pos).id === id
          : fromMover
            ? () => player.grounded && !!player.platform && openSky()
            : undefined;
    const walk = taken?.() ? { ok: true, why: '' } : walkTo(() => entry, kind === 'vent' ? 1.2 : kind === 'glide' ? 3 : 1.8, 120, taken);
    if (!walk.ok) r = { ok: false, why: `could not walk to its entry ${fmt(entry)}: ${walk.why}` };
    else if (kind === 'rope') r = crossRope(entry, reversed ? way!.from.pos : way!.to.pos, dest, budget);
    // Mossback's blowhole only throws her ashore while he lies at the dock, which can be a whole lap away
    else if (kind === 'vent') r = takeVent(() => entry, dest, budget + (way!.from.place === 'mossback' ? 240 : 0));
    else if (kind === 'glow') r = rideGlow(way!, reversed, dest, budget);
    else if (kind === 'river') r = rideRiver(way!, dest, budget);
    else if (kind === 'updraft') {
      const localGoal = way!.from.place === way!.to.place ? wp.target?.clone() : undefined;
      r = rideUpdraft(way!, dest, budget, localGoal);
    }
    else if (id === 'kitewick:echo') r = jumpFromEchoPier(entry, exit, dest);
    else if (kind === 'glide') r = glide(exit, dest, budget);
    else if (kind === 'skiff' && from === 'kitewick') {
      useIt('kitewick_skiff', step);
      for (let t = 0; t < 25 && here() !== dest; t++) idle(1);
      r = { ok: here() === dest, why: here() === dest ? '' : 'the return skiff did not reach Kitewick' };
    } else if (id === 'rootvault_return_lift') {
      useIt('rootvault_lift', step);
      r = { ok: here() === dest, why: here() === dest ? '' : 'the lift did not reach Anchorhold' };
    }
    else r = { ok: false, why: `the walk has no way to take a '${kind}'` };
  }
  if (r.ok && here() !== dest) r = { ok: false, why: `ended on ${here() ?? 'nothing'} at ${fmt(player.pos)}, not ${dest}` };
  const why = fellAt ? `fell into the cloud sea at ${fmt(fellAt)}${r.why && r.why !== 'fell' ? ` (${r.why})` : ''}` : r.why;
  legs.push({ step, way: id, kind, from, to: dest, seconds: gameTime - t0, ok: r.ok && !fellAt, why });
  trace(`  ${r.ok && !fellAt ? 'done' : `FAILED: ${why}`} in ${(gameTime - t0).toFixed(1)} s`);
  debugWay = false;
  if (!r.ok || fellAt) recover(dest);
}

/** After a failed leg: wait out any respawn, then stand her on the leg's far place so the walk can go on. */
function recover(dest: string): void {
  waitRespawn();
  dismount();
  const p = W.place(dest);
  if (p) standOn(p.pos, (B.sites.get(dest)?.platform ?? null) as MovingPlatform | null);
  settle(4);
}

/** Wait out a fall: the respawn fade and the wake-up. */
function waitRespawn(): void {
  pad.stick(0, 0);
  for (let t = 0; t < 12 && (player.mode === 'dead' || player.frozen || fellAt); t += DT) {
    frame();
    if (t > 6) fellAt = null;
  }
  fellAt = null;
}

function standOn(p: Vector3, plat: MovingPlatform | null = null): void {
  const g = B.physics.groundY(p.x, p.z, p.y + 1.5, 4) ?? p.y;
  player.teleport(_a.set(p.x, g + 0.05, p.z), player.yaw);
  player.platform = plat;
}

// ───────────────────────── the shortcuts (fights, farms, kites): as in the main-quest walk ─────────────────────────

interface Spot {
  pos: Vector3;
  plat: MovingPlatform | null;
  local: Vector3;
}
function remember(): Spot {
  const plat = player.platform;
  const local = player.pos.clone();
  if (plat) plat.object.worldToLocal(local);
  return { pos: player.pos.clone(), plat, local };
}
function goBack(s: Spot): void {
  // a shortcut's teleports can set her in a vent (Mossback's blowhole by the boarders): let it land her, then put her back
  for (let tries = 0; tries < 3; tries++) {
    for (let t = 0; t < 8 && (player.launched || fellAt || player.mode === 'dead'); t += DT) frame();
    if (fellAt) waitRespawn();
    dismount();
    const p = s.plat ? s.plat.object.localToWorld(s.local.clone()) : s.pos;
    player.teleport(p, player.yaw);
    player.platform = s.plat;
    idle(0.3);
    if (!player.launched) return;
  }
}

const sweep: MeleeSweep = {
  origin: new Vector3(), dir: new Vector3(1, 0, 0), range: 0.6, arcDeg: 360, height: 3,
  power: 60, knock: 0, lift: 0, stagger: 0, tag: 'glaive',
};

function strike(e: Enemy): void {
  player.teleport(_a.set(e.pos.x + 1.2, e.pos.y, e.pos.z));
  player.platform = e.platform as MovingPlatform | null;
  sweep.origin.set(e.pos.x, e.pos.y + 1, e.pos.z);
  combat.playerMelee(sweep);
}

function killWhile(pred: (e: Enemy) => boolean, done: () => boolean, maxSeconds = 90): void {
  for (let t = 0; t < maxSeconds * 4 && !done(); t++) {
    const target = combat.enemies.find((e) => e.alive && pred(e));
    if (target) strike(target);
    idle(0.25);
  }
}

function gotoSite(id: string): void {
  const s = B.sites.get(id)!;
  player.teleport(_a.copy(s.pos).setY(s.pos.y + 0.05));
  player.platform = s.platform as MovingPlatform | null;
  idle(0.2);
}

function farm(home: Vector3, pred: (e: Enemy) => boolean, done: () => boolean, rounds = 12): void {
  for (let r = 0; r < rounds && !done(); r++) {
    killWhile((e) => pred(e) && e.pos.distanceTo(home) < 100, done, 20);
    idle(1);
    if (done()) return;
    player.teleport(_a.copy(home).add(new Vector3(0, 60, 0)));
    idle(DEFAULT_RESPAWN + 3);
    player.teleport(home.clone());
    idle(0.5);
  }
}

const _lp = new Vector3();
function bossKill(spawnId: string, defId: string): void {
  const spec = BOSSES.find((b) => b.id === spawnId)!;
  let boss = combat.enemies.find((e) => e.spawnId === spawnId && e.defId === defId);
  if (!boss) {
    gotoSite(spec.site);
    idle(1);
    boss = combat.enemies.find((e) => e.spawnId === spawnId && e.defId === defId);
  }
  if (!boss) throw new Error(`boss '${defId}' not spawned at '${spec.site}'`);
  for (let t = 0; t < 4000 && boss.alive; t++) {
    const z = combat.enemies.find((e) => e.kind === 'zephra' && e.alive);
    if (z) {
      for (let i = 0; i < 3; i++) {
        if ((z.fx[`lock${i}`] ?? 0) <= 0) continue;
        zephraLockPos(z, i, _lp);
        combat.playerShoot({ kind: 'bolt', origin: new Vector3(_lp.x, _lp.y - 3, _lp.z), dir: new Vector3(0, 1, 0), charge: 1 });
        break;
      }
    } else strike(boss);
    idle(0.25);
    boss = combat.enemies.find((e) => e.spawnId === spawnId && e.defId === defId) ?? boss;
  }
  idle(2);
  if (boss.alive) throw new Error(`boss '${defId}' survived`);
}

const flagsSeen = new Set<string>();

function clearGallery(id: string): void {
  const gal = GALLERIES.find((g) => g.id === id)!;
  if (!combat.enemies.some((e) => e.alive && e.spawnId.startsWith(`${id}_`))) gotoSite(gal.site);
  killWhile((e) => e.spawnId.startsWith(`${id}_`), () => flagsSeen.has(id), 60);
  idle(1);
  if (!flagsSeen.has(id)) throw new Error(`gallery '${id}' never raised its flag`);
}

function clearEncounter(id: string): void {
  const enc = ENCOUNTERS.find((e) => e.id === id)!;
  for (let i = 0; i < 60 && !cleared.has(id); i++) {
    killWhile((e) => e.spawnId.startsWith(id), () => !combat.enemies.some((e) => e.alive && e.spawnId.startsWith(id)), 10);
    gotoSite(enc.site);
    idle(1);
  }
  if (!cleared.has(id)) throw new Error(`encounter '${id}' never cleared`);
}
const cleared = new Set<string>();

function shootKites(done: () => boolean): void {
  const targets = (B.zone as unknown as { targets: { pos: Vector3; alive: boolean }[] }).targets;
  for (let n = 0; n < 60 && !done(); n++) {
    const t = targets.find((k) => k.alive);
    if (!t) {
      idle(1);
      continue;
    }
    const dir = new Vector3(1, 0.05, 0.3).normalize();
    combat.playerShoot({ kind: 'bolt', origin: t.pos.clone().addScaledVector(dir, -1.6), dir, charge: 1 });
    idle(0.2);
  }
}

// ───────────────────────── doing the step ─────────────────────────

function objectiveDone(questId: string, i: number, at: number): boolean {
  const qp = rpg.quests.progress(questId);
  if (!qp || qp.step !== at) return true;
  const o = rpg.quests.currentStep(qp)!.objectives[i];
  return rpg.quests.objectiveDone(o, qp.progress[i] ?? 0);
}

/** Walk up to an interactable and press interact on the director's prompt. */
function useIt(id: string, step: string, keepDialog = false): void {
  const it = B.sites.interactable(id);
  if (!it) throw new Error(`no interactable '${id}'`);
  const w = walkTo(() => it.pos, 1.6, 150, () => director.prompt === it);
  if (!w.ok) walkIssues.push(`${step}: walking to '${id}' at ${fmt(it.pos)} from ${fmt(player.pos)}: ${w.why}`);
  // the last step up to it
  for (let t = 0; t < 3 && director.prompt !== it; t += DT) {
    look(it.pos);
    pad.stick(0, hdist(player.pos, it.pos) > 0.9 ? 0.4 : 0);
    frame();
  }
  if (director.prompt !== it) {
    const engaged = combat.enemies.filter((e) => e.alive && e.engaged && e.pos.distanceToSquared(player.pos) < 25 ** 2).map((e) => e.spawnId);
    blockers.push(`${step}: no prompt for '${id}' standing ${hdist(player.pos, it.pos).toFixed(1)} m from it at ${fmt(player.pos)} (prompt: ${director.prompt?.id ?? 'none'}, mode: ${player.mode}, engaged: ${engaged.join(', ') || 'none'})`);
    return;
  }
  pad.stick(0, 0);
  press('interact');
  frame();
  if (id === 'belfry_bell') idle(1.3);
  if (rpg.dialog.current && !keepDialog) {
    rpg.dialog.close();
    frame();
  }
}

/** A short ride that raises one of mq03's "ride a …" flags. */
function rideForFlag(flag: string, step: string): void {
  const hint = B.sites.get(`hint_${flag}`)!;
  const w = walkTo(() => hint.pos, 2, 150);
  if (!w.ok) walkIssues.push(`${step}: walking to hint_${flag} at ${fmt(hint.pos)}: ${w.why}`);
  if (flag === 'windriver_ridden') {
    // the hint is the Kite Run's mouth: ride it (to the Windfall)
    const way = W.ways.find((x) => x.kind === 'river' && x.from.pos.distanceTo(hint.pos) < 8);
    if (!way) throw new Error(`no wind river starts at hint_${flag} ${fmt(hint.pos)}`);
    const t0 = gameTime;
    const from = here() ?? '?';
    const r = rideRiver(way, way.to.place!, 120);
    legs.push({ step, way: way.id, kind: 'river', from, to: way.to.place!, seconds: gameTime - t0, ok: r.ok && !fellAt, why: r.why });
    if (!r.ok || fellAt) recover(way.to.place!);
    return;
  }
  const start = here()!;
  const t0 = gameTime;
  if (flag === 'glowbridge_ridden') {
    // onto the glow bridge a little way, and back
    const way = W.ways.find((x) => x.kind === 'glow' && hdist(x.from.pos, hint.pos) < 8)!;
    mount();
    for (let t = 0; t < 8 && !flagsSeen.has(flag); t += DT) {
      look(way.path[Math.min(3, way.path.length - 1)]);
      pad.stick(0, 0.6);
      frame();
    }
  } else {
    // updraft: in on the board, then out of the column (toward the island's middle) and down
    mount();
    for (let t = 0; t < 8 && !flagsSeen.has(flag); t += DT) {
      look(hint.pos);
      pad.stick(0, hdist(player.pos, hint.pos) > 1 ? 0.5 : 0);
      frame();
    }
    const mid = W.place(start)!.pos;
    for (let t = 0; t < 10 && (flowAt(player.pos).strength > 0.02 || hdist(player.pos, hint.pos) < 10); t += DT) {
      look(mid);
      pad.stick(0, 1);
      frame();
    }
  }
  const r = landOn(start, 60);
  legs.push({ step, way: `(${flag.replace('_ridden', '')} and back)`, kind: 'ride', from: start, to: start, seconds: gameTime - t0, ok: r.ok && !fellAt, why: r.why });
  if (!r.ok || fellAt) recover(start);
}

/** Do objective `o` (index `i`) of the current step, here: walk where it is, then do it. */
function doObjective(questId: string, at: number, o: Objective, i: number, wp: Waypoint | null, step: string): void {
  const done = () => objectiveDone(questId, i, at);
  const toWp = (within: number, extra?: () => boolean) => {
    if (!wp) return;
    const w = walkTo(() => director.waypoint?.pos ?? wp.pos, within, 180, () => done() || !!extra?.());
    if (!w.ok) walkIssues.push(`${step}: walking to '${wp.label}' at ${fmt(wp.pos)}: ${w.why}`);
  };
  switch (o.type) {
    case 'talk':
      return useIt(o.npc, step);
    case 'interact':
      for (const id of o.ids) {
        if (done()) return;
        const g = HELD_BY[id];
        if (g) {
          useWalkNear(B.sites.interactable(id)!.pos, step, id);
          if (combat.groupAlive(g) > 0) {
            const back = remember();
            killWhile((e) => e.spawnId === g, () => combat.groupAlive(g) === 0, 30);
            goBack(back);
          }
        }
        if (id === 'shrine_ember' && !rpg.flag('shrine_ember_ready')) {
          useIt('shrine_ember_tow', step);
          const back = remember();
          clearEncounter('ember_tow_defense');
          goBack(back);
        }
        if (id === 'shrine_gale' && !rpg.flag('shrine_gale_ready')) {
          if (!rpg.flag('shrine_gale_aligned')) useIt('shrine_gale_vane', step);
          mount();
          for (const marker of ['shrine_gale_check', 'shrine_gale_finish']) {
            const target = B.sites.get(marker)!.pos;
            const flag = marker === 'shrine_gale_check' ? marker : 'shrine_gale_ready';
            for (let t = 0; !rpg.flag(flag) && t < 8; t += DT) {
              look(target);
              pad.stick(0, 0.65);
              frame();
            }
          }
          dismount();
          settle();
        }
        if (id === 'shrine_echo' && !rpg.flag('shrine_echo_ready')) useIt('shrine_echo_answer', step);
        if (id === 'chime_gale' && !rpg.flag('gull_louvers')) useIt('gull_louvers', step);
        useIt(id, step);
      }
      return;
    case 'reach': {
      const s = B.sites.get(o.location)!;
      const w = walkTo(() => s.pos, Math.max(1, s.radius * 0.5), 180, done);
      if (!w.ok) walkIssues.push(`${step}: walking into '${o.location}' at ${fmt(s.pos)}: ${w.why}`);
      return;
    }
    case 'flag': {
      if (o.flag === 'starter_ram') {
        toWp(6);
        const safe = remember();
        killWhile((foe) => foe.spawnId === 'westgate_duel' || foe.spawnId === 'westgate_road', done, 15);
        goBack(safe);
        return;
      }
      if (o.flag === 'opening_kitewick') return toWp(1);
      if (o.flag === 'board_patch') {
        useIt('tam', step, true);
        rpg.dialog.choose('patch:orchard');
        rpg.dialog.close();
        return;
      }
      if (o.flag === 'first_road_drawn') {
        useIt('kite_run_pennant', step);
        const road = B.zone.windRoads.definitions.get('practice');
        const flow = B.flows.river('line:practice:skyward');
        if (!road || !flow) throw new Error('the Kite Run pennant did not arm an opening line');
        expect(player.mode).toBe('board');
        for (let t = 0; !done() && !fellAt && t < 14; t += DT) frame();
        if (!done() || fellAt) walkIssues.push(`${step}: the opening line did not weave after taking it at the pennant`);
        const trip = landOn(road.to, 30);
        if (!trip.ok) walkIssues.push(`${step}: the opening line: ${trip.why}`);
        return;
      }
      if (o.flag === 'first_road_passenger') {
        for (let t = 0; !done() && t < 20; t++) idle(1);
        return;
      }
      if (['kitewick_launched', 'kitewick_broadside', 'kitewick_home'].includes(o.flag)) {
        if (o.flag === 'kitewick_home') {
          useIt('maren', step, true);
          expect(rpg.dialog.current?.lines).toHaveLength(1);
          expect(rpg.dialog.current?.choices[0]?.id).toBe('maren_home');
          rpg.dialog.choose('maren_home');
          expect(rpg.flag('kitewick_maren_home')).toBe(1);
          expect(rpg.flag('kitewick_home')).toBe(0);
        } else useIt('kitewick_helm', step);
        for (let t = 0; !done() && t < 105; t++) idle(1);
        if (o.flag === 'kitewick_home') expect(here()).toBe('kitewick_deck');
        return;
      }
      if (o.flag === 'oda_last_ride') {
        useIt('oda_ride_start', step);
        const road = W.ways.find((way) => way.id === 'orchard_overpass')!;
        const finish = B.sites.get('oda_ride_finish')!;
        const walk = walkTo(() => road.from.pos, 1.8, 180);
        if (!walk.ok) walkIssues.push(`${step}: walking to the Orchard pennant: ${walk.why}`);
        const trip = rideRiver(road, 'kitewick_deck', 60, 2.5, finish.pos);
        if (!trip.ok) walkIssues.push(`${step}: flying with Oda: ${trip.why}`);
        return;
      }
      if (o.flag === 'board_mounted') {
        mount();
        idle(0.3);
        dismount();
        settle();
        return;
      }
      if (o.flag.endsWith('_ridden')) return rideForFlag(o.flag, step);
      if (GALLERIES.some((g) => g.id === o.flag)) {
        const control = o.flag.startsWith('rootvault_g') ? `rootvault_air_${o.flag.at(-1)}` : o.flag === 'gull_rigging' ? 'gull_yard' : null;
        if (control && !rpg.flag(control)) useIt(control, step);
        if (o.flag === 'rootvault_g2') {
          expect(rpg.flag('rootvault_air_2')).toBe(0);
          idle(4);
          expect(B.sites.pos('rootvault_worker')?.distanceTo(B.sites.pos('rootvault_worker_safe')!)).toBeLessThan(0.01);
        }
        if (o.flag === 'rootvault_g3') {
          expect(B.flows.river('rootvault_keel_draft')?.active).toBe(true);
          const start = remember();
          idle(0.7);
          killWhile((e) => e.spawnId.startsWith(`${o.flag}_`), () => !!rpg.flag('rootvault_keel_room_clear'), 15);
          expect(rpg.flag('rootvault_keel_room_clear')).toBe(1);
          expect(rpg.flag('rootvault_g3')).toBe(0);
          goBack(start);
          useIt('rootvault_keel_latch', step);
          expect(rpg.flag('rootvault_g3')).toBe(1);
          return;
        }
        toWp(6, () => combat.enemies.some((e) => e.alive && e.spawnId.startsWith(`${o.flag}_`) && e.pos.distanceTo(player.pos) < 14));
        const back = remember();
        clearGallery(o.flag);
        goBack(back);
        return;
      }
      if (o.flag === 'kite_target_shot') {
        toWp(3);
        const back = remember();
        shootKites(done);
        goBack(back);
        return;
      }
      if (o.flag === 'mossback_landed') {
        // the waypoint names the Great Updraft until she is on him
        if (here() !== 'mossback') blockers.push(`${step}: the waypoint has no way to Mossback (she is on ${here()})`);
        idle(1);
        return;
      }
      throw new Error(`no way to raise flag '${o.flag}'`);
    }
    case 'kill': {
      const boss = BOSSES.find((b) => o.defIds?.includes(b.defId));
      toWp(boss ? 8 : 6, () => combat.enemies.some((e) => e.alive && killMatches(o, e) && e.pos.distanceTo(player.pos) < 12));
      const back = remember();
      if (boss) bossKill(boss.id, boss.defId);
      else farm(player.pos.clone(), (e) => killMatches(o, e) && (!o.area || e.spawnId.startsWith(o.area) || rpg.quests.lastLocation === o.area), done);
      goBack(back);
      return;
    }
    case 'collect': {
      toWp(6);
      if (o.item === 'windglass' && step === 'mq02/glass') {
        for (const id of ['windglass_line_1', 'windglass_line_2']) if (!rpg.flag(`found:${id}`)) useIt(id, step);
        if (done()) return;
      }
      const kinds = Object.entries(KIND_DROPS).filter(([, l]) => l!.some((d) => d.item === o.item)).map(([k]) => k);
      const back = remember();
      farm(player.pos.clone(), (e) => kinds.includes(e.kind), () => rpg.has(o.item, o.count));
      goBack(back);
      return;
    }
    case 'encounter': {
      const enc = ENCOUNTERS.find((e) => e.id === o.id)!;
      const s = B.sites.get(enc.site)!;
      // walking in starts it
      const w = walkTo(() => s.pos, 4, 180, () => started.has(o.id));
      if (!w.ok) walkIssues.push(`${step}: walking to the '${o.id}' fight at ${fmt(s.pos)}: ${w.why}`);
      const back = remember();
      clearEncounter(o.id);
      goBack(back);
      return;
    }
  }
}
const started = new Set<string>();

function useWalkNear(p: Vector3, step: string, what: string): void {
  const w = walkTo(() => p, 4, 150);
  if (!w.ok) walkIssues.push(`${step}: walking near '${what}' at ${fmt(p)}: ${w.why}`);
}

interface StepTravel {
  step: string;
  ways: string[];
  seconds: number;
}
const stepTravel: StepTravel[] = [];

function mainStep(): { id: string; at: number; key: string } | null {
  const qp = rpg.core.state.quests.active.find((q) => QUESTS[q.id]?.kind === 'main');
  if (!qp) return null;
  return { id: qp.id, at: qp.step, key: `${qp.id}/${QUESTS[qp.id].steps[qp.step].id}` };
}

/** One step: follow the waypoint's ways until it points at the objective, then do it. */
function walkStep(id: string, at: number, key: string): void {
  const def = QUESTS[id];
  const step = def.steps[at];
  const legsBefore = legs.length;
  const t0 = gameTime;
  let shortcutTime = 0;
  debugStep = !!DEBUG && key.includes(DEBUG);
  for (let guard = 0; guard < 30; guard++) {
    if (rpg.quests.progress(id)?.step !== at) break;
    rpg.quests.track(id);
    idle(0.3);
    let wp = director.waypoint;
    // the objective is on another place and the waypoint has no way there (yet: a story wind opens on a tick)
    for (let k = 0; k < 10 && wp && !wp.kind && !W.targetPlaces(wp.target ?? wp.pos).includes(here() ?? '-'); k++) {
      idle(0.5);
      wp = director.waypoint;
    }
    if (wp && !wp.kind && here() && W.targetPlaces(wp.target ?? wp.pos).length && !W.targetPlaces(wp.target ?? wp.pos).includes(here()!)) {
      blockers.push(`${key}: no open way from ${here()} to ${W.targetPlaces(wp.target ?? wp.pos).join('/')} ('${wp.label}' at ${fmt(wp.pos)})`);
    }
    if (wp?.kind) {
      // The live marker stays at the exit during the last drop onto a moving deck.
      // A brief roof contact can end the leg before she drops to the road below.
      const previous = legs.at(-1);
      if (wp.onWay && previous?.step === key && previous.way === wp.wayId && previous.ok) continue;
      takeWay(wp, key);
      continue;
    }
    const i = step.objectives.findIndex((o, k) => !o.optional && !objectiveDone(id, k, at));
    if (i < 0) {
      idle(0.5);
      continue;
    }
    const before = gameTime;
    const o = step.objectives[i];
    const travelling = o.type === 'talk' || o.type === 'reach' || o.type === 'interact' || (o.type === 'flag' && o.flag.endsWith('_ridden'));
    try {
      doObjective(id, at, o, i, wp, key);
    } catch (e) {
      blockers.push(`${key}: ${(e as Error).message}`);
    }
    if (!travelling) shortcutTime += gameTime - before;
  }
  if (rpg.quests.progress(id)?.step === at) {
    blockers.push(`${key}: did not advance (she is on ${here() ?? 'nothing'} at ${fmt(player.pos)})`);
    rpg.dev.completeStep(id);
    idle(0.2);
  }
  stepTravel.push({ step: key, ways: legs.slice(legsBefore).map((l) => `${l.way}${l.ok ? '' : ' (FAILED)'}`), seconds: gameTime - t0 - shortcutTime });
}

// ───────────────────────── the walk ─────────────────────────

describe('the main quest, travelled by the real player (headless)', () => {
  let walkMs = 0;
  let earlyContinue = false;
  const finalRideLines: string[] = [];
  beforeAll(async () => {
    B = await buildRealWorld();
    W = B.zone.ways;
    const storage = memoryStorage();
    rpg = createRpg({ storage, rng: seeded(5), now: () => 0, autoload: false });
    player = new Player(B.physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
    player.flow = B.flows;
    player.teleport(B.zone.start.clone(), B.zone.startYaw);
    rig.yaw = B.zone.startYaw;
    combat = createCombat({ world: B.physics, player, stats: () => rpg.combatStats(), rng: seeded(16) });
    player.combat = combat;
    const noop = () => undefined;
    B.zone.bind({ player: player as unknown as ZoneCtx['player'], combat, rpg, fx: new Proxy({}, { get: () => noop }) as ZoneCtx['fx'] });
    director = createDirector(
      { rpg, combat, sites: B.sites, player, input: pad, islands: B.world.byId, world: B.physics, ways: W, ground: B.physics },
      { storage, rng: seeded(28), happenings: false, worldStamp: B.physics.stamp(), journey: createJourneySaveAdapter(B.zone, rpg) },
    );
    offs.push(bus.on('playerFell', () => {
      if (!fellAt) fellAt = player.pos.clone();
    }));
    offs.push(bus.on('questFlag', (e) => void flagsSeen.add(e.flag)));
    offs.push(bus.on('encounterStarted', (e) => void started.add(e.id)));
    offs.push(bus.on('encounterCleared', (e) => void cleared.add(e.id)));
    offs.push(bus.on('toast', ({ text }) => {
      if (text.startsWith('Warden:') || text.startsWith('Oda:')) finalRideLines.push(text);
    }));
    idle(0.5);
    const t = performance.now();
    for (let guard = 0; guard < 200; guard++) {
      const s = mainStep();
      if (!s) break;
      if (s.key === 'mq02/tam' && !earlyContinue) {
        expect(director.save()).toBe(true);
        expect(director.load()).toBe(true);
        expect(B.physics.isOpenGround(player.pos)).toBe(true);
        expect(rpg.equipped.board?.itemId).toBe('board_plank');
        expect(mainStep()?.key).toBe(s.key);
        earlyContinue = true;
      }
      walkStep(s.id, s.at, s.key);
    }
    walkMs = performance.now() - t;
    if (PRINT) {
      const out = ['', `the main quest travelled: ${gameTime.toFixed(0)} game s in ${(walkMs / 1000).toFixed(0)} s`, ''];
      out.push(`${'step'.padEnd(16)} ${'secs'.padStart(6)}  ways`);
      for (const s of stepTravel) out.push(`${s.step.padEnd(16)} ${s.seconds.toFixed(0).padStart(6)}  ${s.ways.join(', ') || '-'}`);
      out.push('', 'legs:');
      for (const l of legs) out.push(`  ${l.step.padEnd(16)} ${l.way.padEnd(34)} ${l.from} -> ${l.to} ${l.seconds.toFixed(1)} s ${l.ok ? 'ok' : `FAILED: ${l.why}`}`);
      if (walkIssues.length) out.push('', 'walks:', ...walkIssues.map((x) => `  ${x}`));
      if (crossings.size) out.push('', 'winds crossing the one she rode:', ...[...crossings].map(([k, p]) => `  ${k} at ${fmt(p)}`));
      if (blockers.length) out.push('', 'blockers:', ...blockers.map((x) => `  ${x}`));
      printOut(out.join('\n'));
    }
  }, 900_000);

  afterAll(() => {
    for (const off of offs) off();
    director?.dispose();
    rpg?.dispose();
  });

  it('finishes the main quest after continuing an early save', () => {
    expect(earlyContinue).toBe(true);
    for (const id of MAIN_QUEST_IDS) expect(rpg.quests.isComplete(id), id).toBe(true);
    expect(finalRideLines).toEqual([
      'Warden: “Keep your feet under you, Warden.”',
      'Oda: I said it was good advice. Never said it was easy.',
    ]);
    expect(blockers).toEqual([]);
  });

  it('takes every way the waypoint names on her own, inside its budget and without a fall', () => {
    expect(legs.filter((l) => !l.ok).map((l) => `${l.step} ${l.way}: ${l.why}`)).toEqual([]);
  });

  it('walks to every objective on the place she stands on', () => {
    expect(walkIssues).toEqual([]);
  });

  it('uses the real controller to deliver a postgame parcel and continues at home', () => {
    const town = B.zone.kitewick!;
    const follow = (id: string) => {
      const way = W.ways.find((route) => route.id === id)!;
      expect(way.open(), id).toBe(true);
      takeWay({ kind: way.kind, wayId: way.id, pos: way.from.pos, exit: way.to.pos, label: id }, 'postgame/mail');
      const leg = legs.at(-1);
      expect(leg?.ok, `${id}: ${leg?.why}`).toBe(true);
    };
    expect(rpg.quests.isComplete('mq10')).toBe(true);
    if (here() !== 'kitewick_deck') follow('kitewick:gangway_west');
    useIt('departure_bell', 'postgame/mail', true);
    expect(rpg.dialog.current?.choices).toContainEqual(expect.objectContaining({ id: 'voyage:mail' }));
    rpg.dialog.choose('voyage:mail');
    rpg.dialog.close();
    useIt('kitewick_helm', 'postgame/mail');
    for (let t = 0; town.state.phase !== 'berth' && t < 60; t++) idle(1);
    expect(town.state).toMatchObject({ phase: 'berth', voyage: 'mail' });
    expect(here()).toBe('kitewick_deck');
    follow('kitewick_voyage_mail');
    useIt('crew_mail_post', 'postgame/mail');
    expect(rpg.crewVoyageReady, blockers.at(-1)).toBe(true);
    follow('kitewick_voyage_mail:return');
    useIt('kitewick_helm', 'postgame/mail');
    for (let t = 0; town.state.phase !== 'moored' && t < 60; t++) idle(1);
    expect(town.state.phase).toBe('moored');
    expect(rpg.flag('crew_home:mail')).toBe(1);
    expect(director.save()).toBe(true);
    expect(director.load()).toBe(true);
    expect(rpg.flag('crew_home:mail')).toBe(1);
    expect(rpg.crewVoyage).toBeNull();
    expect(B.physics.isOpenGround(player.pos)).toBe(true);
    expect(blockers).toEqual([]);
  }, 60_000);
});
