/**
 * Input: keyboard+mouse, multi-touch and gamepad merged into per-frame
 * action state, movement intent and look deltas.
 *
 * Pure maths lives in ./input/curves.ts, edge latching in ./input/actions.ts,
 * default bindings in ./input/bindings.ts. This file is the DOM glue.
 *
 * HUD requirements (see the report / README of this module):
 *  - joystick zone, look zone and bound buttons need CSS `touch-action: none`,
 *    `user-select: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`.
 *  - anything inside root that must receive normal clicks/scrolling
 *    (menus, dialogs, clickable HUD bits not bound with bindButton) needs a
 *    `data-ui` attribute on itself or an ancestor.
 *  - do not re-create bound elements while a finger may be on them.
 */
import {
  ACTION_COUNT,
  ACTION_ID,
  ActionState,
  IS_UI,
  SRC,
  SRC_GAMEPAD,
  SRC_KEYBOARD,
  TapHold,
  type Action,
} from './input/actions';
import {
  KEY_ACTIONS,
  MOUSE_ACTIONS,
  MOVE_BACK,
  MOVE_FWD,
  MOVE_KEYS,
  MOVE_LEFT,
  MOVE_RIGHT,
  PAD,
  PAD_ACTIONS,
  PREVENT_KEYS,
  TAP_HOLD_KEYS,
} from './input/bindings';
import {
  JOY_RADIUS,
  MOUSE_AIM_YAW_PER_PX,
  MOUSE_SPIKE,
  MOUSE_SPIKE_PREV,
  MOUSE_YAW_PER_PX,
  PAD_AIM_YAW_RATE,
  PAD_LOOK_DEAD,
  PAD_LOOK_OUTER,
  PAD_MOVE_DEAD,
  PAD_MOVE_OUTER,
  PAD_PITCH_RATIO,
  PAD_YAW_RATE,
  TOUCH_AIM_YAW_PER_PX,
  TOUCH_PITCH_RATIO,
  TOUCH_YAW_PER_PX,
  gyroToLook,
  joyMove,
  joyStart,
  shapeStick,
  smoothSpeed,
  touchLookGain,
  triggerDown,
  type JoyState,
  type Vec2,
} from './input/curves';

export { ACTIONS, type Action } from './input/actions';

export type Scheme = 'touch' | 'kbm' | 'gamepad';
export type AimMode = 'toggle' | 'hold';

/** CSS px; dx,dy = knob offset clamped to radius. The same object is reused: read it, don't keep it. */
export interface JoystickVisual {
  active: boolean;
  originX: number;
  originY: number;
  dx: number;
  dy: number;
  radius: number;
}

/** All sensitivities are unitless multipliers (1 = tuned default). */
export interface InputSettings {
  touchSens: number;
  touchAimSens: number;
  mouseSens: number;
  mouseAimSens: number;
  padSens: number;
  invertY: boolean;
  gyroAim: boolean;
  aimMode: AimMode;
  /** 0 = no acceleration, 1 = default, up to ~2. */
  touchAccel: number;
  /** Gyro multiplier (default 1 = the camera turns exactly as far as the phone). */
  gyroSens?: number;
}

export const DEFAULT_INPUT_SETTINGS: Readonly<InputSettings> = Object.freeze({
  touchSens: 1,
  touchAimSens: 1,
  mouseSens: 1,
  mouseAimSens: 1,
  padSens: 1,
  invertY: false,
  gyroAim: false,
  aimMode: 'toggle',
  touchAccel: 1,
  gyroSens: 1,
});

export interface ButtonOptions {
  lookDrag?: boolean;
  onState?: (down: boolean) => void;
}

const ROLE_NONE = 0;
const ROLE_JOY = 1;
const ROLE_LOOK = 2;
const ROLE_BUTTON = 3;

const MAX_SLOTS = 12;
const TAP_MS = 200;
const TAP_SLOP_PX = 10;
/** Mouse events this soon after a touch are browser compatibility ghosts. */
const GHOST_MOUSE_MS = 1000;
/** Ignore mouse deltas this soon after pointer lock is gained. */
const LOCK_SETTLE_MS = 80;
/** A wheel burst (events closer than this) swaps once. */
const WHEEL_GAP_MS = 150;
/** Esc keydown and the lock-lost menu pulse closer than this are one press. */
const MENU_DEDUPE_MS = 300;
const PAD_BUTTONS = 17;
const PAD_SPRINT_STOP = 0.2;
const DEG = Math.PI / 180;

const A_DODGE = ACTION_ID.dodge;
const A_ATTACK = ACTION_ID.attack;
const A_AIM = ACTION_ID.aim;
const A_SKILL = ACTION_ID.skill;
const A_SPRINT = ACTION_ID.sprint;
const A_SWAP = ACTION_ID.swap;
const A_MENU = ACTION_ID.menu;

const ACTIVE: AddEventListenerOptions = { passive: false };

