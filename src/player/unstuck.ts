/**
 * The unstuck watch (docs/SAVES.md): notices the hero stuck in the world and says why, so
 * the Player can put her back on open ground. Falling into the cloud sea is not here: the
 * cloud catch (Player.update, playerFell) already takes her to her shrine.
 *
 *   nan     position or velocity not finite                -> her shrine
 *   out     outside the world's bounds (not while flying a craft) -> last safe spot, else her shrine
 *   buried  her body deep in solid world (shins and chest, or inside a closed mesh) for 0.5 s
 *                                                            -> nearest open ground
 *   wedged  off the ground (or on ground too steep, pushing) and not moving for 0.6 s,
 *           outside any wind: a crease, a V-notch, a lip     -> nearest open ground
 */
import { Vector3 } from 'three';
import type { PlayerMode } from '../game/contracts';

export type StuckReason = 'nan' | 'out' | 'buried' | 'wedged';

/** What the watch reads each frame (the Player fills it in). */
export interface StuckProbe {
  pos: Vector3;
  vel: Vector3;
  mode: PlayerMode;
  grounded: boolean;
  /** Ground under her is too steep to stand on. */
  steep: boolean;
  /** Stick deflection 0..1 (0 when input is frozen). */
  push: number;
  /** On a moving deck, thrown by a gust, or held by the wind: where she goes is not hers to decide. */
  carried: boolean;
}

/** The world queries the watch needs (Physics satisfies it). */
export interface StuckWorld {
  readonly bounds: { half: number; top: number };
  /** Deep in solid world geometry (Physics.embedded). */
  embedded(feet: Vector3): boolean;
}

export const BURIED_SECONDS = 0.5;
export const WEDGED_SECONDS = 0.6;
/** Moving less than this (m) over the wedge window is not moving. */
const WEDGE_SLACK = 0.15;
const CHECK_EVERY = 0.1;

export class StuckWatch {
  private buriedT = 0;
  private wedgedT = 0;
  private checkT = 0;
  private readonly anchor = new Vector3();

  constructor(private world: StuckWorld) {}

  reset(): void {
    this.buriedT = 0;
    this.wedgedT = 0;
    this.checkT = 0;
    this.anchor.set(NaN, NaN, NaN);
  }

  update(dt: number, p: StuckProbe): StuckReason | null {
    const { pos, vel } = p;
    if (p.mode === 'cutscene') return null;
    if (!Number.isFinite(pos.x + pos.y + pos.z) || !Number.isFinite(vel.x + vel.y + vel.z)) return this.fire('nan');
    // dead: the respawn has her; flying a craft: the craft is the world's (she steps off into the cloud catch)
    if (p.mode === 'dead' || p.mode === 'vehicle') return null;
    const b = this.world.bounds;
    if (Math.abs(pos.x) > b.half || Math.abs(pos.z) > b.half || pos.y > b.top) return this.fire('out');
    if (p.mode !== 'foot' && p.mode !== 'mount') {
      this.reset();
      return null;
    }
    // buried: sampled every 0.1 s (two ball overlaps, else two vertical ray tests)
    this.checkT += dt;
    if (p.carried) {
      // a deck carries her (through whatever it passes), a gust throws her: theirs, not stuck
      this.buriedT = 0;
      this.checkT = 0;
    } else if (this.checkT >= CHECK_EVERY) {
      const step = this.checkT;
      this.checkT = 0;
      if (this.world.embedded(pos)) {
        this.buriedT += step;
        if (this.buriedT >= BURIED_SECONDS) return this.fire('buried');
      } else this.buriedT = 0;
    }
    // wedged: should be falling or walking, and is doing neither
    const held = !p.carried && (!p.grounded || (p.steep && p.push > 0.3));
    if (!held || !Number.isFinite(this.anchor.x) || pos.distanceTo(this.anchor) > WEDGE_SLACK) {
      this.anchor.copy(pos);
      this.wedgedT = 0;
      return null;
    }
    this.wedgedT += dt;
    if (this.wedgedT >= WEDGED_SECONDS) return this.fire('wedged');
    return null;
  }

  private fire(r: StuckReason): StuckReason {
    this.reset();
    return r;
  }
}
