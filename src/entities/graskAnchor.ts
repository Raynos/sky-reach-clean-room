/** A single chain runs from Grask's right glove to the real moving
 * hold ring. Links alternate planes along the loaded curve. */
import { DynamicDrawUsage, Group, InstancedMesh, Mesh, Object3D, Quaternion, type Scene, Sphere } from 'three';
import { audio } from '../core/audio';
import { COL, type Fx } from '../fx/fx';
import type { Enemy } from '../game/contracts';
import { LAYER_SHADOW } from '../render/engine';
import { makePropMaterial } from '../render/materials';
import { MeshBuilder } from '../util/meshBuilder';
import { clamp, smoothstep } from '../util/noise';
import type { Humanoid } from './humanoid';
import { palm, takeHold } from './people/reach';
import { cloth, curve, ellipse, metal, sweep, v } from './people/shape';

const {sin,cos,PI}=Math;
const sides=[-1,1];
const up=v(0,1,0),pitch=v(1),roll=v(0,0,1);
const rootPoint=v(),q=new Quaternion(),dir=v(),eye=v(),glove=v(),tangent=v(),part=new Object3D();
const gripTurn=new Quaternion();
const iron=metal(0x313349),glint=metal(0xc4c1b9),gilt=metal(0xe4943a),coal=metal(0x643536);
const scarlet=cloth(0xad2424);
const mark={color:0xff7922,kind:4,emissive:1.28} as const;
const tip=.931,heel=-.182,maxLinks=126;

function forge(){
  const b=new MeshBuilder();
  b.cyl(.057,.035,1.061,10,iron,0,-.123,0);
  b.torus(.065,.018,7,16,gilt,0,heel,0);
  b.torus(.05,.01,6,15,iron,0,heel,0);
  for(let j=0;j<11;j++){
    const y=-.114+.024*j;
    b.cyl(.033,.035,.023,9,j%2?scarlet:coal,0,y,0);
  }
  for(const y of [-.137,.155,.34,.642,.72,.873]){
    b.cyl(.061,.065,.026,10,gilt,0,y,0);
    b.cyl(.058,.057,.021,10,coal,0,y-.022,0);
  }
  // An iron stock with the V of the Gull stamped into both flukes.
  b.pole(v(-.249,.267,0),v(.249,.267,0),.036,9,iron);
  for(const s of sides){
    b.pole(v(.226*s,.267,0),v(.253*s,.267,0),.05,9,gilt);
    ellipse(b,s*.216,.267,0,.036,.048,.049,coal,10,6);
    const points=curve(v(0,.867),v(.356*s,.896),v(.414*s,.446),11);
    sweep(b,points,t=>({w:.081+.024*sin(PI*t),d:.062-.021*t}),iron,10,roll);
    for(const f of sides){
      const rim=curve(v(0,.896,.072*f),v(.37*s,.937,.084*f),v(.414*s,.446,.052*f),11);
      sweep(b,rim,.014,gilt,6);
      for(const j of [3,5,7,9]){
        const p=points[j];
        ellipse(b,p.x,p.y,p.z+(.083+.02*sin(j*.3))*f,.013,.014,.014,gilt,7,4);
      }
    }
    // Knife-edged shoulders on either side of the hook.
    const point=v(s*.338,.37),heel=v(s*.392,.679);
    const edge=v(s*.536,.621),inside=v(s*.294,.558);
    for(const f of sides){
      const ridge=v(.411*s,.553,.102*f);
      for(const [a,z] of [[point,edge],[edge,heel],[heel,inside],[inside,point]]){
        b.tri(a,z,ridge,a===point||z===point?glint:iron,true);
        b.pole(a,z,.012,6,gilt);
      }
      const gem=v(ridge.x,ridge.y,ridge.z+.003*f);
      ellipse(b,gem.x,gem.y,gem.z,.029,.039,.012,mark,8,5);
    }
    for(let j=0;j<3;j++){
      b.push().translate(s*(.123+.032*j),.835-.061*j,0).rotateZ(-s*.64);
      b.box(.047,.137,.075,coal);b.box(.027,.126,.083,gilt);
      b.pop();
    }
  }
  b.torus(.121,.033,8,25,gilt,0,.861,0);
  ellipse(b,0,.859,0,.118,.118,.092,coal,18,9);
  for(const s of sides){
    b.push().translate(0,.859,s*.086).rotateZ(PI*.25);
    b.box(.126,.126,.018,gilt);
    b.box(.087,.087,.022,scarlet);
    b.box(.053,.053,.028,mark);
    b.pop();
  }
  return b.build();
}

