import { BufferAttribute, DynamicDrawUsage, Mesh, Sphere, type Group } from 'three';
import { LAYER_SHADOW } from '../../render/engine';
import { propMaterialDouble } from '../../render/materials';
import { hexRgb, KIND, MeshBuilder } from '../../util/meshBuilder';
import { PI, V, ease, type Pose } from './craft';
import { rigging } from './rigging';

const N = 24, M = 16;
const sin = Math.sin, cos = Math.cos;
const seam = 0xa64532, wine = 0x8e3039, ochre = 0xf59834, linen = 0xffe6a9;
const rufous = 0xe14a32;
const fold = [0xfed08b, 0xffd897, 0xffdf9c, 0xffda9a];

/** One radial bolt. A point on a half-wing has coordinates u (mast to
 * outer spar) and v (spar to apex). The two hems close over the square
 * when the fore and aft yards swing up and join. */
function textile(i: number, j: number, aft: boolean): number {
  const u = (i + 0.5) / N, v = (j + 0.5) / M;
  const x = u, y = (1 - u) * v;
  const r = Math.hypot(x, 0.78 * y);
  if (j === M - 1 || i === N - 1 || i === 0) return wine;
  if (j === M - 2 || i === N - 2 || j === 0) return ochre;
  if (r < 0.125) return linen;
  if (r < 0.185) return ochre;
  if (r < 0.25) return wine;
  // A sun turned into an eight-pointed compass by the menders.
  const ray = 0.28 + 0.22 * Math.max(0, cos(Math.atan2(y, x) * 8));
  if (r < ray) return rufous;
  if (i > 20) return rufous;
  if (j >= 11 && i % 4 === 1) return rufous;
  if (j >= 12 && i % 4 !== 3) return ochre;
  if ((i === 16 && j < 11) || (i === 19 && j < 8) || j === 13) return seam;
  if (i === 17 && j < 11 || i === 18 && j < 8) return linen;
  return fold[(i + (aft ? 2 : 0)) % fold.length];
}

/** Fixed topology. Only the shared knots move. Split render vertices at
 * dye boundaries and gather the same cloth normal on either side. */
