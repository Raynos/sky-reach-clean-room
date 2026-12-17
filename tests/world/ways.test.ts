/**
 * The ways graph (src/world/ways.ts) on the real world, and the route-aware
 * quest waypoint (Director.routeWaypoint) on top of it.
 *
 * The zone builders record every way across while they build it; these
 * checks hold the record to the world (every river and updraft the flows
 * carry is a way, every end sits on a place) and then walk the main quest's
 * story with the dev helper, the real rpg, director and zone ticks (so story
 * gates open the way the game opens them), asking at each step: from where
 * the step before left the hero, is there an open route to this step's
 * objective with only what she has unlocked by then?
 */
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { createCombat, type Combat } from '../../src/game/combat';
import type { IncomingHit, Platform, PlayerMode } from '../../src/game/contracts';
import { MAIN_QUEST_IDS, QUESTS } from '../../src/game/data/quests';
import { AMBIENT_SPAWNS } from '../../src/game/data/spawns';
import { createDirector, type Director } from '../../src/game/director';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';
import { OUTER_BRIDGES } from '../../src/world/trails/outer';
import { GLIDE_MIN_DROP, type Leg, Ways } from '../../src/world/ways';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld, printOut, type BuiltWorld } from './harness';

const DT = 1 / 60;
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const PRINT = !!env?.WAYS_PRINT;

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
  currentRiver?: string;
  readonly alive: boolean;
  applyHit(h: IncomingHit): boolean;
  teleport(p: Vector3, yaw?: number): void;
  revive(p: Vector3, yaw: number): void;
  die(): void;
  rideGust(): void;
}

let B: BuiltWorld;
let W: Ways;
let rpg: Rpg;
let combat: Combat;
let director: Director;
let player: StandIn;

function run(seconds: number): void {
  const n = Math.max(1, Math.round(seconds / DT));
  for (let i = 0; i < n; i++) {
    B.physics.step(DT);
    if (player.platform) player.platform.carry(player.pos);
    B.sites.update();
    combat.update(DT);
    rpg.update(DT);
    director.update(DT);
    B.zone.update(DT);
  }
}

/** Stand on a place: its standing point, riding it if it moves. */
function standOn(place: string): void {
  const p = W.place(place);
  if (!p) throw new Error(`no place ${place}`);
  const moving = B.sites.get(place)?.platform ?? null;
  player.teleport(p.pos.clone().setY(p.pos.y + (moving ? 0 : 0.05)));
  player.platform = moving;
}

const fmt = (v: Vector3) => `(${v.x.toFixed(0)}, ${v.y.toFixed(0)}, ${v.z.toFixed(0)})`;
const describeRoute = (r: Leg[]) => r.map((l) => `${W.label(l)} [${l.way.id}]`).join(' > ') || '(already there)';

interface StepRoute {
  key: string;
  from: string;
  to: string[];
  route: Leg[] | null;
}
const story: StepRoute[] = [];
/** Which story-gated winds were open while each main-quest step ran. */
const gates: { key: string; open: string[] }[] = [];
const GATED = ['great_updraft', 'wake_rise', 'ember_wake', 'gale_road'];

it('finds a derived glide without measuring the rim until a rider needs its entry', () => {
  let terrainReads = 0;
  const ways = new Ways([{
    def: { id: 'ridge', x: 0, y: 100, z: 0, r: 10 },
    topY(x, z) { terrainReads++; return x * x + z * z <= 100 ? 100 : null; },
  }]);
  const deck = { pos: new Vector3(32, 85, 0), radius: 6, halfHeight: 3 };
  ways.addMover('deck', 'Moving deck', deck);
  terrainReads = 0;
  const [glide] = ways.legsFrom('ridge', { board: true });
  expect(glide.to.pos).toBe(deck.pos);
  expect(terrainReads).toBe(0);
  deck.pos.set(0, 85, 32);
  const entry = glide.from.pos;
  expect(entry.x).toBeCloseTo(9.2);
  expect(entry.y).toBe(100);
  expect(entry.z).toBe(0);
  const reads = terrainReads;
  expect(reads).toBeGreaterThan(0);
  expect(glide.from.pos).toBe(entry);
  expect(terrainReads).toBe(reads);
});

