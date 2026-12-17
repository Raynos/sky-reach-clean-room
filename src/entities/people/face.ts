import { Vector3 } from 'three';
import { type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { Rng,hashStr } from '../../util/rng';
import { smoothstep } from '../../util/noise';
import type { HumanLook } from '../humanoid';
import type { Features } from './profile';
import { type BoneSetter, CORNEA,EYE,HAIR,LIP,SKIN,TAU,ellipse,metal,mix,patch,piping,skin,stud,sweep,tint,v } from './shape';

const profile=[
 // Y, ear-to-centre, front, rear. Positive Z is the face.
 [1.494,.008,.071,.063],[1.496,.021,.089,.041],[1.501,.037,.10,.013],
 [1.51,.054,.104,-.034],[1.525,.071,.105,-.069],[1.54,.084,.104,-.091],
 [1.562,.092,.105,-.108],[1.584,.099,.108,-.122],[1.605,.100,.105,-.128],
 [1.626,.098,.105,-.129],[1.647,.099,.108,-.125],[1.669,.098,.106,-.116],
 [1.69,.092,.1,-.108],[1.712,.082,.085,-.094],[1.733,.065,.061,-.079],
 [1.747,.043,.035,-.06],[1.754,.024,.009,-.037],[1.757,.002,-.013,-.018],
];
const gauss=(n:number)=>Math.exp(-n*n);
const sq=(x:number)=>x*x;
function skull(y:number,k:Features) {
  let i=0;
  while(i<profile.length-2&&profile[i+1][0]<y)i++;
  const p=profile[i],q=profile[i+1],s=(y-p[0])/(q[0]-p[0]);
  const component=(index:number)=>{
    const l=profile[Math.max(0,i-1)],r=profile[Math.min(profile.length-1,i+2)];
    const a=(q[index]-l[index])*(q[0]-p[0])/(q[0]-l[0]);
    const b=(r[index]-p[index])*(q[0]-p[0])/(r[0]-p[0]);
    return p[index]+s*(a+s*(3*(q[index]-p[index])-2*a-b+s*(2*(p[index]-q[index])+a+b)));
  };
  return {x:component(1)*k.broad*(1+(k.jaw-1)*gauss((y-1.517)/.037)),front:component(2),back:component(3)};
}
function facePlane(x:number,y:number,k:Features,section=skull(y,k)){
  const ax=Math.abs(x)/k.broad;
  const r=Math.min(1,Math.abs(x)/section.x), f=Math.sqrt(1-r**2.56);
  const base=(section.front+section.back)*.5+f*(section.front-section.back)*.5;
  const cheeks=gauss((ax-.049)/.028)*gauss((y-1.586)/.021);
  const orbit=gauss((ax-.041)/.027)*gauss((y-1.614)/.018);
  const arch=gauss((ax-.039)/.029)*gauss((y-1.637)/.013);
  const muzzle=gauss(ax/.038)*gauss((y-1.54)/.019);
  const nose = k.nose*(.0168*gauss(ax/.012)*gauss((y-1.591)/.041)
    +.016*gauss(ax/.013)*gauss((y-1.569)/.013)
    +.0096*gauss((ax-.012)/.006)*gauss((y-1.566)/.008));
  return base+f*(.008*cheeks-.008*orbit+.0049*arch+.005*muzzle+nose
    -.0023*gauss(ax/.022)*gauss((y-1.515)/.006));
}

export function portrait(b:MeshBuilder,bone:BoneSetter,L:HumanLook,k:Features,close:boolean) {
  const head=bone('head');
  const midX=.041*k.broad;
  const midY=1.609;
  const zAt=(x:number,y:number)=>facePlane(x,y,k);
  const warm=mix(L.skin,0xd88771,.40);
  const umber=mix(L.skin,0x743f3c,.59);
  const blush= L.id==='ora'?.64:L.id==='warden'?.49:.34;
  const rng=new Rng(hashStr(k.name+'.face'));
  const face=skin(L.skin);
  const w=close?86:32,h=close?70:25;
  // Use more samples over the brow, bridge, nose and lips. The surface
  // continues around the back of the head, underneath the ear and nape.
  const rows=Array.from({length:h+1},(_,j)=>{
    const t=j/h;
    const y=1.494+(t<.74?.153*t/.74:.153+.110*(t-.74)/.26);
    return {y,r:skull(y,k)};
  });
  patch(b,w,h,face,(_i,j,u)=>{
    const {y,r}=rows[j];
    const a=TAU*u-.42*Math.sin(TAU*u);
    const fac=Math.cos(a),x=r.x*Math.sin(a),ax=Math.abs(x);
    const z=fac>=0?facePlane(x,y,k,r):(r.front+r.back)*.5+(r.front-r.back)*.5*fac;
    const front=smoothstep(.15,.67,fac);
    const cheek=gauss((ax-.056*k.broad)/.026)*gauss((y-1.585)/.019);
    const shadow=gauss((ax-midX)/.028)*gauss((y-1.62)/.014);
    const under=gauss((ax-midX)/.025)*gauss((y-1.592)/.006);
    const base=gauss(ax/.02)*gauss((y-1.559)/.005);
    const nose=gauss(ax/.016)*gauss((y-1.569)/.013);
    const lip=gauss(ax/.028)*gauss((y-1.54)/.011);
    const crease=gauss((ax-(.025+(1.555-y)*.54))/.004)*gauss((y-1.55)/.021);
    let color=mix(L.skin,0xd0615b,front*(blush*cheek+.24*nose+.18*lip));
    const fold=gauss((ax-.043)/.016)*gauss((y-1.576+.1*ax)/.014);
    const ridge=gauss(ax/.008)*gauss((y-1.592)/.026);
    const philtrum=gauss(ax/.004)*gauss((y-1.552)/.006);
    color=mix(color,umber,front*(.47*shadow+(.09+.31*k.age)*under+.74*base+.58*k.age*crease+
      .29*philtrum+.22*k.age*fold));
    color=mix(color,0xffbe90,front*(.08*ridge+.047*gauss((ax-.061)/.02)*gauss((y-1.60)/.009)));
    if(L.beard===undefined && !k.lashes && k.age>.22)color=mix(color,0x55504c,.24*Math.min(1,k.age*2)*(1-smoothstep(1.516,1.552,y)));
    const ao=(.88+.12*smoothstep(1.483,1.538,y))*(1-front*(.31*shadow+.24*base))*(.71+.29*smoothstep(1.742,1.645,y));
    return {p:v(x,y,z),color,ao};
  },true);

  for (const side of [-1,1]){
    b.bone=head;
    const x=side*.098*k.broad;
    ellipse(b,x,1.59,-.002,.018,.033,.021,skin(warm),12,9);
    ellipse(b,x+side*.006,1.593,.011,.012,.020,.008,skin(umber),10,7);
    if(close){
      piping(b,v(x+side*.005,1.574,.018),v(x+side*.023,1.597,.017),v(x,1.616,.011),.0045,skin(mix(warm,L.skin,.59)));
      stud(b,x+side*.005,1.565,.011,.0052,metal(L.trim));
      if(k.name==='brisa'||k.name==='ilse'||k.name==='warden'){
        b.torus(.012,.0017,5,13,metal(0xe4b160),x+side*.006,1.553,.011);
        b.push().translate(x+side*.006,1.536,.012).rotateZ(.79)
          .box(.011,.011,.006,{color:0x4bafb6,emissive:.18}).pop();
      }
    }
    const nost=side*.0102*k.nose,ny=1.5608;
    ellipse(b,nost,ny,zAt(nost,ny)+.001,.0038*k.nose,.00155,.0022,{color:0x63332d},8,5);

    if(close && k.age>.4){
      // A soft crease lives in the skin, tapering out before the hairline.
      // Different ages affect both the fold colour and where the cheek falls.
      const age=smoothstep(.38,1,k.age);
      const fold=(xy:(t:number)=>[number,number],thickness:number,dark:number)=>{
        patch(b,13,2,skin(L.skin),(_i,j,u,t)=>{
          const [along,up]=xy(u),x=along*side*k.broad;
          const lift=Math.sin(Math.PI*u)**.70;
          const y=up+(t-.47)*thickness*lift;
          const color=j===0?mix(L.skin,0xffd1a6,.11*age):j===1?mix(L.skin,0x592636,dark*age*lift):L.skin;
          return {p:v(x,y,zAt(x,y)+.00098),color,ao:j===1?1-.075*age:1};
        },false,side<0);
      };
      fold(t=>[.030+.032*t,1.599-.0045*Math.sin(t*2.73)-.006*t-.002*age],.0026,.27);
      fold(t=>[.059+.023*t,1.607-.008*t+.0018*Math.sin(t*3.2)],.0025,.36);
      fold(t=>[.063+.016*t,1.609+.003*t+.0006*Math.sin(t*3.2)],.0019,.23);
      fold(t=>[.021+.013*t+.004*Math.sin(t*2.1),1.563-.034*t-.0008*side],.0039,.28);
    }

    if(close && k.freckles>0){
      for(let i=0;i<Math.round(k.freckles*27);i++){
        const x=side*rng.range(.009,.075)*k.broad, y=1.578+rng.gauss()*.019;
        stud(b,x,y,zAt(x,y)+.00035,rng.range(.00043,.0014),skin(mix(warm,0x743b2e,rng.range(.20,.57))),.73);
      }
    }

    // The iris lies behind the outline. Its lower part is brightened by
    // scattered sky and the upper part falls in the cast shade of the lid.
    const lid=bone(side>0?'lidL':'lidR');
    const radius=.0223*k.eye;
    const tilt=k.shape+.02;
    const baseAt=(u:number)=>midY+u*radius*tilt;
    const height=(u:number)=>Math.pow(Math.max(0,1-u*u),.71)*(.96-.13*u);
    const eyeZ=(x:number,y:number)=>{
      const u=(x*side-midX)/radius;
      return zAt(x,y)+.0017+.012*Math.max(0,1-sq(u)-sq((y-baseAt(u))/.024));
    };
    const lidAt=(u:number,upper:boolean)=>{
      const x=side*(midX+radius*u);
      const y=baseAt(u)+(upper?.0106:-.0067)*height(u)*k.eye;
      return v(x,y,eyeZ(x,y));
    };
    const cols=close?22:10;
    patch(b,cols,close?8:4,{color:0xffeade,finish:EYE},(_i,_j,u,t)=>{
      const q=2*u-1;
      const p=lidAt(q,false).lerp(lidAt(q,true),t);
      p.z=eyeZ(p.x,p.y);
      return {p,color:mix(0xffefe4,0xc38170,sq(q)*.42),ao:.91-.44*smoothstep(.64,.98,t)};
    },false,side<0);

    const iris=bone(side>0?'irisL':'irisR');
    const rz=.0106*k.eye;
    const center=midX-.0012;
    patch(b,close?54:14,close?11:4,{color:k.iris,finish:CORNEA},(_i,j,u,t)=>{
      const theta=u*TAU,r=rz*(1.0-t*.994);
      const x=center+r*Math.cos(theta),q=(x-midX)/radius;
      const hi=baseAt(q)+.0104*height(q)*k.eye,lo=baseAt(q)-.0066*height(q)*k.eye;
      const y=clampY(midY+.0019+r*Math.sin(theta),lo,hi);
      const z=eyeZ(x*side,y)+.00082+.0019*(1-r/rz);
      // A darker limbal ring, short radial fibres, a warm collarette
      // and the reflected band of sky underneath the pupil.
      const lower=smoothstep(midY+.004,midY-.006,y);
      const strand=Math.sin(19*theta+.7*t)*.15+Math.cos(12*theta-1.7*t)*.09;
      let color=tint(k.iris,1.12+.46*lower+strand);
      color=mix(color,0xc78346,gauss((t-.39-strand*.21)/.082)*(.16+.35*lower));
      color=mix(color,0xa5eedf,.19*lower*gauss((t-.214)/.141));
      color=mix(color,0x170f24,1-smoothstep(.014,.195,t));
      color=mix(color,0x0a0b16,smoothstep(.421,.558,t));
      const ao=1-.57*smoothstep(midY+.001,midY+.014,y);
      return {p:v(x*side,y,z),color,ao};
    },true,side<0);

    if(close){
      const xG=side*center-.0034, yG=midY+.0058;
      stud(b,xG,yG,eyeZ(xG,yG)+.003,.00162,{color:0xe2fcff,emissive:1.05},.57);
      const xB=side*center+.0032,yB=midY-.0019;
      stud(b,xB,yB,eyeZ(xB,yB)+.0029,.00074,{color:0xa6f3fa,emissive:.34},.52);
    }
    b.bone=lid;
    const edge={color:mix(L.hair,0x20131c,.69)};
    for(const upper of [true,false]){
      const line=Array.from({length:cols+1},(_,i)=>{
        const p=lidAt(i*2/cols-1,upper);p.z+=.0014;return p;
      });
      sweep(b,line,t=>({w:(upper?.00215:.00086)*(.25+.89*Math.sin(Math.PI*t*.92))*(k.lashes?1.15:1),d:upper?.00175:.001}),
        upper?edge:{color:mix(umber,0x42292e,.48)},5,v(0,1,0));
      if(close&&!upper){
        // Broken wet rim catches the skylight at the edge of the lid.
        const rim=line.slice(3,cols-4).map(p=>p.clone().add(v(0,.00086,.00058)));
        sweep(b,rim,t=>({w:.00028+.00016*Math.sin(Math.PI*t),d:.00034}),{color:0xe3a497,finish:CORNEA},4,v(0,1,0));
        const inner=line[0];
        ellipse(b,inner.x+side*.001,inner.y-.0004,inner.z+.0001,.0021,.00107,.00083,skin(mix(warm,0xbe4a52,.57)),7,4);
      }
      if(close&&upper&&k.lashes){
        for(const u of [.41,.57,.71,.84,.93]){
          const root=lidAt(u,true);
          const q=root.clone().add(v(side*.004,.002,.002));
          sweep(b,[root,q,q.clone().add(v(side*.003,.004,.001))],t=>({w:.00129*(1.05-t)}),edge,4,v(0,1,0));
        }
      }
      if(close){
        // Lid rolls meet the cheek. The outer edge stays attached when
        // the innermost vertices close over the eye.
        patch(b,cols,4,skin(warm),(i,j,u,t)=>{
          const p=line[i].clone();
          p.y+=t*(upper?.009:-.005)*(.64+.36*height(2*u-1));
          p.z=p.z*(1-t)+(zAt(p.x,p.y)+.0004)*t+.0015*Math.sin(t*Math.PI);
          return {p,bone:j>=3?head:lid,ao:1-.13*(1-t),color:mix(umber,L.skin,.38+.62*t)};
        },false,(side<0)===upper);
      }
    }
    b.bone=bone(side>0?'browL':'browR');
    const brows=Array.from({length:12},(_,i)=>{
      const u=i/11,x=side*(.016+.055*u)*k.broad;
      const y=1.635+.007*Math.sin(Math.PI*u)-.004*u+tilt*(u-.35)*.041-.005*k.age;
      return v(x,y,zAt(x,y)+.002);
    });
    sweep(b,brows,t=>({w:.0034*k.brow*(.047+Math.pow(1-t,.64))*(.25+.95*smoothstep(0,.32,t)),d:.0017}),
      {color:mix(L.hair,0x351f20,.51),finish:HAIR},6,v(0,1,0));
    if(close){
      for(let j=0;j<16;j++){
        const a=brows[Math.floor(j*.53)];
        const rise=(1-j/15)*.0059;
        const offset=.00135*(j%2);
        const shade=mix(L.hair,0x34202b,.56+.15*Math.sin(j*4.3));
        b.pole(v(a.x+offset*side,a.y-.0017,a.z+.0012),
          v(a.x+side*(.004+.00024*j),a.y+rise,a.z+.00168),.00046,4,{color:shade},.00012);
      }
    }
    if(L.eyepatch&&side<0){
      b.bone=head;
      ellipse(b,-midX,midY,.106,.032,.025,.008,{color:0x2d2029},16,8);
      piping(b,v(-.094,1.636,.04),v(-.059,1.618,.121),v(-.015,1.612,.115),.004,{color:0x3f2f2e});
    }
    void iris;
  }
  // Cupid's bow, a shaded parting and a soft lower vermilion.
  b.bone=head;
  const wL=.0284*(1+(k.jaw-1)*.34);
  const lipShade=mix(warm,k.name==='vane'?0x76172e:0xa84143,k.lashes?.74:.53);
  const lipCurve=(u:number)=>1.539-.0008*gauss(u/.34)+k.smile*.0063*sq(u)+.00074*u;
  const lips=close?26:12;
  const jaw=bone('jaw');
  if(close){
    // The parting joins the two lips, staying closed at the corners.
    // As the jaw drops, uncover a sliver of shaded enamel on the inside.
    patch(b,lips,1,{color:0x4b1c26},(_i,j,u)=>{
      const q=2*u-1,x=wL*q,y=lipCurve(q),f=1-q*q;
      return {p:v(x,y+(j?.0003:-.00066)*f,zAt(x,y)+.0016+.0014*f),
        bone:j?head:jaw,color:j?0x3c1722:0x7a2938,ao:.74};
    });
    patch(b,lips,1,{color:0xdab2a5},(_i,j,u)=>{
      const q=(2*u-1)*.73,x=wL*q,y=lipCurve(q),f=1-q*q;
      return {p:v(x,y-(j?.00022:.00224)*(1-(2*u-1)**2),zAt(x,y)+.00173+.00175*f),
        color:mix(0x6b3938,j?0xa37665:0xe7d0b6,f*f),ao:.84};
    });
  }
  for(const upper of [true,false]){
    b.bone=upper?head:jaw;
    patch(b,lips,4,{color:lipShade,finish:LIP,sss:.1},(_i,_j,u,t)=>{
      const q=2*u-1,x=wL*q, fullness=1-q*q;
      const lift=(upper?.0049+.0018*gauss((Math.abs(q)-.31)/.18):-.0063)*k.lips;
      const y=lipCurve(q)+lift*fullness*t;
      const z=zAt(x,y)+.0012+fullness*(.0026*(1-t)+.0030*Math.sin(Math.PI*t));
      return {p:v(x,y,z),color:mix(upper?lipShade:mix(lipShade,L.skin,.28),L.skin,t**3),ao:upper?.77:.94};
    },false,!upper);
  }
  b.bone=head;
  const line=Array.from({length:lips+1},(_,i)=>{
    const q=i*2/lips-1,x=wL*q,y=lipCurve(q);
    return v(x,y,zAt(x,y)+.00175+.0035*(1-q*q));
  });
  sweep(b,line,t=>({w:.00034+.00087*Math.sin(Math.PI*t),d:.0011}),{color:0x642e32},5,v(0,1,0));
  b.bone=head;
}
const clampY=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
