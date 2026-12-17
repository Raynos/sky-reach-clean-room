/**
 * First sight of the Gull from Lookout Rock. The ship draws across the
 * sky long before the Cinder Gull is a boardable encounter. The pass
 * shares the hull and sail buffers. All the interactive anchors, lifts
 * and interiors stay on the hidden platform until the Ember Wake opens.
 */
import { Group, Mesh, type Vector3 } from 'three';
import type { Game } from '../../game/game';
import { streamers } from './streamers';
import { shared } from '../../render/shared';

export class WindfallVigil {
  private silk:ReturnType<typeof streamers>;
  private pass?:Group;
  private age=-1;
  private held=false;

  constructor(private g: Game){
    this.silk=streamers(g.zone);
    g.zone.listen('rpgRestored',()=>{
      this.age=-1;
      this.held=false;
      if(this.pass)this.pass.visible=false;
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
    const {director,rpg}=this.g;
    const calm=director.windfallStillness;
    shared.uWind.value.z=1-.997*calm;
    if(!this.held&&calm>0)this.age=0;
    this.held=calm>0;
    this.g.zone.npcs.horizon=this.held?Math.max(0,this.age):rpg.quests.isActive('mq03')?0:-1;
    // The long hems take another beat to settle under their own weight.
    this.silk(Math.min(calm,Math.max(0,(this.age-.316)/1.667)));
    if(this.age<0)return;
    this.age+=dt;
    const t=this.age;
    if(t>27||rpg.unlocked('cinder_gull')){
      if(this.pass)this.pass.visible=false;
      if(!this.held)this.age=-1;
      return;
    }
    const boat=this.pass??this.silhouette();
    boat.visible=true;
    boat.position.set(-95+8*Math.sin(t*.211),304+1.56*Math.sin(t*.98)+.28*t*t,10-27*t);
    boat.rotation.set(-.018-.015*t,Math.PI-.113*Math.cos(t*.211),-.072*Math.sin(.912*t),'YXZ');
  }

  /** A shared sightline with the lookout, over the crest of the hill. */
  frame(who:Vector3,portrait:boolean){
    if(!this.held||this.age<0)return;
    const {rig}=this.g;
    const sweep=1-Math.exp(-this.age*.832);
    const d=portrait?1.9:1.39;
    rig.cinePos.set(who.x+d+1.11*sweep,who.y+(portrait?1.434:1.235)+.258*sweep,who.z+(portrait?-.159:.513)+(portrait?.028:.335)*sweep);
    rig.cineLook.set(who.x-9,who.y+(portrait?1.68:2.31)+.515*sweep,who.z+(portrait?-1.305:1.19)-.542*sweep);
    rig.cineRate=7.6;
  }
}

