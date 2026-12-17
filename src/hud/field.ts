import { Vector3 } from 'three';
import type { Enemy } from '../game/contracts';
import type { AttackTell } from './danger';
import type { HudDeps, HudDirector } from './hud';
import './field.css';

export const conBands = ['trivial','weaker','even','stronger','perilous'] as const;
type Band = typeof conBands[number];

/** Level difference and rank are two different things. An old elite
 * keeps the crown after the Warden outlevels it. */
export function relativeStrength(mob: number, warden: number): Band {
  const diff = mob-warden;
  return diff<=-4?'trivial':diff<=-2?'weaker':diff<=1?'even':diff<=3?'stronger':'perilous';
}
const pinInk:Record<string,string> = {
  questAvailable:'#ffda62',questTurnIn:'#86f2ff',questLater:'#d5ccd2',questActive:'#d4a58c',
};

export function jobPin(g:CanvasRenderingContext2D,kind:string,x:number,y:number,r:number):void {
  if(kind==='questActive')return;
  g.save();
  g.translate(x,y);
  g.scale(r/9,r/9);
  g.beginPath();
  if (kind==='questTurnIn') {
    g.moveTo(0,-11);g.lineTo(10,0);g.lineTo(0,11);g.lineTo(-10,0);g.closePath();
  } else {
    g.arc(0,0,9,0,Math.PI*2);
  }
  g.lineWidth=2;g.strokeStyle='#43203a';g.fillStyle=pinInk[kind]??'#ffe2ba';g.fill();g.stroke();
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#37182d';
  g.font='900 14px Georgia, serif';
  g.fillText(kind==='questTurnIn'?'?':'!',0,.45);
  g.restore();
}

interface Spot {
  foe:Enemy | null;
  x:number; y:number; priority:number;
}
const makeSpot = (): Spot => ({foe:null,x:0,y:0,priority:10000});
const peak = new Vector3(), ray = new Vector3(), px = new Vector3();
const belongs = (enemy:Enemy) => enemy.alive && enemy.hp>0 && enemy.state!=='dying' && enemy.state!=='dead';
const rankGlyph:Record<string,string> = {
  elite:'<path d="M0 8V1l4 4L7 0l3 5 4-4v7Zm1 2h12v1.5H1Z"/>',
  rare:'<path fill-rule="evenodd" d="M7 0l7 6-7 6-7-6Zm0 2L2 6l5 4 5-4ZM7 3l2.6 3L7 9 4.4 6Z"/>',
};
const rankStamp = (rank:string) => rankGlyph[rank]?'<svg viewBox="0 0 14 12" width="14" height="12" aria-hidden="true" fill="currentColor">'+rankGlyph[rank]+'</svg>':'';

function tag(host:HTMLElement){
  const node = document.createElement('div');
  node.className='plate hidden';
  node.innerHTML=`<div><em></em><b></b><s><i></i></s>
    <svg class="tell" aria-hidden="true" viewBox="0 0 64 22" fill="currentColor">
      <g class="pinion"><path d="M0 0Q8 7 27 7L32 16Q16 14 10 10L16 10Q4 6 0 0"/><path class="tip" d="M4 4Q13 8 26 8L27 10Q11 9 4 4"/></g>
      <g transform="translate(64) scale(-1 1)"><g class="pinion"><path d="M0 0Q8 7 27 7L32 16Q16 14 10 10L16 10Q4 6 0 0"/><path class="tip" d="M4 4Q13 8 26 8L27 10Q11 9 4 4"/></g></g>
      <path d="M19 4L32 9L45 4L32 18Z"/>
      <path d="M25 8L32 11L39 8L32 15Z" fill="#fffadf" stroke="none"/>
      <path class="second" d="M23 0L32 3L41 0L32 8Z"/>
    </svg></div>`;
  host.append(node);
  return {node, level:node.querySelector('em')!, name:node.querySelector('b')!, bar:node.querySelector('i')!,
    foe:null as Enemy | null,band:'' as string,caption:'',x:0,y:0};
}

function marker(host:HTMLElement){
  const node=document.createElement('div');
  node.className='job hidden';
  node.innerHTML='<em></em><small></small>';
  host.append(node);
  return {node,glyph:node.querySelector('em')!,label:node.querySelector('small')!,x:0,y:0,key:''};
}

/** A small, reusable pool. Pick the real swing/shot, then the last hit
 * or the closest engaged creature. Leave the bodies and attack tells clear. */
