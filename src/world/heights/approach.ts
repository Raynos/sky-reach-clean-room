import { smoothstep } from '../../util/noise';

export const HARP = { x: 4, z: 10, yaw: .4 };
const c = Math.cos(HARP.yaw), s = Math.sin(HARP.yaw);

/** Ease the cross-slope into the string bed. The eastern terrace used
 * to displace riders by a metre just before the first note. */
export function stringBed(x: number, z: number, h: number): number {
  const u = (x - HARP.x) * c - (z - HARP.z) * s;
  const v = (x - HARP.x) * s + (z - HARP.z) * c;
  const weight = (1 - smoothstep(4.633, 8.113, Math.abs(u))) * (1 - smoothstep(1.971, 5.423, Math.abs(v)));
  const bed = -1.903 + .131 * v + .104 * u + .912 * smoothstep(1.171, 4.432, v);
  return h + (bed - h) * weight;
}