interface ButtonBinding {
  readonly el: HTMLElement;
  readonly action: number;
  readonly lookDrag: boolean;
  readonly onState: ((down: boolean) => void) | null;
  count: number;
}

class Slot {
  id = -1;
  role = ROLE_NONE;
  btn: ButtonBinding | null = null;
  x = 0;
  y = 0;
  startX = 0;
  startY = 0;
  t0 = 0;
  t = 0;
  speed = 0;
  travel = 0;
}

type Listener = (e: Event) => void;

function inUi(t: EventTarget | null): boolean {
  const el = t as Element | null;
  return !!el && typeof el.closest === 'function' && el.closest('[data-ui]') !== null;
}

function contains(el: Element, t: EventTarget | null): boolean {
  if (!t) return false;
  if (el === t) return true;
  return typeof el.contains === 'function' && el.contains(t as Node);
}

function isTextEntry(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || typeof el.tagName !== 'string') return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
}

type LockableElement = HTMLElement & {
  requestPointerLock?: (opts?: { unadjustedMovement?: boolean }) => Promise<void> | void;
};

export class Input {
  /** Movement intent, x = right, y = forward, length <= 1 (analog). */
  readonly move = { x: 0, y: 0 };
  /** Look delta for THIS frame in radians (x = yaw to the right, y = pitch up). Already sensitivity-scaled. */
  readonly look = { x: 0, y: 0 };
  /** Last device the player actually used. */
  scheme: Scheme;
  onSchemeChange: ((s: Scheme) => void) | null = null;
  /** Quick tap (no drag, < 200 ms) in the look zone, client coords. */
  onLookTap: ((x: number, y: number) => void) | null = null;
  settings: InputSettings = { ...DEFAULT_INPUT_SETTINGS };
  /** True while first-person aiming: *AimSens values and the fine-aim curve. */
  aiming = false;

  private readonly canvas: HTMLElement;
  private readonly root: HTMLElement;
  private readonly doc: Document;
  private readonly win: Window;
  private readonly st = new ActionState();
  private readonly listeners: [EventTarget, string, Listener, AddEventListenerOptions | undefined][] = [];
  private ui = false;
  private disposed = false;
  private wide: boolean;

  private lookAccX = 0;
  private lookAccY = 0;
  private injMoveX = 0;
  private injMoveY = 0;

  // touch
  private readonly slots: Slot[] = [];
  private readonly buttons = new Map<EventTarget, ButtonBinding>();
  private readonly touchCount = new Uint8Array(ACTION_COUNT);
  private readonly joy: JoyState = { originX: 0, originY: 0, dx: 0, dy: 0, x: 0, y: 0 };
  private readonly joyVis: JoystickVisual = { active: false, originX: 0, originY: 0, dx: 0, dy: 0, radius: JOY_RADIUS };
  private joyEl: HTMLElement | null = null;
  private joyCb: ((v: JoystickVisual) => void) | null = null;
  private joyPointer = -1;
  private lookEl: HTMLElement | null = null;
  private lastTouchT = -1e9;

  // keyboard
  private readonly moveKeys = new Uint8Array(4);
  private readonly blockedMoveKeys = new Uint8Array(4);
  private readonly shiftHold = new TapHold(0.25);
  private shiftMask = 0;
  private lastEscT = -1e9;

  // mouse / pointer lock
  private wasLocked = false;
  private everLocked = false;
  private selfUnlock = false;
  private lockFailures = 0;
  private lockUnavailable = false;
  private lockT = -1e9;
  private lastMouseMag = 0;
  private lastWheelT = -1e9;
  private lastLockLostT = -1e9;

  // gamepad
  private padSeen = false;
  private padHad = false;
  private readonly padPrev = new Uint8Array(PAD_BUTTONS);
  private readonly padNow = new Uint8Array(PAD_BUTTONS);
  private readonly padBlocked = new Uint8Array(PAD_BUTTONS);
  private readonly padMove: Vec2 = { x: 0, y: 0 };
  private readonly padLook: Vec2 = { x: 0, y: 0 };
  private padReleasePending = false;
  private padMoveBlocked = false;
  private padLookBlocked = false;
  private readonly padBHold = new TapHold(0.25);
  private padSprintLatch = false;

  // gyro
  private gyroListening = false;
  private gyroSeen = false;
  private lastMotionT = -1;
  private gyroResolve: ((ok: boolean) => void) | null = null;
  private readonly gyroTmp: Vec2 = { x: 0, y: 0 };

