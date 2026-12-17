/** Jory swears it is lamp oil. */
import { Group } from 'three';
import { ellipse, curve, loft, piping, sweep } from '../../entities/people/shape';
import { wool } from '../../entities/bestiary/form';
import type { MeshBuilder, Paint } from '../../util/meshBuilder';
import type { Zone } from '../zone';
import { SIDES, V, PI, brass, beam, redwood, hemp, ease } from '../kitewick/craft';
import { bronze, night, verde, gilt, ink } from '../heights/palette';
import { caption } from '../kitewick/lettering';

const {sin,cos}=Math;
const charcoal=wool(0x433042,0x854550),fur=wool(0xbc5433,0xf89b46);
const ivory=wool(0xffcf93,0xfff3d4);
const spots=wool(0x4b2534,0x813332);
const nose:Paint={color:0xc06163,finish:21};
const pupils:Paint={color:0x120e25,finish:19};
const gold:Paint={color:[0xf59515,0xffee72],finish:19};
const light:Paint={color:0xfff6d9,kind:4,emissive:.721};
const chestnut:Paint={color:[0x692f34,0xb0573a],grain:true};
const packing:Paint={color:0xe4ba7e,finish:16};
const lidY=1.116;

function passenger(b:MeshBuilder){
  loft(b,[
    [-.208,.047,.056,0,.031],[-.177,.141,.088,0,.039],[-.109,.197,.148,0,.021],
    [-.055,.237,.172,0,.01],[.026,.216,.19,0,-.003],[.1,.196,.17],
    [.151,.127,.124],[.174,.041,.048],[.179,.001,.001],
  ],24,fur);
  ellipse(b,0,-.133,.114,.121,.066,.104,ivory);
  for(const s of SIDES){
    const tip=V(s*.23,.248,-.073),rear=V(s*.126,.06,-.151);
    const lo=V(s*.216,.022,.033),mid=V(s*.07,.13,.081);
    b.tri(tip,lo,mid,charcoal,true);
    b.tri(lo,rear,tip,fur,true);
    b.tri(mid,tip,rear,spots,true);
    b.tri(V(s*.22,.212,-.037),V(s*.194,.064,.037),V(s*.109,.136,.063),nose,true);
    sweep(b,curve(lo,V(.229*s,.127,.022),tip),t=>({w:.033*(1.-t)+.002}),fur);
    sweep(b,curve(V(s*.183,.029,.098),V(.233*s,.006,.071),V(.273*s,-.051,.026)),
      t=>({w:.047*(1.-t)+.001,d:.02}),fur);
    for(let j=0;j<2;j++)sweep(b,curve(V(.178*s,-.037-j*.032,.121),V(s*.226,-.061-j*.033,.118),V(.271*s,-.041-j*.072,.101)),
      t=>({w:.037*(1-t)+.001}),j?ivory:spots);
    ellipse(b,s*.049,-.09,.176,.071,.048,.058,ivory,14,8);
    ellipse(b,s*.116,-.068,.15,.042,.023,.024,nose);
    for(let i=0;i<3;i++){
      piping(b,V(s*.079,-.083-.015*i,.208),V(s*.189,-.089-.018*i,.219),
        V(s*(.35-.019*i),-.053-.055*i,.24),.0029,ivory,6);
    }
    piping(b,V(0,-.116,.227),V(s*.016,-.107,.232),V(s*.049,-.127,.217),.006,pupils,5);
    sweep(b,curve(V(.035*s,.058,.184),V(.114*s,.068,.165),V(s*.173,.088,.107)),
      t=>({w:.013*(1.-t)+.006}),spots);
  }
  for(let i=-1;i<=1;i++){
    const x=.067*i;
    sweep(b,curve(V(x,.161,.045),V(x*.868,.139,.132),V(x*.742,.067+.019*Math.abs(i),.175)),
      t=>({w:.026*(1.-t)+.003,d:.008}),spots);
  }
  ellipse(b,0,-.068,.218,.032,.018,.022,nose);
  b.tri(V(-.029,-.068,.239),V(0,-.097,.238),V(.029,-.068,.239),spots);
  piping(b,V(0,-.088,.238),V(0,-.095,.236),V(0,-.118,.226),.0049,pupils,5);
  b.ring(.129,.028,7,18,ink[1],0,-.191,-.013);
  b.blob(.038,.05,.032,1,gilt,0,-.225,.13);
}

function paw(b:MeshBuilder){
  loft(b,[[-.201,.047,.052],[-.103,.052,.056],[.012,.062,.068],[.051,.063,.049],[.054,.019,.01]],12,fur);
  ellipse(b,0,.006,.041,.08,.056,.062,ivory);
  for(let i=-1;i<=1;i++){
    const x=i*.046,z=.098-.012*Math.abs(i);
    ellipse(b,x,-.015,z,.031,.046,.041,ivory);
    b.pole(V(x,-.032,z+.03),V(x,-.069,z+.039),.0081,6,spots,.0001);
  }
}

