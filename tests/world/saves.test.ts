/**
 * The save fix on the real world (docs/SAVES.md): the world stamp, the save envelope, the
 * purge of the pre-fix saves, and the open-ground check on every place a load puts her.
 * The world is built headlessly as Game builds it (tests/world/harness.ts).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { RAPIER } from '../../src/core/physics';
import { createJourneySaveAdapter } from '../../src/game/director/journeySave';
import { createCombat } from '../../src/game/combat';
import { createDirector, DIRECTOR_SAVE_KEY, DIRECTOR_SAVE_VERSION, hasDirectorSave, type Director } from '../../src/game/director';
import { createRpg, type Rpg } from '../../src/game/rpg';
import { LEGACY_SAVE_KEYS, memoryStorage, purgeLegacySaves, SAVE_KEY } from '../../src/game/rpg/save';
import { SAVE_VERSION } from '../../src/game/rpg/state';
import { seeded } from '../combat/helpers';
import { buildRealWorld, type BuiltWorld } from './harness';
import galeHeights from '../../tools/playtest/saves/gale_heights.json?raw';
import mq10Start from '../../tools/playtest/saves/mq10_start.json?raw';
import victory from '../../tools/playtest/saves/victory.json?raw';

type Mem = ReturnType<typeof memoryStorage>;

interface Run {
  rpg: Rpg;
  director: Director;
  pos: Vector3;
  dispose(): void;
}

/** Real rpg + director over `B`, reading and writing `storage`, with the world's stamp and its open-ground checks. */
function boot(B: BuiltWorld, storage: Mem, stamp: string, journey = false): Run {
  const rpg = createRpg({ storage, rng: seeded(1), now: () => 0, autoload: false });
  const pos = B.zone.start.clone();
  const player = {
    pos, vel: new Vector3(), yaw: 0, radius: 0.4, height: 1.8, mode: 'foot', platform: null, invulnerable: true, frozen: false, launched: false,
    get alive() {
      return true;
    },
    applyHit: () => false,
    teleport(p: Vector3) {
      pos.copy(p);
    },
    revive(p: Vector3) {
      pos.copy(p);
    },
    die() {},
    rideGust() {},
  };
  const combat = createCombat({ world: B.physics, player: player as never, stats: () => rpg.combatStats(), rng: seeded(2) });
  const director = createDirector(
    { rpg, combat, sites: B.sites, player: player as never, input: { pressed: () => false }, islands: B.world.byId, world: B.physics, ways: B.zone.ways, ground: B.physics },
    { storage, rng: seeded(3), happenings: false, ambient: [], worldStamp: stamp,
      journey: journey ? createJourneySaveAdapter(B.zone, rpg) : undefined },
  );
  return {
    rpg, director, pos,
    dispose() {
      rpg.dispose();
    },
  };
}

/** A save pair in the format the previous build wrote. */
function v2Save(storage: Mem, o: { world: string; at: string | null; lastShrine: string; shrines: string[]; xp?: number; discovered?: string[] }): void {
  storage.setItem(SAVE_KEY, JSON.stringify({ v: 2, savedAt: 1, xp: o.xp ?? 2000, shrines: o.shrines, lastShrine: o.lastShrine }));
  storage.setItem(DIRECTOR_SAVE_KEY, JSON.stringify({ v: 2, world: o.world, savedAt: 1, discovered: o.discovered ?? ['westgate', 'kitewick'], cleared: [], at: o.at }));
}

function shrineIds(B: BuiltWorld): string[] {
  return B.sites.interactables.filter((i) => i.kind === 'shrine').map((i) => i.id.replace(/^windshrine_/, ''));
}

let B: BuiltWorld;
let stamp: string;

beforeAll(async () => {
  B = await buildRealWorld();
  stamp = B.physics.stamp();
}, 120_000);

