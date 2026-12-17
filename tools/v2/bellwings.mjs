// Inspect the live school before the first chord. Local builds only.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out,styles='1,2',angles='top,front,eye,bottom,profile,trail',view='d']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required.');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='pod-'+process.pid,p=await connect(await browserUrlAsync(id)),errors=[],records=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description)});
const prepare=()=>{
  const g=__dbg.game,p=g.player,e=g.engine;
  __media.freeze();
  g.hud.root.style.display='none';
  const yaw=-1.871;
  p.resetRide(p.pos.clone().set(210,418.04,-190.8),yaw);
  for(let i=0;i<4;i++)g.frame(1/30);
  const fish=e.scene.getObjectByName('Galespine • the nine');
  const at=p.pos.clone().set(199,451,-126),cam=e.camera;
  const from=at.clone(),center=at.clone();
  p.root.visible=false;
  fish.visible=true;
  window.stand=(name,angle)=>{
    for(const child of fish.children)child.visible=false;
    const f=e.scene.getObjectByName('Bellwing • '+name);
    if(!f)throw Error('not found');
    const sc=name==='1'?1:.412;
    const [theta,d,y,h,beat,bias,fov,up=0]={
      top:[2.879,4,18,-1,3.84,0,39],bottom:[-.17,5,-18,-1,2.12,0,39],
      front:[.052,16.5,2.8,.13,4.34,0,39],rear:[-2.85,14,5.6,-2.7,4.181,0,43],
      profile:[1.484,16,4,-3.77,5.3,0,38],
      eye:[.692,3.1,1.27,2.495,2.71,1.217,44,.25],
      ring:[-1.429,4.5,5,-1.097,1.114,-5.056,41],
      helm:[-.54,11,6,1.02,4.113,0,42],call:[-.41,13,1.52,.91,2.36,0,37],
      shells:[-.87,11,.46,-.34,4.044,0,37],
      bead:[2.85,8,3.3,-6.3,4.91,0,36], jaw:[.46,5.8,-2.97,1.29,5.3,0,48],
      trail:[2.431,15.48,1.97,-2.8,2.91,0,39]
    }[angle];
    f.rotation.set(0,yaw,0);f.position.copy(at);f.visible=true;
    f.material.uniforms.uFinBeat.value=beat;
    f.material.uniforms.uGhost.value=0;
    const a=yaw+theta;
    center.copy(at);center.y+=up*sc;
    center.x+=sc*(bias*Math.cos(yaw)+h*Math.sin(yaw));center.z+=sc*(-bias*Math.sin(yaw)+h*Math.cos(yaw));
    from.set(center.x+Math.sin(a)*d*sc,center.y+y*sc,center.z+Math.cos(a)*d*sc);
    cam.position.copy(from);cam.lookAt(center);cam.near=.035;cam.fov=fov*(innerWidth<innerHeight?1.6:1);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    e.shadowFocus.copy(at);g.sky.update(from);g.world.update(from);e.time=2.05;e.render(0);
    return {name,angle,tris:f.geometry.index.count/3,meshes:1};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
  const [width,height,dpr]={d:[1360,820,1],p:[402,874,2],l:[874,402,2]}[view];
  await p.viewport(width,height,dpr);
  await p.open(url.replace(/\/$/,'')+'/?media&fresh&res=1&nogov&tier='+(view==='d'?'desktop':'phone')+'&look=plum');
  await p.eval('new Promise((ok,fail)=>{let i=0;const ready=()=>window.__dbg?.game?ok(1):++i>160?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
  await p.eval('('+prepare+')()');
  for(const name of styles.split(','))for(const angle of angles.split(',')){
    const row=await p.eval('stand('+JSON.stringify(name)+','+JSON.stringify(angle)+')');
    if(errors.length)throw Error(errors.join('\n').slice(-1000));
    const stem=name+'-'+angle+'-'+view;
    records.push(row);
    fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(width,height,1,96));
    console.log(stem,row.tris,row.meshes);
  }
  fs.writeFileSync(join(out,'pod-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
}finally{p.close();await closeSession(id)}

