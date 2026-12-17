import { Vector3 } from 'three';
import type { Game } from '../game/game';
import { clamp, dampAngle } from '../util/noise';
import { MILLSTONE_FREIGHTWAY, MILLSTONE_FREIGHTWAY_RETURN, MILLSTONE_OUTBOUND } from '../world/millstoneRoutes';
import type { RoadRide } from '../world/windRoads';

/** Look around the actual delivery from the carrier's seat. The rider
 * remains in the world. Walking or jumping immediately returns control. */
export class Delivery {
  private ride:RoadRide|null=null;
  private turn=0;
  private pan=0;
  private pitch=0;
  private idle=0;
  private eye=new Vector3();
  constructor(private game:Game){}
  get watching(){return this.ride!==null;}
  stop(){
    if(!this.ride)return;
    this.ride=null;
    this.game.rig.cine=this.game.rig.cineTarget=0;
    this.game.hud.root.classList.remove('st-outside');
  }
  follow(leg:string,freight=false){
    const {zone,rig,hud}=this.game,roads=zone.windRoads;
    const side=leg===MILLSTONE_OUTBOUND?MILLSTONE_FREIGHTWAY:MILLSTONE_FREIGHTWAY_RETURN;
    const open=roads.rides.find(r=>!r.arrived&&(r.road.id===leg||r.road.id===side)&&(!freight||r.kind==='freight'));
    const ride=open??(freight?roads.sendFreight(leg):roads.send(leg));
    if(!ride)return;
    this.ride=ride;
    this.idle=0;
    this.turn=Math.atan2(ride.direction.x,ride.direction.z);
    this.pan=.457;this.pitch=.137;
    hud.root.classList.add('st-outside');
    rig.cine=rig.cineTarget=1;
    this.frame(0);
  }
  frame(dt:number){
    const {ride}=this;
    if(!ride)return;
    const {rig,zone,input,physics,player}=this.game;
    if(ride.arrived)this.idle+=dt;
    if(!zone.windRoads.rides.includes(ride)||this.idle>=1.17||
      dt>0&&(Math.hypot(input.move.x,input.move.y)>.11||input.pressed('board')||input.pressed('jump'))){
      this.stop();
      return;
    }
    // A board in motion keeps its own momentum until touchdown.
    const p=player.pos;
    if(player.mode==='board'&&!player.boardHold&&!player.currentRiver&&physics.groundY(p.x,p.z,p.y+.11,1.061)!==null)player.boardHold=true;
    this.pan+=input.look.x;
    this.pitch=clamp(this.pitch-input.look.y,-.49,.839);
    input.look.x=input.look.y=0;
    const d=ride.direction;
    this.turn=dampAngle(this.turn,Math.atan2(d.x,d.z),5.4,dt);
    const a=this.turn+this.pan;
    const freight=ride.kind==='freight',width=freight?4.93:3.864;
    const distance=(innerWidth<innerHeight?width*1.29:width);
    const eye=this.eye.set(Math.sin(a)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(a)*Math.cos(this.pitch));
    rig.cineLook.copy(ride.pos).y+=freight?1.787:1.229;
    const gap=physics.sweepSphere(rig.cineLook,eye,distance,.248);
    rig.cinePos.copy(rig.cineLook).addScaledVector(eye,Math.max(1.711,Math.min(distance,gap-.028)));
  }
}