function box(b:MeshBuilder){
  b.box(1.581,.232,1.243,night,0,.188,0);
  for(let j=0;j<4;j++){
    for(const s of SIDES){
      b.box(1.524,.189,.092,j%2?chestnut:redwood,0,.4+j*.196,s*.592);
      b.box(.092,.189,1.152,j%2?redwood:chestnut,s*.715,.4+j*.196,0);
      for(const t of SIDES)b.blob(.016,.015,.014,0,brass,t*.584,.402+j*.196,s*.641);
    }
  }
  for(const s of SIDES){
    b.box(1.576,.062,.095,bronze,0,1.076,s*.601);
    b.box(1.591,.079,.095,beam,0,.334,s*.6);
    b.box(.09,.103,1.337,beam,s*.741,1.041,0);
    for(const t of SIDES){
      b.box(.104,.846,.117,night,s*.713,.661,t*.596);
      b.box(.146,.176,.142,brass,s*.713,.351,t*.6);
      b.box(.122,.072,.135,brass,s*.713,.991,t*.6);
    }
    b.box(.101,.81,.024,verde,s*.521,.705,.652);
    b.torus(.078,.016,6,14,brass,s*.52,.839,.694);
  }
  b.push().translate(-.068,.694,.657).rotateZ(.058);
  b.box(.857,.381,.018,packing);
  b.push().translate(0,.042,.014);
  caption(b,'LAMP OIL',.128,.703,ink[0]);
  b.pop();
  for(let i=0;i<4;i++)b.box(.008,.063,.007,beam,-.315+i*.028,-.106,.016);
  b.blob(.063,.062,.021,1,{color:0xad2938},.327,-.116,.029);
  b.pop();
}

function top(b:MeshBuilder){
  for(let j=0;j<5;j++)b.box(.305,.079,1.361,j%2?beam:redwood,(j-2)*.311,.039,.64);
  for(const s of SIDES){
    b.box(.11,.039,1.36,verde,s*.506,.09,.643);
    b.box(.116,.115,.053,bronze,s*.506,.057,1.315);
    b.pole(V(s*.621,.004,0),V(s*.396,.004,0),.048,8,brass);
  }
  b.box(1.602,.093,.094,bronze,0,.051,1.271);
  b.box(.208,.148,.063,night,0,-.019,1.329);
  b.torus(.039,.011,5,13,brass,0,-.051,1.381);
}

function post(b:MeshBuilder){
  for(let i=0;i<9;i++)b.box(.33,.18,1.956,i%3?redwood:chestnut,(i-4)*.335,-.021,-.204);
  for(const s of SIDES){
    b.box(2.713,.228,.206,beam,0,-.214,.616*s-.047);
    for(const t of SIDES){
      b.cyl(.107,.162,2.552,8,beam,t*1.31,-2.36,.611*s-.16);
      b.cyl(.142,.14,.111,8,bronze,t*1.31,.183,.611*s-.16);
    }
  }
  b.cyl(.179,.256,4.552,9,beam,-1.064,-.687,-.847);
  b.cyl(.211,.19,.206,9,gilt,-1.064,3.286,-.847);
  b.beam(V(-1.068,3.52,-.847),V(1.307,3.913,-.847),.193,redwood);
  b.beam(V(-1.056,2.491,-.847),V(-.029,3.713,-.847),.142,beam);
  b.pole(V(-1.066,3.901,-.847),V(1.299,3.991,-.847),.031,5,hemp);
  for(let i=0;i<5;i++)b.ring(.204,.025,6,12,hemp,-1.064,1.436+.069*i,-.847);
  b.torus(.193,.033,7,22,bronze,.987,3.857,-.847);
  b.torus(.144,.014,6,18,gilt,.987,3.857,-.847);
  for(const s of SIDES){
    b.pole(V(.987+.133*s,3.868,-.847),V(.987+.072*s,1.963,-.847),.018,6,hemp);
    b.pole(V(.987+.072*s,1.963,-.847),V(.987,1.847,-.847),.028,6,gilt);
  }
  b.push().translate(.96,1.728,-.847).rotateZ(.871);
  b.torus(.128,.032,7,18,night,0,0,0,PI*1.565);b.pop();
  b.box(1.869,.428,.116,bronze,.081,2.866,-.761);
  b.box(1.769,.376,.133,ink[2],.081,2.866,-.761);
  for(const s of SIDES)b.pole(V(.08+s*.736,2.963,-.761),V(.08+s*.736,3.736+s*.113,-.847),.018,5,hemp);
  b.push().translate(.08,2.866,-.689);
  caption(b,'QUILL',.214,1.08,packing);
  b.pop();
  // Smugglers mark a passage with two blue lamps, both pointing
  // down the same face of the cliff as the departing river.
  for(const s of SIDES){
    b.push().translate(-1.024,2.24+.348*s,-.864).rotateY(.246);
    b.box(.476,.269,.446,night);
    b.cyl(.157,.193,.173,9,{color:[0x398dbf,0xa0ffc9],kind:4,emissive:1.71},0,-.089,.206);
    b.pop();
  }
}

