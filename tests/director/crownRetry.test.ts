import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { zephraLockPos } from '../../src/game/combat';
import { DIRECTOR_SAVE_KEY } from '../../src/game/director';
import { deserialize, SAVE_KEY } from '../../src/game/rpg/save';
import { advanceTo, ISLAND_Y, makeRig, type Rig } from './helpers';

let rig: Rig | undefined;
afterEach(() => {
  rig?.dispose();
  rig = undefined;
});

function layout(r: Rig): void {
  r.site('westgate', -100, 0, 20);
  r.site('storm_crown', 0, 30, 44);
  r.site('storm_crown_arena', 0, 0, 28);
  r.npc('windheart', 0, -20, 'object');
}

function start(): Rig {
  const r = rig = makeRig();
  layout(r);
  r.rpg.dev.setLevel(12);
  advanceTo(r, 'mq10', 'windheart');
  // Reach the Windheart after selling the previous crossbow.
  r.rpg.unequip('ranged');
  for (const item of r.rpg.inventory.list()) {
    if (['xbow_bellows', 'hawk_paper'].includes(item.itemId)) r.rpg.shop.sell(item.itemId, item.count);
  }
  r.player.invulnerable = true;
  r.use('windheart');
  r.at(0, 0);
  r.run(0.5);
  return r;
}

function harrow(r: Rig) {
  return r.combat.enemies.find((e) => e.kind === 'vane' && e.alive)!;
}

function hitHarrow(r: Rig, power: number): void {
  const b = harrow(r);
  r.combat.playerMelee({
    origin: b.pos.clone().add(new Vector3(0, 1, 0)), dir: new Vector3(0, 0, 1),
    range: 2, arcDeg: 360, height: 3, power, knock: 0, lift: 0, stagger: 0, tag: 'fan',
  });
}

function shootCollar(r: Rig, index: number): void {
  const z = r.combat.enemies.find((e) => e.kind === 'zephra' && e.alive)!;
  const target = zephraLockPos(z, index, new Vector3());
  r.combat.playerShoot({ kind: 'bolt', origin: target.add(new Vector3(0, -2, 0)), dir: new Vector3(0, 1, 0), charge: 1 });
  r.run(0.15);
}

function zephra(r: Rig) {
  return r.combat.enemies.find((e) => e.kind === 'zephra' && e.alive)!;
}

