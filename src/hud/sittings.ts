/** Small impressions are made once per design and cached as transparent
 * pixels. The close character view is the only animated sitting, and only
 * exists while the character page is open. */
import type { WebGLRenderer } from 'three';
import { Collection, type StudyPose } from '../render/collection';
import { HERO_LOOK } from '../entities/humanoid';
import type { Rpg } from '../game/rpg';
import { ITEMS } from '../game/data/items';
import { NPC_LOOKS } from '../world/npcs';
import './sittings.css';

export class Impressions {
  private cache=new Map<string,HTMLCanvasElement>();
  private light:Collection;
  private queue:HTMLElement[]=[];
  private dirty=true;
  private observer:MutationObserver;
  constructor(renderer:WebGLRenderer,private page:HTMLElement,private rpg:Rpg){
    this.light=new Collection(renderer);
    this.observer=new MutationObserver(changes=>{
      if(changes.some(c=>[...c.addedNodes].some(n=>n instanceof HTMLElement && !(n instanceof HTMLCanvasElement))))
        this.dirty=true;
    });
    this.observer.observe(page,{subtree:true,childList:true});
  }
  private stamp(el:HTMLElement){
    const d=ITEMS[el.dataset.tool??''], npc=el.dataset.artist;
    if(!d&&(!npc||!NPC_LOOKS[npc]))return;
    const patch=this.rpg.boardPatch,fit=this.rpg.boardFitting;
    const key=npc?'face/'+npc:d.slot==='board'?[d.id,patch,fit].join('/'):d.id;
    let plate=this.cache.get(key);
    const fresh=!plate;
    if(!plate){
      const light=this.light;
      if(npc)light.portrait({...NPC_LOOKS[npc],id:npc},'bust');
      else if(!light.load(d,patch,fit))return;
      plate=document.createElement('canvas');
      plate.width=plate.height=npc?174:136;
      if(npc)light.draw(plate,npc==='ilse'?.286:-.337,0,1.045);
      else light.draw(plate,0,0,d.weaponClass==='glaive'?1.05:.985);
      this.cache.set(key,plate);
      if(this.cache.size>62)this.cache.delete(this.cache.keys().next().value!);
    }
    const print=document.createElement('canvas');
    print.width=print.height=plate.width;
    print.setAttribute('aria-hidden','true');
    print.getContext('2d')!.drawImage(plate,0,0);
    el.classList.add('printed');
    el.append(print);
    return fresh;
  }
  update(){
    if(this.dirty){
      this.dirty=false;
      this.queue=Array.from(this.page.querySelectorAll<HTMLElement>(':is([data-tool],[data-artist]):not(.printed)'));
    }
    // Limit synchronous uploads to two uncached designs per frame.
    let count=0;
    while(this.queue.length&&count<2){
      const el=this.queue.shift()!;
      if(el.isConnected&&this.stamp(el))count++;
    }
  }
  dispose(){
    this.observer.disconnect();
    this.light.dispose();
    this.cache.clear();
    this.queue=[];
  }
}

export class Sitting {
  private viewer:Collection;
  private canvas=document.createElement('canvas');
  private stage=document.createElement('div');
  private tabs=document.createElement('div');
  private pose:StudyPose='standing';
  private yaw=-.49;
  private pointer:number|null=null;
  private last=0;
  private elapsed=0;
  private dirty=true;
  private readonly still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  private w=0;
  private h=0;
  get node(){return this.stage}

  constructor(renderer:WebGLRenderer,private rpg:Rpg){
    this.viewer=new Collection(renderer);
    this.stage.className='ft-sitting';
    this.stage.innerHTML=`<div class="ft-aureole"></div><div class="ft-flare"></div>`;
    this.stage.append(this.canvas);
    this.canvas.setAttribute('aria-label','Turn your character');
    this.canvas.tabIndex=0;
    const outfit={road:'West Road',courier:'Sky Courier',warden:'Reachwarden'}[rpg.outfit];
    const label=document.createElement('div');
    label.className='ft-seal';
    label.innerHTML=`<small>${outfit}</small><strong>${rpg.equipped.board?.name??'On foot'}</strong><i>Drag to turn</i>`;
    this.stage.append(label);
    this.tabs.className='ft-tabs';
    const buttons:[StudyPose,string][]=[['standing','On foot'],['bust','Portrait']];
    if(rpg.equipped.board)buttons.splice(1,0,['riding','On board']);
    if(rpg.equipped.charm)buttons.push(['charm','Charm']);
    for(const [pose,text] of buttons){
      const button=document.createElement('button');
      button.type='button';button.textContent=text;button.dataset.pose=pose;
      button.addEventListener('click',()=>this.turn(pose));
      this.tabs.append(button);
    }
    this.stage.append(this.tabs);
    this.canvas.addEventListener('pointerdown',e=>{
      if(this.pointer!==null||e.button!==0)return;
      this.canvas.setPointerCapture(this.pointer=e.pointerId);
      this.last=e.clientX;
    });
    this.canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==this.pointer)return;
      this.yaw+=(e.clientX-this.last)*6.28/Math.max(185,this.canvas.clientWidth);
      this.last=e.clientX;this.dirty=true;
    });
    this.canvas.addEventListener('lostpointercapture',e=>{if(e.pointerId===this.pointer)this.pointer=null});
    this.canvas.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.code))return;
      e.preventDefault();
      this.yaw+=e.code==='ArrowLeft'?-.21:.21;this.dirty=true;
    });
    this.turn('standing');
  }
  private turn(pose:StudyPose){
    const eq=this.rpg.equipped;
    this.pose=pose;
    this.yaw=pose==='charm'?2.486:pose==='bust'?-.31:pose==='riding'?.88:-.46;
    this.stage.dataset.pose=pose;
    for(const b of this.tabs.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.pose===pose));
    this.viewer.portrait({...HERO_LOOK,outfit:this.rpg.outfit},pose,{
      melee:eq.melee?.def,charm:eq.charm?.def,board:eq.board?.def,patch:this.rpg.boardPatch,fitting:this.rpg.boardFitting,
    });
    this.dirty=true;
  }
  update(dt:number){
    if(!this.canvas.isConnected)return;
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    if(!w||!h)return;
    this.elapsed+=dt;
    if(w!==this.w||h!==this.h){
      this.w=w;this.h=h;
      const k=Math.min(1.74,912/w,932/h,Math.sqrt(420000/(w*h)));
      this.canvas.width=Math.round(w*k);this.canvas.height=Math.round(h*k);this.dirty=true;
    }
    if(!this.dirty&&(this.still||this.elapsed<1/24))return;
    if(!this.still)this.viewer.animate(Math.min(this.elapsed,.08));
    const pitch=this.pose==='riding'?.157:.018;
    if(this.pose==='charm')this.yaw=Math.max(1.368,Math.min(3.837,this.yaw));
    this.viewer.draw(this.canvas,this.yaw,pitch);
    this.dirty=false;this.elapsed=0;
  }
  dispose(){this.viewer.dispose();this.stage.remove()}
}
