/**
 * Arriving somewhere: zone height (being at a place, not under it), wind
 * shrines attuning when you stand in their village, and waking at the last
 * attuned shrine after a fall or a death.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Vector3 } from 'three';
import { bus } from '../../src/core/events';
import { SHRINE_PREFIX } from '../../src/game/director';
import { ISLAND_Y, makeRig, type Rig } from './helpers';

let r: Rig | null = null;
const offs: (() => void)[] = [];
afterEach(() => {
  for (const off of offs) off();
  offs.length = 0;
  r?.dispose();
  r = null;
});

/**
 * A rig whose player has already settled far from everything: the first frames
 * re-announce the zones the player stands in for the opening quest step, which
 * would double-count an arrival at the origin where the rig's player starts.
 */
const fresh = (): Rig => {
  const rig = makeRig();
  rig.at(-400, 0);
  rig.run(0.1);
  return rig;
};

const reached = (id: string) => r!.of('locationReached').filter((p) => p.id === id).length;

/** Put the player at (x, ISLAND_Y + dy, z) and run a few frames. */
const hover = (x: number, z: number, dy: number, seconds = 0.1) => {
  r!.player.teleport(new Vector3(x, ISLAND_Y + dy, z));
  r!.run(seconds);
};

/** A zone with a wind shrine in it. */
const shrineSite = (id: string, x: number, z: number, radius = 30, yaw = 0) => {
  r!.site(id, x, z, radius, yaw);
  r!.sites.addInteractable({ id: SHRINE_PREFIX + id, kind: 'shrine', pos: new Vector3(x, ISLAND_Y, z), name: 'Wind Shrine' });
};

/** Count shrineUnlocked events and attunement toasts. */
const watchShrineEvents = () => {
  const unlocked: string[] = [];
  const toasts: string[] = [];
  offs.push(bus.on('shrineUnlocked', (p) => unlocked.push(p.id)));
  offs.push(bus.on('toast', (p) => void (p.text.startsWith('Wind shrine attuned') && toasts.push(p.text))));
  return { unlocked, toasts };
};

describe('zone height: at a place, not under it', () => {
  it('halfHeight 0: up to radius above counts, more than 14 m below does not', () => {
    r = fresh();
    r.sites.set('isle', new Vector3(0, ISLAND_Y, 0), { radius: 60, halfHeight: 0 });
    hover(0, 0, -50);
    expect(reached('isle')).toBe(0);
    hover(0, 0, -15);
    expect(reached('isle')).toBe(0);
    hover(-200, 0, 0);
    hover(0, 0, 30); // flying over on a board
    expect(reached('isle')).toBe(1);
    hover(-200, 0, 0);
    hover(0, 0, -13.5); // just under the rim
    expect(reached('isle')).toBe(2);
    hover(-200, 0, 0);
    hover(0, 0, 59);
    expect(reached('isle')).toBe(3);
    hover(-200, 0, 0);
    hover(0, 0, 61);
    expect(reached('isle')).toBe(3);
    hover(61, 0, 0); // beside it, not over it
    expect(reached('isle')).toBe(3);
  });

  it('halfHeight 0 with a radius under 14: the band below is the radius', () => {
    r = fresh();
    r.sites.set('rock', new Vector3(0, ISLAND_Y, 0), { radius: 8, halfHeight: 0 });
    hover(0, 0, -9);
    expect(reached('rock')).toBe(0);
    hover(0, 0, -7.5);
    expect(reached('rock')).toBe(1);
  });

  it('a fixed place with an explicit halfHeight reaches that far up, and 14 m down', () => {
    r = fresh();
    r.sites.set('isle', new Vector3(0, ISLAND_Y, 0), { radius: 60, halfHeight: 20 });
    hover(0, 0, 21);
    hover(0, 0, -19);
    expect(reached('isle')).toBe(0);
    hover(0, 0, 19);
    expect(reached('isle')).toBe(1);
    hover(-200, 0, 0);
    hover(0, 0, -13);
    expect(reached('isle')).toBe(2);
  });

  it('a moving place (a ship: decks hang below its mark) keeps its full height below', () => {
    r = fresh();
    r.sites.set('ship', new Vector3(0, ISLAND_Y, 0), { radius: 60, halfHeight: 20, platform: {} as never });
    hover(0, 0, -21);
    expect(reached('ship')).toBe(0);
    hover(0, 0, -19);
    expect(reached('ship')).toBe(1);
  });

  it('nobody arrives while plunging past; they arrive when they land', () => {
    r = fresh();
    r.sites.set('isle', new Vector3(0, ISLAND_Y, 0), { radius: 60, halfHeight: 20 });
    r.player.teleport(new Vector3(0, ISLAND_Y + 5, 0));
    r.player.mode = 'dive';
    r.player.vel.y = -30;
    r.director.update(1 / 60);
    expect(reached('isle')).toBe(0);
    r.player.mode = 'foot';
    r.player.vel.y = 0;
    hover(0, 0, 0);
    expect(reached('isle')).toBe(1);
  });

  it('falling past under a place does not complete a reach objective; standing on it does', () => {
    r = fresh();
    r.sites.set('kitewick', new Vector3(0, ISLAND_Y, 0), { radius: 40, halfHeight: 0 });
    r.at(-150, 0);
    r.run(0.1);
    r.rpg.dev.completeStep(); // oda
    r.rpg.dev.completeStep(); // goats -> bridges: reach kitewick
    r.run(0.1);
    const step = () => r!.rpg.quests.currentStep(r!.rpg.quests.progress('mq01')!)!.id;
    expect(step()).toBe('bridges');
    for (let y = 40; y >= -120; y -= 2) {
      // a fall straight down past Kitewick, starting outside its zone
      r.player.teleport(new Vector3(-45, ISLAND_Y + y, 0));
      r.run(1 / 60);
    }
    for (let y = -20; y >= -120; y -= 2) {
      r.player.teleport(new Vector3(0, ISLAND_Y + y, 0));
      r.run(1 / 60);
    }
    expect(reached('kitewick')).toBe(0);
    expect(step()).toBe('bridges');
    hover(0, 0, 0);
    expect(step()).toBe('maren');
  });

  it('a site registered with no halfHeight is not reached from 50 m below', () => {
    r = fresh();
    r.site('isle', 0, 0, 60);
    hover(0, 0, -50);
    expect(reached('isle')).toBe(0);
  });

  it('a site registered with no halfHeight is reached from a board 30 m up', () => {
    r = fresh();
    r.site('isle', 0, 0, 60);
    hover(0, 0, 30);
    expect(reached('isle')).toBe(1);
  });
});

