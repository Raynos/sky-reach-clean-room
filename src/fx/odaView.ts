/** Westgate and the last ride share a kite, a piece of thread, and the people
 * holding it. The dynamic endpoint is the actual palm after the arms solve. */
import {
  DoubleSide, DynamicDrawUsage, Group, Mesh, Quaternion, Sphere, Vector3, type PerspectiveCamera, type BufferAttribute,
} from 'three';
import { makeBoard, turnBoard } from '../entities/board';
import type { EnemyViews } from '../entities/enemyViews';
import { palm, takeHold } from '../entities/people/reach';
import { cloth, metal, sweep, v } from '../entities/people/shape';
import type { Rig } from '../entities/rig';
import type { CameraRig } from '../player/camera';
import type { Player } from '../player/player';
import { makePropMaterial } from '../render/materials';
import { MeshBuilder } from '../util/meshBuilder';
import { damp, smoothstep } from '../util/noise';
import { audio } from '../core/audio';
import { setOdaKiteAway } from '../world/kitewick/odaKite';
import type { Zone } from '../world/zone';
import { COL, type Fx } from './fx';
import type { FirstWind } from './firstWind';
import { RamKite } from './ramKite';

const ropeSteps=28,ropeSides=5;
const {sin,cos,PI}=Math;
const point=v(),side=v(),up=v(),a=v(),along=v();
const rotation=new Quaternion(),xAxis=v(1),zAxis=v(0,0,1);

