import type { Vector3 } from 'three';
import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { TAU, type BoneSetter, curve, ellipse, mix, patch, piping, sweep, v } from '../people/shape';
import { S, blue, dusk, foam, frost, gold, ink, membrane, pearl, quill, rose, scale, spark, teal } from './plumes';

const {sin,cos,PI,abs}=Math;
const amber:Paint={color:0xffbc50,finish:23,emissive:.41};
const glint:Paint={color:0xfff6e4,kind:KIND.glow,emissive:1.4};

/** Long cut down the skull. z, half-width, roof and gum line. */
type Ring=[number,number,number,number];
const cranium:Ring[]=[
  [-2.31,.57,.53,-.59],[-1.78,1.31,1.31,-1.03],[-1.26,1.63,1.62,-1.33],
  [-.63,1.88,1.75,-1.39],[.16,1.961,1.71,-1.36],[.85,1.885,1.454,-1.33],
  [1.33,1.613,1.17,-1.022],[1.718,1.377,.972,-.79],[2.119,1.151,.894,-.604],
  [2.633,1.043,.822,-.53],[3.108,1.134,.911,-.454],[3.437,1.103,.922,-.406],
  [3.773,.868,.746,-.328],[3.899,.493,.537,-.24],[3.944,.258,.358,-.132],[3.956,.002,.081,.08],
];
const jaw:Ring[]=[
  [.27,.44,-.391,-.93],[.67,1.089,-.363,-1.272],[1.194,1.331,-.434,-1.415],
  [1.637,1.42,-.453,-1.474],[2.04,1.205,-.421,-1.341],[2.576,1.095,-.44,-1.198],
  [3.062,1.091,-.428,-1.064],[3.469,1.011,-.377,-.924],[3.692,.737,-.324,-.796],
  [3.847,.411,-.288,-.626],[3.872,.001,-.43,-.431],
];

function shape(b:MeshBuilder,rings:Ring[],upper:boolean){
  patch(b,36,rings.length-1,scale(teal),(_i,j,u,t)=>{
    const [z,w,roof,gum]=rings[j],a=TAU*u;
    const side=sin(a),high=cos(a);
    const ridge=side**4;
    const centre=(roof+gum)*.5,depth=(roof-gum)*.5;
    const y=centre+Math.sign(high)*Math.pow(abs(high),.81)*depth;
    const x=w*side*(1+(upper?-.073:.091)*high);
    const wisp=sin(3.6*z-5.7*high),h=high+.17*wisp*ridge;
    let c=upper?h>.67?mix(teal,blue,.22*Math.max(0,z)):h>.16?mix(blue,teal,h+.08*wisp):h>-.36?dusk:mix(frost,pearl,-h):
      h>.34?ink:h>.08?rose:mix(foam,pearl,.5-.5*h);
    if(upper&&j>=10&&h<-.459)c=mix(pearl,foam,.21);
    return {p:v(x,y,z),color:c,ao:.76+.2*t+.04*high};
  },true,true);
}

