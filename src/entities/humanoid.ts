/**
 * The people of the Reach: one parametric storybook figure used for the
 * hero, every villager and every pirate, with a procedural animator.
 */
import { Object3D, Vector3 } from 'three';
import { tailoredBody, skinSeams } from './people/body';
import { plantBoots } from './board/stance';
import type { GroundGait } from './movement/gait';
import { Delivery } from './people/delivery';
import { perform } from './people/expressions';
import { Pose, Rig, kf, type BoneSpec } from './rig';
import { clamp, damp, lerp, smoothstep } from '../util/noise';

export type Hat = 'none' | 'aviator' | 'straw' | 'tricorn' | 'bandana' | 'hood' | 'cap' | 'helm';
export type Hair = 'short' | 'tuft' | 'long' | 'bun' | 'bald' | 'tail';

export interface HumanLook {
  id?: string;
  outfit?: 'road' | 'courier' | 'warden';
  height?: number;
  /** 1 = slim, 1.5 = brute. */
  bulk?: number;
  skin: number;
  hair: number;
  hairStyle?: Hair;
  top: number;
  trim: number;
  pants: number;
  boots: number;
  scarf?: number;
  cape?: number;
  hat?: Hat;
  hatColor?: number;
  beard?: number;
  apron?: number;
  eyepatch?: boolean;
  /** Long coat tails (captains). */
  coat?: number;
  pauldron?: number;
  belly?: number;
  gloves?: number;
  goggles?: boolean;
  bandolier?: number;
}

export const B = {
  ROOT: 0, HIPS: 1, SPINE: 2, CHEST: 3, HEAD: 4,
  ARML: 5, FOREL: 6, HANDL: 7, ARMR: 8, FORER: 9, HANDR: 10,
  LEGL: 11, SHINL: 12, FOOTL: 13, LEGR: 14, SHINR: 15, FOOTR: 16,
  SC1: 17, SC2: 18, SC3: 19, CP1: 20, CP2: 21, HAIR: 22,
} as const;


const SPECS: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'hips', parent: 'root', pos: [0, 0.93, 0] },
  { name: 'spine', parent: 'hips', pos: [0, 1.06, 0] },
  { name: 'chest', parent: 'spine', pos: [0, 1.22, 0] },
  { name: 'head', parent: 'chest', pos: [0, 1.47, 0] },
  { name: 'armL', parent: 'chest', pos: [0.215, 1.4, 0] },
  { name: 'foreL', parent: 'armL', pos: [0.235, 1.14, 0] },
  { name: 'handL', parent: 'foreL', pos: [0.245, 0.9, 0] },
  { name: 'armR', parent: 'chest', pos: [-0.215, 1.4, 0] },
  { name: 'foreR', parent: 'armR', pos: [-0.235, 1.14, 0] },
  { name: 'handR', parent: 'foreR', pos: [-0.245, 0.9, 0] },
  { name: 'legL', parent: 'hips', pos: [0.1, 0.9, 0] },
  { name: 'shinL', parent: 'legL', pos: [0.105, 0.5, 0] },
  { name: 'footL', parent: 'shinL', pos: [0.105, 0.09, 0] },
  { name: 'legR', parent: 'hips', pos: [-0.1, 0.9, 0] },
  { name: 'shinR', parent: 'legR', pos: [-0.105, 0.5, 0] },
  { name: 'footR', parent: 'shinR', pos: [-0.105, 0.09, 0] },
  { name: 'sc1', parent: 'chest', pos: [0, 1.44, -0.13] },
  { name: 'sc2', parent: 'sc1', pos: [0, 1.4, -0.4] },
  { name: 'sc3', parent: 'sc2', pos: [0, 1.36, -0.68] },
  { name: 'cp1', parent: 'chest', pos: [0, 1.4, -0.14] },
  { name: 'cp2', parent: 'cp1', pos: [0, 1.0, -0.2] },
  { name: 'hair', parent: 'head', pos: [0, 1.66, -0.12] },
  { name: 'lidL', parent: 'head', pos: [.041, 1.611, .100] },
  { name: 'lidR', parent: 'head', pos: [-.041, 1.611, .100] },
  { name: 'irisL', parent: 'lidL', pos: [.039, 1.611, .103] },
  { name: 'irisR', parent: 'lidR', pos: [-.039, 1.611, .103] },
  { name: 'browL', parent: 'head', pos: [.041, 1.638, .102] },
  { name: 'browR', parent: 'head', pos: [-.041, 1.638, .102] },
  { name: 'jaw', parent: 'head', pos: [0, 1.538, .103] },
  { name: 'smileL', parent: 'head', pos: [.0305, 1.539, .095] },
  { name: 'smileR', parent: 'head', pos: [-.0305, 1.539, .095] },
];
const N_BONES = SPECS.length;

export type HumanMode = 'foot' | 'board' | 'dive' | 'glide' | 'sit' | 'dead' | 'pilot';

export interface HumanAnim {
  /** Horizontal speed m/s. */
  speed: number;
  grounded: boolean;
  vy: number;
  mode: HumanMode;
  /** Current action overlay id ('' = none) and its 0..1 progress. */
  action: string;
  actionT: number;
  /** Sideways lean for turns / board carving, -1..1. */
  lean: number;
  /** Board/dive pitch, -1..1. */
  pitch: number;
  /** Head look yaw/pitch offsets (radians). */
  lookYaw: number;
  lookPitch: number;
  /** 0..1: weapon raised and ready. */
  guard: number;
  /** Seconds since last hurt; small = flinch. */
  hurt: number;
  /** Wind speed felt by cloth, 0..1+. */
  wind: number;
  /** 0..1 strafing sideways (-1 left, 1 right) relative to facing. */
  strafe: number;
  talking: boolean;
  line?: string;
  indicate?: number;
  /** Stride length scale. */
  stride: number;
}

export function defaultAnim(): HumanAnim {
  return { speed: 0, grounded: true, vy: 0, mode: 'foot', action: '', actionT: 0, lean: 0, pitch: 0, lookYaw: 0, lookPitch: 0, guard: 0, hurt: 9, wind: 0.3, strafe: 0, talking: false, stride: 1 };
}

type ActionFn = (p: Pose, t: number) => void;
const UPPER = [B.SPINE, B.CHEST, B.HEAD, B.ARML, B.FOREL, B.HANDL, B.ARMR, B.FORER, B.HANDR];
const ALL = Array.from({ length: 17 }, (_, i) => i);

