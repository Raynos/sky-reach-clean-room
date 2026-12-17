import { describe, expect, it } from 'vitest';
import { ITEMS } from '../../src/game/data/items';
import { BAG_CAPACITY } from '../../src/game/rpg/inventory';
import { TONIC_COOLDOWN } from '../../src/game/rpg/vitals';
import { makeHarness } from './helpers';

describe('inventory & equipment', () => {
  it('stacks up to the stack size and respects 40 slots', () => {
    const { rpg } = makeHarness();
    const start = rpg.inventory.used();
    rpg.dev.give('windglass', 150);
    expect(rpg.inventory.count('windglass')).toBe(150);
    expect(rpg.inventory.used()).toBe(start + 2); // 99 + 51
    // fill the bag with gear
    let n = 0;
    while (rpg.inventory.used() < BAG_CAPACITY) {
      rpg.dev.give('fan_paper');
      n++;
    }
    const marks = rpg.marks;
    rpg.dev.give('glaive_pruning'); // no room: sold on the spot
    expect(rpg.inventory.count('glaive_pruning')).toBe(0);
    expect(rpg.marks).toBe(marks + ITEMS.glaive_pruning.sell);
    rpg.dev.give('windglass', 10); // tops up the existing stack
    expect(rpg.inventory.count('windglass')).toBe(160);
    rpg.dev.give('pirate_orders'); // quest items always fit
    expect(rpg.has('pirate_orders')).toBe(true);
    expect(n).toBeGreaterThan(0);
    rpg.dispose();
  });

  it('auto-equips into empty slots, swaps, enforces level, unequips', () => {
    const { rpg } = makeHarness();
    expect(rpg.equipped.melee?.itemId).toBe('fan_reed');
    rpg.dev.give('fan_paper'); // slot taken, not forced
    expect(rpg.equipped.melee?.itemId).toBe('fan_reed');
    const before = rpg.combatStats().meleePower;
    expect(rpg.equip('fan_paper').ok).toBe(false); // level 2
    rpg.dev.setLevel(2);
    expect(rpg.equip('fan_paper').ok).toBe(true);
    expect(rpg.equipped.melee?.itemId).toBe('fan_paper');
    expect(rpg.inventory.count('fan_reed')).toBe(1);
    expect(rpg.combatStats().meleePower).toBeGreaterThan(before);
    expect(rpg.unequip('melee').ok).toBe(true);
    expect(rpg.equipped.melee).toBeNull();
    expect(rpg.weapon('melee')).toBeNull();
    rpg.dev.give('xbow_bellows');
    rpg.dev.setLevel(3);
    expect(rpg.equip('xbow_bellows').ok).toBe(true);
    const w = rpg.weapon('ranged')!;
    expect(w.weaponClass).toBe('crossbow');
    expect(w.maxPumps).toBe(3);
    expect(rpg.inventory.list().find((s) => s.itemId === 'fan_reed')?.upgrade).toBe(true);
    rpg.dispose();
  });

  it('sells and buys', () => {
    const { rpg } = makeHarness();
    rpg.dev.give('gloom_dust', 4);
    const m = rpg.marks;
    expect(rpg.shop.sell('gloom_dust', 2).ok).toBe(true);
    expect(rpg.marks).toBe(m + 2 * ITEMS.gloom_dust.sell);
    expect(rpg.shop.sell('gloom_dust', 2, 'quill').ok).toBe(true); // fence premium
    expect(rpg.marks).toBe(m + 2 * ITEMS.gloom_dust.sell + 2 * Math.round(ITEMS.gloom_dust.sell * 1.5));
    expect(rpg.shop.sell('pirate_orders').ok).toBe(false);
    rpg.dev.addMarks(100);
    const view = rpg.shop.view('ora')!;
    expect(view.items.map((i) => i.id)).toContain('tonic_minor');
    expect(view.items.find((i) => i.id === 'tonic_major')).toBeUndefined(); // too far ahead
    const before = rpg.marks;
    expect(rpg.shop.buy('ora', 'tonic_minor', 2).ok).toBe(true);
    expect(rpg.marks).toBe(before - 2 * ITEMS.tonic_minor.buy);
    expect(rpg.shop.buy('ora', 'tonic', 1).ok).toBe(false); // stocked at L4
    expect(rpg.shop.buy('balloon', 'tonic_major').ok).toBe(false); // closed
    rpg.dispose();
  });
});

