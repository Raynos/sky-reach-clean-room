/**
 * Never stuck on the real world (docs/SAVES.md; Jake, 2026-12-08: "we should never be stuck in the
 * terrain ... find a permanent fix"), built in the game's own order (src/game/buildWorld.ts) with the
 * real Player:
 *  - the boot order: a save at Old Mossback's shrine wakes her on his back (the review: the shrine was
 *    read at its build place before it was moved with him, so she woke at Westgate);
 *  - the Mossback ride, driven: the blowhole throws her ashore at Heights Dock onto open ground, and a
 *    rider on the edge of his back that used to pass into Kite Camp's rock rides by it, rests by the
 *    Great Updraft and on, never in rock;
 *  - every travel exit: each shrine's waking spot and each gust vent's landing, driven, ends on open
 *    ground she walks off.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { bus } from '../../src/core/events';
import type { Input } from '../../src/core/input';
import type { MovingPlatform } from '../../src/core/physics';
import { createCombat } from '../../src/game/combat';
import { createDirector, DIRECTOR_SAVE_KEY, type Director } from '../../src/game/director';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { memoryStorage, SAVE_KEY } from '../../src/game/rpg/save';
import { SAVE_VERSION } from '../../src/game/rpg/state';
import type { CameraRig } from '../../src/player/camera';
import { Player } from '../../src/player/player';
import type { ZoneCtx } from '../../src/world/zone';
import { seeded } from '../combat/helpers';
import { buildRealWorld, printOut, type BuiltWorld } from './harness';

const DT = 1 / 60;

class Pad {
  readonly move = { x: 0, y: 0 };
  readonly look = { x: 0, y: 0 };
  readonly scheme = 'keyboard';
  jump = false;
  pressed = (a: string): boolean => a === 'jump' && this.jump;
  held = (a: string): boolean => a === 'jump' && this.jump;
}
const rig = {
  yaw: Math.PI / 2, pitch: -0.12, ads: 0, adsTarget: 0, fp: 0, position: new Vector3(0, -1e4, 0), camera: { fov: 60, aspect: 1 },
  look() {}, shake() {}, dip() {}, recoil() {}, snapBehind() {},
};

interface Hero {
  B: BuiltWorld;
  player: Player;
  rpg: Rpg;
  director: Director;
  pad: Pad;
  events: string[];
  /** Game.frame's order: physics, player, sites, combat, rpg, zone (the director only places her). */
  run(seconds: number, each?: () => boolean | void): number;
  /** The farthest she gets in 1.2 s pushed each of four ways from where she stands. */
  walks(): number;
  dispose(): void;
}

/** The real Player in the real world, as Game binds her. */
function hero(B: BuiltWorld): Hero {
  const rpg = createRpg({ storage: memoryStorage(), rng: seeded(5), now: () => 0, autoload: false });
  const pad = new Pad();
  const player = new Player(B.physics, pad as unknown as Input, rig as unknown as CameraRig, rpg);
  player.flow = B.flows;
  const combat = createCombat({ world: B.physics, player, stats: () => rpg.combatStats(), rng: seeded(16) });
  player.combat = combat;
  const noop = () => undefined;
  B.zone.bind({ player, combat, rpg, fx: new Proxy({}, { get: () => noop }) as ZoneCtx['fx'] });
  const director = createDirector(
    { rpg, combat, sites: B.sites, player, input: { pressed: () => false }, islands: B.world.byId, world: B.physics, ways: B.zone.ways, ground: B.physics },
    { storage: memoryStorage(), rng: seeded(28), happenings: false, ambient: [], worldStamp: B.physics.stamp() },
  );
  player.respawnPoint = (out) => director.shrinePoint(out);
  const events: string[] = [];
  const off = bus.on('playerUnstuck', (e) => events.push(`${e.reason}:${e.how}`));
  const run = (seconds: number, each?: () => boolean | void): number => {
    const n = Math.round(seconds / DT);
    for (let i = 0; i < n; i++) {
      B.physics.step(DT);
      player.update(DT);
      B.sites.update();
      combat.update(DT);
      rpg.update(DT);
      B.zone.update(DT);
      if (each?.()) return (i + 1) * DT;
    }
    return seconds;
  };
  const walks = (): number => {
    const at = player.pos.clone();
    let best = 0;
    for (const [mx, my] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      player.setMode('foot');
      player.teleport(at, Math.PI / 2);
      run(0.2);
      pad.move.x = mx;
      pad.move.y = my;
      run(1.2);
      pad.move.x = pad.move.y = 0;
      best = Math.max(best, Math.hypot(player.pos.x - at.x, player.pos.z - at.z));
    }
    player.setMode('foot');
    player.teleport(at, Math.PI / 2);
    return best;
  };
  return { B, player, rpg, director, pad, events, run, walks, dispose: () => { off(); rpg.dispose(); } };
}

