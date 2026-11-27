import { describe, expect, it } from 'vitest';
import {
  ACCEL_V1,
  FINE_MIN,
  JOY_RADIUS,
  TOUCH_AIM_YAW_PER_PX,
  TOUCH_REF_PX,
  TOUCH_YAW_PER_PX,
  gyroToLook,
  joyMove,
  joyStart,
  radialCurve,
  shapeStick,
  smoothSpeed,
  touchLookGain,
  triggerDown,
  type JoyState,
} from '../../src/core/input/curves';

const joy = (): JoyState => ({ originX: 0, originY: 0, dx: 0, dy: 0, x: 0, y: 0 });

describe('floating joystick', () => {
  it('is zero inside the 10% dead zone', () => {
    const s = joy();
    joyStart(s, 100, 100);
    joyMove(s, 100 + JOY_RADIUS * 0.09, 100);
    expect(s.x).toBe(0);
    expect(s.y).toBe(0);
    expect(s.dx).toBeCloseTo(JOY_RADIUS * 0.09);
  });

  it('maps screen up to forward and full deflection to length 1', () => {
    const s = joy();
    joyStart(s, 50, 50);
    joyMove(s, 50, 50 - JOY_RADIUS);
    expect(s.x).toBeCloseTo(0);
    expect(s.y).toBeCloseTo(1);
    joyMove(s, 50 + JOY_RADIUS, 50);
    expect(s.x).toBeCloseTo(1);
  });

  it('eases magnitude (below linear in the middle) and stays <= 1', () => {
    const s = joy();
    joyStart(s, 0, 0);
    joyMove(s, JOY_RADIUS * 0.55, 0);
    const lin = (0.55 - 0.1) / 0.9;
    expect(s.x).toBeGreaterThan(0);
    expect(s.x).toBeLessThan(lin);
    expect(s.x).toBeGreaterThan(lin * 0.8);
    joyMove(s, JOY_RADIUS * 0.7, JOY_RADIUS * 0.7);
    expect(Math.hypot(s.x, s.y)).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('drags the origin along past the radius so reversing is instant', () => {
    const s = joy();
    joyStart(s, 0, 0);
    joyMove(s, 200, 0);
    expect(s.originX).toBeCloseTo(200 - JOY_RADIUS);
    expect(s.dx).toBeCloseTo(JOY_RADIUS);
    // Thumb comes back 2*radius: now full left, not "still right".
    joyMove(s, 200 - 2 * JOY_RADIUS, 0);
    expect(s.x).toBeCloseTo(-1);
    expect(s.dx).toBeCloseTo(-JOY_RADIUS);
  });
});

describe('radialCurve', () => {
  it('rescales past the dead zone and saturates at outer', () => {
    expect(radialCurve(0.1, 0.1, 1, 1)).toBe(0);
    expect(radialCurve(0.55, 0.1, 1, 1)).toBeCloseTo(0.5);
    expect(radialCurve(1.2, 0.1, 0.9, 2)).toBe(1);
  });
});

describe('touch look curve', () => {
  it('is exactly 1:1 at slow finger speeds in third person', () => {
    expect(touchLookGain(0, 1, false)).toBe(1);
    expect(touchLookGain(200, 1, false)).toBe(1);
    expect(touchLookGain(340, 2, false)).toBe(1);
  });

  it('accelerates monotonically at high speed, scaled by touchAccel', () => {
    let prev = 1;
    for (let v = 300; v <= 4000; v += 100) {
      const g = touchLookGain(v, 1, false);
      expect(g).toBeGreaterThanOrEqual(prev);
      prev = g;
    }
    expect(touchLookGain(ACCEL_V1, 1, false)).toBeCloseTo(2);
    expect(touchLookGain(ACCEL_V1, 0, false)).toBe(1);
    expect(touchLookGain(ACCEL_V1 * 2, 0.5, false)).toBeCloseTo(1.5);
  });

  it('has a fine-aim dip near rest when aiming', () => {
    expect(touchLookGain(0, 1, true)).toBeCloseTo(FINE_MIN);
    expect(touchLookGain(80, 1, true)).toBeGreaterThan(FINE_MIN);
    expect(touchLookGain(80, 1, true)).toBeLessThan(1);
    expect(touchLookGain(300, 1, true)).toBe(1);
    expect(touchLookGain(ACCEL_V1, 1, true)).toBeLessThan(touchLookGain(ACCEL_V1, 1, false));
  });

  it('calibrates a slow reference swipe to 180° (third person) and ~100° (aim)', () => {
    expect(TOUCH_YAW_PER_PX * TOUCH_REF_PX).toBeCloseTo(Math.PI);
    expect((TOUCH_AIM_YAW_PER_PX * TOUCH_REF_PX * 180) / Math.PI).toBeCloseTo(100);
  });

  it('smooths the speed estimate toward the instantaneous speed', () => {
    let v = 0;
    for (let i = 0; i < 30; i++) v = smoothSpeed(v, 10, 1 / 60); // 600 px/s
    expect(v).toBeCloseTo(600, 0);
    // A tiny dt does not explode the estimate.
    expect(smoothSpeed(0, 1, 0)).toBeLessThan(250);
  });
});

describe('gamepad stick', () => {
  const out = { x: 0, y: 0 };

  it('applies a radial dead zone and flips y to up = +', () => {
    expect(shapeStick(0.1, 0.05, 0.15, 0.95, false, out)).toBe(0);
    expect(out.x).toBe(0);
    shapeStick(0, -1, 0.15, 0.95, false, out);
    expect(out.y).toBeCloseTo(1);
    expect(out.x).toBeCloseTo(0);
  });

  it('keeps direction exact and reaches 1 on square-ish corners', () => {
    const m = shapeStick(0.9, 0.9, 0.15, 0.95, false, out);
    expect(m).toBe(1);
    expect(out.x).toBeCloseTo(Math.SQRT1_2);
    expect(out.y).toBeCloseTo(-Math.SQRT1_2);
  });

  it('expo makes small deflections finer than linear', () => {
    const lin = shapeStick(0.5, 0, 0.12, 0.97, false, out);
    const exp = shapeStick(0.5, 0, 0.12, 0.97, true, out);
    expect(exp).toBeLessThan(lin);
    expect(shapeStick(1, 0, 0.12, 0.97, true, out)).toBeCloseTo(1);
  });

  it('triggers have hysteresis', () => {
    expect(triggerDown(0.3, false)).toBe(false);
    expect(triggerDown(0.4, false)).toBe(true);
    expect(triggerDown(0.3, true)).toBe(true);
    expect(triggerDown(0.2, true)).toBe(false);
  });
});

describe('gyro mapping', () => {
  const out = { x: 0, y: 0 };
  // Device axes: beta about X (portrait right), gamma about Y (portrait up).
  it('portrait: yaw from gamma, pitch from beta', () => {
    gyroToLook(0, -30, 0, out); // turning right = negative rotation about up
    expect(out.x).toBe(30);
    expect(out.y).toBe(0);
    gyroToLook(20, 0, 0, out); // top edge tilts away = look up
    expect(out.y).toBe(20);
  });

  it('landscape 90 (top of device to the left): up = +X, right = -Y', () => {
    gyroToLook(-30, 0, 90, out);
    expect(out.x).toBe(30);
    gyroToLook(0, -20, 90, out);
    expect(out.y).toBe(20);
  });

  it('landscape 270 and upside-down 180', () => {
    gyroToLook(30, 0, 270, out);
    expect(out.x).toBe(30);
    gyroToLook(0, 20, 270, out);
    expect(out.y).toBe(20);
    gyroToLook(0, 30, -90, out);
    expect(out.y).toBe(30);
    gyroToLook(0, 30, 180, out);
    expect(out.x).toBe(30);
    gyroToLook(-20, 0, 180, out);
    expect(out.y).toBe(20);
  });

  it('kills drift below the dead band', () => {
    gyroToLook(0.3, -0.4, 0, out);
    expect(out.x).toBe(0);
    expect(out.y).toBe(0);
  });
});