describe('the world stamp', () => {
  it('is the built world: the same build gives the same stamp, whatever the grass', async () => {
    const again = await buildRealWorld({ grassDensity: 1 });
    expect(stamp).toMatch(/^[0-9a-f]{16}$/);
    expect(again.physics.stamp()).toBe(stamp);
  }, 120_000);

  it('does not follow the hero or the moving decks', async () => {
    const W = await buildRealWorld();
    const s0 = W.physics.stamp();
    W.physics.movePlayer(W.zone.start.clone(), new Vector3(1, 0, 0));
    for (let i = 0; i < 120; i++) {
      W.physics.step(1 / 60);
      W.zone.update(1 / 60);
    }
    expect(W.physics.stamp()).toBe(s0);
  }, 120_000);

  it('changes when a static collider is added or moved, and comes back when it is taken away', async () => {
    const W = await buildRealWorld();
    const ph = W.physics;
    const s0 = ph.stamp();
    const rock = ph.addBox(10, 260, 10, 2, 2, 2);
    const s1 = ph.stamp();
    expect(s1).not.toBe(s0);
    ph.removeCollider(rock);
    expect(ph.stamp()).toBe(s0);
    const moved = ph.addBox(10.5, 260, 10, 2, 2, 2);
    expect(ph.stamp()).not.toBe(s1);
    expect(ph.stamp()).not.toBe(s0);
    ph.removeCollider(moved);
    // a solid on the default collision groups (a member of every group) is world too
    const body = ph.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    ph.world.createCollider(RAPIER.ColliderDesc.cuboid(1, 1, 1).setTranslation(30, 250, 30), body);
    expect(ph.stamp()).not.toBe(s0);
  }, 120_000);
});

describe('open ground in the current world', () => {
  it('every designed respawn (each wind shrine and the new-game start) is open ground', () => {
    const r = boot(B, memoryStorage(), stamp);
    const ids = shrineIds(B);
    expect(ids.length).toBeGreaterThanOrEqual(13);
    const bad: string[] = [];
    const p = new Vector3();
    for (const id of ids) {
      r.director.rawShrinePoint(p, id);
      const why = B.physics.spotProblem(p);
      if (why) bad.push(`${id}: ${why}`);
    }
    const why = B.physics.spotProblem(B.zone.start);
    if (why) bad.push(`start: ${why}`);
    expect(bad).toEqual([]);
    r.dispose();
  });
});