interface ActionDef {
  fn: ActionFn;
  bones: readonly number[];
}

/** Right arm raised to the side and swept around the body. */
function sweep(p: Pose, t: number, from: number, to: number, hit0: number, hit1: number, tilt = 0): void {
  const y = kf(t, [[0, from * 0.5], [hit0, from], [hit1, to], [1, to * 0.6]]);
  const tw = kf(t, [[0, 0], [hit0, from * 0.45], [hit1, to * 0.5], [1, 0.1 * to]]);
  p.set(B.HIPS, 0, tw * 0.45, 0);
  p.set(B.SPINE, 0.12, tw * 0.5, tilt * 0.3);
  p.set(B.CHEST, 0.1, tw * 0.7, tilt * 0.4);
  p.set(B.HEAD, -0.1, -tw * 0.8, 0);
  p.set(B.ARMR, 0, y, -1.3 + tilt);
  p.set(B.FORER, kf(t, [[0, -0.9], [hit0, -1.1], [hit1, -0.15], [1, -0.5]]), 0, 0);
  p.set(B.HANDR, 0, 0, kf(t, [[0, 0], [hit0, -0.3], [hit1, 0.3], [1, 0]]));
  p.set(B.ARML, 0.3, 0, 0.5 + Math.abs(tw) * 0.3);
  p.set(B.FOREL, -0.9, 0, 0);
  p.off.set(0, -0.06 - 0.05 * Math.sin(t * Math.PI), kf(t, [[0, 0], [hit1, 0.12], [1, 0.04]]));
  p.set(B.LEGL, -0.45, 0, 0.1);
  p.set(B.SHINL, 0.6, 0, 0);
  p.set(B.LEGR, 0.4, 0, -0.1);
  p.set(B.SHINR, 0.35, 0, 0);
}

function overhead(p: Pose, t: number, hit0: number, hit1: number, twoHand: boolean): void {
  const a = kf(t, [[0, -0.6], [hit0, -3.0], [hit1, -0.9], [1, -0.5]]);
  const lean = kf(t, [[0, 0], [hit0, -0.35], [hit1, 0.55], [1, 0.15]]);
  p.set(B.SPINE, lean * 0.6, 0, 0);
  p.set(B.CHEST, lean * 0.6, 0, 0);
  p.set(B.HEAD, -lean * 0.5, 0, 0);
  p.set(B.ARMR, a, 0, -0.15);
  p.set(B.FORER, kf(t, [[0, -1.2], [hit0, -1.5], [hit1, -0.2], [1, -0.6]]), 0, 0);
  if (twoHand) {
    p.set(B.ARML, a, 0, 0.15);
    p.set(B.FOREL, kf(t, [[0, -1.2], [hit0, -1.5], [hit1, -0.3], [1, -0.6]]), 0, 0);
  } else {
    p.set(B.ARML, 0.5, 0, 0.6);
    p.set(B.FOREL, -0.7, 0, 0);
  }
  p.off.set(0, kf(t, [[0, 0], [hit0, 0.06], [hit1, -0.2], [1, -0.05]]), kf(t, [[0, 0], [hit1, 0.16], [1, 0.05]]));
  p.set(B.LEGL, -0.6, 0, 0.08);
  p.set(B.SHINL, 0.9, 0, 0);
  p.set(B.LEGR, 0.35, 0, -0.08);
  p.set(B.SHINR, 0.6, 0, 0);
}

function spin(p: Pose, t: number, turns: number, low: number): void {
  const a = kf(t, [[0, 0], [0.12, -0.5], [0.8, Math.PI * 2 * turns], [1, Math.PI * 2 * turns]]);
  p.set(B.ROOT, 0, a, 0);
  p.set(B.SPINE, 0.2, 0.3, 0);
  p.set(B.CHEST, 0.1, 0.4, 0);
  p.set(B.ARMR, 0, 0.5, -1.45);
  p.set(B.FORER, -0.1, 0, 0);
  p.set(B.ARML, 0, -0.3, 1.2);
  p.set(B.FOREL, -0.4, 0, 0);
  p.off.set(0, -low * Math.sin(Math.min(1, t * 1.2) * Math.PI), 0);
  p.set(B.LEGL, -0.5, 0, 0.25);
  p.set(B.SHINL, 0.8, 0, 0);
  p.set(B.LEGR, 0.2, 0, -0.25);
  p.set(B.SHINR, 0.5, 0, 0);
}