function eye(b:MeshBuilder,side:number,bone:BoneSetter){
  const s=side;
  // Eye sits on the flattened outward-looking surface between brow and cheek.
  const p=v(1.573*s,.42,1.409);
  const normal=v(.747*s,.095,.679).normalize();
  const right=v(-.676*s,0,.739).normalize();
  const at=(x:number,y:number,d:number)=>p.clone().addScaledVector(normal,d).addScaledVector(right,x).add(v(0,y,0));
  const line=(x:number,y:number,d:number)=>at(x,y,d);
  const dark=scale(ink);
  bone('head');
  // A fleshy ridge grows out around the iris. The dark waterline rolls
  // into the socket instead of standing proud of the head like a button.
  patch(b,32,10,scale(blue),(_i,_j,u,t)=>{
    const a=u*TAU,x=sin(a),y=cos(a);
    const h=.141-.411*t**2+.08*sin(PI*t);
    const p=at(x*(.406+.412*t),.096*x+y*(.283+.462*t),h);
    return {p,color:t<.12?ink:mix(y>.21?blue:dusk,teal,t),ao:.68+.32*t};
  },true,s<0);
  const eyeShape=(u:number,t:number)=>{
    const x=sin((u-.5)*PI)*.554;
    const l=Math.max(0,cos((u-.5)*PI));
    return at(x,.171*x+.32*(2*t-1)*l,.127+.047*l*sin(PI*t));
  };
  patch(b,24,8,dark,(_i,_j,u,t)=>({p:eyeShape(u,t)}),false,s>0);
  for(const sign of S){
    const points=Array.from({length:15},(_,j)=>eyeShape(j/14,(sign+1)/2));
    sweep(b,points,t=>({w:.054+.024*sin(t*PI),d:.062,color:mix(ink,dusk,t)}),dark,6);
  }
  bone('iris'+s);
  const lamp=(r:number,depth:number,color:Paint,h=1,w=1,x=0,y=0)=>{
    patch(b,32,6,color,(_i,_j,u,t)=>{
      const a=TAU*u,k=t*.999+.001;
      return {p:at(x+r*w*k*sin(a),y+r*h*k*cos(a),depth+.061*(1-k*k)),
        color:color===amber?mix(0xad4223,0xffea7d,.37+.22*cos(a*17)+.3*sin(a*9)+.49*(1-t)):undefined};
    },true,s<0);
  };
  lamp(.32,.152,scale(ink),.95,1.287);
  lamp(.277,.174,amber,.98,1.049);
  lamp(.19,.196,scale(0x301632),1.27,.31,.015,-.002);
  lamp(.066,.237,glint,.82,1.07,-.103,.129);
  lamp(.026,.242,spark,1,1,.136,-.122);
  bone('head');
  // The raised arch thickens as it grows back into the swept cheek vanes.
  sweep(b,curve(line(.52,.265,-.46),line(.06,.67,.368),line(-1.31,.39,-.067),14),
    t=>({w:.146+.15*sin(PI*t),d:.09+.065*sin(PI*t),color:mix(foam,blue,t**2)}),scale(teal),9);
  sweep(b,curve(line(.58,.25,-.21),line(.04,.589,.341),line(-1.33,.398,-.16),14),
    t=>({w:.065*(1-t*t)+.008,d:.049}),scale(gold,.11),6);
  sweep(b,curve(line(.454,-.086,-.138),line(.038,-.594,.244),line(-.88,-.327,-.064),13),
    t=>({w:.032+.052*sin(t*PI),d:.049,color:mix(frost,foam,t)}),scale(frost),6);
  for(let j=0;j<4;j++){
    const q=at(-.261-j*.181,-.456+.096*j,.079-.011*j);
    ellipse(b,q.x,q.y,q.z,.051,.059,.044,j?scale(gold,.221):spark,8,5);
  }
}

function antler(b:MeshBuilder,s:number){
  // Tines turn forward near the tip. Alternating bands are annual growth.
  const base=v(1.089*s,1.04,.14),bend=v(2.44*s,2.43,-1.38),end=v(2.81*s,3.841,-4.27);
  const path=curve(base,bend,end,24);
  sweep(b,path,t=>({w:.431*(1-t)**.89+.009,d:.408*(1-t**.89)+.009,
    color:t<.1?dusk:t<.13?gold:t<.2?blue:t<.24?gold:t<.54?mix(0x684776,rose,(t-.24)*3.2):mix(0xd48e67,pearl,(t-.54)*2.06)}),scale(pearl),12);
  for(let j=0;j<3;j++){
    const start=path[7+5*j],p=start.clone().add(v(s*(.14-.16*j),.65-.1*j,.273)),
      end=p.clone().add(v(s*(.2-.21*j),.821-.192*j,-.642));
    sweep(b,curve(start,p,end,11),t=>({w:.007+(.147-j*.024)*(1-t),color:mix(j?0xce865f:0x67498a,pearl,t)}),scale(pearl),8);
  }
  for(const d of S){
    const ridge=path.slice(1).map((p,j)=>v(p.x+s*(d*.299-.027)*(1-j/24),p.y+.283*(1-j/24),p.z+.065*(1-j/24)));
    sweep(b,ridge,t=>({w:.046*(1-t)+.005}),d<0?scale(gold):scale(foam,.04),5);
  }
}

function fan(b:MeshBuilder,s:number){
  const ribs:[Vector3,Vector3,Vector3][]=[];
  for(let j=0;j<6;j++){
    const y=1.23-j*.41,x=1.36+.384*sin(j*.68);
    const root=v(x*s,y*.76,.31-.13*j);
    const mid=v((2.7+.24*sin(j))*s,y*1.45+.039*j,-.24-j*.33);
    const tip=v((3.52-.207*j)*s,2.895-.825*j,-3.42+.052*j);
    ribs.push([root,mid,tip]);
  }
  membrane(b,ribs,dusk,teal,s>0);
  for(let j=0;j<ribs.length;j++){
    const [a,c,d]=ribs[j];
    quill(b,a,c,d.clone().add(v(.113*s,.16,-.613)),{width:.29-.017*j,base:j%2?teal:blue,tip:j===0?pearl:frost,open:true,goldVein:!j});
  }
}

