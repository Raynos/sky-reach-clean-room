// Observe one actual shipment in an isolated, seeded campaign.
// node tools/v2/parcel.mjs LOCAL_URL OUTPUT_DIRECTORY
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out]=process.argv.slice(2);
if (!out||!['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname)) throw Error('Use local origin');
const id='parcel-'+process.pid;
const p=await connect(await browserUrlAsync(id));
const errors=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||'exception');});
fs.mkdirSync(out,{recursive:true});
const prepare=()=>{
  const g=window.__dbg.game, {rpg,reachTravel:travel,zone:world,engine:e}=g;
  window.__media.freeze();
  g.newGame();
  const town=world.kitewick.node;
  const live=world.npcs;
  const v=()=>town.position.clone();
  const at=v(),view=v(),mid=v(),third=v();
  g.hud.root.style.display='none';
  g.holdCombat=true;
  g.player.resetRide(town.localToWorld(v().set(-10,.08,1)),1.2);
  for(const id of ['mq01','mq02','mq03'])rpg.dev.completeQuest(id);
  rpg.ferry.warn();
  rpg.ferry.finish(true);
  let drift=0,last='',frame=0;
  const render=e.render.bind(e);
  window.sampleParcel=()=>{
    let load,mark;
    e.render=()=>{};
    try{
      for(let i=0;i<30*35;i++){
        window.__media.frame+=2;
        frame++;g.frame(1/30);
        for(const a of live.actors.values()){
          const pose=travel.pose(a.id);
          if(!pose)continue;
          const actor=a.node.getWorldPosition(third);
          drift=Math.max(drift,actor.distanceTo(pose.pos),actor.distanceTo(a.it.pos));
        }
        load=travel.sailcloth;
        if(!load){
          if(rpg.flag('ferry_shipment_step')>=7)break;
          continue;
        }
        const pose=travel.pose(load.holder);
        const u=load.transfer;
        mark=load.action+'-'+(u===0?pose.motion:u<.34?'lift':u<.65?'between':'catch');
        if(mark!==last&&(!u||u>.1&&u<.34||u>.45&&u<.65||u>.82))break;
      }
    }finally{e.render=render;}
    if(!load)return {done:true,step:rpg.flag('ferry_shipment_step'),drift};
    last=mark;
    at.copy(load.pos).y+=.23;
    mid.copy(at).sub(town.position);
    const wide=!load.transfer;
    if(mid.z< -5.6)view.copy(at).add(third.set(1.3,1.05,3.43));
    else if(mid.z< -2.65)view.copy(at).add(third.set(1.2,1.25,3.85));
    else view.copy(at).add(third.set(-.92,1.08,4.27));
    if(wide)view.lerp(at,-.44);
    e.camera.position.copy(view);
    e.camera.lookAt(at);e.camera.fov=wide?38:30;e.camera.updateProjectionMatrix();e.camera.updateMatrixWorld(true);
    g.sky.update(e.camera.position);g.world.update(e.camera.position);
    live.update(0,g.player.pos,view,null);render(0);
    return {mark,frame,t:g.time,p:mid.toArray(),transfer:load.transfer,drift};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={touch:false,virtualNow:true,fresh:false};\n'+fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8'));
  await p.viewport(1280,720,1);
  await p.open(url.replace(/\/$/,'')+'/?media&fresh&nogov&tier=desktop');
  await p.eval('new Promise((yes,no)=>{let t=0;const ready=()=>window.__dbg?.game?.reachTravel?yes(true):t++>130?no(Error(document.body.innerText)):setTimeout(ready,90);ready()})');
  await p.eval('('+prepare+')()');
  const log=[];
  for(let i=0;i<45;i++){
    const row=await p.eval('sampleParcel()',30000);
    if(errors.length)throw Error(errors[0]);
    log.push(row);
    fs.writeFileSync(join(out,'measure.json'),JSON.stringify(log,null,2)+'\n');
    const key=String(i).padStart(2,'0')+'-'+(row.mark??'done');
    console.log(key,row.frame,row.transfer,row.drift);
    if(row.done){
      if(row.drift>.001||row.step!==7)throw Error('Delivery or talk point did not follow the resident '+JSON.stringify(row));
      break;
    }
    fs.writeFileSync(join(out,key+'.jpg'),await p.shot(1280,720,1,94));
  }
  if(!log.at(-1).done)throw Error('Timed out');
}finally{p.close();await closeSession(id)}

