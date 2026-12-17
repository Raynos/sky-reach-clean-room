import { KIND, MeshBuilder, type Paint } from '../../util/meshBuilder';
import { brass, PI, SIDES, TAU, V } from '../kitewick/craft';

const night: Paint = { color:[0x341731,0x672749],grain:true };
const indigo: Paint = { color:[0x1e364e,0x245e7b],grain:true };
const silk: Paint = { color:[0xa02032,0xf4463b],sss:.41,finish:16 };
const red: Paint = { color:0xb02b28,kind:KIND.glow,emissive:1.17 };
const jade: Paint = { color:0x39c7c4,emissive:1.31 };
const leaf: Paint = { color:[0xe48423,0xffde67],kind:KIND.metal,emissive:.36 };
const hot: Paint = { color:0xffdf74,emissive:4.45,kind:KIND.glow };
const paper: Paint = { color:[0xffac4f,0xffcd71],emissive:2.84,kind:KIND.glow,sss:.46 };
const rose: Paint = { color:[0xe94727,0xff6836],emissive:2.7,kind:KIND.glow };

/** Pleats, a hot paper belly, a bent reed over each seam and the little
 * red slip a child ties under the wick. Size is in metres. */
export function lantern(close: boolean, royal = false) {
  const b = new MeshBuilder();
  const n = close ? 10 : 6;
  const cap = royal ? jade : rose;
  const shade:Paint = royal ? {color:[0x0976a8,0x37d9e6],emissive:2.14,kind:KIND.glow} : paper;
  const flame:Paint = royal ? {color:0x86eeff,emissive:3.1,kind:KIND.glow} : hot;
  const edge = royal ? indigo : red;
  if (!close) {
    b.cyl(.335,.179,.26,n,hot,0,-.417,0,true);
    b.cyl(.289,.335,.44,n,paper,0,-.157,0,true);
    b.cyl(.174,.289,.131,n,cap,0,.283,0,true);
    b.cyl(.18,.163,.08,n,rose,0,-.481);
    b.tri(V(.07,-.47,0),V(-.07,-.47,0),V(.126,-.85,.04),red);
    return b;
  }
  b.cyl(.241,.164,.134,n,cap,0,-.418,0,true);
  b.cyl(.315,.241,.125,n,shade,0,-.284,0,true);
  b.cyl(.333,.315,.235,n,flame,0,-.159,0,true);
  b.cyl(.305,.333,.2,n,shade,0,.076,0,true);
  b.cyl(.174,.305,.14,n,cap,0,.276,0,true);
  for(const [r,y] of [[.185,-.422],[.243,-.282],[.312,-.164],[.307,.279],[.183,.411]]){
    b.cyl(r,r,.018,n,leaf,0,y-.009,0,true);
  }
  b.cyl(.192,.177,.088,n,night,0,-.497);
  b.cyl(.194,.194,.021,n,leaf,0,-.49);
  b.cyl(.155,.171,.032,n,hot,0,-.504);
  b.cyl(.196,.218,.046,n,edge,0,.41);
  b.cyl(.197,.197,.014,n,leaf,0,.451);
  for(let i=0;i<n;i++){
    b.push().rotateY(i*TAU/n);
    b.beam(V(0,-.443,.164),V(0,-.16,.317),.012,leaf);
    b.beam(V(0,-.16,.317),V(0,.093,.334),.012,edge);
    b.beam(V(0,.093,.334),V(0,.285,.307),.013,edge);
    b.beam(V(0,.285,.307),V(0,.43,.181),.011,leaf);
    b.rotateY(PI/n);
    b.tri(V(-.079,.28,.293),V(.082,.28,.293),V(0,.132,.317),edge);
    if(i%2===0){
      b.push().translate(0,.021,.321).rotateZ(PI/4);
      b.box(.097,.097,.009,edge);
      b.box(.04,.04,.011,hot);
      b.pop();
    }
    b.tri(V(0,-.169,.305),V(-.064,-.284,.231),V(.065,-.284,.231),cap);
    b.pop();
  }
  b.torus(.069,.011,4,9,brass,0,-.55);
  b.cyl(.026,.026,.221,5,leaf,0,-.735);
  for(const s of SIDES){
    const right=s===1;
    const col=right?edge:leaf;
    const x=s*.037,y=right?-.57:-.68;
    const z=right?.04:-.035, l=right?.322:.264;
    b.quad(V(x-.044,y,z),V(x+.044,y,z),V(x+.063,y-.132,z-.01),V(x-.025,y-.132,z-.01),col);
    b.quad(V(x-.025,y-.132,z-.01),V(x+.063,y-.132,z-.01),V(x+.13,y-l,z-.038),V(x+.059,y-l+.01,z-.038),col);
  }
  return b;
}

