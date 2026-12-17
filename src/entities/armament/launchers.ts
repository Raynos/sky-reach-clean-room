/** Suli folds a bird into the tongue of each launcher. A silk bobbin
 * turns under the rail as the tongue feeds the next folded bird up.
 * A released bird joins the combat simulation at the end of the rail. */
import { Group } from 'three';
import { MeshBuilder } from '../../util/meshBuilder';
import { smoothstep } from '../../util/noise';
import { cloth, ellipse, leather, metal, piping, sweep, v } from '../people/shape';
import { foldHawk } from '../silkHawk';
import { batten, black, brass, copper, cos, edge, ferrule, grip, type Kit, list, part, peep,
  PI, type RangedModel, shine, sin, tau, timber } from './bench';
import { gauntlet } from './gauntlet';

const paper=[
  {wood:0x913b24,ink:0x4d1e33,edging:0xd09142,thread:0xd73421,silk:0xffe6aa,eye:0x79fcf6},
  {wood:0x39192c,ink:0x152849,edging:0xffad57,thread:0xe63543,silk:0x13aeaa,eye:0x85fff9},
  {wood:0x39213d,ink:0x451d40,edging:0xffc047,thread:0xb52939,silk:0xf59f22,eye:0xffdaa3}
];
type Pattern=typeof paper[number];
const sight=.158;

function bed(b:MeshBuilder,pat:Pattern,weave:number){
  const trim=metal(pat.edging),linen=cloth(pat.silk,.41),dye=leather(pat.ink);
  grip(b,-.018,trim);
  // A light hollowed box, a red lacquer throat and two bamboo staves.
  batten(b,[[-.159,.002,-.059,.017],[-.142,.034,-.034,.029,.76],[-.108,.047,-.011,.046],
    [-.054,.048,0,.049,.87],[.076,.034,0,.036],[.21,.033,.003,.034],[.37,.039,.009,.025],
    [.426,.039,.019,.021],[.439,.008,.029,.011]],timber(pat.wood));
  batten(b,[[-.134,.021,.006,.004,.76],[-.101,.042,.032,.021],
    [-.066,.036,.039,.017],[.382,.029,.039,.017],[.444,.027,.05,.008],[.45,0,.05,0]],dye);
  b.box(.049,.004,.509,black,0,.056,.186);
  for(const s of [-1,1]){
    const staveX=.033*s;
    b.pole(v(staveX,.052,-.057),v(staveX,.052,.443),.0092,12,timber(0xe79842));
    for(const z of [-.052,-.017,.087,.274,.372,.422,.436]){
      ferrule(b,staveX,.052,z,.011,.008,trim,9);
    }
    b.box(.003,.002,.496,edge,.022*s,.058,.19);
    batten(b,[[-.132,.001,-.01,.023],[-.085,.009,.003,.041],[.094,.004,.002,.031],
      [.251,.006,.004,.03],[.39,.008,.012,.019],[.43,.002,.018,.009]],trim,.043*s);
    // Recurved tails wrap from the butt around the rear sight.
    const x=(t:number)=>s*(.026+.027*sin(t*PI)+.018*t*t);
    const mount=list(18,t=>v(x(t),.016+.133*t,-.078-.036*sin(t*PI*.89)));
    sweep(b,mount, t=>({w:.0052+.031*sin(PI*t)**2,d:.002+.006*sin(t*PI)}),dye,9,v(0,0,1));
    for(const a of [-1,1])sweep(b,mount.map((p,i)=>p.clone().add(
      v(s*a*(.003+.006*sin(i*PI/18)),0,-.014*sin(i*PI/18)**2))),.0028,trim,7);
    for(let j=0;j<5;j++){
      const t=.38+j*.106;
      b.push().translate(x(t),.016+.133*t,-.084-.061*sin(t*PI*.9)).rotateZ(s*(.32-j*.15));
      b.box(.008,.007,.004,j%2?linen:trim).pop();
    }
    b.pole(v(.029*s,.034,-.05),v(.034*s,.139,-.084),.004,8,trim);
    b.pole(v(.032*s,.049,.428),v(.014*s,.127,.427),.0032,8,brass);
    b.pole(v(.013*s,.127,.427),v(.009*s,.14,.427),.003,7,black);
    ellipse(b,s*.009,.141,.427,.004,.003,.004,shine(pat.eye,.95));
    // On the gilded version the headpiece bears two more long pinions.
    for(let i=0;i<=weave;i++){
      const a=.039+.012*i;
      const path=list(14,t=>v(s*(.045+t*a),.033+t*(.069+.013*i)+.017*sin(PI*t),
        -.077-.073*t+.01*i));
      sweep(b,path,t=>({w:.00025+.013*sin(t*PI)**.86,d:.0037-.0034*t}),
        i%2?trim:linen,7,v(s,-.6,0));
      sweep(b,path.map(p=>p.clone().add(v(0,0,-.002))),t=>({w:.0023-.00194*t}),trim,6);
    }
  }
  peep(b,sight,-.088,.034,trim,shine(pat.eye,.86));
  // Four tiny enamel arrowheads cut into a dark gauze throat.
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const y=.035-j*.014,z=-.125-j*.0075;
    b.push().translate(s*.027,y,z).rotateX(.51).rotateZ(s*.52);
    b.box(.011,.004,.0034,j%2?linen:trim);
    b.pop();
  }
  // The bow of a red lacquer knot ties the two cheeks together.
  for(const s of [-1,1]){
    const tie=list(14,t=>v(s*(1-cos(tau*t))*.0123,.062+sin(tau*t)*.009+.007*sin(PI*t),-.122+.003*sin(tau*t)));
    sweep(b,tie,.00391,cloth(pat.thread),7);
    piping(b,v(0,.064,-.122),v(s*.017,.055,-.126),v(s*.016,.031,-.155),.00363,cloth(pat.thread));
  }
  ellipse(b,0,.062,-.128,.008,.006,.006,brass);
  // Foregrip pivots with the support glove.
  b.pole(v(0,-.021,.196),v(.073,-.038,.199),.013,9,brass);
  b.cyl(.021,.024,.141,11,timber(pat.wood),.073,-.168,.199);
  b.cyl(.027,.025,.011,12,trim,.073,-.051,.199);
  b.cyl(.023,.027,.009,12,trim,.073,-.168,.199);
}

