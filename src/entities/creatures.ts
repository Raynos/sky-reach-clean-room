/**
 * The beasts of the Reach: one rigid-skinned rig each, posed procedurally
 * from the combat simulation's state.
 */
import { Object3D, Vector3 } from 'three';
import type { Enemy } from '../game/contracts';
import { KIND, type Paint } from '../util/meshBuilder';
import { clamp, damp, smoothstep } from '../util/noise';
import { cragram } from './bestiary/cragram';
import type { Builder } from './bestiary/form';
import { Pose, Rig, kf, type BoneSpec } from './rig';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const PLUM = 0x3a2438;

/** 0..1 through windup → attack → recover, with the hit landing between `wind` and `act`. */
export function attackT(e: Enemy, wind = 0.5, act = 0.68): number {
  const k = e.stateDur > 0.01 ? clamp(e.stateTime / e.stateDur, 0, 1) : clamp(e.stateTime * 2, 0, 1);
  if (e.state === 'windup') return k * wind;
  if (e.state === 'attack') return wind + k * (act - wind);
  if (e.state === 'recover') return act + k * (1 - act);
  return -1;
}

export abstract class Creature {
  readonly root = new Object3D();
  readonly rig: Rig;
  protected pose: Pose;
  protected t = Math.random() * 10;
  protected phase = Math.random() * 6;
  /** Natural height of the model in metres (the view scales to the enemy's). */
  abstract readonly modelHeight: number;
  /** Seconds since last hit, fed by the view manager. */
  hurt = 9;
  protected roll = 0;
  protected pitch = 0;
  private lastYaw = 0;
  protected turn = 0;

  private close = true;
  constructor(specs: BoneSpec[], private buildRig: Builder, private key: string,private scalable=false) {
    this.rig = new Rig(specs, (b,bone)=>buildRig(b,bone,true), { cacheKey: key });
    this.root.add(this.rig.root);
    this.pose = new Pose(specs.length);
  }

  setDetail(distance: number): void {
    if(!this.scalable)return;
    const close=distance<(this.close?26:22);
    if(close===this.close)return;
    this.close=close;
    this.rig.reskin(close?this.key:this.key+':far',(b,bone)=>this.buildRig(b,bone,close));
  }

  update(e: Enemy, dt: number): void {
    this.t += dt;
    this.hurt += dt;
    let dy = e.yaw - this.lastYaw;
    if (dy > Math.PI) dy -= Math.PI * 2;
    if (dy < -Math.PI) dy += Math.PI * 2;
    this.lastYaw = e.yaw;
    this.turn = damp(this.turn, dt > 0 ? clamp(dy / dt, -4, 4) : 0, 6, dt);
    this.pose.clear();
    this.rig.root.rotation.set(0, 0, 0);
    this.rig.root.position.set(0, 0, 0);
    this.animate(e, dt);
    this.pose.apply(this.rig, 0);
  }

  protected abstract animate(e: Enemy, dt: number): void;

  /** Tumble when launched; returns true if it took over the pose. */
  protected tumble(e: Enemy, dt: number, cy: number): boolean {
    if (e.state !== 'airborne') {
      this.roll = damp(this.roll, 0, 12, dt);
      return false;
    }
    this.roll += dt * 9;
    const r = this.rig.root;
    r.position.y = cy;
    r.rotation.x = this.roll;
    r.position.y -= Math.cos(this.roll) * cy - cy * 0;
    return true;
  }

  dispose(): void {
    this.rig.dispose();
  }
}

// ───────────────────────── Cragram (goat) ─────────────────────────

const GOAT: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'body', parent: 'root', pos: [0, 0.78, 0] },
  { name: 'neck', parent: 'body', pos: [0, 0.92, 0.4] },
  { name: 'head', parent: 'neck', pos: [0, 1.12, 0.62] },
  { name: 'fl', parent: 'body', pos: [0.24, 0.62, 0.34] },
  { name: 'fr', parent: 'body', pos: [-0.24, 0.62, 0.34] },
  { name: 'bl', parent: 'body', pos: [0.24, 0.62, -0.36] },
  { name: 'br', parent: 'body', pos: [-0.24, 0.62, -0.36] },
  { name: 'tail', parent: 'body', pos: [0, 0.98, -0.56] },
  ...(['fl','fr','bl','br'] as const).flatMap((leg):BoneSpec[]=>{
    const front=leg[0]==='f', x=leg[1]==='l'?.24:-.24, z=front?.34:-.36;
    return [{name:leg+'Knee',parent:leg,pos:[x,.336,z+(front?.042:-.069)]},
      {name:leg+'Foot',parent:leg+'Knee',pos:[x,.114,z]}];
  }),
  {name:'chime',parent:'neck',pos:[0,.768,.721]},
  {name:'beard',parent:'head',pos:[0,1.033,.901]},
  {name:'earL',parent:'head',pos:[.132,1.19,.719]},
  {name:'earR',parent:'head',pos:[-.132,1.19,.719]},
  {name:'eyeL',parent:'head',pos:[.131,1.169,.828]},
  {name:'eyeR',parent:'head',pos:[-.131,1.169,.828]},
];

