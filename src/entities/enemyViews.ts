/**
 * Draws what the combat simulation simulates: one view per live enemy.
 */
import { AdditiveBlending, CylinderGeometry, Group, Mesh, Object3D, ShaderMaterial, Vector3, type Scene } from 'three';
import { bus } from '../core/events';
import type { Enemy, EnemyKind } from '../game/contracts';
import { ZEPHRA_LOCK_FRAC, zephraBodyPos } from '../game/combat';
import { COL, type Fx } from '../fx/fx';
import { P } from '../fx/particles';
import { LAYER_SHADOW } from '../render/engine';
import { makePropMaterial } from '../render/materials';
import { KIND, MeshBuilder } from '../util/meshBuilder';
import { clamp, damp } from '../util/noise';
import { attackT, Creature, Gloomwing, Goat, Golem, Rootling, Skyray, Stormcrow, Wisp } from './creatures';
import { Humanoid, type HumanLook } from './humanoid';
import type { Rig } from './rig';
import { FAN_STYLES, makeBomb, makeCutlass, makeFan, makeFlintlock, makeKite, makeMaul } from './weapons';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

// ───────────────────────── pirates ─────────────────────────

const NOTORIOUS: Record<string,string> = {
  elite_jory: 'redJory', elite_ember: 'emberjaw', elite_pell: 'sergeantPell',
};
const LOOKS: Record<string, HumanLook> = {
  redJory: { skin:0xb67550, hair:0x5a171e, hairStyle:'tail', beard:0x972d18, hat:'bandana', hatColor:0x961822,
    top:0xf2c17e, coat:0xae2026, trim:0xffca57, pants:0x2c213f, boots:0x422126, scarf:0xfd7027, gloves:0x532630, bandolier:0x4b2734 },
  sergeantPell: { skin:0x96563f, hair:0xeee5cb, hairStyle:'bun', hat:'tricorn',hatColor:0x133242, gloves:0x422938,
    top:0xe9dfce, coat:0x13616a,trim:0xe4ab52,pants:0x241b30,boots:0x2c1f2b,bandolier:0x492d28,cape:0x163949 },
  emberjaw: { skin:0x884436, hair:0xe45624, hairStyle:'tuft', bulk:1.55, top:0x5b202d, hat:'helm', hatColor:0x342535,
    trim:0xfc9d32, pants:0x271b31, boots:0x352027, pauldron:0x472f39, belly:1.08,gloves:0x382330 },

  kiteRaider: { skin: 0xd9a07a, hair: 0x5a3040, hairStyle: 'tail', hat: 'bandana', hatColor: 0xc8443c, top: 0xeadcc0, trim: 0xc8443c, pants: 0x6a5a86, boots: 0x5e3c2c, scarf: 0xc8443c, gloves: 0x6a4634 },
  kiteRaider_rare: { skin: 0xc98a6a, hair: 0x3a2438, hairStyle: 'tail', hat: 'bandana', hatColor: 0x9a1e2e, top: 0xb0283a, trim: 0xf2d27a, pants: 0x4a3a5a, boots: 0x4a2c2c, scarf: 0xf2d27a, gloves: 0x4a2c2c },
  deckhand: { skin: 0xe0b08a, hair: 0x7a4a30, hairStyle: 'short', hat: 'bandana', hatColor: 0xe0b040, top: 0x4a7fa0, trim: 0xf2e6c8, pants: 0x7a5a48, boots: 0x5a3c2c, beard: 0x7a4a30 },
  deckhand_rare: { skin: 0xc99a7a, hair: 0x4a3030, hairStyle: 'bald', top: 0x7a3a4a, trim: 0xe0b040, pants: 0x4a4a5a, boots: 0x4a2c2c, beard: 0x4a3030, eyepatch: true, pauldron: 0x9aa0a8 },
  gunner: { skin: 0xd9a888, hair: 0x4a3a50, hairStyle: 'long', hat: 'tricorn', hatColor: 0x5a3a56, top: 0xeadcc0, trim: 0xe0b040, pants: 0x4a4a6e, boots: 0x4a2c2c, coat: 0x8a3a4a, bandolier: 0x6a4634 },
  gunner_rare: { skin: 0xd0a080, hair: 0xe8e0e8, hairStyle: 'long', hat: 'tricorn', hatColor: 0x2a3a5a, top: 0xeadcc0, trim: 0xf2d27a, pants: 0x3a3a4a, boots: 0x3a2c2c, coat: 0x2a4a6a, bandolier: 0xf2d27a, eyepatch: true },
  bombardier: { height: 0.82, skin: 0xe0b890, hair: 0xd06a30, hairStyle: 'tuft', hat: 'cap', hatColor: 0x6a4634, top: 0xd98a3a, trim: 0x6a4634, pants: 0x5a4a60, boots: 0x4a2c2c, goggles: true, bandolier: 0x4a3a40, apron: 0x7a5a48 },
  bombardier_rare: { height: 0.82, skin: 0xe0b890, hair: 0xff5a30, hairStyle: 'tuft', hat: 'cap', hatColor: 0x3a2c40, top: 0x9a2e3a, trim: 0xf2d27a, pants: 0x3a3a4a, boots: 0x3a2c2c, goggles: true, bandolier: 0xf2d27a, apron: 0x4a3a40 },
  brute: { bulk: 1.4, skin: 0xcf9a78, hair: 0x4a3030, hairStyle: 'bald', top: 0x7a5a48, trim: 0x9aa0a8, pants: 0x5a4a66, boots: 0x4a2c2c, beard: 0x4a3030, pauldron: 0x9aa0a8, belly: 1.25, gloves: 0x5a4034 },
  brute_rare: { bulk: 1.45, skin: 0xb88a70, hair: 0x4a3030, hairStyle: 'bald', hat: 'helm', hatColor: 0x8a90a0, top: 0x5a5a6a, trim: 0xe0b040, pants: 0x4a4a5a, boots: 0x3a2c2c, beard: 0xd8d0c8, pauldron: 0x8a90a0, belly: 1.2, gloves: 0x8a90a0 },
  grask: { bulk: 1.5, skin: 0xcf9a78, hair: 0xd8d0c8, hairStyle: 'bald', hat: 'tricorn', hatColor: 0x172b37, top: 0x923622, trim: 0xe0b040, pants: 0x4a3a4a, boots: 0x3a2c2c, beard: 0xe8e0d8, coat: 0x164254, pauldron: 0x735343, belly: 1.4, gloves: 0x5a4034, eyepatch: true },
  vane: { height: 1.04, skin: 0xe8c0a8, hair: 0xf2ecff, hairStyle: 'long', hat: 'tricorn', hatColor: 0x4a2850, top: 0x251630, trim: 0xf4c66d, pants: 0x3a2a4a, boots: 0x4a2838, coat: 0x9d193a, cape: 0x33204b, gloves: 0x271a33, scarf: 0x7b0d35 },
};