describe('Crown checkpoints through the director', () => {
  it('catches a fall on the rim with live HP and restores a fresh phase-one attempt after death', () => {
    const r = start();
    const b = harrow(r);
    hitHarrow(r, 2);
    const health = b.hp;
    expect(health).toBeLessThan(b.maxHp);
    const marks = r.rpg.marks;
    r.player.teleport(new Vector3(28, ISLAND_Y - 12, 0));
    r.run(0.1);
    expect(r.of('crownFallCaught')).toHaveLength(1);
    expect(r.player.pos.y).toBeGreaterThan(ISLAND_Y);
    expect(harrow(r)).toBe(b);
    expect(b.hp).toBe(health);
    expect(r.rpg.marks).toBe(marks);
    r.rpg.takeDamage(1e7);
    r.run(3);
    r.at(0, 0);
    r.run(0.5);
    const fresh = harrow(r);
    expect(fresh).not.toBe(b);
    expect(fresh.hp).toBe(fresh.maxHp);
    expect(fresh.fx.phase).toBe(1);
  });

  it('keeps live collar damage through a rim catch and restores two opened collars after death', () => {
    const r = start();
    hitHarrow(r, 200);
    r.run(1.5);
    const z = zephra(r);
    for (let step = 0; step < 8; step++) {
      r.run(.081);
      const wp = r.director.waypoint!;
      expect(wp.kind).toBeNull();
      expect(wp.collar).toBe(1);
      expect(wp.pos.distanceTo(zephraLockPos(z, 0, new Vector3()))).toBeLessThan(.001);
      expect(r.director.chartRoute()?.legs).toEqual([]);
    }
    for (let i = 0; i < 12 && z.fx.openLock === 0; i++) shootCollar(r, 0);
    expect(z.fx.openLock).toBe(1);
    r.run(.04);
    expect(r.director.waypoint?.collar).toBe(2);
    shootCollar(r, 1);
    const partial = z.fx.lock1;
    expect(partial).toBeGreaterThan(0);
    expect(partial).toBeLessThan(1);

    r.player.teleport(new Vector3(28, ISLAND_Y - 12, 0));
    r.run(0.1);
    expect(r.of('crownFallCaught')).toHaveLength(1);
    expect(r.of('bossDisengaged')).toHaveLength(0);
    expect(zephra(r)).toBe(z);
    expect(z.fx).toMatchObject({ lock0: 0, lock1: partial, openLock: 1 });
    expect(harrow(r).fx.untargetable).toBe(1);

    r.at(0, 0);
    for (let i = 0; i < 12 && z.fx.openLock === 1; i++) shootCollar(r, 1);
    expect(z.fx.openLock).toBe(2);
    shootCollar(r, 2);
    expect(z.fx.lock2).toBeLessThan(1);
    r.rpg.takeDamage(1e7);
    r.run(3);
    r.at(0, 0);
    r.run(1.6);
    expect(zephra(r)).not.toBe(z);
    expect(zephra(r).fx).toMatchObject({ lock0: 0, lock1: 0, lock2: 1, openLock: 2 });
    expect(r.rpg.crownCheckpoint).toMatchObject({ phase: 'locks', broken: 3 });
    expect(r.rpg.flag('zephra_lock')).toBe(2);
    expect(harrow(r).fx.untargetable).toBe(1);
    expect(r.of('zephraLockBroken')).toHaveLength(2);
  });

  it('keeps collar identities and restores intact collar HP, then checkpoints victory before the trip home', () => {
    let r = start();
    hitHarrow(r, 200);
    r.run(1.5);
    expect(harrow(r).fx.untargetable).toBe(1);
    expect(r.rpg.equipped.ranged?.itemId).toBe('xbow_practice');
    shootCollar(r, 1);
    const z = r.combat.enemies.find((e) => e.kind === 'zephra' && e.alive)!;
    expect(z.fx.lock1).toBe(1);
    for (let i = 0; i < 12 && z.fx.openLock === 0; i++) shootCollar(r, 0);
    expect(z.fx.lock0).toBe(0);
    expect(z.fx.openLock).toBe(1);
    shootCollar(r, 1);
    expect(z.fx.lock1).toBeLessThan(1);
    r.director.save();
    expect(deserialize(r.dirStorage.getItem(SAVE_KEY))?.flags.crown_locks).toBe(1);
    const { dirStorage, rpgStorage } = r;
    r.dispose();

    r = rig = makeRig({ dirStorage, rpgStorage });
    layout(r);
    expect(r.director.load()).toBe(true);
    r.player.invulnerable = true;
    r.at(0, 0);
    r.run(1.6);
    const resumed = r.combat.enemies.find((e) => e.kind === 'zephra' && e.alive)!;
    expect(resumed.fx.lock0).toBe(0);
    expect(resumed.fx.lock1).toBe(1);
    expect(resumed.fx.openLock).toBe(1);
    expect(r.rpg.flag('zephra_lock')).toBe(1);
    expect(harrow(r).fx.untargetable).toBe(1);
    for (let i = 0; i < 24 && resumed.alive; i++) shootCollar(r, resumed.fx.openLock);
    r.run(1.6);
    expect(harrow(r).fx.phase).toBe(3);
    r.rpg.takeDamage(1e7);
    r.run(3);
    r.at(0, 0);
    r.run(0.5);
    expect(harrow(r).fx.phase).toBe(3);
    expect(r.combat.enemies.some((e) => e.kind === 'zephra' && e.alive)).toBe(false);
    hitHarrow(r, 200);
    expect(deserialize(dirStorage.getItem(SAVE_KEY))?.flags['boss_defeated:vane']).toBe(1);
    expect(dirStorage.getItem(DIRECTOR_SAVE_KEY)).toBeTruthy();

    const saved = deserialize(dirStorage.getItem(SAVE_KEY))!;
    r.dispose();
    r = rig = makeRig({ dirStorage, rpgStorage });
    layout(r);
    expect(r.director.load()).toBe(true);
    r.at(0, 0);
    r.run(2);
    expect(r.rpg.crownCheckpoint.phase).toBe('cleared');
    expect(r.rpg.marks).toBe(saved.marks + saved.uncollected.marks);
    expect(r.of('lootOrbSpawned')).toHaveLength(0);
    expect(r.combat.enemies.some((e) => e.alive && (e.kind === 'vane' || e.kind === 'zephra'))).toBe(false);
    expect(r.of('bossCleared')).toHaveLength(0);
    expect(r.of('questStepChanged').some((e) => e.questId === 'mq10' && e.stepId === 'windheart')).toBe(false);
  });
});