export class FieldSigns {
  readonly node=document.createElement('div');
  private readonly plates=Array.from({length:7},()=>tag(this.node));
  private readonly jobs=Array.from({length:5},()=>marker(this.node));
  private readonly spots=Array.from({length:8},makeSpot);
  private readonly target=document.createElement('div');
  private readonly targetName:HTMLElement;
  private readonly targetHp:HTMLElement;
  private readonly targetState:HTMLElement;
  private readonly targetBar:HTMLElement;
  private lastEnemy:Enemy|null=null;
  private hold=0;
  private current:Enemy|null=null;
  private title='';
  private state='';
  private shownHp=-1;

  constructor(private d:HudDeps) {
    this.node.className='plates';
    this.target.className='sightline hidden';
    this.target.innerHTML='<header><span></span><small></small></header><div><i></i></div><footer></footer>';
    this.targetName=this.target.querySelector('span')!;
    this.targetHp=this.target.querySelector('small')!;
    this.targetState=this.target.querySelector('footer')!;
    this.targetBar=this.target.querySelector('i')!;
    this.node.append(this.target);
  }

  hit(enemy:Enemy){
    this.lastEnemy=enemy;
    this.hold=1.8;
  }

  private choose(w:number,h:number,foes:readonly Enemy[]):number{
    const {rig,physics,player}=this.d;
    const eye=rig.camera.position;
    const sighted = player.firstPerson && player.rangedClass!=='hawk'
      ? player.sightedEnemy(rig.aimOrigin,rig.shotDirection(ray))
      : player.swingTarget;
    let used=0;
    const spots=this.spots;
    for(const foe of foes){
      if(foe.rank==='boss'||!belongs(foe))continue;
      const d2=foe.pos.distanceToSquared(eye);
      const aimed=foe===sighted;
      const last=this.lastEnemy===foe && this.hold>0;
      if(d2>72*72 || (!aimed && !last && d2>(foe.engaged?42**2:player.firstPerson?30**2:16**2)))continue;
      peak.copy(foe.pos);
      peak.y+=foe.height+(foe.kind==='goat'?.56:foe.kind==='wisp'?.43:.28);
      px.copy(peak).project(rig.camera);
      if(Math.abs(px.x)>1||Math.abs(px.y)>1||Math.abs(px.z)>=1)continue;
      const x=(px.x+1)*w*.5;
      let y=(1-px.y)*h*.5;
      if(y<30 || y>h-12 || x<18 || x>w-18)continue;
      // Keep the crosshair itself empty on shots from above.
      if(player.firstPerson && Math.abs(y-h*.5)<36 && Math.abs(x-w*.5)<94)y=h*.5-36;
      peak.y=foe.pos.y+foe.height*.78;
      if(physics.occludesCamera(eye,peak))continue;
      const charging=foe.state==='windup' || foe.state==='attack';
      const base=aimed?-12000:last?-9000:charging?-5400:foe.engaged?-2700:0;
      const priority=base+d2*.69+Math.abs(px.x)*342+(foe===this.current?-135:0);
      // Bound sorting and memory even for a full broadside.
      let index=used;
      const spot=spots[index];
      while(index && priority<spots[index-1].priority){
        spots[index]=spots[index-1];index--;
      }
      spot.foe=foe;spot.priority=priority;spot.x=x;spot.y=y;
      spots[index]=spot;
      if(used<this.plates.length)used++;
    }
    return used;
  }

  private showFocus(foe:Enemy|null,desk:boolean) {
    this.current=foe;
    if(!foe||!desk||(!foe.engaged && foe!==this.lastEnemy && !this.d.player.firstPerson)){
      this.target.classList.add('hidden');
      return;
    }
    const level=this.d.rpg.level;
    const band=relativeStrength(foe.level,level);
    const key=foe.id+'/'+band;
    if(this.title!==key) {
      this.title=key;
      this.target.dataset.con=band;
      this.targetName.innerHTML=`<em>${foe.level}</em>${rankStamp(foe.rank)}${foe.name}`;
      this.shownHp=-1;
    }
    if(this.shownHp!==foe.hp){
      this.shownHp=foe.hp;
      this.targetHp.textContent=Math.ceil(foe.hp)+' / '+Math.ceil(foe.maxHp);
      this.targetBar.style.transform='scaleX('+Math.max(0,foe.hp/foe.maxHp).toFixed(3)+')';
    }
    const phase=foe.state==='windup'?'Winding up':foe.state==='stagger'?'Staggered':foe.state==='attack'?'Attacking':
      foe.state==='recover'?'Recovering':foe.state==='airborne'?'Airborne':foe.engaged?'In combat':'In sight';
    const range=foe.pos.distanceTo(this.d.player.pos);
    const state=phase+'  ·  '+Math.floor(range)+' m';
    if(this.state!==state){
      this.targetState.textContent=state;this.state=state;
    }
    this.target.classList.remove('hidden');
  }

