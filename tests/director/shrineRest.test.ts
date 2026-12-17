/**
 * The interact prompt on wind shrines: a shrine you are not attuned to offers
 * "Attune"; the one you are attuned to (rpg.lastShrine) offers "Rest at", and
 * only when you are hurt and out of combat.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { SHRINE_PREFIX } from '../../src/game/director';
import { AMBIENT_SPAWNS } from '../../src/game/data/spawns';
import type { Interactable } from '../../src/world/sites';
import { ISLAND_Y, makeRig, type Rig } from './helpers';

let r: Rig | null = null;
afterEach(() => {
  r?.dispose();
  r = null;
});

/** A rig whose player has settled far from everything (see arrival.test.ts). */
const fresh = (): Rig => {
  const rig = makeRig();
  rig.at(-400, 0);
  rig.run(0.1);
  return rig;
};

/**
 * A bare shrine interactable (no zone around it, so standing next to it does
 * not attune on arrival).
 */
const shrine = (id: string, x: number, z: number): Interactable =>
  r!.sites.addInteractable({ id: SHRINE_PREFIX + id, kind: 'shrine', pos: new Vector3(x, ISLAND_Y, z), name: 'Wind Shrine' });

/** Stand next to `it` and run a few frames. */
const standAt = (it: Interactable) => {
  r!.player.teleport(it.pos.clone().add(new Vector3(0.5, 0, 0)));
  r!.run(3 / 60);
};

/** Take enough damage to stay hurt through the next several seconds of regen. */
const hurt = () => {
  r!.rpg.takeDamage(r!.rpg.maxHp * 0.6);
  expect(r!.rpg.hp).toBeLessThan(r!.rpg.maxHp * 0.7);
};

/** Was `it` ever announced as the prompt? */
const announced = (it: Interactable) => r!.of('promptChanged').some((p) => p.prompt === it);

/** An engaged enemy close by: combat.inCombat() is true while it lives. */
const startFight = () => {
  r!.player.invulnerable = true;
  const p = r!.player.pos;
  r!.combat.spawnOne('goat', new Vector3(p.x + 12, ISLAND_Y, p.z), 1, { spawnId: 'brawl', engaged: true });
  r!.run(0.1);
  expect(r!.combat.inCombat()).toBe(true);
};

describe('wind shrine prompt', () => {
  it.each(['ember', 'gale', 'echo'])('keeps the occupied %s terrace clear after it is lit and reloaded', (name) => {
    const id = `shrine_${name}`;
    const ambient = AMBIENT_SPAWNS.filter((group) => group.island === id);
    const options = { islands: { [id]: [0, 0] as [number, number] }, ambient };
    r = makeRig(options);
    r.player.invulnerable = true;
    r.run(0.5);
    expect(r.combat.groupAlive(`${id}_warden`)).toBe(1);
    expect(r.combat.groupAlive(`${id}_retreat`)).toBe(0);

    r.rpg.flagEvent(`shrine_order:${name}`, 1);
    r.run(0.5);
    const assertPeace = (rig: Rig) => {
      const hunters = rig.combat.enemies.filter((enemy) => enemy.alive && enemy.spawnId.startsWith(id));
      expect(hunters.map((enemy) => enemy.defId)).toEqual([`elite_${name}`]);
      expect(hunters[0].spawnId).toBe(`${id}_retreat`);
      expect(hunters[0].pos.distanceTo(rig.player.pos)).toBeGreaterThan(10);
      expect(hunters[0].engaged).toBe(false);
    };
    assertPeace(r);
    const stored = r.rpg.savePayload();
    r.dispose();
    r = makeRig(options);
    expect(r.rpg.load(stored)).toBe(true);
    r.run(0.5);
    assertPeace(r);
    r.kill(`${id}_retreat`);
    expect(r.of('enemyKilled').map(({ enemy }) => enemy.spawnId)).toContain(`${id}_retreat`);
  });

  it('a shrine you are not attuned to offers Attune', () => {
    r = fresh();
    expect(r.rpg.lastShrine).toBe('westgate');
    const it = shrine('kitewick', 0, 0);
    expect(r.rpg.hp).toBe(r.rpg.maxHp);
    standAt(it);
    expect(r.director.prompt).toBe(it);
    expect(announced(it)).toBe(true);
    expect(it.verb).toBe('Attune');
  });

  it('a shrine you are not attuned to is offered (Attune) even when hurt and mid-fight', () => {
    r = fresh();
    const it = shrine('kitewick', -400, 0);
    hurt();
    startFight();
    standAt(it);
    expect(r.combat.inCombat()).toBe(true);
    expect(r.director.prompt).toBe(it);
    expect(it.verb).toBe('Attune');
  });

  it('the attuned shrine is not offered at full health', () => {
    r = fresh();
    const it = shrine('westgate', 0, 0);
    expect(r.rpg.hp).toBe(r.rpg.maxHp);
    standAt(it);
    r.run(0.5);
    expect(r.director.prompt).toBeNull();
    expect(announced(it)).toBe(false);
  });

  it('the attuned shrine offers Rest at when hurt and out of combat; resting heals and the prompt goes', () => {
    r = fresh();
    const it = shrine('westgate', 0, 0);
    hurt();
    expect(r.combat.inCombat()).toBe(false);
    standAt(it);
    expect(r.director.prompt).toBe(it);
    expect(announced(it)).toBe(true);
    expect(it.verb).toBe('Rest at');
    r.press();
    r.run(2 / 60);
    expect(r.rpg.hp).toBe(r.rpg.maxHp);
    expect(r.director.prompt).toBeNull();
    expect(r.of('promptChanged').at(-1)!.prompt).toBeNull();
  });

  it('the attuned shrine is not offered while in combat, and is once the fight is over', () => {
    r = fresh();
    const it = shrine('westgate', -400, 0);
    hurt();
    startFight();
    standAt(it);
    r.run(0.5);
    expect(r.combat.inCombat()).toBe(true);
    expect(r.director.prompt).toBeNull();
    expect(announced(it)).toBe(false);

    // end the fight (the last hit keeps you "in combat" for 5 s more), then come back
    expect(r.kill('brawl')).toBe(1);
    standAt(it);
    r.run(5.5);
    expect(r.combat.inCombat()).toBe(false);
    expect(r.rpg.hp).toBeLessThan(r.rpg.maxHp);
    expect(r.director.prompt).toBe(it);
    expect(it.verb).toBe('Rest at');
  });

  it('attuning to a new shrine turns it into the Rest shrine', () => {
    r = fresh();
    const it = shrine('kitewick', 0, 0);
    hurt();
    standAt(it);
    expect(it.verb).toBe('Attune');
    r.press();
    r.run(2 / 60);
    // using a shrine attunes and heals: now it is yours and you are whole, so nothing to offer
    expect(r.rpg.lastShrine).toBe('kitewick');
    expect(r.director.prompt).toBeNull();
    hurt();
    r.run(2 / 60);
    expect(r.director.prompt).toBe(it);
    expect(it.verb).toBe('Rest at');
  });
});
