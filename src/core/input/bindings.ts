/**
 * Default device bindings (pure data). Keyboard uses `KeyboardEvent.code`
 * (physical position, so WASD works on AZERTY too).
 */
import { ACTION_ID, SRC, type Action } from './actions';

export interface KeyBinding {
  readonly action: number;
  readonly bit: number;
}

function kb(action: Action, bit: number = SRC.KEY): KeyBinding {
  return { action: ACTION_ID[action], bit };
}

/** Key code -> action. Shift is special (tap = dodge, hold = sprint), see TAP_HOLD_KEYS. */
export const KEY_ACTIONS: ReadonlyMap<string, KeyBinding> = new Map([
  ['Space', kb('jump')],
  ['KeyK', kb('attack')],
  ['KeyQ', kb('skill')],
  ['KeyE', kb('skill2')],
  ['KeyF', kb('interact')],
  ['KeyR', kb('board')],
  ['Tab', kb('lock')],
  ['KeyX', kb('swap')],
  ['Digit1', kb('use')],
  ['Numpad1', kb('use', SRC.KEY2)],
  ['KeyM', kb('map')],
  ['KeyB', kb('bag')],
  ['KeyI', kb('bag', SRC.KEY2)],
  ['KeyL', kb('quests')],
  ['KeyJ', kb('quests', SRC.KEY2)],
  ['KeyC', kb('char')],
  ['KeyY', kb('reach')],
  ['KeyU', kb('quiet')],
  ['Escape', kb('menu')],
]);

export const TAP_HOLD_KEYS: ReadonlySet<string> = new Set(['ShiftLeft', 'ShiftRight']);

export const MOVE_FWD = 0;
export const MOVE_BACK = 1;
export const MOVE_LEFT = 2;
export const MOVE_RIGHT = 3;

/** Key code -> [direction, bit]. Two bits so W and ArrowUp overlap cleanly. */
export const MOVE_KEYS: ReadonlyMap<string, readonly [number, number]> = new Map([
  ['KeyW', [MOVE_FWD, 1]],
  ['ArrowUp', [MOVE_FWD, 2]],
  ['KeyS', [MOVE_BACK, 1]],
  ['ArrowDown', [MOVE_BACK, 2]],
  ['KeyA', [MOVE_LEFT, 1]],
  ['ArrowLeft', [MOVE_LEFT, 2]],
  ['KeyD', [MOVE_RIGHT, 1]],
  ['ArrowRight', [MOVE_RIGHT, 2]],
] as const);

/** Keys whose browser default (focus move, page scroll) is suppressed during gameplay. */
export const PREVENT_KEYS: ReadonlySet<string> = new Set([
  'Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);

/** Mouse button -> action (0 LMB, 1 middle, 2 RMB). */
export const MOUSE_ACTIONS: readonly number[] = [
  ACTION_ID.attack,
  ACTION_ID.lock,
  ACTION_ID.aim,
];

/** Standard-mapping gamepad button indices. */
export const PAD = {
  A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7,
  SELECT: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15,
} as const;

export interface PadBinding {
  readonly button: number;
  readonly action: number;
  readonly bit: number;
}

function pb(button: number, action: Action, bit: number = SRC.PAD): PadBinding {
  return { button, action: ACTION_ID[action], bit };
}

/** Direct button bindings. B (tap dodge / hold sprint) and L3 (sprint toggle) are handled in code. */
export const PAD_ACTIONS: readonly PadBinding[] = [
  pb(PAD.A, 'jump'),
  pb(PAD.X, 'attack'),
  pb(PAD.RT, 'attack', SRC.PAD2),
  pb(PAD.Y, 'skill'),
  pb(PAD.RB, 'skill2'),
  pb(PAD.LB, 'board'),
  pb(PAD.LT, 'aim'),
  pb(PAD.UP, 'swap'),
  pb(PAD.DOWN, 'use'),
  pb(PAD.LEFT, 'interact'),
  pb(PAD.R3, 'lock'),
  pb(PAD.START, 'menu'),
  pb(PAD.SELECT, 'map'),
];
