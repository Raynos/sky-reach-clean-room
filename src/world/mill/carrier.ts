/** The freightway belongs to the open basket. A second, much lighter
 * rig flies the post. Seat, deck and skids share a transform with Dell. */
import { Group, Mesh, type Vector3 } from 'three';
import { Goat } from '../../entities/creatures';
import { LAYER_SHADOW } from '../../render/engine';
import { propMaterialDouble } from '../../render/materials';
import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import { clamp } from '../../util/noise';
import { P, PI, SIDES, TAU, V, beam, brass, hemp, redwood, stay } from '../kitewick/craft';
import { lantern, sack } from '../kitewick/fittings';
import type { RoadRide } from '../windRoads';
import { cream, gilt, honey, jade, millSeal, ochre, peacock, zinc } from './wheel';

const {sin,cos}=Math;
const golden:Paint={color:0xffaf2d,sss:.49,finish:16};
const scarlet:Paint={color:0xd44229,sss:.62,finish:16};
const linen:Paint={color:0xffeed2,sss:.63,finish:16};
const cool:Paint={color:0x298786,sss:.53,finish:16};
const willow:Paint={color:[0x9f5130,0xfece6a]};
const deck=.103;
const left=-.463;
const aft=.092;

/** Read this once for the hull and again for its passenger. */
export function carrierOffset(r:RoadRide):number{
  return .225+.068*sin(6.1*r.progress*TAU+r.serial*.41);
}
export function millerFeet(r:RoadRide,at:Vector3):number{
  const d=r.direction,yaw=Math.atan2(d.x,d.z);
  at.copy(r.pos);
  at.x+=left*cos(yaw)+aft*sin(yaw);
  at.z+=aft*cos(yaw)-left*sin(yaw);
  at.y+=deck+carrierOffset(r);
  return yaw;
}

function weave(b:MeshBuilder){
  b.cyl(.881,.733,.217,24,peacock,0,deck-.248);
  b.cyl(.87,.899,.057,24,cream,0,deck-.057);
  b.cyl(.541,.381,.19,12,zinc,0,deck-.397);
  b.cyl(.428,.387,.083,12,jade,0,deck-.439);
  for(let i=0;i<24;i++){
    b.push().rotateY(i*PI/12);
    b.pole(V(0,-.142,.703),V(0,.924,.993),i%3?.032:.042,6,i%3?willow:redwood);
    b.pop();
  }
  for(let i=0;i<10;i++){
    const h=.058+.086*i,r=.829+h*.177;
    const p=(j:number)=>V(sin(j*PI/12)*(r+((i+j)%2?.037:-.037)),h,cos(j*PI/12)*(r+((i+j)%2?.037:-.037)));
    for(let j=0;j<24;j++){
      // The latch side is cut low where the miller steps out.
      if(i>5&&j>=15&&j<=20)continue;
      b.pole(p(j),p(j+1),i===0||i===9?.062:.045,5,i===9||i===0?peacock:i%3?willow:ochre);
    }
  }
  for(const s of SIDES){
    b.push().translate(0,.459,.973*s).rotateY(s>0?0:PI);
    millSeal(b,.317,honey,true);b.pop();
    b.push().translate(.43*s,-.046,0);
    b.beam(V(0,0,-.557),V(0,-.303,-.678),.069,brass);
    b.beam(V(0,0,.557),V(0,-.303,.678),.069,brass);
    b.beam(V(0,-.301,-.821),V(0,-.301,.818),.117,zinc);
    b.beam(V(0,-.301,.818),V(0,-.166,.944),.117,brass);
    b.pop();
    for(const k of SIDES){
      const peg=V(s*.731,.852,k*.734);
      b.pole(V(.521*s,-.161,k*.521),peg,.063,7,zinc);
      b.pole(peg,V(s*1.32,2.427,k*.768),.049,6,hemp);
      b.pole(peg,V(s*.54,2.649,k*.969),.038,6,hemp);
      b.sphere(.101,7,4,brass,peg.x,peg.y,peg.z);
    }
  }
  b.push().translate(-.154,.138,-.57).rotateY(.221);
  sack(b,.861,P.ivory);b.pop();
  b.push().translate(.167,.174,-.701).rotateY(.791);
  sack(b,.732,P.sail);b.pop();
  b.pole(V(-.126,.183,-.721),V(-.143,2.831,-.823),.052,7,beam);
  b.pole(V(-.838,1.636,-.742),V(.756,1.636,-.742),.035,6,gilt);
  for(const s of SIDES){
    b.pole(V(.741*s,1.627,-.742),V(.778*s,1.314,-.742),.018,5,hemp);
    lantern(b,.778*s,1.171,-.742,.773,P.sail);
  }
}