function links(){
  const b=new MeshBuilder();
  b.push().scale(.69,1.093,1);
  b.torus(.062,.017,6,14,metal(0x947967));
  b.pop();
  for(const s of sides)b.pole(v(s*.043,-.013),v(s*.043,.013),.014,6,gilt);
  return b.build();
}

export class GraskAnchor{
  readonly hand:Mesh;
  readonly chain:InstancedMesh;
  readonly thrown:Mesh;
  private ring?:Object3D;
  private caught=false;
  private readonly pin=v();
  private readonly weight=makePropMaterial();
  private readonly ironwork=forge();

  constructor(private root:Group,private h:Humanoid,private scene:Scene,private fx:Fx){
    this.hand=new Mesh(this.ironwork,this.weight);
    this.hand.name='Ironlung • cast iron';
    this.hand.layers.enable(LAYER_SHADOW);
    this.thrown=new Mesh(this.ironwork,this.weight);
    this.thrown.layers.enable(LAYER_SHADOW);
    this.thrown.name='Ironlung • crown';
    this.chain=new InstancedMesh(links(),this.weight,maxLinks);
    this.chain.name='Ironlung • chain';
    this.chain.instanceMatrix.setUsage(DynamicDrawUsage);
    this.chain.boundingSphere=new Sphere(v(),22);
    this.thrown.visible=this.chain.visible=false;
    this.root.add(this.thrown,this.chain);
  }

  /** Shorten the legs, keep the soles planted. Pull the shoulder
   * after the wrist for two attempts to work the hook free. */
  private brace(t:number,weight:number){
    const m=this.h,r=m.rig;
    const fold=smoothstep(.01,.21,t)*weight;
    const fight=sin(t*4.15)*.5+.5;
    const jolt=sin(24*t)*Math.exp(-5*t);
    const w=(.85+.10*fight+.21*jolt)*fold;
    r.bone('spine').quaternion.multiply(q.setFromAxisAngle(pitch,w*.438));
    r.bone('chest').quaternion.multiply(q.setFromAxisAngle(up,w*.315));
    r.bone('head').quaternion.multiply(q.setFromAxisAngle(pitch,.36*w));
    r.bone('head').quaternion.multiply(q.setFromAxisAngle(roll,.167*sin(4.15*t)*weight));
    const bend=.48*w;
    r.bone('hips').position.y-=.804*(1-cos(bend));
    for(const side of ['L','R']){
      r.bone('leg'+side).quaternion.multiply(q.setFromAxisAngle(pitch,-bend));
      r.bone('shin'+side).quaternion.multiply(q.setFromAxisAngle(pitch,bend*2));
      r.bone('foot'+side).quaternion.multiply(q.setFromAxisAngle(pitch,-bend));
    }
    const pull=.108*fight+.077*jolt;
    this.root.localToWorld(rootPoint.set(-.296,1.194-.22*w+.062*fight,.317+pull));
    takeHold(r,false,rootPoint,weight);
    this.root.localToWorld(rootPoint.set(.322,1.023-.183*w,.526-.063*pull));
    takeHold(r,true,rootPoint,w);
  }

