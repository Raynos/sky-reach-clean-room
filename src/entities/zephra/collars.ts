import { Group, Vector3 } from 'three';
import { ZEPHRA_BODY_ARC, ZEPHRA_LOCK_FRAC, ZEPHRA_LOCK_R, zephraLockPos } from '../../game/combat';
import type { Enemy } from '../../game/contracts';
import { COL, type Fx } from '../../fx/fx';
import { P } from '../../fx/particles';
import { KIND, type MeshBuilder, type Paint } from '../../util/meshBuilder';
import { clamp, smoothstep } from '../../util/noise';
import { crownSocket } from '../../world/crown/sockets';
import { type BoneSpec, Rig } from '../rig';
import { TAU, type BoneSetter, metal, v } from '../people/shape';
import { S } from './plumes';
import { width } from './body';

const {sin,cos,PI,hypot,atan2}=Math;
const bronze=metal(0xc18044),gold=metal(0xffc464),black=metal(0x1d2034),blue=metal(0x35405a);
const ceramic:Paint={color:0xece4c8,finish:26};
const burning:Paint={color:0xff7e1c,kind:KIND.glow,emissive:2.12};
const light:Paint={color:0xffeca1,kind:KIND.glow,emissive:1.38};
const ember:Paint={color:0xb93817,kind:KIND.glow,emissive:1.08};
const tilt=.49;
const gemFront=2.225;
const LINKS=38,STEP=.884;
const sockets:Array<BoneSpec>=['brace','heart','index','left','right'].map(name=>({name,parent:null,pos:[0,0,0]}));
const links:Array<BoneSpec>=Array.from({length:LINKS},(_,j)=>({name:'link'+j,parent:null,pos:[0,0,0]}));
const latchRadius=(i:number)=>width(ZEPHRA_LOCK_FRAC[i])*1.08+.155;

/** Even the tips of the two cut stones stay inside the damage volume.
 * A rider beyond the crest and a Warden below can read the same latch. */
export function collarFacets(index:number){
  const d=Math.max(1.598,latchRadius(index)+.117);
  return {base:d,face:Math.min(gemFront,ZEPHRA_LOCK_R-.22)};
}

function collarCut(b:MeshBuilder,bone:BoneSetter,index:number){
  const r=latchRadius(index), {base,face}=collarFacets(index);
  bone('brace');
  b.push().rotateX(PI/2);
  b.cyl(r,r,1.165,27,black,0,-.582,0);
  b.pop();
  for(const side of S){
    b.torus(r,.112,6,33,bronze,0,0,side*.489);
    b.torus(r+.066,.051,6,33,gold,0,0,side*.346);
  }
  for(let j=0;j<14;j++){
    b.push().rotateZ(j*TAU/14);
    b.box(.395*r,.243,.633,blue,0,r,0);
    b.box(.26*r,.098,.583,bronze,0,r+.138,0);
    for(const s of S){
      b.cyl(.073,.082,.062,6,gold,0,r+.184,s*.183);
      if(j===0||j===1||j===13)b.cyl(.096,.133,.156,7,ceramic,0,r+.214,s*.189);
    }
    b.pop();
  }
  b.torus(.292,.094,7,14,bronze,0,-r-.184,0);
  b.box(.36,.231,.626,blue,0,-r-.118,0);
  for(const s of S){
    bone('brace');
    b.push().rotateY(s*PI/2).rotateX(tilt).translate(0,0,base);
    b.push().rotateX(PI/2);
    b.cyl(.814,.768,.44,12,black,0,-.19,0);
    b.cyl(.882,.89,.191,12,bronze,0,-.004,0);
    b.pop();
    b.torus(.786,.083,6,24,gold,0,0,.072);
    b.torus(.685,.066,6,24,blue,0,0,.181);
    for(let j=0;j<12;j++){
      b.push().rotateZ(j*TAU/12);
      b.box(.122,.266,.12,j%3?blue:ceramic,0,.831,.141);
      b.sphere(.052,7,4,bronze,0,.779,.218);
      b.pop();
    }
    b.pop();

    bone('heart');
    b.push().rotateY(s*PI/2).rotateX(tilt);
    for(let j=0;j<8;j++){
      const at=(n:number)=>v(.55*sin(TAU*n/8),.626*cos(TAU*n/8),base+.211);
      b.tri(at(j+1),at(j),v(0,0,face),j%3===1?light:j%3===2?ember:burning,true);
    }
    b.torus(.644,.034,5,24,burning,0,0,base+.231);
    b.pop();

    bone('index');
    b.push().rotateY(s*PI/2).rotateX(tilt);
    for(let j=0;j<4;j++){
      b.push().rotateZ(PI*.5*j);
      b.torus(1.106,.035,5,12,light,0,0,base+.1,PI*.314);
      b.tri(v(.13,.98,base+.204),v(0,1.38,base+.164),v(-.13,.98,base+.204),burning,true);
      b.pop();
    }
    b.pop();

    for(const dir of S){
      bone(dir<0?'left':'right');
      // The tangent (local Z) is the long axis of the collar. The shutters
      // translate along it, in front of both mirrored gems.
      const sign=-dir*s;
      b.push().rotateY(s*PI/2).rotateX(tilt).translate(.304*sign,0,base+.325);
      b.box(.599,1.062,.168,blue);
      b.box(.571,.376,.183,black);
      b.box(.081,1.081,.211,bronze,-.245*sign,0,0);
      for(const k of S){
        b.push().rotateZ(-.52*sign*k).box(.471,.07,.084,bronze,-sign*.102,k*.286,.095).pop();
        b.sphere(.062,7,4,gold,.172*sign,k*.396,.092);
      }
      b.pop();
    }
  }
}