export class Goat extends Creature {
  readonly modelHeight = 1.3;
  constructor(gold = false, elder = false) {
    super(GOAT, cragram(gold,elder), elder ? 'butterhorn' : gold ? 'goat_gold' : 'goat',true);
  }

  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const t = this.t;
    const sp = Math.hypot(e.vel.x, e.vel.z);
    this.phase += dt * (2 + sp * 1.7);
    const ph = this.phase;
    const A = clamp(sp / 5, 0, 1);
    const gallop = clamp((sp - 5) / 4, 0, 1);
    const s = Math.sin(ph);
    // trot: diagonal pairs; gallop: front pair and back pair
    const fl = s * (0.7 + gallop * 0.3);
    const fr = Math.sin(ph + Math.PI * (1 - gallop * 0.75)) * (0.7 + gallop * 0.3);
    p.set(4, fl * A, 0, 0).set(5, fr * A, 0, 0).set(6, fr * A, 0, 0).set(7, fl * A, 0, 0);
    // Front knees fold back on the return. Hocks drive through the
    // opposite arc. The hoof opens only in the airborne half of its stride.
    for(let i=0;i<4;i++){
      const beta=ph+(i===0||i===3?0:Math.PI*(1-gallop*.75));
      const up=Math.max(0,-Math.cos(beta));
      const bend=(i<2?1:-1)*A*up*(.62+gallop*.27);
      const leg=4+i;
      p.add(leg,-bend*.47);
      p.set(9+i*2,bend);
      p.set(10+i*2,-p.rot[leg*3]-bend+.27*up*A);
    }
    p.set(17,Math.sin(ph*2-.31)*(.09+.34*A)-.29*A,0,this.turn*.07);
    p.set(18,-.15+Math.sin(t*4)*.06-.47*A);
    const flick=Math.max(0, Math.sin(t*2.1))**23;
    p.set(19,-.09+.28*flick,.041*Math.cos(t*3),.18*flick);
    p.set(20,-.08-.074*Math.cos(t*3.2),-.03,-.68*Math.max(0, Math.cos(t*1.4))**18);
    const blink=1-.96*Math.pow(Math.max(0,Math.sin(t*2.1)),95);
    this.rig.bones[21].scale.y=this.rig.bones[22].scale.y=blink;
    p.set(1, Math.sin(ph * 2) * 0.05 * A - gallop * 0.06, 0, -this.turn * 0.05);
    p.off.y = Math.abs(Math.sin(ph)) * 0.07 * A + Math.sin(t * 1.9) * 0.008;
    p.set(2, Math.sin(t * 0.8) * 0.06, Math.sin(t * 0.43) * 0.25 * (1 - A), 0);
    p.set(3, Math.sin(t * 1.3) * 0.05, 0, 0);
    p.set(8, 0.3 + Math.sin(t * 7) * 0.25, 0, 0);
    const k = attackT(e, 0.6, 0.8);
    if (e.attackId === 'ram' && (e.state === 'windup' || e.state === 'attack')) {
      // head down, hoof scraping the ground
      const w = e.state === 'windup' ? smoothstep(0, 0.25, k) : 1;
      p.add(2, 0.75 * w, 0, 0).add(3, 0.5 * w, 0, 0);
      p.add(1, 0.1 * w, 0, 0);
      p.add(17,-.78*w);
      p.add(18,-.8*w);
      for (const i of [19,20])p.add(i,0,(i===19?1:-1)*.89*w);
      if (e.state === 'windup') {
        const scrape=Math.sin(e.stateTime*15);
        p.set(4,-.41+scrape*.39);
        p.set(9,.56-.32*scrape);
        p.set(10,-.35);
        p.off.y-=.052*w;
      }
    } else if (k >= 0) {
      const back = kf(k, [[0, 0], [0.5, -0.7], [0.66, 0.9], [1, 0]]);
      p.add(2, back, 0, 0).add(3, back * 0.5, 0, 0).add(1, -back * 0.12, 0, 0);
    }
    if (e.state === 'stagger') {
      const w = Math.exp(-e.stateTime * 5);
      p.add(1, -0.3 * w, 0, 0.25 * w).add(2, -0.6 * w, 0, 0);
    }
    if (e.state === 'dying') {
      const w = smoothstep(0, 0.35, e.stateTime);
      this.rig.root.rotation.z = w * 1.45;
      this.rig.root.position.y = w * 0.3;
      p.set(4, 0.6, 0, 0).set(5, -0.4, 0, 0).set(6, 0.5, 0, 0).set(7, -0.5, 0, 0);
    }
    if (this.tumble(e, dt, 0.7)) p.set(4, 0.9, 0, 0.3).set(5, 0.9, 0, -0.3).set(6, -0.9, 0, 0.3).set(7, -0.9, 0, -0.3);
  }
}

// ───────────────────────── Zephyrling (wisp) ─────────────────────────

const WISP: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'core', parent: 'root', pos: [0, 0.55, 0] },
  { name: 'r1', parent: 'core', pos: [0, 0.55, 0] },
  { name: 'r2', parent: 'core', pos: [0, 0.55, 0] },
  { name: 'r3', parent: 'core', pos: [0, 0.55, 0] },
  { name: 'tail', parent: 'core', pos: [0, 0.3, -0.1] },
];

