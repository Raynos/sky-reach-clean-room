import type { Game } from '../game/game';
import { MAIN_QUEST_IDS } from '../game/data/quests';

export const encounters={bell:'Great Bell',ring:'Hauling ring',step:'Sidestep',pim:'Lookout'};
export type Encounter=keyof typeof encounters;

/** Start at the actual campaign checkpoint. Keep the last deck unfinished
 * until Start so the ship can keep moving under a waiting player. */
export class EncounterTrial {
  private active=false;
  private waiting=false;
  private resolved=false;
  private started=false;
  private shot:Encounter='bell';
  constructor(private g:Game,private cue:(message:string,seconds?:number)=>void,private refresh:()=>void){}

  get ready(){return this.active&&this.waiting}
  get fighting(){return this.active&&this.shot!=='bell'&&!this.waiting}

  leave(){
    if(this.active)this.g.holdCombat=false;
    this.active=false;
  }

  start(shot:Encounter){
    const g=this.g,{player,rig,zone,rpg,sites,physics}=g;
    this.active=true;
    this.started=this.resolved=false;
    this.shot=shot;
    if(shot==='pim'){
      this.waiting=g.holdCombat=false;
      const q=rpg.core.state.quests;
      q.completed=MAIN_QUEST_IDS.slice(0,2);q.active=[];q.tracked=null;
      rpg.dev.setLevel(3);
      rpg.quests.checkAutoStart();
      rpg.core.inventory.add('board_plank',1,{required:true,silent:true,equip:true});
      rpg.core.unlock('board');
      rpg.core.unlock('gust');
      rpg.core.setFlag('first_road_passenger',1);
      rpg.dev.completeStep('mq03');
      rpg.quests.track('mq03');
      g.reachTravel.resumeLookout();
      const post=sites.interactable('pim')!.pos,p=post.clone();
      p.x-=.65;p.z+=1.7;
      p.y=(physics.groundY(p.x,p.z,p.y+2,5)??p.y)+.05;
      player.resetRide(p,Math.atan2(post.x-p.x,post.z-p.z));
      rig.snapBehind(player.yaw,-.08);
      if(player.firstPerson)player.swapWeapon();
      g.director.update(1/60);
      g.combat.update(1/60);
      this.cue(g.hud.layout==='desk'?'Press F to talk to Pim.':'Tap Talk to hear from Pim.',6);
      return;
    }
    const bell=shot==='bell';
    this.waiting=!bell;
    g.holdCombat=true;
    const q=rpg.core.state.quests;
    q.active=[];
    q.completed=MAIN_QUEST_IDS.slice(0,bell?5:8);
    q.tracked=null;
    rpg.dev.setLevel(bell?7:10);
    rpg.quests.checkAutoStart();
    for(const item of ['board_plank',bell?'fan_bellsong':'fan_heights','xbow_bellows']){
      rpg.core.inventory.add(item,1,{required:true,silent:true,equip:true});
    }
    rpg.core.inventory.add('tonic_major',3,{silent:true});
    rpg.core.unlock('board');
    rpg.core.unlock('gust');
    const quest=bell?'mq06':'mq09';
    for(let i=0;i<2;i++)rpg.dev.completeStep(quest);
    rpg.quests.track(quest);
    if(bell){
      // This is the instant after the last flock is cleared. Sleeping
      // nests should not leave frozen wings or nameplates on the bell.
      for(const group of g.director.spawner.ambient){
        if(group.g.id.startsWith('sunken_belfry'))g.director.spawner.remove(group);
      }
      const center=zone.pt('sunken_belfry',0,0);
      const p=center.clone();
      p.x+=1.58;
      p.z-=1.72;
      p.y=(physics.groundY(p.x,p.z,center.y+3,5)??center.y)+.04;
      player.resetRide(p,Math.atan2(center.x-p.x,center.z-p.z));
      rig.snapBehind(player.yaw,.178);
      this.cue(g.hud.layout==='desk'?'Press F beneath the bell. Let go to ride the wind.':'Tap Ring. Let the wind carry you.',6);
    }else{
      zone.kitewick!.restore({phase:'broadside',side:'starboard'});
      rpg.core.unlock('cinder_gull');
      sites.update();
      this.atRing();
      this.cue(shot==='ring'?'Keep the ring between you and Grask. Strike when his chain pulls tight.':
        'Wait for the red line to settle. Step across it before he throws.',3600);
    }
    if(player.firstPerson)player.swapWeapon();
    g.director.update(1/60);
    g.combat.update(1/60);
  }

  private atRing(){
    const {sites,player,rig}=this.g;
    const hold=sites.get('gull_hold')!;
    const p=hold.local!.clone();
    if(this.shot==='ring'){p.x=6.3;p.z=-47.51;}
    else{p.x=-5.5;p.z=-49.3;}
    p.y+=.06;
    hold.anchor!.localToWorld(p);
    const to=hold.pos.clone().sub(p);
    player.resetRide(p,Math.atan2(to.x,to.z));
    rig.snapBehind(player.yaw,-.137);
  }

  release(){
    if(!this.ready)return;
    this.waiting=false;
    this.atRing();
    this.g.rpg.dev.completeStep('mq09');
    this.g.holdCombat=false;
    this.cue('');
    this.refresh();
  }

  update(){
    if(!this.active)return;
    const {rpg,input,director}=this.g;
    if(this.shot==='pim'){
      if(!this.started&&rpg.dialog.current?.npcId==='pim'){
        this.started=true;
        this.cue('');
      }
      return;
    }
    if(this.shot==='bell'){
      if(!this.started&&rpg.flag('belfry_bell_rung')){
        this.started=true;
        this.cue('');
      }
      if(this.started&&!this.resolved&&this.g.player.pos.y>351){
        this.resolved=true;
        this.cue(this.g.hud.layout==='desk'?'Hold W toward the island on his back. Release W over the flags.':'Push forward to the island on his back. Let go over the flags.',5.6);
      }
      if(this.resolved&&rpg.flag('mossback_landed')){
        this.active=this.resolved=false;
        this.g.holdCombat=false;
        this.cue(this.g.hud.layout==='desk'?'Press R to step down among the kites.':'Tap the board to step down among the kites.',5);
      }
      return;
    }
    if(this.waiting){
      if(input.pressed('attack')||input.pressed('dodge')||Math.hypot(input.move.x,input.move.y)>.14)this.release();
      return;
    }
    const boss=director.boss;
    if(!this.resolved&&boss?.kind==='grask'){
      if(boss.attackId==='anchor')this.started=true;
      if(boss.fx.anchorCaught){
        this.resolved=true;
        this.cue('The louvers are open. Close in!',3.3);
      }else if(this.started&&boss.attackId==='anchor'&&boss.state==='recover'){
        this.resolved=true;
        this.cue(rpg.hp===rpg.maxHp?'Clear. Close in with the fan.':'Dodge sideways after he takes aim.',3.2);
      }
    }
  }
}
