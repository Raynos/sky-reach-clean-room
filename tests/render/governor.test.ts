import { describe, expect, it } from 'vitest';
import { GOVERNOR_DEFAULTS, Governor, tierQuality, type GovernorChange } from '../../src/render/governor';
import { QUALITY } from '../../src/render/engine';

interface Timed extends GovernorChange {
  t: number;
}

/**
 * Feed `seconds` of frames. `frame(gov, t)` returns the next frame interval in
 * seconds, so the load can depend on the governor's current level.
 */
function run(gov: Governor, seconds: number, frame: (g: Governor, t: number) => number, t0 = 0): { changes: Timed[]; t: number } {
  const changes: Timed[] = [];
  let t = t0;
  while (t < t0 + seconds) {
    const dt = frame(gov, t);
    t += dt;
    const ch = gov.update(dt);
    if (ch) changes.push({ ...ch, t });
  }
  return { changes, t };
}

const at = (fps: number) => () => 1 / fps;
/** A game that costs `ms` per frame at full resolution, scaling with pixel count, on a 60 Hz display. */
function gpuBound(msAtFull: number, tierSaving = 0.12) {
  return (g: Governor) => {
    const ms = msAtFull * (0.25 + 0.75 * g.scale * g.scale) * (1 - tierSaving * g.tier);
    const vsync = 1000 / 60;
    return (Math.ceil(ms / vsync - 1e-9) * vsync) / 1000;
  };
}

