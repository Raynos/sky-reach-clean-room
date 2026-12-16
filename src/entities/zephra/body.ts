import type { BufferGeometry, Vector3 } from 'three';
import { ZEPHRA_BODY_ARC, ZEPHRA_LOCK_FRAC } from '../../game/combat';
import { clamp, smoothstep } from '../../util/noise';
import type { MeshBuilder } from '../../util/meshBuilder';
import { type BoneSetter, TAU, curve, ellipse, mix, patch, sweep, tint, v } from '../people/shape';
import { type BoneSpec, Rig } from '../rig';
import { face } from './face';
import { S, blue, dusk, foam, frost, gold, ink, membrane, pearl, quill, rose, scale, spark, teal } from './plumes';

// A 23 metre orbit in the normal encounter. Joint positions are sampled
// from the live orbit instead of rotating the bind shape around a fixed ring.
export const SPAN=ZEPHRA_BODY_ARC*23;
export const SEGMENTS=48;
export const wings=[4,26,41] as const;
const {sin,cos,PI,abs}=Math;
const at=(i:number)=>SPAN*i/SEGMENTS;
const spine=(i:number)=>'spine'+i;
const rig:BoneSpec[]=Array.from({length:SEGMENTS+1},(_,i)=>({name:spine(i),parent:null,pos:[0,0,-at(i)]}));
rig.push({name:'head',parent:spine(0),pos:[0,0,-1.12]},
         {name:'jaw',parent:'head',pos:[0,-.521,.783]});
for(const sign of S){
  rig.push({name:'iris'+sign,parent:'head',pos:[1.573*sign,.42,1.409]});
  rig.push({name:'cheek'+sign,parent:'head',pos:[1.282*sign,.198,.121]});
  for(let j=0;j<5;j++){
    const t=j*.2;
    rig.push({name:'w'+sign+'/'+j,parent:j?'w'+sign+'/'+(j-1):'head',
      pos:[sign*(.867+3.5*sin(t*1.71)+t*.45),sin(t*6.37)*.87-sin(PI*t)*.716,3.43+t*.61-t*t*10.1]});
  }
  for(const [rank,i] of wings.entries()){
    const z=-at(i),r=width(i/SEGMENTS);
    rig.push({name:'fin'+rank+'/'+sign,parent:spine(i),pos:[r*.72*sign,-.168,z]});
    rig.push({name:'tip'+rank+'/'+sign,parent:'fin'+rank+'/'+sign,pos:[(r*.72+[3.94,2.58,1.77][rank])*sign,.43,z-1.24]});
  }
}
function waist(f:number){
  const d=Math.min(...ZEPHRA_LOCK_FRAC.map(x=>abs(x-f)));
  return smoothstep(.012,.051,d);
}
export function width(f:number){
  // Sturdy front fins, a hollow waist and a late kick before the tail.
  const w=1.56-.768*f-.618*f*f+.325*Math.exp(-((f-.122)**2)*161)+.156*Math.exp(-((f-.565)**2)*392);
  return w*(.899+.101*waist(f));
}
function surface(f:number,a:number,offset:number){
  const r=width(f);
  const w=1+.031*cos(4*a)+.017*sin(51*f+1.64*sin(a*4))+.054*cos(a);
  return v(sin(a)*(r*w+offset),cos(a)*(r*1.05+offset),-f*SPAN);
}

