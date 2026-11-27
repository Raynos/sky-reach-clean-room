/**
 * Adaptive quality governor. Watches real frame time and trades the 3D buffer
 * resolution (then, at the floor, a shadow / light-shaft / grass tier) for a
 * steady frame rate, and gives it back cautiously when there is headroom.
 *
 * Pure: feed `update()` the wall-clock seconds between frames; when it returns
 * a change, apply `scale` (a factor on the preset's buffer resolution) and
 * `tier` (see `tierQuality`).
 */
import type { Quality } from './engine';

export interface GovernorConfig {
  /** Seconds after start (load, shader compiles) during which nothing is judged. */
  warmup: number;
  /** Seconds ignored after a gap (tab hidden, debugger, long stall). */
  resumeWarmup: number;
  /** A frame interval longer than this is a gap, not a frame. */
  gap: number;
  /** A frame is a spike when longer than both this and `hitchFactor` x the smoothed frame time. */
  hitchMin: number;
  hitchFactor: number;
  /** Spikes are ignored until this many arrive in a row (then the game really is slow). */
  hitchRun: number;
  /** Smoothing time constant (s) of the frame-time average. */
  tau: number;
  /** Step down when the smoothed rate sits below this for `downAfter` seconds. */
  lowFps: number;
  downAfter: number;
  /** Step up when the smoothed rate holds at or above this for `upAfter` seconds. */
  highFps: number;
  upAfter: number;
  /** Ceiling for the up-wait as it doubles after failed climbs. */
  upAfterMax: number;
  /** A drop this soon (s) after a climb marks the climb as failed. */
  flapWindow: number;
  /** Seconds ignored after each change (the render targets are rebuilt; let it land). */
  settle: number;
  /** Resolution step and floor, as factors of the starting resolution. */
  scaleStep: number;
  minScale: number;
  /** Tiers below the resolution floor (see `tierQuality`). */
  maxTier: number;
}

export const GOVERNOR_DEFAULTS: GovernorConfig = {
  warmup: 5,
  resumeWarmup: 1.5,
  gap: 0.25,
  hitchMin: 0.05,
  hitchFactor: 2.5,
  hitchRun: 3,
  tau: 0.4,
  lowFps: 52,
  downAfter: 2,
  highFps: 58,
  upAfter: 6,
  upAfterMax: 120,
  flapWindow: 20,
  settle: 1.5,
  scaleStep: 0.1,
  minScale: 0.6,
  maxTier: 2,
};

export interface GovernorChange {
  dir: 'down' | 'up';
  scale: number;
  tier: number;
  /** Smoothed rate that triggered the change. */
  fps: number;
}

const round2 = (x: number) => Math.round(x * 100) / 100;

export class Governor {
  readonly cfg: GovernorConfig;
  enabled = true;
  /** Factor on the preset's 3D buffer resolution (1 = as the preset asks). */
  scale = 1;
  /** 0 = the preset; higher tiers give up shadow detail, light shafts, grass. */
  tier = 0;
  /** Current wait (s) of clear headroom before stepping up; doubles after failed climbs. */
  upWait: number;
  /** Smoothed frame time in seconds (0 until seeded). */
  private ema = 0;
  /** Seconds of frames still to ignore (warmup, resume, settle). */
  private hold: number;
  private spikes = 0;
  private slowT = 0;
  private fastT = 0;
  private sinceUp = Infinity;
  /** The last climb has not yet proven itself (no drop within `flapWindow`). */
  private probation = false;

  constructor(cfg: Partial<GovernorConfig> = {}) {
    this.cfg = { ...GOVERNOR_DEFAULTS, ...cfg };
    this.hold = this.cfg.warmup;
    this.upWait = this.cfg.upAfter;
  }

  /** Smoothed frames per second (0 before the first judged frame). */
  get fps(): number {
    return this.ema > 0 ? 1 / this.ema : 0;
  }

