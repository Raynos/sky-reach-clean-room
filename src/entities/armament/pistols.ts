/** Brass work of the Gull battery. Left-hand locks, bright primers
 * for live chambers, a chain of claw marks on the Deadeye's leaf.
 * Quill has the only gun whose entire barrel cluster revolves. */
import { Group } from 'three';
import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import { smoothstep } from '../../util/noise';
import { ellipse, leather, metal, piping, sweep, v } from '../people/shape';
import { batten, black, brass, copper, cos, edge, ferrule, grip, type Kit, list, part, peep,
  PI, type RangedModel, rivet, shine, sin, tau, timber } from './bench';
import { cradle, jamb, low, reach } from './charger';
import { gauntlet } from './gauntlet';

interface Pattern {
  span:number; cap:number; stock:number; enamel:number; plate:number; heat:number;
}
const spark={span:.362,cap:6,stock:0x873b22,enamel:0xb62314,plate:0xcd7e37,heat:0xffc64b};
const designs:Record<string,Pattern>={
  pistol_spark:spark,
  pistol_pepperbox:{span:.329,cap:8,stock:0x6e3023,enamel:0x1b6471,plate:0xe89238,heat:0x6effef},
  pistol_sergeant:{span:.546,cap:7,stock:0x542127,enamel:0x12254a,plate:0xffbb55,heat:0xfff495},
  pistol_deadeye:{span:.471,cap:6,stock:0x28182a,enamel:0x4f2440,plate:0xefb471,heat:0xff6667}
};
const sight=.118;
const shell=metal(0x3d3547);
const barrelY=.055, axle=.014, chamber=barrelY-axle;
const chestnut=leather(0x48242a);

function carver(b:MeshBuilder,p:Pattern,fine:boolean){
  // The grip curves back to a beaked pommel. A pair of lacquered
  // cheeks flares into the base of the firing plate.
  const trim=metal(p.plate),dye=metal(p.enamel);
  grip(b,-.037,trim,-.205,.39);
  batten(b,[[-.173,.004,-.202,.008],[-.147,.023,-.192,.021],[-.113,.031,-.147,.059],
    [-.102,.027,-.076,.068],[-.096,.032,-.04,.08],[-.087,.041,-.017,.064,.7],
    [-.057,.046,-.004,.052],[-.029,.047,.002,.051],[.014,.042,-.002,.054],
    [.04,.034,-.031,.031],[.139,.031,-.039,.021],[.166,.025,-.032,.014],[.183,.001,-.027,.002]],
    timber(p.stock));
  ellipse(b,-.001,-.192,-.133,.035,.027,.035,trim);
  ellipse(b,-.001,-.192,-.144,.032,.022,.03,chestnut);
  b.torus(.019,.0048,6,16,brass,0,-.225,-.138);
  for(const s of [-1,1]){
    const x=.037*s;
    batten(b,[[-.103,.002,-.024,.022],[-.088,.006,.004,.041],[-.072,.011,.009,.051],
      [-.025,.014,.015,.045],[.017,.013,.009,.041],[.029,.009,-.021,.018],
      [.136,.003,-.037,.018],[.151,.001,-.037,.004]],dye,x);
    const fillet=[v(.014*s,-.139,-.143),v(.021*s,-.088,-.122),v(.037*s,-.037,-.103),
      v(.042*s,.006,-.079),v(.046*s,.049,-.069),v(.037*s,.069,-.061)];
    sweep(b,fillet,t=>({w:.002+.008*sin(PI*t),d:.0024}),trim,7,v(1,0,0));
    if(!fine)continue;
    for(let i=0;i<4;i++){
      b.push().translate(.047*s,-.014+i*.011,-.064+i*.021).rotateY(PI*.5*s).rotateZ(s*.49);
      rivet(b,0,0,.007,.0049,i*.348,copper);
      b.pop();
    }
    // The gilt curl is still legible where the right thumb meets the
    // plate. The pin is sunk between two raised lines.
    piping(b,v(.012*s,-.124,-.144),v(.047*s,-.048,-.108),v(.053*s,-.057,-.065),.0036,brass);
    for(let j=0;j<2;j++){
      const path=list(18,t=>{
        const a=t*PI*1.243;
        return v(s*(.026+.019*cos(a)+j*.003),-.025+.021*sin(a)+j*.003,-.102+.013*cos(a));
      });
      sweep(b,path,.00191,edge,5);
    }
    rivet(b,.025*s,-.024,-.107,.0066,.81,trim);
  }
  // Fixed heel of the back plate below the turning primers.
  ferrule(b,0,axle,-.063,.061,.037,black,20);
  ferrule(b,0,axle,-.082,.055,.011,trim,20);
  b.push().rotateX(PI/2).cyl(.05,.05,.01,20,dye,0,-.094,-axle).pop();
  b.torus(.044,.00263,6,24,edge,0,axle,-.094);
  b.torus(.023,.00242,6,24,trim,0,axle,-.094);
  if(p.cap===7){
    // Pell's crown, three talons, no centre post over the sight.
    for(const s of [-1,1]){
      const path=list(9,t=>v(s*(.041+.018*sin(PI*t)),.045+t*.09,-.065-.026*t));
      sweep(b,path,t=>({w:.013*(1-t*t)+.0003,d:.005*(1-t*t)+.0003}),trim,8);
      ellipse(b,.05*s,.083,-.081,.006,.007,.004,shine(p.heat,.86));
    }
  }
  ellipse(b,0,axle,-.101,.022,.022,.009,shell);
  rivet(b,0,axle,-.111,.0094,-.6,trim);
  for(const s of [-1,1]){
    b.pole(v(s*.031,.056,-.049),v(s*.023,.104,-.057),.0051,7,trim);
    b.pole(v(s*.038,.056,-.065),v(s*.021,.095,-.062),.0031,6,edge);
  }
  if(p.cap===8||p.cap===7)peep(b,sight,-.056,.027,trim,shine(p.heat,.93));
  else{
    for(const s of [-1,1]){
      b.push().translate(s*.014,.099,-.06).rotateZ(-s*.42);
      b.box(.022,.013,.009,black);
      b.box(.018,.006,.012,trim,0,.004);
      ellipse(b,0,.007,-.005,.0033,.0033,.003,shine(p.heat,1.32));
      b.pop();
    }
  }
}

