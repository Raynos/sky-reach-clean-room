/**
 * Things held and ridden: fans, glaives, mauls, the bellows crossbow, the
 * hawk-kite launcher, flintlocks, hoverboards — and the pirates' own tools.
 *
 * Melee weapons: grip at the origin, blade along +Y, flat in the XY plane.
 * Ranged weapons: grip at the origin, barrel along +Z.
 */
import { Mesh, type Object3D } from 'three';
import { foldHawk } from './silkHawk';
import { fanSilk, hingeFan } from './foldingFan';
import { MeshBuilder } from '../util/meshBuilder';
import { makePropMaterial } from '../render/materials';
import { LAYER_SHADOW } from '../render/engine';
import { DoubleSide } from 'three';

import { bomb, bolt, cutlass } from './armament/blades';
import { forgeGlaive } from './armament/glaives';
import { forgeMaul } from './armament/mauls';

/** Cinch the fan one notch higher when a charm hangs over the bag.
 * The same sling is fitted on the character page and on the road. */
export function slingTool(tool:Object3D, family:string|null, hasCharm:boolean){
  const fan=family==='fan';
  tool.rotation.set(0,0,fan?(hasCharm?1.736:2.05):.39);
  tool.position.set(fan?-.103:.022,fan?(hasCharm?.012:-.034):-.156,-.033);
  tool.scale.setScalar(fan?.72:family==='glaive'?.60:.91);
}

function finish(b: MeshBuilder, shadow = true): Mesh {
  const m = new Mesh(b.build(), makePropMaterial({ side: DoubleSide }));
  if (shadow) m.layers.enable(LAYER_SHADOW);
  m.frustumCulled = false;
  return m;
}

export interface FanStyle {
  cloth: [number, number];
  rib: number;
  edge: number;
  glow: number;
  print?:'reed'|'orchard'|'gale'|'horn'|'lantern'|'moss'|'bellsong'|'feather'|'moth'|'crow'|'heights'|'dawn';
}
export const FAN_STYLES: Record<string, FanStyle> = {
  fan_reed: { print:'reed', cloth: [0xb9c46a, 0xf2e6a8], rib: 0x8a6a3c, edge: 0x6f8f3a, glow: 0 },
  fan_paper: { print:'orchard', cloth:[0xdb5445,0xffedbe], rib:0x95452e, edge:0x609568, glow:0 },
  fan_gale: { print:'gale', cloth: [0x3f9fae, 0xf4fbf2], rib: 0x8a5a3c, edge: 0x7ff4ff, glow: 2.2 },
  fan_hornrib: { print:'horn', cloth:[0x8f4829,0xffc463], rib:0xebe0a3, edge:0xdd9934, glow:.45 },
  fan_lantern: { print:'lantern', cloth:[0x971c30,0xffb642], rib:0x491631, edge:0xff9241, glow:2.05 },
  fan_mossleaf: { print:'moss', cloth:[0x147560,0xaed747], rib:0x224738, edge:0xe2f664, glow:.96 },
  fan_bellsong: { print:'bellsong', cloth:[0x106a87,0x57e4dd], rib:0x986b40, edge:0x92ffdc, glow:1.9 },
  fan_storm: { print:'feather', cloth: [0x4a3f8c, 0xb7a6f2], rib: 0x3c3350, edge: 0x9ff0ff, glow: 3 },
  fan_moonmoth: { print:'moth', cloth:[0x4d2659,0xe497c7], rib:0x441e42, edge:0xfee6ff, glow:2.2 },
  fan_crowquill: { print:'crow', cloth:[0x101d35,0x3d4284], rib:0x0d1023, edge:0x829fff, glow:2.78 },
  fan_heights: { print:'heights', cloth:[0xb71b36,0xffe2b6], rib:0x6c3124, edge:0xffb42e, glow:1.63 },
  fan_dawn: { print:'dawn', cloth: [0xf08a4a, 0xfff0b8], rib: 0xd9a441, edge: 0xffe9a0, glow: 3.2 },
  default: { cloth: [0xc8443c, 0xf6d98a], rib: 0x7a4a34, edge: 0xf2c75c, glow: 0.6 },
};

/** War fan, opened. `spread` in radians (full arc). */
export function makeFan(style: FanStyle = FAN_STYLES.default, radius = 0.66, spread = 2.5): Mesh {
  const b = new MeshBuilder();
  fanSilk(b,style,radius,spread);
  const fan=finish(b);
  hingeFan(fan);
  return fan;
}

export function makeGlaive(id='glaive_drift'):Mesh{
  const b=new MeshBuilder();
  forgeGlaive(b,id);
  return finish(b);
}

export function makeMaul(id='maul_anchor'):Mesh{
  const b=new MeshBuilder();
  forgeMaul(b,id);
  return finish(b);
}

export function makeCutlass():Mesh{
  const b=new MeshBuilder();
  cutlass(b);
  return finish(b);
}

export type { RangedModel } from './armament/bench';
export { makeCrossbow } from './armament/crossbows';

/** A folded paper hawk: also the projectile. Nose along +Z. */
export function makePaperHawk(scale = 1, weave: number | boolean = 0): Mesh {
  const b = new MeshBuilder();
  b.scale(scale);
  foldHawk(b,weave===true?2:weave||0);
  return finish(b, false);
}

export { makeHawkLauncher } from './armament/launchers';

export { makeFlintlock } from './armament/pistols';

export { BOARD_STYLES, makeBoard, turnBoard, type BoardStyle } from './board';

export function makeBomb():Mesh{
  const b=new MeshBuilder();
  bomb(b);
  return finish(b,false);
}

export function makeBolt():Mesh{
  const b=new MeshBuilder();
  bolt(b);
  return finish(b,false);
}