  constructor(opts: { canvas: HTMLElement; root?: HTMLElement }) {
    this.canvas = opts.canvas;
    this.doc = opts.canvas.ownerDocument ?? document;
    this.win = this.doc.defaultView ?? window;
    this.wide = this.win.innerWidth >= this.win.innerHeight;
    this.root = opts.root ?? opts.canvas.parentElement ?? this.doc.body;
    for (let i = 0; i < MAX_SLOTS; i++) this.slots.push(new Slot());

    const mm = this.win.matchMedia?.('(pointer: coarse)');
    this.scheme = mm && mm.matches ? 'touch' : 'kbm';

    const root = this.root;
    const win = this.win;
    const doc = this.doc;
    this.listen(root, 'pointerdown', this.onPointerDown, ACTIVE);
    this.listen(win, 'pointermove', this.onPointerMove);
    this.listen(win, 'pointerup', this.onPointerUp);
    this.listen(win, 'pointercancel', this.onPointerCancel);
    this.listen(win, 'lostpointercapture', this.onLostCapture);

    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel', 'dblclick', 'selectstart', 'contextmenu'])
      this.listen(root, t, this.onBlockable, ACTIVE);
    for (const t of ['gesturestart', 'gesturechange', 'gestureend']) this.listen(doc, t, this.onBlockAlways, ACTIVE);
    this.listen(root, 'wheel', this.onWheel, ACTIVE);
    if (!contains(root, this.canvas)) {
      this.listen(this.canvas, 'contextmenu', this.onBlockable, ACTIVE);
      this.listen(this.canvas, 'wheel', this.onWheel, ACTIVE);
    }

    this.listen(win, 'keydown', this.onKeyDown);
    this.listen(win, 'keyup', this.onKeyUp);
    this.listen(doc, 'mousedown', this.onMouseDown);
    this.listen(win, 'mouseup', this.onMouseUp);
    this.listen(doc, 'mousemove', this.onMouseMove);
    this.listen(doc, 'pointerlockchange', this.onLockChange);
    this.listen(doc, 'pointerlockerror', this.onLockError);

    this.listen(win, 'blur', this.onBlur);
    this.listen(win, 'pagehide', this.onBlur);
    this.listen(win, 'resize', this.onResize);
    this.listen(doc, 'visibilitychange', this.onVisibility);

    this.listen(win, 'gamepadconnected', this.onPadConnected);
    this.listen(win, 'gamepaddisconnected', this.onPadConnected);
  }

  // ───────────────────────── public API ─────────────────────────

  /** When true (menus open) gameplay actions read as up, pointer lock is released, UI keys still work. */
  get uiOpen(): boolean {
    return this.ui;
  }

  set uiOpen(v: boolean) {
    if (v === this.ui) return;
    this.ui = v;
    this.st.setUiOpen(v);
    this.lookAccX = this.lookAccY = 0;
    if (v) {
      this.cancelAim();
      this.cancelPointers();
      this.shiftHold.cancel();
      this.padBHold.cancel();
      if (this.pointerLocked) {
        this.selfUnlock = true;
        this.doc.exitPointerLock?.();
      }
    } else {
      this.blockedMoveKeys.set(this.moveKeys);
      this.padMoveBlocked = this.padLookBlocked = true;
      if (this.scheme === 'kbm' && this.everLocked && !this.lockUnavailable && !this.pointerLocked) {
        // Browsers usually allow re-locking without a gesture after a
        // script-initiated unlock; if not, the next canvas click does it.
        this.requestLock();
      }
    }
  }

  get pointerLocked(): boolean {
    return this.doc.pointerLockElement === this.canvas;
  }

  /** True while a finger drives the floating joystick. */
  get joystickActive(): boolean {
    return this.joyPointer >= 0;
  }

  /** Changes if a held or pending attack was interrupted by the browser or a menu. */
  get attackCancellation(): number {
    return this.st.cancelled[A_ATTACK];
  }

  /** True once a DeviceMotion event with rotation data has arrived. */
  get gyroAvailable(): boolean {
    return this.gyroSeen;
  }

  held(a: Action): boolean {
    const i = ACTION_ID[a];
    return this.st.held[i] === 1 && (!this.ui || IS_UI[i] === 1);
  }

  pressed(a: Action): boolean {
    const i = ACTION_ID[a];
    return this.st.pressed[i] === 1 && (!this.ui || IS_UI[i] === 1);
  }

  released(a: Action): boolean {
    return this.st.released[ACTION_ID[a]] === 1;
  }

  heldTime(a: Action): number {
    const i = ACTION_ID[a];
    return this.ui && !IS_UI[i] ? 0 : this.st.heldTime[i];
  }

