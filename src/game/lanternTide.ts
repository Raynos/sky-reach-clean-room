import { smoothstep } from '../util/noise';
import type { Rpg } from './rpg';
import type { RpgState } from './rpg/state';

export const LANTERN_TIDE_COSMETIC = 'lantern_tide_completed';
export const LANTERN_TIDE_DURATION = 164;
export const LANTERN_TIDE_GOAL = 3;

const FIRST_TIDE = 270;
const PERIOD = 720;
const CLOCK_RESOLUTION = 3;
const FADE_IN_END = 20;
const FADE_OUT_START = 138;
const MAX_CLOCK = Number.MAX_SAFE_INTEGER / 2;
const FIRST_GOAL_MARKS = 35;
const REPEAT_GOAL_MARKS = 8;
const FIRST_STATION_MARKS = 2;
const PAID_STATIONS_LIMIT = 6;

const CLOCK_FLAG = 'lantern_tide_clock';
const ORIGIN_FLAG = 'lantern_tide_origin';
const CYCLE_FLAG = 'lantern_tide_origin_cycle';
const BEST_FLAG = 'lantern_tide_best';
const GOAL_CYCLE_FLAG = 'lantern_tide_goal_cycle';
const PAID_STATIONS_FLAG = 'lantern_tide_paid_stations';

function activeElapsed(seconds: number): number {
  return seconds >= 0 && seconds < LANTERN_TIDE_DURATION ? seconds : -1;
}

function whole(value: number | undefined): number {
  return value !== undefined && Number.isSafeInteger(value) && value > 0 ? value : 0;
}

/** A short eclipse on the play clock. A shrine's flag holds the last tide in which it was lit. */
export class LanternTide {
  private readonly stationFlags: ReadonlyMap<string, string>;
  private state: RpgState | null = null;
  private clock = 0;
  private origin = FIRST_TIDE;
  private originCycle = 1;
  private cycleNumber = 0;
  private litCount = 0;
  private tideElapsed = -1;
  private lastBoundary = 0;
  private previewElapsed: number | null = null;

  constructor(private readonly rpg: Rpg, validStations: readonly string[]) {
    this.stationFlags = new Map(validStations.map(id => [id, `lantern_tide_station:${id}`]));
  }

  tick(dt: number): void {
    const flags = this.syncState();
    if (this.previewElapsed !== null || !Number.isFinite(dt) || dt <= 0) return;
    this.clock = Math.min(MAX_CLOCK, this.clock + dt);
    this.updatePhase(flags);
    this.snapshotClock(flags);
  }

  /** Seconds within the visible tide, or -1 in daylight. */
  get elapsed(): number {
    this.syncState();
    return this.previewElapsed === null ? this.tideElapsed : activeElapsed(this.previewElapsed);
  }

  get active(): boolean { return this.elapsed >= 0; }

  get night(): number {
    const elapsed = this.elapsed;
    if (elapsed < 0) return 0;
    return smoothstep(0, FADE_IN_END, elapsed) * (1 - smoothstep(FADE_OUT_START, LANTERN_TIDE_DURATION, elapsed));
  }

  /** Zero before the first tide. During daylight, retains the previous tide's number. */
  get cycle(): number {
    this.syncState();
    return this.cycleNumber;
  }

  get count(): number { return this.active && this.tideElapsed >= 0 ? this.litCount : 0; }

  get best(): number { return whole(this.syncState()[BEST_FLAG]); }

  lit(id: string): boolean {
    const flags = this.syncState();
    const station = this.stationFlags.get(id);
    return !!station && this.tideElapsed >= 0 && this.active && flags[station] === this.cycleNumber;
  }

  everLit(id: string): boolean {
    const flags = this.syncState();
    const station = this.stationFlags.get(id);
    return !!station && whole(flags[station]) > 0;
  }

  canKindle(id: string): boolean {
    const flags = this.syncState();
    const station = this.stationFlags.get(id);
    return !!station && this.previewElapsed === null &&
      (this.tideElapsed < 0 || flags[station] !== this.cycleNumber);
  }