/** Turned metal around an open muzzle. The black bore ends well
 * behind the rim, even on the tiny barrels of the Pepperbox. */
function tube(b:MeshBuilder,p:Pattern,r:number,start:number,paint:Paint,fine:boolean){
  const n=r<.018?10:16;
  b.push().rotateX(PI/2);
  b.cyl(.88*r,r,p.span-start-.019,n,paint,0,start,0,true);
  b.cyl(r,r*.86,.023,n,metal(p.plate),0,p.span-.041,0,true);
  b.cyl(.9*r,r,.018,n,shell,0,p.span-.018,0,true);
  b.cyl(.746*r,.746*r,.051,n,{color:0x130f19},0,p.span-.052);
  b.ring(.801*r,.128*r,5,n,brass,0,p.span,0);
  if(fine)b.ring(r,.072*r,5,n,edge,0,p.span-.019);
  b.pop();
}

function longBarrel(b:MeshBuilder,p:Pattern,fine:boolean){
  const trim=metal(p.plate);
  b.push().translate(0,barrelY,0);
  tube(b,p,.032,.158,shell,fine);
  for(const z of [.162,.169,p.span-.054])ferrule(b,0,0,z,.033,.007,trim,12);
  b.pop();
  const long=p!==spark;
  const end=p.span-.09;
  batten(b,[[.129,.026,-.025,.022],[.172,.043,.001,.032,.85],[.197,.033,.009,.023],
    [end,.026,.018,.016],[end+.026,.002,.032,.003]],timber(p.stock));
  for(const s of [-1,1]){
    const x=.029*s;
    b.pole(v(.042*s,-.019,.143),v(x,.007,end),.0075,8,trim);
    b.pole(v(.034*s,-.047,.137),v(.034*s,.069,.171),.00661,7,trim);
    if(long)b.pole(v(x,.055,.165),v(x,.055,p.span-.053),.005,7,trim);
  }
  // Tall leaf. The bead sits just shy of the optical centre.
  b.box(.006,.012,p.span-.073,black,0,.084,(p.span-.042)*.5);
  b.box(.003,.002,p.span-.085,trim,0,.09,(p.span-.035)*.5);
  if(p===designs.pistol_deadeye)for(let i=0;i<6;i++){
    const z=.194+.016*i;
    b.push().translate(0,.086,z).rotateY(.43).box(.023,.01,.00379,trim).pop();
  }
  b.box(.009,.026,.016,trim,0,.097,p.span-.043);
  ellipse(b,0,.112,p.span-.048,.0045,.0046,.005,shine(p.heat,1.1));
}

