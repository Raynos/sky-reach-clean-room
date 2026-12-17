/** Fitted surfaces in bind space. Smooth seams have one vertex between faces.
 * Hard edges on leather and armour are made by adding a second contour. */
import { Matrix4, Vector3 } from 'three';
import { hexRgb, KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { clamp } from '../../util/noise';

export const TAU=Math.PI*2;
export const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
export const CLOTH=16, SKIN=17, HAIR=18, EYE=19, HIDE=20, LIP=21, CORNEA=22, LENS=23;
/** On a moving bolt the frame already comes from the bones. Reuse
 * sway and translucence for the two coordinates of the pattern. */
export const SCARF=29, MANTLE=30, QUILT=31;
export const metal=(color:number):Paint=>({color,kind:KIND.metal});
export const cloth=(color:number,sss=.12):Paint=>({color,finish:CLOTH,sss});
export const leather=(color:number):Paint=>({color,finish:HIDE});
export const skin=(color:number):Paint=>({color,finish:SKIN,sss:.18});
export const tint=(c:number,k:number)=> (Math.min(255,((c>>16)&255)*k)<<16) | (Math.min(255,((c>>8)&255)*k)<<8) | Math.min(255,(c&255)*k);
export function mix(a:number,b:number,t:number){
  t=clamp(t,0,1);
  const r=((a>>16)&255)*(1-t)+((b>>16)&255)*t;
  const g=((a>>8)&255)*(1-t)+((b>>8)&255)*t;
  const blue=(a&255)*(1-t)+(b&255)*t;
  return (Math.round(r)<<16)|(Math.round(g)<<8)|Math.round(blue);
}

export type BoneSetter=(name:string)=>number;
export type Spot={p:Vector3; color?:number; ao?:number; bone?:number};
type Ink=Paint&{color:number};
const identity=new Matrix4();
const X = new Vector3(), Y=new Vector3(), N=new Vector3();
/** A contour grid, wound along U then V. No duplicated seam vertices. */
export function patch(b:MeshBuilder, width:number,height:number, paint:Paint,
 sample:(i:number,j:number,u:number,t:number)=>Spot,loop=false,reverse=false){
  const w=loop?width:width+1;
  const points:Spot[]=[];
  const bone=b.bone;
  const printed=paint.finish!==undefined && paint.finish>=SCARF && paint.finish<=QUILT;
  for(let j=0;j<=height;j++)for(let i=0;i<w;i++)points.push(sample(i,j,i/width,j/height));
  // Raw vertices bypass MeshBuilder.add. Apply the same local transform
  // as the surrounding hardware before deriving the surface normals.
  if(!b.m.equals(identity)){
    for(const point of points)point.p=point.p.clone().applyMatrix4(b.m);
    if(b.m.determinant()<0)reverse=!reverse;
  }
  const base=b.vertexCount;
  const color=paint.color as number;
  const rgb=hexRgb(color);
  for(let j=0;j<=height;j++)for(let i=0;i<w;i++){
    const q=j*w+i, a=points[q];
    const left=loop?(i+w-1)%w:Math.max(0,i-1),right=loop?(i+1)%w:Math.min(w-1,i+1);
    X.subVectors(points[j*w+right].p,points[j*w+left].p);
    Y.subVectors(points[Math.min(height,j+1)*w+i].p,points[Math.max(0,j-1)*w+i].p);
    N.crossVectors(X,Y);
    if(N.lengthSq()<1e-23) N.set(0,j===0?-1:1,0);
    N.normalize();
    if(reverse) N.negate();
    const c=a.color===undefined?rgb:hexRgb(a.color);
    b.bone=a.bone??bone;
    b.rawVertex(a.p.x,a.p.y,a.p.z,N.x,N.y,N.z,c[0],c[1],c[2],a.ao??(typeof paint.ao==='number'?paint.ao:1),
      paint.kind??KIND.plain,printed?i/width:paint.sway??0,paint.emissive??0,printed?j/height:paint.sss??0,paint.grain,paint.finish);
    if(j===height || i>=width)continue;
    const a0=base+q,a1=base+j*w+right;
    if(reverse){b.rawTri(a0,a0+w,a1);b.rawTri(a1,a0+w,a1+w)}
    else{b.rawTri(a0,a1,a0+w);b.rawTri(a1,a1+w,a0+w)}
  }
  b.bone=bone;
}

/** y, width, depth, lateral centre, forward centre, cloth compression, shade. */
export type Section=[number,number,number,number?,number?,number?,number?];
export function loft(b:MeshBuilder,rows:Section[],width:number,paint:Paint,
  fit?:(point:Vector3,angle:number,t:number,row:number)=>Partial<Spot>|void){
  patch(b,width,rows.length-1,paint,(_i,j,u,t)=>{
    const [y,xr,zr,x=0,z=0,pressure=0,ao=1]=rows[j];
    const a=TAU*u;
    const cut=pressure*(Math.cos(a*6.0+y*9.2)+.44*Math.sin(a*9.0-4*y)+.24*Math.cos(a*3.0+y*19));
    const p=v(x+(xr+cut)*Math.sin(a),y,z+(zr+cut)*Math.cos(a));
    return {p,ao,...fit?.(p,a,t,j)};
  },true);
}

export function ellipse(b:MeshBuilder,x:number,y:number,z:number,rx:number,ry:number,rz:number,paint:Paint,seg=12,rings=7){
  b.push().translate(x,y,z).scale(rx,ry,rz).sphere(1,seg,rings,paint).pop();
}
export function arc(a:Vector3,b:Vector3,c:Vector3,t:number,out=v()):Vector3 {
  return out.copy(a).multiplyScalar((1-t)*(1-t)).addScaledVector(b,2*t*(1-t)).addScaledVector(c,t*t);
}
export const curve=(start:Vector3,mid:Vector3,end:Vector3,count=8)=>Array.from({length:count+1},(_,i)=>arc(start,mid,end,i/count));

export interface PathWidth {w:number;d?:number;color?:number;ao?:number;bone?:number;twist?:number}
export type Radius=number|((t:number,j:number)=>PathWidth);
/** Transport a section down a curved path. The same surface makes a thin
 * eyelash, a shaped lock of hair, the arch of a boot and a folded strap. */
export function sweep(b:MeshBuilder,path:Vector3[],radius:Radius,paint:Paint,segs=6,guide=new Vector3(1,0,0)){
  const axes:{x:Vector3;y:Vector3;sz:PathWidth}[]=[];
  const forward=v(),side=guide.clone(),up=v();
  for(let i=0;i<path.length;i++){
    forward.subVectors(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]).normalize();
    if(Math.abs(side.dot(forward))>.995)side.set(Math.abs(forward.y)<.94?0:1,Math.abs(forward.y)<.94?1:0,0);
    up.crossVectors(side,forward).normalize();
    side.crossVectors(forward,up).normalize();
    const sz=typeof radius==='number'?{w:radius}:radius(i/(path.length-1),i);
    axes.push({x:side.clone(),y:up.clone(),sz});
  }
  patch(b,segs,path.length-1,paint,(_i,j,u)=>{
    const {x,y,sz}=axes[j],a=TAU*u+(sz.twist??0);
    const p=path[j].clone().addScaledVector(x,sz.w*Math.sin(a)).addScaledVector(y,(sz.d??sz.w)*Math.cos(a));
    return {p,color:sz.color,ao:sz.ao,bone:sz.bone};
  },true);
}
export function piping(b:MeshBuilder,from:Vector3,mid:Vector3,to:Vector3,width:number,paint:Paint,steps=7){
  sweep(b,curve(from,mid,to,steps),width,paint,5);
}
export function stud(b:MeshBuilder,x:number,y:number,z:number,r:number,paint:Paint,depth=.42){
  ellipse(b,x,y,z,r,r,r*depth,paint,8,5);
}
export function strap(b:MeshBuilder,points:Vector3[],width:number,paint:Paint,edge?:Paint){
  sweep(b,points,()=>({w:width*.5,d:.004}),paint,8);
  if(edge){
    for(const s of [-1,1])sweep(b,points.map(p=>v(p.x+s*width*.38,p.y,p.z+Math.sign(p.z)*.0042)),.0019,edge,4);
  }
}
