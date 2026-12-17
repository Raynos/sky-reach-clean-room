/** Westgate and the last ride share a kite, a piece of thread, and the people
 * holding it. The dynamic endpoint is the actual palm after the arms solve. */
import {
  DynamicDrawUsage, Group, Mesh, Quaternion, Sphere, Vector3, type BufferAttribute,
} from 'three';
import { makeBoard, turnBoard } from '../entities/board';
import type { EnemyViews } from '../entities/enemyViews';
import { palm, takeHold } from '../entities/people/reach';
import { cloth, metal, sweep, v } from '../entities/people/shape';
import type { Rig } from '../entities/rig';
import type { Player } from '../player/player';
import { propMaterialDouble } from '../render/materials';
import { MeshBuilder } from '../util/meshBuilder';
import { damp, smoothstep } from '../util/noise';
import { setOdaKiteAway } from '../world/kitewick/odaKite';
import type { Zone } from '../world/zone';
import { COL, type Fx } from './fx';
import { RamKite } from './ramKite';

const ropeSteps=28,ropeSides=5;
const {sin,cos,PI}=Math;
const point=v(),side=v(),up=v(),a=v(),along=v();
const rotation=new Quaternion(),xAxis=v(1),zAxis=v(0,0,1);

function line(){
  const b=new MeshBuilder();
  sweep(b,Array.from({length:ropeSteps+1},(_,i)=>v(0,0,i/ropeSteps)),.009,cloth(0xffe3a6,.41),ropeSides);
  const g=b.build();
  g.boundingSphere=new Sphere(v(),18);
  const points=g.getAttribute('position') as BufferAttribute;
  points.setUsage(DynamicDrawUsage);
  const cord=new Mesh(g,propMaterialDouble());
  cord.name='Oda • flax line';
  const alongLine=(t:number,p:Vector3,slack:number,time:number)=>{
    p.copy(along).multiplyScalar(t);
    const free=4*t*(1-t);
    p.y-=(.057+.57*slack)*free;
    p.x+=free*(.03+slack*.3)*sin(time*3.8-3.9*t);
    p.z+=free*.04*sin(4.3*time+t*3.1);
  };
  const aim=(from:Vector3,to:Vector3,time:number,tension:number)=>{
    cord.position.copy(from);
    along.subVectors(to,from);
    const looseness=1-tension;
    side.crossVectors(along,xAxis).normalize();up.crossVectors(along,side).normalize();
    for(let i=0;i<=ropeSteps;i++){
      const t=i/ropeSteps;
      alongLine(t,point,looseness,time);
      for(let j=0;j<ropeSides;j++){
        const theta=j*PI*2/ropeSides;
        const r=(i===1||i===ropeSteps-1)?.016:.0085;
        a.copy(point).addScaledVector(side,r*cos(theta)).addScaledVector(up,r*sin(theta));
        points.setXYZ(i*ropeSides+j,a.x,a.y,a.z);
      }
    }
    points.needsUpdate=true;
  };
  return {cord,aim};
}
function reel(){
  const b=new MeshBuilder();
  b.pole(v(-.13),v(.13),.017,8,{color:0x774431,grain:'x'});
  for(const sign of [-1,1]){
    b.pole(v(sign*.065),v(sign*.079),.057,14,metal(0xe4a145));
    b.pole(v(sign*.08),v(sign*.116),.023,9,cloth(0xbc3427));
  }
  for(let j=-3;j<=3;j++){
    b.push().translate(.018*j,0,0).rotateY(PI/2);
    b.torus(.035,.009,5,14,cloth(j%2?0xffe4aa:0xffefc9));b.pop();
  }
  const grip=new Mesh(b.build(),propMaterialDouble());
  grip.name='Oda • reel';
  return grip;
}
function flick(r:Rig,t:number){
  const spring=1-smoothstep(.04,.86,t);
  const kick=.54*spring+.49*sin(smoothstep(0,.56,t)*PI);
  r.bone('legR').quaternion.multiply(rotation.setFromAxisAngle(xAxis,-kick));
  r.bone('shinR').quaternion.multiply(rotation.setFromAxisAngle(xAxis,.25*spring));
  r.bone('footR').quaternion.multiply(rotation.setFromAxisAngle(xAxis,-.28*spring));
  r.bone('spine').quaternion.multiply(rotation.setFromAxisAngle(xAxis,-.23*spring));
  r.bone('armL').quaternion.multiply(rotation.setFromAxisAngle(zAxis,.84*kick));
  r.bone('armR').quaternion.multiply(rotation.setFromAxisAngle(xAxis,.42*kick));
}

