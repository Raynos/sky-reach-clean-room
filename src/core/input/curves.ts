/**
 * Pure input maths: floating joystick, touch look response curve, gamepad
 * stick shaping, gyro axis mapping. No DOM, no allocations.
 */

// ───────────────────────── floating joystick ─────────────────────────

export const JOY_RADIUS = 58; // CSS px
export const JOY_DEADZONE = 0.1;
export const JOY_EASE = 1.2; // exponent on magnitude past the dead zone

export interface JoyState {
  originX: number;
  originY: number;
  /** Knob offset from origin, clamped to radius (CSS px). */
  dx: number;
  dy: number;
  /** Movement output: x right, y forward (screen up), length <= 1. */
  x: number;
  y: number;
}

export function joyStart(s: JoyState, px: number, py: number): void {
  s.originX = px;
  s.originY = py;
  s.dx = s.dy = s.x = s.y = 0;
}

/**
 * Feed a finger position. Past the radius the origin is dragged along so
 * the knob stays on the rim: reversing direction responds immediately.
 */
export function joyMove(s: JoyState, px: number, py: number, radius = JOY_RADIUS): void {
  let dx = px - s.originX;
  let dy = py - s.originY;
  let len = Math.sqrt(dx * dx + dy * dy);
  if (len > radius) {
    const k = (len - radius) / len;
    s.originX += dx * k;
    s.originY += dy * k;
    dx -= dx * k;
    dy -= dy * k;
    len = radius;
  }
  s.dx = dx;
  s.dy = dy;
  const out = radialCurve(len / radius, JOY_DEADZONE, 1, JOY_EASE);
  if (out <= 0) {
    s.x = s.y = 0;
  } else {
    s.x = (dx / len) * out;
    s.y = (-dy / len) * out;
  }
}

/** Magnitude in [0,1] -> rescaled past the dead zone, saturating at `outer`, raised to `expo`. */
export function radialCurve(m: number, dead: number, outer: number, expo: number): number {
  if (m <= dead) return 0;
  let t = (m - dead) / (outer - dead);
  if (t > 1) t = 1;
  return expo === 1 ? t : Math.pow(t, expo);
}

// ───────────────────────── touch look ─────────────────────────

/**
 * Fixed reference: a comfortable thumb swipe is ~4 cm, ~240 CSS px on a
 * phone (CSS px are close to constant physical size across phones and
 * orientations, so the camera turns the same for the same thumb motion).
 */
export const TOUCH_REF_PX = 240;
/** Third person: one slow reference swipe = 180°. */
export const TOUCH_YAW_PER_PX = Math.PI / TOUCH_REF_PX;
/** First-person aim: one slow reference swipe ≈ 100°. */
export const TOUCH_AIM_YAW_PER_PX = ((100 * Math.PI) / 180) / TOUCH_REF_PX;
/** Vertical sensitivity relative to horizontal for touch. */
export const TOUCH_PITCH_RATIO = 0.75;

/** Below this finger speed (CSS px/s) the response is 1:1. */
export const ACCEL_V0 = 350;
export const AIM_ACCEL_V0 = 500;
/** Speed at which acceleration is fully in. */
export const ACCEL_V1 = 2600;
/** Extra gain at full speed, times settings.touchAccel. */
export const ACCEL_MAX = 1.0;
export const AIM_ACCEL_MAX = 0.6;
/** Fine-aim: while aiming, gain eases from FINE_MIN at rest up to 1 at FINE_V. */
export const FINE_V = 160;
export const FINE_MIN = 0.6;
/** Time constant of the finger speed estimate (s). Only the gain is smoothed, never the deltas. */
export const SPEED_TAU = 0.03;

function smoothstep01(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * (3 - 2 * t);
}

/**
 * Gain applied to raw finger deltas given the finger speed (CSS px/s).
 * 1 at slow speeds (third person), a fine-aim dip near rest when aiming,
 * smooth acceleration at high speeds.
 */