describe('workshop and buyback', () => {
  it('charters Corwin’s skiff once, then recalls the helm free across Continue', () => {
    const { rpg, storage, events } = makeHarness();
    expect(rpg.shop.buy('corwin', 'service:skiff').ok).toBe(false);
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.addMarks(30);
    const before = rpg.marks;
    expect(rpg.shop.buy('corwin', 'service:skiff').ok).toBe(true);
    expect(events('serviceBought')).toContainEqual({ shopId: 'corwin', service: 'skiff' });
    expect(rpg.marks).toBe(before - 15);
    rpg.save();
    rpg.dispose();
    const back = makeHarness({ storage });
    expect(back.rpg.shop.view('corwin')!.items[0]).toMatchObject({ owned: 1, price: 0 });
    expect(back.rpg.shop.buy('corwin', 'service:skiff').ok).toBe(true);
    expect(back.events('serviceBought')).toContainEqual({ shopId: 'corwin', service: 'skiff' });
    expect(back.rpg.marks).toBe(before - 15);
    back.rpg.dispose();
  });

  it('fits either board part, switches owned fittings without paying twice, and keeps the choice on Continue', () => {
    const { rpg, storage } = makeHarness();
    expect(rpg.shop.buy('tam', 'service:fit_quick_turn').ok).toBe(false);
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.addMarks(30);
    const before = rpg.marks;
    expect(rpg.shop.buy('tam', 'service:fit_quick_turn').ok).toBe(true);
    expect(rpg.boardFitting).toBe('quick_turn');
    expect(rpg.shop.buy('tam', 'service:fit_long_glide').ok).toBe(true);
    expect(rpg.boardFitting).toBe('long_glide');
    expect(rpg.marks).toBe(before - 24 - 32);
    expect(rpg.shop.buy('tam', 'service:fit_quick_turn').ok).toBe(true);
    expect(rpg.marks).toBe(before - 24 - 32);
    rpg.save();
    rpg.dispose();
    const resumed = makeHarness({ storage });
    expect(resumed.rpg.boardFitting).toBe('quick_turn');
    expect(resumed.rpg.shop.buy('tam', 'service:fit_stock').ok).toBe(true);
    expect(resumed.rpg.boardFitting).toBeNull();
    resumed.rpg.dispose();
  });

  it('keeps the actual vendor price and quantity when selling junk and buying part of it back', () => {
    const { rpg, storage } = makeHarness();
    const cash = rpg.marks;
    rpg.dev.give('gloom_dust', 3);
    rpg.dev.give('windglass', 5);
    rpg.dev.give('lamp_oil', 2);
    expect(rpg.shop.sellJunk('quill').ok).toBe(true);
    expect(rpg.marks).toBe(cash + 45);
    expect(rpg.inventory.count('windglass')).toBe(5);
    expect(rpg.inventory.count('lamp_oil')).toBe(2);
    rpg.save();
    rpg.dispose();
    const resumed = makeHarness({ storage });
    const sale = resumed.rpg.shop.view('quill')!.buybacks[0];
    expect(sale).toMatchObject({ itemId: 'gloom_dust', price: 15, remaining: 3 });
    expect(resumed.rpg.shop.buy('tam', sale.id).ok).toBe(false);
    expect(resumed.rpg.shop.buy('quill', sale.id, 2).ok).toBe(true);
    expect(resumed.rpg.shop.view('quill')!.buybacks[0].remaining).toBe(1);
    expect(resumed.rpg.inventory.count('gloom_dust')).toBe(2);
    expect(resumed.rpg.marks).toBe(cash + 15);
    resumed.rpg.dispose();
  });

  it.each([
    { level: 2, through: 2, constrained: 25, ordinary: 98, shop: 'tam', upkeep: 'service:fit_quick_turn', upgrade: 'service:fit_long_glide' },
    { level: 6, through: 5, constrained: 48, ordinary: 931, shop: 'tam', upkeep: 'service:fit_long_glide', upgrade: 'board_swift' },
    { level: 10, through: 8, constrained: 85, ordinary: 2403, shop: 'tam', upkeep: 'service:fit_quick_turn', upgrade: 'board_gale' },
    { level: 12, through: 10, constrained: 110, ordinary: 4918, shop: 'balloon', upkeep: 'tonic_major', upgrade: 'xbow_galebreaker' },
  ])('offers actual upkeep and upgrades to different mark budgets at level $level', ({ level, through, constrained, ordinary, shop, upkeep, upgrade }) => {
    for (const [funds, canUpgrade] of [[constrained, false], [ordinary, true]] as const) {
      const { rpg } = makeHarness();
      try {
        for (let i = 1; i <= through; i++) rpg.dev.completeQuest(`mq${String(i).padStart(2, '0')}`);
        rpg.dev.setLevel(level);
        rpg.dev.addMarks(funds - rpg.marks);
        if (shop === 'balloon') rpg.happenings.start('merchant_balloon');
        const goods = rpg.shop.view(shop)!.items;
        expect(goods.find(({ id }) => id === upkeep)).toMatchObject({ canAfford: true, locked: null });
        expect(goods.find(({ id }) => id === upgrade)).toMatchObject({ canAfford: canUpgrade, locked: null });
        expect(rpg.shop.buy(shop, canUpgrade ? upgrade : upkeep).ok).toBe(true);
      } finally { rpg.dispose(); }
    }
  });
});

