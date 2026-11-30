/**
 * The quest marker for a hero adrift on her board, on the real world
 * (src/game/director: routeWaypoint, src/world/ways: routeFromAir).
 *
 * Off the way she was on and sunk too far below it to get back, or in the
 * air with no way under her, the marker used to stay where it was: on the
 * mouth of a wind river hundreds of metres overhead. It goes to the best
 * place the board can still reach to come down on, and the route on from it.
 */
import { Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { MovingPlatform } from '../../src/core/physics';
import { GLIDE_RATIO } from '../../src/world/ways';
import type { Director } from '../../src/game/director';
import { buildRealWorld, bindStandIn, type Bound, type BuiltWorld } from './harness';

let B: BuiltWorld;
let S: Bound;
let gull: MovingPlatform;

/** Put her in the air on her board at `p`, riding nothing, and let the marker settle. */
function adrift(p: Vector3): void {
  S.player.teleport(p.clone());
  S.player.mode = 'board';
  S.run(0.5, () => S.player.pos.copy(p));
}

/** Stand her on foot at `p` (riding `on` if given) and let the marker settle. */
function stand(p: Vector3, on: MovingPlatform | null = null): void {
  S.player.teleport(p.clone());
  S.player.mode = 'foot';
  S.player.platform = on;
  S.run(0.5);
}

beforeAll(async () => {
  B = await buildRealWorld();
  gull = B.sites.get('cinder_gull')!.platform as MovingPlatform;
  S = bindStandIn(B);
  const { rpg } = S;
  S.run(0.2);
  // the story up to the Gale Road, the Storm Crown still to reach
  for (let guard = 0; guard < 120; guard++) {
    const qp = rpg.quests.progress('mq10');
    if (qp && rpg.quests.currentStep(qp)?.id === 'crown') break;
    if (!rpg.dev.completeStep()) break;
    S.run(0.5);
  }
  rpg.quests.track('mq10');
  S.run(2);
  expect(rpg.quests.currentStep(rpg.quests.progress('mq10')!)?.id).toBe('crown');
}, 120_000);

describe('the marker for a hero adrift on her board (the Storm Crown to reach)', () => {
  const ways = () => B.zone.ways;
  const wp = () => S.director!.waypoint! as Required<NonNullable<Director['waypoint']>>;
  /** The board can reach `to` from `from` by the glide rule (a little slack for the landing's breadth). */
  const inReach = (from: Vector3, to: Vector3, r: number): boolean =>
    Math.hypot(from.x - to.x, from.z - to.z) - r <= Math.max(0, from.y - to.y) * GLIDE_RATIO + 1;

  it('over the objective itself, in reach of it: the marker stays on the objective', () => {
    // (setting foot on the Storm Crown moves the quest on to the Windheart, on the same island)
    stand(wp().target.clone());
    const goal = wp().target.clone();
    const label = wp().finalLabel;
    expect(ways().targetPlaces(goal)).toEqual(['storm_crown']);
    adrift(goal.clone().add(new Vector3(0, 30, 0)));
    expect(wp().label).toBe(label);
    expect(wp().pos.distanceTo(goal)).toBeLessThan(1);
    expect(wp().kind).toBeNull();
  });

  it('low in the open sky with no way under her: a place below her within the board\'s reach', () => {
    stand(wp().target.clone());
    const low = ways().allPlaces.filter((pl) => pl.kind === 'island' && pl.pos.y < 180 && pl.pos.y > 80);
    expect(low.length).toBeGreaterThan(3);
    for (const isl of low.slice(0, 4)) {
      const p = isl.pos.clone().add(new Vector3(60, 45, 0));
      adrift(p);
      expect(wp().kind, `over ${isl.id}`).toBe('glide');
      expect(wp().label).toMatch(/^Glide down to /);
      expect(wp().pos.y).toBeLessThan(p.y + 3);
      expect(inReach(p, wp().pos, 40), `the landing by ${isl.id} is in reach`).toBe(true);
      // not the mouth of anything overhead, and the objective is still named
      expect(wp().finalLabel).not.toBe(wp().label);
      expect(wp().legs).toBeGreaterThan(1);
    }
  });

  it('gliding off the Cinder Gull: the landing while it is in reach, another place once she has sunk below it', () => {
    const stage = B.sites.get('gull_off_port')!.pos;
    stand(stage, gull);
    expect(wp().kind).toBe('glide');
    const landing = wp().exit.clone();
    // just off the stage, the landing below her
    const off = stage.clone().add(new Vector3(0, -3, 0));
    off.x += Math.sign(off.x - gull.object.position.x) * 12;
    adrift(off);
    expect(wp().onWay).toBe(true);
    expect(wp().pos.distanceTo(landing)).toBeLessThan(1);
    // sunk well below the landing: it cannot be reached any more
    const sunk = landing.clone().add(new Vector3(40, -60, 0));
    adrift(sunk);
    expect(wp().kind).toBe('glide');
    expect(wp().pos.distanceTo(landing)).toBeGreaterThan(20);
    expect(wp().pos.y).toBeLessThan(sunk.y + 3);
    expect(inReach(sunk, wp().pos, 40)).toBe(true);
  });

  it('nearly level with the end of the way she was making for but far wide of it: a place in reach instead', () => {
    stand(B.zone.start.clone());
    expect(wp().kind).not.toBeNull();
    expect(wp().onWay).toBe(false);
    const entry = wp().pos.clone();
    const exit = wp().exit.clone();
    // just off the rim, the entry close by: still the way she was making for (a glide: its landing)
    adrift(entry.clone().add(new Vector3(0, 8, 0)));
    expect(Math.min(wp().pos.distanceTo(entry), wp().pos.distanceTo(exit))).toBeLessThan(1);
    // 260 m across the sky from where the marker stands and only 15 m over it: the board will never carry her there
    const p = wp().pos.clone().add(new Vector3(-Math.sign(wp().pos.x || 1) * 260, 15, 0));
    adrift(p);
    expect(Math.min(wp().pos.distanceTo(entry), wp().pos.distanceTo(exit))).toBeGreaterThan(50);
    expect(['glide', 'shrine']).toContain(wp().kind);
    if (wp().kind === 'glide') expect(inReach(p, wp().pos, 40)).toBe(true);
  });

  it('back on the ground the marker is the ordinary first way again', () => {
    const start = B.zone.start.clone();
    stand(start);
    const kind = wp().kind;
    const label = wp().label;
    adrift(start.clone().add(new Vector3(0, -150, 0)));
    stand(start);
    expect(wp().kind).toBe(kind);
    expect(wp().label).toBe(label);
  });

  it('where the only way on from anything in reach is the wind from the map: the marker says so at once', () => {
    S.rpg.unlockShrine('storm_crown');
    stand(wp().target.clone());
    const opts = { board: true, shrines: S.rpg.shrines, inCombat: false };
    const goal = ways().targetPlaces(wp().target);
    // over a lone isle no built way leaves (the search prefers anything built to the wind from the map)
    const p = ways()
      .allPlaces.filter((pl) => pl.kind === 'island')
      .map((pl) => pl.pos.clone().add(new Vector3(0, 12, 0)))
      .find((q) => ways().routeFromAir(q, goal, opts)?.legs[0]?.kind === 'shrine');
    expect(p, 'a lone isle to be adrift over').toBeDefined();
    adrift(p!);
    // (the wind will not carry her while the fight she left on the Crown still counts)
    for (let i = 0; i < 40 && S.rpg.inCombat; i++) S.run(0.5, () => S.player.pos.copy(p!));
    expect(S.rpg.inCombat).toBe(false);
    S.run(0.5, () => S.player.pos.copy(p!));
    expect(wp().kind).toBe('shrine');
    expect(wp().label).toMatch(/^Ride the wind to .*Storm Crown.* \(from the map\)$/);
    expect(ways().targetPlaces(wp().pos)).toEqual(['storm_crown']);
  });
});