  /** Call once at the start of each frame. */
  update(dt: number): void {
    if (this.disposed) return;
    this.pollPad();
    if (this.shiftHold.tick(dt)) this.st.set(A_SPRINT, SRC.HOLD_KEY, true);
    if (this.padBHold.tick(dt)) this.st.set(A_SPRINT, SRC.HOLD_PAD, true);
    this.st.latch(dt);

    let mx = 0;
    let my = 0;
    if (!this.ui) {
      const k = this.moveKeys;
      const blocked = this.blockedMoveKeys;
      let kx = Number(!!(k[MOVE_RIGHT] & ~blocked[MOVE_RIGHT])) - Number(!!(k[MOVE_LEFT] & ~blocked[MOVE_LEFT]));
      let ky = Number(!!(k[MOVE_FWD] & ~blocked[MOVE_FWD])) - Number(!!(k[MOVE_BACK] & ~blocked[MOVE_BACK]));
      if (kx !== 0 && ky !== 0) {
        kx *= Math.SQRT1_2;
        ky *= Math.SQRT1_2;
      }
      mx = kx + this.joy.x + this.padMove.x + this.injMoveX;
      my = ky + this.joy.y + this.padMove.y + this.injMoveY;
      const l2 = mx * mx + my * my;
      if (l2 > 1) {
        const l = Math.sqrt(l2);
        mx /= l;
        my /= l;
      }
    }
    this.move.x = mx;
    this.move.y = my;

    let lx = this.lookAccX;
    let ly = this.lookAccY;
    this.lookAccX = this.lookAccY = 0;
    if (this.padLook.x !== 0 || this.padLook.y !== 0) {
      const k = (this.aiming ? PAD_AIM_YAW_RATE : PAD_YAW_RATE) * this.settings.padSens * dt;
      lx += this.padLook.x * k;
      ly += this.padLook.y * k * PAD_PITCH_RATIO * (this.settings.invertY ? -1 : 1);
    }
    if (this.ui) lx = ly = 0;
    this.look.x = lx;
    this.look.y = ly;
  }

  /** Programmatic input for tests/bots: behaves exactly like a real press. */
  inject(a: Action, down: boolean): void {
    this.st.set(ACTION_ID[a], SRC.INJECT, down);
  }

  /** Sticky until set back to 0,0. */
  injectMove(x: number, y: number): void {
    this.injMoveX = x;
    this.injMoveY = y;
  }

  /** Radians, one-shot (drained by the next update). Not sensitivity-scaled. */
  injectLook(yaw: number, pitch: number): void {
    this.lookAccX += yaw;
    this.lookAccY += pitch;
  }

  bindButton(el: HTMLElement, action: Action, opts?: ButtonOptions): () => void {
    const old = this.buttons.get(el);
    if (old) this.unbind(old);
    const b: ButtonBinding = {
      el,
      action: ACTION_ID[action],
      lookDrag: !!opts?.lookDrag,
      onState: opts?.onState ?? null,
      count: 0,
    };
    this.buttons.set(el, b);
    return () => this.unbind(b);
  }

  setJoystickZone(el: HTMLElement, visual: (v: JoystickVisual) => void): void {
    if (this.joyPointer >= 0) this.endPointer(this.joyPointer);
    this.joyEl = el;
    this.joyCb = visual;
  }

  setLookZone(el: HTMLElement): void {
    this.lookEl = el;
  }

  /** iOS needs a user gesture for DeviceMotion permission: call from a tap handler. */
  enableGyro(): Promise<boolean> {
    const DME = (this.win as Window & { DeviceMotionEvent?: unknown }).DeviceMotionEvent as
      | { requestPermission?: () => Promise<string> }
      | undefined;
    if (!DME) return Promise.resolve(false);
    // requestPermission must be invoked synchronously inside the gesture.
    const perm: Promise<string> =
      typeof DME.requestPermission === 'function' ? DME.requestPermission() : Promise.resolve('granted');
    return perm.then(
      (r) => {
        if (r !== 'granted' || this.disposed) return false;
        if (!this.gyroListening) {
          this.gyroListening = true;
          this.listen(this.win, 'devicemotion', this.onMotion);
        }
        if (this.gyroSeen) return true;
        return new Promise<boolean>((resolve) => {
          const timer = setTimeout(() => {
            this.gyroResolve = null;
            resolve(this.gyroSeen);
          }, 1000);
          this.gyroResolve = (ok) => {
            clearTimeout(timer);
            resolve(ok);
          };
        });
      },
      () => false,
    );
  }

  /** Release every held action, finger, key and button (focus loss does this automatically). Injected state is kept. */
  releaseAll(): void {
    this.cancelAim();
    this.releaseKeyboard();
    this.st.clearSources(SRC.MOUSE);
    this.cancelPointers();
    this.releasePad();
    this.lookAccX = this.lookAccY = 0;
    this.lastMotionT = -1;
  }

  dispose(): void {
    if (this.disposed) return;
    this.releaseAll();
    this.disposed = true;
    for (const [t, type, fn, opts] of this.listeners) t.removeEventListener(type, fn, opts);
    this.listeners.length = 0;
    if (this.pointerLocked) {
      this.selfUnlock = true;
      this.doc.exitPointerLock?.();
    }
    this.buttons.clear();
    this.joyCb = null;
    this.joyEl = null;
    this.lookEl = null;
    this.onSchemeChange = null;
    this.onLookTap = null;
    if (this.gyroResolve) this.gyroResolve(false);
  }

  // ───────────────────────── internals ─────────────────────────

  private cancelAim(): void {
    this.aiming = false;
    this.st.discardPress(A_AIM);
    this.st.discardPress(A_SKILL);
  }

  private listen(t: EventTarget, type: string, fn: Listener, opts?: AddEventListenerOptions): void {
    t.addEventListener(type, fn, opts);
    this.listeners.push([t, type, fn, opts]);
  }

