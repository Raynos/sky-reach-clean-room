import type { Vector3 } from 'three';
import type { MeshBuilder } from '../../util/meshBuilder';
import { Rng } from '../../util/rng';
import { type BoneSetter, HAIR, TAU, curve, leather, metal, mix, patch, piping, stud, sweep, tint, v } from './shape';

const {sin,cos,PI}=Math;
const bandAngle=.617,endAt=PI-bandAngle;
const bandWidth=(t:number)=>.118+.014*t+.006*sin(t*PI);
const bandDepth=(t:number)=>.16+.011*t;
const bandY=(t:number)=>1.707-.083*t+.006*sin(t*4.1);

/** Compress the hair against the inside of the band, including flyaways.
 * The locks fan back out past each edge of the leather. */
function underStrap(p:Vector3){
  if(p.y>1.757||p.y<1.567)return p;
  const theta=Math.abs(Math.atan2(p.x/.128,(p.z+.014)/.163));
  const t=Math.max(0,(theta-bandAngle)/endAt);
  const a=Math.max(0,Math.min(1,(.047-Math.abs(p.y-bandY(t)))/.027));
  const q=Math.min(1,(.948/Math.hypot(p.x/bandWidth(t),(p.z+.014)/bandDepth(t))));
  const u=1+(q-1)*a*a*(3-2*a);
  p.x*=u;p.z=(p.z+.014)*u-.014;
  return p;
}

/** The Warden cuts her hair at the jaw so the buckle goes on over it.
 * The band presses a part into the sides. A lock curled over the right
 * cheek and a tiny brass-bound braid on the left break the symmetry. */