/** attack id → [windup action, strike action] on the humanoid rig. */
const HUMAN_ATK: Record<string, [string, string]> = {
  combo: ['slash1', 'slash1'],
  slash2: ['slash1', 'slash1'],
  bash: ['slash3', 'slash3'],
  shot: ['aim', 'shoot'],
  bomb: ['throw', 'throw'],
  slam: ['slam', 'slam'],
  swing: ['maul2', 'maul2'],
  anchor: ['throw', 'throw'],
  chain: ['whirl', 'whirl'],
  leap: ['slam', 'slam'],
  kegs: ['throw', 'throw'],
  call: ['cheer', 'cheer'],
  dash: ['slash1', 'slash1'],
  whirl: ['whirl', 'whirl'],
  hawks: ['throw', 'throw'],
  gust: ['gust', 'gust'],
  withdraw: ['cheer', 'cheer'],
  return: ['cheer', 'cheer'],
};

export interface EnemyView {
  readonly e: Enemy;
  readonly root: Object3D;
  /** Rigs whose flash/dissolve follow the enemy. */
  readonly rigs: Rig[];
  hurt: number;
  flash: number;
  update(dt: number): void;
  dispose(): void;
}

class HumanView implements EnemyView {
  readonly root = new Group();
  readonly rigs: Rig[];
  hurt = 9;
  flash = 0;
  readonly h: Humanoid;
  private kite: Mesh | null = null;
  private weapon: Object3D | null = null;
  private thrown: Object3D | null = null;

