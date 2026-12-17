/** Calls are made by local characters. A reply goes to the same
 * resident who can take a job at the dock. No network or text input. */
import type { Rpg } from '../game/rpg';
import type { ReachCall } from '../game/rpg/reach';
import { PLACE_NAMES } from '../world/names';
import { ITEMS } from '../game/data/items';
import { NPC_LOOKS } from '../world/npcs';
import { ICON } from './icons';
import './reach.css';

export const reachTabs=['Calls','Journey','Battle'] as const;
export type ReachTab=typeof reachTabs[number];
type LogTab=Exclude<ReachTab,'Calls'>;
type Entry={subject:string;line:string;from?:string;badge:string;};
const sites:Record<string,string>={
  kite_run_pennant:'Kite Run pennant',kitewick_ferry:'Kitewick ferry',kitewick_fanmaker:'Ilse’s bench',
  kitewick_dock:'Kitewick dock',mossback_listen:'Mossback’s shrine',
  merchant_bartleby_post:'Merchant balloon',starfall_road_mouth:'The Road Isles',
};
const copy=(tag:string,value:string)=>{
  const e=document.createElement(tag);e.textContent=value;return e;
};
function action(text:string,act:()=>void,cls='') {
  const b=document.createElement('button');
  b.type='button';b.textContent=text;b.className=cls;
  b.addEventListener('click',act);return b;
}
function likeness(id:string|undefined,glyph='talk'){
  const image=document.createElement('div');
  image.className='reach-seal';
  if(id&&NPC_LOOKS[id])image.dataset.artist=id;
  image.innerHTML=ICON[glyph]??ICON.talk;
  return image;
}

/** Bounded history for the current play session. Dialogue and quest
 * events are heard once, independent of how often a menu is opened. */