/** Visible thread over a hollow wooden barrel. The spiral is continuous
 * across its width. The cheeks have enamelled spokes instead of discs. */
function bobbin(root:Group,p:Pattern,w:number,kit:Kit){
  const trim=metal(p.edging),ink=metal(p.ink),line=cloth(p.thread,.22);
  const axle=new MeshBuilder();
  axle.pole(v(-.141,-.014,.021),v(.141,-.014,.021),.012,12,black);
  for(const s of [-1,1]){
    axle.pole(v(.03*s,-.009,-.076),v(s*.115,-.009,-.079),.008,9,trim);
    const cradle=list(29,t=>v(s*(.109+.013*sin(t*PI)),-.014-.098*sin(t*PI),-.079+.198*t));
    sweep(axle,cradle,.0052,brass,8);
    axle.pole(v(.03*s,-.009,.117),v(s*.114,-.009,.119),.008,9,copper);
  }
  part(root,axle,'Suli • rack',kit);
  const spool=new MeshBuilder();
  spool.push().rotateZ(-PI/2);
  const spacing=.089;
  for(const s of [-1,1]){
    const p0=spacing*s;
    spool.cyl(.064,.064,.057,24,ink,0,p0-.0285,0);
    const helix=list(380,t=>v(p0-.028+t*.056,-.0648*sin(t*tau*18),.0648*cos(t*tau*18)));
    // Sweep emits object-space vertices. The turned fittings use
    // MeshBuilder's local rotation, the thread is already along X.
    sweep(spool,helix,t=>({w:.0023,color:t<.08||t>.947?p.silk:t>.77&&t<.82?0xffb937:p.thread}),line,6,v(1,0,0));
    for(const a of [-1,1]){
      const x=p0+a*.033;
      spool.cyl(.078,.078,.007,32,trim,0,x-.0035,0);
      spool.cyl(.075,.075,.0038,32,a===s?ink:line,0,x+a*.003-.0019,0);
      spool.ring(.0765,.0027,5,32,edge,0,x+a*.0023,0);
      if(a!==s)continue;
      spool.ring(.059,.0038,6,24,trim,0,x+s*.0044,0);
      spool.ring(.038,.0019,6,24,trim,0,x+s*.0054,0);
      spool.cyl(.018,.027,.015,14,copper,0,x+s*.012-.007,0);
      spool.ring(.016,.003,6,16,edge,0,x+s*.019,0);
      ellipse(spool,0,x+s*.019,0,.013,.011,.013,shine(p.eye,1.42));
      const count=6+w*2;
      for(let i=0;i<count;i++){
        spool.push().translate(0,x+s*.007,0).rotateY(tau*i/count);
        spool.box(.005,.006,.032,trim,0,0,.041);
        ellipse(spool,0,s*.003,.067,.004,.003,.006,i%2?edge:shine(p.eye,.84),8,4);
        spool.pop();
      }
    }
  }
  spool.pop();
  const wheel=part(root,spool,'Suli • wound silks',kit);
  wheel.position.set(0,-.014,.021);
  return wheel;
}