const ACTIONS: Record<string, ActionDef> = {
  // Harrow loses the gale. Let the sword arm trail during the fall,
  // then take the weight on the planted left boot and the right knee.
  galeThrow: {
    bones: ALL,
    fn: (p,t) => {
      const back=Math.sin(Math.PI*t),reach=Math.sin(Math.PI*Math.sqrt(t));
      p.set(B.ROOT,-.26*back,.33*back,.19*back);
      p.set(B.SPINE,-.31*back+.19*t,-.34*reach,-.11*back);
      p.set(B.CHEST,-.32*reach+.12*t,.12*back,.24*back);
      p.set(B.HEAD,.29*back,.19*reach,.13*back);
      p.set(B.LEGL,-.25-.36*reach-1.05*t*t,.11,.2);
      p.set(B.SHINL,.42+.52*reach+.88*t*t);
      p.set(B.FOOTL,-.14,.21);
      p.set(B.LEGR,.45*back-.06*t,-.16,-.22);
      p.set(B.SHINR,.46+1.12*Math.sqrt(t));
      p.set(B.FOOTR,.32);
      p.set(B.ARML,.16-.83*t,-.09,1.22+reach);
      p.set(B.FOREL,-.44-.51*back);
      p.set(B.ARMR,.29+.49*back,.17,-.83-.87*reach);
      p.set(B.FORER,-.92+.62*back);
    },
  },
  galeKneel: {
    bones: ALL,
    fn: (p,t) => {
      const k=smoothstep(.0,.024,t)*(1-smoothstep(.94,1,t));
      const shock=Math.sin(Math.PI*Math.min(1,t*19));
      const breath=.046*Math.sin(t*Math.PI*9)*k;
      const lead=.95+.1*shock;
      p.off.set(.027*k,-.368*k-.033*shock,-.065*k);
      p.set(B.SPINE,(.31+.18*shock)*k+breath,.19*k,-.085*k);
      p.set(B.CHEST,.27*k+breath,-.26*k,.073*k);
      p.set(B.HEAD,k*(.21-.486*smoothstep(.68,.96,t))+breath,-.14*k,.073*k);
      p.set(B.LEGL,-1.44*k*lead,.15*k,.27*k);
      p.set(B.SHINL,1.583*k);
      p.set(B.FOOTL,-.215*k,.19*k,-.083*k);
      p.set(B.LEGR,-.082*k,-.29*k,-.184*k);
      p.set(B.SHINR,1.564*k);
      p.set(B.FOOTR,-.19*k,0,.157*k);
      p.set(B.ARML,-.37*k,.1*k,.31*k);
      p.set(B.FOREL,-.7*k,.26*k,-.42*k);
      p.set(B.ARMR,.25*k,-.19*k,-.74*k);
      p.set(B.FORER,-1.21*k,-.24*k,.2*k);
    },
  },
  // war fan
  fan1: { bones: ALL, fn: (p, t) => sweep(p, t, -0.7, 1.9, 0.28, 0.5) },
  fan2: { bones: ALL, fn: (p, t) => sweep(p, t, 2.0, -0.8, 0.26, 0.48, 0.25) },
  fan3: {
    bones: ALL,
    fn: (p, t) => {
      // rising diagonal that lifts off the toes
      const a = kf(t, [[0, 0.5], [0.3, 0.9], [0.5, -2.7], [1, -1.6]]);
      p.set(B.ARMR, a, 0.3, -0.35);
      p.set(B.FORER, kf(t, [[0, -0.8], [0.3, -0.6], [0.5, -0.1], [1, -0.6]]), 0, 0);
      p.set(B.SPINE, kf(t, [[0, 0.2], [0.3, 0.45], [0.5, -0.25], [1, 0]]), -0.2, 0);
      p.set(B.CHEST, kf(t, [[0, 0.1], [0.3, 0.3], [0.5, -0.3], [1, 0]]), -0.3, 0);
      p.set(B.ARML, 0.6, 0, 0.7);
      p.set(B.FOREL, -0.6, 0, 0);
      p.off.set(0, kf(t, [[0, -0.1], [0.3, -0.2], [0.55, 0.1], [1, 0]]), 0.1);
      p.set(B.LEGL, -0.3, 0, 0.1);
      p.set(B.SHINL, kf(t, [[0, 0.5], [0.3, 0.9], [0.55, 0.1], [1, 0.3]]), 0, 0);
      p.set(B.LEGR, 0.3, 0, -0.1);
      p.set(B.SHINR, kf(t, [[0, 0.4], [0.3, 0.8], [0.55, 0.1], [1, 0.3]]), 0, 0);
    },
  },
  fan4: { bones: ALL, fn: (p, t) => spin(p, t, 1, 0.14) },
  gust: {
    bones: ALL,
    fn: (p, t) => {
      // draw the fan back across the body, then throw the whole wind forward
      const a = kf(t, [[0, 0.2], [0.3, 0.9], [0.48, -1.75], [1, -1.3]]);
      const tw = kf(t, [[0, 0], [0.3, -0.8], [0.48, 0.5], [1, 0.1]]);
      p.set(B.HIPS, 0, tw * 0.4, 0);
      p.set(B.SPINE, kf(t, [[0, 0], [0.3, -0.2], [0.5, 0.45], [1, 0.1]]), tw * 0.5, 0);
      p.set(B.CHEST, 0.1, tw * 0.6, 0);
      p.set(B.HEAD, -0.15, -tw, 0);
      p.set(B.ARMR, a, kf(t, [[0, 0], [0.3, -0.6], [0.48, 0.25], [1, 0.1]]), -0.5);
      p.set(B.FORER, kf(t, [[0, -1], [0.3, -1.6], [0.48, -0.05], [1, -0.4]]), 0, 0);
      p.set(B.ARML, kf(t, [[0, 0], [0.3, 0.3], [0.48, -1.5], [1, -0.8]]), 0, 0.35);
      p.set(B.FOREL, kf(t, [[0, -0.6], [0.48, -0.2], [1, -0.5]]), 0, 0);
      p.off.set(0, kf(t, [[0, 0], [0.3, -0.16], [0.5, -0.08], [1, 0]]), kf(t, [[0, 0], [0.3, -0.1], [0.5, 0.22], [1, 0.06]]));
      p.set(B.LEGL, -0.7, 0, 0.1);
      p.set(B.SHINL, 0.95, 0, 0);
      p.set(B.LEGR, 0.5, 0, -0.1);
      p.set(B.SHINR, 0.5, 0, 0);
    },
  },
  // glaive
  glaive1: { bones: ALL, fn: (p, t) => { sweep(p, t, -1.0, 2.1, 0.36, 0.58); p.set(B.ARML, -0.9, 0.6, 0.2); p.set(B.FOREL, -1.3, 0, 0); } },
  glaive2: { bones: ALL, fn: (p, t) => { sweep(p, t, 2.2, -1.0, 0.34, 0.56, 0.2); p.set(B.ARML, -0.9, 0.2, 0.3); p.set(B.FOREL, -1.2, 0, 0); } },
  glaive3: { bones: ALL, fn: (p, t) => overhead(p, t, 0.42, 0.6, true) },
  whirl: { bones: ALL, fn: (p, t) => spin(p, t, 2, 0.2) },
  maul1: { bones: ALL, fn: (p, t) => overhead(p, t, 0.5, 0.66, true) },
  maul2: { bones: ALL, fn: (p, t) => { sweep(p, t, -1.2, 2.2, 0.45, 0.66, -0.3); p.set(B.ARML, -1.0, 0.5, 0.2); p.set(B.FOREL, -1.2, 0, 0); } },
  // pirates
  slash1: { bones: UPPER, fn: (p, t) => sweep(p, t, -0.6, 1.7, 0.45, 0.62) },
  slash2: { bones: UPPER, fn: (p, t) => sweep(p, t, 1.8, -0.6, 0.4, 0.6, 0.2) },
  slash3: { bones: UPPER, fn: (p, t) => overhead(p, t, 0.45, 0.62, false) },
  slam: { bones: ALL, fn: (p, t) => overhead(p, t, 0.6, 0.74, true) },
  aim: {
    bones: UPPER,
    fn: (p) => {
      p.set(B.SPINE, 0, -0.5, 0);
      p.set(B.CHEST, 0, -0.5, 0);
      p.set(B.HEAD, 0, 0.9, 0);
      p.set(B.ARMR, -1.45, 0.95, -0.1);
      p.set(B.FORER, -0.1, 0, 0);
      p.set(B.ARML, -1.2, -0.2, 0.3);
      p.set(B.FOREL, -1.0, 0, 0);
    },
  },
  shoot: {
    bones: UPPER,
    fn: (p, t) => {
      const k = kf(t, [[0, 0], [0.12, 1], [1, 0]]);
      p.set(B.SPINE, -0.1 * k, -0.5, 0);
      p.set(B.CHEST, -0.1 * k, -0.5, 0);
      p.set(B.HEAD, 0, 0.9, 0);
      p.set(B.ARMR, -1.45 - 0.5 * k, 0.95, -0.1);
      p.set(B.FORER, -0.1 - 0.4 * k, 0, 0);
      p.set(B.ARML, -1.2, -0.2, 0.3);
      p.set(B.FOREL, -1.0, 0, 0);
    },
  },
  throw: {
    bones: UPPER,
    fn: (p, t) => {
      const a = kf(t, [[0, -0.5], [0.45, -3.3], [0.65, -1.0], [1, -0.4]]);
      p.set(B.SPINE, kf(t, [[0, 0], [0.45, -0.3], [0.65, 0.35], [1, 0]]), 0, 0);
      p.set(B.CHEST, 0, kf(t, [[0, 0], [0.45, -0.5], [0.65, 0.4], [1, 0]]), 0);
      p.set(B.ARMR, a, 0, -0.3);
      p.set(B.FORER, kf(t, [[0, -1], [0.45, -1.9], [0.65, -0.1], [1, -0.5]]), 0, 0);
      p.set(B.ARML, -0.6, 0, 0.5);
      p.set(B.FOREL, -0.5, 0, 0);
    },
  },
  dodge: {
    bones: ALL,
    fn: (p, t) => {
      const k = Math.sin(Math.min(1, t * 1.15) * Math.PI);
      p.set(B.SPINE, 0.75 * k, 0, 0);
      p.set(B.CHEST, 0.35 * k, 0, 0);
      p.set(B.HEAD, -0.6 * k, 0, 0);
      p.set(B.ARML, 0.9 * k, 0, 0.4);
      p.set(B.ARMR, 0.9 * k, 0, -0.4);
      p.set(B.FOREL, -0.6, 0, 0);
      p.set(B.FORER, -0.6, 0, 0);
      p.set(B.LEGL, -1.1 * k, 0, 0.05);
      p.set(B.SHINL, 1.2 * k, 0, 0);
      p.set(B.LEGR, 0.5 * k, 0, -0.05);
      p.set(B.SHINR, 0.9 * k, 0, 0);
      p.off.set(0, -0.3 * k, 0);
    },
  },
  hurt: {
    bones: UPPER,
    fn: (p, t) => {
      const k = kf(t, [[0, 0], [0.2, 1], [1, 0]]);
      p.set(B.SPINE, -0.35 * k, 0.2 * k, 0);
      p.set(B.CHEST, -0.3 * k, 0.3 * k, 0);
      p.set(B.HEAD, 0.4 * k, 0, 0.2 * k);
      p.set(B.ARML, 0.2, 0, 0.9 * k + 0.1);
      p.set(B.ARMR, 0.2, 0, -0.9 * k - 0.1);
      p.set(B.FOREL, -0.8 * k, 0, 0);
      p.set(B.FORER, -0.8 * k, 0, 0);
    },
  },
  interact: {
    bones: UPPER,
    fn: (p, t) => {
      const k = Math.sin(t * Math.PI);
      p.set(B.SPINE, 0.25 * k, 0, 0);
      p.set(B.ARMR, -1.2 * k, 0, -0.1);
      p.set(B.FORER, -0.5 * k, 0, 0);
    },
  },
  cheer: {
    bones: UPPER,
    fn: (p, t) => {
      const k = Math.sin(Math.min(1, t * 1.3) * Math.PI);
      p.set(B.SPINE, -0.2 * k, 0, 0);
      p.set(B.HEAD, -0.3 * k, 0, 0);
      p.set(B.ARML, -0.3 * k, 0, 2.6 * k);
      p.set(B.ARMR, -0.3 * k, 0, -2.6 * k);
      p.set(B.FOREL, -0.3, 0, 0);
      p.set(B.FORER, -0.3, 0, 0);
    },
  },
  wave: {
    bones: [B.ARMR, B.FORER, B.HANDR],
    fn: (p, t) => {
      const k = Math.sin(Math.min(1, t * 1.2) * Math.PI);
      p.set(B.ARMR, 0, 0, -2.5 * k);
      p.set(B.FORER, -0.4 * k, 0, Math.sin(t * 22) * 0.4 * k);
    },
  },
  /** Mounting the board: a hop and a twist. */
  mount: {
    bones: ALL,
    fn: (p, t) => {
      const k = Math.sin(t * Math.PI);
      p.off.set(0, 0.25 * k, 0);
      p.set(B.LEGL, -0.9 * k, 0, 0.2);
      p.set(B.SHINL, 1.3 * k, 0, 0);
      p.set(B.LEGR, -0.6 * k, 0, -0.2);
      p.set(B.SHINR, 1.2 * k, 0, 0);
      p.set(B.ARML, 0, 0, 1.3 * k);
      p.set(B.ARMR, 0, 0, -1.3 * k);
    },
  },
};

