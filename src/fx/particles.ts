/**
 * Particles: two CPU-simulated pools of camera-facing quads (additive glow
 * and soft alpha), drawn in one call each.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  ShaderMaterial,
  Vector3,
  type Scene,
} from 'three';
import { GLSL_FOG, GLSL_NOISE, GLSL_UNIFORMS, withShared } from '../render/shared';

/** Shapes the shader can draw. */
export const P = {
  dot: 0, // soft round glow
  streak: 1, // stretched along its velocity
  puff: 2, // billowy cloud/dust
  ring: 3, // expanding ring
  leaf: 4, // tumbling petal / leaf / paper
  star: 5, // four-point glint
} as const;

const VERT = /* glsl */ `
${GLSL_UNIFORMS}
attribute vec4 aPos;    // xyz, size
attribute vec4 aVel;    // xyz velocity (for stretch), w = stretch amount
attribute vec4 aColor;
attribute vec4 aMisc;   // x kind, y rotation, z seed, w fogless
varying vec2 vUv;
varying vec4 vColor;
varying vec4 vMisc;
varying vec3 vWpos;
void main(){
  vUv = position.xy;
  vColor = aColor;
  vMisc = aMisc;
  vec4 mv = viewMatrix * vec4(aPos.xyz, 1.0);
  vec2 q = position.xy * aPos.w;
  float kind = aMisc.x;
  if (aVel.w > 0.0) {
    // align the quad's long axis with the on-screen motion
    vec3 vv = mat3(viewMatrix) * aVel.xyz;
    float sp = length(vv.xy);
    vec2 d = sp > 1e-4 ? vv.xy / sp : vec2(0.0, 1.0);
    float len = 1.0 + aVel.w * length(aVel.xyz);
    q = d * (position.y * aPos.w * len) + vec2(d.y, -d.x) * (position.x * aPos.w);
  } else if (aMisc.y != 0.0) {
    float c = cos(aMisc.y), s = sin(aMisc.y);
    q = mat2(c, -s, s, c) * q;
    if (kind > 3.5 && kind < 4.5) q.x *= 0.35 + 0.65 * abs(sin(aMisc.y * 1.7 + aMisc.z * 9.0));
  }
  mv.xy += q;
  vWpos = aPos.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
${GLSL_UNIFORMS}
${GLSL_NOISE}
${GLSL_FOG}
uniform float uAdditive;
varying vec2 vUv;
varying vec4 vColor;
varying vec4 vMisc;
varying vec3 vWpos;
void main(){
  float kind = vMisc.x;
  float r = length(vUv);
  float a;
  if (kind < 0.5) {
    a = smoothstep(1.0, 0.0, r);
    a *= a;
  } else if (kind < 1.5) {
    float w = 1.0 - abs(vUv.x);
    float l = 1.0 - abs(vUv.y);
    a = smoothstep(0.0, 0.7, w) * smoothstep(0.0, 0.5, l) * (0.4 + 0.6 * smoothstep(-1.0, 1.0, vUv.y));
  } else if (kind < 2.5) {
    float n = vnoise(vUv * 2.3 + vMisc.z * 37.0) * 0.6 + vnoise(vUv * 5.1 - vMisc.z * 11.0) * 0.4;
    a = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.7);
  } else if (kind < 3.5) {
    a = smoothstep(0.16, 0.0, abs(r - 0.8)) * smoothstep(1.0, 0.95, r);
  } else if (kind < 4.5) {
    a = smoothstep(1.0, 0.85, abs(vUv.x) * 1.7 + vUv.y * vUv.y);
  } else {
    vec2 p = abs(vUv);
    a = smoothstep(1.0, 0.0, r) * smoothstep(0.22, 0.0, min(p.x, p.y)) + smoothstep(0.35, 0.0, r);
  }
  a *= vColor.a;
  if (a < 0.003) discard;
  vec3 col = vColor.rgb;
  if (uAdditive > 0.5) {
    // fade with distance haze rather than tint
    vec3 f = applyFog(vec3(0.0), vWpos);
    float haze = clamp(dot(f, vec3(0.333)) * 0.9, 0.0, 1.0) * (1.0 - vMisc.w);
    gl_FragColor = vec4(col * a * (1.0 - haze), 1.0);
  } else {
    // unlit puffs take the scene's light so they sit in the picture
    float lit = 0.55 + 0.45 * smoothstep(-0.6, 0.8, vUv.y + vUv.x * 0.4);
    col *= mix(uAmbSky + uAmbGround * 0.6, uSunColor * 0.7 + uAmbSky * 0.5, lit);
    col = applyFog(col, vWpos);
    gl_FragColor = vec4(col, a);
  }
}
`;