function tongue(root:Group,pat:Pattern,w:number,kit:Kit){
  const b=new MeshBuilder();
  batten(b,[[-.077,.001,0,.001],[-.042,.024,.002,.008],
    [.036,.021,.004,.009],[.094,.016,.001,.005],[.117,.001,.001,.001]],metal(pat.edging));
  for(const s of [-1,1]){
    const a=list(14,t=>v(s*(.017+.023*sin(PI*t)),.029*t,.054+.04*t));
    sweep(b,a,.0035,brass,7);
    ellipse(b,s*.019,.029,.094,.0055,.005,.005,shine(pat.eye,1.2));
  }
  const shuttle=part(root,b,'Suli • brass tongue',kit);
  const wings=new MeshBuilder();
  wings.scale(.508);
  foldHawk(wings,w);
  const kite=part(root,wings,'Suli • folded hawk',kit);
  return {shuttle,kite};
}

export function makeHawkLauncher(item:boolean|string=false,kit?:Kit):RangedModel{
  const w=item===true||item==='hawk_gilded'?2:item==='hawk_silkwing'?1:0;
  const pat=paper[w],root=new Group();
  const b=new MeshBuilder();
  bed(b,pat,w);
  part(root,b,'Suli • bamboo slide',kit);
  const wheel=bobbin(root,pat,w,kit);
  const {shuttle,kite}=tongue(root,pat,w,kit);
  const support=gauntlet(root,1,kit);
  const trigger=gauntlet(root,-1,kit);
  if(trigger)trigger.position.set(0,-.026,-.023);
  if(support)support.position.set(.073,-.042,.199);
  // Feed time varies slightly with the weapon, so derive the motion
  // from time to the next launch. No second hawk during the dive.
  const pose=(rest:number,time:number)=>{
    const f=1-smoothstep(.05,.48,rest);
    const pass=1-smoothstep(.03,.23,f);
    const feed=smoothstep(.194,.88,f);
    const wide=smoothstep(.385,.936,f);
    const flex=wide+sin(PI*wide)*.213;
    wheel.rotation.x=-tau*(1-f);
    shuttle.position.set(0,.061,.042+.22*pass+.116*feed);
    kite.visible=f>.221;
    kite.position.set(0,.061+.032*feed+.013*sin(feed*PI)+.001*sin(3*time),
      shuttle.position.z+.096);
    kite.rotation.x=(feed-1)*.43+.009*sin(3.1*time);
    kite.scale.set(.127+.873*flex,.25+.75*feed,.25+.75*feed);
  };
  pose(0,0);
  return {root,kind:'hawk',sight,muzzle:v(0,.101,.451),
    drive:({cooldown,time})=>pose(cooldown,time)};
}
