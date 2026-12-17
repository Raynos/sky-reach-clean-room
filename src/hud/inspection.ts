/** The item card and expanded view share one turntable. The game is
 * paused while either is up. Never spend a frame on an idle model. */
import type { WebGLRenderer } from 'three';
import type { ItemDef } from '../game/data/items';
import type { Rpg } from '../game/rpg';
import { Collection } from '../render/collection';
import './inspection.css';

const icon= (path:string)=>`<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const expand=icon('M9 4H4V9 M15 4H20V9 M9 20H4V15 M15 20H20V15');
const turn=icon('M4 10a8 8 0 1 1 2.2 8 M4 4v6h6');
const close=icon('m5 5 14 14M19 5 5 19');

export class Inspection {
  private preview:Collection;
  private card=document.createElement('div');
  private plate=document.createElement('div');
  private canvas=document.createElement('canvas');
  private openBtn=document.createElement('button');
  private room:HTMLElement|null=null;
  private item:ItemDef|null=null;
  private focus:number|null=null;
  private yaw=0;
  private pitch=0;
  private lastX=0;
  private lastY=0;
  private zoom=1;
  private move=false;
  private touched=false;
  private dirty=true;
  private shown='';
  private elapsed=0;
  private observer:ResizeObserver;

  constructor(renderer:WebGLRenderer,private curtain:HTMLElement,private win:HTMLElement){
    this.preview=new Collection(renderer);
    this.card.className='ik-card';
    this.plate.className='ik-plate';
    this.plate.innerHTML='<i class="ik-halo" aria-hidden="true"></i><i class="ik-leaf" aria-hidden="true">✦</i>';
    this.plate.append(this.canvas);
    this.card.append(this.plate);
    const c=this.canvas;
    c.tabIndex=0;
    c.setAttribute('role','img');
    c.setAttribute('aria-description','Drag to turn. Use arrow keys to rotate or press Enter to inspect.');
    c.addEventListener('pointerdown',e=>{
      if(this.focus!==null||e.button!==0)return;
      this.focus=e.pointerId;
      this.lastX=e.clientX;this.lastY=e.clientY;
      this.move=false;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove',e=>{
      if(e.pointerId!==this.focus)return;
      const dx=e.clientX-this.lastX,dy=e.clientY-this.lastY;
      if(!this.move&&Math.hypot(dx,dy)<4)return;
      this.move=true;
      const scale=5/Math.max(200,c.clientWidth);
      this.rotate(dx*scale,dy*scale);
      this.lastX=e.clientX;this.lastY=e.clientY;
    });
    c.addEventListener('pointerup',e=>{
      if(this.focus!==e.pointerId)return;
      this.focus=null;
      if(!this.move&&!this.room)this.open();
    });
    c.addEventListener('lostpointercapture',()=>this.focus=null);
    c.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){
        if(this.room)this.reset();else this.open();
      }else if(e.key==='ArrowLeft')this.rotate(-.214,0);
      else if(e.key==='ArrowRight')this.rotate(.214,0);
      else if(e.key==='ArrowDown')this.rotate(0,.214);
      else if(e.key==='ArrowUp')this.rotate(0,-.214);
      else return;
      e.preventDefault();
    });
    c.addEventListener('wheel',e=>{
      if(!this.room)return;
      e.preventDefault();this.magnify(e.deltaY>0?-.2:.2);
    },{passive:false});
    this.openBtn.innerHTML=expand+'Inspect';
    this.openBtn.className='ik-expand';
    this.openBtn.onclick=()=>this.open();
    this.plate.append(this.openBtn);
    this.observer=new ResizeObserver(()=>this.dirty=true);
    this.observer.observe(this.plate);
  }

  private rotate(x:number,y:number){
    this.yaw+=x;this.pitch+=y;
    this.touched=true;
    this.dirty=true;
  }
  private magnify(amount:number){
    this.zoom=Math.max(.72,Math.min(2.56,this.zoom+amount));
    this.dirty=true;
  }
  private reset(){
    this.yaw=this.pitch=0;this.zoom=1;
    this.touched=false;this.dirty=true;
  }
  open(){
    if(this.room||!this.item)return;
    const room=document.createElement('section');
    room.className='ik-room';
    room.setAttribute('role','dialog');
    room.setAttribute('aria-modal','true');
    room.setAttribute('aria-labelledby','inspect-name');
    room.innerHTML=`<header><p>${this.item.kind==='board'?'Hoverboard':this.item.kind==='charm'?'Charms':'Armoury'}</p><h2 id="inspect-name"></h2></header><footer><span>Drag to turn</span></footer>`;
    room.querySelector('h2')!.textContent=this.item.name;
    const bar=room.querySelector('footer')!;
    const action=(node:HTMLElement,label:string,body:string,run:()=>void)=>{
      const b=document.createElement('button');
      b.setAttribute('aria-label',label);b.title=label;
      b.innerHTML=body;
      b.onclick=run;
      node.append(b);
    };
    room.insertBefore(this.plate,bar);
    action(bar,'Zoom out',icon('M5 12h14'),()=>this.magnify(-.27));
    action(bar,'Zoom in',icon('M5 12h14M12 5v14'),()=>this.magnify(.27));
    action(bar,'Reset view',turn,()=>this.reset());
    action(room.querySelector('header')!,'Return to item',close,()=>this.dismiss());
    this.curtain.append(room);
    this.room=room;
    this.win.inert=true;
    this.canvas.focus({preventScroll:true});
    this.dirty=true;
    room.onkeydown=e=>{
      if(e.key!=='Tab')return;
      const order=Array.from(room.querySelectorAll<HTMLElement>('canvas, button')).filter(el=>el.offsetWidth);
      const i=order.indexOf(document.activeElement as HTMLElement);
      const j=(i+(e.shiftKey?-1:1)+order.length)%order.length;
      order[j].focus();e.preventDefault();
    };
  }
  get expanded(){return !!this.room}
  dismiss(){
    if(!this.room)return;
    this.card.append(this.plate);
    this.room.remove();
    this.room=null;this.win.inert=false;
    this.openBtn.focus({preventScroll:true});
    this.zoom=1;this.dirty=true;
  }
  show(parent:HTMLElement,d:ItemDef,rpg:Rpg){
    const stamp=d.id+'/'+rpg.boardPatch+'/'+rpg.boardFitting;
    if(this.shown!==stamp){
      this.dismiss();
      if(!this.preview.load(d,rpg.boardPatch,rpg.boardFitting))return;
      this.item=d;
      this.shown=stamp;
      this.canvas.setAttribute('aria-label',d.name+' in 3D');
      this.openBtn.setAttribute('aria-label','Inspect '+d.name);
      this.reset();
    }
    parent.append(this.card);
    this.dirty=true;
  }
  detach(){
    this.dismiss();
    this.card.remove();
  }
  update(dt:number){
    if(!this.dirty||!this.plate.isConnected)return;
    if((this.elapsed+=dt)<1/45&&this.touched&&this.focus!==null)return;
    const w=this.plate.clientWidth,h=this.plate.clientHeight;
    if(!w||!h)return;
    const k=Math.min(this.room?1.57:2,1480/w,1080/h,Math.sqrt(1300000/(w*h)));
    const a=Math.round(w*k),b=Math.round(h*k);
    const c=this.canvas;
    if(c.width!==a||c.height!==b){c.width=a;c.height=b}
    this.preview.draw(c,this.yaw,this.pitch,this.zoom);
    this.dirty=false;this.elapsed=0;
  }
  dispose(){
    this.detach();this.preview.dispose();this.observer.disconnect();
  }
}
