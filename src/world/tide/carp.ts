import type { Vector3 } from 'three';
import { KIND, MeshBuilder, type Paint } from '../../util/meshBuilder';
import { PI, SIDES, TAU, V } from '../kitewick/craft';

const {sin,cos,pow}=Math;

// Thin mulberry paper with lacquered black and gilt edges. The red coat
// transmits a little of the light even on the underside of the float.
const sumi:Paint={color:[0x200f2a,0x431734],grain:true,emissive:.25};
const bone:Paint={color:[0xffb27d,0xffecc6],sss:.67,emissive:.65};
const glow:Paint={color:[0xffb638,0xffee92],kind:KIND.glow,emissive:1.67};
const leaf:Paint={color:[0xf69222,0xffe18a],kind:KIND.metal,emissive:.87};
const hot:Paint={color:0xe34132,emissive:1.03,sss:.57,finish:16};
const red:Paint={color:[0xa31625,0xf13929],sss:.51,emissive:.91,finish:16};
const persimmon:Paint={color:[0xff4827,0xff923a],sss:.57,emissive:1.05};
const wine:Paint={color:[0x5b1236,0x9b1434],emissive:.67,finish:16};
const sea:Paint={color:[0x1d314e,0x186989],emissive:.63,grain:true};
const sky:Paint={color:[0x21a3bf,0x8af2eb],sss:.53,emissive:1.76};
const flash:Paint={color:0xfff9df,kind:KIND.glow,emissive:4.75};

// Station along the keel, height of the spine, height and beam.
const hoops=[
  [-4.69,.047,.21,.12],[-4.25,.033,.332,.179],
  [-3.59,.022,.417,.235],[-2.92,.024,.582,.343],
  [-2.26,.03,.848,.551],[-1.61,.012,1.111,.722],
  [-.98,.0,1.314,.856],[-.39,-.023,1.453,.955],
  [.19,-.046,1.558,1.017],[.75,-.05,1.606,1.103],
  [1.33,-.031,1.597,1.174],[1.75,.027,1.564,1.21],
  [2.29,.069,1.451,1.198],[2.73,.111,1.268,1.071],
  [3.12,.156,1.071,.921],[3.49,.136,.842,.74],
  [3.781,.082,.562,.576],[3.821,.062,.51,.514],
] as const;

function surface(z:number,a:number,out=0):Vector3 {
  let i=0;
  while(i<hoops.length-2 && z>hoops[i+1][0])i++;
  const low=hoops[i], high=hoops[i+1];
  const t=(z-low[0])/(high[0]-low[0]);
  const h=low[1]+(high[1]-low[1])*t;
  const lift=low[2]+(high[2]-low[2])*t;
  const wide=low[3]+(high[3]-low[3])*t;
  return V((wide+out)*sin(a),h+(lift+out)*cos(a),z);
}

function reeded(b:MeshBuilder,line:(t:number)=>Vector3,paint:Paint,r:number,n:number,tip=r) {
  let a=line(0);
  for(let j=1;j<=n;j++){
    const h=(j-1)/n,t=j/n,p=line(t);
    b.pole(a,p,r+(tip-r)*h,5,paint,r+(tip-r)*t);
    a=p;
  }
}

