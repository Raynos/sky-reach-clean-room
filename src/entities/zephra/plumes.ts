/** The storm dragon has a coat of dark enamel on the weather side and
 * chalky nacre below. A narrow luminous thread follows the wind over each
 * spine, like the one that joins the Warden to the first village kite. */
import type { Vector3 } from 'three';
import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { arc, curve, mix, patch, sweep, v } from '../people/shape';

export const S = [-1,1] as const;
export const pearl=0xffebc9, foam=0xc6ffed, frost=0x83f3f6, teal=0x1fadb2, blue=0x255291,
  dusk=0x283069, ink=0x161e41, gold=0xffbe63, rose=0xc275ac;
export const scale=(color:number,emissive=.015):Paint=>({color,finish:28,sss:.44,emissive});
export const vane=(color:number):Paint=>({color,sss:.73,finish:25,emissive:.035});
export const spark:Paint={color:0x83ffff,kind:KIND.glow,emissive:.68,sss:.86};
const {sin,cos,PI}=Math;

export type QuillStyle = {
  width:number;
  base?:number;
  tip?:number;
  /** A guide across the barbs, in bind space. */
  span?:Vector3;
  goldVein?:boolean;
  open?:boolean;
  bones?: (t:number)=>number;
  steps?:number;
};

/** A shaped pennon with a conducting spine and a divided edge. */
export function quill(b:MeshBuilder,a:Vector3,knee:Vector3,d:Vector3,style:QuillStyle){
  const {base=blue,tip=frost,width,span=v(0,1,0),goldVein=false,steps=11,open=false}=style;
  const path=curve(a,knee,d,steps);
  const normals:Vector3[]=[],along:Vector3[]=[],across:Vector3[]=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps;
    const dir=path[Math.min(steps,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize();
    const guide=i?across[i-1]:span;
    const n=v().crossVectors(dir,guide);
    if(n.lengthSq()<.001)n.crossVectors(dir,v(.26,0,1));
    n.normalize();
    const x=v().crossVectors(n,dir).normalize();
    normals.push(n);along.push(dir);across.push(x);
    path[i].addScaledVector(n,.007*width*sin(t*PI));
  }
  patch(b,6,steps,vane(base),(i,j,u,t)=>{
    const r=width*Math.pow(Math.max(.001,sin(PI*(.12+.88*t))),.72)*(1.28-.53*t);
    const s=u*2-1,w=Math.abs(s),ridge=(1-w)**2*.27;
    const trim=open&&j>2&&j<steps&&j%4===(s<0?1:3)&&w>.92?.51:1;
    const p=path[j].clone().addScaledVector(across[j],r*s*trim*(s>0?1:.69))
      .addScaledVector(along[j],r*(w*.64+.108*s))
      .addScaledVector(normals[j],r*(ridge+.29*s*(t-.26)+.061*sin(30*t)*w));
    const c=mix(base,tip,Math.min(1,t**1.23+.27*w+.11*(j%2)));
    const piping=goldVein?gold:foam;
    return {p,color:i===3?mix(c,piping,.43):i===6?mix(c,piping,.55):c,ao:.64+.36*Math.max(w,t),bone:style.bones?.(t)};
  });
  if(width>.22){
    const spine=path.map((p,j)=>p.clone().addScaledVector(normals[j],width*.24*sin(.32+2.79*j/steps)));
    sweep(b,spine,t=>({w:width*(.083-.075*t),d:width*(.048-.042*t),bone:style.bones?.(t)}),
      goldVein?scale(gold,.135):scale(foam,.091),5);
  }
}

/** An articulated spine web with the vanes growing through the outer edge.
 * The web curves away from each rib on both sides like a scallop shell. */
export function membrane(b:MeshBuilder,ribs:[Vector3,Vector3,Vector3][],base:number,tip:number,flip:boolean){
  const points=ribs.length-1;
  patch(b,points*5,14,vane(base),(_i,_j,u,t)=>{
    const strand=u*points,j=Math.min(points-1,Math.floor(strand)),f=strand-j;
    const web=sin(f*PI),s=t*(1-.081*web*t**3);
    const left=ribs[j],right=ribs[j+1];
    const p=arc(left[0],left[1],left[2],s).lerp(arc(right[0],right[1],right[2],s),f);
    p.y+=.237*web*sin(s*PI)*(1-u*.44);
    const stripe=cos(24*u+4.6*t+sin(6*t));
    const q=t+.135*stripe*(1-t)+.078*web;
    const c=mix(base,tip,Math.max(.02,q*q));
    return {p,color:t===1?pearl:t>.9?mix(c,blue,.42):c,ao:.5+.32*t+.18*web};
  },false,flip);
  for(const [i,r] of ribs.entries())sweep(b,curve(...r,13),
    t=>({w:(.14-.017*i)*(1-t**1.36)+.019,d:.054*(1-t)+.01,color:mix(i?blue:gold,foam,t)}),scale(foam),7);
}

