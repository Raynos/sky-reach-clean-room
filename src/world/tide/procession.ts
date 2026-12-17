import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import type { LanternTide } from '../../game/lanternTide';
import type { Interactable } from '../sites';
import type { River } from '../flow';
import { Wishes } from './wishes';

const NAME='line:tide';
const V=(x:number,y:number,z:number)=>new Vector3(x,y,z);

/** A temporary wind only the rider can invite in. A free first ascent, a
 * very low pass over the harbour shrine, then the lantern-makers' wood.
 * The wind ends even if the rider misses a light. Shrine contact, payment
 * and the keepsake obey the same rules on either side of the current. */
export class Procession {
  readonly river:River;
  readonly wishes:Wishes;
  private loose=0;
  private waiting=false;
  private ready=false;
  private launched=0;
  constructor(private g:Game, tide:LanternTide, west:Interactable) {
    this.wishes=new Wishes(g);
    this.river=g.zone.h.flows.addRiver(NAME,[
      V(-237,250.6,1.7), V(-232,251.7,1.8), V(-223,255.2,1.96),
      V(-213,261,.81), V(-194,276,-2), V(-174,279,1),
      V(-158,275,10), V(-148,270,24), V(-138,266,36.5),
      V(-122,262,43), V(-106,264,49), V(-94,273,65),
      V(-96,279,83), V(-108,276,101), V(-111,266,117),
      V(-104,260,130), V(-89,255,134), V(-83,251,135),
      V(-78,247.64,135), V(-73,246.56,133.6),
    ],7.15,13.6,false,{draft:true,exitSpeed:4,exitFade:2.4,turnLead:2.13});
    const {player,rpg}=g;
    g.sites.addInteractable({
      id:'tide:procession',kind:'object',name:'Lanternwood',verb:'Ride to',
      pos:west.pos,radius:3.07,markerY:1.14,
      canUse:()=>this.ready && !this.river.active && tide.lit('windshrine_westgate') &&
        !rpg.inCombat && player.canBoard && player.grounded && !player.launched,
      onUse:()=>{
        if(!player.mountBoard(1.57))return;
        this.wishes.reset();
        this.river.active=true;
        this.loose=0;
        this.launched=0;
        this.waiting=true;
      },
    });
  }
  get riding(){return this.river.active;}
  get offered(){return this.ready && this.g.director.prompt?.id==='tide:procession';}
  get time(){return this.launched;}
  reset(){
    this.wishes.reset();
    this.river.active=false;
    this.ready=false;
    this.waiting=false;
    this.loose=this.launched=0;
  }
  tick(dt:number,active:boolean) {
    const {player}=this.g;
    this.ready=active;
    if(!this.riding)return;
    if(!active || player.mode!=='board' || player.launched){
      this.reset();
      return;
    }
    this.launched+=dt;
    const quay=this.river.pts[this.river.pts.length-1];
    if(player.pos.distanceToSquared(quay)<7**2 && player.holdBoardOnGround(.23)){
      this.reset();
      return;
    }
    if(player.currentRiver===NAME){
      this.wishes.tick(dt);
      this.waiting=false;
      this.loose=0;
    }else{
      this.loose+=dt;
      if(this.loose>(this.waiting?1.1:.13))this.reset();
    }
  }
}
