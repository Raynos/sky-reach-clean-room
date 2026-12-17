/**
 * The beasts of the Reach: one shared skin per cut, posed procedurally
 * from the combat simulation's state.
 */
import { Object3D, type BufferGeometry } from 'three';
import type { Enemy } from '../game/contracts';
import { Impact } from './bestiary/impact';
import { keelstone, type StoneKind } from './bestiary/keelstone';
import { clamp, damp, smoothstep } from '../util/noise';
import { zephyrling } from './bestiary/zephyrling';
import { cragram } from './bestiary/cragram';
import { wingSkin } from './bestiary/wing';
import { rootling } from './bestiary/rootling';
import { stormcrow } from './bestiary/stormcrow';
import { gloomwing } from './bestiary/gloomwing';
import { driftray } from './bestiary/driftray';
import type { Builder } from './bestiary/form';
import { Pose, Rig, kf, type BoneSpec } from './rig';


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
  readonly hit=new Impact();
  protected roll = 0;
  protected pitch = 0;
  private lastYaw = 0;
  protected turn = 0;

  private close = true;
  constructor(specs: BoneSpec[], private buildRig: Builder, private key: string,private scalable=false,private finish?:(g:BufferGeometry)=>void) {
    this.rig = new Rig(specs, (b,bone)=>buildRig(b,bone,true), { cacheKey: key, finish });
    this.root.add(this.rig.root);
    this.pose = new Pose(specs.length);
  }

  setDetail(distance: number): void {
    if(!this.scalable)return;
    const close=distance<(this.close?26:22);
    if(close===this.close)return;
    this.close=close;
    this.rig.reskin(close?this.key:this.key+':far',(b,bone)=>this.buildRig(b,bone,close),this.finish);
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
    this.hit.apply(e,this.pose,this.hurt);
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
  private grazing=0;
  private headDown=0;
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
    const chewing=e.fx.shoulderRest===2;
    this.grazing=chewing?this.grazing+dt:0;
    this.headDown=damp(this.headDown,chewing?1:0,chewing?6:12,dt);
    if(this.headDown>.003){
      // Plant the front feet, fold the knees and reach over them. Aim
      // the muzzle at the apple's actual height, including the downslope.
      const bite=this.grazing;
      const lift=smoothstep(1.02,1.52,bite)*(.82+.10*Math.sin(bite*2.6));
      const n=this.headDown*(1-lift),sniff=Math.sin(bite*9.4);
      const angle=.266*n;
      const delta=clamp((e.fx.appleY??e.pos.y+.11)-e.pos.y-.114,-.14,.14);
      const chew=this.headDown*(.48+.52*Math.cos(bite*14.4));
      p.off.y-=.104*n;
      p.add(1,angle);
      p.add(2,(1.11-.8*delta)*n+.027*sniff*this.headDown);
      p.add(3,(-.308-.065*sniff)*n+.082*chew,0,.071*chew);
      p.add(17,-.98*n);
      p.add(18,-.88*n+.23*chew);
      p.add(8,.33*this.headDown,0,.52*this.headDown*Math.sin(8.6*bite));
      for(const j of [4,5]){
        const k=j===4?9:11;
        p.add(j,-.95*n);
        p.add(k,1.53*n);
        p.add(k+1,-.84*n);
      }
      for(const j of [6,7])p.add(j,-angle);
      p.add(19,.37*chew,0,-.26*this.headDown);
      p.add(20,.28*chew,0,.21*this.headDown);
    }
    if (e.state === 'dying') {
      // Fold first. Roll about the rib cage and settle the shoulder
      // into the ground. Rotating about a hoof throws the animal sideways.
      const age=e.stateTime,side=this.hit.fallSide(e.id);
      const buckle=smoothstep(.066,.221,age);
      const settle=smoothstep(.136,.397,age);
      const rebound=Math.sin(smoothstep(.323,.512,age)*Math.PI);
      p.add(1,.147*buckle-.208*settle,-.111*side*settle,-side*(1.412*settle-.087*rebound));
      p.off.set(.105*side*settle,-.124*buckle-.199*settle+.041*rebound,.037*buckle);
      for(let i=0;i<4;i++){
        const front=i<2,knee=9+2*i;
        const w=front?buckle:smoothstep(.091,.314,age);
        p.set(i+4,(front?-.86:.819)*w,0,(i%2?-.21:.21)*w);
        p.set(knee,(front?1.37:-1.305)*w).set(knee+1,(front?-.573:.51)*w);
      }
      const jaw=smoothstep(.106,.39,age);
      p.add(2,.29*jaw,-.22*side*jaw).add(3,.141*jaw,.22*side*rebound);
      p.add(17,.610*buckle,0,.26*side*settle);
      this.rig.bones[21].scale.y=this.rig.bones[22].scale.y=.052+.948*(1-buckle);
    }
    if (this.tumble(e, dt, 0.7)) p.set(4, 0.9, 0, 0.3).set(5, 0.9, 0, -0.3).set(6, -0.9, 0, 0.3).set(7, -0.9, 0, -0.3);
  }
}

