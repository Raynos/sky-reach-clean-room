import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import { LanternTide, LANTERN_TIDE_COSMETIC, LANTERN_TIDE_DURATION, LANTERN_TIDE_GOAL } from '../../game/lanternTide';
import { setEclipse } from '../../render/look';
import { audio } from '../../core/audio';
import { bus } from '../../core/events';
import { COL } from '../../fx/fx';
import { Shoal } from './shoal';
import { Procession } from './procession';
import { LanternFlight } from './flight';
import type { Interactable } from '../sites';
import { clock } from '../../hud/hapView';
import './tide.css';

interface FestivalStop {
  key:string;
  shrine:Interactable;
  bell:Interactable;
  center:Vector3;
  yaw:number;
  seed:number;
  since:number;
}

const TAU=2*Math.PI;

function label(stop:FestivalStop){
  return stop.shrine.name.replace(/ (?:Wind )?Shrine$/,'');
}

/** The votive at every shrine can send up a light. It shares the
 * shrine's existing footprint, including the one on Mossback. */
export class Ceremony {
  readonly tide:LanternTide;
  readonly parade:Procession;
  readonly stops:FestivalStop[]=[];
  private art:LanternFlight;
  private shoal:Shoal;
  private banner=document.createElement('div');
  private counter=document.createElement('span');
  private signal=document.createElement('b');
  private guide=document.createElement('small');
  private shown='';
  private previous=-1;
  private sky=0;
  private previewing=false;
  private readonly quay=new Vector3();
  private readonly guests:Interactable[];
  private answer=0;
  private cadence=0;
  private nextSound=0;
  private markedAt=new Vector3();
  private stay=0;
  private reward='';
  private seenState:object|null=null;

  constructor(private readonly g:Game, phone:boolean) {
    const {sites,rpg,zone,player}=g;
    const shrines=sites.interactables.filter(s=>s.kind==='shrine' && s.id.startsWith('windshrine_'));
    this.guests=sites.interactables.filter(s=>s.kind==='npc');
    this.tide=new LanternTide(rpg,shrines.map(s=>s.id));
    this.shoal=new Shoal(g.engine.scene);
    this.art=new LanternFlight(g.engine.scene,phone);
    player.root.add(this.art.keepsake);
    this.banner.className='festival';
    this.banner.hidden=true;
    this.banner.append(this.signal,this.counter,this.guide);
    g.hud.root.querySelector('.haps')!.prepend(this.banner);

    for (const [index,shrine] of shrines.entries()) {
      const key=shrine.id.slice('windshrine_'.length);
      const wake=sites.pos(key);
      const facing=!shrine.anchor && wake ? Math.atan2(wake.x-shrine.pos.x,wake.z-shrine.pos.z) : 0;
      const yaw=facing+(key==='westgate'?1.21:.75);
      const mount=(shrine.local??shrine.pos).clone();
      mount.x+=2.14*Math.sin(yaw);
      mount.z+=2.14*Math.cos(yaw);
      mount.y+=.24;
      const bell=sites.addInteractable({
        id:`tide:${key}`,kind:'object',pos:mount,name:'Lantern Tide',verb:'Ring for',
        radius:2.97,markerY:1.04,anchor:shrine.anchor,
        canUse:()=>!this.previewing && !rpg.inCombat && player.grounded && !player.launched &&
          rpg.lastShrine===key && rpg.hp>=rpg.maxHp && this.tide.canKindle(shrine.id),
        onUse:()=>this.light(stop),
      });
      const stop:FestivalStop={key,shrine,bell,center:bell.pos.clone(),yaw,seed:(index+1)*173,since:99};
      this.stops.push(stop);
      const bulb=mount.clone(); bulb.y+=.51;
      zone.lamps.add([{pos:bulb,size:2.21,color:0xffba75}],shrine.anchor??undefined);
    }
    this.parade=new Procession(g,this.tide,this.stops.find(s=>s.key==='westgate')!.bell);
    const release=bus.on('playerSwingHit', ({tag,origin})=>{
      if(tag!=='fan' && tag!=='gust' || !this.tide.active || rpg.inCombat || this.previewing)return;
      const stop=this.stops.find(s=>s.bell.pos.distanceToSquared(origin)<6.4**2);
      if(stop)this.light(stop);
    });
    zone.onDispose(release);
  }