export class ReachHistory {
  private logs: Record<LogTab,Entry[]>={Journey:[],Battle:[]};
  private release:(()=>void)[]=[];
  constructor(private rpg:Rpg,private hasDestination:(call:ReachCall)=>boolean){
    const bus=rpg.core.bus;
    const add=(subject:string,line:string,badge='scroll',from?:string)=>this.log('Journey',{subject,line,badge,from});
    const fight=(subject:string,line:string,badge='fan')=>this.log('Battle',{subject,line,badge});
    this.release=[
      bus.on('rpgRestored',()=>{this.logs={Journey:[],Battle:[]}}),
      bus.on('zoneEntered',e=>{
        const name=PLACE_NAMES[e.id]?.name;
        if(name&&e.first)add('Discovered',name,'map');
      }),
      bus.on('questStarted',e=>add('New quest',e.title)),
      bus.on('questCompleted',e=>add('Quest complete',e.title,'mark')),
      bus.on('happeningStarted',e=>add(e.title,e.description,'bell')),
      bus.on('dialogChanged',({view:v})=>{
        if(v?.lines.length)add(v.speaker,v.lines.join(' '),'talk',v.npcId);
      }),
      bus.on('levelUp',e=>add('Level '+e.level,'Maximum health increased to '+e.maxHp+'.','heart')),
      bus.on('itemAdded',e=>{
        const d=ITEMS[e.itemId];
        if(d)add('Received',d.name+(e.count>1?' × '+e.count:''),'bag');
      }),
      bus.on('enemyHit',e=>{
        if(e.fromPlayer&&e.amount>0)fight(e.enemy.name,(e.crit?'Critical hit · ':'Hit · ')+Math.round(e.amount)+' damage');
      }),
      bus.on('enemyKilled',e=>{
        if(e.byPlayer)fight(e.enemy.name,e.knockedOff?'Sent over the edge':'Defeated','mark');
      }),
      bus.on('playerDamaged',e=>fight('Warden','Lost '+Math.round(e.amount)+' health · '+Math.ceil(e.hp)+' left','heart')),
      bus.on('playerHealed',e=>{if(e.amount>=3)fight('Warden','Recovered '+Math.round(e.amount)+' health','heart')}),
      bus.on('playerDied',e=>fight('Fell in battle',e.marksLost?'Lost '+e.marksLost+' marks':'No marks lost','shrine')),
      bus.on('shrineUnlocked',e=>add('Shrine attuned',PLACE_NAMES[e.id]?.name??'Wind shrine','shrine')),
    ];
  }
  dispose(){for(const off of this.release)off();this.release=[]}
  private log(tab:LogTab,e:Entry){
    const lines=this.logs[tab];
    if(tab==='Journey'&&lines[0]?.subject===e.subject&&lines[0]?.line===e.line)return;
    lines.unshift(e);if(lines.length>96)lines.pop();
  }
  private call(call:ReachCall,rebuild:()=>void,show:(call:ReachCall)=>void,follow:(call:ReachCall)=>void){
    const live=this.rpg.reach;
    const line=document.createElement('article');
    line.className='reach-call'+(call.active?'':' expired');
    line.append(likeness(call.npc));
    const body=document.createElement('div');body.className='reach-body';
    line.append(body);
    const head=document.createElement('div');head.className='reach-from';
    const time=live.secondsLeft(call.id);
    const when=call.active?Math.floor(time/60)+':'+String(time%60).padStart(2,'0')+' left':'Ended';
    head.append(copy('h3',call.name),copy('small',when));body.append(head);
    const where=sites[call.site]??PLACE_NAMES[call.site]?.name;
    if(where)body.append(copy('em',where));
    body.append(copy('p',call.text));
    const row=document.createElement('div');row.className='reach-answers';
    if(call.active&&!call.reply){
      row.append(
        action('I’ll meet you there',()=>{live.reply(call.id,'meet');rebuild()},'answer'),
        action('Go ahead',()=>{live.reply(call.id,'go_ahead');rebuild()}),
      );
    }else if(call.reply){
      const quote=copy('span',call.reply==='meet'?'You · I’ll meet you there':'You · Go ahead');
      row.append(quote);
    }
    if(call.active&&this.hasDestination(call)){
      if(call.reply){
        const following=live.following?.id===call.id;
        row.append(action(following?'Stop following':'Follow call',()=>follow(call),following?'':'answer'));
      }
      row.append(action('Show on map',()=>show(call),'on-chart'));
    }
    if(row.childElementCount)body.append(row);
    return line;
  }
  pane(tab:ReachTab,rebuild:()=>void,show:(c:ReachCall)=>void,follow:(c:ReachCall)=>void) {
    const live=this.rpg.reach;
    const root=document.createElement('div');root.className='reach-log mn-pane';
    root.dataset.scroll='dispatch';
    const ribbon=document.createElement('div');
    ribbon.className='reach-ribbon';
    const text=tab==='Calls'?'Local characters':tab==='Journey'?'Travel, finds and conversations':'Combat report';
    ribbon.append(copy('b',text));
    if(tab==='Calls'){
      const mute=action(live.muted?'Unmute calls':'Mute calls',()=>{live.setMuted(!live.muted);rebuild()},'reach-mute');
      mute.setAttribute('aria-pressed',String(live.muted));
      ribbon.append(mute);
    }else ribbon.append(copy('span','This session'));
    root.append(ribbon);
    if(tab==='Calls'){
      if(live.unread)live.markRead();
      const calls=[...live.calls].sort((a,b)=>Number(b.active)-Number(a.active));
      for(const call of calls)root.append(this.call(call,rebuild,show,follow));
    }else{
      for(const item of this.logs[tab]){
        const line=document.createElement('article');
        line.className='reach-record';
        const body=document.createElement('div');
        body.append(copy('h3',item.subject),copy('p',item.line));
        line.append(likeness(item.from,item.badge),body);root.append(line);
      }
    }
    if(root.childElementCount===1){
      const empty=document.createElement('div');empty.className='reach-idle';
      if(tab==='Calls'){
        const faces=document.createElement('div');
        for(const npc of ['ilse','corwin','brisa','bartleby','suli'])faces.append(likeness(npc));
        empty.append(faces,copy('h3','No calls yet'),
          copy('p','Listen for Brisa when Tam fits your board. You can arrange a meeting here or tell the rider to go ahead.'));
      }else{
        empty.append(likeness(undefined,tab==='Battle'?'fan':'scroll'),copy('h3',tab==='Battle'?'All quiet':'A fresh page'),
          copy('p',tab==='Battle'?'Hits, knockouts and healing will appear here.':'The first conversation or discovery will appear here.'));
      }
      root.append(empty);
    }
    return root;
  }
}
