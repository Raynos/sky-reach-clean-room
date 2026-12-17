/** Corwin's six bellows bows. Each uses a curved pair of laminated
 * limbs, a pressure dial and glass lungs. A real stroke closes the
 * leather folds and pulls the bolt deeper into the channel. */
import { Group } from 'three';
import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import { smoothstep } from '../../util/noise';
import { cloth, ellipse, leather, metal, mix, patch, piping, sweep, tint, v } from '../people/shape';
import { batten, black, brass, copper, cos, edge, ferrule, grip, type Kit, list, part, peep,
  PI, type RangedModel, rivet, shine, sin, splice, tau, timber } from './bench';
import { gauntlet } from './gauntlet';

interface Bow {
  wood:number; silk:number; inlay:number; rim:number; lung:number;
  span:number; curve:number; tips:number; max:number;
}
const patterns:Record<string,Bow>={
  xbow_practice:{wood:0x92482c,silk:0xba4a2c,inlay:0x502327,rim:0xc98a43,lung:0x77e4ee,span:.441,curve:.74,tips:0,max:3},
  xbow_reed:{wood:0xa16638,silk:0x558c40,inlay:0x293e38,rim:0xe1a447,lung:0x97ffa8,span:.409,curve:.88,tips:0,max:2},
  xbow_bellows:{wood:0x71332a,silk:0x0f7485,inlay:0x122f4c,rim:0xe29942,lung:0x72f6ff,span:.457,curve:1,tips:1,max:3},
  xbow_dock:{wood:0x512a20,silk:0xb83025,inlay:0x283459,rim:0xb38b68,lung:0xffad60,span:.49,curve:.91,tips:1,max:3},
  xbow_thunder:{wood:0x3a243a,silk:0x593683,inlay:0x231934,rim:0xe5b684,lung:0xbca0ff,span:.464,curve:1.138,tips:2,max:3},
  xbow_galebreaker:{wood:0x3e2532,silk:0x18828e,inlay:0x15254e,rim:0xf8c451,lung:0x60f9ed,span:.461,curve:1.16,tips:3,max:4},
};
const plain=0xffe2b5;
const sight=.108;

function stock(b:MeshBuilder,m:Bow){
  const trim=metal(m.rim),hide=leather(m.inlay);
  // A hollow channel between two oiled cheeks. The plate at the rear
  // slopes down from the gauge, clear of the moving bowstring.
  batten(b,[[-.183,.0003,-.09,.0002],[-.178,.021,-.077,.019],[-.153,.031,-.059,.026,.81],
    [-.122,.04,-.003,.045],[-.086,.041,0,.043,.92],[.014,.031,.001,.038,.83],[.176,.035,.002,.038],
    [.356,.038,-.003,.043],[.406,.043,-.004,.044,.75],[.464,.035,.004,.036],[.47,.003,.003,.003]],timber(m.wood));
  batten(b,[[-.093,.029,.036,.002],[-.082,.034,.034,.01],[.412,.032,.035,.008],
    [.46,.032,.034,.009],[.464,.013,.035,.003]],black);
  grip(b,-.021,trim);
  for(const s of [-1,1]){
    // Longitudinal brass rails with a dark gutter.
    b.box(.0055,.007,.539,trim,s*.013,.046,.186);
    b.box(.007,.003,.537,edge,s*.013,.049,.185);
    b.box(.0042,.003,.532,hide,s*.023,.043,.183);
    batten(b,[[-.124,.006,.002,.025],[-.102,.008,0,.039],[-.041,.008,.002,.036],
      [.193,.006,.002,.035],[.397,.01,.002,.039],[.452,.002,.006,.029]],trim,s*.034);
    for(let i=0;i<4;i++) b.push().translate(.025*s,.045,.133+.052*i).rotateY(s*.81)
      .box(.012,.002,.004,trim).pop();
    // The sight is carried over the flight rail on two blue shoulders.
    sweep(b,[v(.041*s,.014,-.095),v(.04*s,.043,-.089),v(.027*s,.065,-.086),
      v(.019*s,.076,-.087),v(.011*s,.08,-.087)],
      t=>({w:.013-.007*t,d:.012-.007*t}),trim,11,v(0,0,1));
    b.push().translate(s*.035,.052,-.101).rotateZ(s*.773);
    b.box(.011,.022,.008,metal(m.silk));b.pop();
    rivet(b,.035*s,.044,-.104,.0045,s*.9);
    // Windlass housing.
    b.push().translate(s*.058,0,.382).rotateY(.18*s);
    b.box(.043,.071,.072,black);
    b.box(.049,.056,.057,trim);
    b.box(.047,.061,.039,metal(m.inlay));
    b.cyl(.017,.017,.016,12,brass,0,.031);
    b.cyl(.009,.012,.005,8,edge,0,.046);
    b.pop();
  }
  peep(b,sight,-.086,.032,trim,shine(m.lung,.58),true);
  // A split forward sight, the pip sits below the reticle.
  for(const s of [-1,1]){
    sweep(b,[v(s*.026,.041,.449),v(s*.027,.063,.449),v(s*.013,.077,.449),v(0,.077,.449)],
      .00322,trim,8);
  }
  b.cyl(.00241,.0056,.019,10,black,0,.077,.449);
  b.sphere(.0032,10,5,shine(m.lung,.84),0,.096,.449);
  ferrule(b,0,-.019,-.103,.049,.046,trim);
}

