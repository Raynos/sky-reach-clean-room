import { describe, expect, it } from 'vitest';
import { PlumRally } from '../../src/game/plumRally';

function advanceUntil(rally: PlumRally, dt: number, ready: () => boolean): number {
  let elapsed = 0;
  while (!ready() && elapsed < 6) {
    rally.advance(dt);
    elapsed += dt;
  }
  expect(ready(), `paused at ${rally.step} / ${rally.count} after ${elapsed.toFixed(2)} s`).toBe(true);
  return elapsed;
}

describe.each([24, 30, 60, 90])('Plum Rally at %i Hz', (hz) => {
  const dt = 1 / hz;

  it('buffers one return at the gold cue, credits on contact, and cheers after the third', () => {
    const rally = new PlumRally();
    rally.start(0);
    const approach = [1.17, 0.97, 0.831];
    for (let i = 0; i < 3; i++) {
      expect(rally.approach).toBe(approach[i]);
      expect(rally.step).toBe('serve');
      const side = rally.side;
      const wait = advanceUntil(rally, dt, () => rally.ready);
      expect(wait).toBeGreaterThan(0.5);
      const beforeContact = rally.approach - rally.t;
      expect(beforeContact).toBeGreaterThan(0.19);
      expect(beforeContact).toBeLessThanOrEqual(0.244);
      rally.returnPlum();
      rally.returnPlum();
      rally.start(1 - side);
      expect(rally.side).toBe(side);
      expect(rally.ready).toBe(false);
      expect(rally.buffered).toBe(true);
      expect(rally.count).toBe(i);
      expect(rally.advance(0)).toBeNull();
      let toContact = 0;
      while (rally.step === 'serve' && toContact < 0.5) {
        rally.returnPlum();
        rally.advance(dt);
        toContact += dt;
      }
      expect(toContact).toBeGreaterThanOrEqual(beforeContact - 1e-8);
      expect(toContact).toBeLessThanOrEqual(beforeContact + dt + 1e-8);
      expect(rally.step).toBe('back');
      expect(rally.count).toBe(i + 1);
      expect(rally.tries).toBe(i + 1);
      rally.returnPlum();
      expect(rally.buffered).toBe(false);
      advanceUntil(rally, dt, () => rally.step !== 'back');
      expect(rally.side).toBe(1 - side);
    }
    expect(rally.step).toBe('cheer');
    expect(rally.count).toBe(3);
    rally.returnPlum();
    rally.start(1);
    expect(rally.step).toBe('cheer');
    const cheer = advanceUntil(rally, dt, () => !rally.active);
    expect(cheer).toBeGreaterThanOrEqual(2.12 - 1e-8);
    expect(cheer).toBeLessThan(2.12 + dt + 1e-8);
    expect([rally.count, rally.tries, rally.t]).toEqual([0, 0, 0]);
  });

  it('rejects early and expired attempts, accepts a late return, and lets a rider leave and replay', () => {
    const rally = new PlumRally();
    rally.start(0);
    rally.returnPlum();
    expect(rally.buffered).toBe(false);
    advanceUntil(rally, dt, () => rally.step === 'miss');
    expect(rally.count).toBe(0);
    expect(rally.tries).toBe(1);
    rally.returnPlum();
    expect(rally.buffered).toBe(false);
    advanceUntil(rally, dt, () => rally.step === 'serve');
    expect(rally.side).toBe(1);
    expect(rally.approach).toBe(1.17);
    advanceUntil(rally, dt, () => rally.t >= rally.approach + 0.2);
    expect(rally.ready).toBe(true);
    rally.returnPlum();
    expect(rally.count).toBe(0);
    expect(rally.advance(dt)).toBe('back');
    expect([rally.count, rally.tries]).toEqual([1, 2]);
    advanceUntil(rally, dt, () => rally.ready);
    rally.returnPlum();
    expect(rally.buffered).toBe(true);
    rally.leave();
    expect(rally.active).toBe(false);
    expect(rally.buffered).toBe(false);
    expect(rally.advance(3)).toBeNull();
    rally.start(0);
    expect([rally.side, rally.count, rally.tries]).toEqual([0, 0, 0]);
    expect(rally.step).toBe('serve');
    expect(rally.t).toBeLessThan(0);
    expect(rally.ready).toBe(false);
  });
});