function whisker(b:MeshBuilder,s:number,bone:BoneSetter) {
  for(let j=0;j<2;j++){
    const count=47;
    const line=Array.from({length:count+1},(_,i)=>{
      const t=i/count;
      return v(s*(.867+3.5*sin(t*1.71)+t*(.98-j*1.53)),
        .011-.24*j+sin(t*6.37)*(.87-j*.5)-sin(PI*t)*(.716+j*.29),3.43+t*.61-t*t*(10.1-j*2.33));
    });
    const joint=(t:number)=>bone('w'+s+'/'+Math.min(4,Math.floor(t*5)));
    const index=Array.from({length:5},(_,i)=>joint(i*.2));
    sweep(b,line,t=>({w:(.087-.024*j)*(1-t**.51)+.011,color:mix(j?blue:gold,foam,t),
      bone:index[Math.min(4,Math.floor(t*5))]}),scale(pearl,.184),7);
    const last=line[count];
    ellipse(b,last.x,last.y,last.z,.071,.084,.071,j?scale(rose):spark,9,6);
  }
}

export function face(b:MeshBuilder,bone:BoneSetter){
  bone('head');
  shape(b,cranium,true);
  bone('jaw');
  shape(b,jaw,false);
  ellipse(b,0,-.531,2.17,1.005,.153,1.55,scale(0x722650),16,7);
  ellipse(b,0,-.485,2.357,.758,.206,1.227,scale(rose),16,6);
  bone('head');
  ellipse(b,0,-.562,1.746,.864,.578,.58,scale(ink),13,8);
  ellipse(b,0,-.521,2.17,.426,.34,.284,spark,11,6);
  for(const s of S){
    bone('head');
    // Four shell plates follow the ridge of the nose.
    for(let j=0;j<4;j++){
      const x=.63+.108*j, z=1.04+.541*j;
      const y=1.3-.368*j+.071*j*j;
      sweep(b,curve(v(x*s,y-.12,z-.42),v(.57*x*s,y+.206,z-.037),v(.004*s,y-.021,z+.391)),
        t=>({w:.027+.068*sin(t*PI),d:.104,color:mix(j?teal:dusk,frost,t)}),scale(blue),7);
    }
    b.push().translate(.765*s,.605,3.461).rotateY(s*.73).rotateX(-.48);
    ellipse(b,0,0,0,.229,.191,.116,scale(foam),12,7);
    ellipse(b,0,.02,.052,.18,.106,.119,scale(ink),11,6);
    b.pop();
    const upperLip=curve(v(s*1.72,-.511,.764),v(s*1.343,-.531,3.666),v(s*.001,-.253,3.894),20);
    sweep(b,upperLip,t=>({w:.074+.064*sin(t*PI),d:.109,color:mix(foam,pearl,t)}),scale(pearl),7);
    for(let j=0;j<9;j++){
      const a=.047+j*.146,fang=j===3;
      const root=v(s*(1.23-.016*j)*cos(a),-.464+.089*j/9,1.87+1.87*sin(a));
      root.y+=.127*sin(a);
      const bend=root.clone().add(v(.041*s,-.184,.074));
      const point=root.clone().add(v(-.037*s,fang?-.614:-.235-.074*cos(j),-.122));
      sweep(b,curve(root,bend,point,7),t=>({w:(fang?.129:.087)*(1-t)+.006}),scale(pearl),7);
    }
    antler(b,s);
    eye(b,s,bone);
    bone('cheek'+s);
    fan(b,s);
    bone('jaw');
    const chin=v(.491*s,-.849,3.27);
    for(let j=0;j<3;j++){
      quill(b,chin.clone().add(v(s*j*.312,-.066*j,-j*.44)),v((.66+.4*j)*s,-1.59-j*.26,2.8-j*.62),v((1.131+j*.3)*s,-2.5+.081*j,.17-j*.71),
        {width:.29,base:j?teal:foam,tip:j?foam:gold,open:true,span:v(1,0,0)});
    }
    whisker(b,s,bone);
  }
  bone('head');
  for(let j=-2;j<=2;j++){
    const y=1.43-abs(j)*.16;
    quill(b,v(.34*j,y,1.02),v(.487*j,y+1.02,-.49),v(.714*j,3.4-abs(j)*.25,-3.57-.43*abs(j)),
       {width:.382,span:v(1,0,0),base:j?blue:teal,tip:j?frost:pearl,goldVein:j===0,open:true});
  }
  for(const side of S){
    piping(b,v(side*.019,1.193,1.475),v(side*.66,1.612,.749),v(side*.83,1.66,-.06),.053,scale(gold),11);
  }
  ellipse(b,0,1.562,.84,.22,.16,.294,scale(0x742656),11,7);
  ellipse(b,0,1.651,.93,.146,.13,.21,spark,10,6);
}

