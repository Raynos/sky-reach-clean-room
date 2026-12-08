/**
 * The unstuck watch (docs/SAVES.md): notices the hero stuck in the world and says why, so
 * the Player can put her back on open ground. Falling into the cloud sea is not here: the
 * cloud catch (Player.update, playerFell) already takes her to her shrine.
 *
 *   nan     position or velocity not finite                -> her shrine
 *   out     outside the world's bounds (not while flying a craft) -> last safe spot, else her shrine
 *   buried  her body deep in solid world (shins and chest, inside a closed mesh, or her feet
 *           under the land) for 0.5 s; carried there by a deck or the wind, for 1 s
 *                                                            -> nearest open ground she can reach
 *   sunk    her feet in solid world, the chest maybe not (a step grown round her feet), not
 *           moving for 0.5 s; carried there, for 1 s       -> nearest open ground she can reach
 *   wedged  off the ground (or on ground too steep, pushing) and not moving for 0.6 s,
 *           outside any wind: a crease, a V-notch, a lip     -> nearest open ground she can reach
 *   trapped the no-progress watch (src/core/unstuck-shared.ts, run by the Player): pushed going
 *           nowhere in a trap no geometric test sees        -> nearest open ground a step away
 *
 * A gust's arc is not watched: the arc owns her, and its end goes through open ground (settle).
 */
import { Vector3 } from 'three';
import type { PlayerMode } from '../game/contracts';

export type StuckReason = 'nan' | 'out' | 'buried' | 'sunk' | 'wedged' | 'trapped';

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
  /** On a moving deck, or held by the wind: where she goes is not hers to decide. */
  carried: boolean;
  /** Thrown along a gust's arc: the arc owns her (its end is checked). */
  thrown?: boolean;
}

/** The world queries the watch needs (Physics satisfies it). */
export interface StuckWorld {
  readonly bounds: { half: number; top: number };
  /** Deep in solid world geometry (Physics.embedded). */
  embedded(feet: Vector3): boolean;
  /** The feet ball in solid world (Physics.feetSunk). */
  feetSunk(feet: Vector3): boolean;
}

export const BURIED_SECONDS = 0.5;
/** Carried into rock (a deck passes through it, or stops in it): about a second, then she is set free. */
export const CARRIED_SECONDS = 1.0;
export const WEDGED_SECONDS = 0.6;
/** Moving less than this (m) over the wedge window is not moving. */
const WEDGE_SLACK = 0.15;
/** Moving less than this (m) is still (feet sunk). */
const STILL_SLACK = 0.05;
const CHECK_EVERY = 0.1;

export class StuckWatch {
  private buriedT = 0;
  private sunkT = 0;
  private wedgedT = 0;
  private checkT = 0;
  private stillT = 0;
  private readonly anchor = new Vector3();
  private readonly stillAt = new Vector3(NaN, NaN, NaN);

  constructor(private world: StuckWorld) {}

  reset(): void {
    this.buriedT = 0;
    this.sunkT = 0;
    this.wedgedT = 0;
    this.checkT = 0;
    this.stillT = 0;
    this.anchor.set(NaN, NaN, NaN);
    this.stillAt.set(NaN, NaN, NaN);
  }

  /** In a solid now (buried or the feet sunk, counting): this spot is neither kept as safe nor saved. */
  get counting(): boolean {
    return this.buriedT > 0 || this.sunkT > 0;
  }

  update(dt: number, p: StuckProbe): StuckReason | null {
    const { pos, vel } = p;
    if (p.mode === 'cutscene') return null;
    if (!Number.isFinite(pos.x + pos.y + pos.z) || !Number.isFinite(vel.x + vel.y + vel.z)) return this.fire('nan');
    // dead: the respawn has her; flying a craft: the craft is the world's (she steps off into the cloud catch)
    if (p.mode === 'dead' || p.mode === 'vehicle') return null;
    const b = this.world.bounds;
    if (Math.abs(pos.x) > b.half || Math.abs(pos.z) > b.half || pos.y > b.top) return this.fire('out');
    // a body of her own (on foot, on the board, diving): a gust's arc owns her, nothing else does
    if (p.thrown || (p.mode !== 'foot' && p.mode !== 'mount' && p.mode !== 'board' && p.mode !== 'dive')) {
      this.reset();
      return null;
    }
    // still: within STILL_SLACK of where she was (a deck carrying her moves her: never still)
    if (!Number.isFinite(this.stillAt.x) || pos.distanceTo(this.stillAt) > STILL_SLACK) {
      this.stillAt.copy(pos);
      this.stillT = 0;
    } else this.stillT += dt;
    // buried and feet sunk: sampled every 0.1 s. Carried (a deck, the wind) counts too, a little longer:
    // a deck can carry her through rock or stop in it (Old Mossback by Kite Camp), and nothing else frees her
    this.checkT += dt;
    if (this.checkT >= CHECK_EVERY) {
      const step = this.checkT;
      this.checkT = 0;
      const wait = p.carried ? CARRIED_SECONDS : BURIED_SECONDS;
      if (this.world.embedded(pos)) {
        this.buriedT += step;
        if (this.buriedT >= wait) return this.fire('buried');
      } else this.buriedT = 0;
      if (this.world.feetSunk(pos)) {
        this.sunkT += step;
        if (this.sunkT >= wait && (p.carried || this.stillT >= BURIED_SECONDS)) return this.fire('sunk');
      } else this.sunkT = 0;
    }
    if (p.mode !== 'foot' && p.mode !== 'mount') {
      this.wedgedT = 0;
      this.anchor.set(NaN, NaN, NaN);
      return null;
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