function limb(b:MeshBuilder,s:number,m:Bow){
  const trim=metal(m.rim);
  // Slice along the recurve for a continuous light line between
  // polished timber, a raised silk panel and a narrow gilt edge.
  const segment=(t:number,y:number,d=0)=>{
    const f=.038-.023*t+.008*sin(PI*t*2.1);
    const r=.047+.107*t+.086*sin(PI*(t-.1))-.024*sin(t*tau);
    return v(s*(.056+(m.span-.056)*t),
      .011+.011*sin(PI*t)+.017*t*t+y*(.036-.018*t),
      .404-m.curve*r+d*f);
  };
  const ink=m.tips>1?metal(m.inlay):timber(m.wood);
  const facing=metal(m.silk);
  const strips=[
    [-1,.96],[-1,-.61],[-.78,-1],[-.66,-1.04],[.66,-1.04],[.78,-1],[1,-.61],[1,.93],[.7,1],[-.7,1],[-1,.96]
  ];
  for(let k=1;k<strips.length;k++){
    const [l,r]=strips[k-1],[a,d]=strips[k];
    patch(b,25,1,k===4?facing:k===2||k===8||k===1||k===9?ink:trim,(_i,j,t)=>({
      p:segment(t,j?a:l,j?d:r),ao:.74+.24*sin(t*PI)
    }),false,s===1);
  }
  // Inlaid quills grow outwards from the bolt ferrule. Overlap where
  // the lacquer turns back toward the pilot.
  const step=.127;
  for(let i=0;i<6;i++){
    const u=.048+step*i;
    for(const k of [1,-1]){
      patch(b,6,1,i%2?trim:edge,(_i,j,t)=>({
        p:segment(u+t*.158,k*(.025+.556*t-.084*j*sin(t*PI)),-1.068)
      }),false,s*k<0);
    }
  }
  sweep(b,list(23,t=>segment(t,0,-1.081)),.00162,edge,5,v(0,1,0));
  for(const t of [.075,.095,.801,.822,.921]){
    sweep(b,strips.map(([y,z])=>segment(t,y,z)),.00335,t>.8?splice:trim,6,v(1,0,0));
  }
  for(let i=0;i<m.tips;i++){
    const u=.36+i*.155;
    const dir=i%2?-1:1;
    const hook=(t:number,l:number)=>{
      const a=segment(u+t*.264,dir*.808,-.6+.4*t);
      const f=sin(PI*t);
      a.y+=dir*(.071*t*t+.022*f+.033*l*f);
      a.x+=s*(.045*t+.015*f);
      a.z-=.061*t;
      return a;
    };
    patch(b,14,2,i%2?trim:ink,(_i,j,t)=>({p:hook(t,j*.5),color:j===2?m.rim:j===1?m.silk:m.inlay}));
    for(const j of [0,1])sweep(b,list(13,t=>hook(t,j)),.0025,j?edge:trim,5,v(0,1,0));
  }
  const end=segment(1,0);
  const pin=m.tips?.028:.019;
  b.cyl(pin,pin,.024,16,trim,end.x,end.y-.011,end.z);
  b.cyl(pin*.7,pin*.7,.031,16,black,end.x,end.y-.015,end.z);
  b.cyl(pin*.39,pin*.53,.004,12,edge,end.x,end.y+.016,end.z);
  b.pole(end,v(end.x,.054,end.z),.0054,8,trim);
  b.cyl(.012,.011,.005,12,trim,end.x,.056,end.z);
  return end;
}

/** A red index sweeps across enamel stops. The two tall cylinders
 * catch the light on the lip even when the valves are empty. */
