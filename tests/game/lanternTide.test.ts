import { describe, expect, it } from 'vitest';
import { LanternTide, LANTERN_TIDE_COSMETIC, LANTERN_TIDE_DURATION } from '../../src/game/lanternTide';
import { makeHarness } from '../rpg/helpers';

const SHRINES = ['westgate', 'kitewick', 'fisher', 'belfry', 'anchorhold', 'ember', 'gale', 'echo']
  .map(id => `windshrine_${id}`);

describe('Lantern Tide', () => {
  it('keeps a 12-minute rhythm from its first eclipse and fades at the authored times', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      const tide = new LanternTide(rpg, SHRINES);
      h.log.length = 0;
      rpg.core.dirty = false;
      expect([tide.cycle, tide.elapsed, tide.night]).toEqual([0, -1, 0]);
      tide.tick(269);
      expect(tide.active).toBe(false);
      tide.tick(1);
      expect([tide.cycle, tide.elapsed, tide.night]).toEqual([1, 0, 0]);
      tide.tick(10);
      expect(tide.night).toBeCloseTo(0.5);
      tide.tick(10);
      expect(tide.night).toBe(1);
      tide.tick(118);
      expect(tide.night).toBe(1);
      tide.tick(13);
      expect(tide.night).toBeCloseTo(0.5);
      tide.tick(13);
      expect([tide.cycle, tide.elapsed, tide.night]).toEqual([1, -1, 0]);
      tide.tick(555);
      expect(tide.active).toBe(false);
      tide.tick(1);
      expect([tide.cycle, tide.elapsed]).toEqual([2, 0]);
      expect(rpg.core.dirty).toBe(false);
      expect(h.events('flagChanged')).toEqual([]);
      expect(h.events('toast')).toEqual([]);
      expect(h.events('marksChanged')).toEqual([]);
    } finally {
      rpg.dispose();
    }
  });

  it('rings a new eclipse at a real shrine and brings the next natural tide forward with it', () => {
    const { rpg } = makeHarness();
    try {
      const tide = new LanternTide(rpg, [...SHRINES, SHRINES[0]]);
      tide.tick(35.7);
      expect(tide.kindle('westgate')).toBe(false);
      expect(tide.active).toBe(false);
      expect(tide.kindle(SHRINES[0])).toBe(true);
      expect([tide.cycle, tide.elapsed, tide.count]).toEqual([1, 0, 1]);
      expect(tide.lit(SHRINES[0])).toBe(true);
      expect(tide.canKindle(SHRINES[0])).toBe(false);
      expect(tide.kindle(SHRINES[0])).toBe(false);
      tide.tick(20);
      tide.summon();
      expect(tide.elapsed).toBeCloseTo(20);
      expect(tide.count).toBe(1);
      tide.tick(699.95);
      expect(tide.active).toBe(false);
      expect(tide.everLit(SHRINES[0])).toBe(true);
      tide.tick(0.1);
      expect(tide.cycle).toBe(2);
      expect(tide.elapsed).toBeCloseTo(0.05);
      expect(tide.count).toBe(0);
      expect(tide.lit(SHRINES[0])).toBe(false);
      expect(tide.canKindle(SHRINES[0])).toBe(true);
    } finally {
      rpg.dispose();
    }
  });

  it('pays one cosmetic goal, caps first visits and rewards another real set once per tide', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      const initial = rpg.marks;
      const tide = new LanternTide(rpg, SHRINES);
      h.log.length = 0;
      tide.summon();
      expect(tide.count).toBe(0);
      expect(rpg.marks).toBe(initial);
      for (const shrine of SHRINES) {
        expect(tide.kindle(shrine)).toBe(true);
        expect(tide.kindle(shrine)).toBe(false);
      }
      expect(rpg.marks - initial).toBe(35 + 6 * 2);
      expect(rpg.flag(LANTERN_TIDE_COSMETIC)).toBe(1);
      expect(tide.best).toBe(SHRINES.length);
      expect(tide.count).toBe(SHRINES.length);
      tide.tick(LANTERN_TIDE_DURATION);
      expect(tide.count).toBe(0);
      expect(tide.active).toBe(false);
      expect(tide.kindle(SHRINES[1])).toBe(true);
      expect(tide.cycle).toBe(2);
      for (const shrine of [SHRINES[2], SHRINES[5], SHRINES[4]]) expect(tide.kindle(shrine)).toBe(true);
      expect(tide.count).toBe(4);
      expect(tide.best).toBe(SHRINES.length);
      expect(rpg.marks - initial).toBe(35 + 6 * 2 + 8);
      expect(h.events('flagChanged')).toEqual([{ flag: LANTERN_TIDE_COSMETIC, value: 1 }]);
    } finally {
      rpg.dispose();
    }
  });

  it('restores the same manual tide, shrine credits and one-time rewards through real saves', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      const tide = new LanternTide(rpg, SHRINES);
      tide.tick(34.9);
      expect(tide.kindle(SHRINES[0])).toBe(true);
      rpg.save();
      expect(rpg.load()).toBe(true);
      expect([tide.cycle, tide.elapsed, tide.count]).toEqual([1, 0, 1]);
      expect(tide.kindle(SHRINES[0])).toBe(false);
      tide.tick(62.8);
      expect(tide.kindle(SHRINES[1])).toBe(true);
      expect(tide.kindle(SHRINES[2])).toBe(true);
      const marks = rpg.marks;
      rpg.save();
      expect(rpg.load()).toBe(true);
      expect(tide.elapsed).toBeLessThanOrEqual(62.8);
      expect(tide.elapsed).toBeGreaterThan(59.8);
      expect(tide.cycle).toBe(1);
      expect(tide.count).toBe(3);
      expect(tide.best).toBe(3);
      expect(rpg.flag(LANTERN_TIDE_COSMETIC)).toBe(1);
      expect(tide.kindle(SHRINES[2])).toBe(false);
      expect(rpg.marks).toBe(marks);
      const fewerStations = new LanternTide(rpg, SHRINES.slice(1));
      expect(fewerStations.count).toBe(2);
      expect(fewerStations.kindle(SHRINES[3])).toBe(true);
      expect(rpg.marks - marks).toBe(2);

      rpg.reset(false);
      expect([tide.cycle, tide.elapsed, tide.count, tide.best]).toEqual([0, -1, 0, 0]);
      expect(tide.everLit(SHRINES[0])).toBe(false);
      expect(rpg.flag(LANTERN_TIDE_COSMETIC)).toBe(0);
    } finally {
      rpg.dispose();
    }
  });

  it('keeps the correct side of the onset and end boundaries through Continue', () => {
    const { rpg } = makeHarness();
    try {
      const tide = new LanternTide(rpg, SHRINES);
      tide.tick(269.99);
      rpg.save();
      expect(rpg.load()).toBe(true);
      expect(tide.active).toBe(false);
      tide.tick(3);
      expect(tide.active).toBe(true);
      expect(tide.kindle(SHRINES[0])).toBe(true);
      tide.tick(163.99);
      rpg.save();
      expect(rpg.load()).toBe(true);
      expect(tide.active).toBe(true);
      expect(tide.kindle(SHRINES[0])).toBe(false);
      tide.tick(3);
      rpg.save();
      expect(rpg.load()).toBe(true);
      expect(tide.active).toBe(false);
      expect(tide.count).toBe(0);
      expect(tide.everLit(SHRINES[0])).toBe(true);
    } finally {
      rpg.dispose();
    }
  });

  it('freezes a comparison without lending it any rewards or changing the live clock', () => {
    const { rpg } = makeHarness();
    try {
      const tide = new LanternTide(rpg, SHRINES);
      tide.summon();
      tide.kindle(SHRINES[0]);
      tide.tick(42);
      const flags = { ...rpg.flags };
      const marks = rpg.marks;
      rpg.core.dirty = false;
      tide.preview(151);
      expect([tide.elapsed, tide.count]).toEqual([151, 1]);
      expect(tide.night).toBeCloseTo(0.5);
      tide.tick(2000);
      tide.summon();
      expect(tide.canKindle(SHRINES[1])).toBe(false);
      expect(tide.kindle(SHRINES[1])).toBe(false);
      tide.preview(-5);
      expect([tide.elapsed, tide.count]).toEqual([-1, 0]);
      expect(tide.lit(SHRINES[0])).toBe(false);
      expect(tide.everLit(SHRINES[0])).toBe(true);
      tide.preview(null);
      expect([tide.elapsed, tide.count]).toEqual([42, 1]);
      expect(tide.lit(SHRINES[0])).toBe(true);
      expect(rpg.flags).toEqual(flags);
      expect(rpg.marks).toBe(marks);
      expect(rpg.core.dirty).toBe(false);
    } finally {
      rpg.dispose();
    }
  });

  it('ignores invalid frame times and skips long gaps without crediting missed eclipses', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      const tide = new LanternTide(rpg, SHRINES);
      h.log.length = 0;
      const flags = { ...rpg.flags };
      for (const dt of [0, -90, NaN, Infinity]) tide.tick(dt);
      expect([tide.cycle, tide.elapsed]).toEqual([0, -1]);
      expect(rpg.flags).toEqual(flags);
      tide.tick(270 + 66 * 720 + 18);
      expect([tide.cycle, tide.elapsed, tide.count, tide.best]).toEqual([67, 18, 0, 0]);
      expect(h.events('marksChanged')).toEqual([]);
      expect(h.events('toast')).toEqual([]);
      expect(rpg.flag(LANTERN_TIDE_COSMETIC)).toBe(0);
    } finally {
      rpg.dispose();
    }
  });
});

it('lets Fenn recognize the blue lamp and later the braid without losing the forest job', () => {
  const {rpg}=makeHarness();
  try {
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.setLevel(5);
    const tide=new LanternTide(rpg,SHRINES);
    for (const shrine of SHRINES.slice(0,3)) tide.kindle(shrine);
    const first=rpg.dialog.open('fenn')!;
    expect(first.lines.join(' ')).toContain('blue one');
    expect(first.choices.map(c=>c.id)).toContain('offer:sq_lanterns');
    rpg.dialog.close();
    expect(rpg.dialog.open('fenn')!.choices.map(c=>c.id)).toContain('accept:sq_lanterns');
    rpg.dialog.close();
    rpg.core.setFlag('lantern_tide_wishes',3);
    expect(rpg.dialog.open('fenn')!.lines.join(' ')).toContain('gold braid');
    const offer=rpg.dialog.choose('offer:sq_lanterns')!;
    expect(offer.choices.map(c=>c.id)).toContain('accept:sq_lanterns');
    rpg.dialog.choose('accept:sq_lanterns');
    expect(rpg.quests.isActive('sq_lanterns')).toBe(true);
  } finally {
    rpg.dispose();
  }
});