export function canopy(parent: Group): Pose {
  const b = new MeshBuilder();
  const refs: number[] = [];
  const points = new Float32Array(4 * (M + 1) * (N + 1) * 3);
  const normal = new Float32Array(points.length);
  const face = (a: number, c: number, d: number, e: number, color: number, sss: number) => {
    const [r, g, bl] = hexRgb(color);
    const v0 = b.vertexCount;
    for (const j of [a, c, d, e]) {
      const shade = j === a || j === e ? 0.91 : 1;
      refs.push(j * 3);
      b.rawVertex(0, 0, 0, 0, 1, 0, r, g, bl, shade, KIND.foliage, 0, 0, sss);
    }
    b.rawTri(v0, v0 + 1, v0 + 2);
    b.rawTri(v0 + 2, v0 + 3, v0);
  };
  const stride = M + 1;
  for (let panel = 0; panel < 4; panel++) {
    const start = panel * (N + 1) * stride;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const a = start + i * stride + j;
      const color = textile(i, j, panel >= 2);
      face(a, a + stride, a + stride + 1, a + 1, color, color === wine || color === seam ? 0.28 : 0.82);
    }
  }
  const lines = rigging(b, (panel, u, v) => 3 * ((panel * (N + 1) + u * N) * stride + v * M));
  const geo = b.build();
  const pos = geo.getAttribute('position') as BufferAttribute;
  const nm = new BufferAttribute(new Float32Array(pos.count * 3), 3);
  geo.setAttribute('normal', nm);
  pos.setUsage(DynamicDrawUsage);
  nm.setUsage(DynamicDrawUsage);
  const dress = lines(points, pos.array as Float32Array, nm.array as Float32Array);
  geo.boundingSphere = new Sphere(V(0, 15, 0), 39);
  geo.boundingBox = null;
  const mesh = new Mesh(geo, propMaterialDouble());
  mesh.name = 'Kitewick • four quarters of the sun';
  mesh.layers.enable(LAYER_SHADOW);
  parent.add(mesh);

  function sails(t: number, f: number, wind: number): void {
    const lift = ease(0.03, 0.48, f);
    const fan = ease(0.26, 0.91, f);
    const taut = ease(0.69, 1, f);
    const combine = ease(0.1, 0.57, f);
    const gust = (0.24 * sin(1.3 * t) + 0.14 * sin(2.9 * t) + 0.84) * wind;
    let p = 0;
    for (let panel = 0; panel < 4; panel++) {
      const s = panel % 2 ? 1 : -1;
      const aft = panel >= 2;
      const direction = aft ? 1 : -1;
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const x = s * (3.15 + u * 6.65);
        const wave = t * 2.9 - s * u * 3.5;
        const tension = sin(PI * u);
        // The middle lifts first, the outer earing briefly lags its spar.
        const pull = ease(0.035 + u * 0.08, 0.48 + u * 0.31, f);
        const gather = (i % 2) * (1 - taut) * 0.1;
        const sx = s * 33 * u;
        const sx1 = x + (sx - x) * fan;
        for (let j = 0; j <= M; j++) {
          const v = j / M, along = v * (1 - u);
          const camber = sin(v * PI);
          const roof = (3.54 + 1.03 * v + 0.52 * (1 - u) - 0.39 * camber - gather);
          const foldZ = direction * (3.67 + 4.45 * v);
          const waveY = sin(wave + 3.5 * v) * 0.22 + sin(wave * 2.5 - 4.6 * v) * 0.061;
          // Room for the topgallant, the high cross yard and the low bow.
          const high = 18.3 - u * 1.35 + (aft ? -12.5 : 11.2) * along;
          const liftY = pull + (lift - pull) * 0.2;
          const y = roof + (high - roof) * liftY;
          const baseZ = -7 * (1 - u) - 2.3 * u + (aft ? 23.1 : -4.6) * along;
          const slack = sin(PI * pull) * (0.8 * camber + 0.94 * tension);
          const inflate = taut * (0.29 + 2.2 * tension) * camber * (1 - u) * (0.65 + 0.46 * gust);
          const flounce = (0.13 * sin(u * PI * 12) ** 2 + 0.06) * (1 - lift);
          points[p++] = sx1 + s * (0.18 * inflate * u + 0.19 * sin(wave) * tension * wind * fan);
          points[p++] = y + inflate - 0.55 * slack - flounce + waveY * (0.3 + 0.7 * fan) * wind * (1 - u) * (0.1 + camber);
          points[p++] = foldZ + (baseZ - foldZ) * combine + inflate * 0.65 + slack;
        }
      }
    }

    // Central differences respect the folds. The earing is one point at
    // full extension, so take the chord a stitch inside the corner there.
    const di = stride * 3;
    for (let i = 0, j = 0; j < normal.length; i++, j += 3) {
      const col = Math.floor(i / stride) % (N + 1);
      const row = i % stride;
      const a = col === 0 ? j : j - di;
      const c = col === N ? j : j + di;
      const q = col === N ? a : j;
      const d = row === 0 ? q : q - 3;
      const e = row === M ? q : q + 3;
      const ax = points[c] - points[a], ay = points[c + 1] - points[a + 1], az = points[c + 2] - points[a + 2];
      const dx = points[e] - points[d], dy = points[e + 1] - points[d + 1], dz = points[e + 2] - points[d + 2];
      const nx = ay * dz - az * dy, ny = az * dx - ax * dz, nz = ax * dy - ay * dx;
      const len = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
      normal[j] = nx * len;
      normal[j + 1] = ny * len;
      normal[j + 2] = nz * len;
    }
    const dst = pos.array;
    const out = nm.array;
    for (let i = 0, j = 0; i < refs.length; i++, j += 3) {
      const r = refs[i];
      dst[j] = points[r];
      dst[j + 1] = points[r + 1];
      dst[j + 2] = points[r + 2];
      out[j] = normal[r];
      out[j + 1] = normal[r + 1];
      out[j + 2] = normal[r + 2];
    }
    dress(t, f, wind);
    pos.needsUpdate = nm.needsUpdate = true;
  }
  return sails;
}
