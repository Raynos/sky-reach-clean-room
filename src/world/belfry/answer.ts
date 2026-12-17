import type { Game } from '../../game/game';
import { clamp, damp, smoothstep } from '../../util/noise';
import { GREAT_UPDRAFT as vent } from '../layout';

/** Give a stationary listener a view through the instrument. Touch the
 * stick or lens once to decline the suggestion for this entire lift. */
export function listen(game:Game){
  const {player:p,hud,rig,rpg,input}=game;
  let age=-1, declined=false, inside=false;
  return (dt:number)=>{
    const prompt=game.director.prompt?.id==='belfry_bell';
    const close=Math.abs(p.pos.y-vent.y0)<78&&Math.hypot(p.pos.x-vent.x,p.pos.z-vent.z)<14;
    if(!close||(!prompt&&age<0&&!inside)){
      if(inside){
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
    if(rig.idleLook<.095&&age>=0)declined=true;
    const moving=Math.hypot(input.move.x,input.move.y)>.19;
    if(moving&&age>=0)declined=true;
    if(declined||moving||rig.motionScale===0||p.firstPerson||!p.alive||rig.idleLook<.32||
       rig.cineTarget>0||input.uiOpen||game.director.boss||age>3.67||(!prompt&&age<0))return;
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