export interface Emit {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  life: number;
  size: number;
  /** End size (defaults to size). */
  size1?: number;
  r: number;
  g: number;
  b: number;
  a?: number;
  kind?: number;
  /** Stretch along velocity (seconds of motion shown). */
  stretch?: number;
  drag?: number;
  gravity?: number;
  spin?: number;
  /** Alpha curve: 0 = fade out, 1 = fade in and out. */
  inOut?: number;
  /** Extra constant acceleration. */
  ax?: number;
  ay?: number;
  az?: number;
  /** 1 = do not fade in haze (UI-ish world markers). */
  fogless?: number;
}

class Pool {
  readonly mesh: Mesh;
  private max: number;
  private count = 0;
  // sim state
  private px: Float32Array;
  private vx: Float32Array;
  private acc: Float32Array;
  private life: Float32Array;
  private life0: Float32Array;
  private size0: Float32Array;
  private size1: Float32Array;
  private col: Float32Array;
  private misc: Float32Array; // kind, rot, seed, fogless
  private par: Float32Array; // drag, gravity, spin, inOut, stretch
  // gpu
  private aPos: InstancedBufferAttribute;
  private aVel: InstancedBufferAttribute;
  private aColor: InstancedBufferAttribute;
  private aMisc: InstancedBufferAttribute;

