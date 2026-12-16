import { CatmullRomCurve3, Vector3 } from 'three';

export type KitewickRoute = 'high' | 'low';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
export const KITEWICK_HOME = v(-110, 258, 20);
export const KITEWICK_BERTH = v(-128, 429, 79);
export const KITEWICK_BROADSIDE = v(-107, 451, -21);
export const GULL_BROADSIDE_U = 0.5;

const high = new CatmullRomCurve3([
  KITEWICK_HOME, v(-110, 281, 20), v(-118, 326, 25), v(-126, 373, 40), v(-133, 413, 59), KITEWICK_BERTH,
]);
const low = new CatmullRomCurve3([
  KITEWICK_HOME, v(-111, 282, 20), v(-122, 328, -7), v(-133, 367, -12), v(-137, 406, 29), KITEWICK_BERTH,
]);
const broadside = new CatmullRomCurve3([
  KITEWICK_BERTH, v(-130, 442, 51), v(-124, 449, 20), v(-112, 451, -8), KITEWICK_BROADSIDE,
]);
const homeward = new CatmullRomCurve3([
  KITEWICK_BROADSIDE, v(-126, 447, -36), v(-153, 424, -27), v(-158, 366, 10), v(-138, 302, 33), v(-111, 279, 21), KITEWICK_HOME,
]);

export const KITEWICK_PATHS = { high, low, broadside, homeward } as const;

// The rig's mostly rectangular deck fits inside a 31 m radius. Reserve a wider volume
// for the unfurled cloth and stay clear vertically even at the tips of a turn.
const sweep = [high, low, broadside, homeward].flatMap((path) => path.getSpacedPoints(Math.ceil(path.getLength() / 5)));

export function clearKitewickSweep(x: number, yTop: number, yBottom: number, z: number, radius: number): boolean {
  return !sweep.some((p) => Math.abs(p.x - x) < 37 + radius && Math.hypot(p.x - x, p.z - z) < 37 + radius
    && yTop > p.y - 14 && yBottom < p.y + 36);
}
