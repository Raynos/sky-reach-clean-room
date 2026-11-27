import { describe, expect, it } from 'vitest';
import { ACTION_ID, ActionState, SRC, TapHold } from '../../src/core/input/actions';
import { KEY_ACTIONS, MOVE_KEYS, PAD, PAD_ACTIONS } from '../../src/core/input/bindings';

const J = ACTION_ID.jump;
const MENU = ACTION_ID.menu;
const dt = 1 / 60;

function frame(s: ActionState, a: number) {
  s.latch(dt);
  return { held: s.held[a], pressed: s.pressed[a], released: s.released[a], t: s.heldTime[a] };
}

describe('ActionState edge latching', () => {
  it('press, hold, release', () => {
    const s = new ActionState();
    s.set(J, SRC.KEY, true);
    expect(frame(s, J)).toEqual({ held: 1, pressed: 1, released: 0, t: 0 });
    expect(frame(s, J)).toMatchObject({ held: 1, pressed: 0, released: 0 });
    expect(s.heldTime[J]).toBeCloseTo(dt);
    frame(s, J);
    expect(s.heldTime[J]).toBeCloseTo(2 * dt);
    s.set(J, SRC.KEY, false);
    expect(frame(s, J)).toEqual({ held: 0, pressed: 0, released: 1, t: 0 });
    expect(frame(s, J)).toEqual({ held: 0, pressed: 0, released: 0, t: 0 });
  });

  it('a tap inside one frame is held for exactly one frame', () => {
    const s = new ActionState();
    s.set(J, SRC.TOUCH, true);
    s.set(J, SRC.TOUCH, false);
    expect(frame(s, J)).toMatchObject({ held: 1, pressed: 1, released: 0 });
    expect(frame(s, J)).toMatchObject({ held: 0, pressed: 0, released: 1 });
  });

  it('release + re-press inside one frame reports both edges', () => {
    const s = new ActionState();
    s.set(J, SRC.KEY, true);
    frame(s, J);
    s.set(J, SRC.KEY, false);
    s.set(J, SRC.KEY, true);
    expect(frame(s, J)).toMatchObject({ held: 1, pressed: 1, released: 1 });
    expect(frame(s, J)).toMatchObject({ held: 1, pressed: 0, released: 0 });
  });

  it('two back-to-back pulses are not lost', () => {
    const s = new ActionState();
    s.pulse(J);
    expect(frame(s, J)).toMatchObject({ held: 1, pressed: 1 });
    s.pulse(J);
    expect(frame(s, J)).toMatchObject({ held: 1, pressed: 1, released: 1 });
    expect(frame(s, J)).toMatchObject({ held: 0, released: 1 });
  });

  it('overlapping sources keep the action down until all let go', () => {
    const s = new ActionState();
    s.set(J, SRC.KEY, true);
    s.set(J, SRC.PAD, true);
    frame(s, J);
    s.set(J, SRC.KEY, false);
    expect(frame(s, J)).toMatchObject({ held: 1, released: 0 });
    s.set(J, SRC.PAD, false);
    expect(frame(s, J)).toMatchObject({ held: 0, released: 1 });
  });

  it('setting the same bit twice is idempotent', () => {
    const s = new ActionState();
    s.set(J, SRC.KEY, true);
    s.set(J, SRC.KEY, true);
    frame(s, J);
    s.set(J, SRC.KEY, false);
    s.set(J, SRC.KEY, false);
    expect(frame(s, J)).toMatchObject({ held: 0, released: 1 });
  });

  it('uiOpen releases gameplay actions, keeps UI actions', () => {
    const s = new ActionState();
    s.set(J, SRC.KEY, true);
    frame(s, J);
    s.setUiOpen(true);
    expect(frame(s, J)).toMatchObject({ held: 0, released: 1 });
    s.set(MENU, SRC.KEY, true);
    expect(frame(s, MENU)).toMatchObject({ held: 1, pressed: 1 });
    s.set(J, SRC.KEY, false);
    s.set(J, SRC.KEY, true);
    expect(frame(s, J)).toMatchObject({ held: 0, pressed: 0 });
  });

  it('something held through a menu close must be released before it counts', () => {
    const s = new ActionState();
    s.setUiOpen(true);
    s.set(J, SRC.MOUSE, true);
    s.setUiOpen(false);
    expect(frame(s, J)).toMatchObject({ held: 0, pressed: 0 });
    s.set(J, SRC.MOUSE, false);
    frame(s, J);
    s.set(J, SRC.MOUSE, true);
    expect(frame(s, J)).toMatchObject({ held: 1, pressed: 1 });
  });

  it('clearSources releases only the given bits', () => {
    const s = new ActionState();
    s.set(J, SRC.KEY, true);
    s.set(MENU, SRC.INJECT, true);
    frame(s, J);
    s.clearSources(SRC.KEY | SRC.MOUSE);
    s.latch(dt);
    expect(s.held[J]).toBe(0);
    expect(s.held[MENU]).toBe(1);
  });
});

