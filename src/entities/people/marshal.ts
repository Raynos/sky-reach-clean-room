import type { MeshBuilder } from '../../util/meshBuilder';
import { TAU, cloth, ellipse, leather, loft, metal, patch, stud, sweep, v } from './shape';

type Front=(y:number,x:number)=>number;
const gold=metal(0xdb9438), rim=metal(0xffdb80), copper=metal(0x924325);
const lacquer=metal(0x193349), sky=metal(0x29bac5), ribbon=cloth(0xaf2831);
const ivory=cloth(0xffe5b5), midnight=cloth(0x152941);

/** The sun and three flight feathers recur in the weave on her back.
 * A dented badge with an inset stone, worn in relief on both shoulders. */
function device(b:MeshBuilder,close:boolean,tilt=0){
  ellipse(b,0,0,0,.027,.027,.007,copper,12,6);
  ellipse(b,0,0,.004,.022,.022,.007,lacquer,12,5);
  b.torus(.022,.003,5,16,rim,0,0,.006);
  b.push().rotateZ(.7854)
    .box(.021,.021,.005,gold,0,0,.012).box(.014,.014,.006,sky,0,0,.014).pop();
  if(!close)return;
  stud(b,-.003,.004,.017,.0025,rim);
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const ay=.015-.012*i, len=.061-.007*i;
    patch(b,6,3,i===1?gold:rim,(_x,_y,u,t)=>{
      const x=.022+(len-.022)*u;
      const y=ay+.022*u*u-.010*(1-u*u)*t;
      return {p:v(x*side,y,.010+.002*Math.sin(t*Math.PI)+tilt*u-.006*u*u),ao:.62+.38*(1-t)};
    },false,side>0);
  }
}

export function marshalCoat(b:MeshBuilder,front:Front,close:boolean){
  const point=(x:number,y:number,z=0)=>v(x,y,front(y,x)+z);
  // Pleated linen, a ribbon standing clear of the shirt and its slide.
  for(let i=-2;i<=2;i++){
    const pleat=Array.from({length:9},(_,j)=>{
      const t=j/8;
      return point(i*(.005+.012*t),1.263+.156*t,.004+.003*Math.sin(t*4+i));
    });
    sweep(b,pleat,t=>({w:.005+.004*t,d:.004}),ivory,5);
  }
  loft(b,[[1.389,.116,.118,0,.005],[1.406,.117,.124,0,.006],
    [1.434,.111,.117,0,.003],[1.457,.104,.104,0,-.002],[1.461,.083,.089,0,-.006]],
    close?32:15,ribbon,(p,a,_t,j)=>{
      p.y-=.015*Math.max(0,Math.cos(a))**2+.011*Math.sin(a+j*.31);
      return {color:j===0?0x631c24:j===3?0xe45632:0xb82c26};
    });
  const tie=Array.from({length:9},(_,j)=>{
    const t=j/8;
    return point(-.007*Math.sin(t*4),1.244+.155*t,.014+.005*Math.sin(6*t)+.003*t);
  });
  sweep(b,tie,t=>({w:.001+.019*Math.min(1,t*5)+.004*Math.sin(t*5),d:.007}),ribbon,8);
  b.push().translate(0,1.361,front(1.361,0)+.031).rotateX(-.19).rotateZ(-.04);
  device(b,close,.013);
  b.pop();
  // One loop of twisted bullion through the right lapel, hung from
  // behind the shoulder. Keep the knife and the kite cord side clear.
  const braid=(t:number,lift:number,off:number)=>{
    const x=-.069-.114*t;
    const y=1.291+.132*t-.106*Math.sin(Math.PI*t)+lift;
    return point(x,y,.015+off+.030*Math.pow(t,3));
  };
  for(const j of [0,1]){
    const cord=Array.from({length:23},(_,i)=>braid(i/22,j*.011*(.7+Math.sin(i*.142)),0));
    sweep(b,cord,.0053,j?gold:copper,6);
    if(close){
      const twist=cord.map((p,i)=>v(p.x+.0036*Math.cos(i*2.6),p.y+.002*Math.cos(i*2.6),p.z+.0048*Math.sin(i*2.6)));
      sweep(b,twist,.0024,rim,4);
    }
  }
  const ferrule=braid(1,.003,.007);
  stud(b,ferrule.x,ferrule.y,ferrule.z,.013,rim,.85);
  const start=braid(0,0,.003);
  stud(b,start.x,start.y,start.z,.012,gold,.9);
  if(!close)return;
  // Enamel service bars on the unarmoured side.
  for(let j=0;j<3;j++){
    const y=1.343-j*.016, x=-.113;
    b.push().translate(x,y,front(y,x)+.013).rotateY(-.44).rotateZ(.17)
      .box(.072,.013,.009,leather(0x452433))
      .box(.070,.011,.007,gold,0,0,.003)
      .box(.065,.007,.004,[ribbon,ivory,sky][j],0,0,.006);
    for(const s of [-1,1])b.box(.004,.008,.003,rim,s*.020,0,.008);
    b.pop();
  }
}

/** The old sun plate sits on the pinned sleeve. The other shoulder is
 * layered felt, cord and polished rank tabs. Both follow the upper arm. */
export function marshalSleeve(b:MeshBuilder,x:number,f:number,pinned:boolean,close:boolean){
  if(pinned){
    b.push().translate(x+.019*f,1.405,.101*f).rotateY(.23).rotateX(-.28);
    device(b,close,-.005);
    b.pop();
    if(close){
      for(const j of [0,1]){
        const rail=Array.from({length:33},(_,i)=>{
          const a=TAU*i/32;
          return v(x+(.086-j*.013)*f*Math.sin(a)-.003-j*.014,1.411+j*.032+.008*Math.sin(a),(.096-j*.010)*f*Math.cos(a));
        });
        sweep(b,rail,.0035,j?rim:copper,5);
      }
    }
    return;
  }
  const path=(a:number,t:number)=>{
    const d=Math.max(0,t-.55)/.45;
    return v(x-.094*f*(1-.79*d*d)*Math.sin(a)+.032*d,1.342+.111*t-.017*Math.sin(a)*t+.010*Math.sin(a),.098*f*(1-.68*d*d)*Math.cos(a));
  };
  patch(b,close?24:12,8,midnight,(_i,j,u,t)=>({p:path(u*TAU,t),color:j===0?0x542428:j===1?0xcd3425:0x193153}),true,true);
  for(const t of [.04,.22,.58]){
    const hoop=Array.from({length:25},(_,i)=>path(i*TAU/24,t));
    sweep(b,hoop,t===.22?.005:.003,t===.22?gold:rim,5);
  }
  if(close){
    for(let i=0;i<3;i++){
      const line=Array.from({length:14},(_,j)=>path((j/13)*1.50-.65,.32+.17*i+.078*Math.sin(j*Math.PI/13)));
      sweep(b,line,.0046,i===1?rim:gold,5);
    }
  }
}