export class OdaView {
  private tackle=new Group();
  private grip=reel();
  private string=line();
  private snag:RamKite;
  private board=makeBoard();
  private weight=0;
  private beat='';
  private hand='';
  private readonly target=v();
  private readonly knot=v();

  constructor(private zone:Zone,private player:Player,private fx:Fx,views:EnemyViews){
    this.snag=new RamKite(zone,views);
    this.tackle.name='Oda • the first and last flight';
    this.tackle.visible=this.board.visible=false;
    this.tackle.add(this.grip,this.string.cord);
    this.board.name='Brisa • the spare';
    zone.h.scene.add(this.board,this.tackle);
  }
  update(dt:number){
    const z=this.zone,state=z.odaJourney?.state;
    if(!state)return;
    const {spareBoard,brisa,kite}=state;
    const t=z.time;
    this.board.visible=spareBoard.visible;
    if(spareBoard.visible){
      this.board.position.copy(spareBoard.pos);
      this.board.quaternion.copy(spareBoard.rotation);
      this.board.position.y+=.025*sin(t*4);
      turnBoard(this.board,dt,brisa==='kick'?1:.12);
    }
    if(brisa==='kick'||brisa==='skid'){
      const rider=z.npcs.get('brisa');
      if(rider&&brisa==='kick'&&dt>0)flick(rider.man.rig,state.brisaProgress);
      if(rider&&this.beat!==brisa){
        rider.node.getWorldPosition(a);
        if(brisa==='skid')this.fx.dust(a,9,.78,COL.dust,.48);
        else this.fx.burst(a,9,COL.warm,2.5,.043,.28,2.2);
      }
    }
    this.beat=brisa;
    const oda=z.npcs.get('oda');
    if(oda?.board&&state.phase==='flight'&&oda.board.visible){
      const twist=state.wobble;
      oda.board.rotation.z+=twist*.237;
      oda.board.position.set(0,-.06,0).applyQuaternion(oda.board.quaternion);
      oda.man.root.quaternion.copy(oda.board.quaternion);
      if(dt>0)oda.man.rig.bone('armR').quaternion.multiply(rotation.setFromAxisAngle(zAxis,-.38*twist));
    }
    const caught=this.snag.update(dt,this.knot,!!this.hand);
    const wing=setOdaKiteAway(z,kite.visible||caught);
    if(caught&&wing){
      this.hand='';this.weight=0;
      this.tackle.visible=true;
      this.grip.visible=false;
      this.string.aim(this.snag.horn,this.snag.knot,t,.39);
      this.snag.pose(wing,t);
      return;
    }
    if(wing)wing.node.scale.setScalar(1);
    this.tackle.visible=!!wing&&kite.visible;
    if(!kite.visible||!wing){
      this.hand='';this.weight=0;
      return;
    }
    if(this.hand!==kite.holder){
      if(!this.hand)this.knot.copy(kite.knot);
      this.hand=kite.holder;this.weight=0;
    }
    const hero=kite.holder==='warden';
    const hand=hero?this.player.hero:oda?.man;
    this.weight=damp(this.weight,1,18,dt);
    this.target.copy(kite.grip);
    if(hand){
      // A pull on the leading arm. With free controls, combat and casts
      // have priority. The line follows the released wrist through a swing.
      const loose=hero&&(this.player.firstPerson||hand.anim.action!=='');
      // Oda's left sleeve is pinned. The Warden leads with the left hand.
      if(dt>0&&!loose)takeHold(hand.rig,hero,this.target,.93*this.weight);
      hand.rig.bone(hero?'handL':'handR').localToWorld(this.target.copy(palm));
    }
    this.knot.lerp(kite.knot,1-Math.exp(-dt*(8+7*kite.tension)));
    if(this.knot.distanceToSquared(kite.knot)>11)this.knot.copy(kite.knot);
    const x=this.knot.x-this.target.x,zOff=this.knot.z-this.target.z;
    const yaw=Math.atan2(x,zOff);
    this.grip.position.copy(this.target);
    this.grip.rotation.set(-.41,yaw,.18+.08*sin(3*t),'YXZ');
    this.grip.visible=!hero||!this.player.firstPerson;
    this.string.aim(this.target,this.knot,t,kite.tension);
    wing.node.position.copy(this.knot);
    // The bridle looks into the line. The paper leans back from the holder.
    wing.node.rotation.set(.46+.06*cos(3.27*t),yaw+PI+.134*sin(t*1.64),.236*sin(t*2.41)-.17*state.wobble,'YXZ');
    wing.pose(t,.56+.71*kite.tension,z.ctx?.rpg.boardPatch??null);
  }
}