function unload(z:Zone){
  const dock=z.piece(({b})=>{post(b);box(b);});
  dock.name='Quill • special delivery';
  dock.position.copy(z.pt('smugglers_hollow',-10.236,16.729,.183));
  dock.rotation.y=2.312;
  const lid=z.piece(({b})=>top(b));
  lid.position.set(0,lidY,-.651);
  dock.add(lid);
  const head=z.piece(({b})=>passenger(b));
  head.name='Very small, very angry';
  dock.add(head);
  const breast=z.piece(({b})=>{
    loft(b,[[-.344,.176,.142],[-.249,.23,.181],[-.136,.189,.147],[-.026,.141,.117],[.029,.125,.091]],19,fur);
    ellipse(b,0,-.157,.114,.119,.179,.071,ivory);
    for(const side of SIDES){
      sweep(b,curve(V(.131*side,-.179,.056),V(.2*side,-.149,.193),V(.187*side,-.119,.297)),.058,fur);
    }
  });
  dock.add(breast);
  const eyes=new Group();head.add(eyes);
  eyes.position.y=.004;
  const paws:Group[]=[];
  for(const s of SIDES){
    const eye=z.piece(({b})=>{
      ellipse(b,0,0,0,.067,.052,.024,pupils,15);
      ellipse(b,0,0,.009,.056,.045,.022,gold,14);
      ellipse(b,-.011*s,0,.027,.012,.041,.007,pupils);
      ellipse(b,.009,.02,.034,.009,.009,.004,light,8);
    });
    eye.position.set(s*.103,.009,.161);
    eye.rotation.set(0,s*.473,.314*s,'YXZ');
    eyes.add(eye);
    const foot=z.piece(({b})=>paw(b));
    foot.position.x=.193*s;
    dock.add(foot);
    paws.push(foot);
  }
  let open=0,look=0,stare=0;
  const to=V(0,0,0);
  return (dt:number)=>{
    const d=dock.position.distanceTo(z.ctx!.player.pos);
    const t=z.time;
    dock.visible=d<84;
    if(!dock.visible)return;
    dock.worldToLocal(to.copy(z.ctx!.player.pos));
    const curious=d<10.71 && d>1.049;
    const previous=open;
    open=Math.max(0,Math.min(1,open+(curious?1.44:-3.13)*dt));
    const peek=ease(.29,1,open);
    if(previous<=.52&&open>.52){
      z.ctx!.fx.dust(dock.position,3,.6);
    }
    const near=ease(.9,2.1,to.z);
    const gaze=near*Math.atan2(to.x,Math.max(.158,to.z));
    look+=(Math.min(.853,Math.max(-.853,gaze))-look)*Math.min(1,dt*5.1);
    stare+=(Math.min(.22,Math.max(-.24,Math.atan2(1.46+to.y-1.26,d)))-stare)*Math.min(1,dt*6.1);
    const twitch=sin(13.2*t)*.014+.018*sin(3.3*t);
    const blink=ease(.927,1,cos(t*2.875+.831*sin(1.432*t)));
    eyes.scale.y=1-.961*blink;
    const angle=ease(0,.724,open);
    lid.rotation.x=-.558*angle-twitch*peek-.024*ease(.981,1,sin(5.13*t));
    head.position.set(.026*cos(t*2.15),.714+peek*(.576+twitch),.291);
    head.rotation.set(-stare+.073*sin(t*2.587),look,.155*cos(t*2.11),'YXZ');
    head.visible=peek>.16;
    breast.position.set(0,.677+.574*peek,.243);
    breast.visible=peek>.16;
    for(let i=0;i<2;i++){
      const pawRise=ease(.186+i*.112,.72+i*.097,open);
      paws[i].position.z=.399+pawRise*.174;
      paws[i].position.y=.869+.264*pawRise+.009*sin(t*3.11+i)*peek;
      paws[i].rotation.x=-.087+.181*cos(t*3.41+i);
      paws[i].visible=pawRise>.08;
    }
  };
}

export function specialDelivery(z:Zone){
  let show:ReturnType<typeof unload>|undefined;
  return (dt:number)=>{
    if(!z.ctx!.rpg.flag('quill_passage_open'))return;
    show??=unload(z);
    show(dt);
  };
}