describe('wind shrines attune on arrival', () => {
  it('standing on foot for 1.5 s attunes the shrine once', () => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    const ev = watchShrineEvents();
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    r.at(-150, 0);
    r.run(0.1);
    r.at(0, 0);
    r.run(1.4);
    expect(spy).not.toHaveBeenCalled();
    expect(r.rpg.lastShrine).toBe('westgate');
    r.run(0.2);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith('kitewick');
    expect(r.rpg.lastShrine).toBe('kitewick');
    expect(r.rpg.shrines).toContain('kitewick');
    expect(ev.unlocked).toEqual(['kitewick']);
    expect(ev.toasts).toHaveLength(1);
    r.run(3);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('a site with no shrine, or a shrine for another site, does not attune', () => {
    r = fresh();
    r.site('orchard', 0, 0, 30);
    r.site('kitewick', 300, 0, 30);
    r.sites.addInteractable({ id: SHRINE_PREFIX + 'kitewick', kind: 'shrine', pos: new Vector3(300, ISLAND_Y, 0), name: 'Wind Shrine' });
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    r.at(0, 0);
    r.run(3);
    expect(spy).not.toHaveBeenCalled();
    expect(r.rpg.lastShrine).toBe('westgate');
  });

  it.each(['board', 'dive', 'vehicle'] as const)('does not attune while the player is in %s mode', (mode) => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    r.player.mode = mode;
    r.at(0, 0);
    r.run(3);
    expect(spy).not.toHaveBeenCalled();
    expect(r.rpg.lastShrine).toBe('westgate');
  });

  it('does not attune while moving fast vertically', () => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    r.at(0, 0);
    r.player.vel.y = -6;
    r.run(3);
    expect(spy).not.toHaveBeenCalled();
    r.player.vel.y = 4; // at the limit still counts as standing
    r.run(1.6);
    expect(spy).toHaveBeenCalledWith('kitewick');
  });

  it.each([12, -10])('on foot %d m from the site height (a ship or ferry passing) does not attune', (dy) => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    hover(0, 0, dy, 3);
    expect(reached('kitewick')).toBe(1); // inside the zone all the same
    expect(spy).not.toHaveBeenCalled();
    expect(r.rpg.lastShrine).toBe('westgate');
  });

  it('on the deck of a ship passing over it, level with the shrine, does not attune; on a mover that is its own ground it does', () => {
    // the Storm Crown's shrine attuned from the Cinder Gull's rigging sailing over it
    r = fresh();
    shrineSite('storm_crown', 0, 0);
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    const gull = { id: 'cinder_gull' } as never;
    r.player.platform = gull;
    hover(0, 0, 2, 3);
    expect(reached('storm_crown')).toBe(1);
    expect(spy).not.toHaveBeenCalled();
    expect(r.rpg.lastShrine).toBe('westgate');
    // off the deck, on the shrine's own ground: it attunes
    r.player.platform = null;
    r.run(1.6);
    expect(spy).toHaveBeenCalledWith('storm_crown');
    // a shrine whose site rides a mover (Mossback's) attunes from that mover's back
    const mossback = { id: 'mossback' } as never;
    r.sites.set('mossback_shrine', new Vector3(300, ISLAND_Y, 0), { radius: 30, platform: mossback });
    r.sites.addInteractable({ id: SHRINE_PREFIX + 'mossback_shrine', kind: 'shrine', pos: new Vector3(300, ISLAND_Y, 0), name: 'Wind Shrine' });
    r.player.platform = mossback;
    hover(300, 0, 0, 1.6);
    expect(spy).toHaveBeenLastCalledWith('mossback_shrine');
    expect(r.rpg.lastShrine).toBe('mossback_shrine');
  });

  it('within 8 m of the site height on foot does attune', () => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    hover(0, 0, 7.5, 1.6);
    expect(r.rpg.lastShrine).toBe('kitewick');
  });

  it('leaving before 1.5 s cancels; coming back starts the wait over', () => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    r.at(0, 0);
    r.run(1);
    r.at(-150, 0);
    r.run(3);
    expect(spy).not.toHaveBeenCalled();
    r.at(0, 0);
    r.run(1);
    expect(spy).not.toHaveBeenCalled();
    r.run(0.6);
    expect(spy).toHaveBeenCalledWith('kitewick');
  });

  it('the timer restarts when a condition breaks, without leaving the zone', () => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    r.player.mode = 'board';
    r.at(0, 0);
    r.run(1); // arrived on a board
    r.player.mode = 'foot';
    r.run(1);
    r.player.mode = 'board';
    r.run(1 / 60);
    r.player.mode = 'foot';
    r.run(1);
    r.player.vel.y = 8;
    r.run(1 / 60);
    r.player.vel.y = 0;
    r.run(1);
    expect(spy).not.toHaveBeenCalled();
    r.run(0.6);
    expect(spy).toHaveBeenCalledWith('kitewick');
    expect(r.of('zoneLeft')).toEqual([]);
  });

  it('arriving where you are already attuned is a no-op', () => {
    r = fresh();
    shrineSite('kitewick', 0, 0);
    r.rpg.unlockShrine('kitewick');
    const ev = watchShrineEvents();
    const spy = vi.spyOn(r.rpg, 'unlockShrine');
    r.at(0, 0);
    r.run(3);
    expect(spy).not.toHaveBeenCalled();
    expect(ev.unlocked).toEqual([]);
    expect(ev.toasts).toEqual([]);
    expect(r.rpg.lastShrine).toBe('kitewick');
  });
});

