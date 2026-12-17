/**
 * The main quest on the REAL world, headless: the zone the game builds
 * (tests/world/harness.ts), the real rpg, combat (on the real physics) and
 * director, ticked in Game.frame's order. A scripted stand-in for the player
 * is teleported to whatever the current step points at, and then does what a
 * player does there: talks through the interact prompt, uses quest objects
 * (their real onUse), stands in sites so the director raises
 * locationReached, rides platforms so their own ticks fire, and kills what
 * the director spawned through combat's melee/shot path.
 *
 * Only the player controller's own flags (board mount, sky roads) are put on
 * the bus by hand; each such place names its emitter in src/player/player.ts.
 *
 * The checks:
 *  1. the walkthrough: new game → mq10 complete, Captain Vane dead. A step
 *     that does not complete is recorded as a blocker, forced with the dev
 *     helper so the walk can find the next one, and fails the test at the end.
 *     Also caught: reach steps that complete before the player goes there,
 *     story-gated ways (winds, movers) that never open, steps without a
 *     waypoint, places with no ground to stand on.
 *  2. every side quest, accepted from its giver and walked the same way.
 *  3. the main quest again with a save + reload before every step, a rebuilt
 *     world before every main quest, and a lost first try at every fight.
 *  4. static reachability of every quest step (main + side), bounty and
 *     happening objective against the built world and the data.
 *  5. progression: the level the walkthrough reaches on quest xp plus only
 *     the kills the quests demand (MAINQUEST_PRINT=1 prints the numbers).
 */
import { Vector3, type Object3D } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bus, type GameEvents } from '../../src/core/events';
import { G } from '../../src/core/physics';
import { createCombat, zephraLockPos, type Combat } from '../../src/game/combat';
import type { Enemy, IncomingHit, MeleeSweep, Platform, PlayerMode } from '../../src/game/contracts';
import { ENEMY_DEFS } from '../../src/game/data/enemies';
import { ITEMS } from '../../src/game/data/items';
import { KIND_DROPS, RARE_DROPS, SIGNATURE_DROPS } from '../../src/game/data/loot';
import { NPCS } from '../../src/game/data/npcs';
import {
  BOUNTIES, COLLECTIBLES, HAPPENINGS, MAIN_QUEST_IDS, QUEST_LIST, QUESTS, SIDE_QUEST_IDS, type Objective, type QuestDef,
} from '../../src/game/data/quests';
import { SIDE_ENDINGS } from '../../src/game/data/journey';
import { SHOPS } from '../../src/game/data/shops';
import {
  AMBIENT_SPAWNS, BOSSES, DEFAULT_RARE_CHANCE, DEFAULT_RESPAWN, ENCOUNTERS, GALLERIES, HELD_BY, SITE_AMBIENT,
} from '../../src/game/data/spawns';
import { createDirector, RESPAWN_SECONDS, type Director } from '../../src/game/director';
import { createJourneySaveAdapter } from '../../src/game/director/journeySave';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { killMatches } from '../../src/game/rpg/quests';
import { xpForLevel } from '../../src/game/rpg/progression';
import { memoryStorage } from '../../src/game/rpg/save';
import type { Interactable } from '../../src/world/sites';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld, printOut, type BuiltWorld } from '../world/harness';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const PRINT = !!env?.MAINQUEST_PRINT;
const DT = 1 / 60;

