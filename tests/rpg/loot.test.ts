import { describe, expect, it } from 'vitest';
import { ITEMS } from '../../src/game/data/items';
import { rollLoot, AUTO_COLLECT_SECONDS } from '../../src/game/rpg/loot';
import { mobXp } from '../../src/game/rpg/progression';
import { makeHarness, mulberry32 } from './helpers';

const gearCount = (drops: { itemId: string }[]) =>
  drops.filter((d) => ITEMS[d.itemId].kind === 'weapon' || ITEMS[d.itemId].kind === 'charm').length;

describe('loot rolls', () => {
  it('is deterministic for a seeded rng', () => {
    const a = rollLoot({ defId: 'goat', kind: 'goat', rank: 'normal', level: 2 }, { rng: mulberry32(5) });
    const b = rollLoot({ defId: 'goat', kind: 'goat', rank: 'normal', level: 2 }, { rng: mulberry32(5) });
    expect(a).toEqual(b);
  });

  it('bosses always drop their signature item and more marks', () => {
    for (let s = 1; s < 30; s++) {
      const r = rollLoot({ defId: 'boss_keelwarden', kind: 'keelwarden', rank: 'boss', level: 6 }, { rng: mulberry32(s) });
      expect(r.drops.map((d) => d.itemId)).toContain('glaive_keel');
      expect(r.marks).toBeGreaterThan(100);
    }
    const v = rollLoot({ defId: 'boss_vane', kind: 'vane', rank: 'boss', level: 12 }, { rng: mulberry32(1) });
    expect(v.drops.map((d) => d.itemId)).toContain('fan_dawn');
  });

  it('rares and elites drop gear far more often than normals', () => {
    const rng = mulberry32(11);
    let normal = 0, rare = 0, elite = 0;
    for (let i = 0; i < 1000; i++) {
      normal += gearCount(rollLoot({ defId: 'deckhand', kind: 'deckhand', rank: 'normal', level: 6 }, { rng }).drops);
      rare += gearCount(rollLoot({ defId: 'deckhand_rare', kind: 'deckhand', rank: 'rare', level: 6 }, { rng }).drops);
      elite += gearCount(rollLoot({ defId: 'elite_jory', kind: 'kiteRaider', rank: 'elite', level: 6 }, { rng }).drops);
    }
    expect(normal).toBeGreaterThan(10);
    expect(normal).toBeLessThan(120);
    expect(rare).toBeGreaterThan(normal * 4);
    expect(elite).toBeGreaterThanOrEqual(1000);
  });

  it('rolls gear near the enemy level', () => {
    const rng = mulberry32(3);
    for (let i = 0; i < 200; i++) {
      const r = rollLoot({ defId: 'elite_butterhorn', kind: 'goat', rank: 'elite', level: 4 }, { rng });
      for (const d of r.drops) {
        const def = ITEMS[d.itemId];
        if (def.kind === 'weapon' || def.kind === 'charm') expect(def.level).toBeLessThanOrEqual(5);
      }
    }
  });

  it('quest-gated drops only fall while a quest wants them', () => {
    const rng = mulberry32(9);
    const no = { rng, questWants: () => false };
    const yes = { rng, questWants: (id: string) => id === 'torn_net' };
    let a = 0, b = 0;
    for (let i = 0; i < 100; i++) {
      a += rollLoot({ defId: 'skyray', kind: 'skyray', rank: 'normal', level: 6 }, no).drops.filter((d) => d.itemId === 'torn_net').length;
      b += rollLoot({ defId: 'skyray', kind: 'skyray', rank: 'normal', level: 6 }, yes).drops.filter((d) => d.itemId === 'torn_net').length;
    }
    expect(a).toBe(0);
    expect(b).toBeGreaterThan(30);
  });
});

describe('kills → xp + loot', () => {
  it('grants level-scaled xp, +25% when knocked off, and emits lootDropped', () => {
    const h = makeHarness();
    h.autoCollect = false;
    h.kill('goat', 'goat', 1);
    h.kill('goat', 'goat', 1, { knockedOff: true });
    const xp = h.events('xpGained') as { amount: number }[];
    expect(xp.map((x) => x.amount)).toEqual([mobXp(1), Math.round(mobXp(1) * 1.25)]);
    const drops = h.events('lootDropped') as { dropId: number; marks: number }[];
    expect(drops.length).toBe(2);
    h.kill('goat', 'goat', 1, { byPlayer: false });
    expect(h.events('xpGained').length).toBe(2); // not by the player: nothing
    const marks = h.rpg.marks;
    expect(h.rpg.collectLoot(drops[0].dropId)).toBe(true);
    expect(h.rpg.collectLoot(drops[0].dropId)).toBe(false);
    expect(h.rpg.marks).toBe(marks + drops[0].marks);
    // the other drop auto-collects after 20 s
    for (let t = 0; t < AUTO_COLLECT_SECONDS + 1; t += 0.25) h.rpg.update(0.25);
    expect(h.rpg.loot.pendingCount).toBe(0);
    expect(h.rpg.marks).toBe(marks + drops[0].marks + drops[1].marks);
    h.rpg.dispose();
  });

  it('caches roll loot and collectibles track milestones', () => {
    const h = makeHarness();
    const m = h.rpg.marks;
    expect(h.rpg.collect('cache', 'c1')).toBe(true);
    expect(h.rpg.collect('cache', 'c1')).toBe(false);
    expect(h.rpg.marks).toBeGreaterThan(m);
    for (let i = 1; i <= 8; i++) h.rpg.collect('vista', `v${i}`);
    expect(h.rpg.has('charm_horizon')).toBe(true);
    expect(h.rpg.collectibles.vista).toMatchObject({ have: 8, total: 8, nextMilestone: null });
    expect(h.rpg.collectibles.chime).toMatchObject({ have: 0, total: 30, nextMilestone: 5 });
    h.rpg.dispose();
  });
});
