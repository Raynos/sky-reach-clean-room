/** Red sails are a warning from below. Reed bows pull the silk into
 * five scallops on each side. Peninsular patches are sewn onto the torn
 * tips. The waxed lines and sail share their points of attachment. */
import { DoubleSide, Group, Mesh, Vector3 } from 'three';
import { LAYER_SHADOW } from '../render/engine';
import { makePropMaterial } from '../render/materials';
import { MeshBuilder, type Paint } from '../util/meshBuilder';
import { clamp, damp, smoothstep } from '../util/noise';
import { takeHold } from './people/reach';
import { cloth, curve, ellipse, leather, metal, mix, patch, sweep, tint, v } from './people/shape';
import type { Humanoid } from './humanoid';

const {sin,cos,PI}=Math;
const black=0x271d33,cream=0xffe3a6,gold=0xf0a42e;
const reed:Paint={color:0x6f3625,grain:'y'},wire=cloth(0xf9d6a2),brass=metal(gold);
const sides=[-1,1] as const;
const hinge=.312;
const bars=5;

function hub(){
  const b=new MeshBuilder();
  b.pole(v(-.48),v(.48),.023,9,reed);
  for(const s of sides){
    for(let i=-3;i<=3;i++){
      const x=hinge+i*.019;
      b.pole(v((x-.01)*s),v((x+.009)*s),.029,9,leather(i%2?0x813626:0xc55628));
    }
    for(const x of [.055,.23,.393,.47])b.pole(v((x-.011)*s),v((x+.011)*s),.035,10,brass);
    b.pole(v(.10*s),v(.067*s,.69,.269),.012,5,wire);
    b.pole(v(.067*s,.69,.269),v(0,.94,.819),.012,5,wire);
    b.pole(v(.075*s),v(.021*s,.891,-.455),.009,5,wire);
  }
  sweep(b,curve(v(),v(0,.437,.27),v(0,.89,.413)),.028,reed,8);
  sweep(b,curve(v(0,.882,-.88),v(0,1.105,.31),v(0,.878,1.365)),.031,reed,8);
  // Two halves of the swallow's mask clinch the ridgepole.
  for(const s of sides){
    b.pole(v(),v(.025*s,.912,.677),.015,6,leather(0x402334));
    ellipse(b,.036*s,.916,1.17,.055,.089,.212,leather(black));
    ellipse(b,.084*s,.938,1.241,.021,.057,.074,brass);
    ellipse(b,.098*s,.941,1.249,.021,.039,.048,leather(black));
    ellipse(b,.108*s,.961,1.277,.012,.015,.018,metal(cream));
  }
  sweep(b,curve(v(0,.931,1.301),v(0,.893,1.479),v(0,.804,1.465),5),
    t=>({w:.062*(1-t)+.005,d:.054*(1-t)+.006}),brass,8);
  return b.build();
}

// u moves outwards along the leading spar. t runs down the chord.
function wingPoint(s:number,u:number,t:number){
  const section=u*bars,flute=Math.abs(sin(section*PI)),tip=u*u;
  const lead=1.284-1.49*u-.698*tip;
  const chord=1.927-.508*u-1.266*tip;
  const edge=(.23+.13*u)*flute;
  const x=s*(u*(2.53-.15*t)+.033*t*flute);
  const y=.913+.146*sin(u*PI*1.26)+.326*tip*tip+.134*sin(PI*t)
    +.073*flute*sin(PI*t*.76)-.156*t*t-.079*u*t;
  return v(x,y,lead-chord*t+t*(edge-.62*sin(PI*u)-.182*Math.min(.95,section)));
}