export class Humanoid {
  readonly rig: Rig;
  readonly root: Object3D;
  /** Attach points. */
  readonly gripR = new Object3D();
  readonly gripL = new Object3D();
  readonly back = new Object3D();
  readonly hip = new Object3D();
  readonly anim = defaultAnim();
  readonly delivery = new Delivery();
  /** Weight toward a craft pose and the lateral position of the stroke. */
  work = 0;
  stroke = 0;
  handover = 0;
  readonly look: HumanLook;
  private base: Pose;
  private act: Pose;
  private phase = 0;
  private time: number;
  private actW = 0;
  private lastAction = '';
  private airBlend = 0;
  private moveBlend = 0;
  private modeBlend: Record<HumanMode, number> = { foot: 1, board: 0, dive: 0, glide: 0, sit: 0, dead: 0, pilot: 0 };
  private lastPos = new Vector3();
  private velSmooth = new Vector3();
  private hasScarf: boolean;
  readonly scale: number;
  private close: boolean;
  private cutKey(): string {
    return (this.close ? 'cast:' : 'crowd:') + JSON.stringify(this.look);
  }

  setDetail(close: boolean, outfit = this.look.outfit): void {
    if (this.close === close && this.look.outfit === outfit) return;
    this.close = close;
    this.look.outfit = outfit;
    this.rig.reskin(this.cutKey(), (b, joint) => tailoredBody(b, joint, this.look, close), skinSeams);
  }

