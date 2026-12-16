import { MeshBuilder, KIND, type Paint } from '../../util/meshBuilder';
import { Rng, hashStr } from '../../util/rng';
import type { HumanLook } from '../humanoid';
import type { Features } from './profile';
import { type BoneSetter, HAIR, cloth, ellipse, leather, loft, metal, mix, patch, piping, skin, stud, sweep, tint, v, TAU } from './shape';

const brass=metal(0xd59143), lip=metal(0xffda83), dark=leather(0x502530);
const teak:Paint={color:0x7d4234,grain:true};
const thread=cloth(0xd76035), pale=cloth(0xffe0b7);
const glass:Paint={color:0x3d9aab,finish:23};

function drop(b:MeshBuilder,x:number,y:number,z:number,size:number){
  b.push().translate(x,y,z).scale(size,size,size);
  b.lathe([[.002,0],[.027,0],[.026,.006],[.018,.012],[.016,.032],[.011,.041],[.001,.044]],8,brass);
  b.ring(.025,.0025,4,9,lip,0,.005,0);
  ellipse(b,0,-.004,0,.007,.007,.007,dark,7,4);
  b.pop();
}

function crane(b:MeshBuilder,x:number,y:number,z:number,size:number,spin:number,fly=false) {
  b.push().translate(x,y,z).rotateY(spin).scale(size,size,size);
  const a=v(0,.017,.074),c=v(0,0,-.063),peak=v(0,.034,.005);
  const tip=fly?.25:.11;
  for(const s of [1,-1]){
    const wing=v(.142*s,tip,-.040);
    b.tri(a,c,wing,pale);
    b.tri(wing,c,peak,cloth(s<0?0x94b4cc:0xcfdee6));
    b.tri(wing,peak,v(.051*s,.12,.039),pale);
    b.tri(peak,c,v(.018*s,.086,-.092),pale);
  }
  b.tri(a,peak,v(0,.104,.103),pale);
  b.tri(v(0,.071,.088),v(0,.104,.103),v(0,.078,.14),thread);
  b.pop();
}
function satchel(b:MeshBuilder,x:number,y:number,z:number,w:number,h:number,a:number,c:number){
  b.push().translate(x,y,z).rotateY(a);
  b.box(w,h,.048,leather(tint(c,.7)))
    .box(w*.94,h*.88,.056,leather(c))
    .box(w*1.03,h*.32,.062,leather(tint(c,1.18)),0,h*.34,.005);
  stud(b,0,h*.176,.043,.0095,brass,.61);
  b.pop();
}

/** The staff and the root are in the same frame. Bell strings can sway
 * without lifting the ferrule off the moving deck. */
export function bellStaff(b:MeshBuilder) {
  b.pole(v(0,0,0),v(0,1.55,0),.018,9,teak,.022);
  b.cyl(.026,.022,.084,9,brass,0,.046,0);
  b.cyl(.024,.023,.245,10,dark,0,1.112,0);
  for(let i=0;i<7;i++)b.ring(.023,.0027,4,10,i===0||i===6?lip:thread,0,.995+.039*i);
  b.lathe([[.023,1.28],[.028,1.32],[.018,1.36],[.025,1.42],[.041,1.444],[.025,1.463],[.026,1.56],[.001,1.592]],12,brass);
  b.torus(.139,.012,7,28,teak,0,1.628,0);
  b.torus(.125,.005,5,28,lip,0,1.628,0);
  b.push().translate(0,1.642,0).rotateZ(.785);
  b.box(.096,.096,.023,brass).box(.082,.082,.024,metal(0x306978)).box(.045,.045,.025,lip).pop();
  for(const s of [-1,1]){
    b.pole(v(0,1.46,0),v(s*.22,1.603,0),.013,7,teak,.006);
    piping(b,v(s*.015,1.763,0),v(s*.158,1.778,.008),v(s*.198,1.562,.002),.0063,brass);
    for(let j=0;j<3;j++){
      const x=s*(.129+.043*j), top=1.545+.026*j,low=top-.113-(j===1?.10:0)-.018*s;
      b.pole(v(x,top,0),v(x,low,.009),.003,5,thread);
      drop(b,x,low-.040,.009,j===1?1.22:.87);
    }
    const clothTip=1.266+s*.059;
    sweep(b,[v(.070*s,1.522,-.015),v(.103*s,1.417,-.053),v(.137*s,clothTip,-.069),v(.113*s,clothTip-.082,-.057)],
      t=>({w:.016*(1-.89*t**3),d:.0025}),cloth(s>0?0xb84445:0x437f81),5);
  }
  b.cyl(.032,.024,.078,8,brass,0,1.785,0);
  b.push().translate(0,1.844,0).rotateZ(.783).box(.057,.057,.035,{color:0xffb03a,emissive:.65}).pop();
}