export function pilotHair(b:MeshBuilder,bone:BoneSetter,base:number,close:boolean){
  const head=bone('head');
  const swing=bone('hair');
  b.bone=head;
  const rng=new Rng(271377);
  const hair={color:base,finish:HAIR};
  const light=mix(base,0xee9d52,.34),low=mix(base,0x26162b,.52);
  // Each curl follows two tangents. Its ridges run along the length of the
  // lock. Stronger flutes live on the inside where the hair turns back.
  function lock(a:Vector3,d:Vector3,c:Vector3,z:Vector3,normal:Vector3,size:number,shade:number,loose=false){
    const S=close?10:6, steps=close?10:5;
    const ctr=(t:number)=>{
      const q=1-t;
      return a.clone().multiplyScalar(q*q*q).addScaledVector(d,3*q*q*t).addScaledVector(c,3*q*t*t).addScaledVector(z,t*t*t);
    };
    const twist=rng.range(-.31,.39),phase=rng.next()*TAU;
    function basis(t:number){
      const dir=ctr(t+.006).sub(ctr(t-.006)).normalize();
      const axis=v().crossVectors(dir,normal).normalize().applyAxisAngle(dir,(t-.38)*twist);
      const outside=v().crossVectors(axis,dir);
      return {center:ctr(t),axis,outside};
    }
    const path=Array.from({length:steps+1},(_,i)=>basis(i/steps));
    const thickness=(t:number)=>.012+(.66+.41*sin(PI*t))*(1-t**2.64);
    const sample=(i:number,u:number,w=1)=>{
      const {center,axis,outside}=path[i],t=i/steps;
      const r=size*thickness(t);
      const fibre=1+.066*cos(5*u+.41*t+phase);
      return underStrap(center.clone().addScaledVector(axis,r*sin(u)*w).addScaledVector(outside,.52*r*cos(u)*w*fibre));
    };
    b.bone=loose?swing:head;
    patch(b,S,steps,hair,(_,j,u,t)=>{
      const rad=u*TAU;
      const crest=.5+.5*cos(5*rad+phase+t);
      const value=Math.max(0,cos(rad)*.34)+.26*crest+.29*t;
      return {p:sample(j,rad),color:tint(mix(low,shade,value),.87+.24*t),ao:.63+.37*sin(2*t)};
    },true,true);
    if(!close)return;
    // Two or three fine ribbons rise above each mass and taper back in.
    // The finest strands get a slightly longer, wind-separated end.
    for(let j=0;j<(size<.015?1:3);j++){
      const angle=j*.65-.62+rng.range(-.16,.16);
      const points=path.map(({axis},i)=>{
        const t=i/steps;
        return sample(i,angle+.21*sin(t*4+phase),1.05).addScaledVector(axis,(j-1)*size*.25*t*t);
      });
      const tone=j===1?mix(light,shade,.55):mix(shade,low,.47);
      sweep(b,points,t=>({w:size*(.003+.035*sin(PI*t)),d:.00048,ao:.69+.31*t}),{color:tone,finish:HAIR},3,path[3].axis);
    }
  }
  // Locks below the goggle strap. The low layer covers the neck except
  // for a notch on the right. Outer ends turn up and catch the wind.
  const n=close?27:17;
  for(let i=0;i<n;i++){
    const a=1.01+(TAU-2.02)*i/(n-1)+rng.range(-.039,.042);
    const s=sin(a),c=cos(a);
    const lift=.028*Math.abs(s)+rng.range(-.022,.021);
    const out=.158+.012*sin(3*a);
    const tint1=mix(base,light,rng.range(.19,.79));
    const len=1.459+lift+.026*(.5+.5*sin(a*5.74));
    const e=v(s*out+.019,len,.161*c-.093);
    if(Math.abs(s)>.87){e.z+=.043;e.x-=s*.033;}
    lock(v(.087*s,1.691,.116*c-.021),v(.138*s,1.617,.165*c-.027),v(.134*s-.016,1.547+lift*.33,.149*c-.051),e,
      v(s,-.04,c),(.024+.004*cos(i*1.9))*(close?1:1.29),tint1,true);
    if(close&&i%2){
      const tip=e.clone().add(v(.014*s,.053-.022*cos(i*3.1),-.012));
      lock(v(.111*s,1.644,.136*c-.024),v(.136*s,1.575,.178*c-.041),
        e.clone().add(v(.041*s,.064,-.023)),tip,v(s,.21,c),.009,light,true);
    }
  }
  // Sweep the top away from a slightly off-centre leather bridge.
  for(let i=0;i<(close?21:11);i++){
    const a=(.71+i/(close?20:10)*4.85);
    const s=sin(a),c=cos(a);
    const r=rng.next();
    lock(v(.019,1.725,.055),v(.001+.062*s,1.805+.033*r,.013+.084*c),v(.124*s,1.777,.142*c-.006),
      v(.104*s+.018,1.651+.018*r,.122*c-.049),v(s,.75,c),.021+.011*r,mix(base,light,.3+.54*r));
  }
  for(let i=0;i<5;i++){
    const u=i/4;
    lock(v(.026,1.742,.068),v(.018-u*.037,1.84-.012*u,.055),v(-.048+.12*u,1.796,-.057),
      v(-.08+.137*u,1.741,-.118),v(0,.99,.27),.013+.005*u,mix(light,base,u));
  }
  // Curved bangs. Two passes meet below the strap and turn out at
  // different heights, clear of the moving upper lids.
  for(let i=0;i<12;i++){
    const u=i/11,s=i<8?-1:1;
    const x=s<0?-.109+.134*(i/7):.046+(i-8)*.018;
    const y=s<0?1.573+.104*Math.pow(i/7,.71):1.66-.068*(i-8)/3;
    const depth=.132-.046*(x/.102)**2;
    const dir=v(.38*s,.05,1);
    lock(v(.035,1.731,.057),v(.031+s*.036,1.698,.119),v(x-s*.017,1.643+.012*sin(u*4),depth+.018),
      v(x,y,depth+.003),dir,.013+.010*sin(PI*u),i===3?light:mix(base,light,rng.next()*.7));
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const q=.087+.006*j;
      lock(v(.065*s,1.702,.074),v(s*.122,1.649,.081-.006*j),v(s*(.124-.005*j),1.561,.036-.008*j),
        v(s*q,1.526+.015*j,.052-.019*j),v(.82*s,0,.56),.014-(j%2)*.006,j===1?light:base);
    }
  }
  // A pressed ridge above the strap with a few fine looping flyaways.
  if(close)for(let i=0;i<14;i++){
    const s=i%2?-1:1;
    const x=s*rng.range(.041,.102),y=1.813+rng.next()*.044;
    const at=v(x*.24,1.769,.039);
    const sweepMid=v(x,y,-.005);
    const tail=v(x+.052*s,1.721+.058*sin(i*1.22),-.096-.029*sin(i*2.3));
    const points=curve(at,sweepMid,tail,14);
    sweep(b,points,t=>({w:.00165*(.018+sin(PI*t)**.9),d:.0009*(1-t)}),{color:mix(base,light,rng.next()),finish:HAIR},4);
  }
  // The plait rests behind the left ear. The brass crimp travels with it.
  b.bone=swing;
  for(let i=0;i<3;i++){
    const plait=Array.from({length:36},(_,j)=>{
      const u=j/35;
      const theta=u*PI*6+i*TAU/3;
      return v(.132+.011*sin(4*u)+.005*sin(theta),1.623-.184*u,-.061-.059*u+.008*cos(theta));
    });
    sweep(b,plait,t=>({w:.0056*(1-.51*t),d:.0042,color:mix(base,i===2?light:low,t*.76)}),hair,close?6:4);
  }
  const brass=metal(0xf3b953);
  b.push().translate(.126,1.448,-.115).rotateX(.34);
  b.cyl(.011,.0085,.026,10,brass);
  b.ring(.0105,.002,4,10,leather(0x803c29));
  b.pole(v(0,-.01,0),v(-.003,-.057,-.018),.008,8,hair,.00025);
  stud(b,.01,0,0,.003,brass);b.pop();
  b.bone=head;
}

