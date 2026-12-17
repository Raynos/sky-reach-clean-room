/**
 * The Cinder Gull on the real world (src/world/zoneCrown.ts) and the quest
 * marker on her decks (src/game/director: stairsUp and the way off her).
 *
 * Her stairs: a ramp run toward -z used to be built upside down (its collider
 * 0.6 m proud of the decks, a lip too high to step). Rays straight down onto
 * her platform collider, in her own frame, find each stair's walkable top on
 * the line between the decks it joins.
 *
 * The marker: with the Storm Crown to reach after the hold, standing below
 * decks it stands on the stairs up (the lowest `*_way` site of her that is
 * above her), and on the main deck it stands on the jump stage (gull_off_*)
 * facing the landing of the glide off her, the other one as she turns.
 */
import { PerspectiveCamera, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Input } from '../../src/core/input';
import { G, type MovingPlatform } from '../../src/core/physics';
import { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { Engine } from '../../src/render/engine';
import { foreZ } from '../../src/world/gull/forecastle';
import { clearGullRisers } from '../../src/world/gull/ship';
import { buildRealWorld, bindStandIn, type Bound, type BuiltWorld } from './harness';

// her deck heights, in her own frame (zoneCrown.ts)
const HOLD_Y = -11;
const GUN_Y = -5.5;
const MAIN_Y = 0;
const RIG_Y = 13;

/** Each run of stairs: centred on x, w wide, from (y0 at z0) to (y1 at z1), as cinderGull() builds them. */
const STAIRS = [
  { name: 'main deck down to the gun deck', x: 0, w: 4.6, z0: -8, y0: MAIN_Y, z1: -15.5, y1: GUN_Y },
  { name: 'gun deck down to the hold', x: 0, w: 4.6, z0: -30, y0: GUN_Y, z1: -37.5, y1: HOLD_Y },
  { name: 'kite deck down to the main deck (port)', x: -5.2, w: 2.4, z0: 20, y0: RIG_Y, z1: -3, y1: MAIN_Y },
  { name: 'kite deck down to the main deck (starboard)', x: 5.2, w: 2.4, z0: 20, y0: RIG_Y, z1: -3, y1: MAIN_Y },
];

let B: BuiltWorld;
let gull: MovingPlatform;

beforeAll(async () => {
  B = await buildRealWorld();
  gull = B.sites.get('cinder_gull')!.platform as MovingPlatform;
}, 120_000);

describe("the Cinder Gull's stairs", () => {
  const _o = new Vector3();
  const down = new Vector3(0, -1, 0);
  /** Her walkable top under (x, z) of her own frame, cast from `from` (her frame) down; null when nothing. */
  const topAt = (x: number, z: number, from: number): number | null => {
    gull.object.updateMatrixWorld(true);
    gull.object.localToWorld(_o.set(x, from, z));
    const d = B.physics.cast(_o, down, 6, G.PLATFORM);
    return d < 0 ? null : from - d;
  };

  it('is a platform that turns only about the vertical (her own down is the world down)', () => {
    const o = gull.object;
    expect(Math.abs(o.rotation.x)).toBeLessThan(1e-9);
    expect(Math.abs(o.rotation.z)).toBeLessThan(1e-9);
  });

  for (const s of STAIRS) {
    it(`${s.name}: the treads run on the line from deck to deck, with no lip at either end`, () => {
      const off: string[] = [];
      for (const t of [0.08, 0.15, 0.25, 0.5, 0.75, 0.9, 0.97]) {
        for (const fx of [-0.35, 0, 0.35]) {
          const x = s.x + fx * s.w;
          const z = s.z0 + (s.z1 - s.z0) * t;
          const want = s.y0 + (s.y1 - s.y0) * t;
          const got = topAt(x, z, want + 2);
          if (got === null || Math.abs(got - want) > 0.12) off.push(`t ${t} x ${x.toFixed(1)}: ${got?.toFixed(2) ?? 'nothing'} (line ${want.toFixed(2)})`);
        }
      }
      expect(off).toEqual([]);
    });
  }

  it('the decks each stair leaves and lands on are at their heights where it meets them', () => {
    // just off each end of the two deck stairs, on the deck itself
    expect(topAt(0, -7.5, MAIN_Y + 2)).toBeCloseTo(MAIN_Y, 1);
    expect(topAt(0, -16, GUN_Y + 2)).toBeCloseTo(GUN_Y, 1);
    expect(topAt(0, -29.5, GUN_Y + 2)).toBeCloseTo(GUN_Y, 1);
    expect(topAt(0, -38, HOLD_Y + 2)).toBeCloseTo(HOLD_Y, 1);
  });
});

describe('the marker on her decks with the Storm Crown to reach (mq10)', () => {
  let S: Bound;
  const site = (id: string) => {
    const s = B.sites.get(id);
    if (!s) throw new Error(`no site ${id}`);
    return s.pos;
  };
  /** Stand on her at a site, riding her. */
  const standAt = (id: string) => {
    S.player.teleport(site(id).clone());
    S.player.platform = gull;
    S.run(0.3);
  };

  beforeAll(() => {
    S = bindStandIn(B);
    const { rpg } = S;
    S.run(0.2);
    // the story up to the Gale Road: its gates open on the zone's own ticks (the Gull shows when the Stormwall thins)
    for (let guard = 0; guard < 120; guard++) {
      const qp = rpg.quests.progress('mq10');
      if (qp && rpg.quests.currentStep(qp)?.id === 'crown') break;
      if (!rpg.dev.completeStep()) break;
      S.run(0.5);
    }
    rpg.quests.track('mq10');
    S.run(2); // (the Gale Road re-checks its gate every 64 frames)
    expect(rpg.quests.currentStep(rpg.quests.progress('mq10')!)?.id).toBe('crown');
    expect(B.zone.ways.ways.find((w) => w.id === 'gale_road')!.open()).toBe(true);
  }, 120_000);

  it('lowers a third real gangway into the stairs when the lower yard turns', () => {
    const hull = gull.object;
    const deckY = (z: number) => 13 * (z + 3) / 23;
    function stair(z: number) {
      const origin = hull.localToWorld(new Vector3(-2.57, deckY(z) + 0.49, z));
      return B.physics.cast(origin, new Vector3(0, -1, 0), 1, G.PLATFORM);
    }
    S.rpg.core.setFlag('gull_yard', 0);
    S.run(1.5);
    B.physics.step(1 / 60);
    expect(stair(17)).toBeLessThan(0);
    S.rpg.core.setFlag('gull_yard');
    S.run(1.5);
    B.physics.step(1 / 60);
    for (let i = 0; i < 60; i++) expect(stair(-2.96 + i * 0.388)).toBeCloseTo(0.49, 2);
  });

  it('closes the hold in a restored game and gives every edge of the vent a clear path to its gallery', () => {
    const hatchAt = () => B.physics.cast(gull.object.localToWorld(new Vector3(2, 10, -43)), new Vector3(0, -1, 0), 9, G.PLATFORM);
    const vent = B.sites.interactable('gull_vent')!;
    S.rpg.core.setFlag('boss_defeated:grask');
    S.rpg.core.setFlag('gull_louvers', 0);
    S.run(1.6);
    B.physics.step(1 / 60);
    expect(vent.canUse!()).toBe(false);
    expect(hatchAt()).toBeGreaterThan(0);
    S.rpg.core.setFlag('gull_louvers');
    S.run(1.6);
    B.physics.step(1 / 60);
    expect(vent.canUse!()).toBe(true);
    expect(hatchAt()).toBeLessThan(0);
    const source = B.sites.get('gull_vent')!.local!;
    const gallery = B.sites.get('gull_vent_gallery')!.local!;
    const up = new Vector3(0, 1, 0);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const base = source.clone().add(new Vector3(Math.sin(a) * 1.61, 0, Math.cos(a) * 1.61));
      for (let j = 0; j <= 111; j++) {
        const t = j / 111;
        const at = base.clone().lerp(gallery, t);
        at.y += 15.8 * 4 * t * (1 - t);
        for (let k = 0; k < 4; k++) {
          const f = Math.PI * k / 2;
          const foot = gull.object.localToWorld(at.clone().add(new Vector3(Math.cos(f) * 0.42, 0, Math.sin(f) * 0.42)));
          const hit = B.physics.cast(foot, up, 1.84, G.PLATFORM);
          if (hit >= 0) throw new Error('Deck blocks gust at ' + at.toArray().join(', '));
        }
      }
    }
  });

  it('keeps the portrait camera clear of the spars while backing across the main deck and looking up from the rigging', () => {
    const hull = gull.object;
    const camera = new PerspectiveCamera(56, 402 / 874, .12, 6000);
    const rig = new CameraRig({ camera, baseFov: 56, applyFov() {} } as unknown as Engine, B.physics);
    const pad = { move: { x: 0, y: -.43 }, look: { x: 0, y: 0 }, scheme: 'touch', held: () => false, pressed: () => false };
    const rider = new Player(B.physics, pad as unknown as Input, rig, S.rpg);
    try {
      const anim = () => rig.update(1 / 60, { pos: rider.pos, vel: rider.vel, yaw: rider.yaw, eye: 1.64 }, Math.abs(pad.move.y));
      rider.resetRide(hull.localToWorld(new Vector3(0, MAIN_Y + .06, 2.6)), hull.rotation.y + Math.PI);
      let contracted = false;
      let furthest = -Infinity;
      S.run(2.5, () => {
        rider.update(1 / 60);
        anim();
        const body = hull.worldToLocal(rider.pos.clone());
        const eye = hull.worldToLocal(camera.position.clone());
        furthest = Math.max(furthest, body.z);
        expect(eye.z, `camera at ${eye.toArray()}`).toBeLessThan(6 - .53);
        contracted ||= eye.z - body.z < 2;
      });
      expect(rider.platform).toBe(gull);
      expect(furthest).toBeGreaterThan(6 - 2.3);
      expect(furthest).toBeLessThan(6 - .55);
      expect(contracted).toBe(true);

      pad.move.y = 0;
      const footing = new Vector3(6.7, RIG_Y + .06, foreZ - 2.3);
      const away = Math.atan2(footing.x - 8.2, footing.z - foreZ);
      rider.resetRide(hull.localToWorld(footing), hull.rotation.y + away);
      S.run(.35, () => { rider.update(1 / 60); anim(); });
      const eye = hull.worldToLocal(camera.position.clone());
      expect(rider.platform).toBe(gull);
      expect(Math.hypot(eye.x - 8.2, eye.z - foreZ)).toBeGreaterThan(.49);
      expect(eye.z).toBeLessThan(foreZ - .39);
      expect(camera.position.distanceTo(rider.pos.clone().add(new Vector3(0, 1.85, 0)))).toBeLessThan(2.7);
    } finally {
      rider.dispose();
    }
  });

  it('keeps a fighter circling back from the side of a moving stair out of the bilge', () => {
    // Turn across the waist of the ramp, leave its side, then push back
    // up towards the upper landing as the bulkhead moves into her back.
    const hull = gull.object;
    const camera = new PerspectiveCamera(56, 874 / 402, .12, 6000);
    const rig = new CameraRig({ camera, baseFov: 56, applyFov() {} } as unknown as Engine, B.physics);
    const pad = { move: { x: 0, y: 1 }, look: { x: 0, y: 0 }, scheme: 'touch', held: () => false, pressed: () => false };
    const rider = new Player(B.physics, pad as unknown as Input, rig, S.rpg);
    const home = hull.position.clone(), yaw = hull.rotation.y;
    const local = new Vector3();
    const faults: string[] = [];
    try {
      for (const side of [-1, 1]) for (const dt of [1/60, 1/30]) for (let i = 0; i < 20; i++) {
        const n = i % 10, fromDeck = i >= 10;
        const place = (t: number) => {
          const age = 58.105 + t;
          hull.position.set(-60 + Math.sin(age * .26) * .7,
            448 + .5 * Math.sin((1628.455 + t) * .4) + Math.sin(age * .54) * .18,
            -10 + Math.sin(age * .2) * 2.2);
          hull.rotation.y = 3.1281287;
          gull.sync(dt, t !== 0);
          if (t > 0 && rider.platform !== gull) clearGullRisers(hull, rider.pos, B.physics.playerRadius);
          B.physics.step(dt);
        };
        place(0);
        const start = fromDeck ? new Vector3((3 + n * .14) * side, -5.44, -29.47) : new Vector3(1.48 * side, -6.89, -32.1);
        rider.resetRide(hull.localToWorld(start), hull.rotation.y + side * 1.15);
        for (let frame = 1; frame * dt <= 4.4; frame++) {
          const t = frame * dt;
          place(t);
          const turn = fromDeck ? (t < .195 + n * .01 ? 3.14 : -.69)
            : (t < .12 + n * .026 ? 1.15 : t < .88 ? .1 : -.69);
          rig.yaw = hull.rotation.y + side * turn;
          rider.update(dt);
          hull.worldToLocal(local.copy(rider.pos));
          if (local.y < HOLD_Y - .2 || (local.z > -29.7 && local.y < GUN_Y - .4)) {
            faults.push([side, dt, i, t, ...local.toArray()].map(v => v.toFixed(3)).join(' '));
            break;
          }
        }
      }
    } finally {
      rider.dispose();
      hull.position.copy(home);
      hull.rotation.y = yaw;
      gull.sync(1/60, false);
      B.physics.step(1/60);
    }
    expect(faults).toEqual([]);
  });

  it('in the hold: the stairs up to the gun deck (gull_hold_way)', () => {
    standAt('gull_hold');
    const wp = S.director!.waypoint!;
    expect(wp.kind).toBe('glide');
    // (she moves on a little between the marker's refresh and this look)
    expect(wp.pos.distanceTo(site('gull_hold_way'))).toBeLessThan(0.5);
  });

  it('on the gun deck: the stairs up to the main deck (gull_gundeck_way)', () => {
    standAt('gull_gundeck');
    expect(S.director!.waypoint!.kind).toBe('glide');
    expect(S.director!.waypoint!.pos.distanceTo(site('gull_gundeck_way'))).toBeLessThan(0.5);
  });

  it('leads a walker below each stair back to its open foot', () => {
    for (const [id, y] of [['gull_hold_way', -11], ['gull_gundeck_way', -5.5]] as const) {
      const stair = B.sites.get(id)!.local!;
      S.player.teleport(gull.object.localToWorld(stair.clone().setY(y)));
      S.player.platform = gull;
      S.run(.32);
      const wp = S.director!.waypoint!;
      const mark = gull.object.worldToLocal(wp.pos.clone());
      expect(mark.y).toBeCloseTo(y, 0);
      expect(mark.z).toBeLessThan(stair.z - 4);
      expect(wp.label).toContain('stairs');
    }
  });

  it('on the main deck: the jump stage facing the landing, and the other one once she has turned', () => {
    standAt('gull_deck');
    const sides = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const wp = S.director!.waypoint!;
      expect(wp.kind).toBe('glide');
      const land = B.zone.ways.legsFrom('cinder_gull', { board: true }).find((l) => l.way.id === wp.wayId)!.to.pos;
      const port = site('gull_off_port');
      const star = site('gull_off_starboard');
      const near = Math.hypot(port.x - land.x, port.z - land.z) < Math.hypot(star.x - land.x, star.z - land.z) ? 'port' : 'starboard';
      expect(wp.pos.distanceTo(site(`gull_off_${near}`)), `${i}: the ${near} stage`).toBeLessThan(0.5);
      sides.add(near);
      // a sixth of her round (300 s) on her deck
      S.run(50);
    }
    expect([...sides].sort()).toEqual(['port', 'starboard']);
  }, 30_000); // Full 18,000-step circuit, including every zone and campaign update.
});
