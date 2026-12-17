/** Bessa carries skids of cloth on the outside of the rails. A watch
 * starts with two loose red webbing straps. The same buckle you see
 * flying from the rail lands in the brass socket at the rider's feet. */
import { BufferAttribute, DynamicDrawUsage, Group, Mesh, type Object3D, Vector3 } from 'three';
import { audio } from '../core/audio';
import type { Director } from '../game/director';
import { damp, smoothstep } from '../util/noise';
import type { Zone } from '../world/zone';
import { P, SIDES, V, beam, brass, hemp, redwood } from '../world/kitewick/craft';
import { lineKnot } from '../world/kitewick/lashing';
import { caption } from '../world/kitewick/lettering';
import { clothBolt } from '../world/kitewick/shipment';
import { patch } from '../entities/people/shape';
import { COL } from './fx';

const {sin,cos,PI}=Math;
const ivory={color:P.ivory,finish:16};
const green={color:0x235560,grain:true} as const;
const gold={color:0xffcf5b,kind:4,emissive:1.4} as const;
const mint={color:0x6fe9da,kind:4,emissive:1.65} as const;
const lip=2.66; // rail, measured from the on-deck socket
const span=22,courses=7;
const finite=(x:number)=>Math.min(1,Math.max(0,x));

function skid(z:Zone,bow:boolean){
  const rack=z.piece(({b})=>{
    b.push().translate(lip,0,0);
    for(const s of SIDES){
      b.box(1.49,.094,.142,beam,.49,.915,s*.58);
      b.beam(V(0,.24,s*.56),V(.97,.898,s*.56),.109,redwood);
      b.cyl(.079,.089,.738,7,brass,.961,.923,s*.43);
      b.beam(V(-.1,.99,s*.445),V(.922,1.11,s*.445),.063,hemp);
    }
    for(let j=0;j<5;j++)b.box(1.27,.12,.244,redwood,.548,.979,.25*(j-2));
    for(const [x,y,c] of [[.193,1.193,0x297e83],[.50,1.193,P.red],[.806,1.193,P.sail],[.333,1.458,P.ivory],[.647,1.458,0x783a56],[.507,1.711,bow?0xcd3c2d:0x37897d]]){
      b.push().translate(x,y,0).rotateY(PI*.5);
      clothBolt(b,c,1.09);
      b.pop();
    }
    for(const s of SIDES){
      const f=.453*s;
      const line=[V(-.154,1.069,f),V(.192,1.618,f),V(.481,1.891,f),V(.69,1.824,f),V(.958,1.331,f),V(1.034,.923,f)];
      for(let j=0;j<line.length-1;j++)b.pole(line[j],line[j+1],.036,6,hemp);
    }
    // Lettering faces the aisle between the two rails.
    for(const s of SIDES){
      b.box(.112,.962,.108,beam,-.058,.87,s*.698);
      b.cyl(.082,.082,.095,9,brass,-.058,1.294,s*.698);
    }
    b.push().translate(-.142,1.328,0).rotateY(-PI*.5);
    b.box(1.48,.541,.12,redwood);
    b.box(1.39,.461,.133,green);
    b.push().translate(0,-.066,.077);
    caption(b,bow?'BOW':'STERN',.225,1.039);
    b.pop();
    for(const s of SIDES)b.box(1.49,.025,.144,brass,0,s*.239,0);
    b.pop();
    b.pop();
    // Flat on the walk surface so a diagonal approach never catches.
    b.cyl(.485,.50,.036,24,beam,0,.002,0);
    b.cyl(.426,.435,.036,24,green,0,.019,0);
    b.ring(.397,.019,5,20,brass,0,.051,0);
    b.ring(.462,.012,5,22,brass,0,.041,0);
    b.box(.43,.041,.21,beam,0,.042,0);
    b.box(.38,.032,.139,brass,0,.059,0);
    for(let j=0;j<8;j++){
      const a=j*PI/4;
      b.push().rotateY(a);
      b.box(.031,.011,.075,ivory,0,.048,.326);
      b.cyl(.024,.022,.023,7,brass,0,.042,.43);
      b.pop();
    }
    for(const side of SIDES)b.box(lip-.50,.008,.023,{color:P.gold,finish:16},lip*.5+.25,.014,side*.22);
  });
  rack.name=bow?'Forward silk skid':'After silk skid';
  return rack;
}

