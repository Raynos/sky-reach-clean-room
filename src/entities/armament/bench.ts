/**
 * The armourers work in metres, forward along +Z. From the Warden's
 * point of view her left is +X. All the dimensions here and in the
 * other armament files describe the artwork, never the hit volumes.
 */
import { DoubleSide, Group, Mesh, type Vector3 } from 'three';
import type { Outfit } from '../../game/data/journey';
import { makePropMaterial } from '../../render/materials';
import { MeshBuilder, KIND, type Paint } from '../../util/meshBuilder';
import { cloth, ellipse, leather, metal, patch, sweep, v } from '../people/shape';

export type Kit=Outfit|'display'|undefined;
export interface RangedPose {
  dt:number; time:number; stroke:number; pressure:number; kick:number;
  cooldown:number; ammo:number; reload:number;
}
export interface RangedModel {
  root:Group;
  kind:'crossbow'|'hawk'|'flintlock';
  /** Height of the clear line from the eye to the reticle. */
  sight:number;
  muzzle:Vector3;
  drive(s:RangedPose):void;
}

export const {PI,sin,cos}=Math;
export const tau=PI*2;
export const list=<T>(n:number,f:(t:number,i:number)=>T)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
export const brass=metal(0xd59043),edge=metal(0xffda88),copper=metal(0xa55931),black=metal(0x2a2230);
export const splice=cloth(0xffc47a);
export const shine=(color:number,emissive=1):Paint=>({color,emissive,kind:KIND.glow});
export const timber=(color:number):Paint=>({color,grain:'z'});

/** Each part belongs to the item and dies with it on a swap. */
export function part(parent:Group,b:MeshBuilder,name:string,kit:Kit){
  const m=new Mesh(b.build(),makePropMaterial({side:DoubleSide,heldTool:kit!==undefined&&kit!=='display'}));
  m.name=name;
  m.frustumCulled=false;
  parent.add(m);
  return m;
}

/** Tapered battens cut from the same billet. Section order is
 * distance forward, half-width, centre height, half-height. */
export type Cut=[number,number,number,number,number?];
export function batten(b:MeshBuilder,rows:Cut[],paint:Paint,x=0){
  const bevel=(f:number)=>Math.sign(f)*Math.pow(Math.abs(f),.41);
  patch(b,16,rows.length-1,paint,(_i,j,u)=>{
    const [z,w,y,h,ao]=rows[j],a=u*tau;
    return {p:v(x+w*bevel(cos(a)),y+h*bevel(sin(a)),z),ao};
  },true);
}

/** A turned fitting with a dark crease at the joint and a bright lip. */
export function ferrule(b:MeshBuilder,x:number,y:number,z:number,r:number,width:number,paint=brass,n=18){
  b.push().translate(x,y,z).rotateX(PI/2);
  b.cyl(r*.93,r*.96,width+.003,n,black,0,-width*.5-.0015);
  b.cyl(r,r,width*.91,n,paint,0,-width*.455);
  b.cyl(r,r*.88,.002,n,edge,0,-width*.455-.002);
  b.cyl(r*.89,r,.002,n,copper,0,width*.455);
  b.pop();
}
export function rivet(b:MeshBuilder,x:number,y:number,z:number,r:number,cut=.4,paint=edge){
  b.push().translate(x,y,z).rotateX(PI/2);
  b.cyl(r*.89,r,.00135,12,paint,0,-.00068).pop();
  ellipse(b,x,y,z,r,r,.00194,paint,10,5);
  b.push().translate(x,y,z).rotateZ(cut).box(r*1.18,r*.21,.00055,black,0,0,-.00188).pop();
}

/** The brass rings never close over the horizon. Low ears catch the
 * highlight below the target, with an ivory bead just under the pip. */
export function peep(b:MeshBuilder,y:number,z:number,r:number,paint:Paint,enamel:Paint,top=false){
  const gap=top?.42:.88;
  const ring=(rr:number,d:number,h:number,mat:Paint)=>{
    const path=list(42,t=>v(rr*sin(gap+t*(tau-2*gap)),y+rr*cos(gap+t*(tau-2*gap)),z+d));
    sweep(b,path,h,mat,9,v(0,0,1));
  };
  ring(r,.001,.00381,black);
  ring(r,-.001,.00291,paint);
  ring(r-.00256,-.0015,.00091,edge);
  for(const side of [-1,1]){
    const x=side*r*sin(gap),yy=y+r*cos(gap);
    ellipse(b,x,yy,z,.0047,.0047,.0054,paint);
    ellipse(b,x,yy,z-.0035,.0027,.0027,.0026,enamel);
    for(let i=0;i<5;i++){
      const a=side*(PI*.5+.258*i);
      b.push().translate(0,y,z).rotateZ(-a).box(i?.00101:.0018,i?.00336:.0063,.0018,i?edge:enamel,0,r-.00086,-.00379).pop();
    }
  }
}

export function grip(b:MeshBuilder,z:number,guard:Paint,low=-.174,angle=.33){
  b.push().translate(0,-.033,z).rotateX(angle);
  b.scale(.885,1,1);
  b.cyl(.026,.032,-low-.029,14,leather(0x51272b),0,low+.03);
  for(let i=0;i<6;i++){
    b.push().translate(0,(low+.039)*(i+1)/6,0).rotateZ(.182);
    b.cyl(.026+.001*i,.028+.001*i,-(low+.039)/6*.87,14,leather(i%2?0x67392b:0x80412d)).pop();
  }
  b.cyl(.031,.035,.012,16,guard,0,low+.03,0);
  b.pop();
  // Curved, pierced trigger guard.
  const at=v(0,-.026,z+.085);
  sweep(b,[at,v(0,-.059,z+.079),v(0,-.078,z+.059),v(0,-.078,z+.023),v(0,-.066,z)],
    ()=>({w:.0066,d:.0024}),guard,8);
  sweep(b,[v(0,-.03,z+.045),v(0,-.052,z+.033),v(0,-.068,z+.047)],.0036,brass,8);
}