  constructor(look: HumanLook, phase = Math.random() * 10) {
    this.time = phase;
    this.look = { ...look };
    this.close = look.id === 'warden';
    this.rig = new Rig(SPECS, (b, joint) => tailoredBody(b, joint, this.look, this.close), { cacheKey: this.cutKey(), finish: skinSeams });
    const mesh = this.rig.mesh;
    mesh.boundingSphere = mesh.geometry.boundingSphere!.clone();
    mesh.boundingSphere.center.set(0, .98, 0);
    mesh.boundingSphere.radius = 1.95;
    mesh.frustumCulled = true;
    this.root = this.rig.root;
    this.scale = look.height ?? 1;
    this.rig.mesh.scale.setScalar(this.scale);
    this.base = new Pose(N_BONES);
    this.act = new Pose(N_BONES);
    this.hasScarf = look.scarf !== undefined;
    // weapons are modelled with the blade along +Y and held with the blade pointing forward
    const hr = this.rig.bone('handR');
    this.gripR.position.set(0, -0.03, 0.01);
    this.gripR.rotation.set(Math.PI / 2, 0, 0);
    hr.add(this.gripR);
    const hl = this.rig.bone('handL');
    this.gripL.position.set(0, -0.03, 0.01);
    this.gripL.rotation.set(Math.PI / 2, 0, 0);
    hl.add(this.gripL);
    const chest = this.rig.bone('chest');
    this.back.position.set(0, 0.12, -0.17);
    this.back.rotation.set(0, 0, 0.6);
    chest.add(this.back);
    const hips = this.rig.bone('hips');
    this.hip.position.set(0.19, 0.08, -0.02);
    hips.add(this.hip);
  }

  /** Is the current action overlay playing? */
  hasAction(name: string): boolean {
    return name in ACTIONS;
  }

