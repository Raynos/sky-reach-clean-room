import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {browserUrlAsync,closeSession,connect} from '../../media/cdp.mjs';

// See docs/look/release/PERFORMANCE.md. Use a new run folder for each revision.
const [layout, only='all', port='4173', revision='local', directory='perf-out']=process.argv.slice(2);
assert(['desktop','portrait','landscape'].includes(layout),'Choose desktop, portrait or landscape');
assert(['all','motion','market','launch','fight','gear','street','inn'].includes(only),'Unknown scene');
assert(/^\d+$/.test(port)&&/^[a-zA-Z0-9_-]+$/.test(revision),'Use a port number and a short build name');
const touch=layout!=='desktop';
const [w,h,dpr]=layout==='portrait'?[402,874,2]:layout==='landscape'?[874,402,2]:[1440,900,1];
const [stickX,stickY]=layout==='landscape'?[120,h-104]:[92,h-128];
const root=resolve(directory);
const session='sky-live-perf-'+layout+'-'+revision+'-'+only;
const out=join(root,'stages-'+revision+'-'+layout);
mkdirSync(out,{recursive:true});
const probe=readFileSync(new URL('./probe.js',import.meta.url),'utf8');
const browser=await browserUrlAsync(session);
const page=await connect(browser);
let diagnostics=[];
page.on(({method,params}) => {
  if(method==='Runtime.exceptionThrown') diagnostics.push({level:'exception',text:params.exceptionDetails.exception?.description ?? params.exceptionDetails.text});
  if(method==='Runtime.consoleAPICalled' && ['warning','error'].includes(params.type)) diagnostics.push({level:params.type,text:params.args.map(a=>a.value ?? a.description).join(' ')});
  if(method==='Network.responseReceived' && params.response.status>=400) diagnostics.push({level:'network',text:String(params.response.status),url:params.response.url});
  if(method==='Log.entryAdded' && ['warning','error'].includes(params.entry.level)) diagnostics.push({level:params.entry.level,text:params.entry.text,url:params.entry.url});
});
await page.send('Log.enable');
await page.send('Network.enable');
const event = (tag,data) => page.eval('__livePerf.event('+JSON.stringify(tag)+','+(data===undefined?'undefined':JSON.stringify(data))+')');
const sendTouch=(type,touchPoints)=>page.send('Input.dispatchTouchEvent',{type,touchPoints});
const fingers=new Map();
const sendFingers=(type)=>sendTouch(type,[...fingers.values()]);
let since=performance.now();
let captureHeap=[];
let captureId;
const keyName = c => c.startsWith('Key')?c.slice(3).toLowerCase():c==='Space'?' ':c==='ShiftLeft'?'Shift':c;
const key=(type,code)=>page.send('Input.dispatchKeyEvent',{type,code,key:keyName(code)});
const pointIn=(sel)=>page.eval(`(() => { const e=Array.from(document.querySelectorAll(${JSON.stringify(sel)})).find(e=>e.offsetWidth&&e.offsetHeight); if(!e)return null; const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
async function button(sel,code,ms=80) {
  if(!touch&&code) {
    await key('keyDown',code);try{await wait(ms);}finally{await key('keyUp',code);}
    return true;
  }
  const xy=await pointIn(sel);
  if(!xy)return false;
  if(touch) {
    fingers.set(2,{...xy,id:2}); await sendFingers('touchStart');
    try{await wait(ms);}finally{fingers.delete(2);await sendFingers('touchEnd');}
  } else {
    const opts={...xy,button:'left',clickCount:1};
    await page.send('Input.dispatchMouseEvent',{...opts,type:'mousePressed'});
    try{await wait(ms);} finally{await page.send('Input.dispatchMouseEvent',{...opts,type:'mouseReleased'});}
  }
  return true;
}
async function move(active) {
  if(!touch){await key(active?'keyDown':'keyUp','KeyW');return;}
  if(active){
    fingers.set(1,{x:stickX,y:stickY,id:1});
    await sendFingers('touchStart');
    for(let i=1;i<=4;i++){
      fingers.set(1,{x:stickX,y:stickY-i*15,id:1});
      await sendFingers('touchMove'); await wait(16);
    }
  } else{
    fingers.delete(1);await sendFingers('touchEnd');
  }
}
async function poll(expr, max=15000){
  const t=performance.now();
  while(performance.now()-t<max){
    const result=await page.eval(expr);
    if(result)return result;
    await wait(100);
  }
  return null;
}
const gameState=`(() => { const g=__dbg.game, p=g.player, town=g.zone.kitewick;
  const local=town.node.worldToLocal(p.pos.clone()).toArray();
  return {pos:p.pos.toArray(),local,mode:p.mode,on:p.platform?.id??'',phase:town.state.phase,
     boat:town.node.position.toArray(),lead:town.state.leading,progress:town.state.progress,hp:g.rpg.hp,boss:g.director.boss?.hp,
     hud:g.hud.root.getBoundingClientRect().width, layout:g.hud.layout,visible:!document.hidden,
     tracker:document.querySelector('.tracker')?.innerText, vitals:!!document.querySelector('.vitals')?.offsetWidth,
     mover:[...g.reachTravel.residents].filter(([_, r])=>r.pose.motion!=='idle').map(([id,r])=>[id,r.pose.motion]),
     calls:g.engine.renderer.info.render.calls, geos:g.engine.renderer.info.memory.geometries, stack:g.worldStamp};
})()`;
async function note(tag){
  const st=await page.eval(gameState); await event(tag,st); console.log(tag,JSON.stringify(st)); return st;
}
async function setup(query){
  captureHeap=[];
  diagnostics=[];
  await page.open('http://127.0.0.1:'+port+'/'+query);
  assert(await poll('!!window.__dbg?.game',25000),'game ready');
  since=performance.now();
  captureId=setInterval(async()=>{
    const heap=await page.send('Runtime.getHeapUsage').catch(()=>({}));
    captureHeap.push({elapsed:performance.now()-since,...heap});
  },2000);
  assert.equal((await page.eval(gameState)).layout,touch?layout:'desk');
}
async function timingStart(){
  await page.eval(`(() => {
    const g=__dbg.game;
    const options=[
      [g.physics,'step','physics'],[g.player,'update','player'],[g.rpg,'weapon','weaponView'],
      [g.combat,'update','combat'],[g.director,'update','director'],[g.zone,'update','zone'],
      [g.reachTravel,'update','residents'],[g.zone.npcs,'update','npcViews'],[g.enemyViews,'update','foeViews'],
      [g.zone.kitewick,'update','town'],[g.hud,'update','hud'],[g.fx,'update','fx'],
    ];
    if(${only==='launch'}) {
      for(const method of ['refreshWaypoint','routeWaypoint','refreshGates','updateZones','updateInteract','updateAutosave']) options.push([g.director,method,method]);
      for(const method of ['routeFromAir','search','legsFrom','edgeToward','targetPlaces']) options.push([g.zone.ways,method,method]);
    }
    const rows=window.__livePerfTotals={};
    for(const [o,method,label] of options){
      const original=o[method], stats=rows[label]=[0,0,0];
      o[method]=function(...args){const t=performance.now();try{return original.apply(this,args);}
        finally{const length=performance.now()-t;stats[0]++;stats[1]+=length;
          if(length>stats[2]){stats[2]=length;stats[3]=t;}}};
    }
    const platform=g.zone.kitewick.platform;
    const original=platform.sync;
    const stats=rows.platform=[0,0,0];
    platform.sync=function(...args){const t=performance.now();try{return original.apply(this,args);}
      finally{const length=performance.now()-t;stats[0]++;stats[1]+=length;stats[2]=Math.max(length,stats[2]);}};
  })()`);
}
async function save(name){
  clearInterval(captureId);
  const meta=await page.eval('__livePerf.summary()');
  const frames=[];
  for(let i=0;i<meta.count;i+=1000) frames.push(...await page.eval('__livePerf.frames('+i+','+(i+1000)+')'));
  const totals=await page.eval('window.__livePerfTotals??null');
  writeFileSync(join(out,name+'.json'),JSON.stringify({meta,frames,heap:captureHeap,totals,diagnostics}));
}
async function launch(){
  await setup('?media&fresh');
  await page.eval(`(() => {
    const g=__dbg.game,{rpg,player,sites,rig}=g;
    rpg.core.state.quests.active=[];rpg.core.state.quests.completed=['mq01','mq02','mq03','mq04','mq05','mq06','mq07'];
    rpg.core.state.quests.tracked=null;
    rpg.dev.setLevel(9);rpg.quests.checkAutoStart();
    rpg.dev.completeStep('mq08');rpg.dev.completeStep('mq08');rpg.quests.track('mq08');
    for(const item of ['fan_gale','xbow_bellows','board_plank'])rpg.core.inventory.add(item,1,{required:true,equip:true,silent:true});
    rpg.core.unlock('board');rpg.core.unlock('gust');rpg.core.unlock('threaded_line');
    const at=sites.interactable('kitewick_helm').pos.clone();at.x+=0.3;at.z-=0.24;
    at.y=(g.physics.groundY(at.x,at.z,at.y+1.5,3)??at.y)+.055;
    player.resetRide(at,1.465);rig.snapBehind(1.465,-.12);
  })()`);
  await note('moored-start');
  await page.eval('__livePerf.startGpu(17)');
  await wait(8000);
  await note('launch-start');
  await timingStart();
  assert(await poll(`__dbg.game.director.prompt?.id==='kitewick_helm'`,5000),'ordinary bridle prompt');
  assert(await button('.prompt:not(.hidden)','KeyF'));
  assert(await poll(`__dbg.game.zone.kitewick.state.phase==='unfurling'`),'actual bridle control');
  await move(true);
  try {
    const atPier=await poll(`(() => { const g=__dbg.game,p=g.player,town=g.zone.kitewick;
      return town.node.worldToLocal(p.pos.clone()).x>16.3; })()`,5400);
    if(atPier){
      await button('.actions .b-jump','Space',72);
      await wait(170);
      await button('.actions .b-board','KeyR',72);
      await wait(960);
    }
  }finally{await move(false);}
  await note('after-pier');
  await wait(6500);
  await note('launch-mid');
  await wait(12000);
  await note('launch-end');
  await save('launch');
  writeFileSync(join(out,'launch.jpg'),await page.shot(w,h,0.6,85));
}
async function fight(){
  await setup('?media&fresh');
  await page.eval(`(() => {
    const g=__dbg.game,{combat,director,player,rpg,sites,rig}=g;
    const prev=rpg.core.state.quests;
    prev.active=[];prev.completed=['mq01','mq02','mq03','mq04','mq05','mq06','mq07','mq08','mq09'];prev.tracked=null;
    rpg.dev.setLevel(12);rpg.quests.checkAutoStart();rpg.dev.completeStep('mq10');rpg.dev.completeStep('mq10');rpg.quests.track('mq10');
    rpg.unlockShrine('storm_crown');
    for(const item of ['fan_gale','xbow_bellows','board_plank'])rpg.core.inventory.add(item,1,{required:true,equip:true,silent:true});
    rpg.core.inventory.add('tonic_major',2,{silent:true});rpg.core.unlock('board');rpg.core.unlock('gust');
    rpg.core.setFlag('crown_phase',3);rpg.core.setFlag('crown_locks',7);rpg.core.setFlag('zephra_freed');rpg.flagEvent('zephra_lock',3);
    combat.setCrownCheckpoint(rpg.crownCheckpoint);
    const center=sites.pos('storm_crown_arena'),at=center.clone();at.x-=10.6;at.z+=8.4;
    at.y=(g.physics.groundY(at.x,at.z,center.y+4,11)??center.y)+.05;
    const yaw=Math.atan2(center.x-at.x,center.z-at.z);
    player.resetRide(at,yaw);rig.snapBehind(yaw,-.12);
    g.holdCombat=true;director.update(1/60);
    for(let i=0;i<100;i++){
      combat.update(1/60);
      if(combat.enemies.some(e=>e.alive&&e.spawnId==='storm_crown'&&e.fx.phase===3))break;
    }
  })()`);
  await note('crown-ready');
  await page.eval('__livePerf.startGpu(17)');
  await wait(3000);
  await timingStart();
  await note('fight-start');
  await page.eval('__dbg.game.holdCombat=false');
  assert(await poll(`__dbg.game.director.boss?.fx.phase===3`),'actual Crown act');
  await button('.actions .b-dodge','ShiftLeft');
  await move(true); await wait(650); await move(false);
  for(let i=0;i<12;i++){
    if([2,5,8,10].includes(i))await button('.actions .b-dodge','ShiftLeft');
    if([3,7].includes(i))await button('.actions .b-swap','KeyX');
    await button('.actions .b-attack','KeyK',i>=3&&i<7?800:90);
    if(i%3===0)await button('.actions .b-skill','KeyQ');
    await wait(890);
  }
  await note('fight-mid');
  await wait(5500);
  await note('fight-end');
  await save('fight');
  writeFileSync(join(out,'fight.jpg'),await page.shot(w,h,0.6,85));
}
async function gear(){
  await setup('?media&fresh');
  await note('gear-before');
  await page.send('HeapProfiler.enable');
  await page.send('HeapProfiler.collectGarbage');
  console.log('heapBefore',JSON.stringify(await page.send('Runtime.getHeapUsage')));
  const list=['fan_reed','fan_gale','fan_hornrib','xbow_bellows','hawk_silkwing','pistol_spark'];
  await page.eval(`(() => {const g=__dbg.game; g.rpg.dev.setLevel(12);
    for(const id of ${JSON.stringify(list)})g.rpg.dev.give(id);
  })()`);
  await button('.actions .b-swap','KeyX');
  if(!(await page.eval('__dbg.game.player.firstPerson'))){
    await page.eval('__dbg.game.player.swapWeapon()');
  }
  await wait(1000);
  const startState=await note('gear-visible-start');
  await page.send('HeapProfiler.collectGarbage');
  const activeBefore = await page.send('Runtime.getHeapUsage');
  await page.eval(`(() => {
    const gl=__dbg.game.engine.renderer.getContext();
    const counts=window.__perfBuffers={};
    for(const method of ['createBuffer','deleteBuffer','createVertexArray','deleteVertexArray']){
      const original=gl[method];counts[method]=0;
      gl[method]=function(...args){counts[method]++;return original.apply(this,args);};
    }
  })()`);
  for(let i=0;i<24;i++){
    await page.eval(`(() => {const g=__dbg.game,at=${i%3},ids=${JSON.stringify(list)};
      const first=g.rpg.equipped.melee?.itemId===ids[at]?{ok:true}:g.rpg.equip(ids[at]);
      const second=g.rpg.equipped.ranged?.itemId===ids[at+3]?{ok:true}:g.rpg.equip(ids[at+3]);
      if(!first.ok||!second.ok)throw Error(JSON.stringify([first,second]));
    })()`);
    await wait(175);
  }
  await wait(1250);
  const end=await note('gear-visible-end');
  await page.send('HeapProfiler.collectGarbage');
  console.log('gearResult',JSON.stringify({geometry:[startState.geos,end.geos],heapBefore:activeBefore,heapAfter:await page.send('Runtime.getHeapUsage'),buffers:await page.eval('__perfBuffers')}));
  await save('gear');
}
const marketSnapshot=`(() => {
  const g=__dbg.game,town=g.zone.kitewick;
  const market=town.node.getObjectByName('Kitewick • the four corners');
  const people=market?.children.filter(o=>o.name.startsWith('Square • ')) ?? [];
  const camera=g.engine.camera, v=g.player.pos.clone();
  const inside=people.filter(o=>{
    o.getWorldPosition(v); v.y+=.9; v.project(camera);
    return Math.abs(v.x)<1 && Math.abs(v.y)<1 && v.z>-1 && v.z<1;
  });
  return {visible:people.filter(o=>o.visible).map(o=>o.name.slice(9)), loaded:people.length,
    inView:inside.map(o=>o.name.slice(9)), local:town.node.worldToLocal(g.player.pos.clone()).toArray(),
    prompt:g.director.prompt?.id, phase:g.director.prompt?.verb, focus:!document.hidden,
    hud:g.hud.layout, gold:g.hud.root.classList.contains('plum-gold'), won:g.rpg.flag('kitewick_plum_rally')};
})()`;
async function marketPose(inn){
  await setup('?media&fresh');
  await page.eval(`(() => {
    const g=__dbg.game,p=g.player,town=g.zone.kitewick, V=p.pos.constructor;
    const stand=town.node.localToWorld(new V(${inn?-15.14:9.1},0,${inn?2.44:-3.2}));
    const gaze=town.node.localToWorld(new V(${inn?-15.4:-6.8},0,${inn?4.35:-1.1}));
    const ground=g.physics.groundY(stand.x,stand.z,stand.y+1,5);
    if(ground===null) throw Error('No market footing for ' + stand.toArray());
    stand.y=ground+.06;
    const yaw=Math.atan2(gaze.x-stand.x,gaze.z-stand.z);
    p.resetRide(stand,yaw);
    g.rig.snapBehind(yaw,-.11);
  })()`);
  assert(await poll(`(${marketSnapshot}).loaded===12 && (${marketSnapshot}).visible.length===12`,9500),'all 12 market actors loaded and visible');
  await page.eval('__livePerf.startGpu(17)');
  await wait(3000);
}
async function sampleMarket(tag){
  const st=await page.eval(marketSnapshot);
  await event(tag,st);
  console.log(tag,JSON.stringify(st));
  return st;
}
async function street(){
  await marketPose(false);
  await sampleMarket('street-start');
  for(let n=0;n<4;n++){
    await wait(3000);
    await sampleMarket('street-sample');
  }
  await sampleMarket('street-end');
  await save('street');
  writeFileSync(join(out,'street.jpg'),await page.shot(w,h,.6,85));
}
async function inn(){
  await marketPose(true);
  assert(await poll(`__dbg.game.director.prompt?.id==='plum_rally'`,5000),'ordinary game prompt');
  await sampleMarket('inn-start');
  assert(await button('.prompt:not(.hidden)','KeyF',45));
  for(let i=0;i<3;i++){
    assert(await poll(`__dbg.game.hud.root.classList.contains('plum-gold')`,4000),'return flash');
    assert(await button('.prompt:not(.hidden)','KeyF',48));
    assert(await poll(`!__dbg.game.hud.root.classList.contains('plum-gold')`,1200),'return accepted');
    await sampleMarket('inn-return');
  }
  assert(await poll(`!!__dbg.game.rpg.flag('kitewick_plum_rally')`,2000),'rally completed');
  await wait(1900);
  await sampleMarket('inn-end');
  await save('inn');
  writeFileSync(join(out,'inn.jpg'),await page.shot(w,h,.6,85));
}

try{
  await page.viewport(w,h,dpr);
  if(touch)await page.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.initScript(probe);
  for(const [id,go] of [['launch',launch],['fight',fight],['gear',gear],['street',street],['inn',inn]]){
    if(only==='all'||only===id||(only==='motion'&&['launch','fight'].includes(id))||(only==='market'&&['street','inn'].includes(id)))await go();
  }
}finally{
  clearInterval(captureId);
  page.close();await closeSession(session);
}