  constructor(max: number, additive: boolean) {
    this.max = max;
    this.px = new Float32Array(max * 3);
    this.vx = new Float32Array(max * 3);
    this.acc = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.life0 = new Float32Array(max);
    this.size0 = new Float32Array(max);
    this.size1 = new Float32Array(max);
    this.col = new Float32Array(max * 4);
    this.misc = new Float32Array(max * 4);
    this.par = new Float32Array(max * 5);
    const geo = new InstancedBufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const mk = (n: number) => {
      const a = new InstancedBufferAttribute(new Float32Array(max * n), n);
      a.setUsage(DynamicDrawUsage);
      return a;
    };
    this.aPos = mk(4);
    this.aVel = mk(4);
    this.aColor = mk(4);
    this.aMisc = mk(4);
    geo.setAttribute('aPos', this.aPos);
    geo.setAttribute('aVel', this.aVel);
    geo.setAttribute('aColor', this.aColor);
    geo.setAttribute('aMisc', this.aMisc);
    geo.instanceCount = 0;
    const mat = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: withShared({ uAdditive: { value: additive ? 1 : 0 } }),
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
    });
    this.mesh = new Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = additive ? 2010 : 2000;
  }

  emit(e: Emit): void {
    let i = this.count;
    if (i >= this.max) {
      // overwrite a random live one rather than dropping the new effect
      i = Math.floor(Math.random() * this.max);
    } else {
      this.count++;
    }
    const i3 = i * 3;
    this.px[i3] = e.x;
    this.px[i3 + 1] = e.y;
    this.px[i3 + 2] = e.z;
    this.vx[i3] = e.vx ?? 0;
    this.vx[i3 + 1] = e.vy ?? 0;
    this.vx[i3 + 2] = e.vz ?? 0;
    this.acc[i3] = e.ax ?? 0;
    this.acc[i3 + 1] = e.ay ?? 0;
    this.acc[i3 + 2] = e.az ?? 0;
    this.life[i] = e.life;
    this.life0[i] = e.life;
    this.size0[i] = e.size;
    this.size1[i] = e.size1 ?? e.size;
    const i4 = i * 4;
    this.col[i4] = e.r;
    this.col[i4 + 1] = e.g;
    this.col[i4 + 2] = e.b;
    this.col[i4 + 3] = e.a ?? 1;
    this.misc[i4] = e.kind ?? 0;
    this.misc[i4 + 1] = e.spin ? Math.random() * 6.28 + 0.01 : 0;
    this.misc[i4 + 2] = Math.random();
    this.misc[i4 + 3] = e.fogless ?? 0;
    const i5 = i * 5;
    this.par[i5] = e.drag ?? 0;
    this.par[i5 + 1] = e.gravity ?? 0;
    this.par[i5 + 2] = e.spin ?? 0;
    this.par[i5 + 3] = e.inOut ?? 0;
    this.par[i5 + 4] = e.stretch ?? 0;
  }

  update(dt: number): void {
    const { px, vx, acc, life, life0, size0, size1, col, misc, par } = this;
    const pos = this.aPos.array as Float32Array;
    const vel = this.aVel.array as Float32Array;
    const color = this.aColor.array as Float32Array;
    const mi = this.aMisc.array as Float32Array;
    let n = this.count;
    for (let i = 0; i < n; ) {
      life[i] -= dt;
      if (life[i] <= 0) {
        // swap-remove
        n--;
        if (i !== n) {
          const a3 = i * 3;
          const b3 = n * 3;
          px[a3] = px[b3]; px[a3 + 1] = px[b3 + 1]; px[a3 + 2] = px[b3 + 2];
          vx[a3] = vx[b3]; vx[a3 + 1] = vx[b3 + 1]; vx[a3 + 2] = vx[b3 + 2];
          acc[a3] = acc[b3]; acc[a3 + 1] = acc[b3 + 1]; acc[a3 + 2] = acc[b3 + 2];
          life[i] = life[n]; life0[i] = life0[n]; size0[i] = size0[n]; size1[i] = size1[n];
          const a4 = i * 4;
          const b4 = n * 4;
          col[a4] = col[b4]; col[a4 + 1] = col[b4 + 1]; col[a4 + 2] = col[b4 + 2]; col[a4 + 3] = col[b4 + 3];
          misc[a4] = misc[b4]; misc[a4 + 1] = misc[b4 + 1]; misc[a4 + 2] = misc[b4 + 2]; misc[a4 + 3] = misc[b4 + 3];
          const a5 = i * 5;
          const b5 = n * 5;
          par[a5] = par[b5]; par[a5 + 1] = par[b5 + 1]; par[a5 + 2] = par[b5 + 2]; par[a5 + 3] = par[b5 + 3]; par[a5 + 4] = par[b5 + 4];
        }
        continue;
      }
      const i3 = i * 3;
      const i4 = i * 4;
      const i5 = i * 5;
      const drag = par[i5];
      if (drag > 0) {
        const k = Math.exp(-drag * dt);
        vx[i3] *= k;
        vx[i3 + 1] *= k;
        vx[i3 + 2] *= k;
      }
      vx[i3] += acc[i3] * dt;
      vx[i3 + 1] += (acc[i3 + 1] - par[i5 + 1]) * dt;
      vx[i3 + 2] += acc[i3 + 2] * dt;
      px[i3] += vx[i3] * dt;
      px[i3 + 1] += vx[i3 + 1] * dt;
      px[i3 + 2] += vx[i3 + 2] * dt;
      if (misc[i4 + 1] !== 0) misc[i4 + 1] += par[i5 + 2] * dt;
      const t = 1 - life[i] / life0[i];
      const fade = par[i5 + 3] > 0 ? Math.min(1, t * 5) * Math.min(1, (1 - t) * 2.2) : 1 - t * t;
      pos[i4] = px[i3];
      pos[i4 + 1] = px[i3 + 1];
      pos[i4 + 2] = px[i3 + 2];
      pos[i4 + 3] = size0[i] + (size1[i] - size0[i]) * t;
      vel[i4] = vx[i3];
      vel[i4 + 1] = vx[i3 + 1];
      vel[i4 + 2] = vx[i3 + 2];
      vel[i4 + 3] = par[i5 + 4];
      color[i4] = col[i4];
      color[i4 + 1] = col[i4 + 1];
      color[i4 + 2] = col[i4 + 2];
      color[i4 + 3] = col[i4 + 3] * fade;
      mi[i4] = misc[i4];
      mi[i4 + 1] = misc[i4 + 1];
      mi[i4 + 2] = misc[i4 + 2];
      mi[i4 + 3] = misc[i4 + 3];
      i++;
    }
    this.count = n;
    (this.mesh.geometry as InstancedBufferGeometry).instanceCount = n;
    if (n > 0) {
      for (const a of [this.aPos, this.aVel, this.aColor, this.aMisc]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * 4);
        a.needsUpdate = true;
      }
    }
  }
}

export class Particles {
  readonly glow: Pool;
  readonly soft: Pool;
  constructor(scene: Scene, max = 1400) {
    this.glow = new Pool(max, true);
    this.soft = new Pool(Math.round(max * 0.6), false);
    scene.add(this.soft.mesh, this.glow.mesh);
  }
  update(dt: number): void {
    this.glow.update(dt);
    this.soft.update(dt);
  }
}

export const tmpDir = new Vector3();