function coat(b:MeshBuilder,near:boolean){
  const n=near?12:8;
  for(const s of SIDES) {
    for(let i=1;i<hoops.length;i++) {
      const z=hoops[i-1][0],w=hoops[i][0];
      for(let j=0;j<n;j++) {
        const a=PI*j/n*s,c=PI*(j+1)/n*s;
        const back=j/n<.22,belly=j/n>=.61;
        const paint=i===17?leaf:i<5?back?wine:persimmon:
          i<12?back?wine:belly?bone:red:i===12?leaf:
          i===13?red:i===16?bone:belly?bone:back?hot:red;
        b.quad(surface(z,a),surface(w,a),surface(w,c),surface(z,c),paint);
      }
    }
    // Overlapping fan-shaped scales. Each gilt arc follows the hoops.
    for(let row=0;row<(near?7:5);row++){
      const da=near?.361:.477;
      const centre=.238+da*row;
      const step=near?.745:1.04;
      for(let i=0;i<(near?7:5);i++){
        const z=1.62-(i+(row%2)*.48)*step;
        if(z < -3.23)continue;
        const paint=row===0?sumi:row===1?(i%4===1?sea:wine):
          row>=5?bone:row===4?(i%3?persimmon:bone):
          ([hot,red,red,persimmon,hot,red])[(3*row+i)%6];
        const root=surface(z-.023,s*centre,.046);
        const border=(h:number,r:number)=>surface(z-step*(.36+.747*r*cos(h)),s*(centre+.55*da*r*sin(h)),.047+.017*r);
        const arcs=near?7:4;
        for(let k=0;k<arcs;k++){
          const a=(k/arcs-.5)*PI,c=((k+1)/arcs-.5)*PI;
          const A=border(a,.87),C=border(c,.87);
          b.tri(root,A,C,paint);
          b.quad(A,border(a,1),border(c,1),C,row>=5?leaf:row===0?red:leaf);
          if((i+row)%5===0)b.tri(root,border(a,.38),border(c,.38),glow);
        }
      }
    }
    reeded(b,t=>surface(1.68+.39*t,s*PI*t,.051),glow,.041,n);
    reeded(b,t=>surface(1.486+.33*t,s*PI*t,.056),sumi,.061,n);
    reeded(b,t=>surface(-3.114+.13*sin(PI*t),s*PI*t,.073),leaf,.029,n);
    // Kites have a pair of lashing straps and a string of small lamps.
    reeded(b,t=>surface(1.604-5.92*t,s*(2.35-.18*t),.073),wine,.049,9);
    for(let j=0;j<(near?11:6);j++) {
      const t=j/(near?11:6),p=surface(1.559-5.543*t,s*(2.347-.18*t),.087);
      b.sphere(.079,6,4,glow,p.x,p.y,p.z);
    }
  }
}

function face(b:MeshBuilder,near:boolean) {
  // Full rim and an inset throat. The opening is what fills the sock.
  b.torus(.499,.092,6,23,leaf,0,.079,3.819);
  b.torus(.447,.041,5,19,glow,0,.073,3.884);
  b.push().translate(0,.064,3.779).rotateX(PI/2);
  b.cyl(.433,.282,.442,16,wine,0,-.427,0,true);
  b.cyl(.431,.438,.253,16,sumi,0,-.207,0);
  b.pop();
  for(const s of SIDES) {
    b.push().translate(1.04*s,.391,2.727).rotateY(s*1.174).rotateX(-.144);
    const saucer=(r:number,z:number,paint:Paint,dy=0,dx=0)=>{
      b.push().translate(dx,dy,z).scale(1,.94,.235);
      b.sphere(r,near?16:10,near?9:6,paint); b.pop();
    };
    saucer(.685,-.02,sumi);
    b.torus(.639,.067,6,19,leaf);
    saucer(.54,.031,bone);
    saucer(.43,.078,sky,.018,-s*.047);
    saucer(.368,.154,sumi,.009,-s*.087);
    saucer(.164,.196,flash,.172,-s*.197);
    saucer(.06,.192,glow,-.077,s*.136);
    b.pop();
    // Swept brows, the cheek swirl and a fine double gold barbel.
    reeded(b,t=>surface(3.45-1.778*t,s*(.876-.42*sin(t*PI)+.19*t),.10),sumi,.079,9,.143);
    reeded(b,t=>surface(3.45-1.752*t,s*(.785-.445*sin(t*PI)+.19*t),.133),glow,.039,9,.058);
    reeded(b,t=>surface(3.66-1.273*t,s*(1.786+.327*sin(t*PI)),.11),leaf,.105,9,.05);
    for(let i=0;i<2;i++) {
      const curl=(t:number)=>V(s*(.377+sin(t*2.33)*1.61+t*.661+i*t*.345),
        -.143-t*1.21+.619*sin(6.04*t+i*.78*t)+.29*t*i,3.808+.318*sin(6.1*t)-t*t*(4.9+i*1.1));
      reeded(b,curl,i?leaf:glow,i?.043:.062,near?15:8,.027);
      const p=curl(1);
      b.sphere(.083,6,4,glow,p.x,p.y,p.z);
    }
    // A vermilion rosette on the nose, in raised gold wire.
    for(let j=0;j<3;j++) {
      const a=(j+.5)*.19;
      b.tri(surface(2.62,.016*s,.061),surface(3.119-.15*j,s*(a-.16),.102),surface(3.276-.14*j,s*a,.085),j%2?glow:leaf);
    }
  }
}