/** The turning member is one draw. A small separate index range is
 * used for the loaded primers on the shooter's side of the lock. */
function chambers(root:Group,p:Pattern,kit:Kit){
  const full=kit!==undefined,cluster=p.cap===8;
  const roll=new MeshBuilder(),tail=new MeshBuilder();
  const trim=metal(p.plate),dye=metal(p.enamel);
  const end=cluster?p.span-.055:.154;
  // One shell sits high, under the bead.
  if(full){
    roll.push().rotateX(PI/2);
    roll.cyl(.058,.058,.004,24,dye,0,-.037);
    roll.ring(.057,.002,5,32,edge,0,-.037);
    roll.ring(.021,.003,5,18,trim,0,-.037);
    roll.pop();
    rivet(roll,0,0,-.041,.014,.32,brass);
  }
  for(const [z,r,w] of [[-.023,.061,.023],[.121,.059,.016],[.137,.059,.006]]){
    ferrule(roll,0,0,z,r,w,trim);
  }
  roll.push().rotateX(PI/2).cyl(cluster?.031:.055,.054,end+.02,16,black,0,-.02).pop();
  for(let i=0;i<p.cap;i++){
    const a=tau*i/p.cap;
    roll.push().rotateZ(a).translate(0,chamber,0);
    if(full){
      roll.torus(.012,.002,6,14,trim,0,0,-.038);
      ellipse(roll,0,0,-.038,.01,.01,.002,black,12,5);
      ellipse(roll,0,0,-.039,.006,.006,.002,copper,10,5);
    }
    if(cluster){
      tube(roll,p,.0151,.014,i%2?dye:shell,full);
      roll.box(.0073,.0024,.215,trim,0,.0147,.132);
    }else{
      roll.push().rotateX(PI/2).cyl(.019,.019,.156,12,dye,0,-.012).pop();
      roll.box(.017,.007,.099,trim,0,.017,.048);
      roll.box(.009,.002,.091,black,0,.021,.048);
      roll.box(.005,.0021,.066,edge,0,.021,.051);
    }
    roll.pop();
    if(full){
      const x=.0337*sin(a),y=axle+.0337*cos(a);
      tail.push().translate(x,y,-.102).rotateZ(-a);
      ellipse(tail,0,0,0,.005,.008,.00296,shine(p.heat,1.23),10,6);
      tail.pop();
    }
  }
  if(cluster){
    for(const d of [0,.018])ferrule(roll,0,0,p.span-.079+d,.058,.009,trim,32);
    roll.push().rotateX(PI/2).cyl(.029,.029,.036,14,trim,0,p.span-.049).pop();
    // The leaf is fixed on the frame above the rotating barrels.
  }
  const rotary=part(root,roll,'Gull • cylinder',kit);
  const loader=full?cradle(root,kit,p.cap,p.plate,p.heat):null;
  const lights=full?part(root,tail,'Gull • live primers',kit):null;
  const face=lights?.geometry;
  const sector=(face?.index?.count??0)/p.cap;
  rotary.position.set(0,axle,0);
  return (load:number,flash:number,reload:number)=>{
    const t=reload>0?1-reload/1.3:0;
    const swing=smoothstep(.067,.286,t)*(1-smoothstep(.695,.93,t));
    const returnSpin=smoothstep(.421,.56,t);
    const a=-2*swing;
    rotary.position.x=jamb*(1-cos(a))-reach*sin(a);
    rotary.position.y=low-jamb*sin(a)+reach*cos(a);
    loader?.(a,t);
    rotary.rotation.z=(p.cap-load-flash)*tau/p.cap+tau*returnSpin;
    const fresh=Math.floor(smoothstep(.473,.897,t)*p.cap);
    face?.setDrawRange(0,Math.max(load,fresh)*sector);
  };
}