describe('vitals & consumables', () => {
  it('applies defense, dies at 0 with a 10% marks penalty, respawns', () => {
    const h = makeHarness();
    const { rpg } = h;
    rpg.dev.addMarks(75); // 100 total
    expect(rpg.takeDamage(104)).toBe(100); // L1 defense 4
    rpg.dev.setLevel(6); // defense 24
    expect(rpg.takeDamage(124)).toBe(100);
    rpg.takeDamage(10000);
    expect(rpg.dead).toBe(true);
    expect(rpg.marks).toBe(90);
    expect(h.events('playerDied')).toEqual([{ marksLost: 10 }]);
    rpg.respawn();
    expect(rpg.hp).toBe(rpg.maxHp);
    rpg.dispose();
  });

  it('cloud-catch costs 5% marks and 20% hp, never lethal, de-duped', () => {
    const h = makeHarness();
    const { rpg } = h;
    rpg.dev.addMarks(175); // 200
    h.bus.emit('playerFell', {});
    rpg.onCloudCatch(); // same instant: ignored
    expect(h.events('cloudCaught')).toEqual([{ marksLost: 10 }]);
    expect(rpg.marks).toBe(190);
    expect(rpg.hp).toBe(120 - 24);
    rpg.dispose();
  });

  it('lets players take a shrine immediately after a fall, without refunding health or erasing later hits', () => {
    const h = makeHarness();
    const { rpg } = h;
    rpg.takeDamage(10);
    expect(rpg.inCombat).toBe(true);
    h.bus.emit('playerFell', {});
    expect(rpg.inCombat).toBe(false);
    const hp = rpg.hp;
    for (let i = 0; i < 58; i++) rpg.update(0.1);
    expect(rpg.hp).toBe(hp);
    rpg.takeDamage(10);
    expect(rpg.inCombat).toBe(true);
    for (let i = 0; i < 61; i++) rpg.update(0.1);
    expect(rpg.inCombat).toBe(false);
    rpg.dispose();
  });

  it('regenerates out of combat after 6 s', () => {
    const { rpg } = makeHarness();
    rpg.takeDamage(62.4); // 60 after L1 defense 4
    expect(rpg.hp).toBe(60);
    for (let i = 0; i < 50; i++) rpg.update(0.1); // 5 s
    expect(rpg.hp).toBe(60);
    for (let i = 0; i < 20; i++) rpg.update(0.1); // 7 s: ~1 s of regen at 4%/s
    expect(rpg.hp).toBeGreaterThan(60);
    expect(rpg.hp).toBeLessThan(70);
    rpg.dispose();
  });

  it('tonics heal over 4 s with a shared 12 s cooldown; best tonic by default', () => {
    const { rpg } = makeHarness();
    rpg.dev.setLevel(8);
    rpg.dev.give('tonic', 2);
    rpg.dev.give('tonic_major', 1);
    const max = rpg.maxHp;
    rpg.takeDamage(Math.round(max * 0.3 * (100 + rpg.combatStats().defense) / 100));
    // missing ~30%: tonic_minor (35%) fits best
    expect(rpg.inventory.nextTonic()).toBe('tonic_minor');
    rpg.inventory.setQuickSlot('tonic_major');
    expect(rpg.inventory.nextTonic()).toBe('tonic_major');
    rpg.inventory.setQuickSlot(null);
    const hp0 = rpg.hp;
    expect(rpg.inventory.useTonic().ok).toBe(true);
    expect(rpg.inventory.useTonic().ok).toBe(false); // cooldown
    expect(rpg.inventory.tonicCooldown()).toBe(TONIC_COOLDOWN);
    rpg.update(0.1);
    rpg.update(0.1);
    expect(rpg.hp).toBeGreaterThan(hp0);
    expect(rpg.hp).toBeLessThan(max);
    for (let i = 0; i < 40; i++) rpg.update(0.1);
    expect(rpg.hp).toBeGreaterThanOrEqual(Math.min(max, hp0 + Math.floor(max * 0.35) - 1));
    for (let i = 0; i < 100; i++) rpg.update(0.1);
    expect(rpg.inventory.useTonic().ok).toBe(true);
    rpg.dev.give('gustberry');
    expect(rpg.inventory.use('gustberry').ok).toBe(true);
    rpg.dispose();
  });
});
