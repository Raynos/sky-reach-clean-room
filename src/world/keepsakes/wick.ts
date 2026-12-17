/** Wick turns each proof into an enamel badge. The shape belongs to
 * the quarry. A single hook on his board takes all twenty-three. */
import type { Group } from 'three';
import { ENEMY_DEFS } from '../../game/data/enemies';
import { curve, ellipse, metal, mix, sweep } from '../../entities/people/shape';
import type { MeshBuilder, Paint } from '../../util/meshBuilder';
import { PI, P, SIDES, V, beam, brass, redwood } from '../kitewick/craft';
import { caption } from '../kitewick/lettering';
import type { Zone } from '../zone';

const gilt=metal(0xffbf44),light=metal(0xffecb6),dark=metal(0x56303d);
const colors:Record<string,number>={
  goat:0xe7a22c,wisp:0x40b3d3,kiteRaider:0xc83037,deckhand:0x2d8ba6,
  gunner:0x6a72b7,bombardier:0xf07628,brute:0xc3694b,
  skyray:0x168580,gloomwing:0x834cab,rootling:0x6d963b,sentinel:0xb27538,stormcrow:0x5363b3,
  elite_butterhorn:0xffbd29,elite_meg:0xe47ab9,elite_jory:0xe72518,elite_tollkeeper:0x0fbfae,
  elite_mothergloom:0xc02d76,elite_sunscale:0xff8521,elite_pell:0x397eae,elite_skyrender:0x196087,
  elite_ember:0xe15221,elite_gale:0x3f81d4,elite_echo:0xb363ca,
};

function dome(b:MeshBuilder,x:number,y:number,z:number,xr:number,yr:number,depth:number,angle:number,metal:Paint){
  b.push().translate(x,y,z).rotateZ(angle);
  ellipse(b,0,0,0,xr,yr,depth,metal,12,7);
  b.pop();
}