function cock(root:Group,p:Pattern,kit:Kit){
  const hammer=new MeshBuilder();
  const trim=metal(p.plate);
  const spine=[v(0,0,0),v(.007,.013,-.016),v(.011,.032,-.025),
    v(.013,.056,-.032),v(.009,.073,-.026),v(.008,.078,-.009)];
  sweep(hammer,spine,t=>({w:.006+.005*cos(PI*t)**2,d:.007+.005*sin(PI*t)**2}),shell,9);
  sweep(hammer,spine.map(u=>u.clone().add(v(.002,0,-.009))),.0022,brass,6);
  ellipse(hammer,.007,.073,-.014,.013,.012,.017,trim,10,5);
  hammer.box(.017,.014,.027,black,.006,.076,.003);
  hammer.box(.017,.008,.009,shine(p.heat,1.34),.006,.075,.015);
  hammer.pole(v(.012,.059,-.034),v(.017,.084,-.051),.0066,8,trim);
  hammer.push().translate(.017,.084,-.051).rotateX(.476);
  hammer.box(.019,.011,.022,trim);
  for(let i=0;i<4;i++)hammer.box(.02,.002,.00199,copper,0,.006,(i-1.5)*.0044);
  hammer.pop();
  hammer.push().rotateZ(-PI/2);
  hammer.cyl(.015,.016,.035,14,trim,0,-.022,0);
  hammer.cyl(.007,.01,.007,12,black,0,.012,0);
  hammer.pop();
  const m=part(root,hammer,'Gull • flint',kit);
  m.position.set(.057,.024,-.057);
  m.rotation.x=-.42;
  return m;
}

export function makeFlintlock(id='pistol_spark',kit?:Kit):RangedModel{
  const p=designs[id]??spark;
  const stock=new MeshBuilder(),root=new Group();
  const full=kit!==undefined;
  carver(stock,p,full);
  if(full){
    stock.box(.093,.022,.043,shell,.019,-.047,-.012);
    ferrule(stock,jamb,low,-.019,.018,.029,brass,12);
  }
  if(p.cap===8){
    // Straps above and below the revolving cluster, with open sides.
    stock.box(.019,.009,.318,black,0,.078,.109);
    stock.box(.0067,.004,.31,brass,0,.084,.109);
    stock.box(.012,.03,.017,metal(p.plate),0,.097,.246);
    ellipse(stock,0,.113,.244,.004,.004,.004,shine(p.heat,1.5));
    stock.box(.029,.014,.216,metal(p.enamel),0,-.053,.114);
  }else longBarrel(stock,p,full);
  for(let i=0;i<p.cap;i++){
    const a=tau*i/p.cap;
    stock.push().translate(.0337*sin(a),axle+.0337*cos(a),-.097).rotateZ(-a);
    ellipse(stock,0,0,0,.0077,.0109,.003,black,10,6);
    ellipse(stock,0,0,-.002,.0063,.009,.00178,copper,10,6);
    stock.pop();
  }
  part(root,stock,'Gull • grip and barrel',kit);
  const pivot=chambers(root,p,kit);
  const flint=cock(root,p,kit);
  const finger=gauntlet(root,-1,kit);
  if(finger)finger.position.set(0,-.03,-.047);
  return {root,kind:'flintlock',muzzle:v(0,barrelY,p.span+.014),sight,
    drive:({ammo,kick,reload})=>{
      const t=reload>0?1-reload/1.3:0;
      const snap=smoothstep(.06,.47,kick);
      flint.rotation.x=-.42+snap*.83-.31*sin(PI*t);
      pivot(ammo,snap,reload);
    }};
}