export class Wisp extends Creature {
  readonly modelHeight = 1.0;
  private swell = 1;
  constructor(gleam = false) {
    super(WISP, (b, bone) => {
      const glow: Paint = { color: gleam ? [0xffe9a0, 0xfffbe0] : [0xa8f4ff, 0xf2feff], kind: KIND.glow, emissive: 1.5 };
      const cloud: Paint = { color: [0xe9d8e6, 0xfffaf2], sss: 0.6, lump: [0.05, 4] };
      bone('core');
      b.blob(0.25, 0.27, 0.25, 2, glow, 0, 0.58, 0);
      for (const s of [1, -1]) {
        b.blob(0.045, 0.07, 0.03, 1, { color: PLUM }, 0.09 * s, 0.62, 0.22);
        b.blob(0.2, 0.15, 0.2, 1, cloud, 0.2 * s, 0.4, -0.02);
      }
      b.blob(0.22, 0.15, 0.22, 1, cloud, 0, 0.38, 0.14);
      b.blob(0.24, 0.16, 0.24, 1, cloud, 0, 0.4, -0.18);
      // a curl of cloud on its head
      b.push().translate(0, 0.86, 0).rotateZ(0.4).torus(0.1, 0.045, 6, 10, cloud, 0, 0, 0, 4.6).pop();
      const puff = (r: number, a: number, y: number, s: number) => b.blob(s, s * 0.8, s, 1, cloud, Math.cos(a) * r, y, Math.sin(a) * r);
      bone('r1');
      puff(0.5, 0, 0.55, 0.12);
      puff(0.52, 0.5, 0.6, 0.07);
      puff(0.5, Math.PI, 0.5, 0.1);
      bone('r2');
      puff(0.62, 2, 0.75, 0.09);
      puff(0.6, 2.4, 0.8, 0.05);
      puff(0.62, 5, 0.35, 0.1);
      bone('r3');
      puff(0.38, 4, 0.95, 0.07);
      puff(0.4, 1, 0.2, 0.08);
      bone('tail');
      b.push().translate(0, 0.3, -0.05).rotateX(Math.PI + 0.5).cone(0.17, 0.5, 7, cloud).pop();
    }, gleam ? 'wisp_gleam' : 'wisp');
  }
  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const t = this.t;
    p.off.y = Math.sin(t * 2.1) * 0.09;
    p.set(1, Math.sin(t * 1.3) * 0.08 - clamp(Math.hypot(e.vel.x, e.vel.z) * 0.05, 0, 0.4), 0, -this.turn * 0.08);
    p.set(2, 0, t * 2.2, 0.15).set(3, 0.3, -t * 1.6, 0).set(4, -0.2, t * 3.1, 0.3);
    p.set(5, Math.sin(t * 3) * 0.3 + 0.2, Math.sin(t * 2.2) * 0.3, 0);
    let target = 1;
    if (e.state === 'windup') target = 1 + 0.55 * clamp(e.stateTime / Math.max(e.stateDur, 0.1), 0, 1);
    else if (e.state === 'attack') target = 0.75;
    else if (e.state === 'stagger') target = 0.85;
    this.swell = damp(this.swell, target, e.state === 'attack' ? 30 : 10, dt);
    const core = this.rig.bones[1];
    const wob = 1 + Math.sin(t * 5) * 0.03;
    core.scale.set(this.swell * wob, this.swell / wob, this.swell * wob);
    if (e.state === 'dying') core.scale.multiplyScalar(1 + e.stateTime * 1.5);
    if (e.state === 'airborne') p.add(1, t * 9, 0, 0);
  }
}

// ───────────────────────── Driftray (skyray) ─────────────────────────

const RAY: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'body', parent: 'root', pos: [0, 0.3, 0] },
  { name: 'l1', parent: 'body', pos: [0.4, 0.3, 0] },
  { name: 'l2', parent: 'l1', pos: [1.05, 0.3, -0.1] },
  { name: 'r1', parent: 'body', pos: [-0.4, 0.3, 0] },
  { name: 'r2', parent: 'r1', pos: [-1.05, 0.3, -0.1] },
  { name: 't1', parent: 'body', pos: [0, 0.3, -0.8] },
  { name: 't2', parent: 't1', pos: [0, 0.3, -1.6] },
];

