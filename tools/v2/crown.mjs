// Live Crown studies. A single phase-two spawn uses the encounter radius,
// patrol and combat FX. 'free' and 'break' are presentation fixtures.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out,angles='player,whole,face,port,belly,seal,iron,breath,tail,free',view='d',look='plum'] = process.argv.slice(2);
if(!out||!['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname)) throw Error('Give a local origin and output folder');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='sky-crown-'+process.pid, p=await connect(await browserUrlAsync(id));
const records=[],errors=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description||'exception');if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '))});
const prepare=()=>{
 const game=__dbg.game,p=game.player,e=game.engine,cam=e.camera;
 __media.freeze();
 const center=game.sites.pos('storm_crown_arena').clone(),home=center.clone();
 const V=(x=0,y=0,z=0)=>center.clone().set(x,y,z);
 p.teleport(home.add(V(0,.1,-12)),0);
 game.rig.snapBehind(0,.245);
 for(let i=0;i<5;i++)game.frame(1/30);
 const pos=cam.position.clone(),fov=cam.fov,quat=cam.quaternion.clone();
 const z=game.combat.spawnOne('boss_zephra',center,12),v=game.enemyViews.views.get(z.id);
 const fx=z.fx;
 Object.assign(fx,{cx:center.x,cy:center.y,cz:center.z,orbitR:23,phase:2});
 const start=1.93;
 const point=(f,t,a=start)=>center.clone().add(V(Math.cos(a-2.7*f)*23,10+1.4*f*Math.sin(t*2.2-f*9),Math.sin(a-2.7*f)*23));
 const film=new Set(['orbit','breathe','release']);
 let prev='';
 window.examine=(angle,n=0,count=1)=>{
  const moving=film.has(angle),u=moving?n/(count-1):0;
  const t=2+(moving?n/30:0),a=start+(t-2)*.2;
  const isAttack=angle==='breath'||angle==='breathe'&&n>45&&n<112;
  const ready=angle==='breathe'&&n<=45;
  const drop=angle==='release'?Math.max(0,t-3):angle==='free'?1.8:0;
  const broken=angle==='break'?1:angle==='release'?drop>0?3:2:angle==='free'?3:0;
  z.pos.copy(point(0,t,a));
  z.state=drop?'dying':isAttack?'attack':ready?'windup':'chase';
  z.attackId=isAttack||ready?'breath':'';
  z.stateDur=drop?4:isAttack?2.2:1.2;
  z.stateTime=drop|| (isAttack?Math.max(0,(n-45)/30):ready?n/38:.31);
  Object.assign(fx,{angle:a,t,beam:+isAttack,freed:+(drop>0),cy:center.y+drop*6,bx:center.x-6+u*14,by:center.y,bz:center.z+6,openLock:broken===3?-1:broken,lock0:+(broken<1),lock1:+(broken<2),lock2:+(broken<3)});
  const player=angle==='player';
  game.hud.root.style.display='none';p.root.visible=player;
  for(const x of game.enemyViews.views.values())x.root.visible=x===v;
  if(prev!==angle){
   for(let k=0;k<12;k++)v.update(1/30);
   prev=angle;
  }
  v.update(1/30);
  const head=point(0,t,a),neck=point(.085,t,a),tail=point(1,t,a);
  const inward=V(-Math.cos(a),0,-Math.sin(a)),ahead=V(-Math.sin(a),0,Math.cos(a));
  const near=head.clone().addScaledVector(ahead,1.5);
  const loc=(origin,forward,right,y)=>origin.clone().addScaledVector(ahead,forward).addScaledVector(inward,right).add(V(0,y,0));
  const seal=point(.25,t,a),iron=point(.5,t,a);
  const frames={
   whole:[center.clone().add(V(-31,23,-30)),center.clone().add(V(7,10,7)),53],
   face:[loc(head,11,6.5,.6),near,37],eye:[loc(head,3.8,6,.6),near,30],
   port:[loc(head,4,15,-3),head,45],prow:[loc(head,10,.05,-1),near,41],
   wing:[loc(neck,5,13,10),neck,51],
   belly:[center.clone().add(V(0,1,5)),head.clone().lerp(seal,.37),55],
   tail:[tail.clone().add(V(-18,7,-6)),tail,45],
   seal:[seal.clone().lerp(center,.55),seal,38],
   iron:[iron.clone().lerp(center,.55),iron,39],
   breath:[loc(head,9,35,2),head.clone().lerp(center,.38),48],
   break:[center.clone().add(V(-5,6,-7)),iron.clone().lerp(seal,.5),56],
   free:[center.clone().add(V(-20,12,-25)),center.clone().add(V(6,21,7)),51],
   orbit:[loc(head,13+12*u,8+13*u,-1-6*u),head.clone().lerp(seal,u*.83),41],
   breathe:[center.clone().add(V(19,4,-12)),head.clone().lerp(center,.4),44],
   release:[center.clone().add(V(-19,3,-26)),center.clone().add(V(5,10+drop*5,0)),54],
  };
  if(player){
   cam.position.copy(pos);cam.quaternion.copy(quat);cam.fov=fov;
  }else{
   const [from,at,lens]=frames[angle];
   cam.position.copy(from);cam.lookAt(at);cam.fov=lens*(innerHeight>innerWidth?1.47:1);
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  e.shadowFocus.copy(center);game.sky.update(cam.position);game.world.update(cam.position);
  e.time=t;if(moving)game.fx.update(1/30,1/30);
  e.render(0);
  let meshes=0,tris=0,verts=0;
  v.root.traverseVisible(m=>{if(m.isMesh){meshes++;tris+=(m.geometry.index?.count??0)/3;verts+=m.geometry.attributes.position.count;}});
  return {angle,meshes,tris,verts,calls:e.renderer?.info?.render?.calls,center:center.toArray(),eye:cam.position.toArray(),visible:v.root.visible};
 };
};
try{
 await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
 const [w,h,dpr]={d:[1440,900,1],p:[402,874,2],l:[874,402,2]}[view];
 await p.viewport(w,h,dpr);await p.open(url.replace(/\/$/,'')+'/?media&fresh&res=1&nogov&tier='+(view==='d'?'desktop':'phone')+'&look='+look);
 await p.eval('new Promise((ok,fail)=>{let i=0; const ready=()=>window.__dbg?.game?ok(1):++i>120?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
 await p.eval('('+prepare+')()');
 let frame=0;
 for(const angle of angles.split(',')){
  const count=({orbit:165,breathe:130,release:146})[angle]??1;
  if(count>1)fs.mkdirSync(join(out,'reel'),{recursive:true});
  for(let n=0;n<count;n++){
   const row=await p.eval('examine("'+angle+'",'+n+','+count+')');
   if(errors.length)throw Error(errors.join('').slice(-1100));
   if(!n){records.push(row);console.log(angle,row.meshes,row.tris)}
   const stem=count===1?angle+'-'+view:'reel/'+String(frame++).padStart(4,'0');
   fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(w,h,1,95));
  }
  fs.writeFileSync(join(out,'crown-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
 }
} catch(err){ console.log(errors.join('\n').slice(-850));throw err }finally{p.close();await closeSession(id)}

