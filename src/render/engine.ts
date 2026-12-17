/**
 * Renderer + frame pipeline:
 *   sun shadow map -> HDR scene (MSAA) -> bloom chain + light shafts -> grade to screen.
 */
import {
  Color,
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  LessEqualCompare,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
  type Texture,
} from 'three';
import { shared, SUN_DIR } from './shared';
import { Governor, tierQuality } from './governor';
import { grassLod } from './grass';
import { CONTACT } from './contact';
import { ShadowCasters } from './shadowCasters';
import type { Sky } from './sky';

export const LAYER_SHADOW = 1;

export interface Quality {
  name: 'low' | 'mid' | 'high';
  /** Cap on device pixel ratio for the 3D buffer. */
  maxDpr: number;
  /** Cap on the longest side of the 3D buffer in pixels. */
  maxLong: number;
  msaa: number;
  shadowSize: number;
  shadowRange: number;
  rays: boolean;
  grassDensity: number;
}

export const QUALITY: Record<Quality['name'], Quality> = {
  low: { name: 'low', maxDpr: 1.5, maxLong: 1400, msaa: 2, shadowSize: 1024, shadowRange: 60, rays: false, grassDensity: 0.5 },
  mid: { name: 'mid', maxDpr: 2, maxLong: 1800, msaa: 4, shadowSize: 2048, shadowRange: 75, rays: true, grassDensity: 0.8 },
  high: { name: 'high', maxDpr: 2, maxLong: 2600, msaa: 4, shadowSize: 2048, shadowRange: 85, rays: true, grassDensity: 1 },
};

const FS_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

function fsMaterial(frag: string, uniforms: Record<string, { value: unknown }>): ShaderMaterial {
  return new ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
}

const PREFILTER_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uTexel;
uniform float uThreshold;
void main(){
  vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-0.5, -0.5)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2( 0.5, -0.5)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2(-0.5,  0.5)).rgb
         + texture2D(tSrc, vUv + uTexel * vec2( 0.5,  0.5)).rgb;
  c *= 0.25;
  c = min(c, vec3(24.0));
  float l = max(c.r, max(c.g, c.b));
  float knee = uThreshold * 0.6;
  float soft = clamp(l - uThreshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float w = max(soft, l - uThreshold) / max(l, 1e-4);
  gl_FragColor = vec4(c * w, 1.0);
}
`;

const DOWN_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uTexel;
void main(){
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}
`;