describe('TapHold', () => {
  it('short press is a tap, long press turns long once', () => {
    const t = new TapHold(0.25);
    t.press();
    expect(t.tick(0.1)).toBe(false);
    expect(t.release()).toBe(true);
    t.press();
    expect(t.tick(0.2)).toBe(false);
    expect(t.tick(0.1)).toBe(true);
    expect(t.tick(0.1)).toBe(false);
    expect(t.release()).toBe(false);
    expect(t.release()).toBe(false);
  });
});

describe('bindings', () => {
  const a = (code: string) => KEY_ACTIONS.get(code)?.action;
  it('maps the documented keys', () => {
    expect(a('Space')).toBe(ACTION_ID.jump);
    expect(a('KeyQ')).toBe(ACTION_ID.skill);
    expect(a('KeyE')).toBe(ACTION_ID.skill2);
    expect(a('KeyF')).toBe(ACTION_ID.interact);
    expect(a('KeyR')).toBe(ACTION_ID.board);
    expect(a('Tab')).toBe(ACTION_ID.lock);
    expect(a('KeyX')).toBe(ACTION_ID.swap);
    expect(a('Digit1')).toBe(ACTION_ID.use);
    expect(a('KeyM')).toBe(ACTION_ID.map);
    expect(a('KeyB')).toBe(ACTION_ID.bag);
    expect(a('KeyI')).toBe(ACTION_ID.bag);
    expect(a('KeyL')).toBe(ACTION_ID.quests);
    expect(a('KeyJ')).toBe(ACTION_ID.quests);
    expect(a('KeyC')).toBe(ACTION_ID.char);
    expect(a('Escape')).toBe(ACTION_ID.menu);
    // Alternate keys for one action use distinct bits.
    expect(KEY_ACTIONS.get('KeyB')!.bit).not.toBe(KEY_ACTIONS.get('KeyI')!.bit);
    expect(MOVE_KEYS.get('KeyW')![0]).toBe(MOVE_KEYS.get('ArrowUp')![0]);
    expect(MOVE_KEYS.get('KeyW')![1]).not.toBe(MOVE_KEYS.get('ArrowUp')![1]);
  });

  it('maps the documented pad buttons', () => {
    const p = (b: number) => PAD_ACTIONS.filter((x) => x.button === b).map((x) => x.action);
    expect(p(PAD.A)).toEqual([ACTION_ID.jump]);
    expect(p(PAD.X)).toEqual([ACTION_ID.attack]);
    expect(p(PAD.RT)).toEqual([ACTION_ID.attack]);
    expect(p(PAD.LT)).toEqual([ACTION_ID.aim]);
    expect(p(PAD.Y)).toEqual([ACTION_ID.skill]);
    expect(p(PAD.RB)).toEqual([ACTION_ID.skill2]);
    expect(p(PAD.LB)).toEqual([ACTION_ID.board]);
    expect(p(PAD.UP)).toEqual([ACTION_ID.swap]);
    expect(p(PAD.DOWN)).toEqual([ACTION_ID.use]);
    expect(p(PAD.LEFT)).toEqual([ACTION_ID.interact]);
    expect(p(PAD.R3)).toEqual([ACTION_ID.lock]);
    expect(p(PAD.START)).toEqual([ACTION_ID.menu]);
    expect(p(PAD.SELECT)).toEqual([ACTION_ID.map]);
    // X and RT both attack without clobbering each other.
    const atk = PAD_ACTIONS.filter((x) => x.action === ACTION_ID.attack);
    expect(new Set(atk.map((x) => x.bit)).size).toBe(2);
  });
});