function flank(b:MeshBuilder){
  patch(b,32,168,scale(blue),(_i,_j,u,f)=>{
    const a=u*TAU,side=sin(a),h=cos(a),t=1-f;
    const pattern=sin(f*86+2.6*h), edge=h+.076*pattern;
    const c=edge<-.62?mix(foam,pearl,-edge):edge<-.372?mix(teal,foam,-edge*.98):
      edge<-.166?mix(ink,blue,t):edge<.67?mix(blue,dusk,edge+.16*pattern):mix(blue,teal,edge);
    return {p:surface(f,a,.014*cos(15*a+f)),color:tint(c,.947+.05*side+.038*pattern),ao:.81+.19*waist(f)};
  },true);

  // Overlapping, curved scales catch grazing light around the bends.
  for(const s of S)for(let row=0;row<5;row++){
    for(let j=0;j<37;j++){
      const f=.017+(.5*(row%2)+j)*.026;
      const a=(.23+row*.371)*s;
      const pattern=cos(33*f+.93*row);
      const c=row===0?teal:row<3?mix(blue,teal,.45+.41*pattern):row===3?dusk:blue;
      patch(b,4,3,scale(c),(_i,_j,u,t)=>{
        const q=u*2-1;
        const edge=f+.036*t*(1-.31*q*q)-.002*cos(q*PI);
        const r=(.011+.114*sin(t*2.01))*(1-q*q*.81)*waist(f);
        const p=surface(edge,a+.225*q*(1-.47*t*t),r);
        return {p,color:mix(c,row===4?teal:frost,Math.max(0,.049+.23*t**3+.065*pattern)),
          ao:.6+.32*t+.08*(1-abs(q))};
      });
    }
  }

  // The ventral shields form a lighter ribbon across the sky from below.
  for(let j=0;j<48;j++){
    const f=j*.0202;
    patch(b,10,4,scale(foam),(_i,_j,u,t)=>{
      const a=(u-.5)*2.08;
      const p=surface(f+.021*t+.0054*cos(a*1.61),PI+a,(.022+.072*t)*width(f));
      return {p,color:t===1?mix(0xc09f86,gold,.31):abs(a)>.937?mix(blue,teal,t):mix(foam,pearl,.68*cos(a)),
        ao:.64+.34*t};
    });
  }
  for(const s of S){
    const line=Array.from({length:144},(_,i)=>surface(.012+i*.00677,s*(1.977+.056*sin(i*.549)),.05*width(i*.00677)));
    sweep(b,line,t=>({w:.088-.053*t,d:.071-.053*t,color:mix(frost,foam,t)}),scale(frost,.305),5);
    for(let j=0;j<26;j++){
      const f=j*.036+.033;
      if(waist(f)<.8)continue;
      const p=surface(f,1.783*s,.085);
      const r=.115*width(f);
      ellipse(b,p.x,p.y,p.z,r*.62,r*.66,r*1.16,j%3===0?scale(gold,.226):spark,7,4);
    }
  }
}

function crest(b:MeshBuilder){
  for(let j=0;j<28;j++){
    const f=.026+.0335*j, allowance=waist(f+.02);
    if(allowance<.44||waist(f)<.25)continue;
    const p=surface(f,0,-.16);
    const len=(1.818+.55*cos(j*1.72)+.7*cos(f*PI*4))*(1-.3*f);
    const base=surface(f+.036,0,-.12);
    const tip=v(.062*sin(j),p.y+len*.983,-(f+.043)*SPAN);
    const arc=v(0,p.y+len*1.176,p.z-.636);
    const curve1=curve(p,arc,tip,10);
    const curve2=curve(base,v(0,p.y+.121,tip.z+.461),tip,10);
    patch(b,5,10,scale(teal,.041),(_i,k,u,t)=>{
      const point=curve1[k].clone().lerp(curve2[k],u);
      point.x+=sin(PI*u)*sin(PI*t)*.158;
      return {p:point,color:u<.13||u>.94?foam:mix(dusk,frost,t+.125*sin(29*u)),ao:.62+.38*t};
    });
    sweep(b,curve1,t=>({w:(.092-.081*t)*width(f),d:.106*(1-t)+.018,color:mix(j%4===0?gold:foam,frost,t)}),scale(frost,.13),6);
    if(f<.27||f>.55){
      for(const s of S){
        const root=surface(f+.006,.46*s,-.16);
        quill(b,root,v(s,p.y+.58,p.z-.74),v(1.181*s,p.y+len*.341,p.z-2.871),
          {width:.32,base:blue,tip:teal,span:v(.53*s,1,0),steps:7});
      }
    }
  }
  // The last joint carries a double pennant trailing beyond the visible
  // spine. The central streamer points to where the dragon is going.
  const tip=v(0,0,-SPAN);
  for(const s of S){
    for(let i=0;i<6;i++){
      const d=i/5;
      quill(b,tip.clone().add(v(.16*s,.1,.8+d*1.34)),v((1.921+d*2.443)*s,d*1.61,-SPAN-1.897),
        v((1.83+d*3.46)*s,.83+d*1.85,-SPAN-8.821+6.7*d),{width:.61-.058*d,base:i%2?teal:blue,
          tip:i%2?foam:pearl,open:true,goldVein:!i,span:v(s,.34,0),steps:15});
    }
    const tail=curve(tip,v(.4*s,-.81,-SPAN-4.64),v(1.718*s,.96,-SPAN-10.47),19);
    sweep(b,tail,t=>({w:.126-.118*t,color:mix(teal,gold,t)}),scale(frost,.16),7);
  }
}