  private setScheme(s: Scheme): void {
    if (s === this.scheme) return;
    this.scheme = s;
    this.onSchemeChange?.(s);
  }

  private findButton(t: EventTarget | null): ButtonBinding | null {
    if (this.buttons.size === 0) return null;
    let n = t as Node | null;
    while (n) {
      const b = this.buttons.get(n);
      if (b) return b;
      n = n.parentNode;
    }
    return null;
  }

  private findSlot(id: number): Slot | null {
    const s = this.slots;
    for (let i = 0; i < s.length; i++) if (s[i].id === id) return s[i];
    return null;
  }

  private unbind(b: ButtonBinding): void {
    if (this.buttons.get(b.el) !== b) return;
    for (const s of this.slots) if (s.id >= 0 && s.btn === b) this.endPointer(s.id, true);
    this.buttons.delete(b.el);
  }

  private cancelPointers(): void {
    for (const s of this.slots) if (s.id >= 0) this.endPointer(s.id, true);
  }

  // ── touch / pen (and mouse on bound buttons) ──

  private readonly onPointerDown = (ev: Event): void => {
    const e = ev as PointerEvent;
    const t = e.target;
    if (this.ui || inUi(t)) return;
    const isMouse = e.pointerType === 'mouse';
    const btn = this.findButton(t);
    // The mouse is handled by mousedown + pointer lock, except clicks on HUD buttons.
    if (isMouse && (!btn || e.button !== 0)) return;
    if (!isMouse) {
      this.lastTouchT = e.timeStamp;
      this.setScheme('touch');
    }
    let role = ROLE_NONE;
    if (btn) role = ROLE_BUTTON;
    else if (this.joyEl && this.joyPointer < 0 && contains(this.joyEl, t)) role = ROLE_JOY;
    else if (this.lookEl ? contains(this.lookEl, t) : contains(this.canvas, t)) role = ROLE_LOOK;
    if (role === ROLE_NONE) return;
    if (e.cancelable) e.preventDefault();

    let s = this.findSlot(e.pointerId);
    if (s) this.endPointer(e.pointerId, true); // stale (missed up): reset cleanly
    s = this.findSlot(-1);
    if (!s) return;
    s.id = e.pointerId;
    s.role = role;
    s.btn = btn;
    s.x = s.startX = e.clientX;
    s.y = s.startY = e.clientY;
    s.t0 = s.t = e.timeStamp;
    s.speed = 0;
    s.travel = 0;
    try {
      this.root.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone */
    }
    if (role === ROLE_BUTTON) this.buttonDown(btn!);
    else if (role === ROLE_JOY) {
      this.joyPointer = e.pointerId;
      joyStart(this.joy, e.clientX, e.clientY);
      this.emitJoy(true);
    }
  };

  private readonly onPointerMove = (ev: Event): void => {
    const e = ev as PointerEvent;
    const s = this.findSlot(e.pointerId);
    if (!s) return;
    const x = e.clientX;
    const y = e.clientY;
    const dx = x - s.x;
    const dy = y - s.y;
    if (dx === 0 && dy === 0) return;
    const dt = (e.timeStamp - s.t) / 1000;
    s.x = x;
    s.y = y;
    s.t = e.timeStamp;
    const ox = x - s.startX;
    const oy = y - s.startY;
    const far = ox * ox + oy * oy;
    if (far > s.travel) s.travel = far;

    if (s.role === ROLE_JOY) {
      joyMove(this.joy, x, y, JOY_RADIUS);
      this.emitJoy(true);
    } else if (s.role === ROLE_LOOK || (s.role === ROLE_BUTTON && s.btn!.lookDrag)) {
      s.speed = smoothSpeed(s.speed, Math.sqrt(dx * dx + dy * dy), dt);
      if (this.ui) return;
      const set = this.settings;
      const aim = this.aiming;
      const k =
        (aim ? TOUCH_AIM_YAW_PER_PX * set.touchAimSens : TOUCH_YAW_PER_PX * set.touchSens) *
        touchLookGain(s.speed, set.touchAccel, aim);
      this.lookAccX += dx * k;
      this.lookAccY -= dy * k * TOUCH_PITCH_RATIO * (set.invertY ? -1 : 1);
    }
  };

  private readonly onPointerUp = (ev: Event): void => {
    const e = ev as PointerEvent;
    const s = this.findSlot(e.pointerId);
    if (!s) return;
    const tap =
      s.role === ROLE_LOOK &&
      e.timeStamp - s.t0 < TAP_MS &&
      s.travel < TAP_SLOP_PX * TAP_SLOP_PX &&
      !this.ui;
    const x = s.startX;
    const y = s.startY;
    this.endPointer(e.pointerId);
    if (tap) this.onLookTap?.(x, y);
  };

  private readonly onPointerCancel = (ev: Event): void => {
    this.endPointer((ev as PointerEvent).pointerId, true);
  };

