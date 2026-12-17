import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import { clamp, damp, smoothstep } from '../../util/noise';
import { GREAT_UPDRAFT as vent } from '../layout';
import { skinPoint } from '../leviathan/shape';

/** Give a stationary listener a view through the instrument. Touch the
 * stick or lens once to decline the suggestion for this entire lift. */
export function listen(game:Game){
  const {player:p,hud,rig,rpg,input}=game;
  let age=-1, declined=false, inside=false;
  const whale=game.sites.get('mossback')?.anchor;
  const eye=skinPoint(.125,.135,-1);
  const here=new Vector3();
  const target=new Vector3();
  const release=()=>{
    if(rig.focus===target){
      rig.focus=null;
      rig.focusWeight=0;
    }
  };
  return (dt:number)=>{
    const prompt=game.director.prompt?.id==='belfry_bell';
    const close=p.pos.y>=vent.y0-4&&p.pos.y<vent.y1+8&&Math.hypot(p.pos.x-vent.x,p.pos.z-vent.z)<14;
    if(!close||(!prompt&&age<0&&!inside)){
      if(inside){
        release();
        hud.root.classList.remove('peal');
        age=-1;
        declined=inside=false;
      }
      return;
    }
    inside=true;
    if(age>=0&&!rpg.flag('belfry_bell_rung')){
      age=-1;
      declined=false;
      hud.root.classList.remove('peal');
    }
    if(age<0 && rpg.flag('belfry_bell_rung')){
      age=0;
      hud.root.classList.add('peal');
    }
    if(age>=0){
      age+=dt;
      if(age>3.4)hud.root.classList.remove('peal');
    }
    if((rig.idleLook<.095||input.look.x!==0||input.look.y!==0)&&age>=0)declined=true;
    const moving=Math.hypot(input.move.x,input.move.y)>.19;
    if(moving&&age>=0)declined=true;
    if(declined||moving||rig.motionScale===0||p.firstPerson||!p.alive||rig.idleLook<.32||
       rig.cineTarget>0||input.uiOpen||game.director.boss||(!prompt&&age<0)){
      release();
      return;
    }
    // The board's path is a tight helix. Look through the next turns
    // at the moving creature instead of orbiting with every revolution.
    if(age>2.69 && whale && p.mode==='board' && !p.platform && !rpg.flag('mossback_landed')){
      const h=p.pos.y;
      const landing=smoothstep(286,359,h);
      whale.localToWorld(here.copy(eye).lerp(target.set(-4,2,-9),landing));
      const dx=here.x-p.pos.x,dz=here.z-p.pos.z;
      const range=Math.hypot(dx,dz);
      const yaw=Math.atan2(dx,dz);
      const delta=Math.atan2(Math.sin(yaw-rig.yaw),Math.cos(yaw-rig.yaw));
      const lead=smoothstep(2.69,3.93,age);
      const angle=rig.yaw+clamp(delta,-.358,.358)*lead;
      target.set(p.pos.x+Math.sin(angle)*30,here.y,p.pos.z+Math.cos(angle)*30);
      rig.focus=target;
      rig.focusWeight=1.42;
      const elevation=Math.atan2(here.y-p.pos.y,range);
      const aim=clamp(elevation-.126,-.124,.862);
      rig.pitch+=clamp((aim-rig.pitch)*4*dt,-.67*dt,.79*dt)*lead;
      return;
    }
    release();
    if(age>3.67)return;
    if(age<0&&Math.hypot(p.vel.x,p.vel.z)>.38)return;
    const weight=smoothstep(.32,.88,rig.idleLook);
    if(age<1.21&&Math.hypot(p.pos.x-vent.x,p.pos.z-vent.z)>.42){
      const target=Math.atan2(vent.x-p.pos.x,vent.z-p.pos.z);
      const da=Math.atan2(Math.sin(target-rig.yaw),Math.cos(target-rig.yaw));
      const bound=weight*dt*1.79;
      if(age>=0||Math.abs(da)<1.56)rig.yaw+=clamp(da*dt*3.9,-bound,bound);
    }
    const up=smoothstep(.36,1.7,age)*(1-smoothstep(2.39,3.54,age));
    rig.pitch=damp(rig.pitch,.213+.217*up,weight*4.1,dt);
  };
}
