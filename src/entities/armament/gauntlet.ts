/** First-person grip. The gloves match the Warden's ordinary model.
 * Root on the heel of a vertical handle, just below the action. */
import type { Group, Vector3 } from 'three';
import { MeshBuilder } from '../../util/meshBuilder';
import { cloth, ellipse, leather, metal, mix, patch, sweep, tint, v } from '../people/shape';
import { brass, cos, edge, type Kit, list, part, PI, sin, splice, tau } from './bench';

const base=0x8a5438;
const chestnut=leather(base), hide=leather(0x623326),reinforced=leather(0x3a2022);
const brassHead=metal(0xb66d3b),strap=leather(0x4a2622);

function horizonDial(b:MeshBuilder,p:Vector3,guard:boolean){
  // The seven-feather mark sits below the two compass hands. The
  // fluted brass edge catches the light halfway through a pump.
  b.push().translate(p.x,p.y,p.z).rotateY(PI-.11).rotateX(-.932).rotateZ(.56);
  b.torus(.031,.0048,7,32,strap);
  b.torus(.029,.0031,8,36,brass,0,0,.0043);
  b.torus(.026,.0013,4,32,edge,0,0,.00566);
  ellipse(b,0,0,.003,.027,.027,.00315,metal(0x125051),24,8);
  for(let i=0;i<36;i++){
    b.push().rotateZ(i*tau/36);
    b.box(.00136,.0019,.003,brassHead,0,.032,.0031);
    b.box(i%3?.00061:.00154,i%3?.00145:.00334,.00065,edge,0,.0231,.006);
    b.pop();
  }
  for(let i=-3;i<=3;i++){
    b.push().rotateZ(i*.218);
    b.tri(v(-.0019,.007,.0064),v(.0019,.007,.0064),v(0,.018-.0015*Math.abs(i),.0064),metal(0x5e9993),true);
    b.pop();
  }
  b.push().rotateZ(-.423);
  for(const d of [1,-1]){
    const tip=v(0,.023*d,.0075);
    for(const s of [1,-1]){
      const ink=d<0?0xef4629:guard?0xabd8f6:0xffdd9e;
      b.tri(tip,v(s*.0047,.001,.007),v(0,0,.0091),metal(tint(ink,s>0?.82:1.12)),true);
    }
  }
  ellipse(b,0,0,.0085,.0037,.0037,.0024,brass);
  b.pop().pop();
}

