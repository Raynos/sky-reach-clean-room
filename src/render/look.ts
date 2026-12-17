import type { Engine } from './engine';
import { PLUM, shared } from './shared';

export const LIGHT_NAMES = { paper: 'Sun through paper', plum: 'Gold against plum', tide: 'Lantern Tide' } as const;
export type Light = keyof typeof LIGHT_NAMES;
export function lightFromQuery(name: string | null): Light {
  if (name === 'a' || name === 'paper') return 'paper';
  if (name === 'tide') return 'tide';
  return 'plum';
}

// A single environment key. Change the shared vectors in place so a
// mounted rider, the ground, a cloud and an NPC use the same light.
export function setLight(engine: Engine, key: Light) {
  const air = shared;
  const paper = key === 'paper';
  air.uPaint.value = paper ? 1 : 2;
  air.uTide.value.set(0, -.18);
  if (paper) {
    air.uSunColor.value.set(2.72, 1.99, 1.09);
    air.uAmbSky.value.set(.39, .41, .54);
    air.uAmbGround.value.set(.48, .312, .256);
    air.uAmbSide.value.set(.135, .097, .098);
    air.uFogSun.value.set(1.25, .744, .345);
    air.uFogAway.value.set(.59, .497, .66);
    air.uFogLow.value.set(1.15, .72, .45);
    air.uFogParams.value.set(.0046, .011, 12, .00121);
  } else {
    air.uSunColor.value.copy(PLUM.sun);
    air.uAmbSky.value.copy(PLUM.ambSky);
    air.uAmbGround.value.copy(PLUM.ambGround);
    air.uAmbSide.value.copy(PLUM.ambSide);
    air.uFogSun.value.copy(PLUM.fogSun);
    air.uFogAway.value.copy(PLUM.fogAway);
    air.uFogLow.value.copy(PLUM.fogLow);
    air.uFogParams.value.copy(PLUM.fogParams);
  }
  const post = engine.post;
  post.exposure = paper ? .91 : .88;
  post.threshold = paper ? 1.15 : 1.3;
  post.bloom = paper ? .24 : .18;
  post.rays = paper ? .21 : .15;
  post.vignette = paper ? .40 : .66;
  if (key === 'tide') setEclipse(engine, 79, 1);
}

/** The sun never moves. A transit briefly reveals the lights behind it.
 * Always mix from the artist's original values so pausing, seeking a
 * preview or reloading a story cannot accumulate a grade. */
export function setEclipse(engine: Engine, elapsed: number, night: number): void {
  if (elapsed < 0 && shared.uTide.value.x === 0 && shared.uTide.value.y === -.18) return;
  const air = shared;
  const paint = air.uPaint.value;
  setLight(engine, paint === 1 ? 'paper' : 'plum');
  if (elapsed < 0) return;
  const entering = Math.max(0, (20 - elapsed) / 20);
  const leaving = Math.max(0, (elapsed - 138) / 26);
  const slide = .0018 * (elapsed - 79) / 59 + .18 * (leaving ** 2 - entering ** 2);
  air.uTide.value.set(night, slide);
  if (night <= 0) return;
  const mix = (v: typeof air.uSunColor.value, r: number, g: number, b: number) =>
    v.set(v.x + (r-v.x)*night, v.y + (g-v.y)*night, v.z + (b-v.z)*night);
  mix(air.uSunColor.value, 1.06, .513, .37);
  mix(air.uAmbSky.value, .123, .178, .386);
  mix(air.uAmbGround.value, .144, .061, .145);
  mix(air.uAmbSide.value, .048, .055, .086);
  mix(air.uFogSun.value, .454, .147, .211);
  mix(air.uFogAway.value, .097, .102, .253);
  mix(air.uFogLow.value, .291, .108, .245);
  air.uFogParams.value.w *= 1 - .21*night;
  const post = engine.post;
  post.exposure *= 1 - .13*night;
  post.bloom += .075*night;
  post.threshold -= .23*night;
  post.rays *= 1 - .83*night;
  post.vignette *= 1 - .13*night;
}
