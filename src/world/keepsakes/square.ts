/** Souvenirs live in the same frame as the moving shops. Ora tunes
 * five sets of pipes. Running under them sounds the scale in order. */
import { Group, Vector3 } from 'three';
import { audio } from '../../core/audio';
import type { MeshBuilder } from '../../util/meshBuilder';
import { P, PI, SIDES, V, beam, brass, hemp, redwood } from '../kitewick/craft';
import { caption } from '../kitewick/lettering';
import { createOdaKite, type OdaKite } from '../kitewick/odaKite';
import type { Zone } from '../zone';
import { wick } from './wick';

const {cos,sin}=Math;
const tones=[1,9/8,5/4,3/2,5/3];
const pendants=[0x6dcaad,0xe05a39,0xa9d8f1,0xffac44,0xc49ce9];
const velvet={color:0x462435,finish:16};
const lace={color:P.ivory,finish:16};
const wood={color:0x713741,grain:true} as const;

function resonator(b:MeshBuilder,i:number,note:number){
  const length=.697/tones[i],r=.116;
  const dye={color:pendants[note%5],kind:4 as const,emissive:.67};
  b.pole(V(0,0,0),V(0,-.12,0),.013,6,hemp);
  b.torus(.044,.008,6,11,brass,0,-.068,0);
  b.lathe([[.009,-.075],[.137,-.147],[.17,-.179],[.165,-.199],[.071,-.19],[.011,-.179]],12,brass);
  for(let j=0;j<4;j++){
    const a=j*PI*.5+.33,x=cos(a)*r,z=sin(a)*r;
    const h=length*(.96+.111*sin((j+note)*1.328));
    b.cyl(.023,.032,h,9,dye,x,-.208-h,z);
    for(const t of [-.193,-.21-h]){
      b.cyl(.031,.036,.041,8,brass,x,t,z);
      b.cyl(.036,.037,.008,8,velvet,x,t+.017,z);
    }
  }
  const h=-.304-length;
  b.cyl(.006,.009,-h-.15,5,hemp,0,h,0);
  b.blob(.059,.061,.059,1,brass,0,-.16-.844*length,0);
  b.push().translate(0,h-.025,0).scale(.745,1,.75).rotateZ(PI/4);
  b.box(.144,.144,.032,velvet);
  b.box(.123,.123,.036,dye);
  b.box(.059,.059,.041,brass);
  b.pop();
}

function ora(z:Zone,parent:Group){
  const frame=new Group();
  frame.name='Ora • a street of five notes';
  frame.position.set(-6.53,3.37,3.74);
  frame.rotation.y=PI;
  const sockets=z.piece(({b})=>{
    b.box(5.89,.093,.094,redwood,0,.075,0);
    for(const side of SIDES){
      b.beam(V(side*2.91,.066,0),V(side*3.12,.09,-.32),.087,redwood);
      b.box(.15,.118,.136,brass,side*2.85,.073,0);
    }
    for(let i=0;i<5;i++){
      b.torus(.074,.016,6,12,brass,(i-2)*1.035,.029,0);
    }
  });
  frame.add(sockets);
  parent.add(frame);
  const voices:Group[]=[];
  const hit=[0,0,0,0,0],at=new Vector3(),sound=new Vector3();
  let inside=-1,played=-10,key='';
  const decorate=()=>{
    const rpg=z.ctx!.rpg;
    const found=rpg.core.state.collectibles.chime;
    const ready=!!rpg.flag('ora_chimes_arranged');
    frame.visible=ready;
    if(!ready){inside=-1;return;}
    const signature=found.join(',');
    if(signature===key&&voices.length)return;
    key=signature;
    const parts=found.map(id=>Number.parseInt(id.split('_')[1],10)||1);
    for(let i=0;i<5;i++){
      const mark=parts[i]??i+1;
      if(!voices[i]){
        const voice=z.piece(({b})=>resonator(b,i,mark));
        voice.position.set((i-2)*1.035,0,0);
        voice.name='Ora • '+mark;
        voices[i]=voice;
        frame.add(voice);
      }
    }
    for(let j=5;j<parts.length;j++){
      const index=j%5,tag='Bead '+j;
      if(voices[index].getObjectByName(tag))continue;
      const tier=Math.floor(j/5),pitch=parts[j],y=-.112* tier;
      const bead=z.piece(({b})=>{
        b.beam(V(0,0,0),V(0,-.115,0),.012,hemp);
        b.blob(.051,.063,.049,0,{color:pendants[pitch%5],kind:4 as const,emissive:.42},0,-.064,0);
        b.cyl(.042,.044,.019,7,brass,0,-.022,0);
      });
      bead.name=tag;
      bead.position.set(.263,y+.108,0);
      voices[index].add(bead);
    }
    for(let i=0;i<5;i++)for(const child of voices[i].children)if(child.name.startsWith('Bead '))child.visible=Number(child.name.slice(5))<parts.length;
  };
  return (dt:number,t:number)=>{
    decorate();
    if(!frame.visible)return;
    frame.worldToLocal(at.copy(z.ctx!.player.pos));
    const index=Math.round(at.x/1.035)+2;
    const under=at.z>-.62&&at.z<2.46&&at.y> -4.2&&at.y<-.34&&index>=0&&index<5;
    const strike=under?index:-1;
    if(strike>=0&&inside!==strike&&t-played>.082&&dt>0){
      played=t;
      hit[strike]=1;
      voices[strike].getWorldPosition(sound);
      sound.y-=.68;
      audio.play('wisp_chime',{pos:sound,pitch:tones[strike],volume:.447,power:.33});
    }
    inside=strike;
    for(let i=0;i<5;i++){
      hit[i]*=Math.exp(-dt*3.7);
      const age=3.69*t+i*.934;
      voices[i].rotation.set(.117+.105*sin(age*.74),.22*sin(age),.087*cos(age*.82)+hit[i]*.5*sin(20*t+.3*i));
    }
  };
}