export function gauntlet(root:Group,side:1|-1,kit:Kit){
  if(!kit||kit==='display')return;
  const b=new MeshBuilder(),s=side;
  const guard=kit==='warden',mail=kit==='courier';
  const dye=guard?0x24445f:mail?0xa7422d:0x2f8a96;
  const trim=guard?brass:leather(0xb26b3d);
  const support=s>0;
  const w=support?.97:1.0;
  // Palm pad and the saddle of the thumb span the back of the handle.
  const pad=(x:number,y:number,z:number,rx:number,ry:number,rz:number,d=chestnut)=>{
    ellipse(b,s*x,y,z,rx,ry,rz,d,14,9);
  };
  pad(.028,-.064,-.005,.026,.052,.039,hide);
  pad(.011,-.052,-.026,.039,.035,.025);
  pad(.031,-.074,-.03,.032,.041,.032,reinforced);
  // Four tapered digits. The firing index reaches a separate trigger.
  for(let i=0;i<4;i++){
    const long=i===0&&!support, r=(.0127-.00083*i)*w;
    const y=-.027-i*.023+(i===3?.002:0);
    const z=.021+(i===1?.005:0)-i*.0043;
    const finger=[
      v(s*.024,y-.011,-.045),v(s*.043,y-.006,-.022),v(s*.041,y-.002,z-.009),
      v(s*.031,y,z+(long?.024:.008)),v(s*.015,y+.0005,z+(long?.033:.015)),
      v(-s*.007,y,z+(long?.026:.014)),v(-s*.023,y-.001,z+(long?.013:.003)),
      v(-s*.028,y-.002,z-(long?.001:.01))];
    const t=1-i*.024;
    sweep(b,finger,(u,j)=>({w:r*(1.19-.39*u),d:r*(1.24-.27*u),
      color:tint(base,(j<2?.57:j===3?1.08:.854)*t),ao:.72+.27*sin(PI*u)}),chestnut,10,v(0,1,0));
    const tip=finger[7];
    pad(tip.x*s,tip.y,tip.z,r*.9,r*.89,r*.91,hide);
    pad(.046,y-.004,z-.022,r*.63,r*.856,.0193,guard?brass:leather(0x9f633d));
    sweep(b,[v(s*.034,y-.002,-.053),v(s*.051,y-.002,-.029),v(s*.052,y-.002,z-.012)],
      .00121,leather(0xd79059),5);
    for(const j of [2,3]){
      const a=finger[j],h=finger[j+1];
      b.pole(v(a.x,a.y+r*.91,a.z).lerp(v(h.x,h.y+r*.93,h.z),.21),
        v(a.x,a.y+r*.91,a.z).lerp(v(h.x,h.y+r*.93,h.z),.73),.00095,5,splice);
    }
  }
  const thumb=[v(s*.042,-.089,-.041),v(s*.022,-.066,-.052),v(-s*.009,-.049,-.049),
    v(-s*.032,-.032,-.031),v(-s*.037,-.013,-.011),v(-s*.032,-.009,.010),v(-s*.024,-.011,.025)];
  sweep(b,thumb,t=>({w:.022-.011*t,d:.026-.014*t,color:mix(0x663027,0xb67844,t)}),chestnut,13);
  pad(-.024,-.011,.025,.011,.012,.012,hide);
  sweep(b,[v(s*.012,-.034,-.065),v(-s*.02,-.025,-.061),v(-s*.041,-.019,-.049),
    v(-s*.049,-.01,-.022),v(-s*.046,-.008,.014),v(-s*.036,-.008,.025)],.00147,leather(0xe9a85b),6);
  // Join the leather to the coloured sleeve with a ruled, tapered cuff.
  // Pin the dial to its upper face. Use the same axes for all the seams.
  const a=v(s*.044,-.079,-.031);
  const direction=v(s*(support?.794:.738),support?-.331:-.531,support?-.559:-.701).normalize();
  const left=direction.clone().cross(v(0,1,0)).normalize(),up=left.clone().cross(direction).normalize();
  const pt=(distance:number,r:number,ang:number)=>a.clone().addScaledVector(direction,distance)
    .addScaledVector(up,r*cos(ang)).addScaledVector(left,r*sin(ang));
  const radius=(t:number)=>.041+.021*t;
  const rows=[[-.018,.026],[.002,.038],[.022,.041],[.028,.044],[.035,.042],[.049,.043],
    [.103,.049],[.133,.053],[.147,.058],[.16,.057],[.175,.059],[.193,.062]];
  patch(b,26,rows.length-1,hide,(_i,j,u)=>{
    const [d,r]=rows[j];
    const ink=[0x321d22,0x623224,0x321d22,0xaf6b38,0x482522,0x733a28,base,base,0x402529,0x482a24,0x9b6039,0x301c20];
    return {p:pt(d,r,tau*u),color:ink[j],ao:.83+.156*cos(u*tau)};
  },true,true);
  const panel=(t:number,ang:number,over=0)=>pt(.043+.108*t,radius(t*.7)+.0047+over,ang);
  patch(b,14,7,guard?metal(0x1c3651):leather(0x54302a),(_i,_j,u,t)=>({
    p:panel(t,(u-.5)*(1.54+t*.42)),color:guard?0x1c3651:tint(0x653528,.83+.17*t)
  }),false,true);
  for(const dir of [-1,1]){
    const hem=(t:number)=>panel(t,dir*(.765+.2*t),.0017);
    sweep(b,list(11,hem),.00251,trim,6);
    for(let j=0;j<8;j++){
      const f=(m:number)=>panel(m,dir*(.638+.192*m),.0014);
      b.pole(f(.058+j*.112),f(.119+j*.112),.00096,4,splice);
    }
    for(const t of [.093,.89]){
      const p=panel(t,dir*.578,.00167);
      b.sphere(.004,8,5,edge,p.x,p.y,p.z);
    }
  }
  for(const [d,r,rim] of [[.037,.042,.0021],[.149,.0565,.0027],[.175,.059,.0037]]){
    sweep(b,list(26,t=>pt(d,r,t*tau)),rim,d>.17?brass:trim,6,direction);
  }
  if(support)horizonDial(b,panel(.479,-.021,.0046),guard);
  else {
    for(let j=0;j<3;j++){
      const start=panel(.19,.316-j*.316,.003);
      b.sphere(.0051,9,6,brass,start.x,start.y,start.z);
      sweep(b,[start,panel(.48,(1-j)*.224,.003),panel(.914,(1-j)*.09,.0045)],.0021,edge,5);
    }
  }
  // Wrinkles run around the forearm. It exits below the lens even in
  // portrait, leaving the mechanism and the target clear.
  const sleeve=[[.182,.05],[.199,.065],[.212,.068],[.231,.063],[.25,.066],[.274,.076],[.322,.08],[.438,.093],[.527,.096]];
  patch(b,21,sleeve.length-1,cloth(dye),(_i,j,u)=>{
    const [d,r]=sleeve[j],h=tau*u;
    return {p:pt(d+.012*sin(h*2+j*.58),r+.004*sin(h*5+d*12),h),
      color:tint(dye,[.66,.98,1,.68,.85,1.05,.93,.84,.65][j])};
  },true,true);
  const m=part(root,b,support?'Pilot • left hand and horizon dial':'Pilot • trigger hand',kit);
  return m;
}
