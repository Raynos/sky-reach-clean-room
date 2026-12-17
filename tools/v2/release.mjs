// Staged local art review. Change only the disposable save. The actors,
// quest scenery, shaders, waves and anchors are the shipped ones.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out,shots='0,125,205,271,375,459,563,815,933,1125,1263,1690,1863,2280,2680',view='d',flags='street']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required.');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='clutch-'+process.pid,p=await connect(await browserUrlAsync(id)),errors=[],records=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description)});
const prepare=()=>{
  const g=__dbg.game,z=g.zone,p=g.player,e=g.engine,r=g.rpg,s=g.sites;
  __media.freeze();
  g.hud.root.style.display='none';
  const v=(x=0,y=0,z=0)=>p.pos.clone().set(x,y,z);
  const town=z.kitewick,deck=town.node,render=e.render;
  p.resetRide(deck.localToWorld(v(-14.9,.08,-3.9)),1.465);
  e.render=()=>{};
  for(let k=0;k<31;k++)g.frame(1/30);
  if(!town.launch('handoff'))throw Error('No launch');
  const tam=z.npcs.get('tam'),hammer=deck.getObjectByName('Tam • copper mallet');
  const cameras={
    street:[[-15.101,1.471,-5.88],[-14.411,1.616,-4.181],41],
    low:[[-15.185,1.424,-5.85],[-16.51,1.21,-4.722],41],
    wrist:[[-15.39,1.36,-5.901],[-15.16,1.568,-4.923],38],
    pawl:[[-15.411,1.253,-5.855],[-16.117,1.44,-4.81],37],
    maren:[[3.435,1.1,2.79],[-2.778,1.34,2.627],49],
  };
  window.study=(ms,flags)=>{
    let remain=Number(ms)/1000-town.unfurlAge;
    while(remain>.00001){
      const d=Math.min(remain,1/60);
      __media.frame++;
      g.frame(d);
      remain-=d;
    }
    const [to,from,fov]=cameras[flags],world=(arr)=>deck.localToWorld(v(...arr));
    p.root.visible=false;
    const at=world(to),cam=e.camera;
    cam.position.copy(world(from));cam.lookAt(at);
    cam.near=.026;cam.fov=fov*(innerWidth<innerHeight?1.33:1);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    e.shadowFocus.copy(at);
    g.sky.update(cam.position);g.world.update(cam.position);e.time=3.11+Number(ms)/1000;
    const grip=hammer?.getWorldPosition(v());
    const palm=tam.man.rig.bone('handR').localToWorld(v(0,-.079,.013));
    render.call(e,0);
    return {ms,flags,grip:grip&&deck.worldToLocal(grip.clone()).toArray(),contact:palm.distanceTo(grip),camera:cam.position.toArray(),tam:tam.node.position.toArray(),work:tam.travel?.job,t:town.unfurlAge};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
  const [width,height,dpr]={d:[1360,820,1],p:[402,874,2],l:[874,402,2]}[view];
  await p.viewport(width,height,dpr);
  await p.open(url.replace(/\/$/,'')+'/?media&fresh&res=1&nogov&tier='+(view==='d'?'desktop':'phone')+'&look=plum');
  await p.eval('new Promise((ok,fail)=>{let i=0;const ready=()=>window.__dbg?.game?ok(1):++i>160?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
  await p.eval('('+prepare+')()');
  for(const name of shots.split(',')){
    const row=await p.eval('study('+JSON.stringify(name)+','+JSON.stringify(flags)+')');
    if(errors.length)throw Error(errors.join('\n').slice(-1000));
    const stem=name.padStart(4,'0')+'-'+flags+'-'+view;
    records.push(row);
    fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(width,height,1,94));
    console.log(stem,row.work,row.contact.toFixed(4));
  }
  fs.writeFileSync(join(out,'study-'+flags+'-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
}finally{p.close();await closeSession(id)}