describe('waking at the last shrine', () => {
  const twoShrines = () => {
    r = fresh();
    r.site('westgate', -150, 0, 20, 0.5);
    shrineSite('kitewick', 0, 0, 30, 1);
    shrineSite('orchard', 150, 0, 30, 2);
  };

  it('arrive at a second shrine on foot, fall, and wake at the second one', () => {
    twoShrines();
    r!.at(0, 0);
    r!.run(1.6);
    expect(r!.rpg.lastShrine).toBe('kitewick');
    r!.at(150, 0);
    r!.run(1.6);
    expect(r!.rpg.lastShrine).toBe('orchard');
    r!.player.teleport(new Vector3(75, ISLAND_Y - 200, 0));
    bus.emit('playerFell', {});
    r!.run(1);
    expect(r!.of('playerRespawned')).toHaveLength(1);
    expect(r!.player.pos.distanceTo(r!.sites.get('orchard')!.pos)).toBeLessThan(0.2);
    expect(r!.player.yaw).toBe(2);
  });

  it('after a death the player also wakes at the last shrine', () => {
    twoShrines();
    r!.at(0, 0);
    r!.run(1.6);
    r!.at(150, 0);
    r!.run(1.6);
    r!.at(60, 0);
    r!.run(0.1);
    r!.rpg.takeDamage(1e6);
    r!.run(3);
    expect(r!.of('playerRespawned')).toHaveLength(1);
    expect(r!.player.mode).toBe('foot');
    expect(r!.player.pos.distanceTo(r!.sites.get('orchard')!.pos)).toBeLessThan(0.2);
  });

  it('passing over the second shrine on a ship does not move the wake point', () => {
    twoShrines();
    r!.at(0, 0);
    r!.run(1.6);
    hover(150, 0, 15, 3); // on foot on a ship's deck, 15 m over the orchard
    expect(r!.rpg.lastShrine).toBe('kitewick');
    bus.emit('playerFell', {});
    r!.run(1);
    expect(r!.of('playerRespawned')).toHaveLength(1);
    expect(r!.player.pos.distanceTo(r!.sites.get('kitewick')!.pos)).toBeLessThan(0.2);
  });

  it('falls back to Westgate when the last shrine has no site', () => {
    twoShrines();
    r!.rpg.unlockShrine('nowhere');
    r!.at(60, 0);
    r!.run(0.1);
    bus.emit('playerFell', {});
    r!.run(1);
    expect(r!.of('playerRespawned')).toHaveLength(1);
    expect(r!.player.pos.distanceTo(r!.sites.get('westgate')!.pos)).toBeLessThan(0.2);
    expect(r!.player.yaw).toBe(0.5);
  });
});
