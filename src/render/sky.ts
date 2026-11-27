/**
 * The sky: a painted dome, the sun, towering cumulus beyond the zone, and
 * the cloud sea that is the floor of the world.
 */
import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  DynamicDrawUsage,
  IcosahedronGeometry,
  InstancedMesh,
  LessEqualDepth,
  Matrix4,
  Mesh,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Scene,
} from 'three';
import { GLSL_COMMON, GLSL_VCOMMON, PAL, shared, withShared } from './shared';
import { Rng } from '../util/rng';
import { noise3 } from '../util/noise';

const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position = p.xyww;
}
`;

const SKY_FRAG = /* glsl */ `
${GLSL_COMMON}
uniform vec3 uSkyZenith;
uniform vec3 uSkyMid;
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 haze = skyHaze(d);
  float sa = max(dot(d, uSunDir), 0.0);
  float side = dot(d, uSunDir) * 0.5 + 0.5;
  vec3 mid = mix(vec3(0.42, 0.34, 0.62), uSkyMid, smoothstep(0.1, 0.85, side));
  vec3 col = mix(haze, mid, smoothstep(0.0, 0.3, h) * (1.0 - sa * sa * 0.6));
  col = mix(col, uSkyZenith, smoothstep(0.1, 0.7, h));
  col = mix(col, mix(haze, uFogLow, 0.6), smoothstep(0.02, -0.22, h));

  // brushed high cloud, streaked along the wind
  if (h > 0.0) {
    vec2 w = normalize(uWind.xy);
    vec2 p = d.xz / (h + 0.22);
    vec2 q = vec2(dot(p, w), dot(p, vec2(-w.y, w.x)));
    float t = uTime * 0.006;
    float n = fbm(vec2(q.x * 0.55 - t, q.y * 1.9) + 3.7);
    float n2 = fbm(vec2(q.x * 1.3 - t * 1.7, q.y * 4.2) + 9.1);
    float m = smoothstep(0.46, 0.78, n * 0.72 + n2 * 0.38) * smoothstep(0.02, 0.2, h) * smoothstep(1.0, 0.45, h);
    vec3 cc = mix(uCloudShade * 1.05, uCloudLit, smoothstep(0.35, 0.95, n2 + sa * 0.5));
    cc += uSunColor * pow(sa, 6.0) * 0.25;
    col = mix(col, cc, m * 0.62);
  }

  // the sun: a soft disc inside a wide warm bloom
  col += uSunColor * (smoothstep(0.99955, 0.99985, sa) * 7.0 + pow(sa, 260.0) * 1.0 + pow(sa, 30.0) * 0.26 + pow(sa, 5.0) * 0.07);
  gl_FragColor = vec4(col, 1.0);
}
`;

const CLOUD_VERT = /* glsl */ `
${GLSL_VCOMMON}
varying vec3 vWpos;
varying vec3 vNormal;
varying float vLocalY;
void main(){
  vec3 n = normal;
  vec4 lp = vec4(position, 1.0);
  vLocalY = position.y;
  #ifdef USE_INSTANCING
    vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    n = normalize(n / sc);
    lp = instanceMatrix * lp;
    // slow breathing so the sea is never still
    float ph = instanceMatrix[3].x * 0.013 + instanceMatrix[3].z * 0.017;
    lp.y += sin(uTime * 0.11 + ph) * sc.y * 0.07;
    lp.x += sin(uTime * 0.05 + ph * 1.7) * sc.x * 0.03;
  #endif
  vec4 wp = modelMatrix * lp;
  vWpos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const CLOUD_FRAG = /* glsl */ `
${GLSL_COMMON}
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform vec3 uCloudDeep;
uniform float uDetail;
uniform float uSeaBlend;
varying vec3 vWpos;
varying vec3 vNormal;
varying float vLocalY;
void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWpos);
  vec3 q = vWpos * uDetail + vec3(uTime * 0.004, 0.0, uTime * 0.002);
  float n = fbm3(q);
  float n2 = vnoise3(q * 3.1 + 4.0);
  // lumpy normal: push it around with the noise gradient we can afford
  N = normalize(N + (vec3(n2, n, vnoise3(q * 2.3 + 9.0)) - 0.5) * 0.9);
  float ndl = dot(N, uSunDir);
  float lit = smoothstep(-0.45, 0.8, ndl + (n - 0.5) * 0.7);
  lit = mix(lit, smoothstep(0.3, 0.62, lit), 0.55);
  vec3 col = mix(uCloudShade, uCloudLit, lit);
  col = mix(uCloudDeep, col, smoothstep(-1.0, 0.25, N.y + (n - 0.5) * 0.6));
  float fr = 1.0 - max(dot(N, V), 0.0);
  float toSun = max(dot(-V, uSunDir), 0.0);
  // silver (gold) lining when the sun is behind the cloud
  col += uSunColor * fr * fr * (0.08 + toSun * toSun * toSun * 1.25) * 0.55;
  // puffs melt into the sea they rise out of
  float sea = smoothstep(uCloudY + 3.0, uCloudY - 9.0, vWpos.y) * uSeaBlend;
  col = mix(col, mix(uCloudShade, uCloudLit, 0.42), sea);
  col = applyFog(col, vWpos);
  gl_FragColor = vec4(col, 1.0);
}
`;

const SEA_VERT = /* glsl */ `
varying vec3 vWpos;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWpos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const SEA_FRAG = /* glsl */ `
${GLSL_COMMON}
uniform vec3 uCloudLit;
uniform vec3 uCloudShade;
uniform vec3 uCloudDeep;
varying vec3 vWpos;
float billow(vec2 p){
  float t = uTime * 0.012;
  float a = fbm(p * 0.0042 + vec2(t, t * 0.4));
  float b = fbm(p * 0.013 - vec2(t * 1.6, 0.0) + 5.0);
  return a * 0.68 + b * 0.32;
}
void main(){
  vec2 p = vWpos.xz;
  float n = billow(p);
  // light the billows from the low sun using the slope of the noise toward it
  vec2 sd = normalize(uSunDir.xz);
  float n1 = billow(p + sd * 22.0);
  float slope = (n - n1) * 5.0;
  float lit = smoothstep(-0.5, 0.7, slope + (n - 0.5) * 1.2);
  vec3 col = mix(uCloudShade, uCloudLit, lit * 0.9);
  col = mix(uCloudDeep, col, smoothstep(0.25, 0.58, n));
  vec3 V = normalize(cameraPosition - vWpos);
  float toSun = max(dot(-V, uSunDir), 0.0);
  col += uSunColor * pow(toSun, 5.0) * 0.16 * smoothstep(0.35, 0.75, n);
  col = applyFog(col, vWpos);
  gl_FragColor = vec4(col, 1.0);
}
`;

function cloudUniforms(detail: number, seaBlend: number) {
  return withShared({
    uCloudLit: { value: PAL.cloudLit },
    uCloudShade: { value: PAL.cloudShade },
    uCloudDeep: { value: PAL.cloudDeep },
    uDetail: { value: detail },
    uSeaBlend: { value: seaBlend },
  });
}

/** A cumulus tower as one lumpy mesh: a pile of displaced spheres. */
function buildTower(rng: Rng, radius: number, height: number): BufferGeometry {
  const blobs: { c: Vector3; r: number }[] = [];
  const base = new Vector3(0, 0, 0);
  const nBase = 5 + Math.floor(radius / 60);
  for (let i = 0; i < nBase; i++) {
    const a = rng.next() * Math.PI * 2;
    const d = radius * rng.range(0.15, 0.85);
    const r = radius * rng.range(0.38, 0.62);
    blobs.push({ c: new Vector3(Math.cos(a) * d, r * 0.25, Math.sin(a) * d), r });
  }
  // climb: each tier is narrower, with shoulders that bulge out
  const tiers = Math.max(2, Math.round(height / (radius * 0.55)));
  const lean = new Vector3(rng.range(-0.25, 0.25), 0, rng.range(-0.25, 0.25));
  for (let t = 1; t <= tiers; t++) {
    const f = t / tiers;
    const tierR = radius * (1 - f * 0.62) * rng.range(0.75, 1.05);
    const y = height * f * 0.92;
    const n = Math.max(2, Math.round(4 * (1 - f) + 2));
    for (let i = 0; i < n; i++) {
      const a = rng.next() * Math.PI * 2;
      const d = tierR * rng.range(0.1, 0.7);
      const r = tierR * rng.range(0.42, 0.7);
      blobs.push({ c: new Vector3(Math.cos(a) * d + lean.x * y, y + rng.range(-0.1, 0.1) * r, Math.sin(a) * d + lean.z * y), r });
    }
  }
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const tmp = new Vector3();
  const seed = Math.floor(rng.next() * 9999);
  for (const b of blobs) {
    const g = new IcosahedronGeometry(1, b.r > radius * 0.5 ? 3 : 2);
    // merge duplicate verts so displacement does not crack the sphere
    const p = g.getAttribute('position');
    const off = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      tmp.fromBufferAttribute(p, i).normalize();
      const n = noise3(tmp.x * 2.1 + b.c.x * 0.01, tmp.y * 2.1 + b.c.y * 0.01, tmp.z * 2.1 + b.c.z * 0.01, seed);
      const n2 = noise3(tmp.x * 5.3, tmp.y * 5.3 + 7, tmp.z * 5.3, seed + 3);
      const rr = b.r * (1 + n * 0.22 + n2 * 0.08);
      const squash = tmp.y < 0 ? 0.55 : 1;
      pos.push(b.c.x + tmp.x * rr, b.c.y + tmp.y * rr * squash, b.c.z + tmp.z * rr);
      nor.push(tmp.x, tmp.y, tmp.z);
    }
    for (let i = 0; i < p.count; i++) idx.push(off + i);
    g.dispose();
  }
  void base;
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return geo;
}

export class Sky {
  readonly group = new Object3D();
  private dome: Mesh;
  private sea: Mesh;
  private puffs: InstancedMesh[] = [];

  constructor(scene: Scene, opts: { cloudY: number; seed?: number }) {
    const rng = new Rng(opts.seed ?? 20261);
    shared.uCloudY.value = opts.cloudY;

    // dome
    this.dome = new Mesh(
      new SphereGeometry(1, 32, 20),
      new ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: withShared({
          uSkyZenith: { value: PAL.skyZenith },
          uSkyMid: { value: PAL.skyMid },
          uCloudLit: { value: PAL.cloudLit },
          uCloudShade: { value: PAL.cloudShade },
        }),
        side: BackSide,
        depthWrite: false,
        depthFunc: LessEqualDepth,
      }),
    );
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 1000;
    this.group.add(this.dome);

    // the cloud sea itself: one huge disc under the billows
    this.sea = new Mesh(
      new CircleGeometry(9000, 48),
      new ShaderMaterial({
        vertexShader: SEA_VERT,
        fragmentShader: SEA_FRAG,
        uniforms: cloudUniforms(0.01, 1),
      }),
    );
    this.sea.rotation.x = -Math.PI / 2;
    this.sea.position.y = opts.cloudY - 5;
    this.sea.renderOrder = 900;
    this.group.add(this.sea);

    // billows rising out of the sea
    const puffMat = new ShaderMaterial({
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      uniforms: cloudUniforms(0.011, 1),
    });
    const m = new Matrix4();
    const makePuffs = (count: number, detail: number, place: (i: number) => [number, number, number, number, number]) => {
      const mesh = new InstancedMesh(new IcosahedronGeometry(1, detail), puffMat, count);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      for (let i = 0; i < count; i++) {
        const [x, z, sx, sy, yOff] = place(i);
        m.makeScale(sx, sy, sx * rng.range(0.8, 1.25));
        m.setPosition(x, opts.cloudY + yOff, z);
        mesh.setMatrixAt(i, m);
      }
      mesh.frustumCulled = false;
      mesh.renderOrder = 890;
      this.group.add(mesh);
      this.puffs.push(mesh);
    };
    // dense under the zone
    makePuffs(300, 3, () => {
      const x = rng.range(-420, 420);
      const z = rng.range(-420, 420);
      const s = rng.range(26, 60);
      const sy = s * rng.range(0.32, 0.6);
      return [x, z, s, sy, -sy * rng.range(0.25, 0.6)];
    });
    // rolling out to the horizon, bigger and sparser
    makePuffs(620, 2, () => {
      const a = rng.next() * Math.PI * 2;
      const d = 380 + Math.pow(rng.next(), 1.6) * 3800;
      const s = rng.range(50, 130) * (1 + d / 2600);
      const sy = s * rng.range(0.25, 0.5);
      return [Math.cos(a) * d, Math.sin(a) * d, s, sy, -sy * rng.range(0.3, 0.65)];
    });

    // cumulus towers ringing the zone
    const towerMat = new ShaderMaterial({
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      uniforms: cloudUniforms(0.0045, 1),
    });
    const towers = 22;
    for (let i = 0; i < towers; i++) {
      const a = (i / towers) * Math.PI * 2 + rng.range(-0.12, 0.12);
      const d = rng.range(620, 1500) + (i % 3 === 0 ? 700 : 0);
      const radius = rng.range(110, 240) * (d / 900);
      const height = radius * rng.range(1.5, 3.2);
      const mesh = new Mesh(buildTower(rng, radius, height), towerMat);
      mesh.position.set(Math.cos(a) * d, opts.cloudY - radius * 0.12, Math.sin(a) * d);
      mesh.rotation.y = rng.next() * Math.PI * 2;
      mesh.renderOrder = 880;
      this.group.add(mesh);
    }
    // a few drifting banks at mid height, far off, to layer the distance
    for (let i = 0; i < 9; i++) {
      const a = rng.next() * Math.PI * 2;
      const d = rng.range(900, 2400);
      const radius = rng.range(90, 180);
      const mesh = new Mesh(buildTower(rng, radius, radius * 0.5), towerMat);
      mesh.scale.set(2.4, 0.8, 1.5);
      mesh.position.set(Math.cos(a) * d, rng.range(240, 620), Math.sin(a) * d);
      mesh.rotation.y = rng.next() * Math.PI * 2;
      mesh.renderOrder = 880;
      this.group.add(mesh);
    }

    scene.add(this.group);
  }

  update(camPos: Vector3): void {
    this.dome.position.copy(camPos);
    this.dome.scale.setScalar(3000);
    this.dome.updateMatrixWorld();
  }
}
