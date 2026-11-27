import { describe, expect, it } from 'vitest';
import { ITEMS } from '../../src/game/data/items';
import { levelPowerBonus } from '../../src/game/rpg/progression';
import {
  clampMapView, compareStats, mapFit, placeName, pointInPoly, tierGroup, zoomMapAt, type MapViewState,
} from '../../src/hud/menus';

describe('compareStats', () => {
  it('shows a weapon against the equipped one with signed deltas', () => {
    const cand = ITEMS.fan_gale;
    const cur = ITEMS.fan_reed;
    const rows = compareStats(cand, cur, 3);
    const power = rows.find((r) => r.key === 'power')!;
    expect(power.delta).toBeCloseTo(cand.stats.power! - cur.stats.power!, 5);
    expect(power.delta).toBeGreaterThan(0);
    expect(power.deltaText.startsWith('+')).toBe(true);
    // displayed power is what the player wields: weapon + level bonus
    expect(Number(power.value)).toBeCloseTo(cand.stats.power! + levelPowerBonus(3), 0);
    const knock = rows.find((r) => r.key === 'knock')!;
    expect(knock.delta).toBeCloseTo(0.05, 5);
  });

  it('lists stats the current item has and the candidate lacks as losses', () => {
    const rows = compareStats(ITEMS.charm_acorn, ITEMS.charm_lantern, 5);
    const hp = rows.find((r) => r.key === 'maxHp')!;
    expect(hp.value).toBe('—');
    expect(hp.delta).toBe(-30);
    expect(hp.deltaText.startsWith('−')).toBe(true);
    const crit = rows.find((r) => r.key === 'crit')!;
    expect(crit.delta).toBeCloseTo(0.03, 5);
  });

  it('shows no deltas when there is nothing to compare', () => {
    const rows = compareStats(ITEMS.board_swift, null, 5);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.delta).toBe(0);
      expect(r.deltaText).toBe('');
    }
    expect(rows.map((r) => r.key)).toEqual(['boardSpeed', 'boosts']);
  });

  it('labels charm speed as move speed and weapon speed as attack speed', () => {
    expect(compareStats(ITEMS.charm_gloomdust, null, 7).find((r) => r.key === 'speed')!.label).toBe('Move speed');
    expect(compareStats(ITEMS.fan_mossleaf, null, 7).find((r) => r.key === 'speed')!.label).toBe('Attack speed');
  });
});

describe('map view maths', () => {
  it('fits the whole zone and clamps zoom', () => {
    const v: MapViewState = { cx: 0, cz: 0, s: 0.001 };
    clampMapView(v, 400, 700);
    expect(v.s).toBeCloseTo(mapFit(400, 700));
    expect(v.s * 530).toBeCloseTo(400);
    v.s = 999;
    clampMapView(v, 400, 700);
    expect(v.s).toBeCloseTo(mapFit(400, 700) * 6);
  });

  it('keeps the view over the zone', () => {
    const v: MapViewState = { cx: 900, cz: -900, s: mapFit(400, 400) * 4 };
    clampMapView(v, 400, 400);
    const half = 400 / (2 * v.s);
    expect(v.cx + half).toBeLessThanOrEqual(265 + 1e-6);
    expect(v.cz - half).toBeGreaterThanOrEqual(-265 - 1e-6);
    // fully zoomed out: centred
    const w: MapViewState = { cx: 100, cz: 100, s: mapFit(400, 400) };
    clampMapView(w, 400, 400);
    expect(w.cx).toBe(0);
    expect(w.cz).toBe(0);
  });

  it('zooms about the pointer', () => {
    const v: MapViewState = { cx: 0, cz: 0, s: mapFit(500, 500) * 2 };
    const px = 320;
    const py = 180;
    const wx = v.cx + (px - 250) / v.s;
    const wz = v.cz + (py - 250) / v.s;
    zoomMapAt(v, 500, 500, px, py, 1.5);
    expect(v.cx + (px - 250) / v.s).toBeCloseTo(wx, 6);
    expect(v.cz + (py - 250) / v.s).toBeCloseTo(wz, 6);
  });

  it('hit-tests island outlines', () => {
    const sq = [-10, -10, 10, -10, 10, 10, -10, 10];
    expect(pointInPoly(sq, 0, 0)).toBe(true);
    expect(pointInPoly(sq, 11, 0)).toBe(false);
    expect(pointInPoly(sq, 0, -10.5)).toBe(false);
  });

  it('groups tiers and names places', () => {
    expect(tierGroup('crown')).toBe('high');
    expect(tierGroup('low')).toBe('low');
    expect(tierGroup('road')).toBe('road');
    expect(placeName('kitewick')).toBe('Kitewick');
    expect(placeName('kitewick_square')).toBe('Kitewick Square');
    expect(placeName('some_new_place')).toBe('Some New Place');
  });
});