class Tie {
  readonly base=new Group();
  private strap:Mesh;
  private buckle:Group;
  private arrow:Group;
  private seal:Group;
  private ring:Group;
  private location=new Vector3();
  private position:BufferAttribute;
  private normal:BufferAttribute;
  private tight=1;
  private tied=false;
  private latched=false;
  private before=false;
  private active=false;
  private gain=0;
  private t=0;

  constructor(private z:Zone,private bow:boolean,site:Vector3,ferry:Object3D){
    this.base.position.copy(site);
    this.base.position.y=0;
    this.base.name=bow?'Bow cargo tie':'Stern cargo tie';
    ferry.add(this.base);
    this.base.add(skid(z,bow));
    const band=z.piece(({cloth})=>{
      patch(cloth,courses,span,{color:P.red,sss:.26,finish:16},(i,j,u,t)=>{
        const arrow=Math.abs((j%8)-2-Math.abs(i-3.5))<1.12;
        const selvedge=i===0||i===courses;
        return {p:V(t*lip,.128+1.05*t,(u-.5)*.29),color:selvedge?0xf38e2b:arrow?P.ivory:P.red};
      });
    });
    this.strap=band.children[0] as Mesh;
    this.strap.frustumCulled=false;
    this.base.add(band);
    const g=this.strap.geometry;
    this.position=(g.getAttribute('position') as BufferAttribute).setUsage(DynamicDrawUsage);
    this.normal=(g.getAttribute('normal') as BufferAttribute).setUsage(DynamicDrawUsage);
    this.buckle=z.piece(({b})=>{
      b.torus(.126,.028,7,18,brass);
      b.box(.29,.096,.062,redwood,.131,0,0);
      b.push().translate(-.031,0,0).scale(.434);lineKnot(b);b.pop();
      b.cyl(.019,.025,.26,8,brass,.039,-.131,0);
      b.blob(.043,.043,.038,0,ivory,-.022,0,.05);
    });
    this.base.add(this.buckle);
    this.ring=z.piece(({b})=>{
      b.ring(.497,.024,6,24,gold);
      for(const s of SIDES){
        b.push().translate(0,0,s*.07);
        b.beam(V(-.149,0,s*.166),V(.064,0,0),.066,gold);
        b.beam(V(.264,0,s*.166),V(.064,0,0),.066,gold);
        b.pop();
      }
    },false);
    this.ring.position.y=.093;
    this.base.add(this.ring);
    this.arrow=z.piece(({b})=>{
      b.push().rotateY(-PI*.5);
      for(let j=0;j<2;j++){
        for(const s of SIDES){
          b.beam(V(s*.339,.259+j*.194,0),V(0,.023+j*.194,0),.092,j===0?gold:brass,.055);
        }
      }
      b.pop();
    },false);
    this.base.add(this.arrow);
    this.seal=z.piece(({b})=>{
      for(const s of SIDES)b.ring(.32+.08*s,.014,5,18,mint);
      b.push().translate(lip-.345,1.78,0).rotateY(-PI*.5);
      b.beam(V(-.2,.109,0),V(-.051,-.047,0),.073,mint);
      b.beam(V(-.051,-.047,0),V(.232,.248,0),.073,mint);
      b.pop();
    },false);
    this.seal.position.y=.087;
    this.base.add(this.seal);
    this.silk(0);
  }