describe('loading', () => {
  it('keeps the party by the Gull on Continue when the nearest shrine flew there on Kitewick', () => {
    const town = B.zone.kitewick!;
    const key = 'kitewick_bell';
    const store = memoryStorage();
    const run = boot(B, store, stamp, true);
    try {
      run.rpg.unlockShrine('mossback_shrine');
      run.rpg.core.setFlag('kitewick_launched');
      run.rpg.core.setFlag('kitewick_broadside');
      town.restore({phase:'broadside',side:'port'});
      B.physics.step(1/60);
      B.sites.update();
      run.rpg.unlockShrine(key);
      run.pos.set(-60,437,21);
      expect(run.director.save()).toBe(true);
      expect(JSON.parse(store.getItem(DIRECTOR_SAVE_KEY)!).at).toBe(key);
      // Reopen from the home berth with the old physics index, exactly
      // as a cold browser would. No world tick between load and wake.
      town.restore(null);
      B.physics.step(1/60);
      expect(run.director.load()).toBe(true);
      expect(town.state.phase).toBe('broadside');
      expect(town.state.side).toBe('port');
      expect(run.pos.distanceTo(B.sites.get(key)!.pos)).toBeLessThan(.23);
      const toRamp = B.sites.get('kitewick_boarding_west')!.pos.clone().sub(run.pos);
      expect(B.sites.get(key)!.yaw).toBeCloseTo(Math.atan2(toRamp.x, toRamp.z),2);
      expect(B.physics.spotProblem(run.pos)).toBe(null);
    } finally {
      town.restore(null);
      B.physics.step(1/60);
      run.dispose();
    }
  });
  it('drops the pre-fix saves on boot and keeps the preferences', () => {
    const st = memoryStorage();
    // a real pre-fix save, kept by the play-test bot (tools/playtest/saves, rewritten to its old keys)
    st.setItem('skyreach.save.v1', JSON.stringify({ v: 1, xp: 7272, shrines: ['westgate', 'mossback_shrine'], lastShrine: 'mossback_shrine' }));
    st.setItem('skyreach.director.v1', JSON.stringify({ v: 1, discovered: ['westgate'], cleared: [], at: 'mossback_shrine' }));
    st.setItem('skyreach.input.v1', '{"invertY":true}');
    st.setItem('skyreach.audio', '{"master":0.5}');
    st.setItem('driftwood-save-v1', '{"x":1}'); // another room's key on the same origin
    expect(purgeLegacySaves(st)).toEqual([...LEGACY_SAVE_KEYS]);
    expect([...st.data.keys()].sort()).toEqual(['driftwood-save-v1', 'skyreach.audio', 'skyreach.input.v1']);
    expect(hasDirectorSave(st)).toBe(false);
    const r = boot(B, st, stamp);
    expect(r.director.load()).toBe(false);
    expect(r.rpg.level).toBe(1);
    r.dispose();
  });

  it('round-trips a save in the same world: progress and the shrine she saved at', () => {
    const st = memoryStorage();
    const a = boot(B, st, stamp);
    a.rpg.unlockShrine('kitewick');
    a.rpg.dev.setLevel(4);
    a.director.rawShrinePoint(a.pos, 'kitewick');
    a.director.save();
    const saved = JSON.parse(st.getItem(DIRECTOR_SAVE_KEY)!);
    expect(saved).toMatchObject({ v: DIRECTOR_SAVE_VERSION, world: stamp, at: 'kitewick' });
    expect(hasDirectorSave(st)).toBe(true);
    a.dispose();
    const b = boot(B, st, stamp);
    expect(b.director.load()).toBe(true);
    expect(b.rpg.level).toBe(4);
    const want = new Vector3();
    b.director.rawShrinePoint(want, 'kitewick');
    expect(b.pos.distanceTo(want)).toBeLessThan(0.1);
    b.dispose();
  });

  it('continues on Heights Dock after saving by Ember’s towline', () => {
    const st = memoryStorage();
    const a = boot(B, st, stamp);
    a.rpg.unlockShrine('windfall');
    a.rpg.unlockShrine('heights_dock');
    a.pos.copy(B.sites.pos('shrine_ember_tow')!);
    expect(a.pos.distanceTo(B.sites.pos('windfall')!)).toBeLessThan(a.pos.distanceTo(B.sites.pos('heights_dock')!));
    expect(a.director.save()).toBe(true);
    expect(JSON.parse(st.getItem(DIRECTOR_SAVE_KEY)!).at).toBe('heights_dock');
    a.dispose();

    const b = boot(B, st, stamp);
    expect(b.director.load()).toBe(true);
    expect(b.pos.distanceTo(B.sites.pos('heights_dock')!)).toBeLessThan(0.12);
    expect(B.physics.isOpenGround(b.pos)).toBe(true);
    b.dispose();
  });

  it('a save from another world loads its progress but wakes her at her last shrine', () => {
    const st = memoryStorage();
    v2Save(st, { world: '0123456789abcdef', at: 'kitewick', lastShrine: 'westgate', shrines: ['westgate', 'kitewick'], xp: 2000, discovered: ['westgate', 'kitewick', 'goatfell'] });
    const r = boot(B, st, stamp);
    expect(r.director.load()).toBe(true);
    expect(r.rpg.xp).toBe(2000);
    expect(r.rpg.shrines).toEqual(['westgate', 'kitewick']);
    expect([...r.director.discovered]).toContain('goatfell');
    const wg = new Vector3();
    r.director.rawShrinePoint(wg, 'westgate');
    expect(r.pos.distanceTo(wg)).toBeLessThan(0.1);
    expect(B.physics.isOpenGround(r.pos)).toBe(true);
    r.dispose();
  });

  it('an older save is dropped and its keys removed, never half-loaded', () => {
    const st = memoryStorage();
    st.setItem(SAVE_KEY, JSON.stringify({ v: 1, xp: 5000 }));
    st.setItem(DIRECTOR_SAVE_KEY, JSON.stringify({ v: 1, world: stamp, discovered: ['westgate'], cleared: [], at: 'westgate' }));
    expect(hasDirectorSave(st)).toBe(false);
    const r = boot(B, st, stamp);
    expect(r.director.load()).toBe(false);
    expect(r.rpg.xp).toBe(0);
    expect(st.getItem(SAVE_KEY)).toBeNull();
    expect(st.getItem(DIRECTOR_SAVE_KEY)).toBeNull();
    r.dispose();
  });

  it('a newer build\'s save is left alone: not loaded, not removed by a load, a reset or New game, never written over, no Continue', () => {
    // several builds share one origin: an older build cached in a tab must never eat a newer save
    for (const which of ['director', 'rpg'] as const) {
      const st = memoryStorage();
      const rpgBlob = JSON.stringify({ v: which === 'rpg' ? SAVE_VERSION + 1 : SAVE_VERSION, xp: 9000, shrines: ['westgate'], lastShrine: 'westgate' });
      const dirBlob = JSON.stringify({ v: which === 'director' ? DIRECTOR_SAVE_VERSION + 1 : DIRECTOR_SAVE_VERSION, world: stamp, savedAt: 1, discovered: ['westgate'], cleared: [], at: 'westgate' });
      st.setItem(SAVE_KEY, rpgBlob);
      st.setItem(DIRECTOR_SAVE_KEY, dirBlob);
      expect(hasDirectorSave(st), which).toBe(false);
      const r = boot(B, st, stamp);
      expect(r.director.load(), which).toBe(false);
      expect(r.rpg.xp, which).toBe(0);
      expect(r.rpg.load(), which).toBe(false);
      expect(r.director.save(), which).toBe(false);
      expect(r.rpg.save(), which).toBe(false);
      r.director.reset();
      r.rpg.reset();
      r.rpg.update(5);
      expect(st.getItem(SAVE_KEY), which).toBe(rpgBlob);
      expect(st.getItem(DIRECTOR_SAVE_KEY), which).toBe(dirBlob);
      r.dispose();
    }
  });

  it('honours only this world\'s shrines: a site inside a building is not a place to wake', () => {
    const st = memoryStorage();
    const p = B.sites.get('kitewick_square')!.pos.clone().add(new Vector3(0, 0.05, 0));
    expect(B.physics.spotProblem(p)).toBe('buried');
    expect(B.sites.get('merchant_balloon')?.platform?.id).toBe('merchant_balloon');
    v2Save(st, { world: stamp, at: 'kitewick_square', lastShrine: 'merchant_balloon', shrines: ['westgate', 'kitewick_square', 'merchant_balloon', 'gone_shrine'] });
    const r = boot(B, st, stamp);
    r.director.load();
    expect(r.rpg.shrines).toEqual(['westgate']);
    expect(r.rpg.lastShrine).toBe('westgate');
    expect(B.physics.isOpenGround(r.pos)).toBe(true);
    r.dispose();
  });

  it('a shrine whose waking spot is buried by a new rock puts her on the nearest open ground, and save() stops naming it', async () => {
    const W = await buildRealWorld();
    const s = W.physics.stamp();
    const st = memoryStorage();
    v2Save(st, { world: s, at: 'kitewick', lastShrine: 'kitewick', shrines: ['westgate', 'kitewick'] });
    const pre = boot(W, memoryStorage(), s);
    const spot = new Vector3();
    pre.director.rawShrinePoint(spot, 'kitewick');
    pre.dispose();
    // a remaster drops a boulder on the shrine's waking spot (and the stamp is not bumped)
    W.physics.addBox(spot.x, spot.y + 1, spot.z, 1.2, 1.5, 1.2);
    W.physics.step(1 / 60);
    expect(W.physics.spotProblem(spot)).toBe('buried');
    const r = boot(W, st, s);
    r.director.load();
    expect(W.physics.isOpenGround(r.pos)).toBe(true);
    expect(r.pos.distanceTo(spot)).toBeLessThan(10.5);
    expect(r.pos.distanceTo(spot)).toBeGreaterThan(1);
    // standing right by it, the save names no buried spot
    r.pos.copy(spot);
    r.director.save();
    expect(JSON.parse(st.getItem(DIRECTOR_SAVE_KEY)!).at).not.toBe('kitewick');
    r.dispose();
  }, 120_000);

  it('the play-test bot\'s kept saves migrate to valid ground in the current world', () => {
    for (const [name, raw] of Object.entries({ gale_heights: galeHeights, mq10_start: mq10Start, victory })) {
      const blob = JSON.parse(raw) as Record<string, string>;
      const st = memoryStorage();
      for (const [k, v] of Object.entries(blob)) st.setItem(k, v);
      expect(purgeLegacySaves(st), name).toEqual([]);
      expect(JSON.parse(blob[DIRECTOR_SAVE_KEY]), name).toMatchObject({ v: 2, world: expect.stringMatching(/^[0-9a-f]{16}$/) });
      const r = boot(B, st, stamp);
      expect(r.director.load(), name).toBe(true);
      expect(r.rpg.level, name).toBeGreaterThanOrEqual(10);
      expect(B.physics.isOpenGround(r.pos), name).toBe(true);
      r.dispose();
    }
  });
});
