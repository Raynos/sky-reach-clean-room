/** A four-draw tube. The eyecup stays on Pim's right eye as his
 * head follows the ship. His left hand winds the large lens in. */
import { Group, Mesh, Quaternion } from 'three';
import type { Humanoid } from '../../entities/humanoid';
import { takeHold } from '../../entities/people/reach';
import { metal, leather } from '../../entities/people/shape';
import { MeshBuilder } from '../../util/meshBuilder';
import { damp } from '../../util/noise';
import { LAYER_SHADOW } from '../../render/engine';
import { propMaterialDouble } from '../../render/materials';
import { PI, TAU, V, ease } from '../kitewick/craft';

const dark=metal(0x50313c),bronze=metal(0xcd7635),gold=metal(0xffd080),sea=metal(0x0f5168);
const grip=leather(0x723e31);
const p=V(0,0,0),q=new Quaternion();
const axis=V(0,0,1);

function barrel(i:number){
  const b=new MeshBuilder();
  const r=.029+.009*i;
  const label=['Eyepiece','First draw','Twist lock','Objective'];
  b.push().rotateX(PI/2);
  b.cyl(r,r,.134,16,i>1?grip:bronze,0,0,0,true);
  for(const z of [0,.113]){
    b.cyl(r+.006,r+.007,.02,16,dark,0,z,0,true);
    b.cyl(r+.007,r+.008,.006,16,gold,0,z+.009,0,true);
  }
  if(i===0){
    b.cyl(.038,.041,.015,12,dark,0,-.006,0);
    b.cyl(.026,.026,.003,16,sea,0,-.009,0);
  }
  if(i===2){
    for(let j=0;j<12;j++)b.push().rotateY(j*TAU/12).box(.008,j%3?.022:.042,.004,gold,0,.044,r).pop();
  }
  if(i===3){
    b.cyl(r+.002,r+.002,.016,16,bronze,0,.056,0);
    b.cyl(r+.008,r+.009,.023,16,bronze,0,.122,0);
    b.cyl(.053,.053,.003,18,sea,0,.145,0);
    b.cyl(.042,.042,.002,18,{color:0x309ca9,finish:23},0,.148,0);
    b.blob(.018,.005,.008,0,{color:0xc9ffdc,emissive:.852},-.022,.15,-.012);
    for(let j=0;j<10;j++)b.push().rotateY(j*TAU/10).blob(.004,.004,.004,0,gold,0,.064,r+.002).pop();
  }
  b.pop();
  const m=new Mesh(b.build(),propMaterialDouble());
  m.name='Pim • '+label[i];
  m.layers.enable(LAYER_SHADOW);
  return m;
}

export class Spyglass {
  private lift=0;
  private carry=0;
  private glass=new Group();
  private draws=[0,1,2,3].map(barrel);
  constructor(private man:Humanoid){
    this.glass.add(...this.draws);
    this.glass.name='Pim • spyglass';
    this.man.rig.bone('chest').add(this.glass);
    this.pose(0,-1);
  }
  pose(dt:number,age:number){
    const r=this.man.rig;
    const head=r.bone('head');
    const weight=this.lift=damp(this.lift,age<0?0:1-ease(.96,1.773,age),11,dt);
    const carry=this.carry=damp(this.carry,age<0?0:1,12,dt);
    const near=age<0?0:1-ease(1.623,2.021,age);
    const extension=carry*near;
    const tube=this.glass;
    // The head is a child of the chest. By working in the same
    // frame the whole contraption moves with the breathing pose.
    p.set(-.041,.141,.145).applyQuaternion(head.quaternion).add(head.position);
    tube.position.set(-.126,-.125,.139+.071*carry).lerp(p,weight);
    tube.position.z+=.159*Math.sin(PI*weight);
    tube.rotation.set(-.414-.219*carry,1.497-.494*carry,0,'YXZ');
    tube.quaternion.slerp(head.quaternion,weight);
    for(let j=0;j<4;j++){
      const part=this.draws[j];
      part.position.z=j*(.047+.069*extension);
      part.quaternion.setFromAxisAngle(axis,j*.72*extension);
    }
    if(carry<.001)return;
    p.set(-.019,-.019,.058);
    takeHold(r,false,tube.localToWorld(p),carry);
    p.set(.012,-.036,.021);
    takeHold(r,true,this.draws[3].localToWorld(p),carry);
  }
}

/** Brisa snatches the edge of the goggles on her flying cap. */
export function catchHat(man:Humanoid,t:number){
  const raise=ease(.176,.736,t)*(1-ease(1.47,2.376,t));
  if(raise<=0)return;
  const rig=man.rig;
  const head=rig.bone('head');
  const hold=ease(.61,.78,t)*(1-ease(1.491,1.784,t));
  head.quaternion.multiply(q.setFromAxisAngle(axis,-.227*raise+.162*hold));
  p.set(.146+.121*(1-hold),.233,.051+.056*(1-hold));
  takeHold(rig,true,head.localToWorld(p),raise);
}