  constructor(readonly e: Enemy, private fx: Fx, private scene: Scene) {
    const rare = e.rank === 'rare' && LOOKS[e.kind + '_rare'];
    const id = NOTORIOUS[e.defId] ?? (rare ? e.kind + '_rare' : e.kind);
    this.h = new Humanoid({ ...LOOKS[id], id });
    this.rigs = [this.h.rig];
    this.root.add(this.h.root);
    const k = e.kind;
    if (k === 'kiteRaider' || k === 'deckhand') this.weapon = makeCutlass();
    else if (k === 'gunner') {
      const g = makeFlintlock().root;
      g.rotation.x = -Math.PI / 2;
      this.weapon = g;
    } else if (k === 'bombardier') {
      const bm = makeBomb();
      bm.scale.setScalar(0.8);
      bm.position.set(0, 0.12, 0);
      this.weapon = bm;
    } else if (k === 'brute' || k === 'grask') {
      this.weapon = makeMaul();
      if (k === 'grask') {
        this.thrown = makeMaul();
        this.thrown.visible = false;
        scene.add(this.thrown);
      }
    } else if (k === 'vane') {
      this.weapon = makeFan(FAN_STYLES.fan_storm ?? FAN_STYLES.default, 0.8);
      const off = makeCutlass();
      this.h.gripL.add(off);
    }
    if (this.weapon) this.h.gripR.add(this.weapon);
    if (k === 'kiteRaider') {
      this.kite = makeKite(id === 'redJory' ? 0xc83319 : rare ? 0x95274a : 0xc8443c);
      this.kite.position.set(0, 2.05, 0.1);
      this.kite.visible = false;
      this.root.add(this.kite);
    }
  }

