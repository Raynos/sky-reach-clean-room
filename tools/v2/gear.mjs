// Inspect the actual equipped gear on a local, disposable character.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out,styles='fan_reed,fan_gale,fan_storm,fan_dawn',angles='front,lean,reverse,ink',view='d']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required.');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='gear-'+process.pid,p=await connect(await browserUrlAsync(id)),errors=[],records=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description)});
const prepare=()=>{
  const g=__dbg.game,p=g.player,e=g.engine,r=g.rpg;
  __media.freeze();
  g.hud.root.style.display='none';
  const yaw=1.16;
  r.core.state.level=10;
  p.resetRide(p.pos.clone().set(-119,258.07,21),yaw);
  for(let i=0;i<3;i++)g.frame(1/30);
  for(const a of g.zone.npcs.actors.values())a.node.visible=false;
  const pos=p.pos.clone();pos.y+=1.46;
  const at=pos.clone(),from=at.clone();
  const gearSlot=gear=>gear.startsWith('fan_')||gear.startsWith('glaive_')||gear.startsWith('maul_')?'melee':'ranged';
  const cam=e.camera;
  r.core.state.level=12;
  window.stand=(name,angle)=>{
    const slot=gearSlot(name);
    const inv=r.core.inventory;
    if(!inv.owned(name))inv.add(name,1,{silent:true});
    if(r.equipped[slot]?.itemId!==name&&!r.equip(name).ok)throw Error('Cannot equip '+name);
    if(r.equipped[slot]?.itemId!==name)throw Error('Wrong gear in the fixture');
    p.refreshGear();
    p.mode='foot';p.weaponOut=slot;p.root.visible=true;
    p.guardT=angle==='closed'?0:5;
    p.skillAnim=angle==='closed'||angle==='ready'?'':'gust';
    p.skillT=.34;p.skillDur=.62;
    for(let i=0;i<12;i++)p.updateVisual(.033,0);
    p.root.visible=false;
    const gear=slot==='melee'?p.meleeMesh:p.vmWeapon.root;
    // Display the item alone. The pilot's gloves belong to the first-person view.
    const hand=[];
    if(slot==='ranged')gear.traverse(q=>{if(q.visible&&q.name.startsWith('Pilot •')){hand.push(q);q.visible=false}});
    const original=gear.parent;
    const rotation=gear.rotation.clone(),originalPos=gear.position.clone(),scale=gear.scale.clone();
    const root=e.scene;
    root.add(gear);
    gear.visible=true;gear.position.copy(pos);gear.rotation.set(0,yaw,0);gear.scale.setScalar(1);
    const pistol=name.startsWith('pistol_'),hawk=name.startsWith('hawk_');
    const back=angle==='makers'||angle==='bench'||angle==='sketch';
    const long=name==='pistol_sergeant'||name==='pistol_deadeye';
    const [theta,h,d,rise,fov,off]={
      bench:pistol?[1.29,-.005,.88,.48,long?31:28,0]:hawk?[.463,.027,1.054,.972,34,0]:[.452,.036,1.13,1.09,37,0],
      makers:pistol?[2.13,-.018,.86,.413,long?31:28,0]:hawk?[2.71,.029,1.03,.706,35,0]:[2.74,.005,1.19,.859,36,0],
      sketch:pistol?[1.56,-.028,.88,.16,long?33:28,0]:hawk?[.96,.017,.907,.904,36,0]:[.699,.036,1.232,.976,36,0],
      front:[0,.131,2.07,.08,34,0],reverse:[3.04,.11,2.15,.27,34,0],
      lean:[.78,.128,1.84,.278,38,0],ink:[-.43,.387,.93,.12,39,-.073],
      closed:[.85,.109,2.25,.18,32,0],ready:[-.26,.137,2.05,.21,35,0],clasp:[.031,-.129,.78,.125,42,0],
      loom:[.44,.052,1.06,.56,34,0],stock:[2.537,.021,.768,.401,38,0],
      foresight:[1.716,.032,1.014,.127,28,0],beak:[0,.035,1.019,.118,39,0],
      pole:[.146,.58,3.74,.13,50,0],hammer:[.23,1.15,1.57,.22,44,0],blade:[.215,1.506,1.487,.079,51,0],
      long:[.26,.14,3.34,.38,55,0],detail:[-.33,1.37,1.7,.2,45,0],
      broad:[1.45,.032,1.65,.44,36,0],near:[.56,.034,1.2,.46,36,0]
    }[angle];
    const a=yaw+theta;
    at.copy(pos);at.y+=h;at.x+=off*Math.cos(yaw);at.z-=off*Math.sin(yaw);
    if(back){
      const slide=pistol?(long?.178:.092):hawk?.146:.124;
      at.x+=slide*Math.sin(yaw);at.z+=slide*Math.cos(yaw);
    }
    from.set(at.x+Math.sin(a)*d,at.y+rise,at.z+Math.cos(a)*d);
    cam.position.copy(from);cam.lookAt(at);cam.near=.035;cam.fov=fov*(innerWidth<innerHeight?1.60:1);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    e.shadowFocus.copy(at);g.sky.update(cam.position);g.world.update(cam.position);e.time=3.11;e.render(0);
    let tris=0,meshes=0;
    gear.traverseVisible(q=>{if(q.geometry){meshes++;tris+=(q.geometry.index?.count??q.geometry.attributes.position.count)/3}});
    for(const q of hand)q.visible=true;
    original.add(gear);gear.position.copy(originalPos);gear.rotation.copy(rotation);gear.scale.copy(scale);
    return {name,angle,tris,meshes};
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
  fs.writeFileSync(join(out,'gear-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
}finally{p.close();await closeSession(id)}