describe('the boot order: a save at Old Mossback\'s shrine', () => {
  it('wakes her on his back, where his shrine is now (it was read at its build place, and she woke at Westgate)', async () => {
    // the game's own order: buildWorld (Game's constructor), then a director, then load (main.ts)
    const B = await buildRealWorld();
    const stamp = B.physics.stamp();
    const site = B.sites.get('mossback_shrine')!;
    const live = site.local!.clone().applyMatrix4(site.anchor!.matrixWorld);
    const built = site.local!.clone(); // (where the shrine was read before: his node still at the origin)
    expect(live.distanceTo(built)).toBeGreaterThan(100);
    const st = memoryStorage();
    st.setItem(SAVE_KEY, JSON.stringify({ v: SAVE_VERSION, savedAt: 1, xp: 3000, shrines: ['westgate', 'mossback_shrine'], lastShrine: 'mossback_shrine' }));
    st.setItem(DIRECTOR_SAVE_KEY, JSON.stringify({ v: 2, world: stamp, savedAt: 1, discovered: ['westgate', 'mossback'], cleared: [], at: 'mossback_shrine' }));
    const rpg = createRpg({ storage: st, rng: seeded(1), now: () => 0, autoload: false });
    const pos = B.zone.start.clone();
    const player = {
      pos, vel: new Vector3(), yaw: 0, radius: 0.4, height: 1.8, mode: 'foot', platform: null, invulnerable: true, frozen: false, launched: false,
      get alive() { return true; },
      applyHit: () => false, teleport(p: Vector3) { pos.copy(p); }, revive(p: Vector3) { pos.copy(p); }, die() {}, rideGust() {},
    };
    const combat = createCombat({ world: B.physics, player: player as never, stats: () => rpg.combatStats(), rng: seeded(2) });
    const director = createDirector(
      { rpg, combat, sites: B.sites, player: player as never, input: { pressed: () => false }, islands: B.world.byId, world: B.physics, ways: B.zone.ways, ground: B.physics },
      { storage: st, rng: seeded(3), happenings: false, ambient: [], worldStamp: stamp },
    );
    expect(director.load()).toBe(true);
    expect(rpg.lastShrine).toBe('mossback_shrine');
    printOut(`  boot: woke ${pos.distanceTo(live).toFixed(2)} m from Mossback's shrine as he is now (${live.toArray().map((v) => v.toFixed(1))})`);
    expect(pos.distanceTo(live)).toBeLessThan(0.5);
    expect(B.physics.isOpenGround(pos)).toBe(true);
    const westgate = new Vector3();
    director.rawShrinePoint(westgate, 'westgate');
    expect(pos.distanceTo(westgate)).toBeGreaterThan(100);
    rpg.dispose();
  }, 120_000);
});