export class Skyray extends Creature {
  readonly modelHeight = 0.6;
  constructor(sun = false) {
    super(RAY, (b, bone) => {
      const back: Paint = { color: sun ? [0xffb24a, 0xffe07a] : [0x5f7fd0, 0x86b4ee], sss: 0.3 };
      const belly: Paint = { color: 0xfff0d8 };
      const spot: Paint = { color: sun ? 0xfff6c0 : 0xbdf6ff, kind: KIND.glow, emissive: 0.9 };
      bone('body');
      b.blob(0.46, 0.15, 0.85, 2, back, 0, 0.33, 0);
      b.blob(0.4, 0.09, 0.78, 1, belly, 0, 0.24, 0);
      for (const s of [1, -1]) {
        b.push().translate(0.2 * s, 0.3, 0.86).rotateX(Math.PI / 2 - 0.2).rotateZ(-0.3 * s).cone(0.08, 0.3, 5, back).pop();
        b.sphere(0.045, 7, 5, { color: PLUM }, 0.3 * s, 0.38, 0.55);
        b.sphere(0.05, 6, 4, spot, 0.16 * s, 0.47, -0.1);
        b.sphere(0.035, 6, 4, spot, 0.12 * s, 0.45, -0.42);
      }
      const wing = (n1: string, n2: string, s: number) => {
        bone(n1);
        b.quad(V(0.3 * s, 0.34, 0.72), V(1.05 * s, 0.32, 0.25), V(1.05 * s, 0.3, -0.5), V(0.3 * s, 0.32, -0.72), back, true);
        b.sphere(0.05, 6, 4, spot, 0.72 * s, 0.35, 0);
        bone(n2);
        b.tri(V(1.05 * s, 0.32, 0.25), V(1.75 * s, 0.3, -0.35), V(1.05 * s, 0.3, -0.5), back, true);
      };
      wing('l1', 'l2', 1);
      wing('r1', 'r2', -1);
      bone('t1');
      b.pole(V(0, 0.3, -0.75), V(0, 0.3, -1.6), 0.06, 5, back, 0.035);
      bone('t2');
      b.pole(V(0, 0.3, -1.6), V(0, 0.3, -2.5), 0.035, 5, back, 0.01);
      b.push().translate(0, 0.3, -2.3).rotateX(Math.PI / 2).cone(0.09, 0.3, 4, spot).pop();
    }, sun ? 'ray_sun' : 'ray');
  }
  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const diving = e.state === 'attack' || e.state === 'windup';
    this.phase += dt * (diving ? 1.2 : 3.1);
    const f = Math.sin(this.phase);
    const f2 = Math.sin(this.phase - 0.9);
    const tuck = diving ? 0.5 : 0;
    p.set(2, 0, -tuck, f * 0.45 + 0.1 - tuck * 0.2).set(3, 0, 0, f2 * 0.6);
    p.set(4, 0, tuck, -f * 0.45 - 0.1 + tuck * 0.2).set(5, 0, 0, -f2 * 0.6);
    p.set(6, Math.sin(this.phase * 0.5) * 0.15, -this.turn * 0.2, 0).set(7, Math.sin(this.phase * 0.5 - 1) * 0.25, -this.turn * 0.3, 0);
    const sp = Math.hypot(e.vel.x, e.vel.z) + 0.01;
    this.pitch = damp(this.pitch, clamp(-Math.atan2(e.vel.y, sp), -0.9, 0.9), 6, dt);
    p.set(1, this.pitch, 0, clamp(-this.turn * 0.35, -0.8, 0.8));
    p.off.y = -f * 0.08;
    if (e.state === 'stagger' || e.state === 'airborne') p.add(1, 0, 0, Math.sin(this.t * 14) * 0.6);
    if (e.state === 'dying') p.add(1, 0.9, 0, this.t * 6);
  }
}

// ───────────────────────── Gloomwing (bat) ─────────────────────────

const BAT: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'body', parent: 'root', pos: [0, 0.28, 0] },
  { name: 'l1', parent: 'body', pos: [0.12, 0.36, 0] },
  { name: 'l2', parent: 'l1', pos: [0.52, 0.4, 0] },
  { name: 'r1', parent: 'body', pos: [-0.12, 0.36, 0] },
  { name: 'r2', parent: 'r1', pos: [-0.52, 0.4, 0] },
];

export class Gloomwing extends Creature {
  readonly modelHeight = 0.5;
  constructor(ember = false) {
    super(BAT, (b, bone) => {
      const fur: Paint = { color: ember ? [0xc2503a, 0xf09a50] : [0x6a4a90, 0x9a78c0], lump: [0.03, 7] };
      const skin: Paint = { color: ember ? 0xffb060 : 0xc07aa8, sss: 0.9 };
      const eye: Paint = { color: 0xffd060, kind: KIND.glow, emissive: 1.6 };
      bone('body');
      b.blob(0.17, 0.2, 0.17, 2, fur, 0, 0.26, 0);
      b.blob(0.14, 0.13, 0.14, 1, fur, 0, 0.44, 0.06);
      b.blob(0.07, 0.05, 0.06, 1, skin, 0, 0.41, 0.19);
      for (const s of [1, -1]) {
        b.push().translate(0.09 * s, 0.52, 0.02).rotateZ(-0.35 * s).cone(0.06, 0.24, 4, skin).pop();
        b.sphere(0.035, 6, 5, eye, 0.065 * s, 0.47, 0.17);
        b.push().translate(0.03 * s, 0.37, 0.2).rotateX(Math.PI).cone(0.012, 0.05, 4, { color: 0xfff4e0 }).pop();
        b.blob(0.03, 0.05, 0.03, 1, skin, 0.07 * s, 0.07, 0.03);
      }
      const wing = (n1: string, n2: string, s: number) => {
        bone(n1);
        b.pole(V(0.1 * s, 0.37, 0.02), V(0.52 * s, 0.42, 0.04), 0.018, 4, fur);
        b.quad(V(0.1 * s, 0.37, 0.03), V(0.52 * s, 0.42, 0.04), V(0.5 * s, 0.26, -0.3), V(0.1 * s, 0.17, -0.12), skin, true);
        bone(n2);
        b.pole(V(0.52 * s, 0.42, 0.04), V(1.0 * s, 0.4, -0.06), 0.014, 4, fur);
        b.tri(V(0.52 * s, 0.42, 0.04), V(1.0 * s, 0.4, -0.06), V(0.78 * s, 0.26, -0.3), skin, true);
        b.tri(V(0.52 * s, 0.42, 0.04), V(0.78 * s, 0.26, -0.3), V(0.5 * s, 0.26, -0.3), skin, true);
      };
      wing('l1', 'l2', 1);
      wing('r1', 'r2', -1);
    }, ember ? 'bat_ember' : 'bat');
  }
  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const dart = e.state === 'attack';
    this.phase += dt * (dart ? 26 : 15);
    const f = Math.sin(this.phase);
    const f2 = Math.sin(this.phase - 1.0);
    const tuck = dart ? 0.7 : e.state === 'windup' ? -0.4 : 0;
    p.set(2, 0, -tuck, f * 0.85 + 0.1).set(3, 0, -tuck * 0.5, f2 * 0.9);
    p.set(4, 0, tuck, -f * 0.85 - 0.1).set(5, 0, tuck * 0.5, -f2 * 0.9);
    const sp = Math.hypot(e.vel.x, e.vel.z);
    p.set(1, clamp(sp * 0.09, 0, 0.9) + (e.state === 'windup' ? -0.5 : 0), 0, -this.turn * 0.12);
    p.off.y = -f * 0.05 + Math.sin(this.t * 3.3) * 0.06;
    p.off.x = Math.sin(this.t * 4.7) * 0.05;
    if (e.state === 'stagger' || e.state === 'airborne' || e.state === 'dying') p.add(1, this.t * 12, 0, 0.6);
  }
}

