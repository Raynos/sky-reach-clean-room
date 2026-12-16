// Capture the live simulation from a tracking camera or the rider's eye.
// node tools/v2/reel.mjs URL DIRECTORY [launch|rider|stills|work|posts] [dpl] [look]
import { connect, browserUrlAsync, closeSession } from '../media/cdp.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
const [url,folder,kind='launch',views='d',look='plum'] = process.argv.slice(2);
if (!folder || !['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname)) throw Error('Use a local game server and output directory');
const init=readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
const adapter=(movie,look)=>{
  const g=__dbg.game,e=g.engine,j=g.zone.kitewick,r=g.rig,p=g.player;
  __media.freeze();
  const tall=innerHeight>innerWidth;
  const time=1/30;
  g.hud.root.style.display='none';
  g.newGame();
  p.resetRide(j.node.position.clone().add({x:-9,y:.08,z:.3}),Math.PI/2);
  const v=(a)=>j.node.position.clone().set(...a).add(j.node.position);
  const keep=e.render.bind(e);
  function simulate(ticks,dt=time){
    e.render=()=>{};
    try {for(let n=0;n<ticks;n++) g.frame(dt);}
    finally{e.render=keep}
  }
  simulate(12);
  const eye=(pos,at,fov)=>{
    e.camera.position.copy(v(pos));e.camera.lookAt(v(at));e.camera.fov=fov;e.camera.updateProjectionMatrix();e.camera.updateMatrixWorld(true);
    e.shadowFocus.copy(j.node.position);g.sky.update(e.camera.position);g.world.update(e.camera.position);
    g.zone.npcs.update(0,p.pos,e.camera.position,null);
  };
  const here=()=>({stage:j.state.phase,time:g.time,local:p.pos.clone().sub(j.node.position).toArray(),floor:p.platform===j.platform,unfurl:j.state.unfurl,progress:j.state.progress,passes:e.passes});
  window.still=([pos,at,fov])=>{
    if(tall)pos=pos.map((n,i)=>at[i]+(n-at[i])*1.51);
    eye(pos,at,fov+(tall?18:0));e.render(0);
    return here();
  };
  window.castOff=()=>j.launch('passenger','high');
  window.pass=t=>{simulate(Math.round(t/time));return here()};
  window.roll=(n)=>{
    if((movie==='work'?n===326:n===18))castOff();
    simulate(1);
    const t=n/30;
    if(movie==='launch'){
      const u=Math.min(1,t/14),b=u*u*(3-2*u);
      const a=-.11-.90*b,radius=(tall?110:60)+13*b;
      eye([Math.sin(a)*radius,16+b*21,Math.cos(a)*radius], [0,6.1+6.8*j.state.unfurl,0], tall?74:51);
    }
    if(movie==='work'){
      const pan=(n%90)/90;
      if(n<90)eye([-14.5-.87*pan,1.86,-4.455],[-15.01,1.429,-6.126],38);
      else if(n<180)eye([12.36+.73*pan,1.72,-6.01],[13.06,1.281,-7.68],35);
      else if(n<270)eye([-4.18-.29*pan,1.83,6.98],[-5.961,1.30,5.34],34);
      else eye([-13.73-.003*(n-270),1.71,-3.8+.007*(n-270)],[-15.22,1.287,-6.15],47);
    }
    e.render(time);
    if(n%30===0)return here();
  };
  return here();
};
const dry=[
  ['quay',[-15,19,51],[0,6,-2],51],
  ['market',[-10,1.94,1.97],[0,3,-2],57],
  ['bench',[-13.9,1.72,-4.43],[-15.38,1.38,-7],55],
];
const posts=[
  ['plane',[-14.62,1.816,-4.556],[-15.01,1.429,-6.126],38],
  ['shears',[12.91,1.72,-6.01],[13.06,1.281,-7.68],35],
  ['mortar',[-4.19,1.83,6.98],[-5.961,1.30,5.34],34],
  ['reeve',[.69,1.42,1.65],[2.59,1.093,3.38],44],
];
const air=[
  ['wing',[-23,35,65],[0,11,0],51],
  ['keel',[19,-15,35],[0,2,0],56],
  ['square',[8,1.72,0],[0,3.3,-3],65],
  ['home',[-14,60,48],[0,10,0],46],
  ['crossing',[-30,12,-49],[0,11,0],53],
];
const session='sky-film-'+process.pid;
const client=await connect(await browserUrlAsync(session));
try{
  const errors=[];
  client.on(m=>{
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && m.params.type==='error')errors.push(m.params.args.map(x=>x.value).join(' '));
  });
  await client.initScript('window.__MEDIA_OPTS={touch:false,virtualNow:true,fresh:false};\n'+init);
  for(const view of views){
    const [w,h,dpr]={d:kind==='stills'?[1440,900,1]:[1280,720,1],p:[402,874,2],l:[874,402,2]}[view];
    const phone=view!=='d';
    const stem=kind+'-'+view, path=join(folder,stem);
    mkdirSync(path,{recursive:true});
    await client.viewport(w,h,dpr);
    await client.send('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5});
    await client.open(url.replace(/\/$/,'')+'/?media&fresh&nogov&res=1&tier='+(phone?'phone':'desktop')+'&look='+look);
    await client.eval('new Promise((ok,fail)=>{let i=0; const ready=()=>window.__dbg?.game?.zone?.kitewick?ok(1):++i>170?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
    const data=[await client.eval('('+adapter+')("'+kind+'","'+look+'")')];
    const shoot=async(name,expr)=>{
      const info=await client.eval(expr);
      if(errors.length)throw Error(errors.join('; ').slice(-1200));
      writeFileSync(name,await client.shot(w,h,1,93));
      if(info){data.push(info);console.log(name.split('/').pop(),info.stage,info.local.map(v=>v.toFixed(1)).join(','),info.floor,info.unfurl.toFixed(2));}
    };
    if(kind==='posts'){
      await client.eval('pass(1.25)');
      for(const [id,...lens] of posts) await shoot(join(folder,id+'-'+view+'.jpg'),'still('+JSON.stringify(lens)+')');
    }else if(kind==='stills'){
      for(const [id,...lens] of dry) await shoot(join(folder,id+'-'+view+'.jpg'),'still('+JSON.stringify(lens)+')');
      await client.eval('castOff();pass(14.5)');
      for(const [id,...lens] of air) await shoot(join(folder,id+'-'+view+'.jpg'),'still('+JSON.stringify(lens)+')');
    }else{
      for(let n=0;n<420;n++)await shoot(join(path,String(n).padStart(4,'0')+'.jpg'),'roll('+n+')');
      execFileSync('ffmpeg',['-v','error','-y','-framerate','30','-i',path+'/%04d.jpg','-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','fast','-crf','22','-movflags','+faststart',path+'.mp4']);
    }
    writeFileSync(path+'.json',JSON.stringify(data,null,2)+'\n');
  }
}finally{client.close();await closeSession(session)}