  /** Back to the preset, as if just loaded (e.g. the player picked a new quality). */
  reset(): void {
    this.scale = 1;
    this.tier = 0;
    this.upWait = this.cfg.upAfter;
    this.sinceUp = Infinity;
    this.probation = false;
    this.restart(this.cfg.warmup);
  }

  /** The page went away (hidden tab): forget the running average, ignore the first moments back. */
  pause(): void {
    this.restart(Math.max(this.hold, this.cfg.resumeWarmup));
  }

  private restart(hold: number): void {
    this.hold = hold;
    this.ema = 0;
    this.spikes = 0;
    this.slowT = 0;
    this.fastT = 0;
  }

  /** Feed one frame's wall-clock interval (seconds). Returns a change to apply, or null. */
  update(dt: number): GovernorChange | null {
    if (!this.enabled || !(dt > 0)) return null;
    const c = this.cfg;
    if (dt > c.gap) {
      this.pause();
      return null;
    }
    this.sinceUp += dt;
    if (this.probation && this.sinceUp > c.flapWindow) {
      // the last climb held: be a little quicker to try the next one
      this.probation = false;
      this.upWait = Math.max(c.upAfter, this.upWait / 2);
    }
    if (this.hold > 0) {
      this.hold -= dt;
      return null;
    }
    if (this.ema === 0) {
      this.ema = dt;
      return null;
    }
    // a lone spike (GC, a shader compile, a big upload) is not a slow game; a run of them is
    if (dt > Math.max(c.hitchMin, this.ema * c.hitchFactor)) {
      if (++this.spikes < c.hitchRun) return null;
    } else {
      this.spikes = 0;
    }
    this.ema += (dt - this.ema) * (1 - Math.exp(-dt / c.tau));
    const fps = 1 / this.ema;
    // slow time leaks away rather than resetting, so a flicker above the line does not hide a slow patch;
    // headroom must be unbroken
    this.slowT = fps < c.lowFps ? this.slowT + dt : Math.max(0, this.slowT - dt);
    this.fastT = fps >= c.highFps ? this.fastT + dt : 0;
    if (this.slowT >= c.downAfter) return this.step('down', fps);
    if (this.fastT >= this.upWait) return this.step('up', fps);
    return null;
  }

  private step(dir: 'down' | 'up', fps: number): GovernorChange | null {
    const c = this.cfg;
    let { scale, tier } = this;
    if (dir === 'down') {
      if (scale > c.minScale + 1e-6) scale = Math.max(c.minScale, round2(scale - c.scaleStep));
      else if (tier < c.maxTier) tier++;
      else {
        this.slowT = 0;
        return null;
      }
      // dropping right after a climb: that climb was a mistake, wait longer before the next
      if (this.probation && this.sinceUp <= c.flapWindow) this.upWait = Math.min(c.upAfterMax, this.upWait * 2);
      this.probation = false;
    } else {
      // give back in the reverse order it was taken
      if (tier > 0) tier--;
      else if (scale < 1 - 1e-6) scale = Math.min(1, round2(scale + c.scaleStep));
      else {
        this.fastT = 0;
        return null;
      }
      this.sinceUp = 0;
      this.probation = true;
    }
    this.scale = scale;
    this.tier = tier;
    this.slowT = 0;
    this.fastT = 0;
    this.spikes = 0;
    this.hold = c.settle;
    return { dir, scale, tier, fps };
  }
}

/**
 * The preset with a governor tier applied. Tier 1 halves the shadow map (to at
 * most 1024) and drops the light shafts; tier 2 also thins the grass to 60%.
 * Shadow range, MSAA and everything else stay as the preset has them.
 */
export function tierQuality(base: Quality, tier: number): Quality {
  if (tier <= 0) return base;
  return {
    ...base,
    shadowSize: Math.min(base.shadowSize, 1024),
    rays: false,
    grassDensity: tier >= 2 ? base.grassDensity * 0.6 : base.grassDensity,
  };
}