function kiteLine(){
  const b=new MeshBuilder();
  sweep(b,Array.from({length:ropeSteps+1},(_,i)=>v(0,0,i/ropeSteps)),.009,cloth(0xffe3a6,.41),ropeSides);
  const g=b.build();
  g.boundingSphere=new Sphere(v(),18);
  const points=g.getAttribute('position') as BufferAttribute;
  points.setUsage(DynamicDrawUsage);
  const normals=g.getAttribute('normal') as BufferAttribute;
  normals.setUsage(DynamicDrawUsage);
  const cord=new Mesh(g,makePropMaterial({side:DoubleSide}));
  cord.name='Oda • flax line';
  const alongLine=(t:number,p:Vector3,slack:number,time:number)=>{
    p.copy(along).multiplyScalar(t);
    const free=4*t*(1-t);
    p.y-=(.057+.57*slack)*free;
    p.x+=free*(.03+slack*.3)*sin(time*3.8-3.9*t);
    p.z+=free*.04*sin(4.3*time+t*3.1);
  };
  const aim=(from:Vector3,to:Vector3,time:number,tension:number,thickness=1)=>{
    cord.position.copy(from);
    along.subVectors(to,from);
    const looseness=1-tension;
    side.crossVectors(along,xAxis).normalize();up.crossVectors(along,side).normalize();
    for(let i=0;i<=ropeSteps;i++){
      const t=i/ropeSteps;
      alongLine(t,point,looseness,time);
      for(let j=0;j<ropeSides;j++){
        const theta=j*PI*2/ropeSides;
        const r=((i===1||i===ropeSteps-1)?.012:.006)*thickness;
        a.copy(side).multiplyScalar(cos(theta)).addScaledVector(up,sin(theta));
        normals.setXYZ(i*ropeSides+j,a.x,a.y,a.z);
        a.copy(point).addScaledVector(side,r*cos(theta)).addScaledVector(up,r*sin(theta));
        points.setXYZ(i*ropeSides+j,a.x,a.y,a.z);
      }
    }
    normals.needsUpdate=points.needsUpdate=true;
  };
  return {cord,aim};
}
function reel(){
  const b=new MeshBuilder();
  b.pole(v(-.13),v(.13),.017,8,{color:0x774431,grain:'x'});
  for(const sign of [-1,1]){
    b.pole(v(sign*.065),v(sign*.074),.057,22,metal(0xe4a145));
    b.pole(v(sign*.074),v(sign*.079),.049,22,cloth(0x5b2429));
    b.pole(v(sign*.08),v(sign*.116),.023,9,cloth(0xbc3427));
    b.pole(v(sign*.116),v(sign*.122),.025,12,metal(0xe4a145));
    b.pole(v(sign*.13),v(sign*.132),.009,10,metal(0x7ccecd));
    for(let j=0;j<8;j++){
      const angle=j*PI/4;
      const y=.039*sin(angle),z=.039*cos(angle);
      b.pole(v(sign*.079,y,z),v(sign*.081,y,z),.004,7,metal(0xffbd63));
    }
  }
  for(let j=-3;j<=3;j++){
    b.push().translate(.018*j,0,0).rotateY(PI/2);
    b.torus(.035,.009,5,14,cloth(j%2?0xffe4aa:0xffefc9));b.pop();
  }
  const grip=new Mesh(b.build(),makePropMaterial({side:DoubleSide}));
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
  private string=kiteLine();
  private snag:RamKite;
  private board=makeBoard();
  private weight=0;
  private beat='';
  private gustStart=0;
  private hand='';
  private offer=0;
  private greeting=0;
  private payout=0;
  private duck=0;
  private answer=0;
  private readonly giver=v();
  private readonly spool=v();
  private readonly lead=v();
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
  /** Oda indicates the real pilot waiting down the road. The pilot
   * answers on her own board. Skipping a line never delays the kick. */
  introduce(line:string, dt:number) {
    const state=this.zone.odaJourney?.state;
    const present=state?.phase==='opening' && (state.brisa==='arrival'||state.brisa==='skid');
    const name=present && line.includes('Brisa');
    this.answer=name?this.answer+dt:0;
    this.greeting=present ? damp(this.greeting, name?1:0, name?3.6:5.7, dt) : 0;
    if(this.greeting<.001)this.greeting=0;
    this.zone.npcs.salute=this.answer;
    return this.greeting;
  }

  showPilot(oda:Vector3, rig:CameraRig, scale:number) {
    if (!this.greeting || !rig.motionScale) return;
    const brisa=this.zone.npcs.get('brisa');
    if(!brisa)return;
    brisa.node.getWorldPosition(a);
    const distance=Math.hypot(a.x-oda.x,a.z-oda.z);
    if(distance<3||distance>24)return;
    const x=(a.x-oda.x)/distance,z=(a.z-oda.z)/distance;
    const tall=rig.camera.aspect<1;
    const range=scale*(tall?1.47:1.24);
    const offset=range*(tall?.39:.77);
    const aim=range*(tall?.162:.292);
    const blend=smoothstep(.02,.98,this.greeting);
    rig.cinePos.lerp(a.set(oda.x-range*x-offset*z,oda.y+1.538*scale,oda.z-range*z+offset*x),blend);
    rig.cineLook.lerp(a.set(oda.x-aim*z,oda.y+1.405*scale,oda.z+aim*x),blend);
  }

  /** Use the original kite throughout the title. The journey retakes
   * the pose on the first input or as the camera reaches the road. */
  opening(flight: FirstWind, camera: PerspectiveCamera, dt: number, live: boolean) {
    const z=this.zone;
    if (!live && !z.odaJourney?.state.kite.visible) return;
    const wing=setOdaKiteAway(z,true);
    if(!wing)return;
    const at=flight.draw(camera,dt,live,wing,this.string.cord.position,z.ctx?.rpg.boardPatch??null);
    if (!at) return;
    if (live) this.gustStart=flight.gustClock-z.time;
    this.tackle.visible=true;
    this.grip.visible=!live;
    this.string.aim(at,wing.node.position,z.time,.64,1.04);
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
      this.hand='';this.weight=this.offer=0;
      return;
    }
    if(this.hand!==kite.holder){
      if(!this.hand)this.knot.copy(kite.knot);
      this.offer=state.phase==='opening'&&this.hand==='oda'&&kite.holder==='warden'&&
        z.ctx?.rpg.dialog.current?.npcId==='oda'?1.78:0;
      if(this.offer)this.spool.copy(this.grip.position);
      this.hand=kite.holder;this.weight=0;
    }
    const hero=kite.holder==='warden';
    const hand=hero?this.player.hero:oda?.man;
    this.weight=damp(this.weight,1,18,dt);
    this.target.copy(kite.grip);
    if(hero)this.target.y+=.31*this.greeting;
    if(hand){
      // A pull on the leading arm. With free controls, combat and casts
      // have priority. The line follows the released wrist through a swing.
      const loose=hero&&(this.player.firstPerson||hand.anim.action!=='');
      // Oda's left sleeve is pinned. The Warden leads with the left hand.
      if(dt>0&&!loose)takeHold(hand.rig,hero,this.target,.93*this.weight);
      hand.rig.bone(hero?'handL':'handR').localToWorld(this.target.copy(palm));
    }
    this.lead.copy(kite.knot);
    // The patched kite draws on the Warden's left wrist. Let line out
    // as the wind catches both boards. Bank it well clear of Oda's lane.
    const sailing=hero&&state.phase==='flight';
    const cut=sailing&&this.player.currentRiver==='orchard_underpass'&&this.player.pos.x< -169;
    this.payout=damp(this.payout,sailing?1:0,7,dt);
    this.duck=damp(this.duck,cut?1:0,19,dt);
    if(sailing){
      const reach=this.payout*(2.897+.45*sin(1.81*t));
      this.lead.x+=reach*cos(kite.yaw);
      this.lead.z-=reach*sin(kite.yaw);
      this.lead.y+=.871*this.payout;
      this.lead.lerp(this.target,.683*this.duck);
    }
    let turn=0;
    // "Hold this." She puts out her only hand, flips the reel into
    // our palm and lets the line pull her wrist open. A quick skip
    // goes straight into the toss. It never waits on the dialogue.
    if(oda&&this.offer>0){
      if(z.ctx?.rpg.dialog.current?.npcId!=='oda')this.offer=Math.min(this.offer,.42);
      this.offer=Math.max(0,this.offer-dt);
      const elapsed=1.78-this.offer;
      const raise=smoothstep(.12,.74,elapsed);
      const windup=smoothstep(.95,1.22,elapsed);
      const give=smoothstep(1.22,1.43,elapsed);
      const fly=Math.max(0,1-this.offer/.375);
      const scale=oda.man.scale;
      this.giver.set(-.202+.087*raise-.101*windup+.149*give,
        1.169+.144*raise-.109*windup+.216*give,.37+.08*raise-.084*windup+.216*give).multiplyScalar(scale);
      oda.node.localToWorld(this.giver);
      if(dt>0)takeHold(oda.man.rig,false,this.giver,1-smoothstep(.64,1,fly));
      oda.man.rig.bone('handR').localToWorld(this.giver.copy(palm));
      if(fly<=0)this.spool.copy(this.giver);
      this.target.lerpVectors(this.spool,this.target,fly);
      this.target.y+=4*fly*(1-fly)*.116;
      this.lead.set(-2.93,4.64,1.8);
      oda.node.localToWorld(this.lead);
      this.lead.lerp(kite.knot,smoothstep(.94,1.78,elapsed));
      turn=PI*2*fly;
      if(this.offer===0)audio.play('thread_taut',{pos:this.target,pitch:1.26,volume:.51});
    }
    // The Warden raises the reel when Oda gestures across the road.
    // Catch the slack overhead so the line passes above both faces.
    if(hero)this.lead.y+=1.36*this.greeting;
    this.knot.lerp(this.lead,1-Math.exp(-dt*(8+7*kite.tension)));
    if(this.knot.distanceToSquared(this.lead)>11)this.knot.copy(this.lead);
    const x=this.knot.x-this.target.x,zOff=this.knot.z-this.target.z;
    const yaw=Math.atan2(x,zOff);
    this.grip.position.copy(this.target);
    this.grip.rotation.set(-.41+turn,yaw,.18+.08*sin(3*t),'YXZ');
    this.grip.visible=!hero||!this.player.firstPerson;
    this.grip.localToWorld(a.set(0,.035,.004));
    this.string.aim(a,this.knot,t,kite.tension,z.ctx?.rpg.dialog.current?.npcId==='oda'?.52:1);
    wing.node.position.copy(this.knot);
    // The bridle looks into the line. The paper leans back from the holder.
    wing.node.rotation.set(.46+.06*cos(3.27*t)+.96*this.duck,yaw+PI+.134*sin(t*1.64),.236*sin(t*2.41)-.17*state.wobble-.281*this.payout,'YXZ');
    wing.pose(t+this.gustStart,.56+.71*kite.tension,z.ctx?.rpg.boardPatch??null);
  }
}