// ───────────────────────── Rootling ─────────────────────────

const ROOT: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'body', parent: 'root', pos: [0, 0.2, 0] },
  { name: 'leaf', parent: 'body', pos: [0, 0.74, 0] },
  { name: 'al', parent: 'body', pos: [0.3, 0.45, 0] },
  { name: 'ar', parent: 'body', pos: [-0.3, 0.45, 0] },
  { name: 'll', parent: 'root', pos: [0.15, 0.2, 0] },
  { name: 'lr', parent: 'root', pos: [-0.15, 0.2, 0] },
];

export class Rootling extends Creature {
  readonly modelHeight = 0.9;
  private squash = 1;
  private bury = 0;
  constructor(bloom = false) {
    super(ROOT, (b, bone) => {
      const bulb: Paint = { color: bloom ? [0xc9789a, 0xf6c0d0] : [0xa8744e, 0xe6b27a], lump: [0.03, 6], sss: 0.3 };
      const rootP: Paint = { color: 0x8a5a40 };
      const leaf: Paint = { color: [0x4f9a3a, 0xa8e060], kind: KIND.foliage, sway: 0.4, sss: 0.9 };
      const eye: Paint = { color: 0xfff0a0, kind: KIND.glow, emissive: 1.4 };
      bone('body');
      b.lathe([[0.02, 0.14], [0.2, 0.2], [0.33, 0.38], [0.34, 0.52], [0.26, 0.66], [0.1, 0.75], [0.02, 0.76]], 10, bulb);
      for (const s of [1, -1]) {
        b.blob(0.06, 0.075, 0.03, 1, eye, 0.12 * s, 0.52, 0.29);
        b.blob(0.025, 0.035, 0.02, 1, { color: PLUM }, 0.12 * s, 0.51, 0.315);
      }
      b.push().translate(0, 0.38, 0.31).rotateX(0.2).torus(0.07, 0.018, 4, 8, { color: 0x5a3040 }, 0, 0, 0, Math.PI).pop();
      bone('leaf');
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * 6.283 + 0.4;
        b.push().translate(0, 0.74, 0).rotateY(a).rotateZ(0.55);
        b.quad(V(0, 0, -0.07), V(0.34, 0.12, 0), V(0, 0, 0.07), V(-0.02, 0, 0), leaf, true);
        b.pop();
      }
      if (bloom) b.blob(0.1, 0.1, 0.1, 1, { color: 0xffe070, kind: KIND.glow, emissive: 0.8 }, 0, 0.86, 0);
      else b.push().translate(0, 0.74, 0).cone(0.04, 0.22, 5, leaf).pop();
      for (const [n, s] of [['al', 1], ['ar', -1]] as const) {
        bone(n);
        b.pole(V(0.28 * s, 0.46, 0), V(0.5 * s, 0.26, 0.08), 0.06, 5, rootP, 0.03);
        b.pole(V(0.5 * s, 0.26, 0.08), V(0.58 * s, 0.16, 0.16), 0.03, 4, rootP, 0.012);
      }
      for (const [n, s] of [['ll', 1], ['lr', -1]] as const) {
        bone(n);
        b.pole(V(0.15 * s, 0.24, 0), V(0.17 * s, 0.03, 0.04), 0.07, 5, rootP, 0.05);
        b.blob(0.09, 0.05, 0.12, 1, rootP, 0.17 * s, 0.04, 0.07);
      }
    }, bloom ? 'rootling_bloom' : 'rootling');
  }
  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const t = this.t;
    const sp = Math.hypot(e.vel.x, e.vel.z);
    this.phase += dt * (3 + sp * 3);
    const s = Math.sin(this.phase);
    const A = clamp(sp / 2.5, 0, 1);
    p.set(5, s * 0.9 * A, 0, 0).set(6, -s * 0.9 * A, 0, 0);
    p.set(3, s * 0.6 * A, 0, 0.3 + Math.sin(t * 2) * 0.1).set(4, -s * 0.6 * A, 0, -0.3 - Math.sin(t * 2) * 0.1);
    p.set(1, 0.05 * A, 0, s * 0.12 * A);
    p.set(2, Math.sin(t * 2.6) * 0.12, 0, Math.sin(t * 1.7) * 0.15);
    let sq = 1 + Math.sin(t * 3.2) * 0.03;
    if (e.state === 'windup') sq = 1 - 0.3 * clamp(e.stateTime / Math.max(0.1, e.stateDur), 0, 1);
    else if (!e.grounded) sq = 1.22;
    this.squash = damp(this.squash, sq, 18, dt);
    this.rig.bones[1].scale.set(1 / Math.sqrt(this.squash), this.squash, 1 / Math.sqrt(this.squash));
    if (!e.grounded) p.set(3, 0, 0, 1.2).set(4, 0, 0, -1.2).set(5, -0.6, 0, 0).set(6, -0.6, 0, 0);
    this.bury = damp(this.bury, e.fx.buried ? 1 : 0, e.fx.buried ? 30 : 9, dt);
    this.rig.root.position.y = -0.62 * this.bury;
    if (e.state === 'dying') this.rig.root.rotation.x = -smoothstep(0, 0.3, e.stateTime) * 1.5;
    this.tumble(e, dt, 0.45);
  }
}