describe('governor', () => {
  it('does nothing during the warmup, however slow', () => {
    const g = new Governor();
    const { changes } = run(g, GOVERNOR_DEFAULTS.warmup - 0.1, at(20));
    expect(changes).toEqual([]);
    expect(g.scale).toBe(1);
  });

  it('steps down only after the rate has sat below 52 for a couple of seconds', () => {
    const g = new Governor({ warmup: 0 });
    // 45 fps: not yet at 1.5 s
    expect(run(g, 1.5, at(45)).changes).toEqual([]);
    const { changes } = run(g, 1.5, at(45), 1.5);
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ dir: 'down', scale: 0.9, tier: 0 });
  });

  it('leaves a game holding 55 fps alone (between the thresholds)', () => {
    const g = new Governor({ warmup: 0 });
    expect(run(g, 120, at(55)).changes).toEqual([]);
    expect(g.scale).toBe(1);
  });

  it('ignores single hitches and tab-hidden gaps', () => {
    const g = new Governor({ warmup: 0 });
    // 60 fps with a 120 ms hitch every second and a 5 s gap every 20 s
    let n = 0;
    const { changes } = run(g, 120, (_g, t) => {
      n++;
      if (n % 400 === 0) return 5;
      if (Math.floor(t) !== Math.floor(t + 1 / 60)) return 0.12;
      return 1 / 60;
    });
    expect(changes).toEqual([]);
  });

  it('a run of slow frames is not a hitch', () => {
    const g = new Governor({ warmup: 0 });
    run(g, 2, at(60));
    // falls off a cliff from 60 to 15 fps
    const { changes } = run(g, 3, at(15), 2);
    expect(changes.length).toBeGreaterThan(0);
    expect(changes[0].dir).toBe('down');
  });

  it('walks resolution down to the 0.6 floor, then the tiers, and no further', () => {
    const g = new Governor({ warmup: 0 });
    const { changes } = run(g, 120, at(30));
    expect(changes.map((c) => [c.scale, c.tier])).toEqual([
      [0.9, 0],
      [0.8, 0],
      [0.7, 0],
      [0.6, 0],
      [0.6, 1],
      [0.6, 2],
    ]);
    expect(g.scale).toBeGreaterThanOrEqual(0.6);
    // successive steps are spaced by settle + downAfter
    for (let i = 1; i < changes.length; i++) expect(changes[i].t - changes[i - 1].t).toBeGreaterThan(3);
  });

  it('steps back up only after several seconds of clear headroom, tiers first', () => {
    const g = new Governor({ warmup: 0 });
    run(g, 60, at(30));
    expect([g.scale, g.tier]).toEqual([0.6, 2]);
    // brief headroom is not enough
    expect(run(g, 4, at(60), 60).changes).toEqual([]);
    const { changes } = run(g, 120, at(60), 64);
    expect(changes[0]).toMatchObject({ dir: 'up', scale: 0.6, tier: 1 });
    expect(changes[1]).toMatchObject({ dir: 'up', scale: 0.6, tier: 0 });
    expect(changes[2]).toMatchObject({ dir: 'up', scale: 0.7, tier: 0 });
    expect([g.scale, g.tier]).toEqual([1, 0]);
    for (let i = 1; i < changes.length; i++) expect(changes[i].t - changes[i - 1].t).toBeGreaterThanOrEqual(GOVERNOR_DEFAULTS.upAfter);
  });

  it('headroom broken by a dip starts the wait over', () => {
    const g = new Governor({ warmup: 0 });
    run(g, 10, at(30));
    const before = g.scale;
    // 5 s at 60, a second at 50, 5 s at 60: never 6 unbroken seconds
    const { changes } = run(g, 11, (_g, t) => (t >= 15 && t < 16 ? 1 / 50 : 1 / 60), 10);
    expect(changes).toEqual([]);
    expect(g.scale).toBe(before);
  });

  it('settles instead of oscillating when the full level is just too heavy (60 Hz vsync)', () => {
    const g = new Governor({ warmup: 0 });
    // 18 ms of work at full resolution: misses vsync until the scale comes down
    const { changes } = run(g, 600, gpuBound(18));
    const downs = changes.filter((c) => c.dir === 'down');
    const ups = changes.filter((c) => c.dir === 'up');
    expect(downs.length).toBeGreaterThan(0);
    // each failed climb doubles the wait (to 2 min), so ten minutes holds only a handful of retries
    expect(ups.length).toBeLessThanOrEqual(8);
    expect(g.upWait).toBeGreaterThan(GOVERNOR_DEFAULTS.upAfter);
    // and it never thrashes: no two changes within 3 s of each other
    for (let i = 1; i < changes.length; i++) expect(changes[i].t - changes[i - 1].t).toBeGreaterThan(3);
    // most of the time it sits at a level that makes 60
    expect(g.scale).toBeLessThan(1);
  });

  it('a successful climb shortens the wait again', () => {
    const g = new Governor({ warmup: 0 });
    let heavy = true;
    run(g, 300, (gg) => (heavy ? gpuBound(18)(gg) : 1 / 60));
    const grown = g.upWait;
    expect(grown).toBeGreaterThan(GOVERNOR_DEFAULTS.upAfter);
    heavy = false;
    run(g, 600, () => 1 / 60, 300);
    expect(g.scale).toBe(1);
    expect(g.upWait).toBeLessThan(grown);
  });

  it('pause() forgets the running average and waits before judging again', () => {
    const g = new Governor({ warmup: 0 });
    run(g, 1.8, at(40));
    g.pause();
    expect(run(g, GOVERNOR_DEFAULTS.resumeWarmup - 0.1, at(40), 1.8).changes).toEqual([]);
  });

  it('reset() returns to the preset', () => {
    const g = new Governor({ warmup: 3 });
    run(g, 60, at(30));
    g.reset();
    expect([g.scale, g.tier]).toEqual([1, 0]);
    expect(run(g, 2.9, at(30)).changes).toEqual([]);
  });

  it('disabled means no changes', () => {
    const g = new Governor({ warmup: 0 });
    g.enabled = false;
    expect(run(g, 30, at(20)).changes).toEqual([]);
  });
});

describe('tierQuality', () => {
  it('tier 0 is the preset itself', () => {
    expect(tierQuality(QUALITY.mid, 0)).toBe(QUALITY.mid);
  });
  it('tier 1 halves the shadow map and drops the shafts, keeps range and msaa', () => {
    const q = tierQuality(QUALITY.mid, 1);
    expect(q).toMatchObject({ shadowSize: 1024, rays: false, shadowRange: QUALITY.mid.shadowRange, msaa: QUALITY.mid.msaa, grassDensity: QUALITY.mid.grassDensity });
    expect(tierQuality(QUALITY.low, 1).shadowSize).toBe(1024);
  });
  it('tier 2 also thins the grass', () => {
    expect(tierQuality(QUALITY.high, 2).grassDensity).toBeCloseTo(0.6);
  });
});
