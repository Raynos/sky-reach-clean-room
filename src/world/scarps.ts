import { Vector3 } from 'three';
import type { Island } from './island';
import { ROCK_BED, strike } from './geology';
import { Rng } from '../util/rng';
import { clamp } from '../util/noise';

/** Rock and masonry use the same physical triangle stream as the main
 * landmass. The extra faces are part of the surface you can fly into. */
type Wall = {
  pos:number[]|Float32Array;
  rings:number[];
  segments:number;
  foot:number;
};
export type CliffWork = Wall & {
  pos:number[];
  idx:number[];
  distant:number[];
  vertex:(x:number,y:number,z:number,tint:number,ao:number,rock:number,path:number,under:number,fringe:number)=>number;
};
const TAU=Math.PI*2;
type P=Vector3;

/** The exact exposed facet underneath an attachment, including the deep
 * corner of the triangle. Match Island.build's diagonal from a to c. */
export function cliffPoint(w:Wall,s:number,row:number,target=new Vector3()):P{
  const n=w.segments;
  const i=Math.floor(s);
  const a=((i%n)+n)%n,b=(a+1)%n;
  row=clamp(row,0,w.rings.length-1.00001);
  const j=Math.floor(row),f=row-j,t=s-i;
  const k=w.rings[j],l=w.rings[j+1];
  const ia=(k+a)*3,ib=(f>t?l+a:k+b)*3,ic=(l+b)*3;
  const p=w.pos;
  const q=1-Math.max(t,f),r=Math.abs(t-f),u=Math.min(t,f);
  return target.set(q*p[ia]+r*p[ib]+u*p[ic],q*p[ia+1]+r*p[ib+1]+u*p[ic+1],q*p[ia+2]+r*p[ib+2]+u*p[ic+2]);
}

function mantle(w:CliffWork,start:number,edges:number,rows:number) {
  const indices=w.idx;
  const end=start+rows*edges;
  for(let i=0;i<edges;i++){
    const next=(i+1)%edges;
    for(let k=1;k<rows;k++){
      const a=start+(k-1)*edges;
      indices.push(a+i,a+edges+next,a+edges+i,a+i,a+next,a+edges+next);
    }
    if(i>0&&next>0)indices.push(start,start+next,start+i,end-edges,end-edges+i,end-edges+next);
    // Preserve each fault line in the middle distance using the two
    // widest rings. No new vertices, joints or material changes.
    const t=start+edges,b=end-2*edges;
    w.distant.push(t+i,b+next,b+i,t+i,t+next,b+next);
    if(i>0&&next>0)w.distant.push(t,t+next,t+i,b,b+i,b+next);
  }
}

function ledgestone(isl:Island,w:CliffWork,r:Rng,s:number,row:number,width:number,h:number,deep:number){
  const d=isl.def;
  const p=cliffPoint(w,s,row);
  if(d.id==='orchard1'&&p.x> -189&&p.z<10)return;
  if(d.id==='kitewick'&&p.x< -157&&p.z> -4&&p.z<24&&p.y>223)return;
  const theta=Math.atan2(p.z-d.z,p.x-d.x)+r.range(-.32,.32);
  const nx=Math.cos(theta),nz=Math.sin(theta);
  const tip=cliffPoint(w,s,Math.min(w.rings.length-1,row+h*.36));
  const dx=p.x-d.x,dz=p.z-d.z;
  const drift=r.range(-.26,.26)*h;
  const fall=r.range(.13,.42);
  const sx=clamp((tip.x-p.x)*fall,-.35*h,.35*h)-drift*nz;
  const sz=clamp((tip.z-p.z)*fall,-.35*h,.35*h)+drift*nx;
  const k=strike(p.x,p.z);
  const offset=(p.y-k)/ROCK_BED;
  const y=Math.min(p.y+.14,p.y+(.91-(offset-Math.floor(offset)))*ROCK_BED*.35)+r.range(-.13,.35);
  const crown=r.range(.57,.91),end=r.range(.24,.74);
  const n=r.int(5,7),base=w.pos.length/3;
  const angles:number[]=[],radii:number[]=[],cut:number[]=[];
  const phase=r.next()*TAU;
  for(let i=0;i<n;i++){
    angles.push(phase+(i+r.range(-.13,.13))*TAU/n);
    radii.push(r.range(.77,1.12));
    cut.push(r.range(-.12,.13));
  }
  const shade=r.range(.34,.64),under=clamp(.29+(row-w.foot*.61)/(w.rings.length*.73),0,1);
  // Inverted block. It is inset behind the old surface, so a rider looking
  // out from the next ledge sees a broken face instead of an open flap.
  for(let j=0;j<4;j++){
    const radius=[crown,1,.9,end][j];
    for(let i=0;i<n;i++){
      const a=angles[i],size=radius*radii[i];
      const t=[0,.122,.804,1][j]+cut[i]*(j===0?.16:j===1?.42:1);
      const run=size*Math.sin(a)*width*.56;
      const out=size*Math.cos(a)*deep*.67-deep*.135;
      const x=dx+sx*t+out*nx-run*nz;
      const z=dz+sz*t+out*nz+run*nx;
      const yy=y-h*t+(strike(d.x+x,d.z+z)-k)*.75;
      const ao=[.97,.9,.67,.48][j]*(.89+.12*Math.cos(a));
      w.vertex(x,yy,z,shade+(.54-t)*.18+cut[i]*.16,ao,1,0,under,0);
    }
  }
  mantle(w,base,n,4);
}

/** Blocks are laid in broken runs along a single exposed bed. Each island
 * has its own seed, so changes below a road cannot move a flower or trunk. */
export function cutCliffs(isl:Island,w:CliffWork){
  const d=isl.def;
  if(d.r<6)return;
  const r=new Rng(d.seed*3181+18191);
  const high=d.tier==='high'||d.tier==='crown';
  const forest=d.biome==='forest'||d.biome==='mushroom'||d.biome==='orchard';
  const scale=clamp(d.r/22,.48,1.26);
  const n=w.segments;
  const runs=Math.round(n*(forest?.13:high?.22:.18));
  for(let i=0;i<runs;i++){
    let s=n*(i+r.next())/runs;
    const low=r.chance(.55);
    const row=low?r.range(w.foot*.82,w.rings.length*.68):r.range(1.15,Math.max(1.32,w.foot*.86));
    const rowMax=d.hole?w.foot+1.2:w.rings.length*.73;
    const h=scale*r.range(2.6,low?10.4:6.1);
    const width=scale*r.range(2.1,4.8);
    const deep=width*r.range(.69,1.29);
    const length=r.int(2,5);
    for(let j=0;j<length;j++){
      const course=Math.min(rowMax,row+r.range(-.58,.51));
      if(j===0||r.chance(.85)){
        ledgestone(isl,w,r,s,course,width*r.range(.82,1.42),h*r.range(.61,1.49),deep);
        if(r.chance(.55)){
          ledgestone(isl,w,r,s+r.range(-.73,.72),course+r.range(.29,1.1),width*.62,h*r.range(.55,1.1),deep*r.range(1.04,1.64));
        }
      }
      s+=width*r.range(.31,.62);
    }
  }
}