export function insignia(b:MeshBuilder,bone:BoneSetter,L:HumanLook,k:Features,close:boolean) {
  const id=k.name;
  const rng=new Rng(hashStr(id+'.trade'));
  bone('chest');
  if(id==='warden'||id==='brisa'||id==='oda'){
    // Cords secure the fan case. Metal stops the cloth tearing at the
    // corners. The bright sides stay visible under the scarf when banking.
    const z=-.144;
    b.push().translate(.022,1.22,z).rotateZ(-.54);
    b.box(.162,.22,.023,dark);
    b.box(.14,.223,.027,leather(0x935033));
    for(let j=-1;j<=1;j++){
      b.box(.171,.022,.039,j===0?brass:dark,0,.077*j);
      for(const s of [-1,1])stud(b,.063*s,.077*j,-.021,.0048,lip);
    }
    b.pop();
  }
  if(id==='maren'){
    // Interleaved plaits. One is tucked into the collar, the other passes
    // under a ring and falls over her patchwork shawl.
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const points=Array.from({length:close?21:11},(_,i)=>{
          const t=i/(close?20:10);
          const a=TAU*(j/3+t*2.8);
          return v(s*(.095+.022*Math.sin(3.1*t))+.009*Math.cos(a),
            1.562-t*(.287+s*.044),.020+.123*Math.sin(t*2.17)+.008*Math.sin(a));
        });
        sweep(b,points,t=>({w:.0085*(1-.36*t**3)}),{color:tint(L.hair,.74+j*.12),finish:HAIR},close?7:5);
        if(j===0) {
          const end=points[points.length-1];
          b.cyl(.019,.017,.024,9,brass,end.x,end.y+.011,end.z);
          drop(b,end.x,end.y-.035,end.z,.79);
        }
      }
    }
    const panel=[0xc57649,0xb44b4a,0xe5a861,0x61848a,0x7a5160,0x39576a];
    for(const s of [-1,1]){
      patch(b,16,close?16:9,cloth(0xb05d39,.32),(_i,_j,u,t)=>{
        const a=u*2.35-.92;
        const x=s*(.092+.185*t)*Math.cos(a);
        const y=1.462-.283*t+.050*Math.sin(a*2)*t+.025*Math.sin(3.1*u);
        const z=.004+(t*.087+.084)*Math.sin(a)+.009*Math.cos(23*u);
        return {p:v(x,y,z),color:t>.89?0xebc378:panel[(Math.floor(u*4)*5+Math.floor(t*4)+3)%6]};
      },false,s<0);
      drop(b,.214*s,1.179,.113,.87);
    }
  }
  if(id==='tam'){
    // A broad leather bib polished along the edge. Sawdust settles on
    // the left shoulder and in the folds, away from the moving hands.
    for(const s of [-1,1]){
      for(let j=0;j<3;j++) {
        const x=s*(.05+j*.009),y=1.344-j*.012;
        stud(b,x,y,.124-j*.001,.0027,brass);
      }
    }
    if(close){
      for(let j=0;j<124;j++){
        const x=rng.range(-.086,.087),y=rng.range(1.123,1.325);
        const z=.119+.009*Math.cos(13*x)-.019*(x/.087)**2+.015*(y-1.1);
        b.push().translate(x,y,z).rotateZ(rng.range(-1.4,1.4))
         .box(rng.range(.0015,.007),rng.range(.0016,.0045),.002,cloth(j%3?0xd7a364:0xf6d6a1)).pop();
      }
      for(let j=0;j<4;j++){
        b.push().translate(.087+j*.017,.977,.179).rotateZ(-.23+.13*j)
         .cyl(.007,.006,.118,6,j%2?brass:teak).cyl(.009,.008,.024,6,lip,0,.044,0).pop();
      }
    }
    b.box(.081,.061,.011,leather(0x5f342e),.012,1.244,.147);
    b.push().translate(.012,1.244,.157).rotateZ(.785).box(.031,.031,.004,brass)
      .box(.021,.021,.005,leather(0x5e3a33)).pop();
  }
  if(id==='ilse') {
    for(const s of [-1,1]){
      // Tiny folded fans applied as pauldrons.
      bone(s>0?'armL':'armR');
      b.push().translate(.219*s,1.350,.068).rotateY(.36*s).rotateZ(-s*.32);
      for(let i=0;i<7;i++){
        const a=-.91+i*.30,b0=a+.30;
        const end=v(.109*Math.sin(a),.109*Math.cos(a),.021);
        const next=v(.109*Math.sin(b0),.109*Math.cos(b0),.019);
        b.tri(v(),end,next,cloth(i%2?0x532c65:0x754294));
        b.pole(v(0,0,.003),end,.0019,4,lip);
        b.pole(end,next,.0032,4,brass);
      }
      stud(b,0,0,.006,.013,brass);
      b.pop();
    }
  }
  if(id==='brisa'){
    bone('hips');
    b.push().translate(.123,1.008,.093).rotateY(.73);
    b.torus(.054,.008,6,18,brass);
    stud(b,0,0,0,.052,metal(0xf8ecc8),.12);
    for(let j=0;j<12;j++){
      b.push().rotateZ(j*TAU/12).box(.004,.009,.003,dark,0,.042,.007).pop();
    }
    b.pole(v(0,0,.009),v(.021,.026,.009),.003,5,dark);
    b.pole(v(0,0,.009),v(-.013,.004,.009),.003,5,dark);
    b.pop();
  }
  if(id==='ora'){
    bone('head');
    for(const s of [-1,1]){
      piping(b,v(s*.054,1.731,-.047),v(s*.181,1.763,-.034),v(s*.16,1.68,-.006),.0036,lip);
      for(let j=0;j<3;j++){
        const x=s*(.136+.017*j), y=1.589-.023*j;
        b.pole(v(x,1.707,0),v(x,y+.04,.013),.0027,5,brass);
        drop(b,x,y,.013,.75);
      }
    }
    bone('hips');
    b.push().translate(.181,.955,.054).rotateY(.85);
    b.cyl(.097,.070,.12,17,leather(0xb06c38));
    for(let j=0;j<7;j++)b.ring(.074+.0039*j,.0057,4,15,leather(j%2?0xecbd70:0xb26a37),0,-.056+.019*j,0);
    for(let j=0;j<11;j++)ellipse(b,rng.range(-.057,.057),rng.range(.060,.089),rng.range(-.06,.06),.026,.024,.024,cloth([0x981638,0xb84868,0x912044][j%3]),7,5);
    b.pop();
  }
  if(id==='suli'){
    bone('chest');
    for(let j=0;j<(close?11:5);j++){
      const s=j%2?1:-1;
      crane(b,(.131+.023*(j%5))*s,1.45+(j%5)*.012,rng.range(-.096,.068),.21+rng.next()*.24,rng.range(-1.3,1.8));
    }
    for(const s of [1,-1]){
      bone(s>0?'foreL':'foreR');
      crane(b,s*.266,1.1,.037,.58,-.37*s,true);
    }
  }
  if(id==='hesk'){
    bone('chest');
    for(let i=0;i<25;i++){
      const a=i/24*Math.PI;
      ellipse(b,.128*Math.cos(a),1.427-.22*Math.sin(a),.027+.118*Math.sin(a),.012,.013,.012,i%3?dark:brass,7,4);
    }
    for(const s of [-1,1]){
      bone(s>0?'foreL':'foreR');
      for(let i=0;i<3;i++){
        const start=v(s*.278,.954+i*.02,0);
        const end=v(s*(.481+.043*i),.889-.035*i,-.12);
        b.beam(start,end,.026,{color:i===0?0xdd6350:i===1?0xf7d772:0xf8f0de,sss:.41,finish:16,sway:.1},.005);
      }
    }
  }
  if(id==='dell'||id==='wick'){
    for(const s of [-1,1]){
      const path=[v(.124*s,1.415,-.052),v(.118*s,1.447,.002),v(.118*s,1.4,.081),v(.114*s,1.316,.119),v(.115*s,1.206,.129),v(.14*s,1.003,.103)];
      sweep(b,path,()=>({w:.013,d:.005}),dark,6);
      stud(b,.112*s,1.291,.125,.0096,brass);
    }
    if(id==='dell'){
      bone('head');
      piping(b,v(.018,1.54,.108),v(.111,1.554,.168),v(.167,1.518,.147),.002,cloth(0xbe9e46));
      b.pole(v(.147,1.529,.15),v(.171,1.512,.146),.0052,5,cloth(0xeabd65),.002);
    } else {
      bone('armL');
      b.push().translate(.185,1.173,.062).rotateY(.64).rotateZ(-.15)
       .box(.049,.249,.159,leather(0x542834))
       .box(.042,.235,.158,pale,.001,.004,-.007)
       .box(.061,.033,.161,dark,0,.034,0).pop();
    }
  }
  if(id==='pim'){
    bone('chest');
    b.push().translate(-.027,1.163,.112).rotateZ(-1.12);
    for(let i=0;i<4;i++) {
      b.cyl(.024+.005*i,.024+.005*i,.084,12,i%2?brass:dark,0,.082*(i-1.5),0);
      b.cyl(.032+.004*i,.032+.004*i,.011,13,lip,0,.082*(i-1),0);
    }
    b.cyl(.037,.037,.006,12,glass,0,.168,0);b.pop();
  }
  if(id==='jory'||id==='bartleby'||id==='corwin'||id==='wick'){
    bone('hips');
    for(let j=0;j<(id==='bartleby'?5:id==='jory'?4:2);j++){
      const a=j*.71+.57;
      satchel(b,k.hip*Math.sin(a),.980-(j%2)*.053,k.hip*Math.cos(a),.097,.106,a,j%2?0x894137:0x653033);
    }
    if(id==='corwin'){
      b.push().translate(-.194,.923,.115).rotateZ(-.63);
      b.lathe([[.067,0],[.08,.013],[.061,.036],[.039,.079],[.021,.16],[.016,.213]],13,brass);
      b.ring(.077,.005,5,16,lip,0,.013,0);
      b.cyl(.031,.026,.036,10,dark,0,.21,0);b.pop();
    }
    if(id==='jory'){
      bone('head');
      b.pole(v(.11,1.58,-.024),v(.179,1.877,-.175),.0047,5,brass);
      for(let i=0;i<10;i++)b.pole(v(.159+i*.002,1.792+.008*i,-.131-.004*i),v(.184+i*.002,1.824+.008*i,-.139-.004*i),.009-.00052*i,5,pale,.0016);
    }
  }
  if(id==='nan'||id==='fenn'){
    if(id==='nan'){
      bone('head');
      for(const s of [-1,1]){
        b.pole(v(.169*s,1.652,.033),v(.203*s,1.715,.059),.0035,6,brass);
        drop(b,.197*s,1.643,.058,1.32);
        ellipse(b,.197*s,1.622,.058,.019,.036,.019,{color:0xffae53,emissive:1.26},9,6);
      }
      b.pole(v(.017,1.54,.113),v(.103,1.531,.146),.004,5,dark);
      b.cyl(.017,.014,.042,9,teak,.104,1.54,.146);
    }
    bone('hips');
    b.push().translate(.177,.897,.133).rotateY(.63);
    b.torus(.043,.005,6,13,brass,0,.091,0);
    b.cyl(.059,.053,.024,11,brass,0,.051,0);
    b.cyl(.052,.059,.024,11,brass,0,-.057,0);
    b.cyl(.045,.044,.111,12,{color:0xffb655,emissive:1.78});
    for(const s of [-1,1])b.box(.009,.112,.011,dark,.04*s,0,.025);
    b.pop();
  }
}