function wing(b:MeshBuilder){
  // Stitched cells fill between ribs, with a scalloped trailing edge.
  const point=(u:number,t:number)=>V(u*(2.642-.292*t),
    2.882-.913*u*u+.144*cos(PI*(t-.398))+.059*sin(8*u*PI)**2-.078*t**4,
    1.118-t*2.284+.139*cos(PI*u)+.111*cos(PI*16*u)*t**4);
  for(let i=0;i<32;i++){
    const u=(i-16)/16,h=1/16,l=1/8;
    const outer=Math.min(i,31-i);
    const p=outer<2?cool:outer===2||outer===6?linen:outer<6?scarlet:outer>=14?cool:golden;
    for(let j=0;j<8;j++){
      const t=j/8;
      b.quad(point(u,t),point(u+h,t),point(u+h,t+l),point(u,t+l),j===1||j===6?linen:j===7?scarlet:p,true);
      if(i%4===0)b.pole(point(u,t),point(u,t+l),.031,5,cream);
    }
    b.pole(point(u,0),point(u+h,0),.047,6,ochre);
    b.pole(point(u,1),point(u+h,1),.029,5,redwood);
  }
  for(const s of SIDES){
    stay(b,point(s,.082),V(s*.774,.842,0),.149,.026,hemp,6);
    b.sphere(.09,6,5,jade,s*2.56,1.981,-.015);
    const end=point(.961*s,1);
    for(let i=0;i<7;i++){
      const p=(t:number,v:number)=>V(end.x+.087*s*sin(t*6),end.y+v-.19*t+.151*sin(t*7+s),end.z-1.8*t);
      b.quad(p(i/7,0),p(i/7,.134),p((i+1)/7,.134),p((i+1)/7,0),{...(i===5?linen:scarlet),sway:.109*i},true);
    }
  }
}

export function freightCut(){
  const b=new MeshBuilder();
  weave(b);wing(b);
  const hull=new Mesh(b.build(),propMaterialDouble());
  hull.layers.enable(LAYER_SHADOW);
  hull.name='Millstone • willow and saffron';
  return hull;
}

/** Small enough to ride up front, large enough to look back at Dell.
 * A mount has no enemy brain and never participates in targeting. */
export class Freight {
  readonly hull=new Group();
  private goat?:Goat;
  constructor(parent:Group,cut:Mesh){
    parent.add(this.hull);
    this.hull.add(cut.clone());
  }
  tick(clock:number,r:RoadRide,meters:number){
    if(meters>87){
      if(this.goat)this.goat.root.visible=false;
      return;
    }
    const goat=this.goat??=new Goat(true);
    if(!goat.root.parent){
      this.hull.add(goat.root);
      goat.root.scale.setScalar(.862);
      goat.root.position.set(.311,deck+.021,.32);
      goat.root.rotation.y=.198;
      goat.root.name='Millstone • golden kid';
    }
    goat.root.visible=true;
    goat.setDetail(meters);
    const t=clock+r.serial*.41;
    const neck=goat.rig.bone('neck');
    neck.rotation.y=.41*sin(1.99*t)-.79*Math.max(0,cos(.971*t-.5));
    neck.rotation.x=-.162+.069*sin(2*t);
    goat.rig.bone('head').rotation.set(.057*sin(t*2.45),-.094,-.097*cos(t*3.041));
    goat.rig.bone('chime').rotation.x=clamp(r.direction.y,-.44,.44)+.188*sin(4.5*t);
    goat.rig.bone('earL').rotation.z=.31*Math.max(0,cos(t*2.7))**21;
    goat.rig.bone('earR').rotation.z=-.37*Math.max(0,sin(t*2.4))**19;
    goat.rig.bone('tail').rotation.y=.562*sin(t*7);
    const blink=1-.933*Math.max(0,sin(t*1.94))**95;
    goat.rig.bone('eyeL').scale.y=goat.rig.bone('eyeR').scale.y=blink;
  }
}