export function touchLookGain(speed: number, accel: number, aiming: boolean): number {
  let g = 1;
  if (aiming && speed < FINE_V) g = FINE_MIN + (1 - FINE_MIN) * smoothstep01(speed / FINE_V);
  if (accel > 0) {
    const v0 = aiming ? AIM_ACCEL_V0 : ACCEL_V0;
    if (speed > v0) g += accel * (aiming ? AIM_ACCEL_MAX : ACCEL_MAX) * smoothstep01((speed - v0) / (ACCEL_V1 - v0));
  }
  return g;
}

/** Exponential moving average of speed with a time-constant, given the latest sample. */
export function smoothSpeed(prev: number, dist: number, dt: number): number {
  const d = dt < 0.004 ? 0.004 : dt > 0.1 ? 0.1 : dt;
  const inst = dist / d;
  const a = 1 - Math.exp(-d / SPEED_TAU);
  return prev + (inst - prev) * a;
}

// ───────────────────────── mouse ─────────────────────────

/** Radians per mouse count (pointer-locked movementX/Y), before mouseSens. */
export const MOUSE_YAW_PER_PX = 0.0022;
export const MOUSE_AIM_YAW_PER_PX = 0.0012;
/** Drop a single mouse delta this large when the previous one was tiny (browser lock spikes). */
export const MOUSE_SPIKE = 400;
export const MOUSE_SPIKE_PREV = 50;

// ───────────────────────── gamepad ─────────────────────────

export const PAD_MOVE_DEAD = 0.15;
export const PAD_MOVE_OUTER = 0.95;
export const PAD_LOOK_DEAD = 0.12;
export const PAD_LOOK_OUTER = 0.97;
/** Linear share of the look expo curve: f(t) = L t + (1-L) t³. */
export const PAD_LOOK_LINEAR = 0.3;
/** Full deflection turn rates (rad/s), before padSens. */
export const PAD_YAW_RATE = 3.6;
export const PAD_AIM_YAW_RATE = 1.7;
export const PAD_PITCH_RATIO = 0.7;
export const TRIGGER_ON = 0.35;
export const TRIGGER_OFF = 0.25;

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Radial dead zone + rescale on a stick, optional cubic expo. Writes into
 * `out` with y flipped to "up = +". Returns the shaped magnitude.
 */
export function shapeStick(ax: number, ay: number, dead: number, outer: number, expo: boolean, out: Vec2): number {
  const len = Math.sqrt(ax * ax + ay * ay);
  let t = radialCurve(len, dead, outer, 1);
  if (t <= 0) {
    out.x = out.y = 0;
    return 0;
  }
  if (expo) t = PAD_LOOK_LINEAR * t + (1 - PAD_LOOK_LINEAR) * t * t * t;
  out.x = (ax / len) * t;
  out.y = (-ay / len) * t;
  return t;
}

/** Analog trigger with hysteresis. */
export function triggerDown(value: number, wasDown: boolean): boolean {
  return wasDown ? value > TRIGGER_OFF : value >= TRIGGER_ON;
}

// ───────────────────────── gyro ─────────────────────────

/** Ignore rotation rates below this (deg/s): sensor drift and hand tremor. */
export const GYRO_DEAD = 0.6;

/**
 * DeviceMotion rotationRate (deg/s; beta about device X, gamma about device
 * Y) -> screen-space look rates (deg/s) for the current screen orientation
 * angle (0, 90, 180, 270). out.x = yaw right, out.y = pitch up.
 * "Local space" mapping: yaw is rotation about the screen's up axis.
 */
export function gyroToLook(beta: number, gamma: number, angle: number, out: Vec2): Vec2 {
  const a = ((Math.round(angle / 90) % 4) + 4) % 4;
  // Screen up (ux,uy) and screen right (rx,ry) in device X/Y coordinates.
  let ux = 0, uy = 1, rx = 1, ry = 0;
  if (a === 1) { ux = 1; uy = 0; rx = 0; ry = -1; }
  else if (a === 2) { ux = 0; uy = -1; rx = -1; ry = 0; }
  else if (a === 3) { ux = -1; uy = 0; rx = 0; ry = 1; }
  let yaw = -(beta * ux + gamma * uy);
  let pitch = beta * rx + gamma * ry;
  if (Math.abs(yaw) < GYRO_DEAD) yaw = 0;
  if (Math.abs(pitch) < GYRO_DEAD) pitch = 0;
  out.x = yaw;
  out.y = pitch;
  return out;
}
