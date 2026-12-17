// Play the workshop through its own controls. Supply a disposable local
// origin. Optional fit-ITEM steps give a level 12 fixture that item at
// the dock. gate-M-D puts a stationary rider D metres inland of bridge
// mouth M (0–5). Movement, aiming and firing still use game inputs.
// Start with "title" to use normal story UI, then "enter" to
// press Begin. enter, read, farewell and menu tabs all use CDP.
// Set SKY_AUDIO=1 to render and include the game's stereo audio in each film.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import {join} from 'node:path';
import {takeAudioInit,writeTakeAudio} from './takeAudio.mjs';
const [url,out,views='dp',actions='launch,sail,@120,outside,@270,outside,pilot,sail,+W,@90,-W,@155,orchard,@55,+W,@90,-W,@30,deep-carve,+W,@90,-W,light,plum,next,next,millstone,+W,@80,-W,@60,world'] = process.argv.slice(2);
if (!out || !['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname))throw Error('Use local origin');
fs.mkdirSync(out,{recursive:true});
const id='sky-take-'+process.pid, p=await connect(await browserUrlAsync(id));
const errors=[], rows=[];
const withAudio=process.env.SKY_AUDIO==='1';
const framesFor=act=>{
 if(act.startsWith('look:'))return Number(act.split(':')[3]);
 if(act.startsWith('@'))return Number(act.slice(1));
 if(act.startsWith('+')||act.startsWith('-')||act==='rec'||act==='cut')return 0;
 if(act.startsWith('^')||act.startsWith('~')||['hit','evade','use'].includes(act))return 1;
 return act==='outside'?33:3;
};
const commands=actions.split(',');
const story=commands[0]==='title';
if(story && commands.some(a=>/^(fit|gate)-/.test(a)))throw Error('Keep fixtures out of the story film');
p.on(m=>{if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description||'exception');if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '))});
const src=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
try {
 const audioInit=withAudio?takeAudioInit(commands.reduce((n,act)=>n+framesFor(act),0)):'';
 await p.initScript('window.__MEDIA_OPTS={touch:false,virtualNow:true,fresh:false};\n'+src+'\n'+audioInit);
 for(const view of views) {
  const [w,h,dpr]={p:[402,874,2],l:[874,402,2],d:[1440,900,1]}[view];
  await p.viewport(w,h,dpr);
  await p.send('Emulation.setTouchEmulationEnabled',{enabled:view!=='d',maxTouchPoints:5});
  await p.open(url.replace(/\/$/,'')+'/?media&'+(story?'':'studio=launch&')+'nogov&tier='+(view==='d'?'desktop':'phone'));
  await p.eval('new Promise((ok,fail)=>{let i=0; const ready=()=>window.__dbg?.game?.zone?.kitewick?ok(1):++i>100?fail(new Error(document.body.innerText)):setTimeout(ready,80);ready()})');
  await p.eval(`(()=>{
   __media.freeze();
   const g=__dbg.game;
   const starts=new WeakMap();
   if(${story}){
     __media.manual=true;
     if(__media.t0===null)__media.t0=performance.now();
   }
   const animateUi=()=>{
     __media.stepTimers();
     for(const a of document.getAnimations()){
       if(!starts.has(a)){
         starts.set(a,__media.frame);
         a.pause();
       }
       a.currentTime=(__media.frame-starts.get(a))*1000/60;
     }
   };
   window.stepGame=async n=>{
     const eng=g.engine, rend=eng.render;
     const tick=()=>{__media.frame+=2;g.frame(1/30);if(__media.manual)animateUi()};
     eng.render=dt=>{eng.time+=dt};
     try{for(let i=1;i<n;i++){tick();if(window.__takeAudio)await __takeAudio.advance()}} finally{eng.render=rend}
     tick();
     if(window.__takeAudio)await __takeAudio.advance();
     return new Promise(ok=>__media.raf(()=>__media.raf(()=>ok(1))));
   };
   window.readTake=()=>({ ...__dbg.stats(),
     eye:g.engine.camera.position.toArray(), cine:g.rig.cine, title:g.titleCam,
     speaking:g.rpg.dialog.current?.npcId, prompt:g.director.prompt?.id,
     dialog:document.querySelector('.dialog:not(.hidden)')?.innerText,
     objective:g.rpg.trackedActivity?.id,step:g.rpg.trackedActivity?.stepIndex,
     mill:(()=>{const {carrier,...state}=g.zone.windRoads.millstone.state;
       const pose=g.reachTravel.pose('dell');
       return {...state,parked:g.player.boardHold,receipts:[g.rpg.flag('millstone:outbound:freight:signed'),g.rpg.flag('millstone:return:post:signed')],cheer:g.zone.npcs.get('dell')?.cheer,dell:pose&&[pose.motion,pose.canTalk,...pose.pos.toArray()], ride:carrier&&[carrier.serial,carrier.kind,carrier.progress,...carrier.pos.toArray()]};
     })(),
     town:g.zone.kitewick.node.position.toArray().map(v=>+v.toFixed(1)),ram:g.rpg.flag('starter_ram'),danger:[...document.querySelectorAll('.danger-wing:not([hidden])')].map(x=>[x.className,x.style.transform]),enemy:g.combat.enemies.filter(e=>(e.spawnId==='studio_goatfell'||e.spawnId==='westgate_duel')&&e.state!=='dead').map(e=>({state:e.state,atk:e.attackId,k:e.stateTime,dur:e.stateDur,xyz:e.pos.toArray(),alive:e.alive,hp:e.hp,rest:e.fx.shoulderRest,apple:[e.fx.appleX,e.fx.appleY,e.fx.appleZ]})),health:g.rpg.hp,held:g.holdCombat,takeTime:g.time,actions:document.querySelector('.st-help')?.textContent,broken:g.rpg.flag('butterhorn_fence_broken'), url:location.search, scheme:g.input.scheme, layout:g.hud.layout, deck:g.player.platform?.id, j:g.zone.kitewick.state, road:g.zone.windRoads.active?.progress, done:!!g.zone.windRoads.get('millstone'), flow:g.player.inFlow, hud:document.querySelector('.st-head')?.innerText, saves:Object.keys(localStorage), overflow:document.documentElement.scrollWidth-innerWidth });
  })()`);
  let i=0,capture=false,frame=0;
  const feed=join(out,view+'-film');
  const audioClips=[];
  const record=async n=>{
   if(withAudio&&n>0)audioClips.push({start:await p.eval('__takeAudio.frame'),frames:n});
   for(let f=0;f<n;f++) {
    await p.eval('stepGame(1)');
    fs.writeFileSync(join(feed,String(frame++).padStart(4,'0')+'.jpg'),await p.shot(w,h,1,94));
   }
  };
  // CDP releases the whole touch sequence together. Keep the stick
  // down when a second finger jumps and a third calls the board.
  const fingers=new Map(),directions=new Set();
  const contact=async(type,id,x,y)=>{
    if(type==='touchEnd')fingers.clear();
    else fingers.set(id,{x,y,id});
    await p.send('Input.dispatchTouchEvent',{type,touchPoints:[...fingers.values()]});
  };
  let cursorX=w/2,cursorY=h/2;
  for(const act of commands){
   const code=act.slice(1);
   if(act==='rec'){fs.mkdirSync(feed,{recursive:true});capture=true;continue}
   if(act==='cut'){capture=false;continue}
   if(act==='grab'){
    if(view!=='d')throw Error('Pointer lock requires a mouse');
    for(const type of ['mouseMoved','mousePressed','mouseReleased']){
      await p.send('Input.dispatchMouseEvent',{type,x:cursorX,y:cursorY,...(type==='mouseMoved'?{}:{button:'left',clickCount:1})});
    }
    await new Promise(ok=>setTimeout(ok,335));
    if(!await p.eval('!!document.pointerLockElement'))throw Error('Could not lock mouse on game');
    if(capture)await record(framesFor(act));else await p.eval('stepGame('+framesFor(act)+')');
    continue;
   }
   if(act.startsWith('look:')){
    const [,dx,dy,n]=act.split(':').map(Number);
    const fromX=cursorX,fromY=cursorY;
    for(let j=1;j<=n;j++){
      const f=.5-.5*Math.cos(Math.PI*j/n);
      cursorX=fromX+Math.round(dx*f);
      cursorY=fromY+Math.round(dy*f);
      await p.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:cursorX,y:cursorY,button:'none'});
      if(capture)await record(1);else await p.eval('stepGame(1)');
    }
    continue;
   }
   if(['hit','evade','use'].includes(act)){
    const what={hit:'attack',evade:'dodge',use:'interact'}[act];
    if(view==='d'&&act==='hit'){
     for(const type of ['keyDown','keyUp'])await p.send('Input.dispatchKeyEvent',{type,key:'k',code:'KeyK'});
    }else if(view==='d'){
     for(const type of ['keyDown','keyUp'])await p.send('Input.dispatchKeyEvent',{type,key:act==='evade'?'Shift':'f',code:act==='evade'?'ShiftLeft':'KeyF'});
    }else{
     const xy=await p.eval(`(()=>{const n=document.querySelector('.actions .b-${what}')||document.querySelector('.prompt');if(!n||!n.offsetWidth)return null;const r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
     if(!xy)throw Error('No '+what+' button');
     await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...xy,id:3}]});
     await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    if(capture)await record(1);else await p.eval('stepGame(1)');
    continue;
   }
   if(act.startsWith('^')||act.startsWith('~')){
    if(view==='d')throw Error('A swipe requires a touch layout');
    const yaw=act[0]==='~';
    const swipe=(type,j)=>p.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(w*(yaw?(Number(code)<0?.92:.52):.72)+(yaw?Number(code)*j/5:0)),y:Math.round(h*.37+(yaw?0:Number(code)*j/5)),id:2}]});
    await swipe('touchStart',0);
    for(let k=1;k<=5;k++) await swipe('touchMove',k);
    await swipe('touchEnd',5);
    if(capture)await record(1);else await p.eval('stepGame(1)');
    continue;
   }
   if(act.startsWith('+')||act.startsWith('-')){
    const key=code.length===1?'Key'+code:code;
    const ranged={KeyK:'attack',KeyQ:'skill',KeyX:'swap'}[key];
    if(view!=='d'&&ranged){
      if(act[0]==='+'){
        const xy=await p.eval(`(()=>{const n=document.querySelector('.actions .b-${ranged}');if(!n||!n.offsetWidth)return null;const r=n.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.5}})()`);
        if(!xy)throw Error('No '+ranged+' button');
        await contact('touchStart',key==='KeyK'?4:5,xy.x,xy.y);
      }else if(fingers.size)await contact('touchEnd');
    }
    else if(view==='d'||!['KeyW','KeyS','KeyA','KeyD','KeyR','Space'].includes(key)) await p.send('Input.dispatchKeyEvent',{type:act[0]==='+'?'keyDown':'keyUp',key:code.toLowerCase(),code:key});
    else if(key==='KeyR'||key==='Space'){
      const action=key==='Space'?'jump':'board';
      const xy=await p.eval(`(()=>{const n=document.querySelector('.actions .b-${action}');if(!n||!n.offsetWidth)return null;const r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
      if(!xy)throw Error('No '+action+' button');
      if(act[0]==='+')await contact('touchStart',key==='Space'?2:3,xy.x,xy.y);
      else if(!fingers.has(1))await contact('touchEnd');
    }else {
      const touch=(type,x,y)=>contact(type,1,x,y);
      if(act[0]==='+')directions.add(key);else directions.delete(key);
      if(directions.size){
       if(!fingers.has(1))await touch('touchStart',92,h-123);
       const x=Number(directions.has('KeyD'))-Number(directions.has('KeyA'));
       const y=Number(directions.has('KeyS'))-Number(directions.has('KeyW'));
       const r=x&&y?55:x?74:78;
       await touch('touchMove',92+x*r,h-123+y*r);
      }else if(fingers.has(1))await touch('touchEnd');
    }
    continue;
   }
   const frames=framesFor(act);
   if(act[0]!=='@'){
    const mouse=async(sel)=>{
     const xy=await p.eval(`(()=>{const n=[...document.querySelectorAll('${sel}')].find(el=>el.offsetWidth>0);if(!n)return null;const r=n.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
     if(!xy)throw Error('Missing '+sel);
     if(view==='d') for(const type of ['mousePressed','mouseReleased'])await p.send('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...xy});
     else {
      await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...xy,id:2}]});
      await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     }
    };
    if(/^gate-[0-5]-\d+$/.test(act))await p.eval(`(()=>{
      const g=__dbg.game,n=${Number(act.split('-')[1])},distance=${Number(act.split('-')[2])};
      const route=g.zone.ways.ways.filter(w=>w.kind==='glow')[Math.floor(n/2)];
      const end=n%2?route.to:route.from;
      const target=route.path.at(n%2?-2:1);
      const along=target.clone().sub(end.pos).setY(0).normalize();
      const p=end.pos.clone().addScaledVector(along,-distance);
      const yaw=Math.atan2(along.x,along.z);
      p.y=(g.zone.isl(end.place).topY(p.x,p.z)??p.y)+.096;
      g.rpg.core.unlock('board');
      if(!g.rpg.core.inventory.owned('board_plank'))g.rpg.core.inventory.add('board_plank',1,{required:true,silent:true,equip:true});
      g.player.resetRide(p,yaw);
      g.player.toggleBoard();
      g.player.boardHold=true;
      g.rig.snapBehind(yaw,-.208);
    })()`);
    else if(/^fit-\w+$/.test(act))await p.eval(`(()=>{
      const g=__dbg.game,id='${act.slice(4)}';
      g.rpg.dev.setLevel(12);g.rpg.dev.give(id);g.rpg.equip(id);
      const at=g.sites.pos('kitewick_dock').clone();
      at.y=(g.physics.groundY(at.x,at.z,at.y+2,4)??at.y)+.055;
      g.player.resetRide(at,.42);g.rig.snapBehind(.42,0);
    })()`);
    else if(/^take:[a-z][a-z0-9-]*$/.test(act))await mouse('[data-take="'+act.slice(5)+'"]');
    else if(act==='title'&&story){/* stay at the live title */}
    else if(act==='card'&&story){
      // Leave the moving silk and original lettering in place. A film has
      // no live controls, so take the buttons and hints off its end card.
      await p.eval(`(()=>{
        const root=document.querySelector('.tt.wind-title');
        if(!root)throw Error('Record the end card from the title');
        const style=document.createElement('style');
        style.textContent='#hud .tt.wind-title :is(.tt-bottom,.tt-kite,.tt-foot){display:none}';
        root.append(style);
      })()`);
    }
    else if(act==='enter'&&story)await mouse('.tt-btn.gold');
    else if(act==='read')await mouse('.dialog:not(.hidden) p');
    else if(act==='farewell')await mouse('.dialog:not(.hidden) .choice.k-bye');
    else if(await p.eval('!!document.querySelector(\'[data-scene="'+act+'"]\')')){
      await mouse('[data-do=nav]');await mouse('[data-scene='+act+']');
    }else await mouse('[data-do="'+act+'"],[data-take="'+act+'"]');
   }
   if(capture)await record(frames);else await p.eval('stepGame('+frames+')');
   const row=await p.eval('readTake()');
   if(errors.length)throw Error(errors.join('; ').slice(-800));
   const stem=view+'-'+String(i++).padStart(2,'0')+'-'+act;
   rows.push({stem,...row});
   console.log(stem,row.mode,row.pos,row.deck,row.flow,row.j.phase,row.j.leading,row.road?.toFixed(2),row.done||'');
   fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(w,h,1/dpr,92));
   fs.writeFileSync(join(out,'takes.json'),JSON.stringify(rows,null,2)+'\n');
  }
  if(frame){
   const wav=feed+'.wav';
   if(withAudio)await writeTakeAudio(p,wav,audioClips);
   const sound=withAudio?['-i',wav,'-c:a','aac','-b:a','192k']:['-an'];
   execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','30','-i',feed+'/%04d.jpg',...sound,'-frames:v',String(frame),'-pix_fmt','yuv420p','-vcodec','libx264','-preset','fast','-crf','21','-movflags','+faststart',feed+'.mp4']);
  }
 }
} catch(err){ console.log(errors.join('\n').slice(-750));throw err } finally {p.close();await closeSession(id)}
