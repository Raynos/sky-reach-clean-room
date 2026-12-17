// A field guide to the enemy models through the live EnemyViews. Use a
// disposable localhost browser, no save writes. No offline render pass.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import {join} from 'node:path';
const [url,out,cast='goat,wisp,rootling,gloomwing,skyray,stormcrow,sentinel',angles='full,face,back',view='d',look='plum'] = process.argv.slice(2);
if (!out || !['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname)) throw Error('Give a local origin and output folder.');
const movie=angles==='reel';
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='sky-guide-'+process.pid, p=await connect(await browserUrlAsync(id));
const records=[];
const errors=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description||'exception');if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '))});
const prepare=()=>{
  const g=__dbg.game,p=g.player,npcs=g.zone.npcs,e=g.engine;
  __media.freeze();
  g.hud.root.style.display='none';
  const yaw=-.65;
  const pos=g.zone.pt('goatfell',-4,-2,.011);
  pos.y=g.physics.groundY(pos.x,pos.z,pos.y+1.6,3.5)??pos.y;
  p.teleport(pos.clone().add(pos.clone().set(0,0,4)),yaw);
  for(let i=0;i<3;i++)g.frame(1/30);
  for(const a of npcs.actors.values())a.node.visible=false;
  p.root.visible=false;
  const at=pos.clone(),from=at.clone();
  let v,enemy;
  window.portrait=(id,angle,n=0,shot=0)=>{
    if(enemy?.defId!==id){
      if(enemy)g.enemyViews.remove(enemy);
      enemy=g.combat.spawnOne(id,pos,6);
      v=g.enemyViews.views.get(enemy.id);
      if(!v)throw Error('Missing view for '+id);
      if(v.c){v.c.t=3.7;v.c.phase=.54;v.c.lastYaw=yaw;}
      if(v.h){v.h.time=4.3;v.h.setDetail?.(true);}
    }
    const t=n/89,film=angle==='reel',kind=enemy.kind;
    const wing=['gloomwing','stormcrow','skyray'].includes(kind);
    const m=enemy.height;
    const factor=({gloomwing:3.9,stormcrow:4.45,skyray:6.85,goat:1.68,wisp:1.52,rootling:1.67,keelwarden:1.788,sentinel:1.517,brute:1.25,grask:1.23})[kind]??1.14;
    const head=({gloomwing:.91,stormcrow:.762,skyray:.61,goat:.917,wisp:.43,rootling:.56,keelwarden:.77,sentinel:.79})[kind]??.896;
    const snout=({goat:.556,stormcrow:.59,skyray:1.12,gloomwing:.312})[kind]??0;
    const sailing=angle.startsWith('sail');
    const lift=sailing?4.53:enemy.flying?Math.max(.57,m*(angle==="below"?factor+1:.81)):0;
    enemy.pos.copy(pos).y+=lift;
    enemy.yaw=yaw;enemy.state=angle==='open'?'stagger':angle==='windup'?'windup':'idle';
    enemy.stateDur=1;enemy.stateTime=angle==='windup'?.75:.31;
    enemy.grounded=!enemy.flying;enemy.engaged=false;
    enemy.fx.kite=sailing?1:0;enemy.fx.buried=angle==='buried'?1:0;
    enemy.attackId=angle==='open'?'rootvault_turn_wind':({keelwarden:'fist',goat:'ram',wisp:'puff',skyray:'swoop',gloomwing:'bite',sentinel:'slam',stormcrow:'dive',rootling:'hop'})[kind]??'';
    for(const a of g.enemyViews.views.values()) a.root.visible=a===v;
    if(['fold','flare','drive'].includes(angle)){
      enemy.state='airborne';enemy.stateDur=1.1;
      enemy.stateTime=({fold:.18,flare:.46,drive:.71})[angle];
      enemy.attackId='';
      enemy.vel.set(0,angle==='flare'?-3:2,-(angle==='fold'?32:angle==='flare'?21:6));
    }else enemy.vel.set(0,0,0);
    if(sailing){
      enemy.grounded=false;
      enemy.state='spawn';enemy.stateTime=.67;enemy.stateDur=1.67;
      enemy.attackId='glide';
    }
    v.root.position.copy(enemy.pos);v.root.rotation.y=yaw;
    if(!film||n===0){
      if(v.c){v.c.t=2.1;v.c.phase=.54;v.c.lastYaw=yaw;}
      if(v.h)v.h.time=2.1;
      for(let i=0;i<(sailing?40:7);i++)v.update(1/60);
    }else v.update(1/30);
    const face=angle==='face';
    const [theta,height,range,raise,fov]={
      sail:[.48,.863,3.74,.127,40],sailBack:[3.3,1.21,2.03,3.72,38],
      sailTop:[.16,1.33,1.14,4.172,38],sailPalm:[.19,1,1.23,-.18,36],
      sailFlank:[-.98,1.08,3.04,1.23,39],sailUnder:[.44,1.18,2.41,-3.32,39],
      above:kind==='keelwarden'?[2.87,.617,1.59,.951,52]:[2.774,.466,factor*1.09,factor*1.21,38],below:[.28,.52,factor*1.32,-factor*.91,37],
      fold:[.52,.82,factor*1.35,.31,38],flare:[.52,.82,factor*1.35,.31,38],
      drive:[.52,.82,factor*1.35,.31,38],
      open:[.79,.44,factor*1.96,.31,37],full:[.58,kind==='keelwarden'?.707:.54,factor*1.62,kind==='skyray'?3.53:.32,37],flat:[0,.53,factor*1.64,.18,37],
      back:[2.75,.56,factor*1.74,.8,38],side:[1.32,.6,factor*1.94,.21,38],
      face:[.32,head,kind==='skyray'?3.14:kind==='gloomwing'?2.14:wing?1.85:kind==='wisp'?1.831:kind==='rootling'?1.878:kind==='goat'?1.27:v.h?.73:1.06,kind==='skyray'?1.031:.121,33],
      buried:[.628,.257,1.87,.51,37],windup:[.59,['keelwarden','sentinel'].includes(kind)?.851:.544,factor*1.92,.395,38],
      reel:[-.94+1.88*t,kind==='keelwarden'?.732:.616,
        factor*((wing?1.45:1.492)+.146*Math.cos(t*6.283)),
        kind==='skyray'?1.7+4.38*Math.sin(t*3.15):.174+.27*Math.sin(t*3.15),38],
    }[angle];
    const a=yaw+theta;
    at.copy(enemy.pos).y+=height*m;
    if(face){at.x+=Math.sin(yaw)*snout*m;at.z+=Math.cos(yaw)*snout*m;}
    from.copy(at);
    from.x+=Math.sin(a)*range*m;
    from.z+=Math.cos(a)*range*m;
    from.y+=raise*m;
    const cam=e.camera;
    cam.position.copy(from);
    cam.lookAt(at);cam.fov=fov*(innerWidth<innerHeight?1.55:1);
    cam.near=.025;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    e.shadowFocus.copy(at);g.sky.update(cam.position);g.world.update(cam.position);
    e.time=4.07+(film?n/30:0);e.render(0);
    const rig=v.rigs[0],geo=rig?.mesh.geometry;
    return {id,angle,name:enemy.name,kind,height:m,tris:(geo?.index?.count??0)/3,vertices:geo?.getAttribute('position').count,bones:rig?.bones.length,subject:pos.toArray(),lift,base:rig?.root.position.y};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
  const [w,h,dpr]={d:movie?[1280,720,1]:[980,980,1],p:[402,874,2],l:[874,402,2]}[view];
  await p.viewport(w,h,dpr);
  await p.open(url.replace(/\/$/,'')+'/?media&fresh&res=1&nogov&tier='+(view==='d'?'desktop':'phone')+'&look='+look);
  await p.eval('new Promise((ok,fail)=>{let i=0; const ready=()=>window.__dbg?.game?ok(1):++i>120?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
  await p.eval('('+prepare+')()');
  let frame=0;
  if(movie)fs.mkdirSync(join(out,'reel'),{recursive:true});
  let shot=0;
  for(const name of cast.split(',')){
    if(movie){
      for(let n=0;n<90;n++){
        const row=await p.eval('portrait("'+name+'","reel",'+n+','+shot+')');
        if(errors.length)throw Error(errors.join('').slice(-1100));
        if(n===0)records.push(row);
        const result=await p.shot(w,h,1,93);
        fs.writeFileSync(join(out,'reel',String(frame++).padStart(4,'0')+'.jpg'),result);
      }
      console.log(name,frame);
      shot++;
      continue;
    }
    for(const angle of angles.split(',')){
      const stem=name+'-'+angle+'-'+view;
      const row=await p.eval('portrait("'+name+'","'+angle+'")');
      if(errors.length)throw Error(errors.join('').slice(-1100));
      records.push(row);
      fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(w,h,1,96));
      fs.writeFileSync(join(out,'guide-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
      console.log(stem,row.tris,row.bones)
    }
  }
  if(movie){
    fs.writeFileSync(join(out,'guide-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
    execFileSync('ffmpeg',['-v','error','-y','-framerate','30','-i',join(out,'reel','%04d.jpg'),'-frames:v',String(frame),'-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','18','-movflags','+faststart',join(out,'guide.mp4')]);
  }
} catch(err){ console.log(errors.join('\n').slice(-850));throw err }finally{p.close();await closeSession(id)}
