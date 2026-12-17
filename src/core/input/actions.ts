/**
 * Pure action state: maps many physical sources onto per-action held state
 * and latches edges once per frame. No DOM; unit-tested directly.
 */

export const ACTIONS = [
  'jump', 'attack', 'skill', 'skill2', 'dodge', 'board', 'swap',
  'interact', 'lock', 'sprint', 'use', 'aim', 'quiet',
  'menu', 'map', 'bag', 'quests', 'char', 'reach',
] as const;

export type Action = (typeof ACTIONS)[number];

export const ACTION_COUNT = ACTIONS.length;

/** Action name -> dense index. */
export const ACTION_ID: Readonly<Record<Action, number>> = (() => {
  const o = {} as Record<Action, number>;
  ACTIONS.forEach((a, i) => (o[a] = i));
  return o;
})();

/** Actions that keep working while a menu is open. */
export const UI_ACTION_NAMES: readonly Action[] = ['menu', 'map', 'bag', 'quests', 'char', 'reach'];

/** IS_UI[id] = 1 for UI actions. */
export const IS_UI: Uint8Array = (() => {
  const a = new Uint8Array(ACTION_COUNT);
  for (const n of UI_ACTION_NAMES) a[ACTION_ID[n]] = 1;
  return a;
})();

/**
 * Source bits. An action is physically down while any bit is set, so two
 * keys / a key and a pad button / a touch button and a bot can overlap
 * without one releasing the other.
 */
export const SRC = {
  KEY: 1 << 0,
  KEY2: 1 << 1,
  MOUSE: 1 << 2,
  TOUCH: 1 << 3,
  PAD: 1 << 4,
  PAD2: 1 << 5,
  INJECT: 1 << 6,
  PULSE: 1 << 7,
  HOLD_KEY: 1 << 8,
  HOLD_PAD: 1 << 9,
} as const;

export const SRC_KEYBOARD = SRC.KEY | SRC.KEY2 | SRC.HOLD_KEY;
export const SRC_GAMEPAD = SRC.PAD | SRC.PAD2 | SRC.HOLD_PAD;

export class ActionState {
  /** Physical source bits per action. */
  readonly mask = new Uint16Array(ACTION_COUNT);
  /** Latched per-frame state (read these). */
  readonly held = new Uint8Array(ACTION_COUNT);
  readonly pressed = new Uint8Array(ACTION_COUNT);
  readonly released = new Uint8Array(ACTION_COUNT);
  readonly heldTime = new Float64Array(ACTION_COUNT);
  /** Monotonic interruption count. A release-triggered action can observe it across a pause. */
  readonly cancelled = new Uint32Array(ACTION_COUNT);

  /** Effective (gated) raw state right now. */
  private readonly eff = new Uint8Array(ACTION_COUNT);
  /** Effective down/up transitions since the last latch (saturating). */
  private readonly downs = new Uint8Array(ACTION_COUNT);
  private readonly ups = new Uint8Array(ACTION_COUNT);
  /** Held through a menu close: ignored until every source lets go. */
  private readonly blocked = new Uint8Array(ACTION_COUNT);
  private ui = false;

  get uiOpen(): boolean {
    return this.ui;
  }

  /** Set or clear source bit(s) for an action. Idempotent. */
  set(a: number, bits: number, down: boolean): void {
    const m = down ? this.mask[a] | bits : this.mask[a] & ~bits;
    this.mask[a] = m;
    if (m === 0) this.blocked[a] = 0;
    this.recompute(a);
  }

  /** A press and release in one go (wheel, tap-dodge, lock-lost menu): held for exactly one frame. */
  pulse(a: number): void {
    this.set(a, SRC.PULSE, true);
    this.set(a, SRC.PULSE, false);
  }

  /** Drop a source when its gesture was interrupted. Another held source can carry it on. */
  cancel(a: number, bits: number): void {
    if ((this.mask[a] & bits) === 0) return;
    const active = this.eff[a] || this.downs[a];
    this.set(a, bits, false);
    if (active && !this.eff[a]) this.interrupt(a);
  }

  /** Clear the given physical sources after an interruption. */
  clearSources(bits: number): void {
    for (let a = 0; a < ACTION_COUNT; a++) this.cancel(a, bits);
  }

  /** Discard a pending edge while allowing a later press in the same frame. */
  discardPress(a: number): void {
    this.pressed[a] = this.downs[a] = 0;
  }

  setUiOpen(v: boolean): void {
    if (v === this.ui) return;
    this.ui = v;
    if (v) {
      for (let a = 0; a < ACTION_COUNT; a++) if (!IS_UI[a]) this.interrupt(a);
    } else {
      // Anything still physically held when the menu closes must be let go
      // first; the click/tap that closed the menu must not swing a sword.
      for (let a = 0; a < ACTION_COUNT; a++) if (!IS_UI[a] && this.mask[a] !== 0) this.blocked[a] = 1;
    }
    for (let a = 0; a < ACTION_COUNT; a++) this.recompute(a);
  }

  private interrupt(a: number): void {
    if (this.eff[a] || this.held[a] || this.downs[a]) this.cancelled[a]++;
    this.downs[a] = 0;
  }

  /**
   * Latch edges for this frame. A press and release that both happened
   * since the previous latch still reads as pressed + held for one frame,
   * then released on the next.
   */
  latch(dt: number): void {
    for (let a = 0; a < ACTION_COUNT; a++) {
      const prev = this.held[a];
      const raw = this.eff[a];
      const d = this.downs[a];
      const u = this.ups[a];
      let p = 0;
      let r = 0;
      let h = raw;
      if (!prev) {
        if (d > 0) {
          p = 1;
          h = 1;
        }
      } else if (d > 0 && u > 0) {
        // Let go and pressed again within one frame (or a new tap right
        // after a deferred one): report both edges and stay held.
        p = 1;
        r = 1;
        h = 1;
      } else if (!raw) {
        r = 1;
        h = 0;
      }
      this.pressed[a] = p;
      this.released[a] = r;
      this.held[a] = h;
      this.heldTime[a] = h ? (p ? 0 : this.heldTime[a] + dt) : 0;
      this.downs[a] = 0;
      this.ups[a] = 0;
    }
  }

  private recompute(a: number): void {
    const want = this.mask[a] !== 0 && !this.blocked[a] && !(this.ui && !IS_UI[a]) ? 1 : 0;
    if (want === this.eff[a]) return;
    this.eff[a] = want;
    if (want) {
      if (this.downs[a] < 255) this.downs[a]++;
    } else if (this.ups[a] < 255) this.ups[a]++;
  }
}

/**
 * Tap vs hold on one physical button (Shift / pad B): a tap (released
 * before `threshold` s) is a dodge, a hold becomes sprint. Time is advanced
 * by frame dt so it stays deterministic.
 */
export class TapHold {
  down = false;
  long = false;
  t = 0;
  constructor(public threshold = 0.25) {}

  press(): void {
    if (this.down) return;
    this.down = true;
    this.long = false;
    this.t = 0;
  }

  /** Returns true when this release was a tap. */
  release(): boolean {
    if (!this.down) return false;
    this.down = false;
    const tap = !this.long;
    this.long = false;
    return tap;
  }

  /** Advance; returns true on the tick the hold turns long. */
  tick(dt: number): boolean {
    if (!this.down || this.long) return false;
    this.t += dt;
    if (this.t >= this.threshold) {
      this.long = true;
      return true;
    }
    return false;
  }

  cancel(): void {
    this.down = false;
    this.long = false;
    this.t = 0;
  }
}