  /** Studio light table positions are an inert sample of the sky alone. */
  preview(on:boolean, daylight=false) {
    this.previewing=on||daylight;
    if(this.previewing)audio.setLanternTide('off');
    this.parade.reset(); this.shoal.reset();
    this.tide.preview(on?79:daylight?-1:null);
    this.sky=on?79:0;
    this.previous=-1;
  }

  private light(stop:FestivalStop) {
    const {tide,g}=this;
    if(!tide.kindle(stop.shrine.id))return;
    stop.since=0;
    const p=stop.bell.pos;
    this.stay=3.4;
    if(tide.count===LANTERN_TIDE_GOAL) {
      this.stay=5.55;
      this.reward=this.parade.wishes.score===3?'Blue lantern  ·  Gold braid':'Blue lantern on your board';
    }else if(tide.count>LANTERN_TIDE_GOAL)this.reward='Watch the lanterns rise';
    this.markedAt.copy(p);
    this.cadence=tide.count;
    this.answer=0;
    this.nextSound=0;
    g.fx.fx.ring(p,.3,6.5,.91,COL.gold,.75);
    g.fx.fx.burst(p,27,COL.warm,6,.13,1.28,-1.2);
    g.fx.fx.flutter(p,24,COL.petal,6,1.36);
    // These are the real talk actors, at their current addresses.
    for(const guest of this.guests){
      if(guest.pos.distanceToSquared(p)<35**2)g.zone.npcs.celebrate(guest.id);
    }
  }

  private sound(dt:number) {
    if(this.cadence===0)return;
    this.nextSound-=dt;
    if(this.nextSound>0)return;
    const chord=this.cadence===LANTERN_TIDE_GOAL;
    const pitch=[.8,1,1.2,1.6,1.8];
    audio.play(this.answer===0?'bell_toll':'bellwing_answer',{
      pos:this.markedAt,volume:this.answer?.64:.85,pitch:pitch[chord?this.answer:(this.cadence-1)%3],
      power:chord?.66:.26,
    });
    this.answer++;
    this.nextSound=this.answer===3?.31:.212;
    if(!chord||this.answer===pitch.length)this.cadence=0;
  }

  tick(dt:number) {
    const {g,tide}=this;
    if(this.seenState!==g.rpg.core.state){
      this.seenState=g.rpg.core.state;
      this.previous=tide.elapsed;
      this.sky=Math.max(0,this.previous);
      this.cadence=this.stay=0;
      this.parade.reset(); this.shoal.reset();
      for(const s of this.stops)s.since=99;
    }
    tide.tick(dt);
    const elapsed=tide.elapsed;
    if(!this.previewing && this.previous<0 && elapsed>=0 && !tide.count){
      audio.play('whale_answer',{volume:.38,pitch:1.32});
    }
    if((elapsed>=0)!==(this.stops[0]?.bell.verb==='Light')){
      for(const {bell} of this.stops){
        bell.verb=elapsed>=0?'Light':'Ring for';
        bell.name=elapsed>=0?'Shrine lantern':'Lantern Tide';
      }
    }
    this.previous=elapsed;
    if(elapsed>=0 && !this.previewing && !g.rpg.inCombat && g.player.mode==='board' && !g.player.launched){
      for(const s of this.stops){
        const p=g.player.pos, q=s.shrine.pos;
        if(p.y-q.y < -2.5 || p.y-q.y > 10)continue;
        if((p.x-q.x)**2+(p.z-q.z)**2<9**2) this.light(s);
      }
    }
    const live=elapsed>=0&&!this.previewing;
    this.parade.tick(dt,live);
    audio.setLanternTide(!live?'off':this.parade.riding?'voyage':'eclipse');
    this.sound(dt);
    this.stay=Math.max(0,this.stay-dt);
  }

