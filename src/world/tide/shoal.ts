import {
  CatmullRomCurve3, DoubleSide, DynamicDrawUsage, InstancedMesh, Object3D,
  type Scene, Vector3,
} from 'three';
import { makePropMaterial } from '../../render/materials';
import { smoothstep } from '../../util/noise';
import { V } from '../kitewick/craft';
import { weaveCarp } from './carp';
import type { Procession } from './procession';

function road(loop:boolean,waypoints:[number,number,number][]) {
  return new CatmullRomCurve3(waypoints.map(([x,y,z])=>V(x,y,z)),loop,'catmullrom',.466);
}

// Each point is two seconds farther along the parade. They take a
// different line from the rider, crossing over the road three times.
const wake=road(false,[
  [-195,241,-53],[-183,273,-24],[-160,282,6],[-135,276,29],
  [-108,268,44],[-88,270,62],[-100,281,95],[-134,281,119],
  [-118,269,145],[-83,263,151],[-55,257,136],[-41,256,115],
  [-67,259,107],[-96,262,117],[-102,267,142],[-78,276,164],
  [-44,265,181],[-21,234,164],[-52,217,118],
]);
const rounds=[
  road(true,[
    [-68,284,-36],[-128,304,-52],[-193,291,-10],[-156,290,73],
    [-72,283,87],[-37,283,45],
  ]),
  road(true,[
    [-110,269,105],[-41,271,121],[-40,277,163],[-122,269,197],
    [-181,266,181],[-208,278,131],[-176,284,85],
  ]),
  road(true,[
    [21,332,112],[106,314,99],[161,295,33],[124,303,-34],
    [42,304,-48],[-28,328,58],
  ]),
];

// Matched cloth and wave on three sizes of frame. Only the largest
// floats carry every reed. Render the whole parade in two draws.
function weave(scene:Scene,close:boolean) {
  const carp=new InstancedMesh(weaveCarp(close),makePropMaterial({
    side:DoubleSide,nearFade:true,carp:true,
  }),close?3:22);
  carp.frustumCulled=false;
  carp.name=close?'Festival • river kings':'Festival • paper shoal';
  carp.instanceMatrix.setUsage(DynamicDrawUsage);
  carp.count=0;
  carp.visible=false;
  scene.add(carp);
  return carp;
}

export class Shoal {
  private hero?:InstancedMesh;
  private fry?:InstancedMesh;
  private readonly body=new Object3D();
  private readonly ahead=new Vector3();
  private readonly along=new Vector3();
  private readonly eye=new Vector3();
  private pass=-1;
  private last=-1;
  private time=0;
  constructor(private scene:Scene){}
  reset(){
    this.pass=this.last=-1;
  }
  private ink(curve:CatmullRomCurve3,t:number,scale:number,x=0,y=0) {
    if(scale<.034 || t<0 || t>1)return;
    const {body,ahead,along}=this;
    const p=curve.getPoint(t,body.position);
    if(p.distanceToSquared(this.eye)>430**2)return;
    const after=(dt:number)=>curve.closed?(t+dt)%1:Math.min(1,t+dt);
    curve.getPoint(after(.001),along).sub(p).normalize();
    curve.getPoint(after(.024),ahead).sub(p).normalize();
    const turn=ahead.x*along.z-ahead.z*along.x;
    const beat=this.time*.763+scale*3.96;
    const pitch=-Math.asin(Math.min(.96,Math.max(-.96,along.y)))+.053*Math.cos(beat);
    const yaw=Math.atan2(along.x,along.z);
    const roll=turn*1.174+.146*Math.sin(beat);
    p.x+=Math.cos(yaw)*x;p.z-=Math.sin(yaw)*x;
    p.y+=y+Math.sin(beat)*.683;
    const d=this.eye.distanceToSquared(p);
    body.rotation.set(pitch,yaw,roll,'YXZ');
    body.scale.setScalar(scale*(1-smoothstep(345**2,430**2,d)));
    body.updateMatrix();
    const mesh=scale>1.4 && d<86**2 && this.hero!.count<3 ? this.hero! : this.fry!;
    if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,body.matrix);
  }
  render(eye:Vector3,time:number,shade:number,parade:Procession,dt:number) {
    if(shade<.001 && !parade.riding && this.pass<0){
      if(this.hero)this.hero.visible=this.fry!.visible=false;
      return;
    }
    const hero=this.hero??=weave(this.scene,true);
    const fry=this.fry??=weave(this.scene,false);
    hero.count=fry.count=0;
    this.eye.copy(eye);
    this.time=time;
    if(parade.riding && (this.last<0||parade.time<this.last))this.pass=0;
    this.last=parade.riding?parade.time:-1;
    // When the rider peels away the family finishes its run on its own.
    if(this.pass>=0){
      this.pass+=dt;
      const s=this.pass;
      const sail=(delay:number,k:number,side:number,height:number)=>{
        const t=(s-delay)/36;
        const show=smoothstep(0,.054,t)*(1-smoothstep(.896,1,t));
        this.ink(wake,t,k*show,side,height);
      };
      sail(0,1.644,0,0);
      sail(.68,.694,-7.13,2.97);
      sail(1.23,.817,8.17,1.36);
      sail(1.93,.573,1.89,5.61);
      sail(2.48,.516,8.82,3.27);
      if(this.pass>37.4)this.pass=-1;
    }
    if(shade>.03){
      for(let j=0;j<rounds.length;j++){
        const t=time/(51.67+j*12)+.169*j;
        const k=shade*(j===0?1.908:1.45);
        this.ink(rounds[j],t%1,k);
        this.ink(rounds[j],(t+.974)%1,k*.413,5.18,5.62);
        this.ink(rounds[j],(t+.952)%1,k*.521,-4.51,.98);
        this.ink(rounds[j],(t+.944)%1,k*.355,3.29,-2.73);
      }
    }
    for(const mesh of [hero,fry]){
      mesh.visible=mesh.count>0;
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true;
    }
  }
}