  update(e:Pick<Enemy,'alive'|'attackId'|'fx'|'stateDur'|'stateTime'|'pos'|'yaw'>,dt:number){
    const caught=!!e.fx.anchorCaught&&e.alive&&e.attackId==='gull_louvers';
    const reach=e.fx.reach||0;
    const out=e.alive&&(caught||reach>.01);
    this.hand.visible=!out;
    this.thrown.visible=this.chain.visible=out;
    if(!out){this.caught=false;return;}
    const t=e.stateTime;
    const returning=1-smoothstep(0,caught?.37:1.74,caught?e.stateDur-t:reach);
    if(caught){
      this.ring??=this.scene.getObjectByName('Hold • hauling ring');
      if(this.ring)this.ring.localToWorld(this.pin.set(0,.548,0));
      else this.pin.set(e.fx.anchorX,e.fx.anchorY+.47,e.fx.anchorZ);
      if(!Number.isFinite(this.pin.x))this.pin.copy(e.pos).addScaledVector(dir.set(sin(e.yaw),0,cos(e.yaw)),reach);
      if(!this.caught){
        this.fx.burst(this.pin,38,COL.warm,4.41,.062,.443,8.32);
        this.fx.ring(this.pin,.303,1.668,.456,COL.warm,.287);
        audio.play('chain_break',{pos:this.pin,pitch:.712,volume:.95});
      }
      if(dt>0)this.brace(t,1-returning);
    }else{
      const arc=clamp(t/Math.max(.01,e.stateDur),0,1);
      this.pin.set(e.pos.x+sin(e.yaw)*reach,e.pos.y+1.307+.318*cos(2*PI*arc),e.pos.z+cos(e.yaw)*reach);
    }
    this.caught=caught;
    this.root.worldToLocal(this.pin);
    this.h.rig.bone('handR').localToWorld(glove.copy(palm));
    this.root.worldToLocal(glove);
    const along=dir.subVectors(this.pin,glove).length();
    dir.normalize();
    const amount=caught?.391+.152*sin(t*6.84)*Math.exp(-1.3*t):.266;
    // Twist the stock slightly out of the direct eye line. Its tip
    // stays on the ring as Grask tugs and the hold rolls under him.
    const swing=caught?amount:-.217;
    const cross=dir.x*cos(swing)-dir.z*sin(swing);
    dir.z=dir.z*cos(swing)+dir.x*sin(swing);dir.x=cross;
    const tx=this.thrown;
    tx.quaternion.setFromUnitVectors(up,dir);
    tx.quaternion.multiply(q.setFromAxisAngle(up,caught?1.765+.12*sin(t*5.26):t*9.19));
    tx.position.copy(this.pin).addScaledVector(dir,-tip);
    if(returning>0){
      this.root.getWorldQuaternion(q).invert();
      q.multiply(this.hand.getWorldQuaternion(gripTurn));
      tx.quaternion.slerp(q,returning);
      this.hand.getWorldPosition(rootPoint);
      tx.position.lerp(this.root.worldToLocal(rootPoint),returning);
      tx.position.y+=.67*sin(PI*returning);
    }
    eye.set(0,heel,0).applyQuaternion(tx.quaternion).add(tx.position);
    // Deep at full cast. Almost straight and ringing at the catch.
    const len=glove.distanceTo(eye);
    const count=Math.min(maxLinks,Math.max(1,Math.ceil(len/.121)));
    const d=len/count;
    const sag=caught?Math.min(.041,.025*len):Math.min(.472,.117*along);
    const shake=caught?.061*Math.exp(-1.88*t):0;
    for(let j=0;j<count;j++){
      const f=(j+.5)/count,free=4*f*(1-f);
      const a=15.64*f-31.48*t;
      part.position.lerpVectors(glove,eye,f);
      part.position.y-=sag*free;
      part.position.x+=shake*free*sin(a);
      tangent.subVectors(eye,glove);
      tangent.y-=4*sag*(1-2*f);
      tangent.x+=shake*(4*(1-2*f)*sin(a)+15.64*free*cos(a));
      part.quaternion.setFromUnitVectors(up,tangent.normalize());
      part.quaternion.multiply(q.setFromAxisAngle(up,PI*.5*(j%2)+.38));
      part.scale.set(1,Math.max(.62,d/.115),1);
      part.updateMatrix();
      this.chain.setMatrixAt(j,part.matrix);
    }
    this.chain.count=count;
    this.chain.instanceMatrix.needsUpdate=true;
  }

  dispose(){
    this.chain.geometry.dispose();
    this.chain.dispose();
    this.ironwork.dispose();
    this.weight.dispose();
  }
}