describe('the ways across (real world, headless)', () => {
  beforeAll(async () => {
    B = await buildRealWorld();
    W = B.zone.ways;
    rpg = createRpg({ storage: memoryStorage(), rng: seeded(5), now: () => 0, autoload: false });
    const pos = B.zone.start.clone();
    player = {
      pos, vel: new Vector3(), yaw: 0, radius: 0.4, height: 1.8, mode: 'foot', platform: null, invulnerable: true, frozen: false, launched: false,
      get alive() {
        return player.mode !== 'dead';
      },
      applyHit: () => false,
      teleport(p, yaw) {
        pos.copy(p);
        player.vel.set(0, 0, 0);
        player.platform = null;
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
    };
    combat = createCombat({ world: B.physics, player, stats: () => rpg.combatStats(), rng: seeded(16) });
    const noop = () => undefined;
    B.zone.bind({ player: player as unknown as ZoneCtx['player'], combat, rpg, fx: new Proxy({}, { get: () => noop }) as ZoneCtx['fx'] });
    director = createDirector(
      { rpg, combat, sites: B.sites, player, input: { pressed: () => false }, islands: B.world.byId, world: B.physics, ways: W },
      { storage: memoryStorage(), rng: seeded(28), happenings: false, ambient: AMBIENT_SPAWNS.filter((g) => g.id === 'westgate_road') },
    );
    run(0.2);
  }, 120_000);

  it('records every connecting wind, every glow bridge and the four barred roads', () => {
    const ids = new Set(W.ways.map((w) => w.id));
    const roomWinds = new Set(['rootvault_keel_draft', 'shrine_gale_circuit']);
    for (const river of B.flows.rivers) {
      if (river.localIsland) {
        expect(W.place(river.localIsland)?.kind, `${river.id} host`).toBe('island');
        expect(W.placeOf(river.pts[0]), `${river.id} departure`).toBe(river.localIsland);
        expect(W.placeOf(river.pts.at(-1)!), `${river.id} landing`).toBe(river.localIsland);
      }
      expect(ids.has(river.id), `river ${river.id}`).toBe(!river.localIsland && !roomWinds.has(river.id));
    }
    for (const u of B.flows.updrafts) expect(ids.has(u.id), `updraft ${u.id}`).toBe(true);
    const count = (k: string) => W.ways.filter((w) => w.kind === k).length;
    expect(count('glow')).toBe(3);
    expect(count('rope')).toBe(11 + OUTER_BRIDGES.length);
    expect(count('vent')).toBeGreaterThanOrEqual(7);
    expect(W.ways.filter((w) => w.kind === 'road').map((w) => w.from.place).sort()).toEqual(['eastgate', 'northgate', 'southgate', 'westgate']);
    expect(W.ways.filter((w) => w.kind === 'road').every((w) => !w.open())).toBe(true);
    // rivers, vents and updrafts only go one way; bridges and the ferry go both
    for (const w of W.ways) {
      if (w.kind === 'river' || w.kind === 'vent' || w.kind === 'updraft') expect(w.oneWay, w.id).toBe(true);
      if (w.kind === 'rope' || w.kind === 'glow' || w.kind === 'ferry') expect(w.oneWay, w.id).toBe(false);
      if (w.kind === 'river' || w.kind === 'glow') expect(w.needs, w.id).toBe('board');
    }
  });

  it('links barred gates and story-free scenic offshoots to the road isles by foot', () => {
    const side = new Set<string>(OUTER_BRIDGES.flat());
    for (const place of side) {
      expect(W.route('anchorhold', [place], { board: false }), `${place} arrival`).not.toBeNull();
      expect(W.route(place, ['anchorhold'], { board: false }), `${place} exit`).not.toBeNull();
    }
  });

  it('offers the lower Belfry net to a rider who has missed the high landing', () => {
    const net = B.sites.get('belfry_west_net')!.pos;
    const to = ['sunken_belfry'];
    const board = { board: true };
    const high = W.routeFromAir(net.clone().setY(net.y + 34), to, board);
    expect(high?.land.id).toBe('sunken_belfry');
    const low = W.routeFromAir(net.clone().setY(net.y + 7), to, board);
    expect(low?.land.id).toBe('belfry_west_net');
    expect(low?.legs.map(({ way }) => way.id)).toEqual(['vent:belfry_west_net-belfry']);
    expect(W.routeFromAir(net.clone().setY(net.y - 4), to, board)?.land.id).not.toBe('belfry_west_net');
  });

  it('puts both ends of every way that joins two places on a place, and its entry on something to stand on', () => {
    const loose: string[] = [];
    const noGround: string[] = [];
    for (const w of W.ways) {
      // the barred roads lead off the zone, the Ember Wake is a loop round the Gull, a skiff flies anywhere
      if (w.kind === 'road' || w.kind === 'skiff' || w.id === 'ember_wake') continue;
      if (!w.from.place) loose.push(`${w.id} entry ${fmt(w.from.pos)}`);
      if (!w.to.place) loose.push(`${w.id} exit ${fmt(w.to.pos)}`);
      if (w.from.place === w.to.place && w.id !== 'windfall_updraft') loose.push(`${w.id}: both ends on ${w.from.place}`);
      // a moving entry is checked by the walk; a fixed one must have ground (or a pier) within 4 m below
      if (W.place(w.from.place ?? '')?.kind === 'mover') continue;
      const g = B.physics.groundY(w.from.pos.x, w.from.pos.z, w.from.pos.y + 1, 5);
      if (g === null) noGround.push(`${w.id} entry ${fmt(w.from.pos)}`);
    }
    expect(loose).toEqual([]);
    expect(noGround).toEqual([]);
  });

  it('names each end where it really is (rivers and vents land where they say)', () => {
    const at = (id: string) => W.ways.find((w) => w.id === id)!;
    expect([at('kite_run').from.place, at('kite_run').to.place]).toEqual(['kitewick', 'windfall']);
    expect([at('kite_return').from.place, at('kite_return').to.place]).toEqual(['windfall', 'kitewick']);
    expect(at('vent:kitewick-goatfell').to.place).toBe('goatfell');
    expect(at('keel_current').to.place).toBe('fisher_cove');
    expect(at('low_road').to.place).toBe('sunken_belfry');
    expect(at('gale_road').to.place).toBe('storm_crown');
    // and the place a point stands on, strictly
    expect(W.placeOf(B.zone.start)).toBe('westgate');
    expect(W.placeOf(B.sites.get('kitewick_square')!.pos)).toBe('kitewick');
    expect(W.placeOf(B.sites.get('rootvault_g2')!.pos)).toBe('rootvault_g2');
    expect(W.placeOf(new Vector3(-150, 300, 0)), 'open sky').toBe(null);
    // on the plinth in the middle of the Shrine of Gales (3.4 m over the island's top there)
    expect(W.placeOf(new Vector3(-82, 402.3, -76))).toBe('shrine_gale');
    // forgiving for goals: the ferry berth on the pier end is Kitewick's, the top of the Great Updraft is Mossback's
    expect(W.targetPlaces(B.sites.get('kitewick_ferry')!.pos)).toEqual(['kitewick']);
    expect(W.targetPlaces(B.sites.get('hint_mossback_landed')!.pos)).toEqual(['mossback']);
  });

  it('labels a leg with its way and where it leads', () => {
    const leg = (from: string, to: string, board = true) => W.route(from, [to], { board })![0];
    expect(W.label(leg('westgate', 'orchard1', false))).toBe('Rope bridge to Orchard Steps');
    expect(W.label(leg('kitewick', 'windfall'))).toBe('Wind river to the Windfall');
    expect(W.label(leg('kitewick', 'anchorhold'))).toBe('Glow bridge to Anchorhold (needs your board)');
    expect(W.label(leg('kitewick', 'goatfell', false))).toBe('Gust vent to Goatfell');
    expect(W.label(leg('anchorhold', 'rootvault_g1'))).toBe('Gust vent to the Root Gallery');
    // a two-way bridge taken backwards
    const back = leg('orchard1', 'westgate', false);
    expect(back.reversed).toBe(true);
    expect(W.label(back)).toBe('Rope bridge to Westgate Rest');
  });

  it('needs the board for glow bridges and winds: Kitewick to the Windfall has no route on foot', () => {
    expect(W.route('kitewick', ['windfall'], { board: false })).toBe(null);
    expect(W.route('kitewick', ['anchorhold'], { board: false })?.map((l) => l.way.id)).toEqual(['ferry:kitewick-anchorhold']);
    expect(W.route('kitewick', ['goatfell'], { board: false })!.map((l) => l.way.id)).toEqual(['vent:kitewick-goatfell']);
    expect(W.route('kitewick', ['windfall'], { board: true })!.map((l) => l.way.id)).toEqual(['kite_run']);
    // a glide is the board's too, and only ever downhill
    for (const l of W.legsFrom('storm_crown', { board: true })) {
      if (l.kind !== 'glide') continue;
      expect(W.place(l.from.place!)!.pos.y - W.place(l.to.place!)!.pos.y).toBeGreaterThanOrEqual(GLIDE_MIN_DROP);
    }
    expect(W.legsFrom('storm_crown', { board: false }).some((l) => l.kind === 'glide')).toBe(false);
  });

  it('the waypoint names the first rope bridge while she is on Westgate, and the objective once across', () => {
    // Help Oda and turn the ram, then choose a crossing.
    rpg.dev.completeStep('mq01');
    rpg.quests.track('mq01');
    const first = W.ways.find((w) => w.id === 'rope:westgate-orchard1')!;
    player.teleport(first.from.pos.clone().setY(first.from.pos.y + 0.05));
    run(0.3);
    expect(W.placeOf(player.pos)).toBe('westgate');
    expect(director.waypoint?.kind).toBeNull();
    expect(director.waypoint?.label).toBe('Turn a road ram with your fan or defeat it');
    rpg.dev.completeStep('mq01');
    standOn('westgate');
    run(0.3);
    let wp = director.waypoint!;
    expect(wp.label).toBe('Rope bridge to Orchard Steps');
    expect(wp.finalLabel).toBe('Fly to Kitewick or take the rope bridges');
    expect(wp.kind).toBe('rope');
    expect(wp.wayId).toBe(first.id);
    expect(wp.pos.distanceTo(first.from.pos)).toBeLessThan(0.01);
    expect(wp.exit!.distanceTo(first.to.pos)).toBeLessThan(0.01);
    expect(wp.legs).toBe(2);
    expect(wp.target!.distanceTo(B.sites.get('kitewick')!.pos)).toBeLessThan(0.01);
    // Walking through the Orchard keeps the rope destination through the span.
    standOn('orchard1');
    run(0.3);
    expect(director.waypoint!.legs).toBe(1);
    const toTown = W.ways.find((w) => w.id === 'rope:orchard1-kitewick')!;
    expect(director.waypoint!.wayId).toBe(toTown.id);
    const crossing = toTown.from.pos.clone().lerp(toTown.to.pos, 0.5);
    crossing.y = (B.physics.groundY(crossing.x, crossing.z, crossing.y + 2, 6) ?? crossing.y) + 0.05;
    player.teleport(crossing);
    run(0.3);
    expect(director.waypoint!.wayId).toBe(toTown.id);
    expect(director.waypoint!.onWay).toBe(true);
    // Mounting on the Steps chooses the visible flight entrance instead.
    standOn('orchard1');
    player.mode = 'board';
    run(0.3);
    expect(director.waypoint!.label).toBe('Wind river to Kitewick');
    player.mode = 'foot';
    // Across: the Reeve's waypoint first leads up from the wharf to the deck.
    standOn('kitewick');
    run(0.5);
    wp = director.waypoint!;
    expect(rpg.quests.progress('mq01')?.step).toBe(3);
    expect(wp.kind).toBe('rope');
    expect(wp.finalLabel).toBe('Speak with Reeve Maren in Kitewick');
    for (const id of ['kitewick:gangway', 'kitewick:gangway_west']) {
      const ramp = W.ways.find((way) => way.id === id)!;
      player.teleport(ramp.from.pos.clone().add(new Vector3(0, 0.05, 0)));
      run(0.3);
      expect(director.waypoint).toMatchObject({ wayId: id, onWay: false });
      const onRamp = ramp.from.pos.clone().lerp(ramp.to.pos, 0.52).add(new Vector3(0, 0, 2.1));
      onRamp.y = B.physics.groundY(onRamp.x, onRamp.z, onRamp.y + 2, 6)! + .05;
      player.teleport(onRamp);
      run(0.3);
      expect(director.waypoint).toMatchObject({ wayId: id, onWay: true });
      expect(director.waypoint!.pos.distanceTo(ramp.to.pos)).toBeLessThan(0.01);
    }
    standOn('kitewick_deck');
    run(0.3);
    wp = director.waypoint!;
    expect(wp.kind ?? null).toBe(null);
    expect(wp.label).toBe('Speak with Reeve Maren in Kitewick');
    expect(wp.pos.distanceTo(B.sites.interactable('maren')!.pos)).toBeLessThan(0.01);
  });

  it('keeps the way she set out on while she is between places, pointing at where it comes out once she is on it', () => {
    // walk back toward Westgate for the Reeve: the bridges again, backwards
    standOn('westgate');
    rpg.quests.track('mq01');
    run(0.3);
    expect(director.waypoint!.label).toBe('Rope bridge to Orchard Steps');
    const bridge = W.ways.find((w) => w.id === 'rope:westgate-orchard1')!;
    // in the air over Westgate before reaching the bridge (a jump, a knock-up): still the bridge's entry
    player.teleport(W.place('westgate')!.pos.clone().setY(W.place('westgate')!.pos.y + 40));
    run(0.3);
    expect(director.waypoint!.label).toBe('Rope bridge to Orchard Steps');
    expect(director.waypoint!.onWay).toBe(false);
    expect(director.waypoint!.pos.distanceTo(bridge.from.pos)).toBeLessThan(0.01);
    // at the entry, then out on the planks: the far end
    player.teleport(bridge.from.pos.clone().setY(bridge.from.pos.y + 0.05));
    run(0.3);
    const mid = bridge.from.pos.clone().lerp(bridge.to.pos, 0.5);
    mid.y = (B.physics.groundY(mid.x, mid.z, mid.y + 2, 6) ?? mid.y) + 0.05;
    player.teleport(mid);
    run(0.3);
    expect(W.placeOf(mid)).toBe(null);
    expect(director.waypoint!.label).toBe('Rope bridge to Orchard Steps');
    expect(director.waypoint!.onWay).toBe(true);
    expect(director.waypoint!.pos.distanceTo(bridge.to.pos)).toBeLessThan(0.01);
  });

  it('is not on the way while she stands on the rim beside it, even after a step onto the planks', () => {
    // a browser bot on Westgate's south rim, 36-39 m from the bridge, was told she was on it
    standOn('westgate');
    rpg.quests.track('mq01');
    run(0.3);
    const bridge = W.ways.find((w) => w.id === 'rope:westgate-orchard1')!;
    const at = (x: number, z: number, y: number) => {
      const g = B.physics.groundY(x, z, y + 3, 8);
      expect(g, `ground at (${x}, ${z})`).not.toBe(null);
      return new Vector3(x, g! + 0.05, z);
    };
    // (-225, 249, 20) is past the island's outline: her capsule hangs over the edge, nothing straight below
    expect(W.placeOf(new Vector3(-225, 249, 20))).toBe(null);
    // from the entry a few metres out on the planks, then back onto the rim
    player.teleport(bridge.from.pos.clone().setY(bridge.from.pos.y + 0.05));
    run(0.3);
    const planks = bridge.from.pos.clone().lerp(bridge.to.pos, 0.35);
    player.teleport(at(planks.x, planks.z, planks.y));
    run(0.3);
    expect(director.waypoint!.onWay).toBe(true);
    for (const [x, y, z] of [[-225, 249, 20], [-229, 249, 20], [-228, 249, 19]]) {
      // the positions the bot logged, as logged
      player.teleport(new Vector3(x, y, z));
      run(0.3);
      const wp = director.waypoint!;
      expect(wp.label, `at (${x}, ${y}, ${z})`).toBe('Rope bridge to Orchard Steps');
      expect(wp.onWay, `at (${x}, ${y}, ${z})`).toBe(false);
      expect(wp.pos.distanceTo(bridge.from.pos), `at (${x}, ${y}, ${z})`).toBeLessThan(0.01);
    }
  });

  it('counts her on a way only on its span: a bridge between its ends, inside a wind, thrown by a vent, on the board for a glide', () => {
    const leg = (id: string): Leg => {
      const w = W.ways.find((x) => x.id === id)!;
      return { way: w, kind: w.kind, from: w.from, to: w.to, reversed: false, cost: 0 };
    };
    const rope = leg('rope:westgate-orchard1');
    const mid = rope.from.pos.clone().lerp(rope.to.pos, 0.5);
    expect(W.onSpan(rope, mid)).toBe(true);
    // beside the planks, and on the rim behind the entry
    expect(W.onSpan(rope, mid.clone().add(new Vector3(0, 0, 6)))).toBe(false);
    const behind = rope.from.pos.clone().sub(rope.to.pos).setY(0).normalize().multiplyScalar(4).add(rope.from.pos);
    expect(W.onSpan(rope, behind)).toBe(false);
    const river = leg('kite_run');
    const inWind = river.way.path[Math.floor(river.way.path.length / 2)];
    expect(W.onSpan(river, inWind)).toBe(true);
    expect(W.onSpan(river, inWind.clone().add(new Vector3(0, 12, 0)))).toBe(false);
    const vent = leg('vent:kitewick-goatfell');
    expect(W.onSpan(vent, vent.from.pos, { launched: false })).toBe(false);
    expect(W.onSpan(vent, vent.from.pos, { launched: true })).toBe(true);
    const glide = W.legsFrom('storm_crown', { board: true }).find((l) => l.kind === 'glide')!;
    expect(W.onSpan(glide, glide.from.pos, { mode: 'foot' })).toBe(false);
    expect(W.onSpan(glide, glide.from.pos, { mode: 'board' })).toBe(true);
  });

  it('uses the closest gangway to the timber town and keeps its objective on deck', () => {
    const west = B.zone.pt('kitewick', -40, 0);
    const east = B.zone.pt('kitewick', 40, 0);
    const westbound = W.route('kitewick', ['kitewick_deck'], { board: false, origin: west });
    const eastbound = W.route('kitewick', ['kitewick_deck'], { board: false, origin: east });
    expect(westbound?.[0].way.id).toBe('kitewick:gangway_west');
    expect(eastbound?.[0].way.id).toBe('kitewick:gangway');
    for (const [side, path] of [['west', westbound], ['east', eastbound]] as const) {
      const climb = path![0];
      expect(W.label(climb)).toBe(`Climb the ${side} stairs to the market`);
      const walkDown = W.route('kitewick_deck', ['kitewick'], { board: false, origin: climb.to.pos });
      expect(walkDown?.[0].way.id).toBe(climb.way.id);
      expect(W.label(walkDown![0])).toBe(`Descend the ${side} stairs to the wharf`);
    }
    expect(W.targetPlaces(B.sites.interactable('maren')!.pos)).toEqual(['kitewick_deck']);
    expect(W.targetPlaces(B.zone.pt('kitewick', 0, 0))).toEqual(['kitewick']);
  });

  it('respects the board: without it the Windfall is only a wind ride from the map away from Kitewick, with it the Kite Return', () => {
    // standing on the Windfall with the Reeve to see in Kitewick
    const unlocks = rpg.core.state.unlocks;
    const original = [...unlocks];
    expect(rpg.unlocked('board')).toBe(true);
    const attuned = [...rpg.core.state.shrines];
    try {
      unlocks.splice(unlocks.indexOf('board'), 1);
      rpg.core.state.shrines.splice(0, rpg.core.state.shrines.length, 'westgate');
      standOn('windfall');
      run(0.3);
      expect(rpg.unlocked('board')).toBe(false);
      expect(director.waypoint!.kind).toBe('shrine');
      expect(director.waypoint!.label).toBe('Ride the wind to Westgate Rest (from the map)');
      // With neither board nor attuned shrine, the waypoint points straight to the objective.
      rpg.core.state.shrines.length = 0;
      run(0.3);
      expect(director.waypoint!.kind ?? null).toBe(null);
      expect(director.waypoint!.label).toBe('Speak with Reeve Maren in Kitewick');
    } finally {
      unlocks.splice(0, unlocks.length, ...original);
      rpg.core.state.shrines.splice(0, rpg.core.state.shrines.length, ...attuned);
    }
    // with the board the wind river home
    run(0.3);
    expect(director.waypoint!.label).toBe('Wind river to Kitewick');
    expect(director.waypoint!.wayId).toBe('kite_return');
    expect(rpg.unlocked('board')).toBe(true);
  });

  it('every main-quest objective has an open route from where the step before left her, with the unlocks held then', () => {
    const fails: string[] = [];
    const shut: string[] = [];
    let at = 'westgate';
    standOn(at);
    run(0.5);
    for (const id of MAIN_QUEST_IDS) {
      for (let guard = 0; guard < 12 && rpg.quests.isActive(id); guard++) {
        const qp = rpg.quests.progress(id)!;
        const key = `${id}/${QUESTS[id].steps[qp.step].id}`;
        rpg.quests.track(id);
        standOn(at);
        run(0.3);
        if (key === 'mq03/pim') {
          const pim = B.sites.interactable('pim')!.pos;
          const updraft = W.ways.find((way) => way.id === 'windfall_updraft')!;
          player.teleport(updraft.from.pos.clone().add(new Vector3(-2, 0.1, 0)));
          run(0.3);
          expect(director.waypoint!.wayId).toBe(updraft.id);
          expect(director.waypoint!.target!.distanceTo(pim)).toBeLessThan(0.1);
          player.teleport(pim.clone().add(new Vector3(0, 0.1, 0)));
          run(0.3);
          expect(director.waypoint!.wayId).toBeNull();
          standOn(at);
          run(0.3);
        }
        gates.push({ key, open: GATED.filter((g) => W.ways.find((w) => w.id === g)!.open()) });
        const wp = director.waypoint;
        if (!wp) {
          // mounting the board can be done anywhere
          if (key !== 'mq02/mount') fails.push(`${key}: no waypoint`);
        } else {
          const to = W.targetPlaces(wp.target ?? wp.pos);
          const board = rpg.unlocked('board');
          const direct = to.length ? W.route(at, to, { board, origin: player.pos }) : null;
          const lift = board && to.includes(at) ? W.localLift(at, player.pos, wp.target ?? wp.pos) : null;
          const route = lift ? [lift] : direct;
          story.push({ key, from: at, to, route });
          if (!to.length) fails.push(`${key}: objective at ${fmt(wp.target ?? wp.pos)} is on no place`);
          else if (!route) fails.push(`${key}: no open route from ${at} to ${to.join('/')}`);
          else {
            for (const l of route) if (!l.way.open()) shut.push(`${key}: ${l.way.id} is shut`);
            at = route.length ? route[route.length - 1].to.place! : at;
            // the waypoint itself: the first leg's entry, named, or the objective once there
            if (route.length) {
              if (route[0].kind === 'glow') {
                expect(wp.pos.distanceTo(route[0].from.pos)).toBeCloseTo(6, 1);
                expect(wp.label).toBe('Line up at the glow bridge');
              } else if (route[0].kind === 'vent' && route[0].to.place?.startsWith('rootvault_')) {
                if (route[0].from.place === 'anchorhold') {
                  expect(wp.label).toBe('Go around the shaft to the signed arch');
                  expect(wp.wayId).toBe('vent:anchorhold-rootvault_g1');
                } else {
                  expect(wp.pos.distanceTo(route[0].from.pos)).toBeLessThan(0.5);
                  expect(wp.label).toBe('Step into the gust vent');
                  expect(wp.near).toBeLessThan(1);
                }
              } else {
                // An entry on a moving deck may have moved since the last refresh.
                expect(wp.pos.distanceTo(route[0].from.pos), `${key} waypoint at the first leg's entry`).toBeLessThan(0.5);
                expect(wp.label, key).toBe(W.label(route[0]));
              }
              expect(wp.kind, key).toBe(route[0].kind);
            } else {
              expect(wp.kind ?? null, key).toBe(null);
              if (key === 'mq05/entrance') {
                expect(wp.label).toBe('Go around the shaft to the signed arch');
                expect(wp.target!.distanceTo(B.sites.pos('rootvault_entrance')!)).toBeLessThan(0.1);
              } else {
                expect(wp.label, key).toBe(wp.finalLabel);
              }
            }
          }
        }
        if (key === 'mq05/anchorhold') {
          const bridge = W.ways.find((way) => way.id === 'glow:kitewick-anchorhold')!;
          const approach = director.waypoint!.pos.clone();
          const axis = bridge.path[1].clone().sub(bridge.from.pos).setY(0).normalize();
          player.teleport(approach.clone().addScaledVector(new Vector3(axis.z, 0, -axis.x), 3));
          player.mode = 'board';
          run(0.3);
          expect(director.waypoint!.pos.distanceTo(approach)).toBeLessThan(0.1);
          player.teleport(approach);
          player.mode = 'foot';
          run(0.3);
          expect(director.waypoint!.label).toBe('Walk onto the light to mount your board');
          expect(director.waypoint!.pos.distanceTo(approach)).toBeLessThan(3);
          expect(director.waypoint!.exit!.distanceTo(bridge.to.pos)).toBeLessThan(.1);
          player.mode = 'board';
          run(0.3);
          expect(director.waypoint!.label).toBe('Ride straight along the glow bridge');
          expect(director.waypoint!.pos.distanceTo(bridge.to.pos)).toBeLessThan(0.1);
          const mid = bridge.path[Math.floor(bridge.path.length * 0.35)].clone().add(new Vector3(0, 0.6, 0));
          player.teleport(mid);
          player.mode = 'board';
          run(0.3);
          expect(director.waypoint!.wayId).toBe(bridge.id);
          rpg.dev.completeStep(id);
          run(0.3);
          expect(director.waypoint!.wayId).toBe(bridge.id);
          expect(director.waypoint!.onWay).toBe(true);
          expect(director.waypoint!.pos.distanceTo(bridge.to.pos)).toBeLessThan(0.1);
          player.teleport(mid.clone().add(new Vector3(0, 26, 0)));
          run(0.3);
          expect(director.waypoint!.wayId).toBeNull();
          expect(director.waypoint!.pos.distanceTo(B.sites.pos('rootvault_entrance')!)).toBeLessThan(0.1);
          player.mode = 'foot';
        } else if (key === 'mq07/suli') {
          const mossback = B.sites.get('mossback')!;
          const deck = mossback.anchor!;
          for (const [x, z, detour] of [[-6.35, 12.09, [-3.45, 0.75]], [0, 12, [3.45, 7]],
            [5.2, 12, null], [-5, -4, null]] as const) {
            player.teleport(deck.localToWorld(new Vector3(x, 0.05, z)));
            player.platform = mossback.platform;
            run(0.3);
            const mark = director.waypoint!;
            const suli = B.sites.interactable('suli')!;
            expect(mark.target!.distanceTo(suli.pos)).toBeLessThan(0.6);
            if (detour) {
              const at = deck.worldToLocal(mark.pos.clone());
              expect(Math.hypot(at.x - detour[0], at.z - detour[1]), `from ${x}, ${z} toward ${at.toArray()}`).toBeLessThan(0.6);
              expect(mark.near).toBe(1.1);
            } else {
              expect(mark.pos.distanceTo(suli.pos)).toBeLessThan(0.6);
              expect(mark.near).toBe(5);
            }
          }
          rpg.dev.completeStep(id);
        } else if (key === 'mq08/report') {
          standOn('shrine_gale');
          run(0.3);
          expect(director.waypoint!.wayId).toBe('gale_ring_3');
          // The live board reaches the north rim while its incoming river is still pulling.
          const arrival = new Vector3(-71.1, 422.7, 78.3);
          expect(W.placeOf(arrival)).toBe('shrine_echo');
          player.teleport(arrival);
          player.mode = 'board';
          player.currentRiver = 'gale_ring_3';
          run(0.3);
          expect(director.waypoint!.wayId).toBe('gale_ring_3');
          expect(director.waypoint!.onWay).toBe(true);
          player.currentRiver = '';
          player.mode = 'foot';
          run(0.3);
          expect(director.waypoint!.wayId).toBe('kitewick_echo_return');
          rpg.dev.completeStep(id);
        } else if (key === 'mq10/crown') {
          for (const [deck, label] of [
            ['gull_hold', 'Climb from the hold to the gun deck'],
            ['gull_gundeck', 'Climb from the gun deck to the open deck'],
          ]) {
            const site = B.sites.get(deck)!;
            player.teleport(site.pos);
            player.platform = site.platform;
            run(0.3);
            expect(director.waypoint!.wayId).toBe('gull_departure');
            expect(director.waypoint!.label).toBe(label);
            expect(director.waypoint!.pos.y).toBeGreaterThan(player.pos.y + 2);
          }
          rpg.dev.completeStep(id);
        } else if (key === 'mq05/galleries') {
          for (const [gallery, next] of [['rootvault_g1', 'rootvault_g2'], ['rootvault_g2', 'rootvault_g3'], ['rootvault_g3', 'rootvault_heart']]) {
            const vent = W.ways.find((way) => way.id === `vent:${gallery}-${next}`)!;
            expect(vent.open(), gallery).toBe(false);
            rpg.flagEvent(gallery);
            expect(vent.open(), gallery).toBe(true);
            expect(W.route(gallery, [next], { board: true })?.[0].way).toBe(vent);
            at = next;
          }
        } else {
          rpg.dev.completeStep(id);
        }
        if (key === 'mq08/launch') B.zone.kitewick?.restore({ phase: 'berth' });
        if (key === 'mq08/report') B.zone.kitewick?.restore({ phase: 'broadside' });
        if (key === 'mq10/vane') rpg.flagEvent('boss_defeated:vane');
        if (key === 'mq10/homeward') B.zone.kitewick?.restore({ phase: 'moored' });
        // story gates open on the zone's own hooks and ticks (the Gale Road re-checks every 64 frames)
        run(key === 'mq10/vane' ? 2.6 : 1.5);
      }
      expect(rpg.quests.isComplete(id), id).toBe(true);
    }
    if (PRINT) printOut(['main quest routes:', ...story.map((s) => `  ${s.key.padEnd(18)} ${s.from.padEnd(16)} -> ${s.to.join('/').padEnd(16)} ${s.route ? describeRoute(s.route) : 'NONE'}`)].join('\n'));
    expect(fails).toEqual([]);
    expect(shut).toEqual([]);
  });

  it('routes over no shut wind: each story wind opens at the step that needs it, not before', () => {
    const firstOpen = (g: string) => gates.find((x) => x.open.includes(g))?.key ?? 'never';
    expect(firstOpen('great_updraft'), 'the Great Updraft wakes when the belfry bell rings').toBe('mq07/land');
    // the three shrines lit (end of mq08/shrines) thin the Stormwall and show the Gull
    expect(firstOpen('wake_rise'), 'the Ember Wake opens when the Stormwall thins').toBe('mq08/report');
    expect(firstOpen('ember_wake')).toBe('mq08/report');
    expect(firstOpen('gale_road'), 'the Gale Road opens once the Gull is beaten').toBe('mq10/crown');
    // and once open they stay open
    for (const g of GATED) {
      const i = gates.findIndex((x) => x.open.includes(g));
      expect(gates.slice(i).every((x) => x.open.includes(g)), g).toBe(true);
    }
    // before the bell nothing reaches Mossback; before the thinning nothing reaches the Gull's wind
    expect(gates.find((x) => x.key === 'mq06/bell')!.open).toEqual([]);
  });

  it('uses the Heights berth glide and takes the homeward current back from the Crown', () => {
    const derived = story.filter((s) => s.route?.some((l) => l.kind === 'glide' || l.kind === 'shrine'));
    expect(derived.map((s) => `${s.key}: ${s.route!.filter((l) => l.kind === 'glide' || l.kind === 'shrine').map((l) => l.way.id).join(', ')}`)).toEqual([
      'mq08/hesk: kitewick:echo',
    ]);
    expect(story.find((s) => s.key === 'mq10/crown')?.route?.map((l) => l.way.id)).toEqual(['gull_departure', 'gale_road']);
    expect(story.find((s) => s.key === 'mq10/homeward')?.route?.map((l) => l.way.id)).toEqual(['kitewick_crown_return']);
  });
});
