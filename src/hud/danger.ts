import { Vector3 } from 'three';
import type { Enemy } from '../game/contracts';
import type { HudDeps } from './hud';
import './danger.css';

/** Two pointed pennants on the outside of the view. The pair of vanes
 * closes as the actual impact approaches. A heavy blow has two tips. */
const wing = '<path d="M5 33 Q21 12 48 9 Q36 14 30 19 Q19 22 5 33"/>'
  + '<path fill="#fff6d0" d="M13 26 Q26 14 46 11 Q27 16 13 26"/>';
function pennant(host:HTMLElement){
  const node=document.createElement('div');
  node.className='danger-wing';
  node.setAttribute('aria-hidden','true');
  node.hidden=true;
  node.innerHTML=`<svg viewBox="0 0 106 44" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
    <path fill="#210e22" fill-opacity=".83" d="M0 38 Q21 10 43 9 L53 0 L63 9 Q85 10 106 38 Q83 21 62 21 L53 29 L44 21 Q23 21 0 38"/>
    <g class="d-left">${wing}</g><g transform="translate(106) scale(-1 1)"><g class="d-right">${wing}</g></g>
    <path d="M32 23 L53 1 L74 23 L53 17 Z"/>
    <path d="M39 18 L53 3 L67 18 L53 12 Z" fill="#fff8dc"/>
    <path class="d-echo" d="M40 28 L53 20 L66 28 L53 25 Z" stroke="#380f29" stroke-width="2" paint-order="stroke"/>
    <path d="M50 16 L53 13 L56 16 L53 19 Z" fill="#fff5bb"/>
  </svg>`;
  host.append(node);
  return node;
}

/** Paired with the edge pennants. Reused until the following frame. */
export type AttackTell = { foe: Enemy | null; eta: number; heavy: boolean };
const tell = (): AttackTell => ({foe:null,eta:Infinity,heavy:false});

export class DangerWings{
  readonly tells = [tell(),tell()];
  private onTell = (foe:Enemy,eta:number,heavy:boolean) => {
    // Bosses already have their own crest, attack name and world tell.
    if(foe.rank==='boss')return;
    const slot=this.tells[this.tells[0].foe?1:0];
    slot.foe=foe;slot.eta=eta;slot.heavy=heavy;
  };
  private marks:HTMLElement[];
  private ndc=new Vector3();
  private inView=(point:Vector3)=>{
    const { camera } = this.deps.rig;
    const p = this.ndc.copy(point).project(camera);
    return p.z > -1 && p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 &&
      !this.deps.physics.occludesCamera(camera.position, point);
  };
  constructor(private deps:HudDeps){
    this.marks=[pennant(deps.root),pennant(deps.root)];
  }

  update(w:number,h:number,visible:boolean){
    const {rig,combat,player}=this.deps;
    // HUD is drawn before WebGL. Use this frame's lens and look direction
    // for the plates and the cues, even during a fast swipe.
    rig.camera.updateMatrixWorld();
    this.tells[0].foe=this.tells[1].foe=null;
    const cues=visible?combat.offscreenDangers(this.inView,this.onTell):undefined;
    let firstX=0,firstY=0;
    for(let i=0;i<2;i++){
      const cue=cues?.[i],m=this.marks[i];
      if(!cue){if(!m.hidden)m.hidden=true;continue;}
      const dx=cue.pos.x-player.pos.x,dz=cue.pos.z-player.pos.z;
      const s=Math.sin(rig.yaw),c=Math.cos(rig.yaw);
      // Rear attacks sit below the player rather than wrapping to the top.
      const x=-c*dx+s*dz,y=-s*dx-c*dz;
      const theta=x*x+y*y<.002?Math.PI:Math.atan2(x,-y);
      const tx=Math.sin(theta),ty=-Math.cos(theta);
      const portrait=h>w;
      const rx=Math.max(95,w*.5-(portrait?28:51));
      const ry=h*(portrait?.303:h<500?.273:.362);
      const radius=1/Math.hypot(tx/rx,ty/ry);
      const close=i>0 && tx*firstX+ty*firstY>.884;
      const d=radius-(close?32:0);
      firstX=tx;firstY=ty;
      const urgent=Math.max(0,Math.min(1,1-cue.eta/.92));
      const size=(i?.89:1)*(.92+.19*urgent);
      m.hidden=false;
      m.classList.toggle('heavy',cue.heavy);
      m.classList.toggle('near',cue.eta<.41);
      m.style.setProperty('--spread',((1-urgent)*-10).toFixed(1)+'px');
      m.style.transform=`translate(-50%,-50%) translate(${(tx*d).toFixed(1)}px,${(ty*d).toFixed(1)}px) rotate(${theta.toFixed(4)}rad) scale(${size.toFixed(3)})`;
    }
  }
}