/** The curved strap sits above the ends of the crown locks and compresses
 * the nape. Individually cut slots finish at a real buckle. */
export function pilotBand(b:MeshBuilder,shade:number,close:boolean){
  const trim=metal(0xe4a85e);
  const hide=leather(shade);
  const at=(s:number,t:number,h:number,d=0)=>{
    const a=bandAngle+endAt*t;
    const q=sin(a),c=cos(a);
    const span=bandWidth(t);
    return v(s*(span+d)*q,bandY(t)+h,(bandDepth(t)+d)*c-.014);
  };
  for(const s of [-1,1]){
    const line=Array.from({length:21},(_,i)=>at(s,i/20,0));
    // A soft roll under the leather bridges the gaps between the locks.
    sweep(b,line.map((_,i)=>at(s,i/20,0,-.016)),()=>({w:.026,d:.016}),{color:0x442530,finish:HAIR},10,v(0,1,0));
    sweep(b,line,()=>({w:.019,d:.0053}),hide,10,v(0,1,0));
    if(!close)continue;
    for(const h of [-.014,.014]){
      const edge=line.map((_,j)=>at(s,j/20,h,.0041));
      sweep(b,edge,.00142,leather(mix(shade,0xf5cc79,.46)),4);
      for(let j=0;j<16;j++){
        const t=(j+.22)/16;
        b.pole(at(s,t,h,.0048),at(s,t+.035,h,.0048),.00073,4,leather(0xd6a768));
      }
    }
    for(const t of [.197,.449,.81]){
      const q=at(s,t,0,.0082);
      b.push().translate(q.x,q.y,q.z).rotateY(s*(bandAngle+endAt*t)).rotateZ(.18*s);
      b.box(.012,.047,.006,trim);
      b.box(.006,.041,.006,leather(0x62322c),0,0,.0007);
      for(const h of [-.015,.015])stud(b,0,h,.005,.0034,trim);
      b.pop();
    }
    piping(b,at(s,.20,0),v(.148*s,1.655,.068),v(.156*s,1.61,-.004),.0042,trim);
  }
}