  /** Map all eight vertices of a course to the same curve and transport
   * its normal. Both ends use actual moving-deck coordinates. */
  private silk(age:number){
    const loose=1-this.tight;
    const phase=age*6.14+(this.bow?0:1.7);
    const rise=loose*(1.94+sin(phase)*.19+sin(phase*2.1)*.062);
    const end=loose*(.91+.19*sin(phase+.6));
    const glide=loose*(.29*sin(phase*.63));
    const rim=lip-.226;
    const height=1.013-rise;
    for(let j=0;j<=span;j++){
      const t=j/span,u=1-t;
      const f=phase-7.3*t;
      const sway=.122*loose*sin(PI*t);
      const y=.112+rise+height*t+sway*cos(f)-.136*this.tight*sin(PI*t);
      const x=end+(rim-end)*t+.39*loose*sin(PI*t);
      const z=glide*u+sway*sin(f);
      const dx=rim-end+.39*loose*PI*cos(PI*t);
      const dy=height+7.3*sway*sin(f)+(.122*loose*cos(f)-.136*this.tight)*PI*cos(PI*t);
      const d=Math.max(.001,Math.hypot(dx,dy));
      const twist=u*loose*.46*cos(f+.82),c=cos(twist),s=sin(twist);
      for(let i=0;i<=courses;i++){
        const jx=j*(courses+1)+i;
        const w=(i/courses-.5)*.288;
        this.position.setXYZ(jx,x-dy/d*w*s,y+dx/d*w*s,z+w*c);
        this.normal.setXYZ(jx,-dy/d*c,dx/d*c,-s);
      }
      if(!j){
        this.buckle.position.set(x,y,z);
        this.buckle.rotation.set(-PI*.5+twist,0,Math.atan2(dy,dx),'ZXY');
      }
    }
    this.position.needsUpdate=this.normal.needsUpdate=true;
  }

  update(time:number,dt:number,state:Director['ferryWatch'],near:boolean,carrying:boolean){
    this.base.visible=near&&carrying;
    const tied=this.bow?state.bowTied:state.sternTied;
    const marked=state.nextTie===(this.bow?'bow':'stern');
    const onWatch=state.phase==='watch';
    const finished=state.phase==='secured';
    const hot=marked&&onWatch;
    if(hot&&!this.active)this.t=0;
    this.active=hot;
    this.t+=dt;
    if(tied&&!this.tied)this.latched=true;
    this.tied=tied;
    const target=onWatch&&!tied?0:1;
    const before=this.tight;
    this.tight=dt>0&&near?finite(damp(this.tight,target,target?16:7.1,dt)):target;
    if(Math.abs(this.tight-target)<.001)this.tight=target;
    if(this.tight<1||before!==1||!this.before)this.silk(time);
    this.before=this.tight===1;
    if(this.latched&&this.tight>.78){
      if(this.base.visible){
        this.buckle.getWorldPosition(this.location);
        this.z.ctx?.fx.burst(this.location,13,COL.warm,2.53,.044,.32,2.61);
        audio.play('thread_taut',{pos:this.location,pitch:this.bow?1.18:.94,volume:.78});
      }
      this.latched=false;
    }
    this.gain=dt>0?damp(this.gain,hot?1:0,10,dt):Number(hot);
    this.arrow.visible=this.ring.visible=this.gain>.03;
    if(this.arrow.visible){
      const w=this.gain;
      const u=smoothstep(0,.26,this.t);
      this.arrow.position.set(lip-.44,1.81+.16*cos(6.48*this.t)+.2*(1-u),0);
      this.arrow.scale.setScalar(w*(1.03+.07*sin(6.48*this.t)));
      this.ring.scale.setScalar(1+.33*w+.097*cos(time*5.6));
    }
    this.seal.visible=(tied||finished)&&this.tight>.74;
  }
}


export class FerryWatchView {
  private ties:Tie[]=[];
  private center:Vector3;
  constructor(private z:Zone,private director:Director){
    const deck=z.h.sites.get('ferry_deck')!;
    this.center=deck.pos;
    for(const label of ['bow','stern']){
      const eye=z.h.sites.get('ferry_watch_'+label+'_tie')!;
      this.ties.push(new Tie(z,label==='bow',eye.local!,deck.anchor!));
    }
  }
  update(dt:number){
    const {player,rpg}=this.z.ctx!;
    const near=player.pos.distanceToSquared(this.center)<118*118;
    const carrying=rpg.ferry.status==='saved'||rpg.ferry.status==='repaired';
    for(const tie of this.ties)tie.update(this.z.time,dt,this.director.ferryWatch,near,carrying);
  }
}