function gauges(root:Group,b:MeshBuilder,m:Bow,kit:Kit){
  const trim=metal(m.rim),flash=new MeshBuilder();
  const dial=new Group();root.add(dial);
  dial.position.set(0,.016,-.141);
  dial.rotation.x=.374;
  const d=new MeshBuilder(),ink=metal(m.inlay);
  ellipse(d,0,0,0,.042,.042,.016,black,24,9);
  d.torus(.038,.004,7,32,trim,0,0,-.009);
  d.torus(.034,.00098,5,32,edge,0,0,-.012);
  ellipse(d,0,0,-.01,.034,.034,.0038,ink,24,10);
  for(let i=0;i<=m.max*5;i++){
    const k=i%5,ang=1.994*(2*i/(m.max*5)-1);
    d.push().rotateZ(ang).box(k?.00091:.00246,k?.0039:.0079,.0013,k?brass:i?edge:copper,0,.028,-.014).pop();
    if(!k){
      ellipse(d,-.019*sin(ang),.019*cos(ang),-.014,.00202,.00202,.00123,i?shine(m.lung,.558):black);
    }
  }
  for(let j=-2;j<=2;j++){
    d.push().translate(0,-.012,-.0142).rotateZ(j*.32);
    d.tri(v(-.0018,-.003,0),v(.0018,-.003,0),v(0,-.016+.0016*Math.abs(j),0),trim,true);
    d.pop();
  }
  part(dial,d,'Corwin • enamel gauge',kit);
  const needle=new MeshBuilder();
  needle.tri(v(-.004,-.006,-.017),v(.004,-.006,-.017),v(0,.033,-.017),shine(0xff5020,.67),true);
  rivet(needle,0,0,-.0185,.0049);
  const index=part(dial,needle,'Corwin • pressure',kit);
  index.rotation.z=-1.994;
  for(const s of [-1,1]){
    const x=.060*s,y=.004;
    const r=m.max===4?.024:.021;
    const z=-.097;
    b.pole(v(x,y,z),v(x,y,.103),r,24,ink);
    for(const h of [z+.008,-.058,.038,.096])ferrule(b,x,y,h,r+.0042,h<-.076||h>0.08?.021:.0071,trim);
    // Lamps are narrow glass windows in a brass cage. The inner skin
    // sets the pulse colour. A fine cool line reflects the sky.
    for(let i=0;i<6;i++){
      const a=i*tau/6+.104;
      b.pole(v(x+sin(a)*r,y+cos(a)*r,z+.006),v(x+sin(a)*r,y+cos(a)*r,.096),.00222,7,trim);
      patch(flash,6,1,shine(m.lung,1.78),(_i,j,u)=>({
        p:v(x+sin(a+.086+.879*u)*(r+.00071),y+cos(a+.086+.879*u)*(r+.00071),j?.098:z+.009),
        color:mix(m.lung,m.inlay,Math.abs(2*u-1)*.56)
      }));
    }
    // Step the valve profile down to a dark collar and a cabochon.
    b.torus(r*.788,.00417,7,20,brass,x,y,z-.009);
    b.torus(r*.604,.00148,6,20,edge,x,y,z-.012);
    ellipse(b,x,y,z-.008,r*.62,r*.62,.0059,black,17,7);
    ellipse(flash,x,y,z-.011,r*.474,r*.474,.0059,shine(m.lung,1.15),16,8);
    ellipse(b,x-.003,y+.003,z-.016,.0025,.0016,.00148,shine(plain,.5),8,5);
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      rivet(b,x+.0168*sin(a),y+.0168*cos(a),z-.0126,.00188,a);
    }
    // A return pipe goes round the valve and forward into the stock.
    piping(b,v(x,y+.01,.104),v(x,.039,.156),v(.032*s,.02,.205),.0049,trim,11);
  }
  const lamps=part(root,flash,'Corwin • glass lungs',kit);
  return (pressure:number,time:number,dt:number)=>{
    const full=pressure>.997;
    const to=pressure*3.988-1.994;
    index.rotation.z+=(to-index.rotation.z)*(1-Math.exp(-dt*23));
    if(full)index.rotation.z+=.017*sin(34*time);
    lamps.material.uniforms.uTintMul.value.setScalar(.08+.45*pressure+(full?.16+.062*sin(time*16):0));
  };
}