  private readonly onLostCapture = (ev: Event): void => {
    // Only our own capture on root; implicit captures moving to root also fire this on the old target.
    if (ev.target !== this.root) return;
    this.endPointer((ev as PointerEvent).pointerId, true);
  };

  private endPointer(id: number, cancelled = false): void {
    const s = this.findSlot(id);
    if (!s || id < 0) return;
    const role = s.role;
    const btn = s.btn;
    s.id = -1;
    s.role = ROLE_NONE;
    s.btn = null;
    try {
      if (this.root.hasPointerCapture?.(id)) this.root.releasePointerCapture(id);
    } catch {
      /* ignore */
    }
    if (role === ROLE_BUTTON && btn) this.buttonUp(btn, cancelled);
    else if (role === ROLE_LOOK && cancelled) this.cancelAim();
    else if (role === ROLE_JOY) {
      this.joyPointer = -1;
      const j = this.joy;
      j.dx = j.dy = j.x = j.y = 0;
      this.emitJoy(false);
    }
  }

  private buttonDown(b: ButtonBinding): void {
    if (++b.count !== 1) return;
    this.touchCount[b.action]++;
    this.st.set(b.action, SRC.TOUCH, true);
    b.onState?.(true);
  }

  private buttonUp(b: ButtonBinding, cancelled: boolean): void {
    if (b.count === 0 || --b.count !== 0) return;
    if (cancelled && (b.action === A_AIM || b.action === A_SKILL)) this.cancelAim();
    if (this.touchCount[b.action] > 0 && --this.touchCount[b.action] === 0) {
      if (cancelled) this.st.cancel(b.action, SRC.TOUCH);
      else this.st.set(b.action, SRC.TOUCH, false);
    }
    b.onState?.(false);
  }

  private emitJoy(active: boolean): void {
    const v = this.joyVis;
    const j = this.joy;
    v.active = active;
    v.originX = j.originX;
    v.originY = j.originY;
    v.dx = j.dx;
    v.dy = j.dy;
    v.radius = JOY_RADIUS;
    this.joyCb?.(v);
  }

  private readonly onBlockable = (e: Event): void => {
    if (e.cancelable && !inUi(e.target)) e.preventDefault();
  };

  private readonly onBlockAlways = (e: Event): void => {
    // iOS pinch-zoom ignores the viewport meta; zooming is never wanted, menus included.
    if (e.cancelable) e.preventDefault();
  };

  // ── keyboard ──

  private readonly onKeyDown = (ev: Event): void => {
    const e = ev as KeyboardEvent;
    if (e.metaKey || e.ctrlKey || isTextEntry(e.target)) return;
    const code = e.code;
    let game = false;
    const mv = MOVE_KEYS.get(code);
    if (mv) {
      this.moveKeys[mv[0]] |= mv[1];
      game = true;
    }
    const kb = KEY_ACTIONS.get(code);
    if (kb) {
      game = true;
      if (kb.action === A_MENU && !e.repeat) {
        const now = e.timeStamp;
        // Esc that just broke pointer lock already produced a menu pulse.
        if (now - this.lastLockLostT >= MENU_DEDUPE_MS) {
          this.lastEscT = now;
          this.st.set(kb.action, kb.bit, true);
        }
      } else this.st.set(kb.action, kb.bit, true);
    }
    if (TAP_HOLD_KEYS.has(code)) {
      game = true;
      if (!this.ui && !this.shiftMask) this.shiftHold.press();
      this.shiftMask |= code === 'ShiftLeft' ? 1 : 2;
    }
    if (!game) return;
    if (!e.repeat) this.setScheme('kbm');
    if (!this.ui && PREVENT_KEYS.has(code)) e.preventDefault();
  };

  private readonly onKeyUp = (ev: Event): void => {
    const e = ev as KeyboardEvent;
    const code = e.code;
    if (code === 'MetaLeft' || code === 'MetaRight') {
      // macOS drops keyups for keys pressed while Cmd is down.
      this.releaseKeyboard();
      return;
    }
    const mv = MOVE_KEYS.get(code);
    if (mv) {
      this.moveKeys[mv[0]] &= ~mv[1];
      this.blockedMoveKeys[mv[0]] &= ~mv[1];
    }
    const kb = KEY_ACTIONS.get(code);
    if (kb) this.st.set(kb.action, kb.bit, false);
    if (TAP_HOLD_KEYS.has(code)) {
      this.shiftMask &= ~(code === 'ShiftLeft' ? 1 : 2);
      if (this.shiftMask === 0) this.endTapHold(this.shiftHold, SRC.HOLD_KEY);
    }
  };

  private endTapHold(th: TapHold, bit: number): void {
    if (th.release()) this.st.pulse(A_DODGE);
    this.st.set(A_SPRINT, bit, false);
  }

  private releaseKeyboard(): void {
    this.st.clearSources(SRC_KEYBOARD);
    this.moveKeys.fill(0);
    this.blockedMoveKeys.fill(0);
    this.shiftMask = 0;
    this.shiftHold.cancel();
  }