  update(dt: number): void {
    const e = this.e;
    const a = this.h.anim;
    const sp = Math.hypot(e.vel.x, e.vel.z);
    const kite = !!e.fx.kite;
    a.speed = sp;
    a.grounded = e.grounded && e.state !== 'airborne';
    a.vy = e.vel.y;
    a.mode = kite ? 'glide' : e.state === 'dying' || e.state === 'dead' ? 'dead' : 'foot';
    a.hurt = this.hurt;
    a.guard = e.engaged ? 1 : 0;
    a.wind = 0.4 + sp * 0.08;
    a.stride = 1;
    if (this.kite) {
      this.kite.visible = kite;
      if (kite) this.kite.rotation.z = Math.sin(performance.now() * 0.002 + e.id) * 0.1;
    }
    const map = HUMAN_ATK[e.attackId];
    const k = attackT(e, 0.45, 0.66);
    if (k >= 0 && map) {
      const hits = e.attackId === 'combo' ? 3 : e.attackId === 'slash2' ? 2 : 1;
      if (e.state === 'windup') {
        a.action = map[0];
        a.actionT = map[0] === 'aim' ? 0.5 : k;
      } else if (e.state === 'attack' && hits > 1) {
        const u = clamp(e.stateTime / Math.max(0.05, e.stateDur), 0, 0.999) * hits;
        const i = Math.floor(u);
        a.action = i % 2 === 0 ? 'slash1' : 'slash2';
        a.actionT = i === 0 ? 0.45 + (u - i) * 0.3 : 0.3 + (u - i) * 0.45;
      } else {
        a.action = map[1];
        a.actionT = map[1] === 'shoot' ? (e.state === 'attack' ? clamp(e.stateTime * 3, 0, 1) * 0.3 : 0.3 + (k - 0.66) * 2) : k;
      }
    } else if (e.state === 'stagger') {
      a.action = 'hurt';
      a.actionT = clamp(e.stateTime * 2.5, 0, 1);
    } else {
      a.action = '';
    }
    // Grask's anchor flies out on its chain and comes back
    if (this.thrown && this.weapon) {
      const reach = e.fx.reach ?? 0;
      const out = reach > 0.3;
      this.thrown.visible = out;
      this.weapon.visible = !out;
      if (out) {
        const s = this.root.scale.x;
        this.thrown.position.set(e.pos.x + Math.sin(e.yaw) * reach, e.pos.y + 1.2 * s, e.pos.z + Math.cos(e.yaw) * reach);
        this.thrown.rotation.set(Math.PI / 2, e.yaw, performance.now() * 0.02);
        this.thrown.scale.setScalar(s);
        const g = this.fx.parts.glow;
        for (let i = 0; i < 3; i++) {
          const f = Math.random();
          g.emit({ x: e.pos.x + Math.sin(e.yaw) * reach * f, y: e.pos.y + 1.3 * s, z: e.pos.z + Math.cos(e.yaw) * reach * f, life: 0.18, size: 0.09, r: COL.ember[0], g: COL.ember[1], b: COL.ember[2] });
        }
      }
    }
    // a marksman's sight line: beads of light march down it, and it burns bright once the aim locks (time to move)
    const aim = e.fx.aim ?? 0;
    if (aim > 0) {
      const s = this.root.scale.x;
      const ox = e.pos.x + Math.sin(e.yaw) * 0.7 * s, oy = e.pos.y + 1.25 * s, oz = e.pos.z + Math.cos(e.yaw) * 0.7 * s;
      const tx = e.fx.ax ?? ox, ty = e.fx.ay ?? oy, tz = e.fx.az ?? oz;
      const locked = aim >= 0.7;
      const g = this.fx.parts.glow;
      const c = COL.danger;
      const n = 14;
      const ph = (performance.now() * 0.003) % 1;
      for (let i = 0; i < n; i++) {
        const f = (i + ph) / n;
        g.emit({ x: ox + (tx - ox) * f, y: oy + (ty - oy) * f, z: oz + (tz - oz) * f, life: 0.05, size: locked ? 0.26 : 0.13, r: c[0], g: c[1], b: c[2], a: 0.3 + 0.7 * aim, fogless: 1 });
      }
      g.emit({ x: ox, y: oy, z: oz, life: 0.06, size: 0.3 + 0.7 * aim, r: c[0], g: c[1], b: c[2], a: 0.9, kind: P.star, fogless: 1 });
    }
    if (e.kind === 'vane') {
      // dashes leave an after-image of wind
      if (e.fx.dash) {
        const g = this.fx.parts.glow;
        for (let i = 0; i < 3; i++) g.emit({ x: e.pos.x + (Math.random() - 0.5) * 0.6, y: e.pos.y + 0.3 + Math.random() * 1.4, z: e.pos.z + (Math.random() - 0.5) * 0.6, vx: -e.vel.x * 0.2, vz: -e.vel.z * 0.2, life: 0.3, size: 0.07, r: COL.cyan[0], g: COL.cyan[1], b: COL.cyan[2], kind: P.streak, stretch: 0.06 });
      }
      this.root.visible = !e.fx.untargetable || e.state === 'special';
    }
    this.h.update(dt);
  }

  dispose(): void {
    this.h.rig.dispose();
    if (this.thrown) this.scene.remove(this.thrown);
  }
}

// ───────────────────────── beasts ─────────────────────────

class CreatureView implements EnemyView {
  readonly root = new Group();
  readonly rigs: Rig[];
  hurt = 9;
  flash = 0;
  constructor(readonly e: Enemy, private c: Creature) {
    this.rigs = [c.rig];
    this.root.add(c.root);
  }
  setDetail(d:number):void {this.c.setDetail(d);}
  get modelHeight(): number {
    return this.c.modelHeight;
  }
  update(dt: number): void {
    this.c.hurt = this.hurt;
    this.c.update(this.e, dt);
  }
  dispose(): void {
    this.c.dispose();
  }
}

// ───────────────────────── Zephra, the Chained Gale ─────────────────────────

const SEGS = 26;
const _a = new Vector3();
const _b = new Vector3();
const _c = new Vector3();

