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
    const fine=size<=.006;
    const S=close?(fine?4:10):5, steps=close?(fine?10:12):5;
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
    const thickness=(t:number)=>.028+(.66+.41*sin(PI*t))*(1-t**2.8);
    const sample=(i:number,u:number,w=1)=>{
      const {center,axis,outside}=path[i],t=i/steps;
      const r=size*thickness(t);
      const fibre=1+.052*cos(5*u+.41*t+phase);
      return underStrap(center.clone().addScaledVector(axis,r*sin(u)*w).addScaledVector(outside,.52*r*cos(u)*w*fibre));
    };
    b.bone=loose?swing:head;
    patch(b,S,steps,hair,(_,j,u,t)=>{
      const rad=u*TAU;
      const crest=.5+.5*cos(5*rad+phase+t);
      const value=.15+Math.max(0,cos(rad)*.39)+.23*crest+.25*t;
      return {p:sample(j,rad),color:tint(mix(low,shade,value),.87+.24*t),ao:.63+.37*sin(2*t)};
    },true);
    if(!close||fine)return;
    // Tapered lines follow the same surface as the lock, down to the tip.
    // Adjacent umber and copper strands make the depth read as it turns.
    for(let j=0;j<(size<.015?1:3);j++){
      const angle=j*.63-.61+rng.range(-.16,.16);
      const tone=j===1?mix(light,shade,.5):mix(shade,low,.48);
      patch(b,1,steps,{color:tone,finish:HAIR},(_,i,u,t)=>{
        const swell=sin(PI*t);
        const a=angle+.19*sin(t*4+phase)+.085*(u-.5)*swell;
        return {p:sample(i,a,1+.049*swell),ao:.72+.28*swell};
      });
    }
  }
  // Locks below the goggle strap. The low layer covers the neck except
  // for a notch on the right. Outer ends turn up and catch the wind.
  const n=close?21:15;
  for(let i=0;i<n;i++){
    const a=1.01+(TAU-2.02)*i/(n-1)+rng.range(-.039,.042);
    const s=sin(a),c=cos(a);
    const lift=.028*Math.abs(s)+rng.range(-.022,.021);
    const out=.158+.012*sin(3*a);
    const tint1=mix(base,light,rng.range(.19,.79));
    const len=1.459+lift+.026*(.5+.5*sin(a*5.74));
    const roll=.024*sin(a*9.13)+.013*cos(a*5.1);
    const e=v(s*out+.019+c*roll,len+.011*cos(a*4.8),.163*c-.091-s*roll);
    if(Math.abs(s)>.87){e.z+=.043;e.x-=s*.033;}
    lock(v(.087*s,1.691,.116*c-.021),v(.14*s,1.608,.171*c-.027),
      v(.145*s-.013-c*roll*.64,1.532+lift*.34,.163*c-.051+s*roll*.41),e,
      v(s,-.04,c),(.032+.005*cos(i*1.9))*(close?1:1.2),tint1,true);
    if(close&&i%2){
      const tip=e.clone().add(v(.021*s+.028*c,.021-.019*cos(i*2.2),-.006-.024*s));
      lock(v(.111*s,1.641,.136*c-.024),v(.134*s,1.573,.18*c-.042),
        e.clone().add(v(.041*s-.022*c,.05,-.018)),tip,v(s,.21,c),.008,light,true);
      lock(v(.117*s,1.619,.143*c-.025),v(.135*s,1.579,.189*c-.047),
        e.clone().add(v(.062*s-.029*c,.029,-.026)),tip.clone().add(v(.015*c,.016,-.004)),v(s,.21,c),.0028,light,true);
    }
  }
  // Sweep the top away from a slightly off-centre leather bridge.
  const layers=close?16:10;
  for(let i=0;i<layers;i++){
    const a=.71+i/(layers-1)*4.85,s=sin(a),c=cos(a);
    const r=rng.next(), bend=.32+.23*cos(a*3.81);
    const join=Math.max(0,(Math.min(a,TAU-a)-bandAngle)/endAt);
    // Angle the comb across the back of the head and bury the ends
    // under the two halves of the headset, down to the V at the clasp.
    lock(v(.019,1.725,.042),v(.002+.074*sin(a-bend),1.799+.019*r,.013+.087*cos(a-bend)),
      v(.159*sin(a-bend*.43),1.768,.179*cos(a-bend*.43)-.014),
      v(.114*s,bandY(join)-.012,.149*c-.014),v(s,.75,c),.028+.012*r,mix(base,light,.32+.43*r));
  }
  if(close){
    for(let i=0;i<6;i++){
      const a=1.87+i*.52, s=sin(a),c=cos(a);
      const q=(Math.min(a,TAU-a)-bandAngle)/endAt;
      const normal=v(s,.28,c);
      const bright=i%2?light:mix(base,light,.48);
      const at=v(.078*sin(a-.7),1.762,.07*cos(a-.7));
      const bulge=v(.174*sin(a-.45),1.777,.196*cos(a-.45)-.009);
      const neck=v(.141*s,1.707,.172*c-.014);
      const tip=v(.11*s,bandY(q)-.006,.14*c-.014);
      lock(at,bulge,neck,tip,normal,.011+i%3*.003,bright);
      lock(at,bulge.clone().add(v(.012*s,.007,.016*c)),neck.clone().add(v(.005*c,.008,-.006*s)),tip,normal,.002,light);
    }
  }
  // Her cowlick is pulled backwards into the strap, then curls out.
  // Four drawn arcs cross the circular crown in two directions.
  const sky=v(0,.74,.69), brow=v(0,0,1);
  lock(v(.036,1.741,.058),v(.008,1.803,.117),v(-.095,1.803,.043),v(-.117,1.718,-.013),sky,.031,mix(base,light,.78));
  lock(v(.024,1.733,.069),v(.013,1.809,.108),v(-.071,1.795,.063),v(-.122,1.745,.026),sky,.016,light);
  lock(v(.019,1.751,.04),v(.032,1.809,.083),v(.116,1.794,.026),v(.121,1.729,-.033),sky,.026,mix(base,light,.53));
  lock(v(.031,1.739,.043),v(-.041,1.842,.015),v(-.013,1.814,-.06),v(.068,1.743,-.113),v(0,1,0),.024,mix(base,light,.69));
  // Sidelong copper fringe. Keep the lower edge above both eyelids and
  // nearly tangent to the curved leather rim under her right eye piece.
  lock(v(.031,1.692,.067),v(-.012,1.671,.106),v(-.082,1.659,.128),v(-.105,1.581,.056),brow,.029,mix(base,light,.61));
  lock(v(.04,1.692,.082),v(.023,1.669,.13),v(-.065,1.683,.137),v(-.096,1.623,.073),brow,.025,mix(base,light,.86));
  lock(v(.03,1.703,.095),v(.012,1.651,.157),v(-.054,1.668,.146),v(-.076,1.623,.093),brow,.015,light);
  lock(v(.035,1.69,.08),v(.075,1.679,.122),v(.1,1.626,.104),v(.097,1.579,.043),brow,.027,base);
  lock(v(.022,1.68,.082),v(.047,1.658,.147),v(.078,1.654,.098),v(.098,1.595,.062),brow,.019,mix(base,light,.67));
  lock(v(.024,1.685,.093),v(.009,1.634,.133),v(-.011,1.636,.146),v(-.043,1.643,.129),brow,.009,light);
  // Curved pieces frame the earrings. A windward lock trails further
  // from the jaw on the side of her bound plait.
  for(const s of [-1,1]){
    const n=v(.84*s,0,.62), tail=s===1?.015:0;
    lock(v(.074*s,1.689,.048),v(.129*s,1.636,.097),v(.105*s,1.558,.033),v(.086*s,1.531,.052),n,.022,base);
    lock(v(.072*s,1.666,.031),v(.128*s,1.615,.102),v(.094*s,1.566,.092),v((.113+tail)*s,1.507-tail,.039),n,.018,mix(base,light,.76),true);
    lock(v(.085*s,1.687,.018),v(.13*s,1.622,.064),v(.096*s,1.541,.057),v(.093*s,1.532,.074),n,.012,mix(light,base,.2));
    if(close){
      lock(v(.078*s,1.658,.07),v(.13*s,1.591,.111),v(.08*s,1.557,.089),v(.121*s,1.518-tail,.056),n,.004,light,true);
      lock(v(.079*s,1.673,.055),v(.112*s,1.624,.112),v(.079*s,1.612,.077),v(.107*s,1.569,.085),n,.003,light);
    }
  }
  if(close){
    lock(v(.033,1.684,.076),v(.006,1.639,.159),v(-.049,1.671,.146),v(-.066,1.635,.115),brow,.0038,light);
    lock(v(.031,1.689,.08),v(.047,1.657,.144),v(.077,1.635,.124),v(.085,1.621,.087),brow,.004,light);
    lock(v(.013,1.776,.069),v(.012,1.802,.111),v(-.121,1.811,.047),v(-.126,1.723,-.023),sky,.0018,light);
    lock(v(.028,1.755,.03),v(.06,1.817,.096),v(.127,1.787,.04),v(.106,1.738,-.044),sky,.0022,light);
  }
  // A pressed ridge above the strap with a few fine looping flyaways.
  if(close)for(let i=0;i<14;i++){
    const s=i%2?-1:1;
    const x=s*rng.range(.041,.102),y=1.803+rng.next()*.045;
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