  update(dt: number, gait?: GroundGait): void {
    const a = this.anim;
    this.time += dt;
    const t = this.time;
    const p = this.base.clear();

    // blend weights
    for (const k in this.modeBlend) {
      const m = k as HumanMode;
      this.modeBlend[m] = damp(this.modeBlend[m], a.mode === m ? 1 : 0, 12, dt);
    }
    const speed = gait?.active ? gait.speed : a.speed;
    const run = clamp((gait?.active ? gait.pace : speed) / 6.5, 0, 1.25);
    this.moveBlend = damp(this.moveBlend, a.grounded ? smoothstep(0.15, 1.4, speed) : 0, 14, dt);
    this.airBlend = damp(this.airBlend, a.grounded ? 0 : 1, a.grounded ? 18 : 9, dt);
    const stride = a.stride;
    if (gait?.active) this.phase = gait.arms;
    else this.phase += dt * (3.2 + Math.min(a.speed, 9) * 1.28) * (a.speed > 0.15 ? 1 : 0) / Math.max(0.6, stride);
    const ph = this.phase;
    const s = Math.sin(ph);
    const c = Math.cos(ph);

    // ── idle ──
    const br = Math.sin(t * 1.7);
    const restShift = Math.sin(t*.78 + .96)*.49+.42;
    p.set(B.SPINE, 0.019 + br * 0.012, -.085 + .018*restShift, -.04*restShift);
    p.set(B.CHEST, 0.015 + br * 0.014, -.065, -.012*restShift);
    p.set(B.HEAD, -.033 - br*.012, .127 + Math.sin(t * 0.37) * .089, .024 + br*.012);
    p.set(B.ARML, .138, -.158, .112+br*.016);
    p.set(B.ARMR, .10, .092, -.101-br*.012);
    p.set(B.FOREL, -.37, -.032, -.098);
    p.set(B.FORER, -.25, .04, .105);
    p.set(B.LEGL, -.119, .175, .081);
    p.set(B.LEGR, .044, -.214, -.066);
    p.set(B.SHINL, .136, 0, 0);
    p.set(B.SHINR, 0.06, 0, 0);
    p.off.set(-.014*restShift, -.010 + br*.003, 0);
    const read = this.delivery;
    read.advance(a.line ?? '', a.talking, this.look.id ?? '', dt);
    if (read.attention > .001) {
      const { gesture, nod, tilt, accent, attention } = read;
      const cross = a.indicate ?? 0;
      const marshal = this.look.id === 'oda';
      const indicate = marshal && a.line?.includes('Brisa') ? 0 : read.indicate;
      const guide = this.look.id === 'maren' || this.look.id === 'pim';
      // The kite constrains Oda's right hand through the toss. Her
      // sleeve stays pinned as she opens her free palm afterwards.
      const left = !marshal && (guide || this.look.id === 'nan');
      const side = left ? 1 : -1;
      const reach = (.76 * indicate + gesture * .74) * (1 - this.handover);
      const arc = left ? B.ARML : B.ARMR;
      const elbow = left ? B.FOREL : B.FORER;
      const hand = left ? B.HANDL : B.HANDR;
      p.add(arc, -.18 * attention - .6 * reach, -.19 * side * gesture, side * (.18 * gesture + .67 * indicate));
      p.add(elbow, -.19 * attention - .89 * gesture + .22 * indicate, .52 * side * gesture, -.20 * side * gesture);
      p.add(hand, -.12 * gesture + .2 * indicate, .35 * gesture * side, .28 * gesture * side);
      p.add(B.SPINE, .037 * gesture + .045 * nod, side * indicate * .12 + .14 * cross, -.027 * tilt);
      p.add(B.CHEST, .029 * nod, -.061 * tilt + .076 * side * gesture + .214 * cross, -.039 * side * gesture);
      p.add(B.HEAD, .088 * nod - .033 * accent, .24 * side * indicate + .044 * tilt, .062 * tilt - .055 * read.brow);
    }

    // ── run ──
    const mw = this.moveBlend;
    if (mw > 0.001) {
      const A = lerp(0.32, 1.02, Math.min(1, run)) * stride;
      const q = this.act.clear();
      q.set(B.LEGL, -s * A - 0.08, 0, 0.03);
      q.set(B.LEGR, s * A - 0.08, 0, -0.03);
      q.set(B.SHINL, Math.pow(Math.max(0, c), 0.7) * 1.55 * A + 0.12, 0, 0);
      q.set(B.SHINR, Math.pow(Math.max(0, -c), 0.7) * 1.55 * A + 0.12, 0, 0);
      q.set(B.FOOTL, s * 0.25 * A, 0, 0);
      q.set(B.FOOTR, -s * 0.25 * A, 0, 0);
      q.set(B.ARML, s * A * 0.85, 0, 0.16);
      q.set(B.ARMR, -s * A * 0.85, 0, -0.16);
      q.set(B.FOREL, -0.5 - 0.75 * A + s * 0.2, 0, 0);
      q.set(B.FORER, -0.5 - 0.75 * A - s * 0.2, 0, 0);
      q.set(B.HIPS, 0, -s * 0.12 * A, c * 0.03);
      q.set(B.SPINE, 0.06 + 0.14 * run, s * 0.1 * A, -a.lean * 0.2);
      q.set(B.CHEST, 0.04 + 0.08 * run, s * 0.16 * A, -a.lean * 0.15);
      q.set(B.HEAD, -0.08 * run - 0.04, -s * 0.2 * A, a.lean * 0.1);
      q.off.set(a.lean * 0.03, Math.sin(ph * 2 + 0.6) * 0.045 * A - 0.03 * A, 0);
      p.blend(q, mw);
    }

    if (gait && gait.weight > 0) {
      // Lead with the hips, catch the shoulders and let the head stay up.
      const load = gait.shift * gait.weight, turn = gait.turn * gait.weight;
      const pitch = (gait.drive + gait.rise * .74) * gait.weight;
      p.add(B.ROOT, 0, gait.pivot);
      p.add(B.HIPS, .036 * pitch, .16 * turn, .046 * load);
      p.add(B.SPINE, .12 * pitch, -.22 * turn, -.062 * load - .09 * turn);
      p.add(B.CHEST, .061 * pitch, .125 * turn - .22 * gait.pivot, .032 * load);
      p.add(B.HEAD, -.124 * pitch, .20 * turn - .34 * gait.pivot, .043 * turn);
    }

    // ── air ──
    if (this.airBlend > 0.001) {
      const q = this.act.clear();
      const up = smoothstep(-2, 5, a.vy);
      const fl = Math.sin(t * 11) * 0.06 * (1 - up);
      // falling: arms thrown up and wheeling, knees pumping; never a stiff T
      const wl = Math.sin(t * 8.5) * 0.3 * (1 - up);
      const wr = Math.sin(t * 8.5 + 2.2) * 0.3 * (1 - up);
      const kick = Math.sin(t * 7.5) * 0.28 * (1 - up);
      q.set(B.LEGL, lerp(-0.6 + kick, -0.95, up), 0, 0.12);
      q.set(B.SHINL, lerp(1.0 - kick * 0.8, 1.35, up), 0, 0);
      q.set(B.LEGR, lerp(0.15 - kick, 0.1, up), 0, -0.12);
      q.set(B.SHINR, lerp(0.75 + kick * 0.8, 0.6, up), 0, 0);
      if (gait) {
        // Reach for the floor with the left boot as the jump descends.
        const land = smoothstep(3, 9, -a.vy);
        q.set(B.LEGL, lerp(q.rot[B.LEGL * 3], -.41, land), 0, .12);
        q.set(B.SHINL, lerp(q.rot[B.SHINL * 3], .39, land), 0, 0);
        q.set(B.FOOTR, -.24 * land, 0, 0);
      }
      q.set(B.ARML, lerp(-0.55 + wl, -0.5, up), 0, lerp(2.3, 0.8, up) + fl);
      q.set(B.ARMR, lerp(-0.35 + wr, -0.5, up), 0, -lerp(2.15, 0.8, up) - fl);
      q.set(B.FOREL, lerp(-0.95 - wl * 0.6, -0.35, up), 0, 0);
      q.set(B.FORER, lerp(-0.8 - wr * 0.6, -0.35, up), 0, 0);
      q.set(B.SPINE, lerp(-0.08, 0.14, up), 0, 0);
      q.set(B.CHEST, lerp(-0.1, 0.1, up), 0, 0);
      q.set(B.HEAD, lerp(0.2, -0.1, up), 0, 0);
      p.blend(q, this.airBlend * this.modeBlend.foot);
    }

    // ── board: side-on surf stance, weight forward ──
    const bw = this.modeBlend.board;
    if (bw > 0.001) {
      const q = this.act.clear();
      const bank = clamp(a.lean,-1,1);
      const speed = smoothstep(.38,1.5,a.wind);
      const crouch = .115+.052*speed+.046*Math.max(0,-a.pitch)+.085*Math.abs(bank);
      const bob = Math.sin(t * 2.3) * .010;
      q.set(B.ROOT, 0, -1.15, 0);
      q.set(B.HIPS, .048*speed,-.055*bank, .11*bank);
      q.set(B.SPINE, .09 + a.pitch*.13+.08*speed, .39-.13*bank, bank*.21-.085);
      q.set(B.CHEST, .039+.084*speed,.34-.071*bank, bank*.08+.05);
      q.set(B.HEAD,-.09-.185*speed,.443+.29*bank,-bank*.22);
      // The feet use the ordinary mounting animation until weight comes
      // onto the deck, then the two legs reach their respective pads.
      q.set(B.LEGL, -.64 - crouch, 0, .34);
      q.set(B.SHINL, .94 + crouch * 1.8, 0, 0);
      q.set(B.FOOTL, -.3, 0, -.2);
      q.set(B.LEGR, -.35 - crouch * .6, 0, -.36);
      q.set(B.SHINR, .75 + crouch * 1.5, 0, 0);
      q.set(B.FOOTR, -.4, 0, .2);
      // Lead low with the left wrist. The trailing arm opens into a
      // carve, the two loose elbows settle after the shoulders.
      const reach=Math.sin(t*2.1)*.056;
      const settle=Math.sin(t*2.1-.66)*.067;
      const brace=Math.min(1,Math.abs(bank)*1.25);
      q.set(B.ARML, -.22-.14*speed-.14*bank, -.39, .49+.13*speed+.49*bank+.22*brace+reach);
      q.set(B.ARMR, .36+.4*speed+.28*bank, .12, -.47-.19*speed+.48*bank-.29*brace-reach);
      q.set(B.FOREL, -.61-.21*speed+.23*bank+settle,.22, -.19-.13*speed);
      q.set(B.FORER, -.54+.23*speed-.26*bank-settle,-.28, -.32);
      q.set(B.HANDL, .33,-.59,.27+settle);
      q.set(B.HANDR, .07,.49,-.27-settle);
      q.off.set(.042*speed+.032*bank, -crouch+bob, .075*bank);
      p.blend(q, bw);
    }

    // ── dive: arms swept back, the whole body an arrow (root is pitched by the controller) ──
    const dw = this.modeBlend.dive;
    if (dw > 0.001) {
      const q = this.act.clear();
      const fl = Math.sin(t * 17) * 0.035;
      const tuck = clamp(a.pitch, 0, 1); // 1 = head-down stoop
      q.set(B.SPINE, -0.18 + tuck * 0.1, 0, a.lean * 0.25);
      q.set(B.CHEST, -0.2 + tuck * 0.12, 0, a.lean * 0.2);
      q.set(B.HEAD, -0.55 + tuck * 0.2, 0, 0);
      // belly-to-earth: elbows bent and hands forward like a skydiver, knees up; stooping sweeps it all back
      q.set(B.ARML, lerp(-0.7, 0.9, tuck), 0, lerp(1.2, 0.32, tuck) + fl - a.lean * 0.5);
      q.set(B.ARMR, lerp(-0.7, 0.9, tuck), 0, -lerp(1.2, 0.32, tuck) - fl - a.lean * 0.5);
      q.set(B.FOREL, lerp(-1.35, -0.1, tuck), 0, 0);
      q.set(B.FORER, lerp(-1.35, -0.1, tuck), 0, 0);
      q.set(B.LEGL, lerp(0.3, 0.12, tuck), 0, lerp(0.4, 0.06, tuck) + fl);
      q.set(B.LEGR, lerp(0.3, 0.12, tuck), 0, -lerp(0.4, 0.06, tuck) - fl);
      q.set(B.SHINL, lerp(1.15, 0.15, tuck) + fl, 0, 0);
      q.set(B.SHINR, lerp(1.15, 0.15, tuck) - fl, 0, 0);
      q.set(B.FOOTL, 0.7, 0, 0);
      q.set(B.FOOTR, 0.7, 0, 0);
      p.blend(q, dw);
    }

    // ── glide: hanging from a kite bar ──
    const gw = this.modeBlend.glide;
    if (gw > 0.001) {
      const q = this.act.clear();
      const sw = Math.sin(t * 2.1) * 0.12;
      q.set(B.ARML, -2.9, 0, 0.25);
      q.set(B.ARMR, -2.9, 0, -0.25);
      q.set(B.FOREL, -0.2, 0, 0);
      q.set(B.FORER, -0.2, 0, 0);
      q.set(B.SPINE, 0.15, 0, a.lean * 0.3);
      q.set(B.LEGL, 0.35 + sw, 0, 0.08);
      q.set(B.LEGR, 0.15 - sw, 0, -0.08);
      q.set(B.SHINL, 0.7, 0, 0);
      q.set(B.SHINR, 0.4, 0, 0);
      q.set(B.HEAD, -0.3, 0, 0);
      p.blend(q, gw);
    }

    // ── sit / pilot: on a bench, hands on the tiller ──
    const sw2 = this.modeBlend.sit + this.modeBlend.pilot;
    if (sw2 > 0.001) {
      const q = this.act.clear();
      const pilot = this.modeBlend.pilot > this.modeBlend.sit;
      q.set(B.LEGL, -1.45, 0, 0.12);
      q.set(B.LEGR, -1.45, 0, -0.12);
      q.set(B.SHINL, 1.4, 0, 0);
      q.set(B.SHINR, 1.4, 0, 0);
      q.set(B.SPINE, 0.05, 0, -a.lean * 0.2);
      q.set(B.ARML, pilot ? -1.0 : -0.3, 0, 0.2 - a.lean * 0.3);
      q.set(B.ARMR, pilot ? -1.0 : -0.3, 0, -0.2 - a.lean * 0.3);
      q.set(B.FOREL, pilot ? -0.6 : -1.0, 0, 0);
      q.set(B.FORER, pilot ? -0.6 : -1.0, 0, 0);
      q.off.set(0, -0.42, 0);
      p.blend(q, Math.min(1, sw2));
    }

    // ── dead: crumpled ──
    const xw = this.modeBlend.dead;
    if (xw > 0.001) {
      const q = this.act.clear();
      q.set(B.ROOT, -1.45, 0, 0.15);
      q.set(B.ARML, 0.3, 0, 1.3);
      q.set(B.ARMR, -0.2, 0, -1.0);
      q.set(B.LEGL, 0.2, 0, 0.25);
      q.set(B.SHINL, 0.5, 0, 0);
      q.set(B.HEAD, 0.3, 0.5, 0);
      q.off.set(0, -0.78, 0);
      p.blend(q, xw);
    }

    // weapon held ready
    if (a.guard > 0.01 && bw < 0.5 && dw < 0.5) {
      const g = a.guard * (1 - this.airBlend * 0.6);
      p.rot[B.ARMR * 3] += (-0.55 - p.rot[B.ARMR * 3]) * g * 0.8;
      p.rot[B.ARMR * 3 + 2] += (-0.32 - p.rot[B.ARMR * 3 + 2]) * g * 0.8;
      p.rot[B.FORER * 3] += (-1.25 - p.rot[B.FORER * 3]) * g * 0.8;
    }

    // ── action overlay ──
    const def = ACTIONS[a.action];
    if (def) {
      this.lastAction = a.action;
      this.actW = damp(this.actW, 1, 30, dt);
    } else {
      this.actW = damp(this.actW, 0, 11, dt);
    }
    const ld = ACTIONS[this.lastAction];
    if (ld && this.actW > 0.002) {
      const q = this.act.clear();
      ld.fn(q, def ? clamp(a.actionT, 0, 1) : 1);
      const moving = this.moveBlend > 0.5 && ld.bones.length > 12 && a.action !== 'dodge' && a.action !== 'fan4' && a.action !== 'whirl' && a.action !== 'galeThrow' && a.action !== 'galeKneel';
      // keep the legs running under a swing when the player attacks on the move
      p.blendBones(q, this.actW, moving ? UPPER : ld.bones);
      if (ld.bones.length > 12) {
        p.rot[B.ROOT * 3 + 1] += (q.rot[B.ROOT * 3 + 1] - p.rot[B.ROOT * 3 + 1]) * this.actW;
        p.rot[B.HIPS * 3 + 1] += (q.rot[B.HIPS * 3 + 1] - p.rot[B.HIPS * 3 + 1]) * this.actW;
        if (!moving) p.off.lerp(q.off, this.actW);
      }
    }

    // flinch
    if (a.hurt < 0.3) {
      const k = Math.sin((a.hurt / 0.3) * Math.PI) * 0.5;
      p.add(B.SPINE, -0.3 * k, 0.15 * k, 0);
      p.add(B.HEAD, 0.35 * k, 0, 0.15 * k);
    }
    if (this.work > .0005) {
      const work=this.work;
      const shop=this.look.id;
      const push=this.stroke;
      const lean=shop==='ilse'?.49:shop==='tam'?.33:shop==='maren'?.16:.14;
      const shift=shop==='ilse'?.051:shop==='tam'?.033:.024;
      p.off.x+=push*work*shift;
      p.off.y-=.023*work*(1+Math.abs(push));
      p.off.z+=work*(shop==='ora'?.052:shop==='maren'?.007:.031);
      p.add(B.HIPS,.16*lean*work,.079*work*push,-.022*push*work);
      p.add(B.LEGL,-.27*lean*work,0,.077*work);
      p.add(B.LEGR,-.19*lean*work,0,-.101*work);
      p.add(B.SHINL,.32*lean*work);
      p.add(B.SHINR,.22*lean*work);
      p.add(B.SPINE,work*lean*.47,.043*work*push,-.084*push*work);
      p.add(B.CHEST,work*lean*.51,work*(.144+.064*push),-.112*push*work);
      p.add(B.HEAD,work*(shop==='maren'?-.14:shop==='ora'?.14:.21),work*(-.18+push*.22),.063*work*push);
    }
    if(this.handover>.001){
      const k=this.handover;
      // Weight onto the front foot as the other bearer takes the roll.
      p.off.z+=.086*k;
      p.off.y-=.058*k;
      p.add(B.HIPS,.15*k);
      p.add(B.LEGL,-.44*k,0,.054*k);
      p.add(B.LEGR,-.17*k,0,-.079*k);
      p.add(B.SHINL,.39*k);
      p.add(B.SHINR,.27*k);
      p.add(B.SPINE,.31*k);
      p.add(B.CHEST,.18*k);
      p.add(B.HEAD,-.34*k);
    }
    // head look
    p.add(B.HEAD, -a.lookPitch * 0.6, a.lookYaw, 0);
    p.add(B.CHEST, -a.lookPitch * 0.2, 0, 0);

    // ── cloth: the wind is always visible ──
    this.root.getWorldPosition(_wp);
    _vel.copy(_wp).sub(this.lastPos).multiplyScalar(1 / Math.max(dt, 1e-3));
    this.lastPos.copy(_wp);
    if (_vel.lengthSq() > 3600) _vel.set(0, 0, 0); // teleport
    this.velSmooth.lerp(_vel, 1 - Math.exp(-8 * dt));
    const sp = Math.min(1.6, this.velSmooth.length() / 9);
    const wind = a.wind + sp;
    const fl1 = Math.sin(t * (5 + wind * 5)) * (0.1 + wind * 0.18);
    const fl2 = Math.sin(t * (7.3 + wind * 6) + 1.3) * (0.14 + wind * 0.24);
    const fl3 = Math.sin(t * (9.1 + wind * 7) + 2.1) * (0.18 + wind * 0.3);
    // droop when still, stream out level when moving; rise when falling
    const droop = lerp(0.95, 0.06, clamp(wind * 0.75, 0, 1));
    const lift = clamp(-this.velSmooth.y / 18, -0.6, 1.3);
    const side = Math.sin(t * 2.2) * 0.25 * wind;
    if (this.hasScarf) {
      p.set(B.SC1, -droop * 0.75 + lift * 0.7 + fl1 * 0.5, side + fl1, 0);
      p.set(B.SC2, -droop * 0.5 + lift * 0.3 + fl2 * 0.6, fl2, 0);
      p.set(B.SC3, -droop * 0.3 + fl3 * 0.6, fl3, 0);
    }
    p.set(B.CP1, 0.12 + clamp(wind, 0, 1.3) * 0.7 + lift * 0.5 + fl1 * 0.25, side * 0.3, 0);
    p.set(B.CP2, clamp(wind, 0, 1.3) * 0.35 + fl2 * 0.35, 0, 0);
    p.set(B.HAIR, fl1 * 0.4 - clamp(wind, 0, 1) * 0.3, fl2 * 0.5, 0);

    p.apply(this.rig, B.HIPS);
    if (gait) {
      const full = ld && ld.bones.length > 12;
      gait.apply(this.rig, dt, gait.weight * (full ? 1 - smoothstep(.02, .96, this.actW) : 1));
    }
    if (bw > .14) plantBoots(this.rig,bw,this.scale);
    if (this.close) perform(this.rig, a, t, read);
  }
}
const _wp = new Vector3();
const _vel = new Vector3();

// ───────────── the cast ─────────────

export const HERO_LOOK: HumanLook = {
  id: 'warden',
  skin: 0xf6c9a4,
  hair: 0x7a4a34,
  hairStyle: 'short',
  top: 0x2f8a96,
  trim: 0xf6dc8a,
  pants: 0x8a6650,
  boots: 0x5e3c2c,
  scarf: 0xe8503c,
  hat: 'aviator',
  hatColor: 0x9a6240,
  goggles: true,
  gloves: 0x8a5438,
  bandolier: 0x6e4630,
};