function flipper(b:MeshBuilder,rank:number,s:number){
  const i=wings[rank],f=i/SEGMENTS,base=-at(i);
  const r=width(f),scaleBy=[1,.681,.421][rank];
  // Sweep the inner flukes forward. From the floor the far tip must pass
  // in front of the cheek, leaving the following clasp visible.
  const local=(x:number,y:number,z:number)=>v((r*.72+x*scaleBy)*s,y*scaleBy,base+(z+(s<0?x*.362:0))*scaleBy);
  const start=local(-.27,-.311,1.54),knee=local(4.285,1.81,.31),tip=local(9.061,2.784,-4.47);
  const struts:[Vector3,Vector3,Vector3][]=[];
  for(let j=0;j<=7;j++){
    const t=j/7;
    const alpha=t*PI*.5;
    const inner=start.clone().lerp(local(.04,-.688,-3.887),t);
    const mid=knee.clone().lerp(local(2.387,-1.548,-5.688),t);
    const point=local(2.899+cos(alpha)*6.162,2.784-4.747*t+sin(PI*t)*.322,-4.47-3.993*sin(alpha));
    struts.push([inner,mid,point]);
  }
  membrane(b,struts,rank===1?blue:dusk,teal,s>0);
  sweep(b,curve(start,knee,tip,14),t=>({w:(.61-.58*t)*scaleBy,d:(.52-.501*t)*scaleBy,
    color:mix(blue,foam,t)}),scale(blue),9);
  for(let j=0;j<struts.length;j++){
    const [root,hinge,end]=struts[j];
    quill(b,root,hinge,end.clone().add(v(s*(.64-.046*j)*scaleBy,.22,-1.04*scaleBy)),
      {width:scaleBy*(.65-.027*j),base:j%2?blue:dusk,tip:j%3?foam:gold,open:true,goldVein:j===0,span:v(.14*s,1,.21),steps:16});
    if(j===7||rank===2)continue;
    quill(b,root.clone().add(v(0,.05,-.4)),hinge.clone().add(v(0,.36,-.34)),end.clone().lerp(hinge,.46),
      {width:.437*scaleBy,base:teal,tip:j%2?frost:rose,span:v(0,1,0),steps:8});
  }
}

function sculpt(b:MeshBuilder,bone:BoneSetter){
  bone(spine(0));
  flank(b);crest(b);
  for(const s of S)for(const [rank] of wings.entries()){
    bone('fin'+rank+'/'+s);
    flipper(b,rank,s);
  }
  face(b,bone);
}

/** Blend the scales, ventral shields and soft rays continuously between
 * neighbouring poses. A collar's centre falls on an exact joint. */
function weights(g:BufferGeometry){
  const ix=g.getAttribute('skinIndex'), amount=g.getAttribute('skinWeight'), p=g.getAttribute('position');
  const fins=new Map<number,[number,number]>();
  const threads=new Map<number,[number,number]>();
  for(const s of S)for(let j=0;j<5;j++){
    const id=rig.findIndex(b=>b.name==='w'+s+'/'+j);
    threads.set(id,[id-j,s]);
  }
  for(const s of S)for(const [rank,joint] of wings.entries()){
    fins.set(rig.findIndex(b=>b.name==='fin'+rank+'/'+s),[rank,joint]);
  }
  for(let i=0;i<p.count;i++){
    const original=ix.getX(i);
    if(!original){
      const z=clamp(-p.getZ(i)/SPAN,0,1)*SEGMENTS;
      const j=Math.min(Math.floor(z),SEGMENTS-1),w=z-j;
      ix.setXYZW(i,j,j+1,0,0);
      amount.setXYZW(i,1-w,w,0,0);
    }else if(threads.has(original)){
      const first=threads.get(original)![0];
      const reach=clamp(3.44-p.getZ(i),0,10.1);
      const k=clamp((.61+Math.sqrt(.61*.61+40.4*reach))/20.2*5-.36,0,4);
      const j=Math.min(3,Math.floor(k));
      ix.setXYZW(i,first+j,first+j+1,0,0);
      amount.setXYZW(i,1-(k-j),k-j,0,0);
    }else if(fins.has(original)){
      const [rank,joint]=fins.get(original)!;
      const x=(abs(p.getX(i))-width(joint/SEGMENTS)*.72)/[1,.681,.421][rank];
      const start=1-smoothstep(-.1,1.4,x);
      const toe=smoothstep(2.472,6.384,x);
      ix.setXYZW(i,joint,original,original+1,0);
      amount.setXYZW(i,start,1-toe-start,toe,0);
    }
  }
}

export function createGale(){
  return new Rig(rig,sculpt,{cacheKey:'zephra-v2',finish:weights});
}