describe('the Mossback ride, driven to its ends', () => {
  let H: Hero;
  let him: MovingPlatform;
  beforeAll(async () => {
    H = hero(await buildRealWorld());
    him = H.B.sites.get('mossback')!.platform as MovingPlatform;
  }, 120_000);
  afterAll(() => H.dispose());

  /** His place round his lap, 0..1 (layout.leviathanPath's angle). */
  const lapU = () => {
    const p = him.object.position;
    return (((Math.atan2(p.z / 158, p.x / 165) / (2 * Math.PI)) % 1) + 1) % 1;
  };
  /** Her feet on his back at his local (x, z). */
  const onBack = (lx: number, lz: number) => {
    const top = him.object.localToWorld(new Vector3(lx, 6, lz));
    const d = H.B.physics.cast(top, new Vector3(0, -1, 0), 20);
    expect(d).toBeGreaterThan(0);
    return top.setY(top.y - d + 0.05);
  };

  it('the blowhole at the dock throws her ashore onto open ground at Heights Dock, and she walks', () => {
    const blow = H.B.sites.get('mossback_blowhole')!.pos;
    H.player.teleport(onBack(1, 17), 0);
    H.run(0.5);
    expect(H.player.platform).toBe(him);
    expect(blow.distanceTo(H.player.pos)).toBeLessThan(2.2);
    // he swims round to the dock (a rider aboard hurries him); there the blowhole throws her
    let thrown = -1;
    let t = 0;
    H.run(200, () => {
      t += DT;
      if (thrown < 0 && H.player.launched) thrown = t;
      return thrown > 0 && !H.player.launched && t > thrown + 4;
    });
    expect(thrown, 'the blowhole threw her').toBeGreaterThan(0);
    const dock = H.B.sites.get('heights_landing')!.pos;
    printOut(`  blowhole: thrown at ${thrown.toFixed(1)} s, down ${H.player.pos.distanceTo(dock).toFixed(2)} m from the Heights Dock landing`);
    expect(H.events).toEqual([]);
    expect(H.player.grounded).toBe(true);
    expect(H.player.platform).toBeNull();
    expect(H.B.physics.isOpenGround(H.player.pos)).toBe(true);
    expect(H.player.pos.distanceTo(dock)).toBeLessThan(3);
    expect(H.walks()).toBeGreaterThan(1);
  }, 300_000);

  it('on the edge of his back that used to pass into Kite Camp: by the camp, resting by the Great Updraft and on, never in rock', () => {
    // he rests at the dock now; she stands on his left edge, the side that met Kite Camp's rock
    expect(lapU()).toBeLessThan(0.1);
    H.player.teleport(onBack(-20, 10), 0);
    H.run(0.5);
    expect(H.player.platform).toBe(him);
    let inRock = 0, longest = 0, off = 0, t = 0, maxU = 0;
    H.run(240, () => {
      t += DT;
      if (H.B.physics.embedded(H.player.pos) || H.B.physics.feetSunk(H.player.pos)) {
        inRock += DT;
        longest = Math.max(longest, inRock);
      } else inRock = 0;
      if (H.player.platform !== him) off += DT;
      const u = lapU();
      if (u < 0.5) maxU = Math.max(maxU, u);
      return u > 0.3 && u < 0.5;
    });
    printOut(`  edge ride: ${t.toFixed(0)} s from the dock past Kite Camp and the updraft stop to u ${lapU().toFixed(3)}; in rock ${longest.toFixed(2)} s at most, off his back ${off.toFixed(2)} s`);
    expect(maxU).toBeGreaterThan(0.3);
    expect(longest).toBe(0);
    expect(H.events).toEqual([]);
    expect(off).toBeLessThan(0.1);
  }, 600_000);

  it('hopping on his back while he swims fast, she comes down at her own pace, not his (she ran off his tail)', () => {
    // he swims on with her aboard (pace 1.9: 17 m/s); she stands mid-back and hops, stick still
    H.player.teleport(onBack(0, 0), 0);
    H.run(3);
    expect(H.player.platform).toBe(him);
    expect(Math.hypot(him.velocity.x, him.velocity.z)).toBeGreaterThan(12);
    const local = () => him.object.worldToLocal(H.player.pos.clone());
    const start = local();
    let worst = 0;
    for (let hop = 0; hop < 5; hop++) {
      H.pad.jump = true;
      H.run(DT);
      H.pad.jump = false;
      H.run(1.5);
      const l = local();
      worst = Math.max(worst, Math.hypot(l.x - start.x, l.z - start.z));
      expect(H.player.platform, `hop ${hop}`).toBe(him);
    }
    printOut(`  hops on his back at ${Math.hypot(him.velocity.x, him.velocity.z).toFixed(1)} m/s: she drifted ${worst.toFixed(2)} m on his back at most`);
    expect(worst).toBeLessThan(1.5);
    expect(H.events).toEqual([]);
  }, 120_000);
});

describe('every travel exit ends on open ground she walks off', () => {
  let H: Hero;
  beforeAll(async () => {
    H = hero(await buildRealWorld());
  }, 120_000);
  afterAll(() => H.dispose());

  it('each wind shrine\'s waking spot (a fast travel, a respawn, a load): she stands there and walks', () => {
    const ids = H.B.sites.interactables.filter((i) => i.kind === 'shrine').map((i) => i.id.replace(/^windshrine_/, ''));
    expect(ids.length).toBeGreaterThanOrEqual(13);
    const to = new Vector3();
    const bad: string[] = [];
    for (const id of ids) {
      H.events.length = 0;
      const yaw = H.director.shrinePoint(to, id);
      H.player.setMode('foot');
      H.player.teleport(to, yaw);
      H.run(1);
      if (!H.player.grounded || H.events.length || !H.B.physics.isOpenGround(H.player.pos)) bad.push(`${id}: grounded ${H.player.grounded}, ${H.events.join(',')}`);
      const w = H.walks();
      if (w < 1) bad.push(`${id}: walks ${w.toFixed(2)} m`);
    }
    expect(bad).toEqual([]);
  }, 300_000);

  it('each gust vent, stepped on: the throw lands on open ground and she walks', () => {
    // (the blowhole is a vent too, on Old Mossback: the ride test drives it)
    const vents = H.B.zone.ways.ways.filter((w) => w.kind === 'vent' && w.from.place !== 'mossback');
    expect(vents.length).toBeGreaterThanOrEqual(2);
    for (const v of vents) {
      H.events.length = 0;
      H.player.setMode('foot');
      H.player.teleport(v.from.pos.clone().setY(v.from.pos.y + 0.05), 0);
      let thrown = false;
      let t = 0;
      H.run(8, () => {
        t += DT;
        if (H.player.launched) thrown = true;
        return thrown && !H.player.launched && H.player.grounded;
      });
      H.run(0.5);
      expect(thrown, v.id).toBe(true);
      expect(H.events, v.id).toEqual([]);
      expect(H.player.grounded, v.id).toBe(true);
      expect(H.player.pos.distanceTo(v.to.pos), v.id).toBeLessThan(4);
      expect(H.B.physics.isOpenGround(H.player.pos), v.id).toBe(true);
      expect(H.walks(), v.id).toBeGreaterThan(1);
    }
  }, 300_000);
});