/** The local votive. A folding fan and a pair of curled golden horns
 * dress each wind shrine, with the paper lantern cradled between them. */
export function cradle() {
  const b=new MeshBuilder();
  b.cyl(.25,.356,.18,8,night);
  b.cyl(.248,.277,.056,8,brass,0,.155);
  b.cyl(.103,.208,.231,8,indigo,0,.208);
  b.cyl(.083,.111,.72,8,night,0,.415);
  b.cyl(.203,.11,.113,8,brass,0,1.089);
  b.cyl(.224,.204,.031,10,hot,0,1.201);
  b.ring(.229,.036,5,12,night,0,1.253);
  for(let i=0;i<5;i++) b.cyl(.115,.115,.024,8,i===2?jade:leaf,0,.453+.05*i);
  for(const s of SIDES){
    const p=V(0,.65,-.031), a=V(.42*s,1.16,-.075), c=V(.44*s,1.527,-.091);
    b.beam(p,a,.081,indigo);
    b.beam(a,c,.077,night);
    b.beam(V(0,.75,.044),V(.382*s,1.19,.03),.034,leaf);
    b.pole(c,V(.568*s,1.715,-.08),.068,6,leaf,.006);
    b.cyl(.077,.078,.1,7,brass,.418*s,1.123,-.08);
    b.torus(.084,.02,4,13,leaf,.413*s,1.436,-.047);
    b.blob(.052,.05,.046,0,hot,.413*s,1.436,-.047);
    for (let j=0;j<3;j++) {
      const t=1.36-j*.076, x=s*(.382+j*.036);
      b.beam(V(x,t,0),V(x+.175*s,t+.098,.014),.032,j===0?leaf:silk);
      b.tri(V(x+.177*s,t+.102,.014),V(.445*s,t-.185,0),V(.42*s,t,.01),j===1?red:silk);
    }
    b.pole(V(.526*s,1.33,0),V(.538*s,.974,0),.008,4,brass);
    b.cyl(.028,.063,.197,6,silk,.538*s,.836);
    b.cyl(.039,.037,.028,6,brass,.538*s,.977);
  }
  return b;
}

/** The wishes fly flat to the wind. Three knots at the bottom echo the
 * braid the rider earns by catching them in a single flight. */
export function wish() {
  const b=lantern(true,true);
  const thread:Paint={color:0x82efff,emissive:3.65,kind:KIND.glow};
  b.torus(1.831,.037,5,40,thread);
  b.torus(1.92,.028,4,40,leaf);
  b.cyl(.015,.015,1.3,5,leaf,0,.45);
  for(let i=0;i<12;i++){
    b.push().rotateZ(i*TAU/12);
    b.tri(V(-.108,1.881,0),V(.108,1.881,0),V(0,2.136,0),i%3?leaf:thread);
    if(i%3===0){
      b.tri(V(-.114,1.849,0),V(.114,1.849,0),V(0,1.34,0),thread);
      b.tri(V(-.207,1.991,0),V(.207,1.991,0),V(0,2.506,0),jade);
      b.sphere(.106,7,4,hot,0,1.932,.011);
    }
    b.pop();
  }
  for(const s of SIDES) {
    for(let i=0;i<3;i++){
      const h=1.06-.39*i;
      b.quad(V(1.35*s,h,0),V(1.26*s,h-.22,0),V(1.914*s,h-.054,-.431),V(1.836*s,h+.16,-.481),i%2?jade:thread);
    }
  }
  return b;
}

export function braid(){
  const b=lantern(true,true);
  b.torus(.616,.042,6,28,leaf);
  for(let i=-1;i<=1;i++) {
    const x=.297*i,y=-.688+.056*i;
    b.pole(V(0,-.488,0),V(x,y,0),.037,5,leaf);
    b.sphere(.109,7,4,i?hot:jade,x,y);
    b.quad(V(x-.064,y,0),V(x+.064,y,0),V(x+.136,y-.41,-.32),V(x-.049,y-.36,-.32),i?leaf:jade);
  }
  return b;
}