function prizeCase(b:MeshBuilder){
  for(const s of SIDES){
    b.pole(V(.709*s,.348,-.517),V(.709*s,.348,0),.069,9,beam);
    b.pole(V(.62*s,-.426,-.439),V(.62*s,-.426,.04),.055,8,beam);
    b.torus(.034,.013,6,13,brass,.731*s,.38,.102);
  }
  b.box(1.736,1.055,.163,redwood);
  b.box(1.611,.938,.192,brass);
  b.box(1.567,.897,.214,wood);
  b.push().translate(.299,.249,.115);
  caption(b,'FAST POST',.119,.814,lace);
  b.pop();
  b.push().translate(.307,-.28,.122);
  caption(b,'SECONDS',.092,.665,{color:P.gold});b.pop();
  b.push().translate(-.452,.015,.118).rotateX(PI/2);
  b.cyl(.319,.314,.054,26,beam);
  b.cyl(.296,.299,.037,26,brass,0,.052,0);
  b.cyl(.257,.254,.048,26,lace,0,.084,0);
  b.pop();
  for(let i=0;i<30;i++){
    b.push().translate(-.452,.015,.256).rotateZ(PI*i/15);
    b.box(.011,.026+.031*Number(i%5===0),.013,velvet,0,.228,0);
    b.pop();
  }
}

function brisa(z:Zone,parent:Group){
  const frame=z.piece(({b})=>prizeCase(b));
  frame.name='Brisa • Post Office';
  frame.position.set(14.07,2.081,6.14);
  frame.rotation.y=-PI/2;
  parent.add(frame);
  const records=new Map<number,Group>();
  let previous=-1,held:Group|undefined;
  return ()=>{
    const rpg=z.ctx!.rpg;
    const ms=rpg.flag('brisa_post_ms');
    const score=ms||61000;
    if(previous===ms)return;
    previous=ms;
    held?.removeFromParent();
    if(!records.has(ms)){
      const result=z.piece(({b})=>{
        const text=(score/1000).toFixed(2);
        const [whole,hundredths]=text.split('.');
        b.push().translate(.135,-.029,.122);
        caption(b,whole,.228,.428,lace);b.pop();
        b.blob(.019,.019,.013,0,brass,.388,-.13,.127);
        b.push().translate(.573,-.071,.122);
        caption(b,hundredths,.137,.268,lace);b.pop();
        b.push().translate(-.452,.015,.27).rotateZ(-PI*2*(score%60000)/60000);
        b.box(.027,.272,.038,velvet,0,.085,0);
        b.blob(.045,.045,.027,1,brass,0,0,.028);
        b.pop();
        if(ms){
          for(const s of SIDES){
            b.push().translate(s*.776,-.627,0).rotateZ(s*.173);
            b.box(.174,.541,.07,{color:ms<61000?P.red:P.plum,finish:16});
            b.box(.137,.048,.079,brass,0,-.183,0);
            b.pop();
          }
          b.push().translate(0,-.617,.067);
          b.box(1.264,.288,.11,brass);
          b.box(1.213,.245,.129,velvet);
          b.push().translate(0,0,.071);
          caption(b,ms<61000?'NEW RECORD':'DELIVERED',.137,1.09,lace);
          b.pop();b.pop();
        }
      });
      result.name=score<61000?'Quicker than Brisa':'Fast Post';
      records.set(ms,result);
    }
    held=records.get(ms)!;
    frame.add(held);
  };
}

function villageKite(z:Zone,parent:Group){
  let kite:OdaKite|undefined;
  const frame=new Group();
  parent.add(frame);
  frame.name='Kitewick • three lengths of silk';
  frame.position.set(3.41,3.47,-4.08);
  const tether=z.piece(({b})=>{
    b.pole(V(0,0,0),V(0,.153,0),.119,8,brass);
    b.torus(.133,.024,6,18,brass,0,.225,0);
    b.pole(V(0,.23,0),V(0,5.591,0),.014,5,hemp);
  });
  frame.add(tether);
  return (time:number)=>{
    const pattern=z.ctx!.rpg.keepsakes.kite;
    frame.visible=!!pattern;
    if(!pattern)return;
    kite??=createOdaKite(frame);
    frame.rotation.set(.155+.114*cos(time*1.63),0,.21+.087*sin(1.764*time));
    kite.node.position.set(0,5.59,0);
    kite.node.rotation.set(.237+.12*sin(2.6*time),-.417+.198*sin(1.419*time),-.23+.284*cos(time*2.573),'YXZ');
    kite.node.scale.setScalar(.79);
    kite.pose(time,1,pattern);
  };
}

export function marketMemories(z:Zone){
  const parent=new Group(),journey=z.kitewick!;
  parent.name='Street keepsakes';
  journey.node.add(parent);
  const award=wick(z,parent),tune=ora(z,parent),record=brisa(z,parent),silk=villageKite(z,parent);
  const focus=new Vector3();
  return (dt:number)=>{
    journey.node.getWorldPosition(focus);
    parent.visible=z.ctx!.player.pos.distanceToSquared(focus)<88*88;
    if(!parent.visible)return;
    award();
    tune(dt,z.time);
    record();
    silk(z.time);
  };
}
