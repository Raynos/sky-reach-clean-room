// Staged local art review. Change only the disposable save. The actors,
// quest scenery, shaders, waves and anchors are the shipped ones.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,out,shots='wick,case,ora,clock,kite',view='d',flags='after']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required.');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(out,{recursive:true});
const id='souvenirs-'+process.pid,p=await connect(await browserUrlAsync(id)),errors=[],records=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description)});
const prepare=()=>{
  const g=__dbg.game,z=g.zone,p=g.player,e=g.engine,r=g.rpg,s=g.sites;
  __media.freeze();
  g.hud.root.style.display='none';
  const v=(x=0,y=0,z=0)=>p.pos.clone().set(x,y,z);
  const deck=z.kitewick.node,render=e.render;
  const shrine=s.get('mossback').anchor;
  const framed=(centre,yaw)=>({localToWorld:pt=>pt.applyAxisAngle(v(0,1,0),yaw).add(centre)});
  const cat=framed(z.pt('smugglers_hollow',-10.236,16.729,.183),2.312);
  const cart=framed(z.pt('millstone',1.5,-1.5),.3);
  const net=s.pos('nan_landing_net');
  const fell=z.pt('goatfell',-4,-2,.011);
  let goat;
  const mast=e.scene.getObjectByName('White signal • lower for distress');
  const house=framed(z.pt('heights_dock',-5.5,-7),Math.PI+.7);
  const tower=z.pt('heights_dock',0,0);
  const cameras={
    dial:[house,[0,5.071,2.5],[-.36,4.38,7.64],39],
    bell:[house,[0,2.982,2.5],[-1.12,1.857,10.34],46],
    shore:[house,[0,2.281,2.5],[-1.048,1.765,6.517],46],
    masthead:[tower,[0,12,0],[4.152,10.862,-15.271],44],
    brazier:[tower,[0,12.43,0],[2.191,17.621,9.528],59],
    duties:[tower,[.491,1.492,-1.918],[2.056,1.691,-6.715],56],
    ensign:[mast,[-.581,-.11,.891],[-3.171,-.736,.167],34],
    pennant:[mast,[-.581,-.11,.891],[3.117,.203,1.541],33],
    watch:[mast,[-.83,-2.86,.37],[-11.56,1.721,8.61],44],
    cat:[cat,[0,1.243,.265],[.359,1.562,1.543],38],
    passenger:[cat,[0,1.087,.166],[-.711,1.638,2.354],43],
    crate:[cat,[-.129,1.743,0],[1.324,2.17,5.22],54],
    alley:[cat,[0,1,.06],[-4.46,3.173,7.442],54],
    secret:[cat,[.115,2.1,0],[4.974,4.119,-5.451],57],
    dell:[cart,[0,2.48,1.215],[.392,2.214,3.281],44],
    cart:[cart,[0,1.711,1.1],[3.129,2.46,5.9],45],
    dent:[cart,[-.671,2.328,1.21],[-.341,2.32,2.038],42],
    goat:[fell,[0,.953,.45],[.949,.73,2.55],42],
    ribbon:[fell,[0,.686,.751],[-.534,.454,1.832],35],
    cove:[net,[0,4.433,3.362],[12.94,12.16,-18.64],50],
    hoist:[net,[0,.74,0],[.056,11.718,-3.491],49],
    low:[net,[0,-.174,0],[6.62,-2.625,-7.63],47],
    below:[net,[0,.578,-.37],[1.009,3.196,-10.347],42],
    first:[z.pt('lanternwood',-15,-11,.8),[-1.751,1.545,1.12],[2.28,2.17,-4.778],48],
    road:[z.pt('lanternwood',-15,-11,.8),[-6,1.976,8.27],[2.64,1.473,-3.68],66],
    lamps:[z.pt('lanternwood',-15,-11,.8),[-12,3.368,15.141],[-.741,2.938,2.871],55],
    woven:[z.pt('lanternwood',-15,-11,.8),[-26,5.1,27.72],[-16,6.1,19],54],
    bill:[z.pt('crows_perch',0,0),[1.3,2.563,-.77],[4.17,2.837,.795],48],
    walk:[z.pt('crows_perch',0,0),[8,4.166,-4.2],[2.981,1.987,-1.733],55],
    signal:[z.pt('crows_perch',0,0),[0,2.417,0],[7.74,4.1,3.319],52],
    climb:[z.pt('crows_perch',0,0),[4,4.961,-1],[7.41,17.944,10.2],59],
    peak:[z.pt('crows_perch',0,0),[6,2.174,-3.17],[14.561,9.558,-8.101],53],
    call:[z.pt('crows_perch',0,0),[0,2.3,0],[3.4,12.714,15.96],48],
    beacon:[z.pt('crows_perch',0,0),[0,4.8,0],[-6.523,7.13,5.966],53],
    scale:[z.pt('crows_perch',0,0),[4,4.56,-4],[9.5,26.73,-5.67],49],
    perch:[z.pt('crows_perch',0,0),[0,2.6,0],[7.56,2.82,-6.835],47],
    coals:[z.pt('crows_perch',0,0),[0,3.2,0],[3.612,2.79,-2.981],47],
    torch:[z.pt('crows_perch',0,0),[0,3.6,0],[3.612,4.735,-2.981],47],
    snuff:[z.pt('crows_perch',0,0),[0,2.2,0],[4.53,8.642,-5.67],41],
    path:[z.pt('crows_perch',0,0),[10,1,-5],[1.6,4.447,2.439],67],
    rack:[shrine,[5.45,1.516,-3.81],[5.7,2.515,-.549],44],
    beak:[shrine,[5.45,2.13,-3.81],[5.645,2.711,-3.042],44],
    swoop:[shrine,[3.7,3,-2.93],[-.819,1.476,1.357],54],
    camp:[shrine,[4.11,2,-2.104],[6.271,2.313,5.13],55],
    orbit:[shrine,[3.497,3.2,-3],[-2.1,9.432,-.07],61],
    flare:[shrine,[3.53,4.64,-2.127],[2.432,1.863,.848],63],
    bluff:[z.pt('windfall',24.5,-13,1.2),[0,0,0],[-7.5,4.812,5.12],51],
    feet:[z.pt('windfall',24.5,-13,1.2),[0,0,0],[3.5,2.812,4.12],51],
    pim:[z.pt('windfall',26.89,-14.3,1.523),[0,.06,0],[-2.272,-.633,2.318],45],
    paper:[z.pt('windfall',26.89,-14.3,1.523),[-.552,.303,-.41],[-1.194,.275,.416],41],
    tower:[z.pt('windfall',26.89,-14.3,1.523),[.5,.12,.09],[-5.765,-.833,4.91],51],
    wick:[deck,[11.96,1.635,8.605],[11.756,1.872,6.879],41],
    case:[deck,[11.91,1.785,9.03],[10.71,2.234,4.713],43],
    corner:[deck,[13.29,2.368,7.27],[8.16,2.94,3.589],49],
    ora:[deck,[-6.52,2.49,3.79],[-5.371,1.885,-.46],43],
    note:[deck,[-6.55,2.818,3.741],[-5.22,2.47,2.201],38],
    clock:[deck,[14.128,1.86,6.14],[11.41,1.85,5.87],43],
    kite:[deck,[2.376,8.691,-4.006],[-3.459,7.028,3.209],44],
    launch:[deck,[0,6,0],[13.1,9.622,16.71],58],
  };
  ;[[10,-14],[-18.31,-11.14],[18,10],[-6,22],[-24,12]].forEach(([x,y],i)=>{
    const t=z.face(x,y,1.5,1.5)-1.149;
    const base=z.pt('lanternwood',x,y);
    const X=.977*Math.cos(t),Z=-.977*Math.sin(t);
    cameras['lantern'+i]=[base,[X,2.785,Z],[X+Math.sin(t+.655)*2.712,2.59,Z+Math.cos(t+.655)*2.712],44];
  });
  window.study=(name,flags)=>{
    const after=flags!=='before',all=flags==='all';
    if(['masthead','brazier'].includes(name)){
      for(const id of ['ember','gale','echo'])r.core.setFlag('lit:shrine_'+id,Number(after));
    }
    const award=name.startsWith('badge-')?name.slice(6):'goat_rare';
    for(const id of ['ora_chimes_arranged','dell_bells_returned','pim_vista_sketches','fenn_lantern_shortcut',
       'brisa_post_delivered','ferry_crew_rescued','quill_passage_open','nan_nets_rehung','suli_flock_repaired','hesk_home_light']){
      r.core.setFlag(id,Number(after));
    }
    if(after && !r.flag('lit:crows_brazier') && ['perch','coals','torch','snuff','path','bill','climb','signal','walk','peak','beacon','scale','call'].includes(name))s.interactable('crows_brazier').onUse();
    if(all&&!r.quests.isComplete('mq09'))r.core.state.quests.completed.push('mq09');
    const found=(kind,count)=>r.core.state.collectibles[kind]=Array.from({length:after?count:0},(_,i)=>kind+'_'+(i+1));
    found('chime',all?30:9);
    found('vista',all?8:5);
    r.core.setFlag('village_kite',after?1:0);
    r.core.setFlag('brisa_post_ms',after?flags==='slow'?70377:43601:0);
    if(after){r.keepsakes.earn(award);if(!r.keepsakes.hangTrophy(award))throw Error(award);}
    const [origin,to,from,fov]=cameras[name.startsWith('badge-')?'wick':name];
    if(origin===mast)r.core.setFlag('board_patch',flags==='all'?3:1);
    const world=(offset)=>origin.isVector3?origin.clone().add(v(...offset)):origin.localToWorld(v(...offset));
    const start=world(to);
    const catShot=origin===cat;
    p.resetRide(catShot?world([0,1,2.21]):start.clone().add(v(0,1,.5)),1);
    if(origin===fell){
      if(!goat)goat=g.combat.spawnOne('goat',fell,3,{spawnId:'goatfell_goats'});
      goat.pos.copy(fell);goat.yaw=0;goat.state='idle';goat.stateTime=1;
    }
    for(let j=0;j<(catShot?32:name==='signal'||name==='call'||origin===tower?48:4);j++){
      e.render=()=>{};try{g.frame(1/30);}finally{e.render=render;}
    }
    if(origin===fell){
      goat.pos.copy(fell);goat.yaw=0;goat.state='idle';goat.stateTime=1;
      g.enemyViews.update(0,world(from));
    }
    p.root.visible=false;
    const at=world(to),cam=e.camera;
    z.npcs.update(.03,at,world(from),null);
    cam.position.copy(world(from));cam.lookAt(at);
    cam.near=.032;cam.fov=fov*(innerWidth<innerHeight?1.63:1);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    e.shadowFocus.copy(at);
    g.sky.update(cam.position);g.world.update(cam.position);e.time=name==='torch'?4.181:3.11;e.render(0);
    return {name,flags,award:r.keepsakes.trophy,at:at.toArray(),from:cam.position.toArray(),time:z.time,level:r.level};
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
    const stem=name+'-'+flags+'-'+view;
    records.push(row);
    fs.writeFileSync(join(out,stem+'.jpg'),await p.shot(width,height,1,94));
    console.log(stem);
  }
  fs.writeFileSync(join(out,'study-'+flags+'-'+view+'.json'),JSON.stringify(records,null,2)+'\n');
}finally{p.close();await closeSession(id)}