const UP_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSrc;
uniform sampler2D tAdd;
uniform vec2 uTexel;
uniform float uSpread;
void main(){
  vec2 t = uTexel * uSpread;
  vec3 c = texture2D(tSrc, vUv + vec2(-t.x * 2.0, 0.0)).rgb;
  c += texture2D(tSrc, vUv + vec2( t.x * 2.0, 0.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(0.0, -t.y * 2.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(0.0,  t.y * 2.0)).rgb;
  c += texture2D(tSrc, vUv + vec2(-t.x,  t.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2( t.x,  t.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2(-t.x, -t.y)).rgb * 2.0;
  c += texture2D(tSrc, vUv + vec2( t.x, -t.y)).rgb * 2.0;
  gl_FragColor = vec4(c / 12.0 + texture2D(tAdd, vUv).rgb, 1.0);
}
`;

const RAYS_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tSrc;
uniform vec2 uSunUv;
uniform float uAmount;
uniform float uAspect;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec2 d = uSunUv - vUv;
  float jitter = ign(gl_FragCoord.xy);
  const int N = 20;
  vec2 stepv = d / float(N) * 0.92;
  vec2 uv = vUv + stepv * jitter;
  vec3 acc = vec3(0.0);
  float w = 1.0;
  for (int i = 0; i < N; i++){
    acc += texture2D(tSrc, uv).rgb * w;
    w *= 0.955;
    uv += stepv;
  }
  vec2 dd = d; dd.x *= uAspect;
  float fall = 1.0 / (1.0 + dot(dd, dd) * 1.6);
  gl_FragColor = vec4(acc / float(N) * uAmount * fall, 1.0);
}
`;

const COMPOSITE_FRAG = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tRays;
uniform float uBloom;
uniform float uRays;
uniform float uExposure;
uniform float uTime;
uniform vec2 uSunUv;
uniform float uAspect;
uniform vec4 uFx;      // x: radial blur (speed), y: damage flash, z: low-hp pulse, w: fade to light
uniform vec4 uFx2;     // x: desaturate, y: vignette strength, z: cyan boost tint, w: dive tunnel
uniform vec3 uFadeColor;
uniform float uPaint;
uniform vec2 uDialogue; // distance to speaker in metres, aperture
${CONTACT}
vec3 tonemap(vec3 x){
  // filmic shoulder that keeps golden highlights saturated
  x = max(x, 0.0);
  vec3 a = x * (x * 2.2 + 0.06);
  vec3 b = x * (x * 2.05 + 0.62) + 0.11;
  return clamp(a / b, 0.0, 1.0);
}
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec2 uv = vUv;
  vec2 c = uv - 0.5;
  vec3 col;
  float blur = uFx.x;
  if (blur > 0.002) {
    // speed: streak the frame away from the centre, keeping the middle crisp
    float r = length(c * vec2(uAspect, 1.0));
    float amt = blur * smoothstep(0.12, 0.75, r) * 0.085;
    float j = ign(gl_FragCoord.xy) - 0.5;
    col = vec3(0.0);
    for (int i = 0; i < 6; i++){
      float t = (float(i) + j) / 6.0;
      col += texture2D(tScene, uv - c * amt * t).rgb;
    }
    col /= 6.0;
  } else {
    col = texture2D(tScene, uv).rgb;
  }
  // Gather behind the subject only. Reject samples from the near
  // silhouette so the strands of hair stay dark against the sky.
  // This runs on the resolved linear colour before tone mapping.
  float focusWeight=0.;
  if (uDialogue.y > .008) {
    float plane=uDialogue.x+.32;
    float coc=max(0.,1.-plane/cameraDepth(uv))*uDialogue.y;
    if(coc>.008){
      float r=clamp(uResolution.y*.0051,2.9,5.45)*coc;
      focusWeight=smoothstep(.15,.82,r);
      vec2 inv=1./uResolution;
      float seed=ign(gl_FragCoord.xy)*.73;
      vec2 ray=vec2(cos(seed),sin(seed));
      const mat2 spin=mat2(-.737369,.67549,-.67549,-.737369);
      int taps=uContact>1.5?22:13;
      vec3 sum=col;float n=1.;
      for(int i=0;i<22;i++){
        if(i>=taps)break;
        vec2 sampleUv=uv+ray*sqrt((float(i)+.5)/float(taps))*r*inv;
        float w=smoothstep(plane-.07,plane+.32,cameraDepth(sampleUv));
        sum+=w*texture2D(tScene,sampleUv).rgb;
        n+=w;
        ray=spin*ray;
      }
      col=mix(col,sum/n,focusWeight);
    }
  }
  if(uPaint>.5){
    float ao=focusWeight>.999?1.:mix(shadeNear(uv),1.,focusWeight);
    col*=mix(vec3(ao),vec3(1.),vec3(.013,.022,.113));
  }
  vec3 bloom = texture2D(tBloom, uv).rgb;
  col += bloom * uBloom;
  vec3 ry = texture2D(tRays, uv).rgb;
  col += ry / (1.0 + 0.9 * max(ry.r, max(ry.g, ry.b))) * uRays;
  col *= uExposure;
  const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
  if (uPaint < 0.5) {
    col = tonemap(col);
    float l = dot(col, luma);
    col = mix(vec3(l), col, 1.12 - uFx2.x);
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.28);
    col = col * 0.965 + vec3(0.052, 0.034, 0.05);
    col *= vec3(1.02, 1.0, 0.985);
  } else {
    // Retain the hue of sunset. Reduce the effect for the solar disc.
    float peak = max(max(col.r, col.g), max(col.b, 0.0001));
    float plum = uPaint-1.0;
    col = mix(tonemap(col),col*tonemap(vec3(peak)).r/peak,
              mix(0.40,0.55,plum)*(1.0-smoothstep(2.8,6.0,peak)));
    float l = dot(col,luma);
    col = mix(vec3(l),col, mix(0.96,1.02,plum)-uFx2.x);
    // Pivot on perceived brightness to preserve colour in dark corners.
    float shade = 1.0-smoothstep(0.14,0.52,l);
    vec3 film = mix(col*col*(3.0-2.0*col),col*l*(3.0-2.0*l),shade);
    col = mix(col,film,mix(0.20,0.34,plum));
    col += mix(vec3(.036,.027,.035),vec3(.010,.006,.017),plum)*shade;
    col *= mix(vec3(1.02,1.0,.964),vec3(1.035,1.002,.944),plum);
  }

  // boost tint (cyan wind) at the frame edges
  float r2 = dot(c, c);
  col += vec3(0.25, 0.85, 1.0) * uFx2.z * smoothstep(0.08, 0.5, r2) * 0.22;
  // dive tunnel: pale streaks closing in
  col = mix(col, vec3(1.0, 0.95, 0.88), uFx2.w * smoothstep(0.1, 0.55, r2) * 0.35);

  // vignette toward plum, never black
  float vig = smoothstep(0.18, 0.78, r2 * 1.35);
  col = mix(col, col * vec3(0.62, 0.5, 0.6), vig * uFx2.y);

  // damage: warm red pulse from the edges; low hp: slow heartbeat
  float edge = smoothstep(0.05, 0.5, r2);
  col = mix(col, vec3(0.95, 0.22, 0.18), edge * uFx.y * 0.55);
  col = mix(col, vec3(0.8, 0.2, 0.25), edge * uFx.z * (0.5 + 0.5 * sin(uTime * 5.0)) * 0.3);

  col = mix(col, uFadeColor, uFx.w);
  col += (ign(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
  gl_FragColor = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}
`;

const DEPTH_VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec4 aMat;
uniform float uTime;
uniform vec4 uWind;
void main(){
  vec3 transformed = position;
  #include <skinbase_vertex>
  #include <skinning_vertex>
  vec4 lp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    lp = instanceMatrix * lp;
  #endif
  vec4 wp = modelMatrix * lp;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export class Engine {
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  sky?: Sky;
  readonly camera = new PerspectiveCamera(60, 1, 0.25, 6000);
  readonly canvas: HTMLCanvasElement;
  /** The chosen preset (what the menu shows). */
  quality: Quality;
  /** Trades buffer resolution, then shadow / shaft / grass tiers, for a steady frame rate. Off with `?nogov`. */
  readonly governor = new Governor();
  /** The preset with the governor's tier applied: what is actually drawn. */
  private eff: Quality;
  private lastFrame = 0;

  /** Point the shadow map is centred on (usually the player). */
  readonly shadowFocus = new Vector3();
  private shadowCam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
  private shadowRT!: WebGLRenderTarget;
  private depthMat: ShaderMaterial;
  private readonly shadowCasters = new ShadowCasters(LAYER_SHADOW);

  private sceneRT!: WebGLRenderTarget;
  private bloomRTs: WebGLRenderTarget[] = [];
  private bloomUp: WebGLRenderTarget[] = [];
  private raysRT!: WebGLRenderTarget;

  private fsScene = new Scene();
  private fsCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private fsQuad: Mesh;
  private matPrefilter: ShaderMaterial;
  private matDown: ShaderMaterial;
  private matUp: ShaderMaterial;
  private matRays: ShaderMaterial;
  private matComposite: ShaderMaterial;

  /** Tunable post values (the game drives these). */
  readonly post = {
    exposure: 1.0,
    bloom: 0.3,
    rays: 0.3,
    threshold: 1.25,
    vignette: 0.55,
    radialBlur: 0,
    focus: 1.4,
    aperture: 0,
    damage: 0,
    lowHp: 0,
    fade: 0,
    fadeColor: new Color(1, 0.93, 0.82),
    desat: 0,
    boostTint: 0,
    dive: 0,
  };
  readonly passes = {
    shadow: { draws: 0, triangles: 0 },
    scene: { draws: 0, triangles: 0 },
    post: { draws: 0, triangles: 0 },
  };

  width = 1;
  height = 1;
  pixelW = 1;
  pixelH = 1;
  time = 0;
  private sunUv = new Vector2(0.5, 0.5);
  private tmpV = new Vector3();
  private tmpM = new Matrix4();
  private tmpR = new Vector3();
  private tmpU = new Vector3();
  private biasM = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  /** Vertical field of view requested by the camera rig for a 16:9 landscape frame. */
  baseFov = 58;

  constructor(canvas: HTMLCanvasElement, quality: Quality) {
    // The scene root is fixed at the origin. Let each child mark its own transform dirty.
    this.scene.matrixAutoUpdate = false;
    this.canvas = canvas;
    this.quality = quality;
    this.eff = quality;
    if (/[?&](nogov\b|res=1\b)/.test(location.search)) this.governor.enabled = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.governor.pause();
    });
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0xffcf9a, 1);
    this.renderer.info.autoReset = false;

    this.depthMat = new ShaderMaterial({
      vertexShader: DEPTH_VERT,
      fragmentShader: 'void main(){ gl_FragColor = vec4(1.0); }',
      uniforms: { uTime: shared.uTime, uWind: shared.uWind },
    });
    this.depthMat.colorWrite = false;

    this.fsQuad = new Mesh(new PlaneGeometry(2, 2));
    this.fsQuad.frustumCulled = false;
    this.fsScene.add(this.fsQuad);

    this.matPrefilter = fsMaterial(PREFILTER_FRAG, { tSrc: { value: null }, uTexel: { value: new Vector2() }, uThreshold: { value: 1 } });
    this.matDown = fsMaterial(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new Vector2() } });
    this.matUp = fsMaterial(UP_FRAG, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new Vector2() }, uSpread: { value: 1 } });
    this.matRays = fsMaterial(RAYS_FRAG, { tSrc: { value: null }, uSunUv: { value: this.sunUv }, uAmount: { value: 1 }, uAspect: { value: 1 } });
    this.matComposite = fsMaterial(COMPOSITE_FRAG, {
      uPaint: shared.uPaint,
      tScene: { value: null },
      tDepth: { value: null },
      uLens: { value: new Vector4() },
      uResolution: shared.uResolution,
      uContact: { value: 2 },
      uDialogue: { value: new Vector2() },
      uKeyView: { value: new Vector3() },
      tBloom: { value: null },
      tRays: { value: null },
      uBloom: { value: 0.5 },
      uRays: { value: 1 },
      uExposure: { value: 1 },
      uTime: { value: 0 },
      uSunUv: { value: this.sunUv },
      uAspect: { value: 1 },
      uFx: { value: new Vector4() },
      uFx2: { value: new Vector4() },
      uFadeColor: { value: new Color(1, 1, 1) },
    });

    this.buildShadow();
    this.resize();
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.eff = q;
    this.governor.reset();
    grassLod.density = 1;
    this.shadowRT.dispose();
    this.buildShadow();
    this.resize(true);
  }

  /** Apply the governor's current resolution scale and tier. */
  private applyGovernor(): void {
    const eff = tierQuality(this.quality, this.governor.tier);
    const reshadow = eff.shadowSize !== this.eff.shadowSize;
    this.eff = eff;
    if (reshadow) {
      this.shadowRT.dispose();
      this.buildShadow();
    }
    grassLod.density = eff.grassDensity / this.quality.grassDensity;
    this.resize();
  }

  private buildShadow(): void {
    const s = this.eff.shadowSize;
    const depth = new DepthTexture(s, s, UnsignedIntType);
    depth.minFilter = LinearFilter;
    depth.magFilter = LinearFilter;
    depth.compareFunction = LessEqualCompare;
    this.shadowRT = new WebGLRenderTarget(s, s, { depthTexture: depth, depthBuffer: true, format: RGBAFormat });
    shared.uShadowMap.value = depth;
    shared.uShadowParams.value.set(1 / s, 0.1, this.quality.shadowRange, 1);
  }

  resize(force = false): void {
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    const q = this.quality;
    let dpr = Math.min(window.devicePixelRatio || 1, q.maxDpr);
    const long = Math.max(w, h) * dpr;
    if (long > q.maxLong) dpr *= q.maxLong / long;
    dpr *= this.governor.scale;
    const pw = Math.max(2, Math.round(w * dpr));
    const ph = Math.max(2, Math.round(h * dpr));
    if (!force && pw === this.pixelW && ph === this.pixelH && w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.pixelW = pw;
    this.pixelH = ph;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(pw, ph, false);
    shared.uResolution.value.set(pw, ph);

    this.sceneRT?.dispose();
    this.sceneRT = new WebGLRenderTarget(pw, ph, {
      type: HalfFloatType,
      samples: q.msaa,
      depthTexture: new DepthTexture(pw, ph, UnsignedIntType),
      resolveDepthBuffer: true,
      depthBuffer: true,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });

    for (const rt of this.bloomRTs) rt.dispose();
    for (const rt of this.bloomUp) rt.dispose();
    this.bloomRTs = [];
    this.bloomUp = [];
    let bw = Math.max(2, pw >> 1);
    let bh = Math.max(2, ph >> 1);
    const levels = 6;
    for (let i = 0; i < levels; i++) {
      const opts = { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter, magFilter: LinearFilter };
      this.bloomRTs.push(new WebGLRenderTarget(bw, bh, opts));
      if (i < levels - 1) this.bloomUp.push(new WebGLRenderTarget(bw, bh, opts));
      bw = Math.max(2, bw >> 1);
      bh = Math.max(2, bh >> 1);
    }
    this.raysRT?.dispose();
    this.raysRT = new WebGLRenderTarget(Math.max(2, pw >> 2), Math.max(2, ph >> 2), {
      type: HalfFloatType,
      depthBuffer: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    });

    const aspect = w / h;
    this.camera.aspect = aspect;
    this.applyFov();
  }

  /** Portrait needs a taller field of view so the world does not feel like a keyhole. */
  applyFov(): void {
    const aspect = this.camera.aspect;
    let fov = this.baseFov;
    if (aspect < 1) {
      // keep the horizontal view from collapsing: blend toward a fixed horizontal fov
      const hfovTarget = 46 * (Math.PI / 180) * (this.baseFov / 58);
      const v = 2 * Math.atan(Math.tan(hfovTarget / 2) / aspect) * (180 / Math.PI);
      fov = Math.min(Math.max(this.baseFov + 6, v), this.baseFov + 20);
    }
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
    }
    this.camera.updateProjectionMatrix();
  }

  private pass(mat: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.fsQuad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.fsScene, this.fsCam);
  }

  private updateShadowCamera(): void {
    const range = this.quality.shadowRange;
    const cam = this.shadowCam;
    cam.left = -range;
    cam.right = range;
    cam.top = range;
    cam.bottom = -range;
    cam.near = 1;
    cam.far = 900;
    // light space basis
    cam.position.copy(SUN_DIR).multiplyScalar(420).add(this.shadowFocus);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.shadowFocus);
    cam.updateMatrixWorld(true);
    // snap to texel grid to stop shimmering
    const texel = (range * 2) / this.eff.shadowSize;
    const right = this.tmpR.setFromMatrixColumn(cam.matrixWorld, 0);
    const up = this.tmpU.setFromMatrixColumn(cam.matrixWorld, 1);
    const fx = this.shadowFocus.dot(right);
    const fy = this.shadowFocus.dot(up);
    cam.position
      .addScaledVector(right, Math.round(fx / texel) * texel - fx)
      .addScaledVector(up, Math.round(fy / texel) * texel - fy);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    shared.uShadowMatrix.value.copy(this.biasM).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    cam.layers.set(LAYER_SHADOW);
  }

  render(dt: number): void {
    // the governor judges the real wall-clock interval between frames (dt is clamped and time-scaled)
    const now = performance.now();
    if (this.lastFrame > 0 && this.governor.update((now - this.lastFrame) / 1000)) this.applyGovernor();
    this.lastFrame = now;
    this.time += dt;
    shared.uTime.value = this.time;
    const r = this.renderer;
    r.info.reset();

    // 1. shadow
    this.updateShadowCamera();
    this.scene.overrideMaterial = this.depthMat;
    r.setRenderTarget(this.shadowRT);
    r.clear(true, true, false);
    const updateWorld = this.scene.matrixWorldAutoUpdate;
    try {
      if (updateWorld) this.scene.updateMatrixWorld();
      this.camera.updateMatrixWorld();
      // A blade can be visible while its shadow-sampling root is outside
      // the view. Also allow normal bias and the shadow filter's footprint.
      const texel = 2 * this.quality.shadowRange / this.eff.shadowSize;
      this.shadowCasters.filter(this.scene, this.camera, SUN_DIR, 4.5 + 4 * texel);
      this.scene.matrixWorldAutoUpdate = false;
      r.render(this.scene, this.shadowCam);
    } finally {
      this.scene.matrixWorldAutoUpdate = updateWorld;
      this.scene.overrideMaterial = null;
      this.shadowCasters.restore();
    }
    const { shadow, scene, post } = this.passes;
    shadow.draws = r.info.render.calls;
    shadow.triangles = r.info.render.triangles;

    // 2. Atmosphere and the playable world, each at its own resolution.
    if (this.sky?.prepare(this.camera, this.eff, this.governor.tier)) {
      this.pass(this.sky.light, this.sky.skyTarget);
    }
    r.setRenderTarget(this.sceneRT);
    r.clear(true, true, false);
    // The shadow draw already updated the scene graph this frame.
    // The second camera still performs its own visibility tests.
    const autoUpdate = this.scene.matrixWorldAutoUpdate;
    this.scene.matrixWorldAutoUpdate = false;
    try {
      r.render(this.scene, this.camera);
    } finally {
      this.scene.matrixWorldAutoUpdate = autoUpdate;
    }
    scene.draws = r.info.render.calls - shadow.draws;
    scene.triangles = r.info.render.triangles - shadow.triangles;

    // sun position on screen for the light shafts
    const sv = this.tmpV.copy(SUN_DIR).multiplyScalar(4000).add(this.camera.position).project(this.camera);
    const facing = this.tmpV.z < 1 ? 1 : 0;
    this.sunUv.set(sv.x * 0.5 + 0.5, sv.y * 0.5 + 0.5);
    const off = Math.max(Math.abs(sv.x), Math.abs(sv.y));
    const raysAmt = this.eff.rays ? facing * Math.max(0, 1 - Math.max(0, off - 1) * 0.9) : 0;

    // 3. bloom
    const p = this.post;
    this.matPrefilter.uniforms.tSrc.value = this.sceneRT.texture;
    this.matPrefilter.uniforms.uTexel.value.set(1 / this.pixelW, 1 / this.pixelH);
    this.matPrefilter.uniforms.uThreshold.value = p.threshold;
    this.pass(this.matPrefilter, this.bloomRTs[0]);
    for (let i = 1; i < this.bloomRTs.length; i++) {
      const src = this.bloomRTs[i - 1];
      this.matDown.uniforms.tSrc.value = src.texture;
      this.matDown.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
      this.pass(this.matDown, this.bloomRTs[i]);
    }
    let cur: Texture = this.bloomRTs[this.bloomRTs.length - 1].texture;
    let curW = this.bloomRTs[this.bloomRTs.length - 1].width;
    let curH = this.bloomRTs[this.bloomRTs.length - 1].height;
    for (let i = this.bloomUp.length - 1; i >= 0; i--) {
      this.matUp.uniforms.tSrc.value = cur;
      this.matUp.uniforms.tAdd.value = this.bloomRTs[i].texture;
      this.matUp.uniforms.uTexel.value.set(1 / curW, 1 / curH);
      this.matUp.uniforms.uSpread.value = 1;
      this.pass(this.matUp, this.bloomUp[i]);
      cur = this.bloomUp[i].texture;
      curW = this.bloomUp[i].width;
      curH = this.bloomUp[i].height;
    }

    // 4. light shafts from the bright-pass
    if (raysAmt > 0.001) {
      this.matRays.uniforms.tSrc.value = this.bloomRTs[1].texture;
      this.matRays.uniforms.uAmount.value = raysAmt;
      this.matRays.uniforms.uAspect.value = this.camera.aspect;
      this.pass(this.matRays, this.raysRT);
    } else {
      r.setRenderTarget(this.raysRT);
      r.setClearColor(0x000000, 1);
      r.clear(true, false, false);
      r.setClearColor(0xffcf9a, 1);
    }

    // 5. composite
    const u = this.matComposite.uniforms;
    u.tScene.value = this.sceneRT.texture;
    u.tDepth.value = this.sceneRT.depthTexture;
    const lens=this.camera.projectionMatrix.elements;
    u.uLens.value.set(1/lens[0],1/lens[5],this.camera.near,this.camera.far);
    u.uKeyView.value.copy(SUN_DIR).transformDirection(this.camera.matrixWorldInverse);
    u.uContact.value=this.governor.tier>1||this.eff.name==='low'?0:
      this.governor.tier===0&&this.eff.name==='high'?2:1;
    u.uDialogue.value.set(p.focus, u.uContact.value > 0 ? p.aperture : 0);
    u.tBloom.value = cur;
    u.tRays.value = this.raysRT.texture;
    u.uBloom.value = p.bloom / this.bloomRTs.length;
    u.uRays.value = p.rays;
    u.uExposure.value = p.exposure;
    u.uTime.value = this.time;
    u.uAspect.value = this.camera.aspect;
    (u.uFx.value as Vector4).set(p.radialBlur, p.damage, p.lowHp, p.fade);
    (u.uFx2.value as Vector4).set(p.desat, p.vignette, p.boostTint, p.dive);
    (u.uFadeColor.value as Color).copy(p.fadeColor);
    this.pass(this.matComposite, null);
    post.draws = r.info.render.calls - scene.draws - shadow.draws;
    post.triangles = r.info.render.triangles - scene.triangles - shadow.triangles;
  }
}
