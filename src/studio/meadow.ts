/** A clean start against live opponents. The local herd or
 * the Galespine flock rests until the player leaves the trial. The trial uses real attacks, collision,
 * hit-stop, gear, loot and the same fence as the campaign. */
import { EYE } from '../player/player';
import { bus } from '../core/events';
import type { Enemy } from '../game/contracts';
import type { Game } from '../game/game';

export const meadowTakes={ram:'Turn the ram',puff:'Return the puff',fence:'Old Butterhorn',apple:'Oda’s kite',storm:'Galecaller',trio:'Three on the hill'};
export type MeadowTake=keyof typeof meadowTakes;
const GROUP='studio_goatfell';
const ORCHARD='westgate_duel';
const normalHerd=['goatfell_goats','goatfell_wisps','goatfell_butterhorn'];

export class Meadow {
  private active=false;
  private opponent?:Enemy;
  private round=new Set<Enemy>();
  private turned=false;
  private returned=false;
  private take:MeadowTake='ram';
  private success=false;
  private done=false;
  private released=false;
  constructor(private game:Game,private cue:(message:string,duration?:number)=>void,private refresh:()=>void) {
    bus.on('enemyHit',({enemy,tag,shove,killed})=>{
      if(this.opponent===enemy&&this.take==='storm'&&tag==='bolt'&&shove>=30&&!killed){
        this.achieved('A clean hit. Follow the wings as they open.');
      }
      if(this.opponent===enemy&&tag==='fan_reversal'){
        if(this.take==='trio')this.turned=true;
        if(this.take==='ram')this.achieved('Charge turned. Close in while the ram skids.');
        if(this.take==='apple')this.achieved('The kite is free.');
      }
    });
    bus.on('puffReversed',({source})=>{
      if(this.take==='trio'&&source&&this.round.has(source))this.returned=true;
      if(this.opponent===source&&this.take==='puff'){
        this.achieved('Returned. Follow the puff and close in.');
      }
    });
    bus.on('ramFenceBroken',({enemy})=>{
      if(this.opponent===enemy)this.achieved('The rails are down. Open the shepherd’s cache.');
    });
    bus.on('enemyKilled',({enemy})=>{
      if(this.take==='trio'){
        if(!this.round.delete(enemy)||this.round.size)return;
        this.done=true;
        this.cue(this.turned&&this.returned?'You turned the ram and sent a puff home. The hill is yours.':
          this.turned?'Ram turned. Try sending a puff back too.':this.returned?'Puff returned. Try turning the charge too.':'Hill cleared. Can you turn both kinds of attack?',9);
        this.refresh();
        return;
      }
      if(enemy!==this.opponent)return;
      this.done=true;
      this.cue(this.take==='storm'?'The high pass is clear.':this.take==='apple'?'Carry on up the stairs to Kitewick.':this.take==='fence'&&this.success?'Through the fence, then open the cache.':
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
  get next():MeadowTake{return this.take==='ram'?'puff':this.take==='puff'?'fence':this.take==='fence'?'apple':this.take==='apple'?'storm':this.take==='storm'?'trio':'ram'}
  private rests(id:string){return this.take==='storm'?id==='galespine_crows':normalHerd.includes(id)}
  private get group(){return this.take==='apple'?ORCHARD:GROUP}

  leave(){
    if(!this.active)return;
    const g=this.game;
    this.active=false;
    this.opponent=undefined;
    this.round.clear();
    g.holdCombat=false;
    g.combat.removeSpawnGroup(GROUP);
    if(this.take==='apple')g.combat.resetGroup(ORCHARD);
    for(const rec of g.director.spawner.ambient)if(this.rests(rec.g.id))g.director.spawner.add(rec);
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
    this.turned=this.returned=false;
    const storm=take==='storm',old=take==='fence',puff=take==='puff',apple=take==='apple';
    const defId=storm?'elite_gale':old?'elite_butterhorn':puff?'wisp':'goat';
    const level=storm?10:old?4:apple?1:2;
    for(const rec of g.director.spawner.ambient)if(this.rests(rec.g.id))g.director.spawner.remove(rec);
    rpg.dev.setLevel(level);
    const fan=storm?'fan_heights':apple?'fan_reed':old?'fan_hornrib':'fan_paper';
    rpg.core.inventory.add(fan,1,{required:true,silent:true,equip:true});
    rpg.core.inventory.add('board_plank',1,{required:true,silent:true,equip:true});
    rpg.core.unlock('board');
    if(storm){
      if(!rpg.core.inventory.owned('xbow_bellows'))rpg.core.inventory.add('xbow_bellows',1,{required:true,silent:true});
      rpg.equip('xbow_bellows');
      rpg.core.inventory.add('tonic_major',3,{silent:true});
    }
    const point=(x:number,z:number)=>{
      const p=zone.pt(storm?'galespine':'goatfell',x,z);
      p.y=physics.groundY(p.x,p.z,p.y+1.3,4)??p.y;
      return p;
    };
    const center=storm?point(22.6,10.9):apple?g.sites.pos(ORCHARD)!.clone():old?point(-23,-18.21):point(-1.31,puff?-5.724:-4.196);
    const here=storm?point(16.2,7.2):apple?zone.pt('kitewick',-47.65,-6.96,.065):old?point(-23,-11.44):point(-4.67,1.32);
    const yaw=Math.atan2(center.x-here.x,center.z-here.z);
    player.resetRide(here,yaw);
    if(storm&&player.weaponOut!=='ranged')player.swapWeapon();
    if(!storm&&player.weaponOut==='ranged')player.swapWeapon();
    rig.snapBehind(yaw,puff?-.101:-.187);
    // Enemies removed by the spawner are collected at the end of a sim
    // step. Finish the old take now so its body can't persist on Ready.
    combat.update(1/60);
    // The Orchard has a real story group. Take the existing sheep, including
    // its quest identity, so the kite comes off the horn on the real event.
    if(apple){
      const orchard=g.director.spawner.siteAmbient.find(rec=>rec.g.id===ORCHARD);
      if(orchard)g.director.spawner.add(orchard);
    }else if(storm){
      // Give the circling bird its real flight radius. A held arena
      // overrides leashing and would hide the behaviour under study.
      combat.addSpawnGroup({id:GROUP,defId,level,center,count:1,radius:0,respawn:0,rareChance:0,dormant:true});
    }else combat.addSpawnGroup({id:GROUP,defId,level,center,count:1,radius:0,leash:22,respawn:0,rareChance:0,dormant:true,hold:22});
    combat.activateGroup(this.group);
    const e=this.opponent=combat.enemies.find(n=>n.spawnId===this.group&&n.alive)!;
    if(take==='trio'){
      this.round.add(e);
      // The group's own add prefix makes reset retire both wisps and any
      // puffs still in flight. All three run on the ordinary attack clock.
      for(const side of [-1,1]){
        const pos=center.clone();
        pos.x+=side*2.68*Math.cos(yaw);
        pos.z-=side*2.68*Math.sin(yaw);
        const wing=combat.spawnOne('wisp',pos,level,{spawnId:GROUP+':wing'+side,engaged:true});
        wing.yaw=yaw-Math.PI;
        wing.state='chase';
        wing.stateTime=0;
        wing.stateDur=1;
        this.round.add(wing);
      }
    }
    if(apple){
      // A new wild spawn can wander 2.5 m. Give rehearsal the same
      // starting distance on every retry, while keeping the live ram,
      // terrain and charge. The campaign retains the roaming group.
      e.pos.copy(center);
      e.pos.x-=.31;e.pos.z-=1.57;
      e.pos.y=physics.groundY(e.pos.x,e.pos.z,center.y+1.3,4)??center.y;
      e.vel.set(0,0,0);
    }
    if(storm){
      const d=Math.hypot(e.pos.x-here.x,e.pos.z-here.z);
      rig.snapBehind(yaw,Math.atan2(e.pos.y+e.height*.57-here.y-EYE,d));
    }
    e.yaw=yaw-Math.PI;
    e.engaged=false;
    e.state='idle';
    e.stateTime=0;
    e.stateDur=1;
    g.holdCombat=true;
    const pad=g.hud.layout!=='desk';
    this.cue(take==='trio'?pad?'Watch the closing wings. Tap the fan to turn the ram or send a puff back.':'G to start. Watch the wings close. K turns a charge or sends a puff back.':
      storm?pad?'Hold the bolt for three pumps. Drag to aim and release.':'Hold K for three pumps. Release to fire.':
      apple?pad?'Tap Start. Fan the ram as it charges.':'G to start. Tap K when the ram charges.':
      take==='ram'?pad?'Move to start. Tap the fan as the horns come at you.':'G to start. Tap K as the horns reach you.':
      puff?pad?'Tap the fan as the puff reaches you.':'G to start. Tap K as the puff reaches you.':
      pad?'Stand between him and the fence. Dodge sideways as he charges.':'The red fence is behind you. Step aside with A or D as he charges.',3600);
  }

  release(){
    if(!this.ready)return;
    this.released=true;
    this.game.combat.activateGroup(this.group);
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
    const follow=this.take!=='trio'&&!this.done&&!e.fx.shoulderRest&&e.alive&&player.alive&&!player.firstPerson&&player.mode==='foot';
    rig.focus=follow?e.pos:null;
    rig.focusWeight=follow&&rig.idleLook>.49?(this.ready?.21:e.state==='attack'?.46:1.22):0;
    rig.extraDist=follow?(this.take==='fence'?1.1:.184):0;
  }
}