// ───────────────────────── Zephyrling (wisp) ─────────────────────────

const WISP: BoneSpec[] = [
  { name: 'root', parent: null, pos: [0, 0, 0] },
  { name: 'core', parent: 'root', pos: [0, 0.55, 0] },
  { name: 'r1', parent: 'core', pos: [0, 0.241, 0] },
  { name: 'r2', parent: 'core', pos: [0, 0.241, 0] },
  { name: 'r3', parent: 'core', pos: [0, 0.241, 0] },
  { name: 'tail', parent: 'core', pos: [0, 0.3, -0.1] },
  {name:'mouth',parent:'core',pos:[0,.539,.32]},
  {name:'eyeL',parent:'core',pos:[.101,.609,.307]},
  {name:'eyeR',parent:'core',pos:[-.101,.609,.307]},
  {name:'finL',parent:'core',pos:[.225,.57,0]},
  {name:'finR',parent:'core',pos:[-.225,.57,0]},
];

export class Wisp extends Creature {
  readonly modelHeight = 1.0;
  private swell = 1;
  constructor(gleam = false, meg = false) {
    super(WISP,zephyrling(gleam,meg),meg?'whistlingMeg':gleam?'wisp_gleam':'wisp',true);
  }
  protected animate(e: Enemy, dt: number): void {
    const p = this.pose;
    const t = this.t;
    p.off.y = Math.sin(t * 2.1) * 0.09;
    p.set(1, Math.sin(t * 1.3) * 0.08 - clamp(Math.hypot(e.vel.x, e.vel.z) * 0.05, 0, 0.4), 0, -this.turn * 0.08);
    p.set(2, 0, t * 2.2, .08).set(3, .11, -t * 1.6, 0).set(4, -.09, t * 3.1, .11);
    p.set(5, Math.sin(t * 3) * 0.3 + 0.2, Math.sin(t * 2.2) * 0.3, 0);
    let target = 1;
    if (e.state === 'windup') target = 1 + 0.55 * clamp(e.stateTime / Math.max(e.stateDur, 0.1), 0, 1);
    else if (e.state === 'attack') target = 0.75;
    else if (e.state === 'stagger') target = 0.85;
    this.swell = damp(this.swell, target, e.state === 'attack' ? 30 : 10, dt);
    const core = this.rig.bones[1];
    const breath=e.state==='windup'?clamp(e.stateTime/Math.max(.1,e.stateDur),0,1):0;
    const folded=e.fx.groundedOpening||e.state==='stagger';
    const blink=1-.94*Math.max(0,Math.sin(t*2.9))**71;
    this.rig.bones[6].scale.set(1+breath*.62,.39+breath*1.23,1);
    this.rig.bones[7].scale.y=this.rig.bones[8].scale.y=blink*(folded?.15:1-.56*breath);
    const sweep=folded?.87:.095*Math.sin(t*21)-breath*.57;
    for(const s of [-1,1])p.set(s<0?10:9,.16*Math.cos(t*12),s*sweep,s*(-.063+sweep));
    const wob = 1 + Math.sin(t * 5) * 0.03;
    core.scale.set(this.swell * wob, this.swell / wob, this.swell * wob);
    if(folded){
      core.scale.y*=.62;core.scale.x*=1.13;
      p.off.y=-.225+Math.abs(Math.sin(this.t*11.4))*.031;
      p.add(1,0,0,-.18);
    }
    if (e.state === 'dying') {
      // Air slips out through the snout, then both fins fold.
      const breath=Math.sin(smoothstep(.016,.321,e.stateTime)*Math.PI);
      const flat=smoothstep(.118,.466,e.stateTime);
      core.scale.set(1+.21*breath-.103*flat,1-.311*breath-.514*flat,1+.175*breath-.15*flat);
      p.add(1,.312*flat,0,.44*this.hit.fallSide(e.id)*flat);
      p.add(9,.714*flat,0,-.85*flat).add(10,.714*flat,0,.85*flat);
      p.add(5,-.88*flat);
      this.rig.bones[6].scale.y=.288+1.07*breath;
      this.rig.bones[7].scale.y=this.rig.bones[8].scale.y=.059;
      p.off.y-=.211*flat;
    }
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
  constructor(sun = false, elder=false) {
    super(RAY, driftray(sun,elder), elder?'sunscale':sun?'ray_sun':'ray',true,wingSkin(2,.4,1.05,.19,.33));
  }
  private tuck = 0;
  private bank = 0;
  private shore = 0;
  protected animate(e: Enemy, dt: number): void {
    const p=this.pose, diving=e.state==='attack', wind=e.state==='windup';
    const charge=wind?smoothstep(0,.83,e.stateTime/Math.max(.001,e.stateDur)):0;
    this.bank=damp(this.bank,charge*((e.id&1)?1:-1),diving?9:12,dt);
    this.tuck=damp(this.tuck,diving?1:0,diving?17:7,dt);
    this.shore=damp(this.shore,e.fx.groundedOpening||e.state==='stagger'?1:0,13,dt);
    this.phase+=dt*(3.08-1.31*this.tuck-1.43*charge);
    const wave=.91*(1-this.shore)*(1-.84*this.tuck)*(1-.54*charge);
    const f=Math.sin(this.phase),end=Math.sin(this.phase-.94);
    const sweep=.51*this.tuck-.087*charge-.079*f*wave;
    const lift=f*.47*wave+.123+.379*charge-.209*this.tuck-.21*this.shore;
    const fold=end*.61*wave-.23*charge+.178*this.shore;
    for(const s of [-1,1]){
      const j=s>0?2:4;
      p.set(j,f*.074*wave,s*sweep,s*lift).set(j+1,.088*wave*end,.34*s*this.tuck,s*fold);
    }
    const tail=this.phase*.69;
    p.set(6,Math.sin(tail)*.143+.164*this.shore,-this.turn*.094+.085*Math.sin(tail+.87))
      .set(7,Math.sin(tail-.96)*.249+.162*this.shore,-this.turn*.138+.154*Math.sin(tail));
    const sp=Math.hypot(e.vel.x,e.vel.z)+1;
    this.pitch=damp(this.pitch,clamp(-Math.atan2(e.vel.y,sp),-.87,.96),7,dt);
    p.set(1,(this.pitch-.209*charge+.047*wave*end)*(1-this.shore),0,
      clamp((-.19*this.turn+.757*this.bank)*(1-this.shore),-.95,.95));
    p.off.y=-f*.107*wave-.068*this.shore;
    if (e.state==='stagger'||e.state==='airborne') p.add(1,0,0,Math.sin(this.t*14)*.33);
    if (e.state==='dying') {
      const stall=smoothstep(.046,.379,e.stateTime);
      const sweep=smoothstep(.118,.46,e.stateTime);
      p.add(1,.247*stall,0,this.hit.fallSide(e.id)*.521*stall);
      p.add(2,.24*stall,.313*sweep,.617*stall).add(4,.24*stall,-.313*sweep,-.617*stall);
      p.add(3,.12*sweep,0,-.63*sweep).add(5,.12*sweep,0,.63*sweep);
      p.add(6,-.57*sweep).add(7,-.31*sweep);
    }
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
  {name:'head',parent:'body',pos:[0,.36,.034]},
  {name:'jaw',parent:'head',pos:[0,.387,.146]},
  {name:'earL',parent:'head',pos:[.109,.499,.042]},
  {name:'earR',parent:'head',pos:[-.109,.499,.042]},
  {name:'feet',parent:'body',pos:[0,.17,-.061]},
];

export class Gloomwing extends Creature {
  readonly modelHeight = .5;
  private dart = 0;
  private call = 0;
  private shore = 0;

  constructor(ember=false,mother=false) {
    super(BAT,gloomwing(ember,mother),mother?'motherGloom':ember?'bat_ember':'bat',true,wingSkin(2,.12,.52,.06,.144));
  }
  protected animate(e: Enemy, dt: number): void {
    const p=this.pose,cry=e.attackId==='brood_screech',attack=e.state==='attack',wind=e.state==='windup';
    const charge=wind?smoothstep(.03,.91,e.stateTime/Math.max(.01,e.stateDur)):0;
    this.dart=damp(this.dart,attack&&!cry?1:0,22,dt);
    this.call=damp(this.call,attack?1:charge,wind?19:24,dt);
    this.shore=damp(this.shore,e.fx.groundedOpening?1:0,15,dt);
    this.phase+=dt*(14.42+this.dart*8-3.24*this.shore-3.6*charge);
    const f=Math.sin(this.phase),wave=Math.sin(this.phase-.842);
    const strength=(1-this.dart*.57)*(1-this.call*.35)*(1-.91*this.shore);
    const tuck=this.dart*.619+this.shore*.81-.209*charge;
    const flap=f*.795*strength+.14+.448*charge-.34*this.shore;
    for(const s of [-1,1]){
      const j=s>0?2:4;
      p.set(j,-.135*f*strength,s*(tuck-.074*wave),s*flap);
      p.set(j+1,.212*wave*strength,s*tuck*.56,s*(wave*.896*strength-.15-.419*this.shore));
      p.set(s>0?8:9,-.08*f-.491*this.dart,.116*s*wave,s*(.17*charge-.232*this.call+.069*Math.sin(this.t*7+s)));
    }
    const speed=Math.hypot(e.vel.x,e.vel.z);
    this.pitch=damp(this.pitch,clamp(speed*.113,0,.98)-charge*.367+this.shore*.213,13,dt);
    p.set(1,this.pitch,0,clamp(-this.turn*.129,-.58,.58));
    p.set(6,-this.pitch*.73-.193*this.call-.073*wave,.117*Math.sin(this.t*2.6)*(1-this.call),.062*f);
    p.set(7,(cry?1.17:.82)*this.call+.027*(1+f));
    p.set(10,.174*wave+this.pitch*.28);
    p.off.y=(-f*.052+Math.sin(this.t*3.3)*.068)*(1-this.shore)-.07*this.shore;
    p.off.x=Math.sin(this.t*4.7)*.05*(1-this.shore);
    if(e.state==='stagger'||e.state==='airborne'||e.state==='dying') {
      const side=this.hit.fallSide(e.id),down=e.state==='dying';
      const catchAir=smoothstep(0,.133,e.stateTime);
      const fold=smoothstep(.054,down?.391:.231,e.stateTime);
      p.add(1,-.362*catchAir,0,side*catchAir*(down?1.052:.404));
      for(const s of [-1,1]){
        const b=s>0?2:4;
        p.add(b,.38*catchAir,.71*s*fold,.411*s*catchAir);
        p.add(b+1,.317*fold,0,-.808*s*fold);
      }
      p.add(6,.553*fold).add(7,.412*(catchAir-fold));
    }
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
  {name:'handL',parent:'al',pos:[.445,.336,.053]},
  {name:'handR',parent:'ar',pos:[-.445,.336,.053]},
  {name:'lip',parent:'body',pos:[0,.368,.304]},
];

export class Rootling extends Creature {
  readonly modelHeight = 0.9;
  private squash = 1;
  private bury = 0;
  constructor(bloom = false) {
    super(ROOT,rootling(bloom),bloom?'rootling_bloom':'rootling',true);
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
    const w=e.state==='windup'?smoothstep(.01,.87,e.stateTime/Math.max(.01,e.stateDur)):0;
    const strike=e.state==='attack';
    const nip=e.attackId==='nip';
    p.set(7,.069*s,-.371*w,.218*s+.519*w).set(8,-.069*s,.371*w,-.218*s-.519*w);
    p.set(9,.089+.696*w+(strike&&nip?.946:0));
    if(w>0||strike&&nip){
      p.add(1,nip&&strike?.781:-.21*w,0,.123*w);
      p.add(3,-.613*w,0,-.431*w).add(4,-.613*w,0,.431*w);
    }
    p.add(2,w*.442+this.bury*.17*Math.sin(t*11.6),-this.turn*.117,A*.22*s);
    let sq = 1 + Math.sin(t * 3.2) * 0.03;
    if (e.state === 'windup') sq = 1 - 0.3 * clamp(e.stateTime / Math.max(0.1, e.stateDur), 0, 1);
    else if (!e.grounded) sq = 1.22;
    this.squash = damp(this.squash, sq, 18, dt);
    this.rig.bones[1].scale.set(1 / Math.sqrt(this.squash), this.squash, 1 / Math.sqrt(this.squash));
    if (!e.grounded) p.set(3, 0, 0, 1.2).set(4, 0, 0, -1.2).set(5, -0.6, 0, 0).set(6, -0.6, 0, 0);
    this.bury = damp(this.bury, e.fx.buried ? 1 : 0, e.fx.buried ? 30 : 9, dt);
    this.rig.root.position.y = -0.722 * this.bury;
    if(e.state==='spawn'&&e.attackId==='burst'){
      const t=clamp(e.stateTime/.7,0,1);
      const pop=kf(t,[[0,-.72],[.14,-.34],[.35,.255],[.54,.18],[.71,0],[.795,.044],[1,0]]);
      this.rig.root.position.y=pop;
      p.add(1,-.36*Math.sin(t*Math.PI*2),0,.124*Math.sin(t*13));
      p.add(2,.91*Math.sin(2*Math.PI*t),0,0);
      p.add(3,0,0,1.23*Math.sin(t*Math.PI)).add(4,0,0,-1.23*Math.sin(t*Math.PI));
      p.add(5,.616*Math.sin(t*Math.PI)).add(6,-.738*Math.sin(t*Math.PI));
    }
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
  {name:'core',parent:'chest',pos:[0,1.914,.716]},
  {name:'gateL',parent:'chest',pos:[.32,1.914,.721]},
  {name:'gateR',parent:'chest',pos:[-.32,1.914,.721]},
  {name:'fingersL',parent:'fl',pos:[1.11,.691,.121]},
  {name:'fingersR',parent:'fr',pos:[-1.11,.691,.121]},
  {name:'pendulum',parent:'hips',pos:[0,1.054,.536]},
];
const G = { HIPS: 1, CHEST: 2, HEAD: 3, AL: 4, FL: 5, AR: 6, FR: 7, LL: 8, LR: 9 };

export class Golem extends Creature {
  readonly modelHeight = 2.8;
  private warden: boolean;
  private open=0;
  private rotor=0;
  constructor(variant:StoneKind) {
    super(GOLEM,keelstone(variant),'golem_'+variant,true);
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
    const exposed=e.state==='stagger'&&id==='rootvault_turn_wind';
    this.open=damp(this.open,exposed?1:e.state==='stagger'?.53:0,exposed?16:6,dt);
    const surge=e.state==='windup'?smoothstep(.23,.89,e.stateTime/Math.max(.01,e.stateDur)):0;
    this.rotor+=dt*(.213+.42*A+surge*6.341+this.open*1.838+(e.fx.enrage?1.6:0));
    p.set(10,0,0,this.rotor);
    const angle=this.open*1.796+.13*surge+.083*(1+br);
    p.set(11,0,angle).set(12,0,-angle);
    p.set(13,-.107-.42*surge+.463*this.open).set(14,-.106-.446*surge+.531*this.open);
    p.set(15,.073*br+s*A*.163,0,.163*Math.sin(t*2.1)-.11*this.turn);
    if(this.open>.005&&this.warden){
      const w=this.open;
      p.add(G.CHEST,.551*w,.663*w,.251*w).add(G.HIPS,0,.313*w,-.161*w);
      p.add(G.HEAD,.254*w,-.239*w,-.21*w);
      p.add(G.AL,-1.024*w,-.226*w,.21*w).add(G.AR,-.558*w,-.366*w,-.463*w);
      p.add(G.FL,.108*w).add(G.FR,-.646*w);
      p.off.y-=.493*w;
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
  {name:'jaw',parent:'head',pos:[0,.548,.529]},
  {name:'footL',parent:'body',pos:[.123,.311,-.062]},
  {name:'footR',parent:'body',pos:[-.123,.311,-.062]},
];

export class Stormcrow extends Creature {
  readonly modelHeight = .8;
  private tuck = 0;
  private shore = 0;
  private stroke = 0;
  private beak = 0;
  constructor(thunder=false,id='') {
    super(CROW,stormcrow(thunder,id),id||('crow'+(thunder?'_thunder':'')),true,wingSkin(3,.206,.847,.11,.283));
  }
  protected animate(e: Enemy, dt: number): void {
    const p=this.pose, dive=e.attackId==='dive', striking=e.state==='attack', wind=e.state==='windup';
    const charge=wind?smoothstep(0,.937,e.stateTime/Math.max(.01,e.stateDur)):0;
    const gust=e.attackId==='shrine_gust';
    this.tuck=damp(this.tuck,dive&&striking?1:0,striking?20:7,dt);
    this.shore=damp(this.shore,e.fx.groundedOpening?1:0,12,dt);
    this.stroke=damp(this.stroke,!dive&&striking?1:0,striking?21:8,dt);
    this.beak=damp(this.beak,striking?(dive?.068:.769):charge*(dive?.68:.48),16,dt);
    const flying=1-this.shore;
    this.phase+=dt*(5.14-2.7*this.tuck+1.9*charge);
    const beat=flying*(1-.97*this.tuck)*(1-.871*charge)*(1-.9*this.stroke);
    const f=Math.sin(this.phase),f2=Math.sin(this.phase-.881);
    const tuck=.825*this.tuck+.957*this.shore-.243*charge-.558*this.stroke;
    const lift=f*.706*beat+.066+.782*charge-.678*this.stroke-.093*this.tuck+.318*this.shore;
    const fold=f2*.791*beat-.275*charge+.326*this.stroke-.856*this.shore;
    for(const s of [-1,1]){
      const j=s>0?3:5;
      p.set(j,(.16*f2-.066)*beat-.387*this.stroke,tuck*s,lift*s);
      p.set(j+1,-.17*f*beat,s*tuck*.633,s*fold);
      p.set(s>0?9:10,.31+.078*f-.615*charge+.443*this.tuck-.296*this.shore);
    }
    const sp=Math.hypot(e.vel.x,e.vel.z)+.63;
    this.pitch=damp(this.pitch,clamp(-Math.atan2(e.vel.y,sp),-1.2,.8),8,dt);
    p.set(1,this.pitch*flying+charge*.183+.297*this.shore-.235*this.stroke,0,clamp(-this.turn*.286*flying,-.78,.78));
    p.set(7,.108-f*.122-.375*this.tuck+.28*this.shore,-.13*this.turn);
    p.off.y=-f*.123*beat+.089*charge-.04*this.shore;
    p.set(2,-.759*charge+.538*this.stroke-this.pitch*.63*flying-.13*this.shore,
      Math.sin(this.t*22)*.084*charge-.079*this.turn,.047*f);
    p.set(8,this.beak*(gust?1.32:1)+.018*Math.cos(this.t*3.51));
    if (e.state==='airborne') {
      // Lose the near wing, tuck on the way out, then throw both open
      // against the backward slide. Time the downstroke from the hit.
      const u=e.stateTime;
      const shock=smoothstep(0,.12,u)*(1-smoothstep(.22,.57,u));
      const brace=smoothstep(.21,.46,u)*(1-smoothstep(.48,.87,u));
      const drive=smoothstep(.44,.68,u)*(1-smoothstep(.69,1.08,u));
      const bank=shock*.82-brace*.27;
      p.add(1,-.62*shock+.19*brace-.25*drive,bank*.26,bank);
      p.add(2,.54*shock-.21*brace,0,-bank*.6);
      p.add(8,.52*shock+.25*drive);
      p.add(7,-.25*shock+.49*brace,.46*bank);
      for(const s of [-1,1]){
        const j=s>0?3:5;
        const reach=shock*(s>0?1.22:.72)-.29*brace;
        p.add(j,-.38*shock+.29*brace,reach*s,s*(.32*shock+.82*brace-.91*drive-.73*lift*(shock+brace+drive)));
        p.add(j+1,-.23*brace,.7*reach*s,s*(-.78*shock-.37*brace+.73*drive-.62*fold*(shock+brace+drive)));
        p.add(s>0?9:10,-.73*shock-.34*brace+.39*drive);
      }
    } else if(e.state==='stagger'||e.state==='dying') {
      const drop=e.state==='dying';
      const u=clamp(e.stateTime/Math.max(.18,e.stateDur),0,1);
      const slump=drop?smoothstep(0,.84,u):Math.sin(u*Math.PI);
      p.add(1,.44*slump,0,drop?1.47*slump:.29*Math.sin(u*Math.PI*2)*slump);
    }
  }
}