// ───────────────────────── Keel Sentinel / Keelwarden (golems) ─────────────────────────

const GOLEM: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'hips', parent: 'root', pos: [0, 1.0, 0] },
  { name: 'chest', parent: 'hips', pos: [0, 1.45, 0] },
  { name: 'head', parent: 'chest', pos: [0, 2.38, 0.12] },
  { name: 'al', parent: 'chest', pos: [0.92, 2.1, 0] },
  { name: 'fl', parent: 'al', pos: [1.1, 1.38, 0] },
  { name: 'ar', parent: 'chest', pos: [-0.92, 2.1, 0] },
  { name: 'fr', parent: 'ar', pos: [-1.1, 1.38, 0] },
  { name: 'll', parent: 'hips', pos: [0.4, 0.95, 0] },
  { name: 'lr', parent: 'hips', pos: [-0.4, 0.95, 0] },
];
const G = { HIPS: 1, CHEST: 2, HEAD: 3, AL: 4, FL: 5, AR: 6, FR: 7, LL: 8, LR: 9 };

export class Golem extends Creature {
  readonly modelHeight = 2.8;
  private warden: boolean;
  constructor(variant: 'sentinel' | 'runed' | 'warden') {
    super(GOLEM, (b, bone) => {
      const warden = variant === 'warden';
      const stone: Paint = { color: warden ? [0x9a8a98, 0xd8c8c0] : [0xa89a94, 0xe2d4c4], kind: KIND.rock, flat: true, lump: [0.07, 2.2], jitter: 0.06 };
      const dark: Paint = { color: warden ? 0x7a6a80 : 0x8a7a7c, kind: KIND.rock, flat: true, lump: [0.05, 3] };
      const moss: Paint = { color: [0x5a9a44, 0xb0dc68], lump: [0.06, 5], kind: KIND.foliage, sway: 0.1 };
      const rune: Paint = { color: variant === 'runed' ? 0xffd880 : 0x8af4ff, kind: KIND.glow, emissive: 2.2 };
      const gold: Paint = { color: [0xc09a50, 0xf0d890], kind: KIND.metal };
      bone('hips');
      b.blob(0.62, 0.42, 0.5, 1, dark, 0, 1.05, 0);
      b.torus(0.6, 0.07, 5, 12, gold, 0, 1.12, 0);
      bone('chest');
      b.blob(1.0, 0.72, 0.72, 1, stone, 0, 1.95, 0);
      b.blob(0.7, 0.5, 0.55, 1, stone, 0, 1.5, 0.02);
      // the core: a slit of light in the chest
      b.blob(0.2, 0.28, 0.1, 1, rune, 0, 1.88, 0.68);
      b.box(0.52, 0.06, 0.06, rune, 0, 1.52, 0.56);
      for (const s of [1, -1]) {
        b.blob(0.5, 0.36, 0.48, 1, dark, 0.86 * s, 2.3, 0);
        b.blob(0.46, 0.16, 0.42, 1, moss, 0.86 * s, 2.6, -0.04);
        b.box(0.05, 0.3, 0.05, rune, 0.36 * s, 1.84, 0.7);
      }
      b.blob(0.6, 0.18, 0.5, 1, moss, 0, 2.6, -0.2);
      if (warden) {
        // a crown of keel-stone and roots trailing from the back
        for (let i = 0; i < 5; i++) {
          const a = -0.9 + i * 0.45;
          b.push().translate(Math.sin(a) * 0.7, 2.6, -0.3 + Math.cos(a) * 0.15).rotateZ(-a * 0.7).rotateX(-0.25);
          b.cone(0.14, 0.75 + (i === 2 ? 0.4 : 0), 5, { color: [0x8aa0c8, 0xc8f4ff], kind: KIND.glow, emissive: 0.7, flat: true });
          b.pop();
        }
        for (let i = 0; i < 6; i++) {
          const x = -0.75 + i * 0.3;
          b.pole(V(x, 1.9, -0.6), V(x * 1.3, 0.7 + (i % 2) * 0.3, -1.0), 0.07, 4, { color: 0x6a4a40 }, 0.02);
        }
      }
      bone('head');
      b.box(0.56, 0.46, 0.5, stone, 0, 2.62, 0.14);
      b.box(0.4, 0.07, 0.04, rune, 0, 2.64, 0.4);
      b.box(0.62, 0.1, 0.56, dark, 0, 2.88, 0.14);
      const arm = (n1: string, n2: string, s: number) => {
        bone(n1);
        b.blob(0.33, 0.48, 0.33, 1, stone, 1.0 * s, 1.75, 0);
        b.torus(0.31, 0.05, 5, 10, gold, 1.02 * s, 1.5, 0);
        bone(n2);
        b.blob(0.42, 0.52, 0.44, 1, stone, 1.12 * s, 1.0, 0.03);
        b.box(0.62, 0.48, 0.62, dark, 1.14 * s, 0.56, 0.05);
        b.box(0.06, 0.3, 0.06, rune, 1.14 * s, 0.95, 0.46);
      };
      arm('al', 'fl', 1);
      arm('ar', 'fr', -1);
      for (const [n, s] of [['ll', 1], ['lr', -1]] as const) {
        bone(n);
        b.blob(0.34, 0.5, 0.36, 1, stone, 0.42 * s, 0.6, 0);
        b.box(0.56, 0.3, 0.7, dark, 0.42 * s, 0.15, 0.06);
      }
    }, 'golem_' + variant);
    this.warden = variant === 'warden';
  }
  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const t = this.t;
    const sp = Math.hypot(e.vel.x, e.vel.z);
    this.phase += dt * (1.2 + sp * 1.25);
    const s = Math.sin(this.phase);
    const A = clamp(sp / 2, 0, 1);
    const br = Math.sin(t * 1.1);
    p.set(G.LL, -s * 0.5 * A, 0, 0).set(G.LR, s * 0.5 * A, 0, 0);
    p.set(G.HIPS, 0.04, s * 0.14 * A, -s * 0.07 * A);
    p.set(G.CHEST, 0.1 + br * 0.02, -s * 0.1 * A, 0);
    p.set(G.HEAD, -0.05, Math.sin(t * 0.5) * 0.15, 0);
    p.set(G.AL, s * 0.35 * A, 0, 0.12 + br * 0.03).set(G.AR, -s * 0.35 * A, 0, -0.12 - br * 0.03);
    p.set(G.FL, -0.25, 0, 0).set(G.FR, -0.25, 0, 0);
    p.off.y = -Math.abs(s) * 0.07 * A;
    const k = attackT(e, 0.55, 0.7);
    const id = e.attackId;
    if (k >= 0 && (id === 'punch' || id === 'swing')) {
      const back = kf(k, [[0, 0], [0.5, 1], [0.62, -1.2], [0.75, -1.1], [1, 0]]);
      p.set(G.AR, -0.5 - back * 0.3 + (back < 0 ? back * 1.0 : 0), 0, -0.25);
      p.set(G.FR, -1.4 * Math.max(0, back) - 0.2, 0, 0);
      p.add(G.CHEST, 0.1 - back * 0.15, back * 0.55, 0);
      p.add(G.HIPS, 0, back * 0.25, 0);
    } else if (k >= 0 && (id === 'slam' || id === 'fist' || id === 'summon' || id === 'roar')) {
      const up = id === 'slam' || id === 'fist' ? kf(k, [[0, 0], [0.5, 1], [0.66, -0.35], [0.8, -0.3], [1, 0]]) : kf(k, [[0, 0], [0.3, 1], [0.8, 1], [1, 0]]);
      const a = up > 0 ? -2.9 * up : -1.25 * -up - 0.6;
      p.set(G.AL, a, 0, 0.25 * Math.max(0, up)).set(G.AR, a, 0, -0.25 * Math.max(0, up));
      p.set(G.FL, -0.5 * Math.max(0, up), 0, 0).set(G.FR, -0.5 * Math.max(0, up), 0, 0);
      p.add(G.CHEST, up > 0 ? -0.35 * up : 0.6 * -up + 0.3, 0, 0);
      p.off.y += up < 0 ? -0.25 : 0.1 * up;
      if (id === 'roar' || id === 'summon') p.add(G.HEAD, -0.5 * up, Math.sin(t * 20) * 0.08 * up, 0);
    } else if (k >= 0 && id === 'sweep') {
      // one arm held low and dragged across the floor
      const yaw = kf(k, [[0, 0], [0.5, 1.3], [0.7, -1.3], [1, 0]]);
      p.set(G.AR, -1.2, 0, -0.5).set(G.FR, -0.2, 0, 0);
      p.add(G.CHEST, 0.5, yaw, 0).add(G.HIPS, 0.1, yaw * 0.4, 0);
      p.off.y -= 0.25;
    }
    if (e.state === 'stagger') {
      const w = Math.exp(-e.stateTime * 3);
      p.add(G.CHEST, -0.4 * w, 0, 0.15 * w).add(G.HEAD, -0.3 * w, 0, 0);
      p.set(G.AL, 0.3, 0, 0.6 * w).set(G.AR, 0.3, 0, -0.6 * w);
    }
    if (e.state === 'dying') {
      const w = smoothstep(0, this.warden ? 2 : 0.8, e.stateTime);
      p.add(G.CHEST, w * 0.9, 0, 0).add(G.HEAD, w * 0.6, 0, 0);
      p.set(G.AL, 0.4 * w, 0, 0.2).set(G.AR, 0.4 * w, 0, -0.2);
      p.off.y -= w * 0.8;
    }
    if (e.state === 'airborne') this.rig.root.rotation.x = -0.3;
  }
}

