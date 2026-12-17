/** Tam's folding fans. The sun, birds and ink scrolls live on the
 * concertina folds, with the same print repeated on the reverse silk. */
import { BufferAttribute, DynamicDrawUsage, type Mesh, type Object3D } from 'three';
import { KIND, type MeshBuilder, type Paint } from '../util/meshBuilder';
import { smoothstep } from '../util/noise';
import { cloth, ellipse, leather, loft, metal, mix, patch, piping, stud, sweep, tint, v } from './people/shape';
import { landscape } from './fanPrints';
import type { FanStyle } from './weapons';

const {sin,cos,PI,abs}=Math;
const sample=<T>(steps:number,f:(t:number)=>T)=>Array.from({length:steps+1},(_,i)=>f(i/steps));
const gold=metal(0xe4a556),pale=metal(0xffdf8f),bronze=metal(0x844826);
const handle=leather(0x642e27);

/** The cut of the outer silk changes with the wind woven into it.
 * Reach has three winds, and only the old reed fan is hand painted. */
export function fanSilk(b:MeshBuilder,S:FanStyle,R:number,spread:number){
  const reed=S.print==='reed',dawn=S.print==='dawn',storm=S.print==='feather';
  const mark=S.print;
  const painted=!!mark&&['orchard','horn','moss','lantern','bellsong','moth','crow','heights'].includes(mark);
  const folds=mark==='horn'||mark==='moss'?8:reed||mark==='orchard'||mark==='moth'?10:12;
  const hem=mark==='orchard'?0x713425:mark==='moss'?0x174734:mark==='horn'?0x602622:mark==='lantern'?0x591835:
    mark==='moth'?0x401c4d:mark==='heights'?0x66143d:reed?0x23685c:storm?0x302050:dawn?0x98273d:0x153958;
  const ink=reed?0x193340:storm?0x25203d:dawn?0x802038:0x0e4258;
  const light=dawn?0xffcf66:storm?0xb9e2ff:reed?0xf5c361:0xf7fdff;
  const silk=cloth(S.cloth[1],.61);
  const glow:Paint=S.glow?{color:S.edge,kind:KIND.glow,emissive:S.glow*.72}:metal(S.edge);
  const weave=(u:number,r:number,offset=0)=>{
    const a=spread*(u-.5),t=u*folds;
    const q=1-abs(2*((t%1+1)%1)-1);
    const z=R*(.008+.028*r)*(.91-q*1.87);
    const p=R*r;
    return v(sin(a)*p,cos(a)*p,z+offset);
  };
  const lip=(u:number)=>{
    const q=Math.sin(u*folds*PI)**2;
    const depth=storm?.092:dawn?.051:reed?.021:.069;
    const tip=storm?.049*cos(PI*folds*u):dawn?.038*cos(PI*folds*u):0;
    if(mark==='moth')return .94+.101*sin(PI*u*3)**2-.041*cos(4*PI*u)-.041*q;
    if(mark==='crow')return 1.022-.145*q-.076*abs(2*u-1)+.032*sin(u*PI*6);
    if(mark==='horn')return .996-.103*q-.065*sin(2*PI*u)**2+.095*cos(2*PI*u);
    if(mark==='moss')return 1.062-.147*q-.09*abs(u*2-1);
    if(mark==='lantern')return .92+.107*cos(PI*3*u)**2-.032*q;
    if(mark==='bellsong')return .968+.041*cos(PI*6*u)-.022*q;
    if(mark==='heights')return .962+.062*cos(u*6*PI)-.052*q;
    if(mark==='orchard')return .973-.026*cos(6*PI*u)+.036*q;
    return .991-depth*q+tip+.015*cos(2*PI*u);
  };
  // Each valley gets its own normal on each side of the fold. Dye
  // darkens at the lashing, then fades out to rice silk at the top.
  for(let j=0;j<folds*2;j++){
    const slope=j%2;
    const pigment=slope?.87:1.04;
    const h=(x:number)=>(j+x)/(folds*2);
    patch(b,3,13,silk,(_i,i,x,t)=>{
      const u=h(x),r=.274+t*(lip(u)-.274);
      const edge=i>=12;
      const body=mix(S.cloth[0],S.cloth[1],Math.min(1,.12+1.13*sin(.12+3*t)));
      const tone=edge?hem:i===11?mix(hem,light,.29):i===0?hem:body;
      return {p:weave(u,r),color:tint(tone,pigment),ao:.68+.28*Math.min(1,3.6*t)};
    });
    for(const side of [-1,1]){
      for(const [k,r] of [[.314,.012],[.362,.006],[.886,.011]]){
        patch(b,4,1,k===.886?gold:cloth(ink),(_i,_j,x,t)=>({
          p:weave(h(x),k+r*t+.015*sin(PI*h(x)*4),.0017*side)
        }),false,side<0);
      }
    }
  }
  const tip=(t:number)=>weave(t,lip(t));
  sweep(b,sample(folds*8,tip),.0068,gold,6);
  if(S.glow)sweep(b,sample(folds*8,u=>weave(u,lip(u)-.047)),.0043,glow,5);
  for(let i=0;i<=folds;i++){
    const u=i/folds;
    const outer=i===0||i===folds;
    const size=outer?.0141:.0085;
    const end=lip(u);
    const ridge=sample(12,t=>weave(u,.013+(end+.019)*t,.0028));
    sweep(b,ridge,t=>({w:size*(1.07-.54*t),d:size*(.64-.20*t),color:tint(S.rib,.75+.29*t)}),leather(S.rib),7);
    if(outer){
      const line=sample(13,t=>weave(u,.11+.9*t,.009));
      sweep(b,line,.0035,pale,5);
    }
    for(const r of [.258,.310,end+.008]){
      const p=weave(u,r,.004);
      ellipse(b,p.x,p.y,p.z,outer?.014:.009,outer?.014:.009,.011,r<.29?bronze:gold,8,5);
    }
    if(outer||S.glow){
      const p=weave(u,end+.009,.001);
      b.push().translate(p.x,p.y,p.z).rotateZ(-spread*(u-.5));
      b.push().rotateZ(PI*.25).box(.023,.023,.013,gold,0,0,.002).pop();
      stud(b,0,0,.009,.008,glow);
      b.pop();
    }
  }
  // An offset rising sun, bleeding over four pleats. Fit each mark
  // to the physical folds. Sampling a straight line would cut the silk.
  for(const s of [-1,1]){
    const project=(x:number,y:number,d=.004)=>{
      const u=.5+Math.atan2(x,y)/spread;
      return weave(u,Math.hypot(x,y),d*s);
    };
    if(painted){
      landscape(b,s,project,S,hem,glow);
      continue;
    }
    const skyX=reed?-.187:0,skyY=.587;
    const disc=(u:number,t:number)=>{
      const x=u*2-1;
      const h=.162*sqrt1(x);
      return project(skyX+.162*x,skyY+h*(2*t-1));
    };
    patch(b,38,11,cloth(reed?0xdd5633:light,.32),(_i,_j,u,t)=>({
      p:disc(u,t),color:mix(reed?0xe14c35:hem,light,t*.83)
    }),false,s<0);
    const halo=sample(75,t=>project(skyX+.172*sin(t*2*PI),skyY+.172*cos(t*2*PI),.006));
    sweep(b,halo,.0031,reed?gold:glow,4);
    if(!reed){
      for(let i=0;i<10;i++){
        const a=i*.2*PI;
        const mark=sample(5,t=>project(skyX+(.043+.081*t)*sin(a-.25*t),skyY+(.043+.081*t)*cos(a-.25*t),.008));
        sweep(b,mark,t=>({w:.003+.006*sin(t*PI),d:.002}),metal(hem),4);
      }
    }
    // Arm-long clouds, fine lines of gold and three ink swallows.
    for(let n=0;n<5;n++){
      const m=n%2?1:-1;
      const span=[.68,.43,.47,.39,.52][n];
      const u0=m>0?.978:.022;
      const dir=m>0?-1:1;
      const at=(t:number)=>.438+n*.054+.051*sin(t*6.3+.31*n)+.029*sin(10*t+n);
      patch(b,54,3,cloth(n===2?0xffefbb:n<2?hem:mix(hem,S.cloth[1],.43),.28),(_i,_j,t,q)=>{
        const u=u0+dir*span*t;
        const width=(.06-.006*n)*(.02+sin(PI*t)**.60);
        return {p:weave(u,at(t)+width*(q-.5),s*(.006+.0008*n))};
      },false,s*dir<0);
      const stroke=sample(54,t=>weave(u0+dir*span*t,at(t)+.023*sin(PI*t)**.60,s*(.008+.0008*n)));
      sweep(b,stroke,.0021,pale,4);
    }
    for(const [x,y,r,tilt] of [[.114,.698,.112,.12],[.34,.567,.067,-.45],[-.453,.506,.08,.68]]){
      const fly=(a:number,c:number)=>project(x+r*(a*cos(tilt)-c*sin(tilt)),y+r*(c*cos(tilt)+a*sin(tilt)),.016);
      for(const d of [1,-1]){
        const sweepUp=sample(10,t=>fly(d*(t*.94+t*t*.1),.135*t+.41*t**4));
        sweep(b,sweepUp,t=>({w:r*(.105+.057*sin(PI*t))*(1-.98*t**2),d:.0025}),cloth(ink),6,v(0,1,0));
        sweep(b,sample(5,t=>fly(d*.26*t,-.06-.49*t)),t=>({w:r*.10*(1-.9*t),d:.0016}),cloth(ink),4);
      }
    }
  }
  // Silk cord, copper hoops, windglass eye and hand-wrapped grip.
  loft(b,[[-.235,.02,.018],[-.227,.027,.024],[-.213,.022,.021],[-.092,.022,.022],[-.055,.03,.029],[-.021,.025,.024]],14,handle);
  for(let i=0;i<9;i++){
    b.push().translate(0,-.22+i*.017,0).rotateZ(.18).rotateX(PI/2)
      .torus(.0225,.0034,5,14,i===0||i===8?gold:leather(tint(0x953421,1+i*.019))).pop();
  }
  ellipse(b,0,0,0,.054,.057,.037,bronze,16,9);
  for(const z of [-1,1]){
    b.torus(.042,.0064,6,22,pale,0,0,.026*z);
    stud(b,0,0,.032*z,.031,metal(hem));
    stud(b,0,0,.044*z,.015,glow);
  }
  piping(b,v(0,-.22,0),v(-.041,-.29,.006),v(-.003,-.316,.03),.005,leather(0x922527));
  for(let i=0;i<9;i++){
    const a=i*2*PI/9;
    const trail=sample(6,t=>v(-.003+.011*t+.04*t*t+t*.028*sin(a),-.32-t*(.082+.013*sin(a)),.03+.024*t*cos(a)));
    sweep(b,trail,t=>({w:.002+.004*sin(PI*t),d:.004}),cloth(i%3?0xda4735:light),4);
  }
  ellipse(b,-.003,-.317,.031,.015,.02,.014,gold);
}
function sqrt1(x:number){return Math.sqrt(Math.max(0,1-x*x))}