  update(dt:number,w:number,h:number,dir:HudDirector|null,desk:boolean,danger:boolean,tells:readonly AttackTell[]){
    const d=this.d;
    if(this.hold>0 && (this.hold-=dt)<=0)this.lastEnemy=null;
    const n=this.choose(w,h,d.combat.enemies);
    let count=0;
    const warden=d.rpg.level;
    const fullGap=desk?138:105;
    const target=n?this.spots[0].foe:null;
    this.showFocus(target,desk&&!dir?.boss);
    // Paint the earliest credible blow first so its label wins a pile-up.
    // The player's chosen target and aim stay put.
    let incoming: AttackTell|undefined;
    let first=0;
    for(const tell of tells){
      if(!tell.foe || (incoming && tell.eta>=incoming.eta))continue;
      for(let j=0;j<n;j++)if(this.spots[j].foe===tell.foe){
        first=j;incoming=tell;break;
      }
    }
    // Each label stays on its own creature. If two occupy the same
    // patch of screen, leave only the higher priority label.
    for(let i=0;i<n;i++){
      const {foe,x,y}=this.spots[i===0?first:i<=first?i-1:i];
      if(!foe)continue;
      let covered=false;
      for(let j=0;j<count;j++){
        const p=this.plates[j];
        const padding=j===0 && incoming && y>p.y?47:32;
        if(Math.abs(x-p.x)<fullGap && Math.abs(y-p.y)<padding){covered=true;break}
      }
      if(covered)continue;
      const pl=this.plates[count++];
      const band=relativeStrength(foe.level,warden);
      const focused=foe===target && (foe.engaged||foe===this.lastEnemy||d.player.firstPerson);
      const other=count>1 && !desk && !focused;
      if(pl.foe!==foe || pl.band!==band){
        pl.foe=foe;pl.band=band;
        pl.node.dataset.con=band;
        pl.level.textContent=String(foe.level);
        pl.name.innerHTML=rankStamp(foe.rank)+foe.name;
        pl.node.setAttribute('aria-label',foe.name+', level '+foe.level+', '+band);
      }
      let cls='plate '+foe.rank+(focused?' chosen':'')+(other?' small':'')+(foe.state==='stagger'?' broken':'');
      if(i===0 && incoming){
        cls+=' incoming'+(incoming.heavy?' heavy':'')+(incoming.eta<.41?' near':'');
        pl.node.style.setProperty('--gap',(-Math.min(1,incoming.eta/.92)*12).toFixed(1)+'px');
      }
      if(pl.caption!==cls){
        pl.node.className=cls;
        pl.caption=cls;
      }
      pl.x=x;pl.y=y;
      pl.node.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
      pl.bar.style.transform='scaleX('+Math.max(0,foe.hp/foe.maxHp).toFixed(3)+')';
    }
    for(let i=count;i<this.plates.length;i++){
      const pl=this.plates[i];
      if(pl.foe){pl.foe=null;pl.caption='';pl.node.className='plate hidden'}
    }

    let pins=0;
    const camera=d.rig.camera;
    if(dir && !danger && d.player.mode==='foot')for(const m of dir.questMarkers()){
      if(pins===this.jobs.length)break;
      if(m.kind==='questActive'||m.pos.distanceToSquared(camera.position)>32**2)continue;
      if(dir.waypoint && dir.waypoint.pos.distanceToSquared(m.pos)<1.4)continue;
      peak.copy(m.pos);peak.y+=m.markerY??2.25;
      px.copy(peak).project(camera);
      if(Math.abs(px.x)>.95||Math.abs(px.y)>.92||Math.abs(px.z)>=1)continue;
      const x=(px.x+1)*w*.5,y=(1-px.y)*h*.5;
      if(x<22||x>w-22||y<39||y>h-23||d.physics.occludesCamera(camera.position,peak))continue;
      let overlap=false;
      for(let j=0;j<pins;j++){
        const prev=this.jobs[j];
        if(Math.abs(prev.x-x)<31 && Math.abs(prev.y-y)<44)overlap=true;
      }
      if(overlap)continue;
      const pin=this.jobs[pins++];
      const glyph=m.kind==='questTurnIn'?'?':'!';
      const key=m.kind+'/'+m.availableAt;
      if(pin.key!==key) {
        pin.key=key;
        pin.glyph.textContent=glyph;
        pin.node.className='job '+m.kind;
        pin.label.textContent=m.availableAt?'Lv '+m.availableAt:'';
      }
      pin.x=x;pin.y=y;
      pin.node.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
    }
    for(let i=pins;i<this.jobs.length;i++){
      const item=this.jobs[i];
      if(item.key){item.key='';item.node.className='job hidden'}
    }
  }
}