function half(s:number,color:number){
  const b=new MeshBuilder();
  const white=0xffedd2,dark=mix(black,color,.288),sun=mix(gold,color,.34);
  const silk=(u:number,t:number)=>wingPoint(s,u,t);
  const bright=color===0xc83319;
  // The wing itself has a double welt and a cream slasher. Leave
  // room for the waxed seams, which cast shadows on the red.
  // Put vertices directly on the cut edges. Quantising a curve to a
  // rectangular grid makes the whole band flicker on an approach.
  patch(b,bars*10,32,cloth(color,.47),(i,j,u)=>{
    const flute=Math.abs(sin(PI*u*bars)),selvage=.511+.211*flute;
    const ridge=i%10===0;
    let t:number,c:number;
    if(j<=3){
      t=[0,.056,.063,.082][j];c=j<2?black:gold;
    }else if(j<=15){
      t=.092+(selvage-.095)*(j-4)/11;
      c=tint(color,1+.15*sin(PI*u)-.122*t-.138*Number(ridge));
      if(i<2)c=dark;
      if(u>=.8&&j>=7&&j<=10)c=j===10?sun:white;
    }else{
      const h=[.006,.028,.033,.07,.082,.118,.13,.25,.39,.41,.61,.639,.74,.793,.833,.962,1][j-16];
      t=selvage+(1-selvage)*h;
      c=j<18?gold:j<21?bright?sun:dark:j<26?cream:j<28?sun:j<30?dark:j===32?gold:black;
    }
    return {p:silk(u,t),color:c,ao:ridge?.79:1};
  },false,s<0);
  const along=(t:number,dy=0)=>Array.from({length:51},(_,i)=>{
    const p=silk(i/50,t);p.y+=dy;return p;
  });
  sweep(b,along(.015),t=>({w:.039-.019*t}),reed,7);
  sweep(b,along(.081,.009),.011,brass,5);
  sweep(b,along(1),.015,leather(0x401725),6);
  for(let j=0;j<=bars;j++){
    const u=j/bars;
    const path=Array.from({length:11},(_,i)=>silk(u,i/10));
    sweep(b,path,t=>({w:(.016-.007*t)*(j===0?1.68:1)}),reed,6);
    for(const i of [0,10]){
      const p=path[i];
      ellipse(b,p.x,p.y,p.z,i?.023:.038,i?.021:.034,i?.024:.036,brass,7,5);
    }
    if(j===2||j===4){
      const base=v(s*hinge,0,0);
      for(const t of [.11,.72]){
        const anchor=silk(u,t);
        b.pole(base,anchor,.0077,5,wire);
        b.pole(base.clone().lerp(anchor,.812),anchor,.011,5,leather(black));
        const pin=base.clone().lerp(anchor,.796);
        ellipse(b,pin.x,pin.y,pin.z,.022,.048,.022,brass,8,5);
      }
    }
  }
  // Both faces carry the eye of the Gull. Jory has a turquoise iris.
  for(const face of [-1,1]){
    const mark=(a:number,t:number,dy:number)=>{
      const p=silk(a,t);p.y+=face*dy;return p;
    };
    patch(b,40,13,cloth(cream,.15),(i,j,u)=>{
      const a=2*PI*u;
      const radius=[.0035,.15,.24,.25,.41,.483,.505,.612,.734,.75,.8,.837,.854,1][j];
      const points=1+Math.max(0,radius-.65)*.8*Math.pow(cos(a*4),4);
      const x=.302+.086*cos(a)*radius*points;
      const t=.325+.158*sin(a)*radius*points;
      const c=j<3?black:j<6?bright?0x6ae6e2:gold:j<7?cream:j<=8?black:j<=10?gold:j<=11?black:cream;
      return {p:mark(x,t,.014),color:c};
    },true,s*face>0);
    const glint=mark(.294,.301,.021);
    ellipse(b,glint.x,glint.y,glint.z,.022,.009,.024,metal(white),8,4);
    // Gilt bridge and three tapering, lacquered feathers.
    for(let k=0;k<3;k++){
      const shift=.176+.087*k;
      patch(b,18,4,cloth(white,.27),(_i,j,u,t)=>{
        const x=.419+(.354-.037*k)*u;
        const y=shift+(.073+.015*k)*sin(u*PI)+.132*u;
        const width=Math.pow(1.01-u,.65)*.079+.005;
        return {p:mark(x,y+width*(t-.5),.012),color:j===0?black:j===1?gold:j===4?dark:cream};
      },false,face*s<0);
    }
    for(let k=0;k<5;k++){
      const u=.079+k*.021,t=.304+(.011*k);
      const a=mark(u,t,.012),z=mark(u+.008,t+.065,.012);
      b.pole(a,z,.008,5,wire);
    }
  }
  // Swallow tails. Long forked ends trail clear of the rider.
  for(const u of [bright?.79:.8,.40]){
    const start=silk(u,1);
    const length=(u>.7?1.25:.58)*(bright?1.36:1);
    patch(b,4,14,cloth(color,.37),(i,j,a,t)=>{
      const f=t*7.2+u*5;
      const w=(a-.5)*(.122+.063*sin(t*PI))*(1-.29*t);
      const twist=f*.54;
      const p=v(start.x+.246*s*t+.12*t*sin(f)+w*cos(twist),
        start.y-.12*t+.137*t*sin(f+.72)+w*sin(twist),
        start.z-t*length+.19*Math.pow(t,8)*(1-Math.abs(2*a-1)));
      return {p,color:i===0||i===4||j===4||j===6?gold:(j>8||bright?color:dark)};
    });
  }
  const geo=b.build();
  geo.translate(-s*hinge,0,0);
  return geo;
}