  // ── mouse ──

  private inGame(t: EventTarget | null): boolean {
    return (contains(this.root, t) || contains(this.canvas, t)) && !inUi(t) && !this.findButton(t);
  }

  private readonly onMouseDown = (ev: Event): void => {
    const e = ev as MouseEvent;
    if (e.timeStamp - this.lastTouchT < GHOST_MOUSE_MS) return;
    if (this.pointerLocked) {
      this.setScheme('kbm');
      this.mouseButton(e.button, true);
      e.preventDefault();
      return;
    }
    if (!this.inGame(e.target)) return;
    this.setScheme('kbm');
    if (e.button === 1) e.preventDefault(); // no autoscroll
    if (this.ui) return;
    if (this.lockUnavailable || MOUSE_ACTIONS[e.button] === A_AIM) this.mouseButton(e.button, true);
    if (!this.lockUnavailable) this.requestLock();
  };

  private readonly onMouseUp = (ev: Event): void => {
    this.mouseButton((ev as MouseEvent).button, false);
  };

  private mouseButton(b: number, down: boolean): void {
    if (b >= 0 && b < MOUSE_ACTIONS.length) this.st.set(MOUSE_ACTIONS[b], SRC.MOUSE, down);
  }

  private readonly onMouseMove = (ev: Event): void => {
    if (!this.pointerLocked) return;
    const e = ev as MouseEvent;
    if (e.timeStamp - this.lockT < LOCK_SETTLE_MS) return;
    const mx = e.movementX;
    const my = e.movementY;
    const mag = Math.max(Math.abs(mx), Math.abs(my));
    if (mag > MOUSE_SPIKE && this.lastMouseMag < MOUSE_SPIKE_PREV) {
      // Lone huge delta after a still mouse: browser lock glitch, drop it.
      this.lastMouseMag = MOUSE_SPIKE_PREV;
      return;
    }
    this.lastMouseMag = mag;
    if (mag > 2) this.setScheme('kbm');
    if (this.ui) return;
    const set = this.settings;
    const k = this.aiming ? MOUSE_AIM_YAW_PER_PX * set.mouseAimSens : MOUSE_YAW_PER_PX * set.mouseSens;
    this.lookAccX += mx * k;
    this.lookAccY -= my * k * (set.invertY ? -1 : 1);
  };

  private readonly onWheel = (ev: Event): void => {
    const e = ev as WheelEvent;
    if (!this.pointerLocked && (!(contains(this.root, e.target) || contains(this.canvas, e.target)) || inUi(e.target)))
      return;
    if (e.cancelable) e.preventDefault(); // no page scroll / ctrl-wheel zoom
    if (e.ctrlKey || this.ui) return; // trackpad pinch
    if (Math.abs(e.deltaY) + Math.abs(e.deltaX) < 1) return;
    const gap = e.timeStamp - this.lastWheelT;
    this.lastWheelT = e.timeStamp;
    this.setScheme('kbm');
    if (gap > WHEEL_GAP_MS) this.st.pulse(A_SWAP);
  };

  private requestLock(): void {
    const c = this.canvas as LockableElement;
    if (typeof c.requestPointerLock !== 'function') {
      this.lockUnavailable = true;
      return;
    }
    const plain = (): void => {
      try {
        const q = c.requestPointerLock!();
        if (q && typeof q.catch === 'function') q.catch(() => {});
      } catch {
        /* reported through pointerlockerror */
      }
    };
    try {
      // Raw, un-accelerated mouse counts where supported.
      const p = c.requestPointerLock({ unadjustedMovement: true });
      if (p && typeof p.catch === 'function')
        p.catch((err: unknown) => {
          if ((err as { name?: string } | null)?.name === 'NotSupportedError') plain();
        });
    } catch {
      plain();
    }
  }

  private readonly onLockChange = (): void => {
    const locked = this.pointerLocked;
    const now = this.win.performance?.now() ?? 0;
    if (locked) {
      this.lockT = now;
      this.lastMouseMag = 0;
      this.everLocked = true;
      this.lockFailures = 0;
    } else if (this.wasLocked) {
      this.st.clearSources(SRC.MOUSE);
      this.cancelAim();
      if (!this.selfUnlock && !this.ui && !this.disposed) {
        // User broke the lock (Esc / alt-tab): ask the game for its menu.
        this.lastLockLostT = now;
        if (now - this.lastEscT >= MENU_DEDUPE_MS) this.st.pulse(A_MENU);
      }
      this.selfUnlock = false;
    }
    this.wasLocked = locked;
  };

  private readonly onLockError = (): void => {
    if (!this.everLocked && ++this.lockFailures >= 2) this.lockUnavailable = true;
  };

  // ── focus ──

  private readonly onBlur = (): void => {
    this.releaseAll();
  };

  private readonly onVisibility = (): void => {
    if (this.doc.visibilityState === 'hidden') this.releaseAll();
  };