function bellows(root:Group,m:Bow,kit:Kit){
  const accordion=new MeshBuilder(),front=new MeshBuilder();
  const leatherInk=leather(m.tips>1?m.inlay:0x762e21);
  for(let i=0;i<8;i++){
    const z=i*.024;
    accordion.push().translate(0,0,z).rotateX(PI/2);
    accordion.cyl(.047,.032,.012,18,leatherInk);
    accordion.cyl(.032,.047,.012,18,leatherInk,0,.012);
    accordion.pop();
    accordion.torus(.046,.0019,5,18,m.tips>1?edge:leather(0xc27640),0,0,z+.012);
  }
  const lung=part(root,accordion,'Corwin • bellows',kit);
  lung.position.set(0,-.069,.102);
  const piston=new Group();
  root.add(piston);
  ferrule(front,0,0,0,.054,.022,metal(m.rim));
  front.pole(v(0,-.018,0),v(.096,-.01,0),.016,10,brass);
  front.cyl(.018,.022,.145,14,timber(m.wood),.094,-.139,0);
  front.cyl(.026,.028,.009,12,brass,.094,-.137);
  front.cyl(.027,.023,.012,12,brass,.094,-.008);
  front.sphere(.02,12,8,metal(m.silk),.094,.003,0);
  rivet(front,.094,-.006,-.021,.00861);
  part(piston,front,'Corwin • press',kit);
  const hand=gauntlet(piston,1,kit);
  if(hand)hand.position.set(.094,0,0);
  return (stroke:number)=>{
    lung.scale.z=1-.487*stroke;
    piston.position.set(0,-.069,.102+.192*lung.scale.z);
    piston.rotation.z=-stroke*.084;
  };
}

function quarrel(root:Group,m:Bow,kit:Kit){
  const b=new MeshBuilder();
  b.pole(v(),v(0,0,.403),.0056,10,timber(plain));
  b.pole(v(0,0,.388),v(0,0,.463),.015,8,metal(0xe1eff5),.00048);
  for(const z of [.002,.075,.079,.376,.383])ferrule(b,0,0,z,.0071,.004,brass,10);
  for(const s of [-1,1]){
    b.push().rotateZ(s*.635);
    b.quad(v(0,.004,.008),v(0,.017,.023),v(0,.006,.071),v(0,.004,.07),cloth(m.silk),true);
    b.tri(v(0,.016,.023),v(0,.011,.037),v(0,.003,.038),splice,true);
    b.pop();
  }
  return part(root,b,'Corwin • flight',kit);
}

export function makeCrossbow(item:boolean|string=false,kit?:Kit):RangedModel{
  const key=typeof item==='string'?item:item?'xbow_thunder':'xbow_bellows';
  const m=patterns[key]??patterns.xbow_bellows;
  const root=new Group(),body=new MeshBuilder();
  root.name=key;
  stock(body,m);
  const dial=gauges(root,body,m,kit);
  const press=bellows(root,m,kit);
  const bolt=quarrel(root,m,kit);
  const strings=[-1,1].map(s=>{
    const b=new MeshBuilder(),d=new MeshBuilder();
    const tip=limb(b,s,m);
    const arm=part(root,b,'Corwin • recurve',kit);
    d.pole(v(),v(0,0,1),.00197,7,cloth(0xffd9a5));
    d.pole(v(),v(0,0,.108),.0031,7,cloth(m.silk));
    d.pole(v(0,0,.902),v(0,0,1),.00323,7,black);
    for(let i=0;i<3;i++){
      d.pole(v(0,0,.031+i*.024),v(0,0,.044+i*.024),.00356,7,splice);
    }
    return {s,arm,tip,line:part(root,d,'Corwin • bowstring',kit)};
  });
  part(root,body,'Corwin • tiller',kit);
  const hand=gauntlet(root,-1,kit);
  if(hand)hand.position.set(0,-.027,-.029);
  let draw=0;
  function pose(pressure:number,stroke:number,cooldown:number,dt:number,time:number){
    draw+=(pressure-draw)*(1-Math.exp(-dt*21));
    const age=.28-cooldown;
    const snap=smoothstep(0,.044,age)*(1-smoothstep(.077,.273,age));
    const nock=.087-.137*draw+(.239+.14*draw)*snap;
    for(const {s,arm,tip,line} of strings){
      const a=s*(draw*.091-snap*.047);
      arm.rotation.y=a;
      // Pivot about the stock, with both ends of the string attached.
      arm.position.x=.058*s*(1-cos(a))-.382*sin(a);
      arm.position.z=.382*(1-cos(a))+.058*s*sin(a);
      const x=tip.x*cos(a)+tip.z*sin(a)+arm.position.x;
      const z=tip.z*cos(a)-tip.x*sin(a)+arm.position.z-nock;
      line.position.set(0,.056,nock);
      line.rotation.y=Math.atan2(x,z);
      line.scale.z=Math.hypot(x,z);
    }
    bolt.position.set(0,.056,nock);
    bolt.visible=cooldown<.104;
    press(stroke);
    dial(pressure,time,dt);
  }
  pose(0,0,0,0,0);
  return {root,kind:'crossbow',muzzle:v(0,.056,.493),sight,
    drive:({pressure,stroke,cooldown,dt,time})=>pose(pressure,stroke,cooldown,dt,time)};
}