function emblem(b:MeshBuilder,kind:string,id:string,accent:number){
  const enamel={color:accent,sss:.05},shade={color:mix(accent,0x190f28,.64)};
  const glass={color:mix(accent,0xffdbaf,.28),kind:4 as const,emissive:.26};
  const jewel=(x:number,y:number,r:number,z=.136)=>{
    dome(b,x,y,z,r,r,.02,0,gilt);
    dome(b,x,y,z+.017,r*.76,r*.76,.023,0,glass);
    dome(b,x-r*.23,y+r*.2,z+.04,r*.18,r*.15,.007,-.2,light);
  };
  const wire=(x:number,y:number,xx:number,yy:number,r:number,c:Paint,z=.126)=>
    b.pole(V(x,y,z),V(xx,yy,z),r,6,c);
  for(const s of SIDES){
    if(kind==='goat'){
      // Concentric forged curves, tapering as they leave the face.
      const horn=Array.from({length:27},(_,i)=>{
        const t=i/26,a=(.83-1.86*t)*PI,r=.119-.071*t;
        return V(s*(.146+r*Math.cos(a)),.044+r*Math.sin(a),.157+t*.102);
      });
      sweep(b,horn,t=>({w:.008+.033*(1-t),color:t<.13?0x7f5135:t>.89?0xfff0c8:0xffbd44}),gilt,9);
      for(let i=1;i<horn.length-2;i+=3)b.pole(horn[i],horn[i+1],.051-.00154*i,8,i%2?dark:light);
      dome(b,.079*s,.145,.139,.034,.087,.032,-.6*s,gilt);
      dome(b,.09*s,.13,.161,.018,.066,.021,-.6*s,shade);
    }else if(kind==='wisp'||kind==='rootling'){
      for(let j=0;j<4;j++){
        const a=(j+.5)*PI/4;
        dome(b,s*Math.sin(a)*.14,.144*Math.cos(a),.132,.035,.095,.024,-s*a,gilt);
        dome(b,s*Math.sin(a)*.14,.144*Math.cos(a),.146,.024,.084,.018,-s*a,enamel);
      }
      if(kind==='wisp')jewel(.224*s,.063,.025);
      if(kind==='rootling')wire(.078*s,-.048,.176*s,-.171,.013,gilt,.117);
    }else if(kind==='sentinel'){
      for(let j=0;j<3;j++){
        b.push().translate(s*(.071+.062*j),.039,.128).rotateZ(.92*s);
        b.box(.121,.121,.098,brass);
        b.box(.093,.093,.044,shade,0,0,.047);
        b.box(.039,.039,.041,glass,0,0,.077);b.pop();
      }
      jewel(.109*s,-.086,.035);
    }else{
      // A Gull cap badge with the blade of the pin running down
      // the breast. The sky-fliers have longer, swept-back tips.
      const bird=['skyray','gloomwing','stormcrow'].includes(kind);
      const long=kind==='skyray'||kind==='kiteRaider';
      for(let j=0;j<4;j++){
        const a=s*(-.76-j*.113),x=s*(.173-.029*j),y=.096-.047*j;
        const d=.117+.023*Number(bird)+.024*Number(long)-.012*j;
        const z=.123+j*.009;
        dome(b,x,y,z,.034,d,.017,a,gilt);
        dome(b,x,y,z+.013,.023,d-.014,.015,a,j%2?enamel:shade);
      }
      if(!bird){
        dome(b,.051*s,.095,.178,.139,.051,.035,.33*s,dark);
        wire(.006*s,.041,.145*s,.104,.013,gilt,.215);
        if(kind==='gunner'||kind==='brute')b.box(.057,.059,.091,brass,.181*s,.118,.166);
      }
    }
  }
  const shield=kind==='sentinel'||kind==='bombardier';
  dome(b,0,-.019,.144,.117,.135,.058,0,shade);
  dome(b,0,-.019,.151,.099,.12,.064,0,enamel);
  if(shield){
    b.push().translate(0,0,.218).rotateZ(PI*.25);
    b.box(.135,.135,.038,dark);b.box(.112,.112,.018,brass,0,0,.02);b.pop();
    jewel(0,0,.048,.25);
  }else{
    dome(b,0,-.053,.21,.087,.051,.043,0,dark);
    for(const s of SIDES){
      dome(b,s*.051,-.041,.248,.017,.009,.008,.34*s,light);
      dome(b,s*.041,-.026,.252,.028,.007,.008,.32*s,gilt);
    }
    if(kind==='goat'){
      dome(b,0,-.115,.201,.056,.046,.049,0,light);
      dome(b,0,-.112,.245,.033,.019,.026,0,dark);
    }else if(kind!=='wisp'){
      b.tri(V(-.029,-.06,.249),V(.029,-.06,.249),V(0,-.169,.228),light,true);
    }
    jewel(0,.058,.041,.207);
  }
  // A tool, a horn, or the shape of the flight feathers distinguishes
  // quarries with the same colours when the board is in the shade.
  for(const s of SIDES){
    if(kind==='brute'){
      b.push().translate(.09*s,-.036,.221).rotateZ(-s*.626);
      b.box(.022,.281,.026,dark);b.box(.018,.266,.029,gilt);
      b.box(.161,.083,.064,brass,0,.158,0);
      for(const end of SIDES)b.box(.032,.114,.072,light,.08*end,.158,0);
      b.pop();
      if(id==='elite_ember')for(let k=0;k<3;k++){
        dome(b,s*(.031+.047*k),.176-.016*k,.159,.021,.087,.022,-s*(.06+.36*k),k===1?light:enamel);
      }
    }
    if(kind==='gunner'){
      b.torus(.042,.012,6,13,light,.052*s,-.043,.264);
      jewel(.052*s,-.043,.024,.269);
    }
    if(kind==='kiteRaider'||id==='elite_meg'||id==='elite_mothergloom'){
      const h=id==='elite_meg'?.275:.238;
      b.tri(V(.012*s,.059,.147),V(.103*s,.006,.146),V(.149*s,h,.15),light,true);
      b.tri(V(.033*s,.079,.152),V(.1*s,.024,.151),V(.141*s,h-.026,.155),enamel,true);
    }
    if(kind==='stormcrow'){
      const rise=id==='elite_gale'?.054:0;
      for(let k=0;k<3;k++)dome(b,s*(.033+.037*k),.152-.032*k+rise,.15,
        .018,.099-.018*k,.017,-s*(.42+.28*k),k===0?light:enamel);
      if(id==='elite_skyrender')wire(.03*s,-.048,.118*s,-.224,.009,light,.21);
      if(id==='elite_gale')jewel(.185*s,-.133,.041,.177);
    }
    if(kind==='skyray'||kind==='gloomwing')for(let j=0;j<3;j++){
      const x1=.106+.051*j,y1=-.031+.045*j;
      b.tri(V(.094*s,-.067,.174),V(.258*s,.143,.168),V(s*(x1+.045),y1-.107,.173),j===1?light:enamel,true);
    }
    if(id==='elite_echo')for(let j=0;j<2;j++)b.torus(.15+.033*j,.011,5,22,light,.015*s,0,.096);
    if(id==='elite_tollkeeper'||id==='elite_butterhorn'){
      b.torus(.027,.008,6,11,brass,.12*s,-.123,.153);
      b.lathe([[.011,.093],[.041,.063],[.048,.028],[.067,0],[.03,0],[.011,.03]],10,gilt,.12*s,-.231,.153);
    }
  }
  if(kind==='bombardier'){
    wire(0,.102,.069,.194,.021,light);
    for(let k=0;k<5;k++)dome(b,.072,.18,.174,.012,.086,.018,k*.61,gilt);
  }
  if(id==='elite_sunscale')b.torus(.214,.02,6,28,gilt,0,.021,.105);
  if(id==='elite_jory'||id==='elite_pell')for(let j=0;j<3;j++)dome(b,.074-j*.027,.15,.184,.022,.096,.022,-.84+j*.45,j===1?light:enamel);
}