  private readonly onResize = (): void => {
    const wide = this.win.innerWidth >= this.win.innerHeight;
    if (wide === this.wide) return;
    this.wide = wide;
    if (this.scheme === 'touch') {
      this.cancelAim();
      this.cancelPointers();
      this.lookAccX = this.lookAccY = 0;
    }
  };

  // ── gamepad ──

  private readonly onPadConnected = (): void => {
    this.padSeen = true;
  };

  private pollPad(): void {
    if (!this.padSeen || this.doc.visibilityState === 'hidden') return;
    const nav = this.win.navigator;
    if (!nav || typeof nav.getGamepads !== 'function') return;
    const pads = nav.getGamepads();
    let pad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        pad = p;
        if (p.mapping === 'standard') break;
      }
    }
    if (!pad) {
      if (this.padHad) this.releasePad();
      return;
    }
    this.padHad = true;
    const prev = this.padPrev;
    const now = this.padNow;
    const blocked = this.padBlocked;
    const buttons = pad.buttons;
    let activity = false;
    for (let i = 0; i < PAD_BUTTONS; i++) {
      const b = buttons[i];
      let down = false;
      if (b) down = i === PAD.LT || i === PAD.RT ? triggerDown(b.value, prev[i] === 1) : b.pressed;
      now[i] = down ? 1 : 0;
      blocked[i] = down && (blocked[i] || this.padReleasePending) ? 1 : 0;
      if (down && !prev[i] && !blocked[i]) activity = true;
    }
    this.padReleasePending = false;
    for (let i = 0; i < PAD_ACTIONS.length; i++) {
      const pb = PAD_ACTIONS[i];
      this.st.set(pb.action, pb.bit, now[pb.button] === 1 && !blocked[pb.button]);
    }
    if (now[PAD.B] && !prev[PAD.B] && !blocked[PAD.B] && !this.ui) this.padBHold.press();
    else if (!now[PAD.B] && prev[PAD.B]) this.endTapHold(this.padBHold, SRC.HOLD_PAD);

    const ax = pad.axes;
    const mm = shapeStick(ax[0] ?? 0, ax[1] ?? 0, PAD_MOVE_DEAD, PAD_MOVE_OUTER, false, this.padMove);
    const lm = shapeStick(ax[2] ?? 0, ax[3] ?? 0, PAD_LOOK_DEAD, PAD_LOOK_OUTER, true, this.padLook);
    this.padMoveBlocked = this.padMoveBlocked && mm > 0;
    this.padLookBlocked = this.padLookBlocked && lm > 0;
    if (this.padMoveBlocked) this.padMove.x = this.padMove.y = 0;
    if (this.padLookBlocked) this.padLook.x = this.padLook.y = 0;
    // L3 toggles sprint until the stick comes back to rest.
    if (now[PAD.L3] && !prev[PAD.L3] && !blocked[PAD.L3] && !this.ui) this.padSprintLatch = !this.padSprintLatch;
    if (this.padMoveBlocked || mm < PAD_SPRINT_STOP) this.padSprintLatch = false;
    this.st.set(A_SPRINT, SRC.PAD2, this.padSprintLatch);

    if (activity || (!this.padMoveBlocked && mm > 0.3) || (!this.padLookBlocked && lm > 0.3)) this.setScheme('gamepad');
    prev.set(now);
  }

  private releasePad(): void {
    if (this.padHad && this.scheme === 'gamepad') this.cancelAim();
    this.st.clearSources(SRC_GAMEPAD);
    this.padPrev.fill(0);
    this.padMove.x = this.padMove.y = 0;
    this.padLook.x = this.padLook.y = 0;
    this.padBHold.cancel();
    this.padSprintLatch = false;
    this.padHad = false;
    this.padReleasePending = this.padMoveBlocked = this.padLookBlocked = true;
  }

  // ── gyro ──

  private readonly onMotion = (ev: Event): void => {
    const e = ev as DeviceMotionEvent;
    const rr = e.rotationRate;
    if (!rr || rr.beta == null || rr.gamma == null) return;
    if (!this.gyroSeen) {
      this.gyroSeen = true;
      const r = this.gyroResolve;
      this.gyroResolve = null;
      r?.(true);
    }
    const t = e.timeStamp;
    const last = this.lastMotionT;
    this.lastMotionT = t;
    if (last < 0) return;
    const set = this.settings;
    if (!set.gyroAim || !this.aiming || this.ui) return;
    let dt = (t - last) / 1000;
    if (dt <= 0) return;
    if (dt > 0.05) dt = 0.05;
    const so = this.win.screen?.orientation;
    const angle = so ? so.angle : ((this.win as Window & { orientation?: number }).orientation ?? 0);
    const g = gyroToLook(rr.beta, rr.gamma, angle, this.gyroTmp);
    // invertY is deliberately not applied: tilting the phone up always looks up.
    const k = DEG * dt * (set.gyroSens ?? 1);
    this.lookAccX += g.x * k;
    this.lookAccY += g.y * k;
  };
}
