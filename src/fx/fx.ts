/**
 * Effects: slash arcs, shockwaves, ground telegraphs and the particle
 * vocabulary (sparks, dust, gusts, bursts) everything else speaks in.
 */
import {
  AdditiveBlending,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Scene,
} from 'three';
import { GLSL_FOG, GLSL_NOISE, GLSL_UNIFORMS, withShared } from '../render/shared';
import { P, Particles } from './particles';

export type Rgb = readonly [number, number, number];
/** HDR colours (linear). Values above ~1.25 bloom. */
export const COL = {
  warm: [3.0, 2.3, 1.4] as Rgb,
  white: [2.6, 2.5, 2.3] as Rgb,
  cyan: [0.55, 2.5, 3.0] as Rgb,
  cyanSoft: [0.35, 1.3, 1.6] as Rgb,
  ember: [3.2, 1.25, 0.3] as Rgb,
  danger: [3.0, 0.55, 0.22] as Rgb,
  gold: [3.0, 2.0, 0.5] as Rgb,
  violet: [1.9, 1.0, 2.8] as Rgb,
  leaf: [0.26, 0.46, 0.13] as Rgb,
  petal: [0.9, 0.5, 0.56] as Rgb,
  dust: [0.8, 0.72, 0.66] as Rgb,
  cloud: [1.0, 0.93, 0.86] as Rgb,
  blood: [2.6, 0.7, 0.4] as Rgb,
};

// ───────────────────────── arcs & rings ─────────────────────────

const ARC_VERT = /* glsl */ `
uniform float uStart;
uniform float uSpan;
uniform float uInner;
uniform float uOuter;
varying vec2 vUv;
varying vec3 vWpos;
void main(){
  vUv = uv;
  float a = uStart + uv.x * uSpan;
  float r = mix(uInner, uOuter, uv.y);
  // a little lift toward the outer edge gives the arc a blade-like dish
  vec3 p = vec3(sin(a) * r, position.y, cos(a) * r);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWpos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const ARC_FRAG = /* glsl */ `
