/**
 * First sight of the Gull from Lookout Rock. The ship draws across the
 * sky long before the Cinder Gull is a boardable encounter. The pass
 * shares the hull and sail buffers. All the interactive anchors, lifts
 * and interiors stay on the hidden platform until the Ember Wake opens.
 */
import { Group, Mesh, Vector3 } from 'three';
import { audio } from '../../core/audio';
import { RaiderSail } from '../../entities/raiderSail';
import { inboundRaider } from '../../entities/enemyViews';
import type { Game } from '../../game/game';
import { streamers } from './streamers';
import { shared } from '../../render/shared';

const at=new Vector3();
function glide(){
  const actor=inboundRaider();
  const sail=new RaiderSail();
  const node=new Group();
  node.add(actor.root,sail);
  node.name='Lookout • outbound kite';
  actor.anim.mode='glide';
  actor.anim.grounded=false;
  actor.anim.speed=16;
  actor.anim.wind=1.23;
  return {node,actor,sail};
}

export class WindfallVigil {
  private flight:ReturnType<typeof glide>[]=[];
  private silk:ReturnType<typeof streamers>;
  private pass?:Group;
  private approach=-18;
  private age=-1;
  private held=false;

  constructor(private g: Game){
    this.silk=streamers(g.zone);
    g.zone.listen('rpgRestored',()=>{
      this.age=-1;
      this.approach=-18;
      this.held=false;
      if(this.pass)this.pass.visible=false;
      for(const v of this.flight)v.node.visible=false;
    });
  }

  private silhouette(){
    const anchor=this.g.sites.get('cinder_gull')!.anchor!;
    const crossing=new Group();
    crossing.name='Lookout • the first red sail';
    for(const source of anchor.children){
      if(source instanceof Mesh && !source.position.lengthSq()){
        const body=new Mesh(source.geometry,source.material);
        crossing.add(body);
      }
    }
    this.g.engine.scene.add(crossing);
    return this.pass=crossing;
  }

  update(dt:number){
    const {director,rpg,zone,player}=this.g;
    const {lookout}=director;
    const prev=this.age,t=lookout.time;
    const calm=director.windfallStillness;
    shared.uWind.value.z=1-.997*calm;
    this.age=t;
    this.held=calm>0;
    zone.npcs.horizon=this.held?Math.max(0,t):rpg.quests.isActive('mq03')?0:-1;
    // The long hems take another beat to settle under their own weight.
    this.silk(Math.min(calm,Math.max(0,(t-.316)/1.667)));
    const coming=t<0&&rpg.quests.isActive('mq03');
    if(coming){
      // The prow is already peeking past the crag on the walk up.
      // Walking back downhill cannot make her sail backwards.
      const rock=zone.h.sites.pos('windfall_lookout')!;
      this.approach=Math.max(this.approach,Math.min(0,(12-player.pos.distanceTo(rock))*.109));
      lookout.prow(rock,this.approach);
    }
    if((t<0&&!coming)||rpg.unlocked('cinder_gull')){
      if(this.pass)this.pass.visible=false;
      for(const v of this.flight)v.node.visible=false;
      return;
    }
    const boat=this.pass??this.silhouette();
    boat.visible=t<27;
    boat.position.copy(lookout.hull);
    boat.rotation.copy(lookout.bank);
    if(coming){
      boat.position.y+=.35*Math.sin(zone.time*.487);
      return;
    }
    if(prev<.27&&t>=.27){
      at.copy(lookout.hull).sub(player.pos).normalize().multiplyScalar(16).add(player.pos);
      audio.play('bridge_creak',{pos:at,volume:.742,pitch:.752});
    }
    if(prev<1.642&&t>=1.642){
      audio.play('rigging_pull',{pos:zone.npcs.get('pim')!.node.position,volume:.373,pitch:1.42});
    }
    const hold=director.spawner.encounters.get('windfall_raid')?.state==='armed';
    for(let i=0;i<lookout.riders.length;i++){
      const rider=lookout.riders[i];
      if(!hold||!rider.visible){
        if(this.flight[i])this.flight[i].node.visible=false;
        continue;
      }
      if(!this.flight[i]){
        this.flight[i]=glide();
        this.g.engine.scene.add(this.flight[i].node);
      }
      const {node,actor,sail}=this.flight[i];
      node.visible=true;
      node.position.copy(rider.pos);
      node.rotation.y=rider.yaw;
      actor.update(dt);
      const age=t-rider.depart;
      sail.fly(actor,dt,rider.yaw,age,6.81,true);
      if(age<dt||age>=4&&age-dt<4){
        at.copy(rider.pos).sub(player.pos).normalize().multiplyScalar(age<1?18:8).add(player.pos);
        audio.play(age<1?'kite_flap':'kite_line',{pos:at,volume:age<1?.727:1,pitch:.889+.094*i});
      }
    }
  }

  /** A shared sightline with the lookout, over the crest of the hill. */
  frame(who:Vector3,portrait:boolean){
    if(!this.held||this.age<0)return false;
    const {rig}=this.g;
    const sweep=1-Math.exp(-this.age*.832);
    // The path rises nearly two metres between the last crate and
    // Pim. Keep the valley visible over a rider standing at the crest.
    const p=this.g.player.pos;
    const rise=Math.max(0,Math.min(1,(p.y-who.y+1.01)*.847));
    const d=(portrait?1.9:1.39)+1.11*sweep+rise*(portrait?.847:1.667);
    const y=who.y+(portrait?1.434:1.235)+.258*sweep+rise*(portrait?.841:.594);
    const offset=portrait?-.159+.028*sweep:.513+.335*sweep-.807*rise;
    rig.cinePos.set(who.x+d,y,who.z+offset);
    rig.cineLook.set(who.x-9,y+(portrait?.305:.881)+.311*sweep-(portrait?0:.296*rise),who.z+(portrait?-1.305:1.19)-.542*sweep+.576*rise);
    rig.cineRate=7.6;
    return true;
  }
}