function chainCut(b:MeshBuilder,bone:BoneSetter){
  for(let i=0;i<LINKS;i++){
    bone('link'+i);
    b.push().scale(1,1,2.37).rotateX(PI/2);
    b.torus(.227,.061,5,11,i%5===1?bronze:blue);
    b.pop();
  }
}

const center=v(),socket=v(),delta=v(),top=v(),direction=v(),contact=v();

/** Each link keeps its proportions. The floor slot winds in surplus chain.
 * After a break the loose end falls first and the brass block follows. */
export class Collar {
  readonly root=new Group();
  readonly hoop:Rig;
  private readonly tether=new Rig(links,chainCut,{cacheKey:'crown-tether'});
  private last:Vector3=v();
  private clock=0;
  private present=false;
  private exposed=false;
  private opening=0;
  private dropping=0;

  constructor(readonly index:number){
    this.hoop=new Rig(sockets,(b,set)=>collarCut(b,set,index),{cacheKey:'gale-cuff-'+index});
    this.root.name='Gale • collar '+(index+1);
    this.root.add(this.hoop.root,this.tether.root);
    this.tether.material.uniforms.uNearFade.value=1;
  }

  update(e:Enemy,dt:number,fx:Fx,flash:number){
    const {index:i,hoop,tether}=this;
    const hp=e.fx['lock'+i]??0;
    const show=hp>0&&!e.fx.freed,active=show&&e.fx.openLock===i;
    if(!show&&!this.present){
      this.root.visible=false;
      return;
    }
    this.root.visible=true;
    this.clock+=dt;
    const f=ZEPHRA_LOCK_FRAC[i];
    if(show){
      zephraLockPos(e,i,this.last);
      this.dropping=0;
      this.present=true;
      const angle=(e.fx.angle??0)-f*ZEPHRA_BODY_ARC;
      hoop.root.rotation.set(0,-angle,0);
      if(active&&!this.exposed)this.opening=.07;
      this.exposed=active;
      this.opening=clamp(this.opening+(active?1:-1)*dt*3.65,0,1);
    }else{
      if(!this.dropping&&dt>0)fx.burst(this.last,23,COL.gold,7,.13,.76,9,P.streak);
      this.dropping+=dt;
      if(this.dropping>1.17){
        this.present=false;this.root.visible=false;
        return;
      }
      hoop.root.rotation.x+=dt*2.12;
      hoop.root.rotation.z-=dt*1.87;
    }
    const drop=this.dropping;
    const spread=smoothstep(0,1,this.opening);
    hoop.root.position.copy(this.last);
    hoop.root.position.y-=drop*drop*11.7;
    hoop.root.scale.setScalar(1-.69*smoothstep(.11,.72,drop));
    hoop.dissolve=smoothstep(.21,.692,drop);
    hoop.root.visible=drop<.7;
    const pulse=.5+.5*sin(this.clock*6.44);
    hoop.bone('heart').scale.setScalar(show&&active?1:.0001);
    hoop.bone('index').scale.setScalar(show&&active?.99+.044*pulse:.0001);
    hoop.bone('index').rotation.z=0;
    hoop.bone('left').position.z=-spread*1.013;
    hoop.bone('right').position.z=spread*1.013;
    hoop.flash=show&&active?Math.min(1,flash*.76+.04*pulse):0;
    hoop.setFlashColor(1.61,.67,.292);
    hoop.setTint(active?1.28:1,active?.93:.844,active?.732:.831);
    if(active&&Math.random()<dt*(9+8*(1-hp))){
      contact.set(-cos(tilt),-sin(tilt),0).multiplyScalar(gemFront).applyQuaternion(hoop.root.quaternion).add(this.last);
      fx.parts.glow.emit({x:contact.x,y:contact.y,z:contact.z,life:.58,vy:1.38,size:.214,size1:0,
        r:1.53,g:.671,b:.19,kind:P.star,spin:3,inOut:1});
    }
    center.set(e.fx.cx,e.fx.cy-(e.fx.freed?e.stateTime*6:0),e.fx.cz);
    crownSocket(socket,center,i);
    top.copy(this.last);
    top.y-=latchRadius(i)+.384;
    if(drop>0){
      top.y=Math.max(socket.y,top.y-16*drop*drop);
      top.lerp(socket,smoothstep(.38,1.17,drop));
    }
    delta.subVectors(top,socket);
    const L=delta.length(),slack=Math.max(.05,1.83-.05*L);
    const flat=hypot(delta.x,delta.z);
    const turn=atan2(delta.x,delta.z);
    let j=0;
    for(;j<LINKS&&j*STEP<L;j++){
      const joint=tether.bones[j];
      const t=1-(j+.43)*STEP/Math.max(.04,L);
      direction.copy(delta).y+=4*slack*(2*t-1);
      joint.position.copy(socket).addScaledVector(delta,t);
      joint.position.y-=4*t*(1-t)*slack;
      joint.rotation.set(-atan2(direction.y,flat),turn,j*PI/2+.084*sin(this.clock*3-j*.61),'YXZ');
      joint.scale.setScalar(1);
    }
    for(;j<LINKS;j++){
      const joint=tether.bones[j];
      joint.scale.setScalar(0);
      joint.position.copy(socket);
    }
    tether.dissolve=smoothstep(.87,1.167,drop);
  }
  dispose(){this.hoop.dispose();this.tether.dispose()}
}

