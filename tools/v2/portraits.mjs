// In-world, ungraded closeups from the same spot in the square. Use a
// disposable localhost browser, no save writes. No offline render pass.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out,cast='warden,oda,maren,tam,ilse,brisa',angles='talk,full,back',view='d',look='plum'] = process.argv.slice(2);
if (!out || !['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname)) throw Error('Give a local origin and output folder.');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='sky-cast-'+process.pid, p=await connect(await browserUrlAsync(id));
const records=[];
const errors=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description||'exception');if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '))});
const prepare=()=>{
  const g=__dbg.game,p=g.player,npcs=g.zone.npcs,e=g.engine;
  __media.freeze();
  g.hud.root.style.display='none';
  const yaw=1.16;
  p.resetRide(p.pos.clone().set(-119,258.07,21),yaw);
  for(let i=0;i<3;i++)g.frame(1/30);
  for(const a of npcs.actors.values())a.node.visible=false;
  const pos=p.pos.clone();
  const at=pos.clone(),from=at.clone();
  let current=p.root;
  window.portrait=(id,angle)=>{
    current.visible=false;
    const npc=npcs.get(id);
    const man=npc?.man??p.hero;
    if(!npc&&id!=='warden')throw Error('Unknown resident '+id);
    current=npc?.node??p.root;
    if(npc){e.scene.add(current);current.position.copy(pos);}
    current.rotation.set(0,yaw,0);
    current.visible=true;
    man.rig.mesh.visible=true;
    man.rig.ghost=0;
    man.anim.talking=false;
    man.anim.lookPitch=man.anim.lookYaw=0;
    man.anim.action='';
    man.anim.mode='foot';
    man.anim.speed=0;
    man.setDetail?.(true);
    man.time=5.45;
    for(let i=0;i<6;i++)man.update(1/60);
    const [theta,height,distance,pitch,fov]={
      talk:[.37,1.51,1.29,.1,33],mid:[.09,1.3,1.95,.15,34],face:[0,1.606,.80,.02,27],turn:[.59,1.612,.92,.026,28],
      side:[1.53,1.605,.84,.021,30],shadow:[-1.15,1.58,1.24,.022,33],
      full:[.38,.936,3.39,.14,34],flat:[0,.93,3.38,.15,35],back:[3.09,1.12,3.8,.35,39],gear:[3.42,1.18,1.54,.12,39],
    }[angle];
    const m=man.scale;
    const a=yaw+theta;
    at.copy(pos).y+=height*m;
    from.copy(at);
    from.x+=Math.sin(a)*distance*m;
    from.z+=Math.cos(a)*distance*m;
    from.y+=pitch*m;
    const cam=e.camera;
    cam.position.copy(from);
    cam.lookAt(at);cam.fov=fov*(innerWidth<innerHeight?1.34:1);
    cam.near=.05;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    e.shadowFocus.copy(at);g.sky.update(cam.position);g.world.update(cam.position);
    e.time=4.07;e.render(0);
    const geo=man.rig.mesh.geometry;
    return {id,angle,tris:(geo.index?.count??0)/3,vertices:geo.getAttribute('position').count,bones:man.rig.bones.length,subject:pos.toArray(),from:from.toArray(),at:at.toArray(),passes:e.passes};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
  const [w,h,dpr]={d:[850,960,1],p:[402,874,2],l:[874,402,2]}[view];
  await p.viewport(w,h,dpr);
  await p.open(url.replace(/\/$/,'')+'/?media&fresh&res=1&nogov&tier='+(view==='d'?'desktop':'phone')+'&look='+look);
  await p.eval('new Promise((ok,fail)=>{let i=0; const ready=()=>window.__dbg?.game?ok(1):++i>120?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
  await p.eval('('+prepare+')()');
  for(const name of cast.split(',')){
    for(const angle of angles.split(',')){
      const stem=name+'-'+angle+'-'+view;
      const row=await p.eval('portrait("'+name+'","'+angle+'")');
      if(errors.length)throw Error(errors.join('').slice(-1100));
      records.push(row);
      fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(w,h,1,96));
      fs.writeFileSync(join(out,'cast-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
      console.log(stem,row.tris,row.bones)
    }
  }
} catch(err){ console.log(errors.join('\n').slice(-850));throw err }finally{p.close();await closeSession(id)}