  kindle(id: string): boolean {
    if (!this.canKindle(id)) return false;
    if (this.tideElapsed < 0) this.summon();

    const { core } = this.rpg;
    const flags = core.state.flags;
    const station = this.stationFlags.get(id)!;
    const paidStations = whole(flags[PAID_STATIONS_FLAG]);
    const stationPay = !whole(flags[station]) && paidStations < PAID_STATIONS_LIMIT ? FIRST_STATION_MARKS : 0;
    flags[station] = this.cycleNumber;
    if (stationPay) flags[PAID_STATIONS_FLAG] = paidStations + 1;
    this.litCount++;
    flags[BEST_FLAG] = Math.max(this.litCount, whole(flags[BEST_FLAG]));
    core.markDirty();

    const reachedGoal = this.litCount >= LANTERN_TIDE_GOAL && whole(flags[GOAL_CYCLE_FLAG]) < this.cycleNumber;
    if (reachedGoal) flags[GOAL_CYCLE_FLAG] = this.cycleNumber;
    const firstGoal = reachedGoal && core.flag(LANTERN_TIDE_COSMETIC) <= 0;
    const goalPay = reachedGoal ? (firstGoal ? FIRST_GOAL_MARKS : REPEAT_GOAL_MARKS) : 0;
    if (firstGoal) core.setFlag(LANTERN_TIDE_COSMETIC);
    if (stationPay || goalPay) core.addMarks(stationPay + goalPay);
    if (firstGoal) core.toast('Three lanterns lit. Lantern Tide keepsake earned.', 'reward');
    else if (reachedGoal) core.toast('Three lanterns lit again.', 'reward');
    else if (stationPay) core.toast('A shrine lantern lit for the first time.', 'reward');
    return true;
  }

  /** Freeze the view at an elapsed time in the tide. Release it with null. */
  preview(elapsed: number | null): void {
    if (elapsed === null || Number.isFinite(elapsed)) this.previewElapsed = elapsed;
  }

  /** Bring the next tide forward. A tide in progress keeps its time and shrine credits. */
  summon(): void {
    const flags = this.syncState();
    if (this.previewElapsed !== null || this.tideElapsed >= 0) return;
    this.origin = this.clock;
    this.originCycle = this.cycleNumber + 1;
    flags[ORIGIN_FLAG] = this.origin;
    flags[CYCLE_FLAG] = this.originCycle;
    this.updatePhase(flags);
    this.snapshotClock(flags);
    this.rpg.core.markDirty();
  }

  private syncState(): RpgState['flags'] {
    const { state } = this.rpg.core;
    const flags = state.flags;
    if (state === this.state) return flags;
    this.state = state;
    const savedClock = flags[CLOCK_FLAG] ?? 0;
    this.clock = Number.isFinite(savedClock) ? Math.max(0, Math.min(MAX_CLOCK, savedClock)) : 0;
    const savedOrigin = flags[ORIGIN_FLAG];
    const savedCycle = whole(flags[CYCLE_FLAG]);
    const manual = savedOrigin >= 0 && savedOrigin <= this.clock &&
      savedCycle > 0 && savedCycle <= Math.floor(savedOrigin / LANTERN_TIDE_DURATION) + 1;
    this.origin = manual ? savedOrigin : FIRST_TIDE;
    this.originCycle = manual ? savedCycle : 1;
    this.cycleNumber = 0;
    this.litCount = 0;
    this.updatePhase(flags);
    return flags;
  }

  private updatePhase(flags: RpgState['flags']): void {
    const periods = Math.floor((this.clock - this.origin) / PERIOD);
    const onset = this.origin + Math.max(0, periods) * PERIOD;
    this.tideElapsed = activeElapsed(this.clock - onset);
    this.lastBoundary = periods < 0 ? 0 : this.tideElapsed >= 0 ? onset : onset + LANTERN_TIDE_DURATION;
    const nextCycle = periods < 0 ? 0 : this.originCycle + periods;
    if (nextCycle === this.cycleNumber) return;
    this.cycleNumber = nextCycle;
    this.litCount = 0;
    for (const station of this.stationFlags.values()) {
      if (flags[station] === nextCycle) this.litCount++;
    }
  }

  private snapshotClock(flags: RpgState['flags']): void {
    // A save can be a little behind, but neither skip into a new tide nor
    // rewind an eclipse that has already ended.
    const savedClock = Math.max(this.lastBoundary, Math.floor(this.clock / CLOCK_RESOLUTION) * CLOCK_RESOLUTION);
    if (savedClock !== (flags[CLOCK_FLAG] ?? 0)) flags[CLOCK_FLAG] = savedClock;
  }
}