export function trophyBadge(b:MeshBuilder,id:string){
  const hunt=ENEMY_DEFS[id];
  const tint=colors[id]??colors[hunt.kind];
  const prized=hunt.rank==='elite';
  // The backing card covers the former notice all the way to its pin.
  b.box(.87,1.128,.048,redwood,0,-.037,-.205);
  b.box(.841,1.089,.034,brass,0,-.037,-.177);
  b.box(.814,1.062,.034,{color:mix(tint,0x271423,.754),finish:16},0,-.037,-.152);
  for(const s of SIDES){
    b.box(.019,.888,.023,brass,s*.375,-.028,-.125);
    b.push().translate(.337*s,.394,-.128).rotateZ(PI/4);
    b.box(.084,.084,.024,brass);
    b.box(.047,.047,.027,light);
    b.pop();
  }
  b.cyl(.033,.033,.16,8,brass,0,.258,0);
  b.torus(.053,.016,6,18,brass,0,.439,0);
  b.torus(.043,.011,6,15,gilt,0,.356,0);
  for(const s of SIDES){
    b.push().translate(.111*s,-.295,.023).rotateZ(.31*s);
    b.box(.152,.321,.021,{color:tint,finish:16});
    for(const edge of SIDES)b.box(.013,.32,.025,brass,edge*.056,0,0);
    b.pop();
  }
  b.push().rotateX(PI/2);
  b.cyl(.369,.366,.061,32,beam,0,-.032,0);
  b.cyl(.35,.358,.052,32,gilt,0,.019,0);
  b.cyl(.31,.312,.046,32,{color:mix(tint,0x0a142d,.826)},0,.049,0);
  b.pop();
  b.torus(.335,.021,7,36,brass,0,0,.059);
  b.torus(.302,.011,6,36,light,0,0,.076);
  for(let i=0;i<24;i++){
    b.push().rotateZ(i*PI/12);
    if(i%3===0&&prized){
      b.push().translate(0,.34,.08).scale(.867,1.45,1).rotateZ(PI/4);
      b.box(.068,.068,.034,brass);
      b.box(.045,.045,.024,{color:tint},0,0,.029);
      b.pop();
    }else b.blob(.011,.019,.014,0,light,0,.329,.079);
    b.pop();
  }
  emblem(b,hunt.kind,id,tint);
  b.push().translate(0,-.427,.103);
  b.box(.841,.162,.054,brass);
  b.box(.803,.136,.062,{color:0x381829});
  b.push().translate(0,0,.033);
  caption(b,hunt.name.toUpperCase(),.083,.753,{color:P.ivory});
  b.pop();b.pop();
}

export function wick(z:Zone,parent:Group){
  const bracket=z.piece(({b})=>{
    b.box(.117,.083,.274,redwood,0,.007,-.092);
    b.torus(.052,.012,5,16,brass,0,0,.057);
    b.pole(V(0,0,0),V(0,0,.119),.019,8,beam);
    b.blob(.031,.031,.019,0,brass,0,0,.127);
  });
  bracket.name='Wick • a good hook';
  bracket.position.set(11.96,2.141,8.814);
  bracket.rotation.y=PI;
  parent.add(bracket);
  const cabinet=new Map<string,Group>();
  let current:Group|undefined,showing:string|null=null;
  return ()=>{
    const id=z.ctx!.rpg.keepsakes.trophy;
    if(showing!==id){
      current?.removeFromParent();
      if(id){
        current=cabinet.get(id);
        if(!current){
          current=z.piece(({b})=>trophyBadge(b,id));
          current.name='Wick • '+ENEMY_DEFS[id].name;
          cabinet.set(id,current);
        }
        current.position.set(0,-.443,.092);
        bracket.add(current);
      }else current=undefined;
      showing=id;
    }
    if(current)current.rotation.y=.08*Math.cos(z.time*1.72);
  };
}
