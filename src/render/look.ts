import type { Engine } from './engine';
import { PAL, shared } from './shared';

export const LIGHT_NAMES = { old: 'Original', paper: 'Sun through paper', plum: 'Gold against plum' } as const;
export type Light = keyof typeof LIGHT_NAMES;
export function lightFromQuery(name: string | null): Light {
  if (name === 'a' || name === 'paper') return 'paper';
  if (name === 'old') return 'old';
  return 'plum';
}

// A single environment key. Change the shared vectors in place so a
// mounted rider, the ground, a cloud and an NPC use the same light.
export function setLight(engine: Engine, key: Light) {
  const air = shared;
  const old = key === 'old', paper = key === 'paper';
  air.uPaint.value = old ? 0 : paper ? 1 : 2;
  if (old) {
    air.uSunColor.value.copy(PAL.sun);
    air.uAmbSky.value.copy(PAL.ambSky);
    air.uAmbGround.value.copy(PAL.ambGround);
    air.uAmbSide.value.copy(PAL.ambSide);
    air.uFogSun.value.copy(PAL.fogSun);
    air.uFogAway.value.copy(PAL.fogAway);
    air.uFogLow.value.copy(PAL.fogLow);
    air.uFogParams.value.set(0.0042, 0.011, 12, 0.00042);
  } else if (paper) {
    air.uSunColor.value.set(2.72, 1.99, 1.09);
    air.uAmbSky.value.set(.39, .41, .54);
    air.uAmbGround.value.set(.48, .312, .256);
    air.uAmbSide.value.set(.135, .097, .098);
    air.uFogSun.value.set(1.25, .744, .345);
    air.uFogAway.value.set(.59, .497, .66);
    air.uFogLow.value.set(1.15, .72, .45);
    air.uFogParams.value.set(.0046, .011, 12, .00121);
  } else {
    air.uSunColor.value.set(3.23, 2.04, .99);
    air.uAmbSky.value.set(.244, .263, .456);
    air.uAmbGround.value.set(.296, .161, .239);
    air.uAmbSide.value.set(.091, .052, .095);
    air.uFogSun.value.set(1.05, .51, .275);
    air.uFogAway.value.set(.382, .302, .57);
    air.uFogLow.value.set(.93, .406, .418);
    air.uFogParams.value.set(.0045, .0095, 12, .00086);
  }
  const post = engine.post;
  post.exposure = old ? 1 : paper ? .91 : .88;
  post.threshold = old ? 1.25 : paper ? 1.15 : 1.3;
  post.bloom = old ? .3 : paper ? .24 : .18;
  post.rays = old ? .3 : paper ? .21 : .15;
  post.vignette = old ? .55 : paper ? .40 : .66;
}