/** Every source file, raw, for the "who emits this flag" scan. */
const SRC = import.meta.glob('../../src/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

// ───────────────────────── the stand-in player ─────────────────────────

interface StandIn {
  pos: Vector3;
  vel: Vector3;
  yaw: number;
  radius: number;
  height: number;
  mode: PlayerMode;
  platform: Platform | null;
  invulnerable: boolean;
  frozen: boolean;
  launched: boolean;
  readonly alive: boolean;
  applyHit(h: IncomingHit): boolean;
  teleport(p: Vector3, yaw?: number): void;
  revive(p: Vector3, yaw: number): void;
  die(): void;
  rideGust(to: Vector3, h: number, dur: number): void;
  mountBoard(yaw?: number): boolean;
}

interface Walk {
  B: BuiltWorld;
  rpg: Rpg;
  combat: Combat;
  director: Director;
  player: StandIn;
  peacefulDiversions: boolean;
  log: { type: keyof GameEvents; payload: any }[];
  of<K extends keyof GameEvents>(type: K): GameEvents[K][];
  dispose(): void;
}

interface WalkOpts {
  rpgStore?: ReturnType<typeof memoryStorage>;
  dirStore?: ReturnType<typeof memoryStorage>;
  /** Continue from the saves, the way main.ts does (rpg autoloads, then director.load()). */
  load?: boolean;
  lootRng?: () => number;
  peacefulDiversions?: boolean;
}

const LOGGED: (keyof GameEvents)[] = [
  'locationReached', 'questFlag', 'interacted', 'npcTalked', 'encounterStarted', 'encounterCleared', 'bossCleared',
  'enemyKilled', 'xpGained', 'questCompleted', 'questStepChanged', 'levelUp',
];

function makeWalk(B: BuiltWorld, o: WalkOpts = {}): Walk {
  const rpg = createRpg({ storage: o.rpgStore ?? memoryStorage(), rng: o.lootRng ?? seeded(5), now: () => 0, autoload: !!o.load });
  const pos = B.zone.start.clone();
  const player: StandIn = {
    pos,
    vel: new Vector3(),
    yaw: B.zone.startYaw,
    radius: 0.4,
    height: 1.8,
    mode: 'foot',
    platform: null,
    // perfect dodging: this walks the chain and counts xp, it does not test the balance
    invulnerable: true,
    frozen: false,
    launched: false,
    get alive() {
      return player.mode !== 'dead';
    },
    applyHit(h) {
      if (player.invulnerable || player.mode === 'dead') return false;
      rpg.takeDamage(h.damage, h.source);
      return true;
    },
    teleport(p, yaw) {
      pos.copy(p);
      player.vel.set(0, 0, 0);
      if (yaw !== undefined) player.yaw = yaw;
    },
    revive(p, yaw) {
      player.mode = 'foot';
      player.teleport(p, yaw);
    },
    die() {
      player.mode = 'dead';
    },
    rideGust() {},
    mountBoard(yaw) {
      if (player.mode !== 'foot' || !rpg.unlocked('board')) return false;
      player.mode = 'board';
      if (yaw !== undefined) player.yaw = yaw;
      return true;
    },
  };
  const combat = createCombat({ world: B.physics, player, stats: () => rpg.combatStats(), rng: seeded(16) });
  const noop = () => undefined;
  const fx = new Proxy({}, { get: () => noop }) as ZoneCtx['fx'];
  B.zone.bind({ player: player as unknown as ZoneCtx['player'], combat, rpg, fx });
  const input = { pressed: (a: 'interact') => a === 'interact' && pressed };
  let pressed = false;
  const director = createDirector(
    { rpg, combat, sites: B.sites, player, input, islands: B.world.byId, world: B.physics, ground: B.physics },
    {
      storage: o.dirStore ?? memoryStorage(), rng: seeded(28), happenings: false,
      journey: createJourneySaveAdapter(B.zone, rpg),
    },
  );
  if (o.load) director.load();
  const log: Walk['log'] = [];
  const offs = LOGGED.map((t) => bus.on(t, (payload: any) => void log.push({ type: t, payload })));
  offs.push(bus.on('questStepChanged', (p) => {
    if (p.stepIndex > 0) endedAt.set(`${p.questId}#${p.stepIndex - 1}`, director.zone ?? 'nowhere');
  }));
  offs.push(bus.on('questCompleted', (p) => {
    endedAt.set(`${p.questId}#${QUESTS[p.questId].steps.length - 1}`, director.zone ?? 'nowhere');
  }));
  const w: Walk = {
    B, rpg, combat, director, player, log, peacefulDiversions: !!o.peacefulDiversions,
    of: (type) => log.filter((e) => e.type === type).map((e) => e.payload),
    dispose() {
      for (const off of offs) off();
      director.dispose();
      rpg.dispose();
    },
  };
  frameFn = (press: boolean) => {
    pressed = press;
    // Game.frame order: physics, player (rides its platform), sites, combat, rpg, director, zone
    B.physics.step(DT);
    if (player.platform) player.platform.carry(player.pos);
    B.sites.update();
    combat.update(DT);
    rpg.update(DT);
    director.update(DT);
    B.zone.update(DT);
    pressed = false;
    gameTime += DT;
  };
  return w;
}

let frameFn: (press: boolean) => void = () => {};
/** Game seconds simulated so far. */
let gameTime = 0;
let W: Walk;
let buildMs = 0;

function run(seconds: number): void {
  const n = Math.max(1, Math.round(seconds / DT));
  for (let i = 0; i < n; i++) frameFn(false);
}

// ───────────────────────── moving the stand-in ─────────────────────────

const _v = new Vector3();

/** Places the stand-in found no ground to stand on (geometry, not logic). */
const standIssues: string[] = [];

/** The platform an anchored thing rides (a site sharing its anchor). */
function platformOf(anchor: Object3D | null): Platform | null {
  if (!anchor) return null;
  for (const s of W.B.sites.sites.values()) if (s.anchor === anchor && s.platform) return s.platform;
  return null;
}

/** Stand on a site (its centre), riding its platform if it has one. */
function goto(id: string): void {
  const s = W.B.sites.get(id);
  if (!s) throw new Error(`no site '${id}'`);
  W.player.platform = s.platform;
  W.player.teleport(_v.copy(s.pos).setY(s.pos.y + 0.05));
  run(0.2);
  const g = W.B.physics.groundY(s.pos.x, s.pos.z, s.pos.y + 1.5, 4);
  if (g === null && !standIssues.some((x) => x.startsWith(`site ${id}:`))) {
    standIssues.push(`site ${id}: no ground within 2.5 m under its centre (${s.pos.toArray().map((n) => n.toFixed(1)).join(', ')})`);
  }
}

/** Stand within reach of an interactable on real ground, and wait for its prompt. */
function approach(it: Interactable): void {
  const plat = platformOf(it.anchor);
  W.player.platform = plat;
  let stood = false;
  for (const [ox, oz] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
    const x = it.pos.x + ox;
    const z = it.pos.z + oz;
    const g = W.B.physics.groundY(x, z, it.pos.y + 0.6, 3.5);
    if (g === null || Math.abs(it.pos.y - g) > 2.4) continue;
    W.player.teleport(_v.set(x, g + 0.02, z));
    stood = true;
    break;
  }
  if (!stood) {
    standIssues.push(`${it.id}: no ground within reach at (${it.pos.x.toFixed(1)}, ${it.pos.y.toFixed(1)}, ${it.pos.z.toFixed(1)})`);
    W.player.teleport(_v.set(it.pos.x + 0.9, it.pos.y - 1, it.pos.z));
  }
  run(3 * DT);
}

/** Press interact on an interactable through the director's prompt (what the interact button does). */
function use(id: string): void {
  const it = W.B.sites.interactable(id);
  if (!it) throw new Error(`no interactable '${id}'`);
  approach(it);
  if (W.director.prompt !== it) {
    const why = !it.enabled ? 'disabled' : it.canUse && !it.canUse() ? 'canUse() is false (no quest wants it)' : HELD_BY[id] ? `held by ${HELD_BY[id]}` : 'out of reach';
    throw new Error(`no prompt for '${id}' (${why}; prompt: ${W.director.prompt?.id ?? 'none'})`);
  }
  frameFn(true);
  run(DT);
  if (id === 'belfry_bell') run(1.3);
}

function talk(npc: string, keepOpen = false): void {
  const target = W.B.sites.interactable(npc);
  if (target) {
    const threatening = (foe: Enemy) => foe.engaged && foe.pos.distanceToSquared(target.pos) < 26 * 26;
    if (W.combat.enemies.some((foe) => foe.alive && threatening(foe))) {
      killWhile(threatening, () => !W.combat.enemies.some((foe) => foe.alive && threatening(foe)), 10);
    }
  }
  use(npc);
  if (!W.rpg.dialog.current) throw new Error(`no dialog with '${npc}'`);
  if (keepOpen) return;
  W.rpg.dialog.close();
  run(DT);
}

// ───────────────────────── fighting ─────────────────────────

const sweep: MeleeSweep = {
  origin: new Vector3(), dir: new Vector3(1, 0, 0), range: 0.6, arcDeg: 360, height: 3,
  power: 60, knock: 0, lift: 0, stagger: 0, tag: 'glaive',
};

/** Step up to an enemy and hit it once, hard (combat's real melee path: byPlayer kill, xp, loot). */
function strike(e: Enemy): void {
  W.player.platform = e.platform;
  W.player.teleport(_v.set(e.pos.x + 1.2, e.pos.y, e.pos.z));
  sweep.origin.set(e.pos.x, e.pos.y + 1, e.pos.z);
  W.combat.playerMelee(sweep);
}

/** Kill live enemies matching `pred` until `done()` (or time runs out). */
function killWhile(pred: (e: Enemy) => boolean, done: () => boolean, maxSeconds = 90): void {
  for (let t = 0; t < maxSeconds * 4 && !done(); t++) {
    const target = W.combat.enemies.find((e) => e.alive && pred(e));
    if (!target) {
      run(0.25);
      continue;
    }
    strike(target);
    run(0.25);
  }
}

/** Farm near `home`: kill matching enemies; step away so they respawn; repeat until done. */
function farm(home: string, pred: (e: Enemy) => boolean, done: () => boolean, rounds = 10): void {
  for (let r = 0; r < rounds && !done(); r++) {
    goto(home);
    run(0.5);
    const site = W.B.sites.get(home)!;
    killWhile((e) => pred(e) && e.pos.distanceTo(site.pos) < 100, done, 20);
    run(1);
    if (done()) return;
    // let the loot orbs fly home, then walk off so the groups respawn
    W.player.platform = null;
    W.player.teleport(_v.copy(site.pos).add(new Vector3(0, 60, 0)));
    run(DEFAULT_RESPAWN + 3);
  }
}

function clearEncounter(id: string): void {
  const enc = ENCOUNTERS.find((e) => e.id === id);
  if (!enc) throw new Error(`no encounter '${id}'`);
  goto(enc.site);
  run(1);
  if (!W.of('encounterStarted').some((e) => e.id === id)) throw new Error(`encounter '${id}' did not start at '${enc.site}'`);
  for (let i = 0; i < 60 && !W.of('encounterCleared').some((e) => e.id === id); i++) {
    killWhile((e) => e.spawnId.startsWith(id), () => !W.combat.enemies.some((e) => e.alive && e.spawnId.startsWith(id)), 10);
    // stay put at the site between waves
    goto(enc.site);
    run(1);
  }
  if (!W.of('encounterCleared').some((e) => e.id === id)) throw new Error(`encounter '${id}' never cleared`);
}

function clearGallery(id: string): void {
  const gal = GALLERIES.find((g) => g.id === id)!;
  goto(gal.site);
  run(0.5);
  const alive = gal.groups.reduce((n, _g, i) => n + W.combat.groupAlive(`${id}_${i}`), 0);
  if (alive === 0) throw new Error(`gallery '${id}' spawned nothing at '${gal.site}'`);
  killWhile((e) => e.spawnId.startsWith(`${id}_`), () => W.of('questFlag').some((f) => f.flag === id), 60);
  run(1);
  if (!W.of('questFlag').some((f) => f.flag === id)) throw new Error(`gallery '${id}' never raised its flag`);
}

const _lp = new Vector3();
function bossKill(spawnId: string, defId: string): void {
  const spec = BOSSES.find((b) => b.id === spawnId)!;
  goto(spec.site);
  run(1);
  let boss = W.combat.enemies.find((e) => e.spawnId === spawnId && e.defId === defId);
  if (!boss) throw new Error(`boss '${defId}' not spawned at '${spec.site}'`);
  for (let t = 0; t < 4000 && boss.alive; t++) {
    const z = W.combat.enemies.find((e) => e.kind === 'zephra' && e.alive);
    if (z) {
      if (!W.rpg.weapon('ranged')) throw new Error("Zephra's chain-locks need a ranged weapon, none equipped");
      // Vane perches while Zephra is chained: shoot the chain-locks (bolts from below)
      for (let i = 0; i < 3; i++) {
        if ((z.fx[`lock${i}`] ?? 0) <= 0) continue;
        zephraLockPos(z, i, _lp);
        W.combat.playerShoot({ kind: 'bolt', origin: new Vector3(_lp.x, _lp.y - 3, _lp.z), dir: new Vector3(0, 1, 0), charge: 1 });
        break;
      }
    } else {
      strike(boss);
    }
    run(0.25);
    boss = W.combat.enemies.find((e) => e.spawnId === spawnId && e.defId === defId) ?? boss;
  }
  run(2);
  if (boss.alive) throw new Error(`boss '${defId}' survived`);
}

// ───────────────────────── per-objective driver ─────────────────────────

/**
 * Flags only the player controller raises (it is not built headless): put on
 * the bus by hand after standing at the flag's hint site.
 */
const PLAYER_FLAGS: Record<string, string> = {
  board_mounted: 'src/player/player.ts (mounting the board)',
  glowbridge_ridden: 'src/player/player.ts (board on a glow bridge)',
  windriver_ridden: 'src/player/player.ts (riding a wind river flow)',
  updraft_ridden: 'src/player/player.ts (riding an updraft flow)',
};

function mainQp() {
  return W.rpg.core.state.quests.active.find((q) => QUESTS[q.id]?.kind === 'main');
}

function mainStep(): string {
  const qp = mainQp();
  if (!qp) return W.rpg.quests.isComplete('mq10') ? 'done' : 'none';
  return `${qp.id}/${QUESTS[qp.id].steps[qp.step].id}`;
}

/** Objective `i` of the quest's current step is done (or the step it belonged to, `at`, is over). */
function objectiveDone(questId: string, i: number, at?: number): boolean {
  const qp = W.rpg.quests.progress(questId);
  if (!qp || (at !== undefined && qp.step !== at)) return true;
  const o = W.rpg.quests.currentStep(qp)!.objectives[i];
  return W.rpg.quests.objectiveDone(o, qp.progress[i] ?? 0);
}

function doFlag(questId: string, i: number, flag: string, hint: string | undefined): void {
  const at = W.rpg.quests.progress(questId)?.step;
  const done = () => objectiveDone(questId, i, at);
  if (flag === 'starter_ram') {
    goto('westgate_duel');
    killWhile((foe) => foe.spawnId === 'westgate_duel', done, 5);
    return;
  }
  if (flag === 'opening_kitewick') return goto('kitewick');
  if (flag === 'board_patch') {
    talk('tam', true);
    W.rpg.dialog.choose('patch:orchard');
    W.rpg.dialog.close();
    return;
  }
  if (flag === 'first_road_drawn') {
    use('kite_run_pennant');
    const lane = W.B.zone.windRoads.definitions.get('practice')!.lanes[0];
    W.player.platform = null;
    expect(W.player.mode).toBe('board');
    for (const point of lane.curve.getSpacedPoints(Math.ceil(lane.curve.getLength()))) {
      W.player.teleport(point);
      run(DT);
      if (done()) break;
    }
    W.player.mode = 'foot';
    return;
  }
  if (flag === 'first_road_passenger') {
    for (let t = 0; !done() && t < 20; t++) run(1);
    return;
  }
  if (['kitewick_launched', 'kitewick_broadside', 'kitewick_home'].includes(flag)) {
    use('kitewick_helm');
    for (let t = 0; !done() && t < 105; t++) run(1);
    return;
  }
  if (flag === 'oda_last_ride') {
    use('oda_ride_start');
    W.player.mode = 'board';
    goto('oda_ride_watch');
    goto('oda_ride_finish');
    W.player.mode = 'foot';
    return;
  }
  if (GALLERIES.some((g) => g.id === flag)) {
    const control = flag.startsWith('rootvault_g') ? `rootvault_air_${flag.at(-1)}` : flag === 'gull_rigging' ? 'gull_yard' : null;
    if (flag === 'rootvault_g2') {
      if (!W.rpg.flag('rootvault_shutter_turned') && !W.rpg.flag('rootvault_air_2')) use('rootvault_air_2');
      run(4);
    } else if (flag === 'rootvault_g3') {
      if (!W.rpg.flag('rootvault_keel_pressure') && !W.rpg.flag('rootvault_air_3')) use('rootvault_air_3');
      if (!W.rpg.flag('rootvault_air_3')) use('rootvault_keel_latch');
    } else if (control && !W.rpg.flag(control)) use(control);
    return clearGallery(flag);
  }
  // what the player controller needs before it can do these (src/player/player.ts)
  const boardFlags = ['board_mounted', 'glowbridge_ridden', 'mossback_landed'];
  if (boardFlags.includes(flag) && !W.rpg.unlocked('board')) throw new Error(`'${flag}' needs the board, which is not unlocked`);
  if (flag === 'kite_target_shot' && !W.rpg.weapon('ranged')) throw new Error(`'${flag}' needs a ranged weapon, none equipped`);
  if (PLAYER_FLAGS[flag]) {
    const h = W.B.sites.get(`hint_${flag}`);
    if (h) goto(`hint_${flag}`);
    if (flag === 'windriver_ridden' || flag === 'updraft_ridden') {
      // a wind flow must really blow where the hint points
      const wind = W.B.flows.windAt(W.player.pos, new Vector3());
      if (wind.length() < 0.5) throw new Error(`no wind at hint_${flag}`);
    }
    // emitted in the game by PLAYER_FLAGS[flag]
    bus.emit('questFlag', { flag });
    run(0.1);
    return;
  }
  if (flag === 'kite_target_shot') {
    // Zone.update pops a practice kite when a player projectile passes it and emits the flag
    goto(hint ?? 'kitewick_dock');
    const targets = (W.B.zone as unknown as { targets: { pos: Vector3; alive: boolean }[] }).targets;
    if (!targets.length) throw new Error('no practice kites in the zone');
    for (let n = 0; n < 40 && !done(); n++) {
      const t = targets.find((k) => k.alive);
      if (!t) {
        run(1);
        continue;
      }
      const dir = new Vector3(1, 0.05, 0.3).normalize();
      W.combat.playerShoot({ kind: 'bolt', origin: t.pos.clone().addScaledVector(dir, -1.6), dir, charge: 1 });
      run(0.2);
    }
    return;
  }
  const kind = flag.endsWith('_found') ? flag.slice(0, -6) : null;
  if (kind && kind in COLLECTIBLES) {
    // the director finds a collectible when the player's chest comes within its radius
    for (let n = 0; n < 40 && !done(); n++) {
      const c = W.B.sites.collectibles.find((x) => x.kind === kind && !x.found);
      if (!c) throw new Error(`no unfound '${kind}' collectible left`);
      W.player.platform = platformOf(c.anchor);
      W.player.teleport(_v.set(c.pos.x, c.pos.y - 0.9, c.pos.z));
      run(0.2);
      if (!c.found) throw new Error(`collectible '${c.id}' was not picked up at its own position`);
    }
    return;
  }
  if (flag === 'mossback_landed') {
    // the leviathan's own tick raises it when the player rides his platform (stand on his back)
    goto('mossback_shrine');
    run(0.5);
    return;
  }
  throw new Error(`walkthrough has no way to raise flag '${flag}'`);
}

function doObjective(def: QuestDef, stepHint: string | undefined, o: Objective, i: number): void {
  const at = W.rpg.quests.progress(def.id)?.step;
  const done = () => objectiveDone(def.id, i, at);
  switch (o.type) {
    case 'talk':
      return talk(o.npc);
    case 'reach':
      return goto(o.location);
    case 'interact':
      for (const id of o.ids) {
        if (done()) return;
        const g = HELD_BY[id];
        if (g) {
          // the holder wakes when the player comes near
          approach(W.B.sites.interactable(id)!);
          run(0.5);
        }
        if (g && W.combat.groupAlive(g) > 0) {
          killWhile((e) => e.spawnId === g, () => W.combat.groupAlive(g) === 0, 30);
          if (W.combat.groupAlive(g) > 0) {
            const live = W.combat.enemies.filter((e) => e.spawnId === g).map((e) => `${e.defId} alive=${e.alive} hp=${Math.round(e.hp)} at ${e.pos.toArray().map((n) => n.toFixed(1))}`);
            throw new Error(`'${id}' is held by '${g}' and the stand-in could not kill it (${W.combat.groupAlive(g)} alive; bodies: ${live.join(', ') || 'none spawned'})`);
          }
        }
        if (id === 'shrine_ember' && !W.rpg.flag('shrine_ember_ready')) {
          use('shrine_ember_tow');
          clearEncounter('ember_tow_defense');
        }
        if (id === 'shrine_gale' && !W.rpg.flag('shrine_gale_ready')) {
          use('shrine_gale_vane');
          W.player.mode = 'board';
          goto('shrine_gale_check');
          goto('shrine_gale_finish');
          W.player.mode = 'foot';
        }
        if (id === 'shrine_echo' && !W.rpg.flag('shrine_echo_ready')) use('shrine_echo_answer');
        if (id === 'chime_gale' && !W.rpg.flag('gull_louvers')) use('gull_louvers');
        use(id);
      }
      return;
    case 'flag':
      return doFlag(def.id, i, o.flag, stepHint);
    case 'kill': {
      const boss = BOSSES.find((b) => o.defIds?.includes(b.defId));
      if (boss) return bossKill(boss.id, boss.defId);
      const home = o.area ?? stepHint ?? nearestGroupSite(o) ?? def.zone;
      const pred = (e: Enemy) => killMatches(o, e) &&
        (!o.area || e.spawnId.startsWith(o.area) || W.rpg.quests.lastLocation === o.area);
      return farm(home, pred, done);
    }
    case 'collect': {
      if (o.item === 'windglass' && stepHint === 'goatfell') {
        for (const id of ['windglass_line_1', 'windglass_line_2']) if (!W.rpg.flag(`found:${id}`)) use(id);
        if (done()) return;
      }
      const kinds = Object.entries(KIND_DROPS).filter(([, l]) => l!.some((d) => d.item === o.item)).map(([k]) => k);
      const home = stepHint ?? def.zone;
      return farm(home, (e) => kinds.includes(e.kind), () => W.rpg.has(o.item, o.count), 12);
    }
    case 'encounter': {
      const diversion = o.id === 'windfall_raid' ? 'windfall_raider_sail' : o.id === 'mossback_boarding' ? 'mossback_approach_line' : undefined;
      if (W.peacefulDiversions && diversion) return use(diversion);
      return clearEncounter(o.id);
    }
  }
}

/** Island of the nearest ambient group a kill objective matches (what the waypoint would point at). */
function nearestGroupSite(o: { defIds?: string[]; kinds?: string[] }): string | null {
  let best: string | null = null;
  let bd = Infinity;
  for (const a of AMBIENT_SPAWNS) {
    const def = ENEMY_DEFS[a.defId];
    const s = W.B.sites.get(a.island);
    if (!def || !s || !killMatches(o, { defId: a.defId, kind: def.kind, rank: def.rank })) continue;
    const d = s.pos.distanceToSquared(W.player.pos);
    if (d < bd) {
      bd = d;
      best = a.island;
    }
  }
  return best;
}

interface StepRecord {
  key: string;
  level: number;
  xp: number;
  seconds: number;
}

// ───────────────────────── static reachability ─────────────────────────

/** Flags something in src/ raises as a quest event (questFlag on the bus, or rpg's flagEvent). */
function flagEmitters(): { literal: Set<string>; patterns: RegExp[] } {
  const literal = new Set<string>();
  const patterns: RegExp[] = [];
  // The opening credit and patch use persistent milestones. Lock credit has a payload identity.
  for (const flag of ['starter_ram', 'opening_kitewick', 'board_patch', 'zephra_lock']) literal.add(flag);
  for (const [file, text] of Object.entries(SRC)) {
    if (file.includes('/data/')) continue;
    // { flag: 'x' } and { flag: cond ? 'a' : 'b' }: every literal in the expression
    for (const m of text.matchAll(/questFlag',\s*\{\s*flag:\s*([^}]+)\}/g)) {
      for (const l of m[1].matchAll(/(===|!==)?\s*'([^']+)'/g)) if (!l[1]) literal.add(l[2]);
    }
    for (const m of text.matchAll(/flagEvent\(\s*'([^']+)'/g)) literal.add(m[1]);
    // `const flag = \`lit:${id}\`` … `bus.emit('questFlag', { flag })`
    if (/questFlag',\s*\{\s*flag\s*\}/.test(text) || /flagEvent\(\s*`/.test(text)) {
      for (const m of text.matchAll(/(?:flag\s*=\s*|flagEvent\(\s*)`([^`]+)`/g)) {
        const re = m[1].replace(/[.*+?^()|[\]\\]/g, '\\$&').replace(/\$\{[^}]+\}/g, '.+');
        patterns.push(new RegExp(`^${re}$`));
      }
    }
  }
  return { literal, patterns };
}

/** Enemy defs that can actually appear (ambient on built islands, galleries, bosses, encounters, raids). */
function spawnableDefs(B: BuiltWorld): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (defId: string, where: string, rareChance = DEFAULT_RARE_CHANCE) => {
    const l = out.get(defId) ?? [];
    l.push(where);
    out.set(defId, l);
    const rare = ENEMY_DEFS[defId]?.rareId;
    if (rareChance > 0 && rare) add(rare, `${where} (rare)`, 0);
  };
  for (const a of AMBIENT_SPAWNS) if (B.world.byId.has(a.island)) add(a.defId, a.id, a.rareChance);
  for (const g of GALLERIES) if (B.sites.get(g.site)) g.groups.forEach((s, i) => add(s.defId, `${g.id}_${i}`, s.rareChance));
  for (const b of BOSSES) if (B.sites.get(b.site)) add(b.defId, b.id, 0);
  for (const e of ENCOUNTERS) if (B.sites.get(e.site)) e.waves.forEach((w, wi) => {
    w.groups.forEach((s, gi) => add(s.defId, `${e.id}_w${wi + 1}_${gi}`, s.rareChance));
  });
  for (const s of SITE_AMBIENT) if (B.sites.get(s.site)) add(s.defId, s.id, s.rareChance);
  if (out.has('boss_vane')) add('boss_zephra', 'storm_crown:zephra (Vane spawns her)', 0);
  return out;
}

/** Spawn group ids (and the island / site each stands on). */
function spawnGroups(): { id: string; defId: string; place: string }[] {
  const out: { id: string; defId: string; place: string }[] = [];
  for (const a of AMBIENT_SPAWNS) out.push({ id: a.id, defId: a.defId, place: a.island });
  for (const g of GALLERIES) g.groups.forEach((s, i) => out.push({ id: `${g.id}_${i}`, defId: s.defId, place: g.site }));
  for (const b of BOSSES) out.push({ id: b.id, defId: b.defId, place: b.site });
  for (const e of ENCOUNTERS) e.waves.forEach((w, wi) => w.groups.forEach((s, gi) => out.push({ id: `${e.id}_w${wi + 1}_${gi}`, defId: s.defId, place: e.site })));
  for (const s of SITE_AMBIENT) out.push({ id: s.id, defId: s.defId, place: s.site });
  return out;
}

/** Where an item can come from. */
function itemSources(B: BuiltWorld): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const add = (item: string, from: string) => {
    const l = out.get(item) ?? [];
    l.push(from);
    out.set(item, l);
  };
  const defs = spawnableDefs(B);
  const kinds = new Set([...defs.keys()].map((d) => ENEMY_DEFS[d]?.kind));
  for (const [kind, list] of Object.entries(KIND_DROPS)) {
    if (!kinds.has(kind as never)) continue;
    for (const d of list!) add(d.item, `${kind} drop`);
  }
  for (const [defId, list] of Object.entries({ ...RARE_DROPS, ...SIGNATURE_DROPS })) {
    if (!defs.has(defId)) continue;
    for (const d of list) add(d.item, `${defId} drop`);
  }
  for (const s of Object.values(SHOPS)) for (const e of s.entries) if (e.item) add(e.item, `shop ${s.id}`);
  for (const q of QUEST_LIST) {
    for (const it of q.rewards.items ?? []) add(it.item, `${q.id} reward`);
    for (const st of q.steps) {
      for (const a of [...(st.onStart ?? []), ...(st.onComplete ?? [])]) if (a.do === 'giveItem') add(a.item, `${q.id}/${st.id}`);
    }
  }
  for (const h of Object.values(HAPPENINGS)) {
    if (h.perTick) add(h.perTick.item, `happening ${h.id}`);
    for (const t of h.tiers) for (const it of t.items ?? []) add(it.item, `happening ${h.id}`);
  }
  for (const c of Object.values(COLLECTIBLES)) for (const m of c.milestones) for (const it of m.items ?? []) add(it.item, `${c.kind} milestone`);
  return out;
}

function staticProblems(B: BuiltWorld): string[] {
  const problems: string[] = [];
  const { literal, patterns } = flagEmitters();
  const galleryIds = new Set(GALLERIES.map((g) => g.id));
  const collectFlags = new Set(Object.keys(COLLECTIBLES).map((k) => `${k}_found`));
  const flagOk = (f: string) => literal.has(f) || galleryIds.has(f) || collectFlags.has(f) || patterns.some((p) => p.test(f));
  const defs = spawnableDefs(B);
  const groups = spawnGroups();
  const items = itemSources(B);
  const sites = B.sites;

  for (const id of Object.keys(ENEMY_DEFS)) {
    if (!defs.has(id)) problems.push(`enemy '${id}' has no spawn or obtainable variant in the built world`);
  }

  const killOk = (o: { defIds?: string[]; kinds?: string[]; area?: string }, where: string) => {
    for (const d of o.defIds ?? []) if (!ENEMY_DEFS[d]) problems.push(`${where}: unknown enemy def '${d}'`);
    const matches = (defId: string) => {
      const def = ENEMY_DEFS[defId];
      return !!def && killMatches(o, { defId, kind: def.kind, rank: def.rank });
    };
    const any = [...defs.keys()].some(matches);
    if (!any) problems.push(`${where}: nothing that spawns matches ${JSON.stringify({ defIds: o.defIds, kinds: o.kinds })}`);
    if (o.area) {
      if (!sites.get(o.area) && !ENCOUNTERS.some((encounter) => encounter.id === o.area)) {
        problems.push(`${where}: kill area '${o.area}' is not a site or scripted encounter`);
      }
      const inArea = groups.some((g) => (g.id.startsWith(o.area!) || g.place === o.area) && matches(g.defId));
      if (!inArea) problems.push(`${where}: no matching spawn group in area '${o.area}'`);
    }
  };

  for (const q of QUEST_LIST) {
    if (q.giver) {
      const it = sites.interactable(q.giver);
      if (!it || it.kind !== 'npc') problems.push(`${q.id}: giver '${q.giver}' is not an npc in the world`);
    }
    for (const f of q.requires?.flags ?? []) if (!flagOk(f)) problems.push(`${q.id}: requires flag '${f}' that nothing raises`);
    for (const r of q.requires?.quests ?? []) if (!QUESTS[r]) problems.push(`${q.id}: requires unknown quest '${r}'`);
    if (!q.autoStart && !q.giver) problems.push(`${q.id}: neither autoStart nor a giver: it can never start`);
    for (const st of q.steps) {
      const where = `${q.id}/${st.id}`;
      for (const a of [...(st.onStart ?? []), ...(st.onComplete ?? []), ...(st.onFail ?? [])]) {
        if ((a.do === 'giveItem' || a.do === 'takeItem') && !ITEMS[a.item]) problems.push(`${where}: action item '${a.item}' unknown`);
        if (a.do === 'startEncounter' && !ENCOUNTERS.some((e) => e.id === a.id)) problems.push(`${where}: startEncounter '${a.id}' has no spawn data`);
      }
      if (st.hint && !sites.get(st.hint) && !sites.interactable(st.hint)) problems.push(`${where}: hint '${st.hint}' is not a site`);
      st.objectives.forEach((o) => {
        if (o.optional) return;
        switch (o.type) {
          case 'talk': {
            const it = sites.interactable(o.npc);
            if (!it || it.kind !== 'npc') problems.push(`${where}: talk npc '${o.npc}' is not an npc in the world`);
            if (!NPCS[o.npc]) problems.push(`${where}: talk npc '${o.npc}' has no NPCS entry`);
            break;
          }
          case 'reach': {
            const s = sites.get(o.location);
            if (!s) problems.push(`${where}: reach '${o.location}' is not a site`);
            else if (s.radius <= 0) problems.push(`${where}: reach '${o.location}' has radius 0 (never fires)`);
            break;
          }
          case 'interact':
            for (const id of o.ids) if (!sites.interactable(id)) problems.push(`${where}: interactable '${id}' does not exist`);
            if ((o.count ?? o.ids.length) > o.ids.length) problems.push(`${where}: needs ${o.count} of only ${o.ids.length} ids`);
            break;
          case 'flag':
            if (!flagOk(o.flag)) {
              const set = QUEST_LIST.some((qq) => qq.steps.some((s2) => [...(s2.onStart ?? []), ...(s2.onComplete ?? [])].some((a) => a.do === 'setFlag' && a.flag === o.flag)));
              problems.push(`${where}: flag '${o.flag}' has no questFlag emitter in src/${set ? ' (only a setFlag action sets it, which never reaches flag objectives)' : ''}`);
            }
            if (galleryIds.has(o.flag)) {
              const g = GALLERIES.find((x) => x.id === o.flag)!;
              if (!sites.get(g.site)) problems.push(`${where}: gallery '${g.id}' site '${g.site}' missing`);
            }
            break;
          case 'kill':
            killOk(o, where);
            for (const d of o.defIds ?? []) {
              if (ENEMY_DEFS[d]?.rank === 'boss' && d !== 'boss_zephra') {
                const b = BOSSES.find((x) => x.defId === d);
                if (!b) problems.push(`${where}: boss '${d}' has no BOSSES entry`);
                else if (!sites.get(b.site)) problems.push(`${where}: boss '${d}' arena site '${b.site}' missing`);
              }
            }
            break;
          case 'collect': {
            if (!ITEMS[o.item]) problems.push(`${where}: item '${o.item}' unknown`);
            const from = (items.get(o.item) ?? []).filter((s) => s !== `${q.id}/${st.id}`);
            if (!from.length) problems.push(`${where}: item '${o.item}' cannot be obtained (no drop, shop or reward)`);
            if (o.count > (ITEMS[o.item]?.stack ?? 0) && ITEMS[o.item]) problems.push(`${where}: needs ${o.count} '${o.item}' but it stacks to ${ITEMS[o.item].stack}`);
            break;
          }
          case 'encounter': {
            const e = ENCOUNTERS.find((x) => x.id === o.id);
            if (!e) {
              problems.push(`${where}: encounter '${o.id}' has no spawn data`);
              break;
            }
            if (!sites.get(e.site)) problems.push(`${where}: encounter '${o.id}' site '${e.site}' missing`);
            const total = e.waves.reduce((n, w) => n + w.groups.reduce((m, g) => m + g.count, 0), 0);
            if (o.kills && o.kills > total) problems.push(`${where}: wants ${o.kills} kills, encounter has ${total} enemies (still clears on encounterCleared)`);
            break;
          }
        }
      });
    }
  }

  for (const b of BOUNTIES) {
    const where = `bounty ${b.id}`;
    killOk({ defIds: b.defIds, kinds: b.kinds }, where);
    if (b.location && !sites.get(b.location)) problems.push(`${where}: location '${b.location}' is not a site`);
    // the bounty's target must exist at a level inside the bounty's band... somewhere
    const lv = groups.filter((g) => {
      const def = ENEMY_DEFS[g.defId];
      return !!def && killMatches({ defIds: b.defIds, kinds: b.kinds }, { defId: g.defId, kind: def.kind, rank: def.rank });
    });
    if (b.elite && !lv.some((g) => ENEMY_DEFS[g.defId]?.rank === 'elite')) problems.push(`${where}: elite bounty but no elite group spawns`);
  }

  for (const h of Object.values(HAPPENINGS)) {
    const o = h.objective;
    const where = `happening ${h.id}`;
    if (o.type === 'flag' && !flagOk(o.flag)) problems.push(`${where}: flag '${o.flag}' has no emitter`);
    if (o.type === 'reach' && !sites.get(o.location)) problems.push(`${where}: reach '${o.location}' is not a site`);
    if (o.type === 'interact' && !sites.interactable(o.id)) problems.push(`${where}: interactable '${o.id}' missing`);
    if (o.type === 'kill') killOk(o, where);
  }

  // a reach step must not already be satisfied where the step before it ends
  const placesOf = (q: QuestDef, k: number): { what: string; pos: Vector3 }[] => {
    const out: { what: string; pos: Vector3 }[] = [];
    const st = q.steps[k];
    const site = (id: string, what: string) => {
      const s = sites.get(id);
      if (s && !s.anchor) out.push({ what, pos: s.pos });
    };
    // the step's map pin: where the player is sent to stand
    if (st.hint) site(st.hint, `hint '${st.hint}'`);
    for (const o of st.objectives) {
      if (o.type === 'talk' || o.type === 'interact') {
        for (const id of o.type === 'talk' ? [o.npc] : o.ids) {
          const it = sites.interactable(id);
          if (it && !it.anchor) out.push({ what: `${o.type} '${id}'`, pos: it.pos });
        }
      } else if (o.type === 'reach') site(o.location, `reach '${o.location}'`);
      else if (o.type === 'encounter') {
        const e = ENCOUNTERS.find((x) => x.id === o.id);
        if (e) site(e.site, `encounter '${o.id}'`);
      } else if (o.type === 'flag') {
        const g = GALLERIES.find((x) => x.id === o.flag);
        if (g) site(g.site, `gallery '${g.id}'`);
      } else if (o.type === 'kill') {
        const b = BOSSES.find((x) => o.defIds?.includes(x.defId));
        if (b) site(b.site, `boss '${b.defId}'`);
      }
    }
    return out;
  };
  for (const q of QUEST_LIST) {
    q.steps.forEach((st, k) => {
      const prev: { what: string; pos: Vector3 }[] = [];
      if (k > 0) prev.push(...placesOf(q, k - 1).map((p) => ({ ...p, what: `${q.id}/${q.steps[k - 1].id} ${p.what}` })));
      else if (q.autoStart) {
        for (const r of q.requires?.quests ?? []) {
          const rq = QUESTS[r];
          if (rq) prev.push(...placesOf(rq, rq.steps.length - 1).map((p) => ({ ...p, what: `${r}/${rq.steps[rq.steps.length - 1].id} ${p.what}` })));
        }
      }
      for (const o of st.objectives) {
        if (o.type !== 'reach') continue;
        const s = sites.get(o.location);
        if (!s || s.radius <= 0) continue;
        const hh = s.halfHeight > 0 ? s.halfHeight : s.radius;
        for (const p of prev) {
          const d = Math.hypot(p.pos.x - s.pos.x, p.pos.z - s.pos.z);
          if (d <= s.radius && Math.abs(p.pos.y - s.pos.y) <= hh) {
            problems.push(`${q.id}/${st.id}: reach '${o.location}' (r ${s.radius}) already covers ${p.what}, ${d.toFixed(1)} m from its centre: the step completes on the spot`);
          }
        }
      }
    });
  }

  // quest-gated drops must name a quest that really collects them
  for (const [kind, list] of Object.entries(KIND_DROPS)) {
    for (const d of list!) {
      if (!d.quest) continue;
      const q = QUESTS[d.quest];
      const wants = q?.steps.some((s) => s.objectives.some((o) => o.type === 'collect' && o.item === d.item));
      if (!wants) problems.push(`KIND_DROPS.${kind}: '${d.item}' is gated on '${d.quest}', which never collects it`);
    }
  }
  return problems;
}

// ───────────────────────── is the way open? ─────────────────────────

/**
 * The walk teleports, so for steps whose way there is a story-gated wind or
 * mover, check the world really opened it (the zone's own unlock hooks and
 * ticks): returns what is shut, or null.
 */
const WAYS: Record<string, () => string | null> = {
  'mq03/roads': () => {
    const h = W.B.sites.get('hint_glowbridge_ridden');
    if (!h) return 'no hint_glowbridge_ridden site';
    const hit = W.B.physics.cast(new Vector3(h.pos.x, h.pos.y + 2, h.pos.z), new Vector3(0, -1, 0), 5, G.GLOW);
    return hit < 0 ? 'no glow bridge under hint_glowbridge_ridden' : null;
  },
  'mq07/land': () => {
    if (!W.B.flows.updraft('great_updraft')?.active) return "the Great Updraft did not wake (unlock 'great_updraft')";
    // he hurries to the updraft when called and waits there until caught
    const h = W.B.sites.get('hint_mossback_landed')!.pos;
    const m = W.B.sites.get('mossback')!;
    for (let t = 0; t < 240; t++) {
      if (Math.hypot(m.pos.x - h.x, m.pos.z - h.z) < 40) return null;
      run(1);
    }
    return `Old Mossback never came to the Great Updraft (at ${m.pos.toArray().map((n) => n.toFixed(0)).join(', ')})`;
  },
  'mq08/dock': () => {
    // he carries the player up and dwells by the Heights landing
    const h = W.B.sites.get('heights_landing')!.pos;
    const m = W.B.sites.get('mossback_shrine')!;
    for (let t = 0; t < 240; t++) {
      if (m.pos.distanceTo(h) < 45) return null;
      run(1);
    }
    return 'Old Mossback never came within 45 m of heights_landing';
  },
  'mq09/rigging': () => {
    if (!W.B.flows.river('ember_wake')?.active) return "the Ember Wake river did not open (unlock 'cinder_gull')";
    const s = W.B.sites.get('gull_rigging')!;
    return s.pos.y < 0 ? 'the Cinder Gull is still hidden' : null;
  },
  'mq10/crown': () => {
    run(1.2); // the crown re-checks its gate every 64 frames
    return W.B.flows.river('gale_road')?.active ? null : 'the Gale Road did not open';
  },
};

// ───────────────────────── walking a quest ─────────────────────────

/** Where the player stood when each step ended: `questId#stepIndex` → director zone. */
const endedAt = new Map<string, string>();

/**
 * Do every step of an active quest the way a player would. A step that does
 * not complete is recorded in `out`, then forced with the dev helper so the
 * walk can go on. A step with a reach objective that completed before the
 * walk got to it (its site's zone covers where the player already stood) is
 * recorded too.
 */
/** Get knocked out the real way (rpg hp to 0 → playerDied → the director's respawn) and wake at the shrine. */
let knockOuts = 0;
function knockOut(): void {
  knockOuts++;
  W.player.invulnerable = false;
  W.rpg.takeDamage(1e7);
  W.player.invulnerable = true;
  if (!W.rpg.dead) throw new Error('a huge hit did not knock the player out');
  if (W.player.alive) throw new Error('playerDied did not reach the director');
  run(RESPAWN_SECONDS.died + 1);
  if (!W.player.alive || W.rpg.dead) throw new Error('the player did not respawn');
  W.player.platform = null;
}

/** Start a fight, get partway, get knocked out (the fight resets; the real objective then runs again). */
function loseFight(o: Objective): void {
  if (o.type === 'encounter') {
    const e = ENCOUNTERS.find((x) => x.id === o.id)!;
    goto(e.site);
    run(2);
    let n = 0;
    killWhile((x) => x.spawnId.startsWith(o.id), () => ++n > 2, 10);
  } else if (o.type === 'flag' && GALLERIES.some((g) => g.id === o.flag)) {
    const g = GALLERIES.find((x) => x.id === o.flag)!;
    goto(g.site);
    run(0.5);
    let n = 0;
    killWhile((x) => x.spawnId.startsWith(`${g.id}_`), () => ++n > 2, 10);
  } else if (o.type === 'kill' && BOSSES.some((b) => o.defIds?.includes(b.defId))) {
    const b = BOSSES.find((x) => o.defIds!.includes(x.defId))!;
    goto(b.site);
    run(1);
    const boss = W.combat.enemies.find((x) => x.spawnId === b.id && x.defId === b.defId);
    for (let t = 0; t < 40 && boss && boss.alive && boss.hp > boss.maxHp * 0.7; t++) {
      strike(boss);
      run(0.25);
    }
  } else return;
  knockOut();
}

function walkQuest(id: string, out: string[], rec: StepRecord[], reloadEachStep = false): void {
  const def = QUESTS[id];
  const seen = new Set<number>();
  for (let guard = 0; guard < 40 && W.rpg.quests.isActive(id); guard++) {
    const qp = W.rpg.quests.progress(id)!;
    const at = qp.step;
    const step = def.steps[at];
    const key = `${id}/${step.id}`;
    seen.add(at);
    if (reloadEachStep) {
      // quit and continue: save, then load in place (the player wakes at the nearest shrine)
      W.director.save();
      W.director.load();
      run(0.5);
      if (W.rpg.quests.progress(id)?.step !== at) {
        out.push(`${key}: save + load moved the quest from step ${at} to ${W.rpg.quests.progress(id)?.step ?? 'none'}`);
        if (!W.rpg.quests.isActive(id)) break;
        continue;
      }
    }
    const level = W.rpg.level;
    const xpAtStart = W.rpg.xp;
    // the tracked quest's waypoint must point somewhere (the board mount has no place by design)
    W.rpg.quests.track(id);
    run(0.3);
    if (!W.director.waypoint && !step.objectives.every((o) => o.type === 'flag' && o.flag === 'board_mounted')) {
      waypointIssues.push(`${key}: the director has no waypoint`);
    }
    const shut = WAYS[key]?.();
    if (shut) out.push(`${key}: the way is shut: ${shut}`);
    let err: unknown = null;
    try {
      step.objectives.forEach((o, i) => {
        if (o.optional || objectiveDone(id, i, at)) return;
        if (reloadEachStep) loseFight(o);
        doObjective(def, step.hint, o, i);
      });
      run(0.5);
    } catch (e) {
      err = e;
    }
    if (W.rpg.quests.progress(id)?.step === at) {
      const open = step.objectives
        .map((o, i) => (!o.optional && !objectiveDone(id, i, at) ? o.text : null))
        .filter(Boolean);
      out.push(`${key}: ${err ? (err as Error).message : 'step did not advance'} [open: ${open.join('; ')}]`);
      W.rpg.dev.completeStep(id);
      run(0.2);
    }
    rec.push({ key, level, xp: W.rpg.xp, seconds: gameTime });
    if (key === 'mq10/vane' && rec === steps) {
      vaneLevel = level;
      vaneXp = xpAtStart;
    }
  }
  def.steps.forEach((st, i) => {
    if (seen.has(i) || !st.objectives.some((o) => o.type === 'reach')) return;
    out.push(`${id}/${st.id}: completed before the player went there (reach fired while standing in '${endedAt.get(`${id}#${i}`) ?? '?'}': the site's zone overlaps it)`);
  });
}

// ───────────────────────── the tests ─────────────────────────

/**
 * The walk fights Captain Vane at this level or higher. Today quest xp plus
 * only the kills the quests demand reach L11 at Vane and L12 only from
 * mq10's own reward.
 */
const MIN_VANE_LEVEL = 11;

const steps: StepRecord[] = [];
const blockers: string[] = [];
const sideSteps: StepRecord[] = [];
const sideBlockers: string[] = [];
const reloadSteps: StepRecord[] = [];
const reloadBlockers: string[] = [];
const waypointIssues: string[] = [];
const budget: string[] = [];
const retryBudget: string[] = [];
const explorationBudget: string[] = [];
let ordinaryDrops = false;
let vaneLevel = 0;
let vaneXp = 0;
/** The main walk's progression numbers (printed with MAINQUEST_PRINT=1). */
let mainSummary: string[] = [];
let walkSeconds = 0;

function readBudget(chapter: string, losses = 0): string {
  const { rpg } = W;
  const { melee, ranged, board } = rpg.equipped;
  const tonics = ['tonic_minor', 'tonic', 'tonic_major'].map((id) => rpg.inventory.count(id));
  return `  ${chapter} L${rpg.level} / ${rpg.xp} XP / ${rpg.marks} marks / tonics ${tonics.join(',')} / ${melee?.itemId ?? 'none'}, ${ranged?.itemId ?? 'none'}, ${board?.itemId ?? 'none'} / ${losses} defeats`;
}

describe('main quest on the real world (headless)', () => {
  beforeAll(async () => {
    const t0 = performance.now();
    const B = await buildRealWorld();
    buildMs = performance.now() - t0;
    const ordinaryLoot = seeded(5);
    W = makeWalk(B, { lootRng: () => ordinaryDrops ? ordinaryLoot() : 0.9999, peacefulDiversions: true });
  }, 120_000);

  afterAll(() => {
    if (!PRINT || !W) return;
    const lines = [
      `main quest walkthrough (world build ${Math.round(buildMs)} ms, ${Math.round(walkSeconds)} s game time)`,
      ...steps.map((s) => `  ${s.key.padEnd(22)} L${String(s.level).padStart(2)}  xp ${String(s.xp).padStart(6)}  t ${Math.round(s.seconds)}`),
      ...mainSummary,
      '  chapter budget with both diversions, optional drops disabled and no purchases:',
      ...budget,
      '  chapter budget with reloads and defeats:',
      ...retryBudget,
      '  budget through the ten optional side stories:',
      ...explorationBudget,
      `  blockers: ${blockers.length ? '' : 'none'}`,
      ...blockers.map((b) => `    ${b}`),
      'side quests:',
      ...sideSteps.map((s) => `  ${s.key.padEnd(22)} L${String(s.level).padStart(2)}  xp ${String(s.xp).padStart(6)}  t ${Math.round(s.seconds)}`),
      `  side blockers: ${sideBlockers.length ? '' : 'none'}`,
      ...sideBlockers.map((b) => `    ${b}`),
      `  reload blockers: ${reloadBlockers.length ? '' : 'none'}`,
      ...reloadBlockers.map((b) => `    ${b}`),
      `  waypoint issues: ${waypointIssues.length ? '' : 'none'}`,
      ...waypointIssues.map((b) => `    ${b}`),
      `  stand issues: ${standIssues.length ? '' : 'none'}`,
      ...standIssues.map((b) => `    ${b}`),
    ];
    printOut(lines.join('\n'));
  });

  it('walks from a new game to mq10 complete with Captain Vane dead', () => {
    const { rpg } = W;
    // a new game: the world's own start spot, mq01 auto-started
    W.player.teleport(W.B.zone.start);
    run(0.5);
    expect(mainStep()).toBe('mq01/oda');
    expect(SIDE_QUEST_IDS.filter((id) => rpg.quests.isComplete(id))).toEqual([]);
    for (const id of MAIN_QUEST_IDS) {
      if (!rpg.quests.isActive(id)) {
        blockers.push(`${id}: did not auto-start after the previous main quest`);
        continue;
      }
      walkQuest(id, blockers, steps);
      if (id === 'mq03') {
        goto('kitewick_dock');
        expect(W.director.startHappening('kite_raid')).toBe(true);
        run(76);
        expect(rpg.ferry.status).toBe('lost');
      }
      budget.push(readBudget(id));
    }
    ordinaryDrops = true;
    walkSeconds = gameTime;
    const xpBy: Record<string, number> = {};
    for (const x of W.of('xpGained')) xpBy[x.source] = (xpBy[x.source] ?? 0) + x.amount;
    const kills = W.of('enemyKilled').filter((k) => k.byPlayer);
    const byRank: Record<string, number> = {};
    for (const k of kills) byRank[k.enemy.rank] = (byRank[k.enemy.rank] ?? 0) + 1;
    mainSummary = [
      `  xp earned by source: ${JSON.stringify(xpBy)} (total ${Object.values(xpBy).reduce((a, b) => a + b, 0)}, capped at ${xpForLevel(12)})`,
      `  player kills: ${kills.length} ${JSON.stringify(byRank)}`,
      `  deaths not by the player: ${W.of('enemyKilled').filter((k) => !k.byPlayer).map((k) => `${k.enemy.spawnId}${k.knockedOff ? ' (fell)' : ''}`).join(', ') || 'none'}`,
      `  entering the Vane fight: L${vaneLevel}, xp ${vaneXp} (L12 at ${xpForLevel(12)}: ${xpForLevel(12) - vaneXp} short); after mq10: L${rpg.level}`,
    ];
    for (const id of MAIN_QUEST_IDS) expect(rpg.quests.isComplete(id), id).toBe(true);
    expect(SIDE_QUEST_IDS.filter((id) => rpg.quests.isComplete(id))).toEqual([]);
    expect(Object.values(SIDE_ENDINGS).filter((flag) => rpg.flag(flag))).toEqual([]);
    expect(rpg.flag('oda_last_ride')).toBe(1);
    expect(blockers, 'main quest blockers').toEqual([]);
    expect(W.of('bossCleared').map((b) => b.defId)).toEqual(['boss_keelwarden', 'boss_grask', 'boss_vane']);
    expect(rpg.flag('boss_defeated:vane')).toBe(1);
    expect(rpg.flag('windfall_raider_sail')).toBe(1);
    expect(rpg.flag('mossback_approach_line')).toBe(1);
    expect(kills.filter(({ enemy }) => /^(windfall_raid|mossback_boarding)/.test(enemy.spawnId))).toEqual([]);
    // Progression allows the noncombat story choices without purchases or optional loot.
    expect(vaneLevel, 'level going into the final boss').toBeGreaterThanOrEqual(MIN_VANE_LEVEL);
    expect(rpg.level, 'level when the main quest ends').toBe(12);
  }, 600_000);

  it('walks every side quest (accepted from its giver after the main quest)', () => {
    const { rpg } = W;
    const marksBefore = rpg.marks;
    explorationBudget.push(readBudget('before'));
    for (const id of SIDE_QUEST_IDS) {
      const q = QUESTS[id];
      try {
        talk(q.giver!, true);
        let view = rpg.dialog.current;
        if (view && !view.choices.some((c) => c.id === `accept:${id}`)) view = rpg.dialog.choose(`offer:${id}`);
        if (view?.choices.some((c) => c.id === `accept:${id}`)) rpg.dialog.choose(`accept:${id}`);
        rpg.dialog.close();
        run(0.1);
      } catch (e) {
        sideBlockers.push(`${id}: could not talk to giver '${q.giver}': ${(e as Error).message}`);
        continue;
      }
      if (!rpg.quests.isActive(id)) {
        sideBlockers.push(`${id}: '${q.giver}' did not offer it (or it could not be accepted)`);
        continue;
      }
      walkQuest(id, sideBlockers, sideSteps);
      explorationBudget.push(readBudget(id));
      if (!rpg.quests.isComplete(id)) sideBlockers.push(`${id}: not complete after the walk`);
    }
    expect(rpg.marks).toBeGreaterThan(marksBefore);
    expect(sideBlockers, 'side quest blockers').toEqual([]);
    expect(Object.keys(SIDE_ENDINGS).sort()).toEqual([...SIDE_QUEST_IDS].sort());
    for (const flag of Object.values(SIDE_ENDINGS)) expect(rpg.flag(flag), flag).toBe(1);
  }, 600_000);

  it('can be finished across reloads and defeats: save + load before every step, a rebuilt world per main quest, a lost first try at every fight', async () => {
    W.dispose();
    const rpgStore = memoryStorage();
    const dirStore = memoryStorage();
    W = makeWalk(await buildRealWorld(), { rpgStore, dirStore });
    W.player.teleport(W.B.zone.start);
    run(0.5);
    for (const id of MAIN_QUEST_IDS) {
      // close the game and start it again from the saves
      W.director.save();
      W.dispose();
      W = makeWalk(await buildRealWorld(), { rpgStore, dirStore, load: true });
      run(0.5);
      if (!W.rpg.quests.isActive(id)) {
        reloadBlockers.push(`${id}: not active after reloading (complete: ${W.rpg.quests.isComplete(id)})`);
        continue;
      }
      walkQuest(id, reloadBlockers, reloadSteps, true);
      retryBudget.push(readBudget(id, knockOuts));
    }
    for (const id of MAIN_QUEST_IDS) expect(W.rpg.quests.isComplete(id), id).toBe(true);
    expect(reloadBlockers, 'blockers when reloading before every step').toEqual([]);
    // six galleries, two encounters, three bosses: each lost once
    expect(knockOuts).toBe(GALLERIES.length + 2 + BOSSES.length);
  }, 600_000);

  it('stood on real ground wherever the walks went, and every step had a waypoint', () => {
    expect(standIssues, 'places with no ground to stand on').toEqual([]);
    expect(waypointIssues, 'steps without a waypoint').toEqual([]);
  });

  it('every quest step, bounty and happening objective can be satisfied (static)', () => {
    expect(staticProblems(W.B)).toEqual([]);
  });
});
