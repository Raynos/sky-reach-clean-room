// A boardwright's eye level. Local staging uses the same skinned rider, gear
// changes, shaders and animations as the road. No campaign save is loaded.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out,styles='plank,swift,kite,gale',angles='side,deck,ride,carve',view='d']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required.');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='boards-'+process.pid,p=await connect(await browserUrlAsync(id)),errors=[],records=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description)});
const prepare=()=>{
  const g=__dbg.game,p=g.player,e=g.engine,r=g.rpg,w=p.hero,m=w.rig.mesh;
  __media.freeze();
  g.hud.root.style.display='none';
  const yaw=1.16;
  r.core.state.level=10;
  p.resetRide(p.pos.clone().set(-119,258.07,21),yaw);
  for(let i=0;i<3;i++)g.frame(1/30);
  for(const a of g.zone.npcs.actors.values())a.node.visible=false;
  const pos=p.pos.clone();pos.y+=1.46;
  const at=pos.clone(),from=at.clone();
  const patches=['bare','orchard','courier','gull'];
  const fits=['stock','quick','long'];
  const looks=['road','courier','warden'];
  const sides={plank:[0,0,0],swift:[2,1,1],kite:[1,2,1],gale:[3,0,2]};
  const footBounds=foot=>{
    const skin=m.geometry.attributes.skinIndex,index=w.rig.boneIndex(foot);
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    const inv=p.boardMesh.matrixWorld.clone().invert().multiply(m.matrixWorld),a=pos.clone();
    for(let i=0;i<skin.count;i++){
      if(skin.getX(i)!==index)continue;
      const q=m.getVertexPosition(i,a).applyMatrix4(inv).toArray();
      for(let k=0;k<3;k++){lo[k]=Math.min(q[k],lo[k]);hi[k]=Math.max(q[k],hi[k]);}
    }
    return [...lo,...hi].map(x=>+x.toFixed(4));
  };
  window.boardStand=(name,angle)=>{
    const [style,patch,fitting,outfit]=name.split('-');
    const defaults=sides[style],values=[patch?patches.indexOf(patch):defaults[0],fitting?fits.indexOf(fitting):defaults[1],outfit?looks.indexOf(outfit):defaults[2]];
    if(values.includes(-1))throw Error(name);
    // Only the disposable local art fixture gets the four inventory samples.
    const boardId='board_'+style;
    if(!r.core.inventory.owned(boardId))r.core.inventory.add(boardId,1,{silent:true});
    if(r.equipped.board?.itemId!==boardId&&!r.equip(boardId).ok)throw Error('Cannot equip '+boardId);
    if(r.equipped.board?.itemId!==boardId)throw Error('Wrong board in the fixture');
    Object.assign(r.core.state.flags,{board_patch:values[0],board_fitting:values[1],outfit:values[2]});
    p.refreshGear();
    p.boardMesh.visible=p.root.visible=true;
    p.root.position.copy(pos);p.root.rotation.set(0,yaw,0);
    const bank=angle==='carve'?.72:angle==='bank'?-.98:0;
    p.bodyTilt.position.set(0,0,0);
    p.bodyTilt.rotation.set(0,0,-bank*.5);
    p.boardMesh.rotation.copy(p.bodyTilt.rotation);
    p.boardMesh.position.set(0,-.06,0).applyQuaternion(p.boardMesh.quaternion);
    const tailoring={
      bag:['hips',-2.9,.015,1.22,.091,27],fall:['hips',-1.75,-.071,1.41,.18,36],
      shoulder:['chest',.918,.121,.935,.28,32],tailor:['chest',2.49,.003,1.79,.79,36],
      collar:['chest',-.24,.126,1.14,.041,27],cape:['chest',3.48,-.002,1.81,.14,28],
      face:['head',0,.16,.72,.018,32],temple:['head',1.11,.159,.65,.037,34],
      nape:['head',-2.69,.156,.78,.048,34],helm:['head',-.42,.216,.61,.36,33],
      seam:['armL',1.1,-.042,.81,.16,33],right:['armR',-.92,-.04,.82,.145,32],
      belt:['hips',.47,.034,1.13,.09,29],boots:['shinL',.51,-.067,1.21,-.05,31],
      hand:['handL',.32,-.034,.88,.13,28],uniform:['hips',.34,.23,2.07,.10,36]
    }[angle];
    p.bodyTilt.visible=!!tailoring||['ride','feet','sole','turn','carve','bank','back','ahead','chase'].includes(angle);
    Object.assign(w.anim,{mode:'board',speed:0,action:'',grounded:true,lean:bank,pitch:0,wind:1.2,lookYaw:0,lookPitch:0});
    w.time=3.28;
    for(let i=0;i<28;i++)w.update(1/30);
    const [theta,height,distance,pitch,fov,off=0]=tailoring?.slice(1)??{
      ride:[1.08,.69,3.62,.27,34],back:[3.65,.676,3.5,.39,34],ahead:[-.4,.64,3.28,.31,36],
      turn:[-1.23,.762,3.74,.26,32],carve:[-.72,.73,3.7,.01,34],bank:[.45,.61,3.64,.35,34],
      chase:[3.28,.55,4.35,1.49,43],feet:[-1.22,.21,1.47,.24,39],sole:[1.57,.112,1.47,.026,31],
      side:[1.46,-.03,2.77,.53,32],bow:[.71,0,1.83,.65,34,.23],tail:[-2.48,0,1.52,.5,35,-.46],
      deck:[1.572,0,.03,2.86,32],bottom:[-1.52,-.09,1.88,-1.29,40],
    }[angle];
    const a=yaw+theta;
    if(tailoring)w.rig.bone(tailoring[0]).getWorldPosition(at);
    else at.copy(pos);
    at.y+=height;
    at.x+=Math.sin(yaw)*off;at.z+=Math.cos(yaw)*off;
    from.set(at.x+Math.sin(a)*distance,at.y+pitch,at.z+Math.cos(a)*distance);
    const cam=e.camera;
    cam.position.copy(from);cam.lookAt(at);cam.near=.035;
    cam.fov=fov*(innerWidth<innerHeight?1.60:1);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    e.shadowFocus.copy(at);g.sky.update(cam.position);g.world.update(cam.position);
    e.time=3.11;e.render(0);
    let tris=0,meshes=0;
    p.boardMesh.traverseVisible(q=>{if(q.geometry){meshes++;tris+=(q.geometry.index?.count??q.geometry.attributes.position.count)/3}});
    const feet=p.bodyTilt.visible?[footBounds('footL'),footBounds('footR')]:null;
    return {name,angle,tris,meshes,feet,rider:(m.geometry.index?.count??m.geometry.attributes.position.count)/3,patch:r.boardPatch,fitting:r.boardFitting,outfit:r.outfit};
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
    const row=await p.eval('boardStand('+JSON.stringify(name)+','+JSON.stringify(angle)+')');
    if(errors.length)throw Error(errors.join('\n').slice(-1000));
    const stem=name+'-'+angle+'-'+view;
    records.push(row);
    fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(width,height,1,96));
    console.log(stem,row.tris,row.meshes,JSON.stringify(row.feet));
  }
  fs.writeFileSync(join(out,'boards-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
}finally{p.close();await closeSession(id)}
