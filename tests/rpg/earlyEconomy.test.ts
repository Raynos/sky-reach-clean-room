import { describe, expect, it } from 'vitest';
import { makeHarness, type Harness } from './helpers';

function reachKitewick(h: Harness, answer: 'reversal' | 'defeat'): void {
  h.rpg.dialog.open('oda');
  h.rpg.dialog.close();
  if (answer === 'reversal') h.bus.emit('questFlag', { flag: 'starter_ram_reversal' });
  else h.kill('goat', 'goat', 2, { spawnId: 'westgate_duel:ram' });
  h.bus.emit('locationReached', { id: 'kitewick' });
  h.rpg.dialog.open('maren');
  h.rpg.dialog.close();
}

describe('the first marks in Kitewick', () => {
  it.each([
    { answer: 'reversal', fitting: 'long_glide', price: 32 },
    { answer: 'defeat', fitting: 'quick_turn', price: 24 },
  ] as const)('pays for a first fitting after a ram $answer without spending windglass or the patch', ({ answer, fitting, price }) => {
    const h = makeHarness({ rng: () => 0.3 });
    const { rpg, bus } = h;
    try {
      expect(rpg.shop.view('tam')?.items).toEqual([]);
      expect(rpg.marks).toBe(25);
      reachKitewick(h, answer);
      expect(rpg.level).toBe(2);
      expect(rpg.marks).toBe(answer === 'reversal' ? 51 : 55);
      expect(h.events('marksChanged')).toContainEqual({ marks: 31, delta: 6 });
      bus.emit('questFlag', { flag: 'starter_ram_reversal' });
      expect(h.events('marksChanged').filter(e => (e as { delta: number }).delta === 6)).toHaveLength(1);

      const view = rpg.dialog.open('tam');
      expect(view?.lines.join(' ')).toContain('road pay');
      expect(view?.choices.map(c => c.id)).toEqual(expect.arrayContaining(['shop:tam', 'patch:courier']));
      expect(rpg.shop.view('tam')?.items.slice(0, 2)).toMatchObject([
        { id: 'service:fit_quick_turn', canAfford: true, locked: null },
        { id: 'service:fit_long_glide', canAfford: true, locked: null },
      ]);
      const purse = rpg.marks;
      expect(rpg.shop.buy('tam', `service:fit_${fitting}`).ok).toBe(true);
      expect(rpg.marks).toBe(purse - price);
      expect(rpg.boardFitting).toBe(fitting);
      const other = fitting === 'quick_turn' ? 'long_glide' : 'quick_turn';
      expect(rpg.shop.buy('tam', `service:fit_${other}`)).toEqual({ ok: false, reason: 'Not enough marks.' });
      expect(rpg.boardPatch).toBeNull();
      expect(rpg.unlocked('threaded_line')).toBe(false);
      expect(rpg.quests.currentStep(rpg.quests.progress('mq02')!)?.id).toBe('patch');
      rpg.dialog.choose('patch:courier');
      expect(rpg.boardPatch).toBe('courier');
      expect(rpg.quests.currentStep(rpg.quests.progress('mq02')!)?.id).toBe('glass');

      const crit = rpg.combatStats().critChance;
      if (answer === 'defeat') {
        expect(rpg.shop.sell('goat_horn', 1, 'ora').ok).toBe(true);
        expect(rpg.marks).toBe(purse - price + 3);
      }
      expect(rpg.shop.buy('ora', 'charm_acorn').ok).toBe(true);
      expect(rpg.combatStats().critChance).toBeCloseTo(crit + 0.03);
      expect(rpg.shop.buy('tam', 'service:fit_stock').ok).toBe(true);
      const afterStock = rpg.marks;
      expect(rpg.boardFitting).toBeNull();
      expect(rpg.shop.buy('tam', `service:fit_${fitting}`).ok).toBe(true);
      expect(rpg.marks).toBe(afterStock);
      rpg.save();
    } finally {
      rpg.dispose();
    }
    const { rpg: continued } = makeHarness({ storage: h.storage });
    try {
      const marks = continued.marks;
      continued.flagEvent('starter_ram_reversal');
      expect(continued.marks).toBe(marks);
      expect(continued.boardFitting).toBe(fitting);
      expect(continued.boardPatch).toBe('courier');
      expect(continued.unlocked('threaded_line')).toBe(false);
    } finally {
      continued.dispose();
    }
  });

  it('awards an equip-ready Pocket Bell for five distinct chimes without replacing the chosen charm', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      reachKitewick(h, 'reversal');
      const offer = rpg.dialog.open('ora');
      expect(offer?.lines.join(' ')).toContain('crooked posts');
      expect(rpg.shop.buy('ora', 'charm_acorn').ok).toBe(true);
      rpg.dialog.choose('accept:sq_chimes');
      for (let i = 1; i <= 4; i++) expect(rpg.collect('chime', `chime_${i}`)).toBe(true);
      expect(rpg.collect('chime', 'chime_4')).toBe(false);
      rpg.dialog.open('ora');
      expect(rpg.has('charm_pocket_bell')).toBe(false);
      rpg.collect('chime', 'chime_5');
      const marks = rpg.marks;
      rpg.dialog.open('ora');
      expect(rpg.quests.isComplete('sq_chimes')).toBe(true);
      expect(rpg.flag('ora_chimes_arranged')).toBe(1);
      expect(rpg.marks).toBe(marks + 40);
      expect(rpg.equipped.charm?.itemId).toBe('charm_acorn');
      const before = rpg.combatStats();
      expect(rpg.equip('charm_pocket_bell').ok).toBe(true);
      expect(rpg.combatStats().maxHp).toBe(before.maxHp + 16);
      expect(rpg.combatStats().staminaBonus).toBeCloseTo(before.staminaBonus + 0.12);
      expect(rpg.shop.buy('ora', 'charm_bell').ok).toBe(false);
      rpg.dialog.open('ora');
      expect(rpg.marks).toBe(marks + 40);
      expect(rpg.has('charm_pocket_bell', 2)).toBe(false);
    } finally {
      rpg.dispose();
    }
  });

  it('keeps a veteran’s original reward and offers the same Belfry Bell to eligible later players', () => {
    const old = makeHarness();
    old.rpg.dev.setLevel(7);
    old.rpg.core.state.quests.completed.push('sq_chimes');
    old.rpg.dev.give('charm_bell');
    old.rpg.save();
    const oldMaximum = old.rpg.combatStats().maxHp;
    old.rpg.dispose();
    const { rpg } = makeHarness({ storage: old.storage });
    try {
      expect(rpg.equipped.charm?.itemId).toBe('charm_bell');
      expect(rpg.combatStats().maxHp).toBe(oldMaximum);
      expect(rpg.has('charm_pocket_bell')).toBe(false);
      expect(rpg.shop.view('ora')?.items.find(e => e.id === 'charm_bell')?.locked).toBe('Already owned');
      rpg.unequip('charm');
      expect(rpg.shop.sell('charm_bell', 1, 'ora').ok).toBe(true);
      rpg.dev.addMarks(96 - rpg.marks);
      expect(rpg.shop.buy('ora', 'charm_bell').ok).toBe(true);
      expect(rpg.equipped.charm?.itemId).toBe('charm_bell');
      expect(rpg.shop.view('ora')?.items.find(e => e.id === 'charm_bell')?.locked).toBe('Sold out');
    } finally {
      rpg.dispose();
    }
  });

  it('gives a first-time balloon visitor a choice of useful stock at their actual budget', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      reachKitewick(h, 'reversal');
      expect(rpg.dialog.open('bartleby')?.choices.some(c => c.id === 'shop:balloon')).toBe(false);
      rpg.happenings.start('merchant_balloon');
      h.bus.emit('interacted', { id: 'merchant_balloon' });
      expect(rpg.dialog.open('bartleby')?.choices.some(c => c.id === 'shop:balloon')).toBe(true);
      const stock = rpg.shop.view('balloon')!.items;
      expect(stock.filter(e => e.canAfford && !e.locked).map(e => [e.id, e.price])).toEqual([
        ['gustberry', 8], ['tonic_minor', 12], ['tonic', 24], ['charm_basket_clasp', 28],
      ]);
      expect(stock.some(e => e.id === 'gale_weave')).toBe(false);
      const before = rpg.combatStats();
      expect(rpg.shop.buy('balloon', 'charm_basket_clasp', 2).ok).toBe(true);
      expect(rpg.marks).toBe(23);
      expect(rpg.has('charm_basket_clasp', 2)).toBe(false);
      expect(rpg.combatStats().defense).toBe(before.defense + 4);
      expect(rpg.combatStats().knockPower).toBeCloseTo(before.knockPower + 0.1);
      expect(rpg.shop.view('balloon')?.items.find(e => e.id === 'charm_basket_clasp')?.locked).toBe('Sold out');
      rpg.save();
    } finally {
      rpg.dispose();
    }
    const { rpg: continued } = makeHarness({ storage: h.storage });
    try {
      expect(continued.shop.view('balloon')?.open).toBe(false);
      continued.happenings.start('merchant_balloon');
      expect(continued.shop.buy('balloon', 'charm_basket_clasp').ok).toBe(false);
      expect(continued.shop.buy('balloon', 'gustberry').ok).toBe(true);
    } finally {
      continued.dispose();
    }
  });

  it('lets a level-two rider buy and drink Bartleby’s stronger tonic', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      reachKitewick(h, 'reversal');
      expect(rpg.level).toBe(2);
      rpg.happenings.start('merchant_balloon');
      rpg.takeDamage(rpg.maxHp * 0.85);
      const wounded = rpg.hp;
      expect(rpg.shop.buy('balloon', 'tonic').ok).toBe(true);
      expect(rpg.marks).toBe(27);
      expect(rpg.inventory.use('tonic').ok).toBe(true);
      for (let frame = 0; frame < 240; frame++) rpg.update(1 / 60);
      expect(rpg.inventory.count('tonic')).toBe(0);
      expect(rpg.hp - wounded).toBe(Math.floor(rpg.maxHp * 0.6));
    } finally {
      rpg.dispose();
    }
  });
});
