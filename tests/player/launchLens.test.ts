import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { LaunchLens } from '../../src/player/launchLens';

const deck = new Vector3(-110, 258, 20);
const start = new Vector3(-14.9, .08, -3.9).add(deck);
const behind = new Vector3(-2.04, 1.84, .31);
const pier = new Vector3(1, -.12, .1).normalize();
const frame = (lens: LaunchLens, age: number, feet = start, motion = 1) => {
  const eye = feet.clone().add(behind), forward = pier.clone();
  lens.tick(age);
  const extra = lens.look(1 / 60, feet, eye, forward, true, motion);
  return { eye, forward, extra };
};

describe('The view under the lifting awning', () => {
  it('gives the three knocks to the bench and follows the runner into the square', () => {
    const lens = new LaunchLens();
    lens.bench(deck, true);
    const tam = new Vector3(-15, 1.66, -6.248).add(deck);
    for (let i = 0; i < 207; i++) {
      const age = i / 60;
      const runner = start.clone().addScaledVector(new Vector3(.994, 0, .1), 6 * Math.max(0, age - .1));
      const { eye, forward, extra } = frame(lens, age, runner);
      expect(forward.length()).toBeCloseTo(1);
      if (age <= 1.125) {
        const horizontal = forward.clone().setY(0).normalize();
        const hfov = Math.atan(Math.tan((56 + extra + 20) * Math.PI / 360) * 402 / 874);
        for (const subject of [tam, runner]) {
          const dir = subject.clone().sub(eye).setY(0).normalize();
          expect(horizontal.dot(dir)).toBeGreaterThan(Math.cos(hfov));
        }
      }
      if (age > 2.15 && age < 2.36) expect(forward.y).toBeGreaterThan(.17);
      if (age > 3.1) expect(extra).toBe(0);
    }
  });

  it('keeps a lingering visitor clear of the back wall and yields to a look', () => {
    const lens = new LaunchLens();
    lens.bench(deck);
    for (let i = 1; i <= 116; i++) {
      const { eye } = frame(lens, i / 60);
      expect(eye.x - deck.x).toBeGreaterThan(-17.95);
    }
    lens.leave();
    for (let i = 117; i < 150; i++) frame(lens, i / 60);
    expect(frame(lens, 2.55).forward).toEqual(pier);
  });

  it('leaves the ordinary boom and controls untouched in reduced motion', () => {
    const lens = new LaunchLens();
    lens.bench(deck, true);
    const { eye, forward, extra } = frame(lens, .4, start, 0);
    expect(extra).toBe(0);
    expect(eye).toEqual(start.clone().add(behind));
    expect(forward).toEqual(pier);
  });
});
