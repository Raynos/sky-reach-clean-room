import { Vector3 } from 'three';
import { audio } from '../core/audio';
import type { EnemyView, EnemyViews } from '../entities/enemyViews';
import type { OdaKite } from '../world/kitewick/odaKite';
import type { Zone } from '../world/zone';
import { dampAngle, smoothstep } from '../util/noise';
import { AppleTree } from './appleTree';

const {cos,sin,PI}=Math;

/** A snag in Oda's line. The paper loses pressure and folds to one side.
 * Nothing here directs the ram or awards a hit. Either genuine first win
 * works, including one before she reaches the end of the bridge. */
export class RamKite {
  private tree:AppleTree;
  private spot:Vector3;
  private ready=false;
  private held=false;
  private caught=0;
  private release=-1;
  private yaw=0;
  private reel=new Vector3();
  private snap=new Vector3();
  private tip=new Vector3();
  private pull=new Vector3();
  private previous:unknown;
  readonly horn=new Vector3();
  readonly knot=new Vector3();
  constructor(private zone:Zone,private views:EnemyViews){
    this.tree=new AppleTree(zone);
    this.spot=zone.h.sites.pos('westgate_duel')!;
  }

  update(dt:number,from:Vector3,flying:boolean):boolean{
    const z=this.zone;
    const ctx=z.ctx!;
    const rpg=ctx.rpg;
    const p=ctx.player;
    const near=p.pos.distanceToSquared(this.spot);
    const passed=!!rpg.flag('starter_ram');
    if(this.previous!==rpg.core.state){
      this.previous=rpg.core.state;
      this.tree.reset();
      this.held=this.ready=false;
      this.caught=0;this.release=-1;
    }
    this.tree.update(dt,p.pos);
    if(passed&&near<28*28){
      for(const view of this.views.views.values()){
        if(view.e.spawnId==='westgate_duel'){this.tree.feed(view,dt);break;}
      }
    }
    if(near>58*58||!p.alive||rpg.dead){
      this.held=this.ready=false;
      this.caught=0;this.release=-1;
      return false;
    }
    if(this.ready&&passed){
      if(near<27*27)this.tree.shake(this.held?this.horn:p.pos);
      if(this.held&&near<23*23){
        this.release=0;this.snap.copy(this.knot);
        this.reel.copy(this.horn);
        audio.play('wind_return',{pos:this.horn,volume:.68,pitch:1.12});
      }
      this.held=false;
    }
    this.ready=!passed&&rpg.quests.isActive('mq01');
    if(this.release>=0){
      this.release+=dt;
      const t=this.release;
      const u=smoothstep(0,1.66,t);
      // The flexing spar springs clear of the horn, catches a gust
      // and is pulled through the Warden's near hand.
      this.tip.set(p.pos.x+.27,p.pos.y+1.23,p.pos.z-.27);
      this.knot.lerpVectors(this.snap,this.tip,u);
      this.knot.y+=sin(PI*u)*4.14;
      this.knot.x+=sin(PI*u)*1.8;
      this.knot.z-=sin(PI*u)*1.76;
      this.horn.lerpVectors(this.reel,this.tip,smoothstep(0,.56,t));
      if(t>=1.66){this.release=-1;this.caught=0;return false;}
      return true;
    }
    if(!this.ready)return false;
    if(!this.held&&(near>13.5*13.5||(!flying&&(p.mode==='board'||near>9*9))))return false;
    let ram:EnemyView|undefined;
    for(const view of this.views.views.values()){
      if(view.e.spawnId==='westgate_duel'&&view.e.hp>0){ram=view;break;}
    }
    if(!ram){this.held=false;this.caught=0;return false;}
    const yaw=ram.e.yaw;
    ram.rigs[0].bone('head').localToWorld(this.horn.set(.188,.297,-.09));
    if(!this.held){
      this.held=true;
      this.caught=0;
      this.yaw=yaw;
      if(flying)this.knot.copy(from);
      else this.knot.copy(this.horn).add(this.tip.set(1,3.8,0));
      audio.play('kite_flap',{pos:this.horn,pitch:1.1,volume:.74});
    }
    this.caught+=dt;
    this.yaw=dampAngle(this.yaw,yaw,6.4,dt);
    const vx=sin(this.yaw),vz=cos(this.yaw),time=z.time;
    const reach=1+.13*cos(time*4.33);
    this.pull.set(vz*reach-vx*.53,.66+.19*sin(time*3.41),-vx*reach-vz*.53);
    this.pull.add(this.horn);
    this.knot.lerp(this.pull,1-Math.exp(-dt*(5+10*smoothstep(.1,.55,this.caught))));
    return true;
  }

  pose(wing:OdaKite,time:number){
    wing.node.position.copy(this.knot);
    const t=this.release;
    const spread=t<0?1-smoothstep(.04,.51,this.caught):smoothstep(0,.46,t);
    const rolled=t<0?1:1-smoothstep(1.02,1.6,t);
    const k=1-spread;
    wing.node.scale.set((1-k*.67)*rolled,(1-k*.56)*rolled,1-.58*k);
    wing.node.rotation.set(.31+.18*sin(time*4.62),this.yaw+.18*cos(time*2.16)+(t>0?t*3.5:0),
      .56*k+.16*sin(time*5.82),'YXZ');
    wing.pose(time,.53+.52*spread,this.zone.ctx?.rpg.boardPatch??null);
  }
}
