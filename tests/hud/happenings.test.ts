import { describe, expect, it } from 'vitest';
import { HAPPENINGS } from '../../src/game/data/quests';
import { clock, hapTitle, isHapOverToast, resultLine, tierPips, urgentFirst } from '../../src/hud/hapView';
import { makeHarness } from '../rpg/helpers';

/** A one-line toast on a 402 px phone holds about this many characters. */
const TOAST_FITS = 34;

describe('happening clock', () => {
  it('reads m:ss and never goes negative', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(9)).toBe('0:09');
    expect(clock(60)).toBe('1:00');
    expect(clock(65)).toBe('1:05');
    expect(clock(180)).toBe('3:00');
    expect(clock(-4)).toBe('0:00');
    // part seconds round up, like the rpg layer's whole seconds
    expect(clock(59.2)).toBe('1:00');
  });
});

describe('happening tiers and order', () => {
  const tiers = HAPPENINGS.kite_raid.tiers;

  it('lights the reached tiers and marks the next one', () => {
    expect(tierPips(tiers, -1).map((p) => [p.name, p.on, p.next])).toEqual([
      ['Bronze', false, true], ['Silver', false, false], ['Gold', false, false],
    ]);
    expect(tierPips(tiers, 1).map((p) => [p.on, p.next])).toEqual([[true, false], [true, false], [false, true]]);
    expect(tierPips(tiers, 2).every((p) => p.on && !p.next)).toBe(true);
  });

  it('puts the most urgent first without touching the input', () => {
    const list = [
      { id: 'merchant_balloon', have: 1, need: 1, timeLeft: 20 },
      { id: 'kite_raid', have: 3, need: 12, timeLeft: 80 },
      { id: 'starfall', have: 0, need: 8, timeLeft: 45 },
      { id: 'mossback_song', have: 0, need: 1, timeLeft: 45 },
    ];
    const copy = list.map((v) => ({ ...v }));
    expect(urgentFirst(list).map((v) => v.id)).toEqual(['mossback_song', 'starfall', 'kite_raid', 'merchant_balloon']);
    expect(list).toEqual(copy);
  });

  it('writes a short result line', () => {
    expect(hapTitle('Kite Raid!')).toBe('Kite Raid');
    expect(resultLine('Kite Raid!', 'Silver')).toBe('Kite Raid — Silver');
    expect(resultLine('Starfall', null)).toBe('Starfall — over');
    for (const d of Object.values(HAPPENINGS)) {
      for (const t of d.tiers) expect(resultLine(d.title, t.name).length, d.id).toBeLessThanOrEqual(TOAST_FITS);
    }
  });
});

describe('happening toasts from the rpg layer', () => {
  const toasts = (h: ReturnType<typeof makeHarness>) => h.events('toast').map((t) => (t as { text: string }).text);

  it('starting says nothing as a toast (the HUD banner carries the description)', () => {
    const h = makeHarness();
    const before = toasts(h).length; // a new game opens with its first quest's toast
    for (const id of Object.keys(HAPPENINGS)) expect(h.rpg.happenings.start(id)).toBe(true);
    expect(toasts(h).slice(before)).toEqual([]);
    expect(h.events('happeningStarted')).toHaveLength(Object.keys(HAPPENINGS).length);
    h.rpg.dispose();
  });

  it('a tier reached is one short line; the final tier that ends it leaves the line to the result', () => {
    const h = makeHarness();
    h.rpg.happenings.start('starfall');
    const need = HAPPENINGS.starfall.tiers[2].at;
    for (let i = 0; i < need; i++) h.bus.emit('questFlag', { flag: 'starfall_glass' });
    const tierLines = toasts(h).filter((t) => t.startsWith('Starfall:'));
    expect(tierLines).toEqual(['Starfall: Bronze!', 'Starfall: Silver!']);
    for (const t of tierLines) expect(t.length).toBeLessThanOrEqual(TOAST_FITS);
    // the rpg layer's own end toast is the one the HUD swaps for its result line
    expect(h.events('happeningEnded')).toEqual([{ id: 'starfall', success: true, tier: 2 }]);
    const over = toasts(h).filter(isHapOverToast);
    expect(over).toHaveLength(1);
    expect(tierLines.some(isHapOverToast)).toBe(false);
    h.rpg.dispose();
  });

  it('every tier line fits one phone line', () => {
    for (const d of Object.values(HAPPENINGS)) {
      for (const t of d.tiers) expect(`${hapTitle(d.title)}: ${t.name}!`.length, d.id).toBeLessThanOrEqual(TOAST_FITS);
    }
  });
});