  private guideNext(elapsed:number) {
    const {g,tide,banner}=this;
    const count=tide.count, win=count>=LANTERN_TIDE_GOAL;
    const intro=!count && elapsed<13;
    banner.hidden=elapsed<0 || this.previewing || (!count&&!intro) || (win&&this.stay<=0);
    banner.classList.toggle('hidden',banner.hidden);
    if(banner.hidden)return;
    let best=Infinity, stop:FestivalStop|undefined;
    const p=g.player.pos;
    for(const s of this.stops){
      if(tide.lit(s.shrine.id))continue;
      const d=s.bell.pos.distanceToSquared(p)+Math.pow(1.38*(p.y-s.bell.pos.y),2);
      if(d<best){best=d;stop=s;}
    }
    const left=Math.ceil(LANTERN_TIDE_DURATION-elapsed);
    const next=stop?label(stop):'';
    const dist=stop?Math.round(stop.bell.pos.distanceTo(p)):0;
    const side=stop?Math.atan2(stop.bell.pos.x-p.x,stop.bell.pos.z-p.z)-g.rig.yaw:0;
    const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(side*8/TAU)+800)%8];
    const text=win?this.reward:this.parade.offered?'Ride with the carp or fly free':this.parade.riding?this.parade.wishes.hint:intro?'Fly by a shrine or ring its lamp':
      `${arrow}  ${next} · ${dist} m`;
    const key=`${text}/${count}/${left}`;
    if(this.shown===key)return;
    this.shown=key;
    this.signal.textContent='Lantern Tide';
    this.counter.textContent=win?'✦ ✦ ✦':`${count}/3   ${clock(left)}`;
    this.guide.textContent=text;
  }

  render(dt:number) {
    const {tide,g,art}=this;
    const elapsed=g.titleCam?-1:tide.elapsed;
    const shade=elapsed<0?0:tide.night;
    this.sky+=dt;
    setEclipse(g.engine,elapsed,shade);
    const at=g.player.pos;
    this.guideNext(elapsed);
    this.shoal.render(g.engine.camera.position,this.sky,shade,this.parade,dt);
    art.start(g.engine.camera.position,at,this.sky,shade);
    for(const s of this.stops){
      s.center.copy(s.bell.pos);
      s.center.y-=1.077;
      if(s.since<20) {
        art.burst(s.center,s.since,s.seed);
        s.since+=dt;
      }
      art.atStation(s.center,s.yaw,tide.lit(s.shrine.id),s.seed,elapsed);
    }
    const town=g.zone.kitewick;
    if(town && elapsed>=0){
      const side=this.quay;
      art.market(town.node);
      for(let i=0;i<8;i++){
        const a=TAU*i/8;
        side.set(13.1*Math.sin(a),2.23+3.31*Math.abs(Math.cos(a)),10.13*Math.cos(a));
        side.applyMatrix4(town.node.matrixWorld);
        art.release(side,233+91*i,17,3.2);
      }
    }
    const charm=art.keepsake;
    charm.visible=g.player.mode==='board' && !g.player.firstPerson && !!g.rpg.flag(LANTERN_TIDE_COSMETIC);
    if(charm.visible){
      art.trim(this.parade.wishes.complete);
      charm.scale.setScalar(.392);
      const w=g.time*2.09;
      charm.position.set(-.407+.056*Math.cos(w),.397+.057*Math.sin(w),-.812);
      charm.rotation.set(.154+.058*Math.cos(w),w*.291,.097*Math.sin(w));
    }
    art.end();
  }
}