/** Preserve each rib's length during the snap. Only the animated mesh
 * owns this data. An idle or stowed fan has no per-frame vertex work. */
const fans=new WeakMap<Object3D,(fraction:number)=>void>();
export function hingeFan(m:Mesh){
  const p=m.geometry.getAttribute('position') as BufferAttribute;
  const n=m.geometry.getAttribute('normal') as BufferAttribute;
  // Props pack four signed bytes per normal. Read the normalized XYZ
  // components before rotating and let setXYZ repack them on upload.
  const base=p.array.slice(),normal=new Float32Array(p.count*3);
  p.setUsage(DynamicDrawUsage);n.setUsage(DynamicDrawUsage);
  const angles=new Float32Array(p.count);
  for(let j=0;j<p.count;j++){
    normal[3*j]=n.getX(j);normal[3*j+1]=n.getY(j);normal[3*j+2]=n.getZ(j);
    const x=p.getX(j),y=p.getY(j);
    if(y>.021)angles[j]=Math.atan2(x,y)*smoothstep(.045,.104,Math.hypot(x,y));
  }
  let last=1;
  fans.set(m,open=>{
    const fold=Math.round(Math.max(.076,Math.min(1,open))*90)/90;
    if(fold===last)return;
    for(let j=0;j<angles.length;j++){
      if(!angles[j])continue;
      const s=sin(angles[j]*(fold-1)), c=cos(angles[j]*(fold-1)),i=3*j;
      p.setXYZ(j,c*base[i]+s*base[i+1],c*base[i+1]-s*base[i],base[i+2]);
      n.setXYZ(j,c*normal[i]+s*normal[i+1],c*normal[i+1]-s*normal[i],normal[i+2]);
    }
    p.needsUpdate=n.needsUpdate=true;
    last=fold;
  });
}
export function openFan(m:Object3D,opening:number){
  fans.get(m)?.(opening);
}