${GLSL_UNIFORMS}
${GLSL_NOISE}
uniform float uT;       // 0..1 life
uniform float uMode;    // 0 slash, 1 ring
uniform vec3 uColor;
uniform vec3 uColor2;
varying vec2 vUv;
varying vec3 vWpos;
void main(){
  float a;
  vec3 col;
  if (uMode < 0.5) {
    // a crescent: the head races along the arc, the blade thins out behind it
    float head = uT * 1.65;
    float behind = head - vUv.x;
    float k = clamp(behind / 0.8, 0.0, 1.0);
    float thick = smoothstep(0.0, 0.035, behind) * pow(1.0 - k, 0.75);
    float inner = 1.0 - thick * 0.9;
    float body = smoothstep(inner, inner + 0.3 * thick + 0.02, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
    float core = smoothstep(0.72, 0.93, vUv.y) * smoothstep(1.0, 0.955, vUv.y);
    float streak = 0.72 + 0.28 * vnoise(vec2(vUv.y * 13.0, vUv.x * 2.0 + 3.0));
    float ends = smoothstep(0.0, 0.05, vUv.x);
    float fade = 1.0 - smoothstep(0.55, 1.0, uT);
    a = (body * 0.5 * streak + core * 1.25) * thick * ends * fade;
    col = mix(uColor2, uColor, core);
  } else {
    float band = smoothstep(0.0, 0.6, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
    float edge = smoothstep(0.78, 0.93, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
    float n = 0.75 + 0.25 * vnoise(vec2(vUv.x * 60.0, uT * 5.0));
    float fade = (1.0 - uT) * (1.0 - uT);
    a = (band * 0.22 + edge * 0.9) * n * fade;
    col = mix(uColor2, uColor, edge);
  }
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, 1.0);
}
`;

interface ArcFx {
  mesh: Mesh;
  mat: ShaderMaterial;
  t: number;
  dur: number;
  r0: number;
  r1: number;
  width: number;
  ring: boolean;
  /** Ring drift (gust arcs fly forward). */
  vel: Vector3;
}

function arcGeometry(seg = 56): BufferGeometry {
  const pos = new Float32Array((seg + 1) * 2 * 3);
  const uv = new Float32Array((seg + 1) * 2 * 2);
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    uv[i * 4] = u;
    uv[i * 4 + 1] = 0;
    uv[i * 4 + 2] = u;
    uv[i * 4 + 3] = 1;
    if (i < seg) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('uv', new BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ───────────────────────── ground telegraphs ─────────────────────────

const TEL_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vWpos;
void main(){
  vUv = uv * 2.0 - 1.0;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWpos = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const TEL_FRAG = /* glsl */ `
${GLSL_UNIFORMS}
${GLSL_NOISE}
${GLSL_FOG}
uniform float uKind;   // 0 circle, 1 ring, 2 line, 3 arc
uniform float uT;      // 0..1 fill
uniform float uFade;
uniform float uArc;    // half arc in radians
uniform float uInner;  // ring: inner radius fraction
uniform vec3 uColor;
varying vec2 vUv;
varying vec3 vWpos;
void main(){
  float a = 0.0;
  float r = length(vUv);
  float aa = fwidth(r) * 1.5 + 0.004;
  if (uKind < 0.5 || uKind > 2.5) {
    float inside = smoothstep(1.0, 1.0 - aa, r);
    float rim = smoothstep(0.1, 0.0, abs(r - 0.955)) ;
    float fill = smoothstep(uT, uT - 0.06, r);
    float pulse = 0.5 + 0.5 * sin(uTime * 14.0);
    a = inside * (0.16 + fill * (0.34 + 0.1 * pulse)) + rim * 0.95 * inside;
    // the leading edge of the fill burns brighter
    a += smoothstep(0.07, 0.0, abs(r - uT)) * 0.7 * inside;
    if (uKind > 2.5) {
      float ang = abs(atan(vUv.x, vUv.y));
      float m = smoothstep(uArc, uArc - 0.05, ang);
      float side = smoothstep(0.06, 0.0, abs(ang - uArc + 0.03)) * inside;
      a = a * m + side * 0.9;
    }
  } else if (uKind < 1.5) {
    float band = smoothstep(uInner - aa, uInner, r) * smoothstep(1.0, 1.0 - aa, r);
    float rim = smoothstep(0.05, 0.0, abs(r - 0.97)) + smoothstep(0.05, 0.0, abs(r - uInner - 0.02));
    a = band * (0.2 + 0.3 * uT) + rim * 0.8 * step(r, 1.0);
  } else {
    vec2 p = abs(vUv);
    float inside = step(p.x, 1.0) * step(p.y, 1.0);
    float rim = smoothstep(0.12, 0.0, abs(p.x - 0.94)) + smoothstep(0.03, 0.0, abs(p.y - 0.985));
    float along = vUv.y * 0.5 + 0.5;
    float fill = smoothstep(uT, uT - 0.04, along);
    float chev = smoothstep(0.35, 0.5, fract(along * 6.0 - uTime * 2.5 - p.x * 0.6));
    a = inside * (0.14 + fill * 0.34 + chev * 0.12) + rim * 0.9 * inside;
    a += smoothstep(0.04, 0.0, abs(along - uT)) * 0.7 * inside;
  }
  a *= uFade;
  if (a < 0.004) discard;
  vec3 col = uColor * (0.75 + 0.25 * vnoise(vWpos.xz * 2.0 + uTime));
  gl_FragColor = vec4(col * a * 0.6, min(a * 0.9, 0.92));
}
`;

interface TelFx {
  mesh: Mesh;
  mat: ShaderMaterial;
  t: number;
  dur: number;
  /** Seconds it lingers after firing. */
  out: number;
  live: boolean;
}

const _v = new Vector3();
const _v2 = new Vector3();
const UP = new Vector3(0, 1, 0);

export class Fx {
  readonly parts: Particles;
  private arcs: ArcFx[] = [];
  private tels: TelFx[] = [];
  private arcGeo = arcGeometry();
  private telGeo: BufferGeometry;

  constructor(private scene: Scene, maxParticles = 1400) {
    this.parts = new Particles(scene, maxParticles);
    this.telGeo = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    for (let i = 0; i < 12; i++) this.arcs.push(this.makeArc());
    for (let i = 0; i < 20; i++) this.tels.push(this.makeTel());
  }

  private makeArc(): ArcFx {
    const mat = new ShaderMaterial({
      vertexShader: ARC_VERT,
      fragmentShader: ARC_FRAG,
      uniforms: withShared({
        uStart: { value: 0 },
        uSpan: { value: 1 },
        uInner: { value: 0.5 },
        uOuter: { value: 1 },
        uT: { value: 0 },
        uMode: { value: 0 },
        uColor: { value: new Vector3(3, 2.4, 1.6) },
        uColor2: { value: new Vector3(1, 0.6, 0.3) },
      }),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
    });
    const mesh = new Mesh(this.arcGeo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 2020;
    this.scene.add(mesh);
    return { mesh, mat, t: 1, dur: 1, r0: 1, r1: 1, width: 1, ring: false, vel: new Vector3() };
  }

  private makeTel(): TelFx {
    const mat = new ShaderMaterial({
      vertexShader: TEL_VERT,
      fragmentShader: TEL_FRAG,
      uniforms: withShared({
        uKind: { value: 0 },
        uT: { value: 0 },
        uFade: { value: 1 },
        uArc: { value: 1 },
        uInner: { value: 0.8 },
        uColor: { value: new Vector3(3, 0.55, 0.22) },
      }),
      transparent: true,
      depthWrite: false,
      // light laid over the ground, not added to it: on sunlit grass pure additive red washes out to pale gold
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const mesh = new Mesh(this.telGeo, mat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.renderOrder = 1990;
    this.scene.add(mesh);
    return { mesh, mat, t: 0, dur: 1, out: 0.2, live: false };
  }

  private freeArc(): ArcFx {
    let best = this.arcs[0];
    for (const a of this.arcs) {
      if (!a.mesh.visible) return a;
      if (a.t / a.dur > best.t / best.dur) best = a;
    }
    return best;
  }

  /**
   * A weapon trail: an arc of `arcDeg` centred on `yaw`, swept in direction
   * `dir` (+1 = from the right hand side to the left).
   */
  slash(origin: Vector3, yaw: number, range: number, arcDeg: number, dir: number, color: Rgb, opts: { tilt?: number; pitch?: number; dur?: number; inner?: number; color2?: Rgb } = {}): void {
    const a = this.freeArc();
    const span = Math.min(Math.PI * 2, (arcDeg * Math.PI) / 180);
    a.ring = false;
    a.t = 0;
    a.dur = opts.dur ?? 0.24;
    a.vel.set(0, 0, 0);
    const u = a.mat.uniforms;
    u.uMode.value = 0;
    u.uStart.value = dir > 0 ? -span / 2 : span / 2;
    u.uSpan.value = dir > 0 ? span : -span;
    u.uInner.value = range * (opts.inner ?? 0.42);
    u.uOuter.value = range;
    (u.uColor.value as Vector3).set(color[0], color[1], color[2]);
    const c2 = opts.color2 ?? color;
    (u.uColor2.value as Vector3).set(c2[0] * 0.7, c2[1] * 0.7, c2[2] * 0.7);
    a.mesh.position.copy(origin);
    a.mesh.rotation.set(opts.pitch ?? 0, yaw, opts.tilt ?? 0, 'YXZ');
    a.mesh.scale.setScalar(1);
    a.mesh.visible = true;
  }

  /** An expanding ring on the ground (or tilted by `normal`). */
  ring(pos: Vector3, r0: number, r1: number, dur: number, color: Rgb, width = 0.25, vel?: Vector3, facing?: Vector3): void {
    const a = this.freeArc();
    a.ring = true;
    a.t = 0;
    a.dur = dur;
    a.r0 = r0;
    a.r1 = r1;
    a.width = width;
    if (vel) a.vel.copy(vel);
    else a.vel.set(0, 0, 0);
    const u = a.mat.uniforms;
    u.uMode.value = 1;
    u.uStart.value = 0;
    u.uSpan.value = Math.PI * 2;
    (u.uColor.value as Vector3).set(color[0], color[1], color[2]);
    (u.uColor2.value as Vector3).set(color[0] * 0.5, color[1] * 0.5, color[2] * 0.5);
    a.mesh.position.copy(pos);
    if (facing) a.mesh.quaternion.setFromUnitVectors(UP, facing);
    else a.mesh.rotation.set(0, 0, 0);
    a.mesh.visible = true;
  }

  /** Ground warning for an incoming attack. Returns a handle index. */
  telegraph(kind: 'circle' | 'ring' | 'line' | 'arc', pos: Vector3, radius: number, time: number, opts: { dir?: Vector3; length?: number; arcDeg?: number; color?: Rgb; width?: number } = {}): void {
    let t = this.tels.find((x) => !x.live);
    if (!t) t = this.tels[0];
    t.live = true;
    t.t = 0;
    t.dur = Math.max(0.05, time);
    t.out = 0.18;
    const u = t.mat.uniforms;
    const c = opts.color ?? COL.danger;
    (u.uColor.value as Vector3).set(c[0], c[1], c[2]);
    u.uKind.value = kind === 'circle' ? 0 : kind === 'ring' ? 1 : kind === 'line' ? 2 : 3;
    u.uArc.value = ((opts.arcDeg ?? 90) * Math.PI) / 360;
    u.uInner.value = 1 - Math.min(0.9, (opts.width ?? radius * 0.25) / Math.max(radius, 0.1));
    const m = t.mesh;
    const yaw = opts.dir ? Math.atan2(opts.dir.x, opts.dir.z) : 0;
    if (kind === 'line') {
      const len = opts.length ?? 10;
      m.position.set(pos.x + Math.sin(yaw) * len * 0.5, pos.y + 0.12, pos.z + Math.cos(yaw) * len * 0.5);
      m.scale.set(radius, 1, len * 0.5);
    } else {
      m.position.set(pos.x, pos.y + 0.12, pos.z);
      m.scale.set(radius, 1, radius);
    }
    m.rotation.set(0, yaw, 0);
    m.visible = true;
  }

  // ───────────────────────── particle vocabulary ─────────────────────────

  /** Sparks flying off a hit, biased along `dir`. */
  spark(pos: Vector3, dir: Vector3, power: number, c: Rgb = COL.warm): void {
    const g = this.parts.glow;
    const n = Math.round(6 + power * 10);
    for (let i = 0; i < n; i++) {
      const sp = (5 + Math.random() * 11) * (0.6 + power * 0.7);
      _v.set(dir.x + (Math.random() - 0.5) * 1.5, dir.y + Math.random() * 0.9, dir.z + (Math.random() - 0.5) * 1.5).normalize();
      g.emit({ x: pos.x, y: pos.y, z: pos.z, vx: _v.x * sp, vy: _v.y * sp, vz: _v.z * sp, life: 0.16 + Math.random() * 0.22, size: 0.035 + Math.random() * 0.03, size1: 0.01, r: c[0], g: c[1], b: c[2], kind: P.streak, stretch: 0.035, drag: 3.5, gravity: 16 });
    }
    // the flash and the star at the point of impact
    g.emit({ x: pos.x, y: pos.y, z: pos.z, life: 0.12, size: 0.5 + power * 0.7, size1: 1.1 + power * 1.2, r: c[0], g: c[1], b: c[2], a: 0.7 });
    g.emit({ x: pos.x, y: pos.y, z: pos.z, life: 0.16, size: 0.7 + power * 0.9, size1: 0.2, r: c[0] * 1.3, g: c[1] * 1.3, b: c[2] * 1.3, kind: P.star, spin: 2 });
  }

  /** Soft puffs kicked off the ground. */
  dust(pos: Vector3, n: number, scale = 1, c: Rgb = COL.dust, up = 1): void {
    const s = this.parts.soft;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const sp = (0.8 + Math.random() * 2.2) * scale;
      s.emit({ x: pos.x + Math.cos(a) * 0.15 * scale, y: pos.y + 0.1, z: pos.z + Math.sin(a) * 0.15 * scale, vx: Math.cos(a) * sp, vy: (0.4 + Math.random() * 1.2) * up, vz: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.5, size: 0.16 * scale, size1: (0.5 + Math.random() * 0.4) * scale, r: c[0], g: c[1], b: c[2], a: 0.5, kind: P.puff, drag: 2.6, spin: 0.6 });
    }
  }

  /** Leaves, petals or paper scraps tumbling out. */
  flutter(pos: Vector3, n: number, c: Rgb, speed = 3, spread = 0.4): void {
    const s = this.parts.soft;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const sp = speed * (0.4 + Math.random());
      s.emit({ x: pos.x + (Math.random() - 0.5) * spread, y: pos.y + Math.random() * spread, z: pos.z + (Math.random() - 0.5) * spread, vx: Math.cos(a) * sp, vy: 1 + Math.random() * speed, vz: Math.sin(a) * sp, life: 0.9 + Math.random() * 0.9, size: 0.035 + Math.random() * 0.035, r: c[0] * (0.8 + Math.random() * 0.4), g: c[1] * (0.8 + Math.random() * 0.4), b: c[2], a: 1, kind: P.leaf, drag: 1.8, gravity: 4.5, spin: 6 + Math.random() * 6, ax: 1.2, az: 0.7 });
    }
  }

  /** Radial burst of glowing motes. */
  burst(pos: Vector3, n: number, c: Rgb, speed = 5, size = 0.08, life = 0.6, gravity = 0, kind: number = P.dot): void {
    const g = this.parts.glow;
    for (let i = 0; i < n; i++) {
      _v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const sp = speed * (0.35 + Math.random() * 0.9);
      g.emit({ x: pos.x, y: pos.y, z: pos.z, vx: _v.x * sp, vy: _v.y * sp, vz: _v.z * sp, life: life * (0.6 + Math.random() * 0.7), size, size1: size * 0.2, r: c[0], g: c[1], b: c[2], kind, stretch: kind === P.streak ? 0.04 : 0, drag: 2.4, gravity });
    }
  }

  /** The fan's gust: a cone of wind tearing forward. */
  gust(origin: Vector3, dir: Vector3, range = 10): void {
    const g = this.parts.glow;
    const s = this.parts.soft;
    const rx = dir.z;
    const rz = -dir.x;
    for (let i = 0; i < 46; i++) {
      const side = (Math.random() - 0.5) * 1.5;
      const up = (Math.random() - 0.35) * 0.7;
      const sp = range * (1.6 + Math.random() * 1.6);
      _v.set(dir.x + rx * side, up, dir.z + rz * side).normalize();
      const off = Math.random() * 1.2;
      g.emit({ x: origin.x + _v.x * off, y: origin.y + up * 0.5, z: origin.z + _v.z * off, vx: _v.x * sp, vy: _v.y * sp, vz: _v.z * sp, life: 0.32 + Math.random() * 0.25, size: 0.04 + Math.random() * 0.05, r: COL.cyan[0], g: COL.cyan[1], b: COL.cyan[2], a: 0.8, kind: P.streak, stretch: 0.07, drag: 2.2 });
    }
    for (let i = 0; i < 9; i++) {
      const side = (Math.random() - 0.5) * 1.2;
      const sp = range * (0.9 + Math.random() * 0.8);
      _v.set(dir.x + rx * side, 0.1, dir.z + rz * side).normalize();
      g.emit({ x: origin.x + _v.x, y: origin.y - 0.6 + Math.random() * 0.8, z: origin.z + _v.z, vx: _v.x * sp, vy: 0.6 + Math.random() * 1.5, vz: _v.z * sp, life: 0.4 + Math.random() * 0.3, size: 0.3, size1: 1.3, r: 0.22, g: 0.42, b: 0.48, a: 0.5, kind: P.puff, drag: 2.4, spin: 1 });
    }
    // three wind-rings fly down the cone, each larger than the last
    for (let i = 0; i < 3; i++) {
      _v.copy(origin).addScaledVector(dir, 0.8 + i * 0.9);
      _v2.copy(dir).multiplyScalar(range * (2.6 - i * 0.5));
      this.ring(_v, 0.4 + i * 0.25, 1.7 + i * 0.9, 0.3 + i * 0.06, COL.cyan, 0.16, _v2, dir);
    }
  }

  /** A foe bursting apart. */
  poof(pos: Vector3, size: number, c: Rgb = COL.cloud): void {
    const s = this.parts.soft;
    for (let i = 0; i < 12; i++) {
      _v.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize();
      const sp = 2 + Math.random() * 3.5;
      s.emit({ x: pos.x + _v.x * size * 0.3, y: pos.y + _v.y * size * 0.5, z: pos.z + _v.z * size * 0.3, vx: _v.x * sp, vy: _v.y * sp + 1, vz: _v.z * sp, life: 0.55 + Math.random() * 0.4, size: size * 0.35, size1: Math.min(size, 3.2) * (0.8 + Math.random() * 0.5), r: c[0], g: c[1], b: c[2], a: size > 2 ? 0.42 : 0.6, kind: P.puff, drag: 3, spin: 1 });
    }
    this.burst(pos, 14, COL.warm, 7, 0.07, 0.55, 5);
    // the flash stays a flash: big poofs (bosses, slams) must never white out a phone screen
    this.parts.glow.emit({ x: pos.x, y: pos.y, z: pos.z, life: 0.2, size: Math.min(size * 0.8, 2), size1: Math.min(size * 2.2, 4.5), r: 2.4, g: 2.0, b: 1.4, a: size > 2 ? 0.3 : 0.5 });
  }

  /** One streak of driven rain. */
  rain(x: number, y: number, z: number, vx: number, vy: number, vz: number): void {
    this.parts.glow.emit({ x, y, z, vx, vy, vz, life: 0.32 + Math.random() * 0.2, size: 0.035, size1: 0.02, r: 1.0, g: 1.5, b: 1.8, a: 0.65, kind: P.streak, stretch: 0.045 });
  }

  /** A torn scrap of cloud whipping past: big, soft, faint. */
  scud(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: Rgb = COL.cloud): void {
    this.parts.soft.emit({ x, y, z, vx, vy, vz, life: 1.1, size: 2.4, size1: 5.5, r: c[0], g: c[1], b: c[2], a: 0.2, inOut: 1 });
  }

  /** Column of light and rising motes (level up, shrine lit, chime found). */
  pillar(pos: Vector3, c: Rgb, height = 5, n = 40): void {
    const g = this.parts.glow;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const r = 0.3 + Math.random() * 0.9;
      g.emit({ x: pos.x + Math.cos(a) * r, y: pos.y + Math.random() * 0.6, z: pos.z + Math.sin(a) * r, vx: -Math.sin(a) * 1.4, vy: height * (0.5 + Math.random() * 0.8), vz: Math.cos(a) * 1.4, life: 0.7 + Math.random() * 0.8, size: 0.05 + Math.random() * 0.06, r: c[0], g: c[1], b: c[2], kind: i % 3 === 0 ? P.star : P.streak, stretch: 0.05, drag: 0.8, spin: 3 });
    }
    _v.copy(pos).setY(pos.y + 0.15);
    this.ring(_v, 0.3, 3.4, 0.7, c, 0.5);
    this.ring(_v, 0.2, 2.2, 0.45, COL.white, 0.3);
    g.emit({ x: pos.x, y: pos.y + 1, z: pos.z, life: 0.5, size: 1.2, size1: 3.5, r: c[0], g: c[1], b: c[2], a: 0.5 });
  }

  update(dt: number): void {
    this.parts.update(dt);
    for (const a of this.arcs) {
      if (!a.mesh.visible) continue;
      a.t += dt;
      const k = a.t / a.dur;
      if (k >= 1) {
        a.mesh.visible = false;
        continue;
      }
      const u = a.mat.uniforms;
      u.uT.value = k;
      if (a.ring) {
        const e = 1 - (1 - k) * (1 - k);
        const r = a.r0 + (a.r1 - a.r0) * e;
        u.uOuter.value = r;
        u.uInner.value = Math.max(0, r - a.width * (1 + e * 2));
        a.mesh.position.addScaledVector(a.vel, dt);
        a.vel.multiplyScalar(Math.exp(-3 * dt));
      }
    }
    for (const t of this.tels) {
      if (!t.live) continue;
      t.t += dt;
      const u = t.mat.uniforms;
      const k = t.t / t.dur;
      u.uT.value = Math.min(1, k);
      u.uFade.value = k < 1 ? Math.min(1, t.t * 8) : Math.max(0, 1 - (t.t - t.dur) / t.out) * 1.8;
      if (t.t > t.dur + t.out) {
        t.live = false;
        t.mesh.visible = false;
      }
    }
  }
}