// ───────────────────────── Stormcrow ─────────────────────────

const CROW: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'body', parent: 'root', pos: [0, 0.4, 0] },
  { name: 'head', parent: 'body', pos: [0, 0.56, 0.34] },
  { name: 'l1', parent: 'body', pos: [0.2, 0.5, 0.05] },
  { name: 'l2', parent: 'l1', pos: [0.85, 0.52, 0] },
  { name: 'r1', parent: 'body', pos: [-0.2, 0.5, 0.05] },
  { name: 'r2', parent: 'r1', pos: [-0.85, 0.52, 0] },
  { name: 'tail', parent: 'body', pos: [0, 0.42, -0.42] },
];

export class Stormcrow extends Creature {
  readonly modelHeight = 0.8;
  constructor(thunder = false) {
    super(CROW, (b, bone) => {
      const fea: Paint = { color: thunder ? [0x6a5aa8, 0xb0a0e8] : [0x4a5c96, 0x8098d4], lump: [0.03, 6] };
      const tip: Paint = { color: thunder ? 0xfff0a0 : 0xb8f6ff, kind: KIND.glow, emissive: 1.3 };
      const beak: Paint = { color: [0xffb040, 0xffe080], kind: KIND.metal };
      bone('body');
      b.blob(0.27, 0.25, 0.44, 2, fea, 0, 0.42, 0);
      b.blob(0.2, 0.17, 0.2, 1, { color: 0xaab8e4 }, 0, 0.36, 0.24);
      for (const s of [1, -1]) b.pole(V(0.1 * s, 0.24, -0.02), V(0.12 * s, 0.04, 0.1), 0.025, 4, beak, 0.04);
      bone('head');
      b.blob(0.17, 0.17, 0.19, 2, fea, 0, 0.62, 0.42);
      b.push().translate(0, 0.6, 0.58).rotateX(Math.PI / 2 + 0.25).cone(0.07, 0.3, 5, beak).pop();
      for (const s of [1, -1]) b.sphere(0.035, 6, 5, tip, 0.12 * s, 0.67, 0.5);
      for (let i = 0; i < 3; i++) b.push().translate(0, 0.76, 0.4 - i * 0.1).rotateX(-0.7 - i * 0.2).cone(0.035, 0.24 - i * 0.03, 4, tip).pop();
      const wing = (n1: string, n2: string, s: number) => {
        bone(n1);
        b.quad(V(0.18 * s, 0.52, 0.2), V(0.85 * s, 0.54, 0.16), V(0.85 * s, 0.5, -0.4), V(0.18 * s, 0.48, -0.3), fea, true);
        bone(n2);
        b.quad(V(0.85 * s, 0.54, 0.16), V(1.6 * s, 0.52, -0.1), V(1.5 * s, 0.5, -0.5), V(0.85 * s, 0.5, -0.4), fea, true);
        for (let i = 0; i < 4; i++) {
          const x = (1.0 + i * 0.18) * s;
          b.tri(V(x, 0.51, -0.42 - i * 0.02), V(x + 0.14 * s, 0.51, -0.44 - i * 0.02), V(x + 0.1 * s, 0.5, -0.74 - i * 0.03), tip, true);
        }
      };
      wing('l1', 'l2', 1);
      wing('r1', 'r2', -1);
      bone('tail');
      for (let i = -2; i <= 2; i++) b.tri(V(i * 0.05, 0.44, -0.4), V(i * 0.05 + 0.06, 0.44, -0.4), V(i * 0.16, 0.42, -0.95), i % 2 === 0 ? fea : tip, true);
    }, thunder ? 'crow_thunder' : 'crow');
  }
  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const dive = e.attackId === 'dive' && e.state === 'attack';
    this.phase += dt * (dive ? 1 : 5.2);
    const f = Math.sin(this.phase);
    const f2 = Math.sin(this.phase - 0.8);
    const tuck = dive ? 0.9 : 0;
    p.set(3, 0, -tuck, f * 0.6 * (1 - tuck) + 0.1).set(4, 0, -tuck * 0.7, f2 * 0.75 * (1 - tuck));
    p.set(5, 0, tuck, -f * 0.6 * (1 - tuck) - 0.1).set(6, 0, tuck * 0.7, -f2 * 0.75 * (1 - tuck));
    const sp = Math.hypot(e.vel.x, e.vel.z) + 0.01;
    this.pitch = damp(this.pitch, clamp(-Math.atan2(e.vel.y, sp), -1.2, 0.8), 6, dt);
    p.set(1, this.pitch, 0, clamp(-this.turn * 0.3, -0.7, 0.7));
    p.set(7, 0.1 - f * 0.12, 0, 0);
    p.off.y = -f * 0.1;
    if (e.state === 'windup') {
      const w = clamp(e.stateTime / Math.max(0.1, e.stateDur), 0, 1);
      p.set(2, -0.6 * w, Math.sin(this.t * 22) * 0.08 * w, 0);
    } else if (e.state === 'attack' && !dive) p.set(2, 0.5, 0, 0);
    else p.set(2, -this.pitch * 0.6, 0, 0);
    if (e.state === 'stagger' || e.state === 'airborne' || e.state === 'dying') p.add(1, 0.4, 0, this.t * 9);
  }
}
