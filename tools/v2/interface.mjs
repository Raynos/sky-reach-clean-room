// Title, gameplay HUD and menus at a disposable local origin.
// The menu survey grants items in memory. It never writes a story save.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
const [url,out,views='dpl',order='title,begin,play,items,bag,char,shop,quests,map,settings,bounty']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required');
const id='entry-'+process.pid;
const p=await connect(await browserUrlAsync(id)),notes=[],errors=[];
const init=await readFile(new URL('../media/init.js',import.meta.url),'utf8');
p.on(m=>{
 if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description);
 if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '));
});
await mkdir(out,{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const prep=()=>{
  __media.freeze();
  const g=__dbg.game;
  window.snapTick=async n=>{
    const e=g.engine,draw=e.render;
    const step=()=>{__media.frame+=2;g.frame(1/30)};
    e.render=dt=>{e.time+=dt};
    try{for(let i=1;i<n;i++)step()}finally{e.render=draw}
    step();
    return new Promise(ok=>__media.raf(()=>__media.raf(()=>ok(1))));
  };
  window.progress=()=>{
    const r=g.rpg;
    r.dev.setLevel(11);
    for(const item of ['board_swift','xbow_bellows','fan_heights','glaive_pruning','fan_paper','fan_storm','board_plank','hawk_gilded','pistol_pepperbox','tonic_major']){
      r.core.inventory.add(item,1,{required:true,silent:true,equip:['fan_heights','board_swift','xbow_bellows'].includes(item)});
    }
  };
  window.visit=async(place,chapter=0)=>{
    g.menus.close();
    const {rpg,zone,player}=g;
    g.holdCombat=true;
    for(let i=1;i<=chapter;i++)rpg.dev.completeQuest('mq'+String(i).padStart(2,'0'));
    if(chapter>0)rpg.core.unlock('board');
    const ground=zone.ways.place(place)?.pos??g.sites.pos(place);
    if(!ground)throw Error(place);
    player.resetRide(ground.clone().addScalar(.33),1.57);
    await snapTick(29);
  };
  window.discover=()=>{
    for(const i of g.world.islands)g.director.discovered.add(i.def.id);
  };
  window.measure=()=>{
    const issues=[];
    for(const el of document.querySelectorAll('#hud button, #hud .mapsplit.show .mn-acts .mbx, #hud .tt-btn, .tt-name, .tt-foot, .tt-kick, .tt-tag, .tt h2,.tt summary, .mn button, .mn [role=button]')){
      if(!el.offsetWidth||el.closest('#hud.portrait .mn-split:not(.show) .mn-detail'))continue;
      const r=el.getBoundingClientRect();
      if(el.matches('.mapsplit.show .mn-acts .mbx')) {
        for(const fraction of [.13,.5,.87]) {
          const top=document.elementFromPoint(r.left+r.width*fraction,r.top+r.height/2);
          if(!el.contains(top)) issues.push(['map action covered',el.innerText,top?.className,fraction]);
        }
      }
      const pane=el.closest('.mn-pane')?.getBoundingClientRect();
      const scrollable=pane && pane.top>=-.5 && pane.bottom<=innerHeight+.5;
      if(r.left<-.5||r.right>innerWidth+.5||(!scrollable&&(r.top<-.5||r.bottom>innerHeight+.5)))issues.push([el.className,el.textContent.slice(0,26)]);
    }
    const route=g.director.chartRoute?.();
    return {layout:g.hud.layout,pos:g.player.pos.toArray(),eye:g.engine.camera.position.toArray(),yaw:g.rig.yaw,
      menu:g.menus.cur,issues,jobs:g.director.questMarkers().map(m=>[m.npcId,m.kind,m.availableAt]),reach:{unread:g.rpg.reach.unread,muted:g.rpg.reach.muted,replies:g.rpg.reach.calls.map(c=>[c.id,c.reply,c.site,!!g.sites.get(c.site)])},mark:route?.label,crossings:route?.legs.map(l=>[l.id,l.kind,l.entry[1],l.exit[1]])};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
  for(const v of views){
    const [w,h,d]={p:[402,874,2],l:[874,402,2],d:[1440,900,1],s:[355,711,2],t:[1024,768,1],m:[667,375,2]}[v];
    await p.viewport(w,h,d);
    await p.send('Emulation.setTouchEmulationEnabled',{enabled:!['d','t'].includes(v),maxTouchPoints:5});
    await p.open(url.replace(/\/$/,'')+'/?media&nogov&tier='+(d===1?'desktop':'phone'));
    await p.eval('new Promise((ok,fail)=>{let i=0;const ready=()=>window.__dbg?.game?ok(1):++i>200?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
    await p.eval('('+prep+')()');
    for(const action of order.split(',')){
      let n=2,delay=30;
      if(action==='title'){n=41;delay=1600}
      else if(action==='hold'){
        await p.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x:w*.78,y:h*.34});
        await p.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:w*.29,y:h*.52});
        n=18;
      }
      else if(action==='let'){
        await p.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,x:w*.29,y:h*.52});
        n=44;
      }
      else if(action==='items'){await p.eval('progress()');continue}
      else if(['standing','bust','riding'].includes(action)){
        await p.eval('document.querySelector(".ft-tabs [data-pose='+action+']").click()');
        n=3;delay=244;
      }
      else if(action==='posts'){
        await p.eval(`(()=>{for (const id of ['merchant_balloon','mossback_song','ferry_saved','first_road']) __dbg.game.rpg.reach.post(id)})()`);
      }
      else if(['quiet','inbox'].includes(action)){
        const code=action==='quiet'?'KeyU':'KeyY';
        await p.send('Input.dispatchKeyEvent',{type:'keyDown',code,key:code[3].toLowerCase()});
        await p.eval('snapTick(1)');
        await p.send('Input.dispatchKeyEvent',{type:'keyUp',code,key:code[3].toLowerCase()});
        n=11;delay=350;
      }
      else if(action==='known'){await p.eval('discover()');continue}
      else if(action.startsWith('at-')){
        const [,id,chapter]=action.split('-');
        await p.eval('visit('+JSON.stringify(id)+','+Number(chapter||0)+')');continue;
      }
      else if(action.startsWith('near-')){
        const [,id,chapter,level,x,z]=action.split('-');
        await p.eval('('+((id,chapter,level,x,z)=>{
          const g=__dbg.game;
          g.menus.close();
          g.holdCombat=true;
          for(let i=1;i<=chapter;i++)g.rpg.dev.completeQuest('mq'+String(i).padStart(2,'0'));
          g.rpg.dev.setLevel(level);
          const site=g.sites.interactable(id).pos;
          const pos=site.clone();pos.x+=x;pos.z+=z;
          pos.y=g.physics.groundY(pos.x,pos.z,pos.y+3,8)+.03;
          const yaw=Math.atan2(site.x-pos.x,site.z-pos.z);
          g.player.resetRide(pos,yaw);
          g.rig.snapBehind(yaw,-.08);
        })+')('+JSON.stringify(id)+','+[chapter,level,x,z].map(k=>Number(k.replace('m','-'))).join(',')+')');
        n=16;
      }
      else if(action.startsWith('open-')){await p.eval('__dbg.game.menus.open("map")');delay=390}
      else if(action==='shrine'){
        await p.eval(`(()=>{
          const g=__dbg.game;
          g.rpg.unlockShrine("kitewick");
          g.menus.close();g.menus.open("map");
          const row=[...document.querySelectorAll('.shrow')].find(r=>r.textContent.includes('Kitewick'));
          if(!row)throw Error("No Kitewick shrine row");
          row.click();
        })()`);
        n=10;delay=473;
      }
      else if(action.startsWith('click-')){
        const [,key,suffix]=action.split('-');
        const button={rose:'.chart-rose',low:'.chip[data-id=low]',road:'.chip[data-id=road]',high:'.chip[data-id=high]',
          all:'.chip[data-id=all]',plus:'.map-zoom .plus',minus:'.map-zoom .minus',locate:'.map-zoom .locate',next:'.chart-key',
          first:'.course-leg',list:'.map-zoom .list',post:'.mbtn.reach-post',reply:'.answer',pass:'.answer + button',
          chart:'.on-chart',travel:'[data-channel=Journey]',combat:'[data-channel=Battle]',mute:'.reach-mute',calls:'[data-channel=Calls]',back:'.mn-back',shrine:'.shrow'}[key];
        if(!button)throw Error(action);
        await p.eval('document.querySelectorAll('+JSON.stringify(button)+')['+Number(suffix||0)+'].click()');
        // Allow the real menu requestAnimationFrame queue (zoom, pan,
        // filters and responsive redraws) to commit before freezing again.
        await p.eval('new Promise(ok=>{__media.post=()=>{__media.freeze();__media.post=null;ok(1)};__media.thaw()})');
        delay=400;
      }
      else if(action==='begin'||action==='release'){
        await p.eval("document.querySelector('.tt-btn.gold').click()");
        n=action==='begin'?30:1;delay=801;
      }
      else if(action==='play')n=140;
      else if(action==='clear')await p.eval('__dbg.game.menus.close()');
      else if(action==='step')await p.eval('__dbg.game.input.move.set(0,1)');
      else if(action.startsWith('@'))n=Number(action.slice(1));
      else{
        await p.eval('(()=>{const m=__dbg.game.menus;m.close();m.open('+JSON.stringify(action)+',"ilse")})()');
        n=9;delay=365;
      }
      await p.eval('snapTick('+n+')');
      await wait(delay);
      const stem=v+'-'+action,metrics=await p.eval('measure()');
      notes.push({stem,...metrics});
      await writeFile(join(out,stem+'.jpg'),await p.shot(w,h,1,95));
      if(errors.length)throw Error(errors.join('\n').slice(-1300));
      console.log(stem,metrics.layout,metrics.issues.length);
    }
    await writeFile(join(out,'entry.json'),JSON.stringify(notes,null,2));
  }
}finally{p.close();await closeSession(id)}
