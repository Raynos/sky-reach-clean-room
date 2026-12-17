/**
 * Drives the real Input class through a tiny fake DOM built on Node's
 * EventTarget (no jsdom). Events are dispatched on the element that
 * listens, with `target` overridden to the element the finger/key hit.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { Input, type JoystickVisual } from '../../src/core/input';
import { JOY_RADIUS, TOUCH_REF_PX } from '../../src/core/input/curves';

class FakeEl extends EventTarget {
  parentNode: FakeEl | null = null;
  tagName = 'DIV';
  attrs = new Set<string>();
  ownerDocument: unknown = null;
  constructor(parent: FakeEl | null = null) {
    super();
    this.parentNode = parent;
  }
  get parentElement() {
    return this.parentNode;
  }
  contains(n: unknown): boolean {
    for (let x = n as FakeEl | null; x; x = x.parentNode) if (x === this) return true;
    return false;
  }
  closest(sel: string): FakeEl | null {
    const attr = sel.slice(1, -1);
    for (let x: FakeEl | null = this; x; x = x.parentNode) if (x.attrs.has(attr)) return x;
    return null;
  }
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() {
    return false;
  }
}

let clock = 1000;

function ev(type: string, target: unknown, props: Record<string, unknown> = {}): Event {
  const e = new Event(type, { cancelable: true });
  Object.defineProperty(e, 'target', { value: target });
  Object.defineProperty(e, 'timeStamp', { value: clock });
  Object.assign(e, props);
  return e;
}

let win: EventTarget & Record<string, unknown>;
let doc: EventTarget & Record<string, unknown>;
let root: FakeEl;
let canvas: FakeEl;
let joyZone: FakeEl;
let lookZone: FakeEl;
let fire: FakeEl;
let jumpBtn: FakeEl;
let menu: FakeEl;
let input: Input;

function key(type: 'keydown' | 'keyup', code: string, extra: Record<string, unknown> = {}) {
  const e = ev(type, doc.body, { code, repeat: false, metaKey: false, ctrlKey: false, ...extra });
  win.dispatchEvent(e);
  return e;
}

function pdown(el: FakeEl, id: number, x: number, y: number, pointerType = 'touch') {
  const e = ev('pointerdown', el, { pointerId: id, pointerType, clientX: x, clientY: y, button: 0 });
  root.dispatchEvent(e);
  return e;
}
function pmove(id: number, x: number, y: number) {
  win.dispatchEvent(ev('pointermove', root, { pointerId: id, clientX: x, clientY: y }));
}
function pup(id: number, x: number, y: number, type = 'pointerup') {
  win.dispatchEvent(ev(type, root, { pointerId: id, clientX: x, clientY: y }));
}

beforeEach(() => {
  clock = 1000;
  win = Object.assign(new EventTarget(), { innerWidth: 402, innerHeight: 874, navigator: {}, performance: { now: () => clock } }) as never;
  root = new FakeEl();
  doc = Object.assign(new EventTarget(), {
    defaultView: win,
    body: root,
    pointerLockElement: null,
    visibilityState: 'visible',
    exitPointerLock() {},
  }) as never;
  root.ownerDocument = doc;
  canvas = new FakeEl(root);
  canvas.tagName = 'CANVAS';
  canvas.ownerDocument = doc;
  joyZone = new FakeEl(root);
  lookZone = new FakeEl(root);
  fire = new FakeEl(lookZone);
  jumpBtn = new FakeEl(lookZone);
  menu = new FakeEl(root);
  menu.attrs.add('data-ui');
  input = new Input({ canvas: canvas as unknown as HTMLElement, root: root as unknown as HTMLElement });
});

describe('Input: inject + update', () => {
  it('inject goes through edge latching', () => {
    input.inject('jump', true);
    expect(input.pressed('jump')).toBe(false); // not until update
    input.update(1 / 60);
    expect(input.pressed('jump')).toBe(true);
    expect(input.held('jump')).toBe(true);
    input.update(1 / 60);
    expect(input.pressed('jump')).toBe(false);
    expect(input.heldTime('jump')).toBeCloseTo(1 / 60);
    input.inject('jump', false);
    input.update(1 / 60);
    expect(input.released('jump')).toBe(true);
    expect(input.held('jump')).toBe(false);
  });

  it('injectMove is sticky and clamped; injectLook is one-shot', () => {
    input.injectMove(3, 4);
    input.injectLook(0.5, -0.25);
    input.update(1 / 60);
    expect(input.move.x).toBeCloseTo(0.6);
    expect(input.move.y).toBeCloseTo(0.8);
    expect(input.look).toEqual({ x: 0.5, y: -0.25 });
    input.update(1 / 60);
    expect(input.move.x).toBeCloseTo(0.6);
    expect(input.look).toEqual({ x: 0, y: 0 });
  });

  it('uiOpen gates gameplay immediately but not UI actions', () => {
    input.inject('attack', true);
    input.inject('map', true);
    input.update(1 / 60);
    input.uiOpen = true;
    expect(input.held('attack')).toBe(false);
    expect(input.held('map')).toBe(true);
    input.injectMove(1, 0);
    input.update(1 / 60);
    expect(input.released('attack')).toBe(true);
    expect(input.move.x).toBe(0);
  });
});

describe('Input: fine aim engagement', () => {
  it('registers a right click while locked and cancels latched aim when the lock is lost', () => {
    doc.pointerLockElement = canvas;
    doc.dispatchEvent(ev('pointerlockchange', doc));
    doc.dispatchEvent(ev('mousedown', canvas, { button: 2 }));
    win.dispatchEvent(ev('mouseup', canvas, { button: 2 }));
    input.update(1 / 60);
    expect(input.pressed('aim')).toBe(true);
    input.update(1 / 60);
    expect(input.held('aim')).toBe(false);
    input.aiming = true;
    doc.pointerLockElement = null;
    doc.dispatchEvent(ev('pointerlockchange', doc));
    expect(input.aiming).toBe(false);
  });

  it('recognizes the right click that requests pointer lock', () => {
    let requests = 0;
    Object.assign(canvas, { requestPointerLock() { requests++; } });
    doc.dispatchEvent(ev('mousedown', canvas, { button: 2 }));
    input.update(1 / 60);
    expect(requests).toBe(1);
    expect(input.pressed('aim')).toBe(true);
    win.dispatchEvent(ev('mouseup', canvas, { button: 2 }));
    input.update(1 / 60);
    expect(input.held('aim')).toBe(false);
  });

  it('invalidates a toggle after focus loss or opening a menu, even after the button was released', () => {
    input.aiming = true;
    doc.pointerLockElement = canvas;
    doc.dispatchEvent(ev('pointerlockchange', doc));
    doc.dispatchEvent(ev('mousedown', canvas, { button: 2 }));
    win.dispatchEvent(ev('mouseup', canvas, { button: 2 }));
    win.dispatchEvent(ev('blur', win));
    expect(input.aiming).toBe(false);
    input.update(1 / 60);
    expect(input.pressed('aim')).toBe(false);
    doc.dispatchEvent(ev('mousedown', canvas, { button: 2 }));
    win.dispatchEvent(ev('mouseup', canvas, { button: 2 }));
    input.update(1 / 60);
    expect(input.pressed('aim')).toBe(true);
    input.aiming = true;
    input.uiOpen = true;
    expect(input.aiming).toBe(false);
  });

  it('keeps aim after a normal touch release and clears it on a cancelled aiming touch', () => {
    input.setLookZone(lookZone as unknown as HTMLElement);
    input.bindButton(fire as unknown as HTMLElement, 'skill');
    pdown(fire, 31, 320, 400);
    pup(31, 320, 400);
    input.update(1 / 60);
    expect(input.pressed('skill')).toBe(true);
    input.aiming = true;
    input.update(1 / 60);
    expect(input.aiming).toBe(true);
    pdown(lookZone, 32, 240, 350);
    pup(32, 240, 350, 'pointercancel');
    expect(input.aiming).toBe(false);
    input.aiming = true;
    pdown(fire, 33, 320, 400);
    pup(33, 320, 400, 'pointercancel');
    expect(input.aiming).toBe(false);
  });

  it('takes a left-trigger press from a standard pad and clears latched aim when it disconnects', () => {
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
    const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons };
    win.navigator = { getGamepads: () => [pad] };
    win.dispatchEvent(new Event('gamepadconnected'));
    buttons[6].value = 0.9;
    input.update(1 / 60);
    expect(input.scheme).toBe('gamepad');
    expect(input.pressed('aim')).toBe(true);
    input.aiming = true;
    buttons[6].value = 0;
    input.update(1 / 60);
    expect(input.released('aim')).toBe(true);
    expect(input.aiming).toBe(true);
    pad.connected = false;
    input.update(1 / 60);
    expect(input.aiming).toBe(false);
  });
});

describe('Input: keyboard', () => {
  it('WASD/arrows move with normalised diagonals', () => {
    key('keydown', 'KeyW');
    key('keydown', 'KeyD');
    input.update(1 / 60);
    expect(input.move.x).toBeCloseTo(Math.SQRT1_2);
    expect(input.move.y).toBeCloseTo(Math.SQRT1_2);
    key('keydown', 'ArrowUp');
    key('keyup', 'KeyW');
    key('keyup', 'KeyD');
    input.update(1 / 60);
    expect(input.move).toEqual({ x: 0, y: 1 });
    expect(input.scheme).toBe('kbm');
  });

  it('prevents default on Space/Tab/arrows only', () => {
    expect(key('keydown', 'Space').defaultPrevented).toBe(true);
    expect(key('keydown', 'Tab').defaultPrevented).toBe(true);
    expect(key('keydown', 'KeyQ').defaultPrevented).toBe(false);
    expect(key('keydown', 'KeyZ').defaultPrevented).toBe(false);
    input.update(1 / 60);
    expect(input.held('jump')).toBe(true);
    expect(input.held('lock')).toBe(true);
    expect(input.held('skill')).toBe(true);
  });

  it('Shift tap = dodge on release, Shift hold > 0.25 s = sprint without dodge', () => {
    key('keydown', 'ShiftLeft');
    input.update(0.05);
    expect(input.held('dodge')).toBe(false);
    key('keyup', 'ShiftLeft');
    input.update(0.05);
    expect(input.pressed('dodge')).toBe(true);
    input.update(0.05);
    expect(input.released('dodge')).toBe(true);

    key('keydown', 'ShiftLeft');
    for (let i = 0; i < 4; i++) input.update(0.05);
    expect(input.held('sprint')).toBe(false);
    input.update(0.06);
    expect(input.pressed('sprint')).toBe(true);
    key('keyup', 'ShiftLeft');
    input.update(0.05);
    expect(input.released('sprint')).toBe(true);
    expect(input.pressed('dodge')).toBe(false);
  });

  it('alternate keys overlap (B and I both bag)', () => {
    key('keydown', 'KeyB');
    key('keydown', 'KeyI');
    key('keyup', 'KeyB');
    input.update(1 / 60);
    expect(input.held('bag')).toBe(true);
  });

  it('ignores keys typed into text fields and Cmd/Ctrl shortcuts', () => {
    const field = new FakeEl(menu);
    field.tagName = 'INPUT';
    win.dispatchEvent(ev('keydown', field, { code: 'KeyW', repeat: false }));
    key('keydown', 'KeyE', { ctrlKey: true });
    input.update(1 / 60);
    expect(input.move.y).toBe(0);
    expect(input.held('skill2')).toBe(false);
  });

  it('losing focus releases everything', () => {
    key('keydown', 'KeyW');
    key('keydown', 'Space');
    input.update(1 / 60);
    win.dispatchEvent(new Event('blur'));
    input.update(1 / 60);
    expect(input.move.y).toBe(0);
    expect(input.released('jump')).toBe(true);
  });

  it('requires a new movement press and drops a queued Shift dodge after closing a menu', () => {
    key('keydown', 'KeyW');
    key('keydown', 'ShiftLeft');
    input.update(1 / 60);
    input.uiOpen = true;
    input.uiOpen = false;
    key('keyup', 'ShiftLeft');
    key('keydown', 'KeyW', { repeat: true });
    input.update(1 / 60);
    expect(input.pressed('dodge')).toBe(false);
    expect(input.move.y).toBe(0);
    key('keyup', 'KeyW');
    key('keydown', 'KeyW');
    input.update(1 / 60);
    expect(input.move.y).toBe(1);
  });
});

it('blocks a deflected pad and held charge through focus loss until they return to rest', () => {
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  const pad = { connected: true, mapping: 'standard', axes: [0, -0.8, 0.5, 0], buttons };
  win.navigator = { getGamepads: () => [pad] };
  win.dispatchEvent(new Event('gamepadconnected'));
  buttons[2].pressed = true;
  input.update(1 / 60);
  expect(input.held('attack')).toBe(true);
  expect(input.move.y).toBeGreaterThan(0);

  win.dispatchEvent(new Event('blur'));
  input.update(1 / 60);
  expect(input.attackCancellation).toBe(1);
  expect(input.held('attack')).toBe(false);
  expect(input.move.y).toBe(0);
  expect(input.look.x).toBe(0);

  buttons[2].pressed = false;
  pad.axes.fill(0);
  input.update(1 / 60);
  buttons[2].pressed = true;
  pad.axes[1] = -0.8;
  input.update(1 / 60);
  expect(input.pressed('attack')).toBe(true);
  expect(input.move.y).toBeGreaterThan(0);
});

describe('Input: touch', () => {
  let vis: JoystickVisual[];
  beforeEach(() => {
    vis = [];
    input.setJoystickZone(joyZone as unknown as HTMLElement, (v) => vis.push({ ...v }));
    input.setLookZone(lookZone as unknown as HTMLElement);
  });

  it('floating joystick drives move and reports visuals', () => {
    const e = pdown(joyZone, 1, 80, 600);
    expect(e.defaultPrevented).toBe(true);
    expect(input.scheme).toBe('touch');
    expect(vis.at(-1)).toMatchObject({ active: true, originX: 80, originY: 600, dx: 0, dy: 0, radius: JOY_RADIUS });
    pmove(1, 80, 600 - JOY_RADIUS);
    input.update(1 / 60);
    expect(input.move.y).toBeCloseTo(1);
    expect(input.joystickActive).toBe(true);
    pup(1, 80, 600 - JOY_RADIUS);
    input.update(1 / 60);
    expect(input.move.y).toBe(0);
    expect(vis.at(-1)!.active).toBe(false);
  });

  it('drops a cancelled attack before the next frame and preserves another held attack source', () => {
    input.bindButton(fire as unknown as HTMLElement, 'attack', { lookDrag: true });
    pdown(fire, 14, 300, 500);
    pup(14, 300, 500, 'pointercancel');
    input.update(1 / 60);
    expect(input.pressed('attack')).toBe(false);
    expect(input.held('attack')).toBe(false);
    const cancelled = input.attackCancellation;
    expect(cancelled).toBe(1);

    input.inject('attack', true);
    pdown(fire, 15, 300, 500);
    input.update(1 / 60);
    pup(15, 300, 500, 'pointercancel');
    input.update(1 / 60);
    expect(input.attackCancellation).toBe(cancelled);
    expect(input.held('attack')).toBe(true);
    input.inject('attack', false);
    input.update(1 / 60);
    expect(input.released('attack')).toBe(true);
  });

  it('drops the joystick and any charge on a menu or rotation and accepts fresh touches', () => {
    input.bindButton(fire as unknown as HTMLElement, 'attack', { lookDrag: true });
    pdown(joyZone, 12, 80, 600);
    pmove(12, 80, 540);
    pdown(fire, 13, 300, 500);
    input.update(1 / 60);
    expect(input.move.y).toBe(1);
    expect(input.held('attack')).toBe(true);
    input.uiOpen = true;
    input.uiOpen = false;
    pmove(12, 80, 520);
    pup(13, 300, 500);
    input.update(1 / 60);
    expect(input.joystickActive).toBe(false);
    expect(input.move.y).toBe(0);
    expect(input.attackCancellation).toBe(1);

    pdown(joyZone, 3, 80, 600);
    pmove(3, 80, 540);
    pdown(fire, 4, 300, 500);
    input.update(1 / 60);
    win.innerWidth = 874;
    win.innerHeight = 402;
    win.dispatchEvent(new Event('resize'));
    pmove(3, 80, 520);
    input.update(1 / 60);
    expect(input.joystickActive).toBe(false);
    expect(input.move.y).toBe(0);
    expect(input.attackCancellation).toBe(2);

    pdown(joyZone, 3, 80, 240);
    pmove(3, 80, 180);
    input.update(1 / 60);
    expect(input.move.y).toBe(1);
  });

  it('a second finger in the joystick zone does not steal it', () => {
    pdown(joyZone, 1, 80, 600);
    pdown(joyZone, 2, 120, 600);
    pmove(2, 200, 600);
    pmove(1, 80 + JOY_RADIUS, 600);
    input.update(1 / 60);
    expect(input.move.x).toBeCloseTo(1);
  });

  it('look drag: slow reference swipe = 180°, deltas drained per frame, pitch at 0.75', () => {
    pdown(lookZone, 3, 300, 400);
    let x = 300;
    // 240 px at 100 px/s in 2 px steps: entirely in the 1:1 region.
    for (let i = 0; i < TOUCH_REF_PX / 2; i++) {
      clock += 20;
      x += 2;
      pmove(3, x, 400);
    }
    input.update(1 / 60);
    expect(input.look.x).toBeCloseTo(Math.PI, 5);
    input.update(1 / 60);
    expect(input.look.x).toBe(0);
    clock += 20;
    pmove(3, x, 398); // finger up = look up
    input.update(1 / 60);
    expect(input.look.y).toBeCloseTo(((2 * Math.PI) / TOUCH_REF_PX) * 0.75, 6);
    pup(3, x, 398);
  });

  it('aiming uses the slower aim scale', () => {
    input.aiming = true;
    pdown(lookZone, 3, 300, 400);
    let x = 300;
    for (let i = 0; i < TOUCH_REF_PX / 2; i++) {
      clock += 8; // 250 px/s: past the fine-aim dip, below accel
      x += 2;
      pmove(3, x, 400);
    }
    input.update(1 / 60);
    expect((input.look.x * 180) / Math.PI).toBeGreaterThan(90);
    expect((input.look.x * 180) / Math.PI).toBeLessThan(101);
  });

  it('fast swipes accelerate', () => {
    pdown(lookZone, 3, 0, 400);
    let x = 0;
    for (let i = 0; i < 12; i++) {
      clock += 8;
      x += 20; // 2500 px/s
      pmove(3, x, 400);
    }
    input.update(1 / 60);
    expect(input.look.x).toBeGreaterThan((x * Math.PI) / TOUCH_REF_PX * 1.3);
  });

  it('quick tap in the look zone calls onLookTap', () => {
    const taps: number[][] = [];
    input.onLookTap = (x, y) => taps.push([x, y]);
    pdown(lookZone, 4, 200, 300);
    clock += 100;
    pmove(4, 202, 301);
    pup(4, 202, 301);
    expect(taps).toEqual([[200, 300]]);
    pdown(lookZone, 5, 200, 300);
    clock += 300;
    pup(5, 200, 300);
    expect(taps.length).toBe(1);
  });

  it('lookDrag fire button: presses, steers, releases', () => {
    const states: boolean[] = [];
    input.bindButton(fire as unknown as HTMLElement, 'attack', { lookDrag: true, onState: (d) => states.push(d) });
    pdown(fire, 6, 300, 500);
    input.update(1 / 60);
    expect(input.pressed('attack')).toBe(true);
    clock += 20;
    pmove(6, 290, 500);
    input.update(1 / 60);
    expect(input.look.x).toBeLessThan(0);
    pup(6, 290, 500);
    input.update(1 / 60);
    expect(input.released('attack')).toBe(true);
    expect(states).toEqual([true, false]);
  });

  it('plain button does not steer; pointercancel releases', () => {
    input.bindButton(jumpBtn as unknown as HTMLElement, 'jump');
    pdown(jumpBtn, 7, 300, 500);
    clock += 20;
    pmove(7, 250, 500);
    input.update(1 / 60);
    expect(input.held('jump')).toBe(true);
    expect(input.look.x).toBe(0);
    pup(7, 250, 500, 'pointercancel');
    input.update(1 / 60);
    expect(input.released('jump')).toBe(true);
  });

  it('a tap shorter than a frame still registers', () => {
    input.bindButton(jumpBtn as unknown as HTMLElement, 'jump');
    pdown(jumpBtn, 8, 300, 500);
    pup(8, 300, 500);
    input.update(1 / 60);
    expect(input.pressed('jump')).toBe(true);
  });

  it('lost capture on root ends the pointer; on another element it does not', () => {
    input.bindButton(jumpBtn as unknown as HTMLElement, 'jump');
    pdown(jumpBtn, 9, 300, 500);
    win.dispatchEvent(ev('lostpointercapture', jumpBtn, { pointerId: 9 }));
    input.update(1 / 60);
    expect(input.held('jump')).toBe(true);
    win.dispatchEvent(ev('lostpointercapture', root, { pointerId: 9 }));
    input.update(1 / 60);
    expect(input.released('jump')).toBe(true);
  });

  it('unbinding a held button releases it', () => {
    const off = input.bindButton(jumpBtn as unknown as HTMLElement, 'jump');
    pdown(jumpBtn, 10, 300, 500);
    input.update(1 / 60);
    off();
    input.update(1 / 60);
    expect(input.released('jump')).toBe(true);
  });

  it('[data-ui] elements are left alone', () => {
    const btn = new FakeEl(menu);
    const e = pdown(btn, 11, 10, 10);
    expect(e.defaultPrevented).toBe(false);
    const t = ev('touchstart', btn);
    root.dispatchEvent(t);
    expect(t.defaultPrevented).toBe(false);
    const t2 = ev('touchmove', lookZone);
    root.dispatchEvent(t2);
    expect(t2.defaultPrevented).toBe(true);
  });

  it('keyboard after touch switches scheme and notifies', () => {
    const seen: string[] = [];
    input.onSchemeChange = (s) => seen.push(s);
    pdown(lookZone, 12, 1, 1);
    pup(12, 1, 1);
    key('keydown', 'KeyW');
    expect(seen).toEqual(['touch', 'kbm']);
  });

  it('dispose removes listeners and releases', () => {
    input.bindButton(jumpBtn as unknown as HTMLElement, 'jump');
    pdown(jumpBtn, 13, 300, 500);
    input.dispose();
    key('keydown', 'KeyW');
    pdown(joyZone, 14, 1, 1);
    expect(vis.length).toBe(0);
  });
});