/** Each fin has its own leading reed, pleated interior and scalloped
 * binding on the loose edge. Store the pleats in the mesh so the cloth
 * remains readable in silhouette through the turn. */
function fin(b:MeshBuilder,n:number,m:number,curve:(u:number,t:number)=>Vector3,blue:boolean,near:boolean){
  const colors=blue?[sky,sea,red,hot,leaf,sea,sky]:[leaf,persimmon,red,hot,red,wine,hot];
  for(let j=0;j<n;j++){
    const a=j/n,c=(j+1)/n;
    for(let i=0;i<m;i++){
      const l=i/m,h=(i+1)/m;
      const cloth=i===m-1?j%3?leaf:glow:i===m-2?wine:
        i<=1?bone:colors[(j+Math.floor(i*.33))%colors.length];
      b.quad(curve(a,l),curve(a,h),curve(c,h),curve(c,l),cloth);
    }
    if(j===0||near&&j%3===0)reeded(b,t=>curve(a,t),j===0?glow:leaf,j===0?.065:.038,m,.012);
  }
}

function fins(b:MeshBuilder,near:boolean){
  for(const s of SIDES){
    // Paired lobes. The far edges split into long swallow tails.
    fin(b,near?12:7,near?8:5,(u,t)=>{
      const tail=t*(1+.111*t*cos(18.85*u));
      const reach=4.064-1.84*u;
      return V(.232*sin(PI*u)*tail*s+.079*sin(18.85*u)*t,
        s*(.222-.22*u+(2.253+1.061*sin(PI*u)-2.33*u)*pow(t,1.41)+.151*t*sin(t*5.2)),
        -4.066-tail*reach+.086*sin(u*34)*t);
    },false,near);
    fin(b,near?10:6,near?8:5,(u,t)=>{
      const r=(2.75-1.13*u+.19*cos(19*u))*t;
      return V(s*(.866+1.16*r-.44*t*t),-.461+.113*sin(u*18)+r*(.36-u*.97)+.11*t*t,
        1.57-1.36*u-r*.77-t*t*1.12);
    },true,near);
    fin(b,6,5,(u,t)=>V(
      s*(.5+.91*t+.063*sin(u*18)*t),-.646+.39*u-t*(.985-.691*u),
      -1.28-.88*u-t*(1.05+.46*sin(u*3.14))),false,near);
  }
  // The crest doubles as a string of festival pennants.
  fin(b,near?18:10,6,(u,t)=>{
    const z=1.576-5.57*u;
    const p=surface(z,0,-.092);
    p.y+=t*(.21+.94*sin(PI*(.743*u+.235))+.147*sin(32*u));
    p.z-=t*(.72+u*.36);
    p.x+=.168*t*sin(u*7.9);
    return p;
  },true,near);
}

export function weaveCarp(near:boolean){
  const b=new MeshBuilder();
  coat(b,near);
  face(b,near);
  fins(b,near);
  return b.build();
}
