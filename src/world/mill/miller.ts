import { Vector3 } from 'three';
import type { ReachMotion, ReachTravel } from '../../game/director/reachTravel';
import type { Rpg } from '../../game/rpg';
import { smoothstep } from '../../util/noise';
import { MILLSTONE_FREIGHTWAY, MILLSTONE_OUTBOUND, MILLSTONE_START } from '../millstoneRoutes';
import type { RoadRide } from '../windRoads';
import type { Zone } from '../zone';
import { carrierOffset, millerFeet } from './carrier';

const TO_TOWN='millstone_dell_berth';

/** Take the real farmer along on the first crossing. He makes his
 * round at the far desk, turns when you win, and still takes bells.
 * On a post run he takes the board in place of the ordinary courier. */
export class MillerJourney {
  readonly pose:ReachMotion={
    pos:new Vector3(),velocity:new Vector3(),yaw:0,motion:'idle',canTalk:true,
  };
  private state?:Rpg['core']['state'];
  private step:'farm'|'walk'|'ride'|'hop'|'desk'='farm';
  private pace=0;
  private elapsed=0;
  private quarter=0;
  private cheer=0;
  private lastRace:string|null=null;
  private held?:RoadRide;
  readonly hull=new Vector3();
  private next=new Vector3();
  private start=new Vector3();
  private target=new Vector3(-98.489,252.89,-19.234);
  private takeoff=new Vector3(-83.097,257.944,-97.223);
  private bend=new Vector3(-81.842,258.11,-108.897);
  private before=new Vector3();

  constructor(private z:Zone,private travel:ReachTravel){
    this.floor(this.target);
    this.floor(this.takeoff);
    this.floor(this.bend);
    travel.setMotionSource('dell',dt=>this.update(dt));
  }

  aboard(ride:RoadRide){
    return this.held===ride&&this.step==='ride';
  }

  private floor(p:Vector3){
    const ground=this.z.h.physics.groundY(p.x,p.z,p.y+.64,2);
    if(ground!==null)p.y=ground+.083;
  }

  private update(dt:number):ReachMotion|null{
    const z=this.z;
    const ctx=z.ctx;
    if(!ctx)return null;
    const {rpg,player}=ctx;
    const p=this.pose,roads=z.windRoads;
    const state=roads.millstone.state;
    if(this.state!==rpg.core.state||(!state.outbound&&!state.opened&&this.step!=='farm')){
      this.state=rpg.core.state;
      this.held=undefined;
      this.step=state.outbound&&rpg.flag(TO_TOWN)?'desk':'farm';
      this.lastRace=null;this.cheer=0;this.quarter=0;
      p.yaw=0;
      if(this.step==='desk')p.pos.copy(this.target);
    }
    this.before.copy(p.pos);
    if(state.race==='won'&&state.race!==this.lastRace)this.cheer=.43;
    this.lastRace=state.race;
    const first=roads.rides.find(r=>!r.arrived&&(r.road.id===MILLSTONE_OUTBOUND||r.road.id===MILLSTONE_FREIGHTWAY));
    if(this.step==='farm'){
      if(!first&&state.active!=='outbound')return null;
      const at=this.travel.pose('dell')?.pos;
      if(!at)return null;
      this.before.copy(at);
      p.pos.copy(at);
      this.pace=p.pos.z>-105?1:0;
      this.step='walk';
    }
    p.canTalk=true;p.motion='idle';
    if(this.step==='walk'){
      const dest=this.pace?this.takeoff:this.bend;
      const gap=p.pos.distanceTo(dest),move=Math.min(gap,dt*5.89);
      if(gap>.129){
        p.yaw=Math.atan2(dest.x-p.pos.x,dest.z-p.pos.z);
        p.pos.lerp(dest,move/gap);
        this.floor(p.pos);
        p.motion='walk';
      }else if(!this.pace)this.pace=1;
      else p.yaw=.52;
      if(first&&first.progress<.084){
        this.held=first;this.step='ride';this.elapsed=0;
        this.start.copy(p.pos);
      }else if(!first&&!state.active&&player.pos.distanceToSquared(MILLSTONE_START)>59*59){
        this.step='farm';return null;
      }
    }
    if(this.step==='ride'){
      const r=this.held!;
      this.elapsed+=dt;
      const climb=smoothstep(0,.578,this.elapsed);
      if(r.kind==='post'){
        this.next.copy(r.pos).y+=.249;
        p.yaw=Math.atan2(r.direction.x,r.direction.z);
        p.motion='board';
      }else {
        p.yaw=millerFeet(r,this.next);
        this.hull.copy(r.pos).y+=carrierOffset(r);
      }
      p.pos.lerpVectors(this.start,this.next,climb);
      p.pos.y+=.732*4*climb*(1-climb);
      p.canTalk=false;
      if(r.arrived||!roads.rides.includes(r)){
        this.start.copy(p.pos);
        this.step='hop';this.elapsed=0;
      }
    }
    if(this.step==='hop'){
      this.elapsed+=dt;
      const t=Math.min(1,this.elapsed/.931);
      p.canTalk=false;
      p.motion=t<.78?'board':'idle';
      p.pos.lerpVectors(this.start,this.target,t);
      p.pos.y+=.742*4*t*(1-t);
      p.yaw=Math.atan2(this.target.x-this.start.x,this.target.z-this.start.z);
      if(t===1){
        this.step='desk';this.held=undefined;
        rpg.core.setFlag(TO_TOWN);
      }
    }
    if(this.step==='desk'){
      if(this.cheer>0){
        this.cheer=Math.max(this.cheer-dt,0);
        this.quarter=6;
        if(!this.cheer)z.npcs.celebrate('dell');
      }
      this.quarter=Math.max(0,this.quarter-dt);
      const look=this.quarter>0||state.race!=='racing'&&player.pos.distanceToSquared(this.target)<8*8;
      p.yaw=look?Math.atan2(player.pos.x-p.pos.x,player.pos.z-p.pos.z):.136;
      p.pos.copy(this.target);
      p.canTalk=true;
      // Only hand him back to his work schedule once the two docks and
      // the mill are all out of sight. Never move a speaker out of reach.
      if(player.pos.distanceToSquared(this.target)>165*165&&player.pos.distanceToSquared(MILLSTONE_START)>143*143){
        rpg.core.setFlag(TO_TOWN,0);
        this.step='farm';return null;
      }
    }
    p.velocity!.subVectors(p.pos,this.before).multiplyScalar(dt>0?1/dt:0);
    return p;
  }
}