const timber=hub();
const canopies=new Map<number,ReturnType<typeof half>[]>();
let silk:ReturnType<typeof makePropMaterial>;
const hand=new Vector3();
export class RaiderSail extends Group {
  readonly wings:Mesh[]=[];
  private bank=0;
  private heading=0;
  private airborne=false;
  private fold=1;

  constructor(color=0xc8443c){
    super();
    let parts=canopies.get(color);
    if(!parts){
      parts=sides.map(s=>half(s,color));
      canopies.set(color,parts);
    }
    this.name='Crimson Kite';
    silk??=makePropMaterial({side:DoubleSide});
    const keel=new Mesh(timber,silk);
    keel.layers.enable(LAYER_SHADOW);
    this.add(keel);
    for(const s of sides){
      const leaf=new Mesh(parts[this.wings.length],silk);
      this.wings.push(leaf);
      leaf.position.x=hinge*s;
      leaf.layers.enable(LAYER_SHADOW);
      this.add(leaf);
    }
    this.visible=false;
  }

  fly(h:Humanoid,dt:number,yaw:number,time:number,duration:number,gliding:boolean){
    if(!gliding&&this.fold===1)return;
    if(gliding&&!this.airborne){
      this.heading=yaw;this.fold=this.bank=0;
    }
    this.airborne=gliding;
    if(!gliding)this.fold=Math.min(1,this.fold+dt/.512);
    this.visible=this.fold<1;
    const turn=Math.atan2(sin(yaw-this.heading),cos(yaw-this.heading));
    this.heading=yaw;
    const u=gliding?clamp(time/Math.max(.1,duration),0,1):1;
    const load=sin(PI*u);
    const roll=clamp(dt>0?-turn*.115/dt:0,-.28,.28)+.152*sin(6.28*u)*load;
    this.bank=damp(this.bank,roll,9,dt);
    const close=smoothstep(.02,.9,this.fold);
    const pack=1-smoothstep(.29,1,this.fold);
    this.scale.setScalar(h.scale*pack);
    this.position.set(0,1.864+.042*cos(4.8*u)+.328*sin(PI*close)-.472*close,.139-.51*close).multiplyScalar(h.scale);
    this.rotation.set(.18*(2*u-1)-.748*close,0,this.bank,'ZXY');
    for(let i=0;i<2;i++){
      const s=sides[i],wing=this.wings[i];
      wing.rotation.set(0,s*.956*close,s*(.049*cos(10*u)*load+1.21*close),'YZX');
    }
    if(dt>0&&gliding){
      for(const sign of sides){
        this.localToWorld(hand.set(sign*hinge,0,0));
        takeHold(h.rig,sign>0,hand,1);
      }
    }
  }
}
