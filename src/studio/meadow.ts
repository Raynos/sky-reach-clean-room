/** A clean start against a single live opponent. Only the three ordinary
 * Goatfell groups are rested. The trial uses real attacks, collision,
 * hit-stop, gear, loot and the same fence as the campaign. */
import { bus } from '../core/events';
import type { Enemy } from '../game/contracts';
import type { Game } from '../game/game';

export const meadowTakes={ram:'Turn the ram',puff:'Return the puff',fence:'Old Butterhorn'};
export type MeadowTake=keyof typeof meadowTakes;
const GROUP='studio_goatfell';
const normalHerd=['goatfell_goats','goatfell_wisps','goatfell_butterhorn'];

export class Meadow {
  private active=false;
  private opponent?:Enemy;
  private take:MeadowTake='ram';
  private success=false;
  private done=false;
  private released=false;
  constructor(private game:Game,private cue:(message:string,duration?:number)=>void,private refresh:()=>void) {
    bus.on('enemyHit',({enemy,tag})=>{
      if(this.opponent===enemy&&tag==='fan_reversal'&&this.take==='ram'){
        this.achieved('Charge turned. Close in while the ram skids.');
      }
    });
    bus.on('puffReversed',({source})=>{
      if(this.opponent===source&&this.take==='puff'){
        this.achieved('Returned. Follow the puff and close in.');
      }
    });
    bus.on('ramFenceBroken',({enemy})=>{
      if(this.opponent===enemy)this.achieved('The rails are down. Open the shepherd’s cache.');
    });
    bus.on('enemyKilled',({enemy})=>{
      if(enemy!==this.opponent)return;
      this.done=true;
      this.cue(this.take==='fence'&&this.success?'Through the fence, then open the cache.':
        this.success?'Clean finish. Try the next encounter.':'Defeated. Reset to try the trick as well.',9);
      this.refresh();
    });
    bus.on('playerRespawned',()=>{
      if(this.active)this.start(this.take);
    });
  }

  private achieved(note:string){
    if(!this.active||this.success)return;
    this.success=true;
    this.cue(note,4);
  }
  get ready(){return this.active&&!this.released}
  get finished(){return this.done&&this.active}
  get next():MeadowTake{return this.take==='ram'?'puff':this.take==='puff'?'fence':'ram'}

  leave(){
    if(!this.active)return;
    const g=this.game;
    this.active=false;
    this.opponent=undefined;
    g.holdCombat=false;
    g.combat.removeSpawnGroup(GROUP);
    for(const rec of g.director.spawner.ambient)if(normalHerd.includes(rec.g.id))g.director.spawner.add(rec);
    g.rig.focus=null;
    g.rig.focusWeight=0;
    g.rig.extraDist=0;
  }

  start(take:MeadowTake){
    this.leave();
    const g=this.game,{combat,player,zone,physics,rpg,rig}=g;
    this.take=take;
    this.active=true;
    this.done=this.success=this.released=false;
    const old=take==='fence',puff=take==='puff';
    const defId=old?'elite_butterhorn':puff?'wisp':'goat';
    const level=old?4:2;
    for(const rec of g.director.spawner.ambient)if(normalHerd.includes(rec.g.id))g.director.spawner.remove(rec);
    rpg.dev.setLevel(level);
    const fan=old?'fan_hornrib':'fan_paper';
    rpg.core.inventory.add(fan,1,{required:true,silent:true,equip:true});
    rpg.core.inventory.add('board_plank',1,{required:true,silent:true,equip:true});
    rpg.core.unlock('board');
    const point=(x:number,z:number)=>{
      const p=zone.pt('goatfell',x,z);
      p.y=physics.groundY(p.x,p.z,p.y+1.3,4)??p.y;
      return p;
    };
    const here=old?point(-23,-11.44):point(-4.67,1.32);
    const center=old?point(-23,-18.21):point(-1.31,puff?-5.724:-4.196);
    const yaw=Math.atan2(center.x-here.x,center.z-here.z);
    player.resetRide(here,yaw);
    rig.snapBehind(yaw,puff?-.101:-.187);
    // Enemies removed by the spawner are collected at the end of a sim
    // step. Finish the old take now so its body can't persist on Ready.
    combat.update(1/60);
    combat.addSpawnGroup({id:GROUP,defId,level,center,count:1,radius:0,leash:22,respawn:0,rareChance:0,dormant:true,hold:22});
    combat.activateGroup(GROUP);
    const e=this.opponent=combat.enemies.find(n=>n.spawnId===GROUP&&n.alive)!;
    e.yaw=yaw-Math.PI;
    e.engaged=false;
    e.state='idle';
    e.stateTime=0;
    e.stateDur=1;
    g.holdCombat=true;
    const pad=g.hud.layout!=='desk';
    this.cue(take==='ram'?pad?'Move to start. Tap the fan as the horns come at you.':'G to start. Tap K as the horns reach you.':
      puff?pad?'Tap the fan as the puff reaches you.':'G to start. Tap K as the puff reaches you.':
      pad?'Stand between him and the fence. Dodge sideways as he charges.':'The red fence is behind you. Step aside with A or D as he charges.',3600);
  }

  release(){
    if(!this.ready)return;
    this.released=true;
    this.game.combat.activateGroup(GROUP);
    this.game.holdCombat=false;
    this.cue('');
    this.refresh();
  }

  update(){
    if(!this.active)return;
    const {player,input,rig}=this.game;
    if(this.ready&&(Math.hypot(input.move.x,input.move.y)>.11||input.pressed('attack')||input.pressed('dodge')||input.pressed('jump')||input.pressed('skill')))this.release();
    const e=this.opponent;
    if(!e)return;
    const follow=!this.done&&e.alive&&player.alive&&!player.firstPerson&&player.mode==='foot';
    rig.focus=follow?e.pos:null;
    rig.focusWeight=follow&&rig.idleLook>.49?(this.ready?.21:e.state==='attack'?.46:1.22):0;
    rig.extraDist=follow?(this.take==='fence'?1.1:.184):0;
  }
}