const BEAM_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const BEAM_FRAG = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
void main(){
  float core = pow(abs(sin(vUv.x * 3.14159)), 0.35);
  float flow = 0.7 + 0.3 * sin(vUv.y * 40.0 - uTime * 30.0 + sin(vUv.x * 12.0) * 2.0);
  vec3 col = mix(vec3(0.3, 1.6, 2.4), vec3(2.6, 3.0, 3.0), core * core) * flow;
  gl_FragColor = vec4(col * core * 1.4, 1.0);
}
`;

class ZephraView implements EnemyView {
  readonly root = new Group();
  readonly rigs: Rig[] = [];
  hurt = 9;
  flash = 0;
  private mat = makePropMaterial({});
  private segs: Mesh[] = [];
  private head: Mesh;
  private locks: Group[] = [];
  private chains: Mesh[] = [];
  private beam: Mesh;
  private beamMat: ShaderMaterial;
  private t = 0;

  constructor(readonly e: Enemy, private fx: Fx, private scene: Scene) {
    // the view lives in world space: the body is laid along the boss's orbit
    scene.add(this.root);
    const body = new MeshBuilder();
    const skin = { color: [0x7fe0f0, 0xf2ffff] as [number, number], sss: 0.6, emissive: 0.35, kind: KIND.glow };
    body.blob(1, 1, 2.1, 2, skin, 0, 0, 0);
    body.tri(V(0, 0.8, 0.9), V(0, 2.1, -0.4), V(0, 0.8, -1.3), { color: [0x4ac8e8, 0xd8ffff], kind: KIND.glow, emissive: 0.9, sss: 1 }, true);
    for (const s of [1, -1]) body.tri(V(0.8 * s, -0.2, 0.6), V(2.0 * s, -0.6, -0.8), V(0.8 * s, -0.3, -0.9), { color: [0x4ac8e8, 0xd8ffff], kind: KIND.glow, emissive: 0.6, sss: 1 }, true);
    const segGeo = body.build();
    for (let i = 0; i < SEGS; i++) {
      const m = new Mesh(segGeo, this.mat);
      m.frustumCulled = false;
      m.layers.enable(LAYER_SHADOW);
      this.segs.push(m);
      this.root.add(m);
    }
    const hb = new MeshBuilder();
    hb.blob(1.5, 1.2, 2.3, 2, skin, 0, 0, 0.3);
    hb.blob(1.1, 0.7, 1.5, 2, { color: [0xbff4ff, 0xffffff], kind: KIND.glow, emissive: 0.4 }, 0, -0.5, 1.6);
    hb.blob(1.0, 0.5, 1.4, 1, skin, 0, 0.35, 1.9);
    for (const s of [1, -1]) {
      hb.sphere(0.3, 8, 6, { color: 0xfff6c0, kind: KIND.glow, emissive: 3 }, 0.95 * s, 0.5, 1.5);
      hb.push().translate(0.7 * s, 1.0, -0.2).rotateZ(-0.5 * s).rotateX(-0.9).cone(0.3, 2.6, 5, { color: [0x4ac8e8, 0xe8ffff], kind: KIND.glow, emissive: 0.9 }).pop();
      hb.pole(V(0.9 * s, -0.4, 2.6), V(2.2 * s, -1.6, 0.6), 0.09, 4, { color: 0xe8ffff, kind: KIND.glow, emissive: 1.2 }, 0.02);
      for (let i = 0; i < 4; i++) hb.push().translate((0.25 + i * 0.22) * s, -0.75, 2.6 - i * 0.12).rotateX(Math.PI).cone(0.08, 0.4, 4, { color: 0xffffff, kind: KIND.glow, emissive: 0.6 }).pop();
    }
    this.head = new Mesh(hb.build(), this.mat);
    this.head.frustumCulled = false;
    this.head.layers.enable(LAYER_SHADOW);
    this.root.add(this.head);
    // chain locks: iron collars with an ember heart, chained down to the Crown
    const lb = new MeshBuilder();
    const iron = { color: [0x6a5060, 0xa08890] as [number, number], kind: KIND.metal };
    lb.push().rotateX(Math.PI / 2).torus(1.55, 0.3, 6, 16, iron).pop();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      lb.push().translate(Math.cos(a) * 1.6, Math.sin(a) * 1.6, 0).rotateZ(a - Math.PI / 2).cone(0.22, 0.6, 4, iron).pop();
    }
    lb.sphere(0.55, 8, 6, { color: 0xffb050, kind: KIND.glow, emissive: 4 }, 0, -1.75, 0);
    const lockGeo = lb.build();
    const cb = new MeshBuilder();
    for (let i = 0; i < 40; i++) {
      cb.push().translate(0, i + 0.5, 0).rotateY(i % 2 ? Math.PI / 2 : 0).scale(0.55, 1.25, 0.55).torus(0.42, 0.11, 4, 8, iron).pop();
    }
    const chainGeo = cb.build();
    for (let i = 0; i < 3; i++) {
      const g = new Group();
      const lm = new Mesh(lockGeo, makePropMaterial({}));
      lm.frustumCulled = false;
      g.add(lm);
      this.locks.push(g);
      this.root.add(g);
      const ch = new Mesh(chainGeo, lm.material);
      ch.frustumCulled = false;
      this.chains.push(ch);
      this.root.add(ch);
    }
    this.beamMat = new ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: AdditiveBlending });
    this.beam = new Mesh(new CylinderGeometry(1, 0.5, 1, 10, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), this.beamMat);
    this.beam.frustumCulled = false;
    this.beam.visible = false;
    this.root.add(this.beam);
  }

  update(dt: number): void {
    const e = this.e;
    this.t += dt;
    this.mat.uniforms.uFlash.value = this.flash;
    const dying = e.state === 'dying';
    const freed = !!e.fx.freed;
    const glow = freed ? 1.6 : 1.0 + Math.sin(this.t * 3) * 0.1;
    (this.mat.uniforms.uTintMul.value as Vector3).set(glow, glow, glow);
    for (let i = 0; i < SEGS; i++) {
      const f = (i + 1) / SEGS;
      zephraBodyPos(e, f, _a);
      zephraBodyPos(e, Math.max(0, f - 0.03), _b);
      const m = this.segs[i];
      m.position.copy(_a);
      m.lookAt(_b);
      const r = (1.5 - f * 1.1) * (1 + Math.sin(this.t * 3 - i * 0.7) * 0.05);
      m.scale.set(r, r, 1.15 + (1 - f) * 0.5);
      m.visible = !dying || i > (e.stateTime / 2.2) * SEGS;
    }
    zephraBodyPos(e, 0, _a);
    zephraBodyPos(e, -0.03, _b);
    this.head.position.copy(_a);
    this.head.lookAt(_b);
    const jaw = e.state === 'windup' || e.fx.beam ? 1.15 : 1;
    this.head.scale.set(1, jaw, 1);
    this.head.visible = !dying || e.stateTime < 2.2;
    // chains run from each lock to the arena floor
    _c.set(e.fx.cx ?? e.pos.x, (e.fx.cy ?? e.pos.y) + 0.5, e.fx.cz ?? e.pos.z);
    for (let i = 0; i < 3; i++) {
      const hp = e.fx['lock' + i] ?? 0;
      const on = hp > 0 && !freed;
      this.locks[i].visible = on;
      this.chains[i].visible = on;
      if (!on) continue;
      zephraBodyPos(e, ZEPHRA_LOCK_FRAC[i], _a);
      zephraBodyPos(e, ZEPHRA_LOCK_FRAC[i] - 0.03, _b);
      const g = this.locks[i];
      g.position.copy(_a);
      g.lookAt(_b);
      g.scale.setScalar(1.6 + Math.sin(this.t * 5 + i) * 0.08);
      const lm = g.children[0] as Mesh;
      const pulse = 0.7 + hp * 0.5 + Math.sin(this.t * 6 + i) * 0.15;
      ((lm.material as ShaderMaterial).uniforms.uTintMul.value as Vector3).set(pulse, pulse * (0.5 + hp * 0.5), pulse * (0.5 + hp * 0.5));
      const ch = this.chains[i];
      _b.copy(_a).setY(_a.y - 1.75);
      // anchor points sit around the rim of the arena, 120° apart
      const aa = (i / 3) * 6.283 + 0.5;
      const R = (e.fx.orbitR ?? 40) - 16;
      _a.set(_c.x + Math.cos(aa) * R, _c.y, _c.z + Math.sin(aa) * R);
      const len = _a.distanceTo(_b);
      ch.position.copy(_a);
      ch.lookAt(_b);
      ch.rotateX(Math.PI / 2);
      ch.scale.set(1, len / 40, 1);
    }
    // breath
    const beam = !!e.fx.beam;
    this.beam.visible = beam;
    if (beam) {
      zephraBodyPos(e, 0, _a);
      _b.set(e.fx.bx ?? 0, e.fx.by ?? 0, e.fx.bz ?? 0);
      const len = _a.distanceTo(_b);
      this.beam.position.copy(_a);
      this.beam.lookAt(_b);
      const w = 1.6 + Math.sin(this.t * 40) * 0.2;
      this.beam.scale.set(w, w, len);
      this.beamMat.uniforms.uTime.value = this.t;
      this.fx.burst(_b, 3, COL.cyan, 9, 0.12, 0.4, 0, P.streak);
      this.fx.parts.soft.emit({ x: _b.x, y: _b.y + 0.3, z: _b.z, vx: (Math.random() - 0.5) * 4, vy: 3, vz: (Math.random() - 0.5) * 4, life: 0.6, size: 0.6, size1: 2, r: 1, g: 1, b: 1, a: 0.4, kind: P.puff, drag: 2 });
    }
    // sparks crawl along the body
    if (Math.random() < dt * 14) {
      zephraBodyPos(e, Math.random(), _a);
      this.fx.parts.glow.emit({ x: _a.x + (Math.random() - 0.5) * 3, y: _a.y + (Math.random() - 0.5) * 3, z: _a.z + (Math.random() - 0.5) * 3, vy: 1, life: 0.5, size: 0.25, size1: 0.02, r: COL.cyan[0], g: COL.cyan[1], b: COL.cyan[2], kind: P.star, spin: 4 });
    }
  }

  dispose(): void {
    this.scene.remove(this.root);
    this.mat.dispose();
  }
}

// ───────────────────────── manager ─────────────────────────

const MODEL_H: Partial<Record<EnemyKind, number>> = { kiteRaider: 1.8, deckhand: 1.8, gunner: 1.8, bombardier: 1.4, brute: 1.8, grask: 1.8, vane: 1.9 };

function makeView(e: Enemy, fx: Fx, scene: Scene): EnemyView {
  const rare = e.rank === 'rare';
  switch (e.kind) {
    case 'goat':
      return new CreatureView(e, new Goat(rare,e.rank==='elite'));
    case 'wisp':
      return new CreatureView(e, new Wisp(rare,e.rank==='elite'));
    case 'skyray':
      return new CreatureView(e, new Skyray(rare,e.rank==='elite'));
    case 'gloomwing':
      return new CreatureView(e, new Gloomwing(rare,e.rank==='elite'));
    case 'rootling':
      return new CreatureView(e, new Rootling(rare));
    case 'sentinel':
      return new CreatureView(e, new Golem(e.defId==='elite_echo'?'echo':e.defId==='elite_tollkeeper'?'toll':rare?'runed':'sentinel'));
    case 'keelwarden':
      return new CreatureView(e, new Golem('warden'));
    case 'stormcrow':
      return new CreatureView(e, new Stormcrow(rare,e.defId));
    case 'zephra':
      return new ZephraView(e, fx, scene);
    default:
      return new HumanView(e, fx, scene);
  }
}

const _p = new Vector3();

export class EnemyViews {
  readonly views = new Map<number, EnemyView>();
  constructor(private scene: Scene, private fx: Fx) {
    bus.on('enemySpawned', ({ enemy }) => this.add(enemy));
    bus.on('enemyRemoved', ({ enemy }) => this.remove(enemy));
    bus.on('enemyHit', ({ enemy, fromPlayer }) => {
      const v = this.views.get(enemy.id);
      if (!v) return;
      v.hurt = 0;
      v.flash = fromPlayer ? 1 : 0.5;
    });
  }

  add(e: Enemy): EnemyView {
    let v = this.views.get(e.id);
    if (v) return v;
    v = makeView(e, this.fx, this.scene);
    this.views.set(e.id, v);
    if (!(v instanceof ZephraView)) this.scene.add(v.root);
    if (e.rank === 'elite') for (const r of v.rigs) r.setTint(1.12, 0.96, 0.9);
    this.place(v, 0);
    return v;
  }

  remove(e: Enemy): void {
    const v = this.views.get(e.id);
    if (!v) return;
    this.scene.remove(v.root);
    v.dispose();
    this.views.delete(e.id);
  }

  private place(v: EnemyView, dt: number): void {
    const e = v.e;
    if (v instanceof ZephraView) return;
    const natural = v instanceof CreatureView ? v.modelHeight : (MODEL_H[e.kind] ?? 1.8);
    const s = e.height / natural;
    v.root.position.copy(e.pos);
    v.root.rotation.y = dt > 0 ? v.root.rotation.y + shortest(v.root.rotation.y, e.yaw) * Math.min(1, dt * 18) : e.yaw;
    v.root.scale.setScalar(s);
  }

  update(dt: number, camPos: Vector3, real = dt): void {
    const fx = this.fx;
    for (const v of this.views.values()) {
      const e = v.e;
      v.hurt += dt;
      v.flash = Math.max(0, v.flash - real * 7);
      // far-off enemies are not worth animating
      const far = e.pos.distanceToSquared(camPos) > 150 * 150 && e.kind !== 'zephra';
      v.root.visible = !far;
      if (far) continue;
      if (v instanceof CreatureView) v.setDetail(e.pos.distanceTo(camPos) / Math.max(1,e.scale));
      if (v instanceof HumanView) v.h.setDetail(e.pos.distanceToSquared(camPos) < 14 * 14);
      this.place(v, dt);
      v.update(dt);
      // the tell: a body winding up pulses hot
      let tell = 0;
      if (e.state === 'windup' && e.stateDur > 0) {
        const k = clamp(e.stateTime / e.stateDur, 0, 1);
        tell = k * k * (0.28 + 0.14 * Math.sin(e.stateTime * 22));
      }
      let dis = 0;
      if (e.state === 'dying') dis = clamp(e.stateTime / (e.stateDur > 0 ? e.stateDur : 0.7), 0, 1);
      else if (e.state === 'spawn' && e.attackId!=='burst' && !e.fx.kite && !e.fx.buried) dis = 1 - clamp(e.stateTime / 0.5, 0, 1);
      for (const r of v.rigs) {
        if (v.flash > tell) {
          r.setFlashColor(1.5, 1.35, 1.1);
          r.flash = v.flash * v.flash * 0.75;
        } else {
          r.setFlashColor(2.2, 0.5, 0.2);
          r.flash = tell;
        }
        r.dissolve = dis;
      }
      // rares glitter, elites smoulder
      if (e.rank === 'rare' && Math.random() < dt * 5) {
        _p.set(e.pos.x + (Math.random() - 0.5) * e.radius * 2, e.pos.y + Math.random() * e.height, e.pos.z + (Math.random() - 0.5) * e.radius * 2);
        fx.parts.glow.emit({ x: _p.x, y: _p.y, z: _p.z, vy: 0.5, life: 0.7, size: 0.1, size1: 0.02, r: COL.gold[0], g: COL.gold[1], b: COL.gold[2], kind: P.star, spin: 3, inOut: 1 });
      } else if ((e.rank === 'elite' || e.rank === 'boss') && e.kind !== 'zephra' && Math.random() < dt * 9) {
        _p.set(e.pos.x + (Math.random() - 0.5) * e.radius * 2.4, e.pos.y + Math.random() * e.height * 0.6, e.pos.z + (Math.random() - 0.5) * e.radius * 2.4);
        fx.parts.glow.emit({ x: _p.x, y: _p.y, z: _p.z, vy: 1.6 + Math.random(), life: 0.9, size: 0.07, size1: 0.01, r: COL.ember[0], g: COL.ember[1], b: COL.ember[2], inOut: 1 });
      }
    }
  }
}

function shortest(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
