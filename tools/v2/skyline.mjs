// Quick views from navigable space, without resetting the game between them.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [url,folder,views='d',look='plum',only=''] = process.argv.slice(2);
if(!folder||!['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname))throw Error('Local builds only');
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
fs.mkdirSync(folder,{recursive:true});
const id='sky-air-'+process.pid,p=await connect(await browserUrlAsync(id));
const errors=[];
p.on(m=>{if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description||'exception');if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '))});
const cameras=[
  ['moss-first',[-6.4,2,13.46],[-3.46,.747,1.8],58,'mossback'],
  ['moss-turn',[-3.46,1.95,2.82],[3.2,1,-1.5],61,'mossback'],
  ['heights-east',[207,367,113],[182,359,108],69],
  ['heights-lantern',[163,360,83],[180,357,103],61],
  ['heights-bird',[175,391,115],[182,356,109],64],
  ['heights-return',[176.5,358.33,97],[186,358.21,110],62],
  ['heights-berth',[179.31,358.63,99.72],[170,357.86,92],58],
  ['heights-keel',[160,346,86],[178,356,102],59],
  ['moss-long',[145,9,124],[0,-12,-7],48,'mossback'],
  ['moss-cove',[76,-33,113],[0,-11,26],51,'mossback'],
  ['moss-hello',[39,-15,69],[15,-14,52],55,'mossback'],
  ['moss-close',[33,-18,54],[20,-15,53],52,'mossback'],
  ['moss-under',[-24,-66,93],[0,-23,26],59,'mossback'],
  ['moss-climb',[-72,-27,-26],[-5,-12,14],62,'mossback'],
  ['moss-wake',[-73,17,-137],[0,-10,-39],61,'mossback'],
  ['moss-sun',[-148,17,105],[0,-12,-8],52,'mossback'],
  ['moss-village',[-33,23,39],[0,0,1],60,'mossback'],
  ['moss-kin',[3.3,1.86,-16.7],[0,3,13],65,'mossback'],
  ['moss-camp',[10,2.7,-20],[-5,3,-3],61,'mossback'],
  ['moss-well',[4,1,21],[0,1,14],58,'mossback'],
  ['moss-lips',[-28,-20,80],[0,-18,55],60,'mossback'],
  ['moss-tail',[26,-11,-129],[0,-15,-90],60,'mossback'],
  ['moss-fin',[72,-9,18],[16,-17,1],55,'mossback'],
  ['moss-up',[47,6,110],[0,-5,24],52,'mossback'],
  ['east',[217,343,119],[378,356,89],66],
  ['north',[52,323,-227],[119,310,-396],61],
  ['west',[-206,289,120],[-379,307,121],56],
  ['dive',[37,192,-242],[69,-17,-316],62],
  ['foam',[112,36,244],[230,21,294],60],
  ['sunrise',[-236,258,4],[-122,266,11],60],
  ['wake',[-205,259,14],[-102,261,10],52],
  ['town',[-136,282,89],[-111,261,12],53],
  ['crown',[31,486,-92],[2,336,15],64],
  ['south',[118,209,207],[128,236,327],66],
  ['vale',[-194,199,-63],[-101,269,39],58],
  ['under',[-210,30,-20],[-110,38,-50],62],
  ['edge',[-110,283,50],[-104,249,88],72],
  ['flanks',[-199,209,52],[-106,224,11],52],
  ['cellar',[-154,145,83],[-103,206,19],58],
  ['orchard',[-218,238,26],[-181,244,3],58],
  ['drift',[-100,233,-38],[7,196,-39],64],
  ['echo',[-135,388,115],[-70,399,88],54],
  ['stone',[-179,234,14],[-158,247,12],55],
  ['dock',[-174,239,59],[-148,243,47],53],
  ['homes',[-189,212,113],[-101,220,14],57],
  ['market',[-113,201,122],[-126,238,63],63],
  ['bells',[-124,354,152],[-70,373,97],51],
  ['echochime',[-104,356,102],[-69,366,99],53],
  ['hearth',[45,330,-122],[85,330,-83],63],
  ['cove',[-163,92,109],[-112,110,64],56],
  ['wood',[-117,214,170],[-75,224,119],59],
  ['rootfall',[-56,51,198],[-18,65,147],55],
  ['fall',[-55,211,-10],[8,254,-70],64],
  ['pines',[-225,251.94,.92],[-215,255.8,7],62],
  ['fir',[-226,252,2],[-224,254,9],59],
  ['apple',[-194,255,-2],[-189,254,3],62],
  ['bough',[-196,252,3],[-188,256,2],64],
  ['homeyard',[-237,253,-2],[-205,253,7],55],
  ['green',[-106,255.6,51],[-96,259,46],66],
  ['down',[-119,274,57],[-119,251,48],46],
  ['lantern',[-95,252,139],[-86,251,120],64],
  ['roses',[-151,251,143],[-159,251,161],63],
  ['foliage',[-105,261,59],[-126,255,42],51],
  ['roofline',[-243,253,-3],[-190,253,4],56],
  ['hills',[-222,263,7],[-161,257,7],53],
];
const start=()=>{
  const g=__dbg.game,e=g.engine,c=e.camera,hero=g.player;
  __media.freeze();
  g.hud.root.style.display='none';
  const start=hero.pos.clone().set(-232,251,.2);
  if(hero.resetRide)hero.resetRide(start,.5);
  else hero.teleport(start,.5);
  for(let i=0;i<5;i++)g.frame(1/30);
  hero.root.visible=false;
  window.renderView=(a,b,f,anchor)=>{
    if(anchor){
      const mover=g.sites.get(anchor).anchor;
      a=mover.localToWorld(c.position.clone().set(...a)).toArray();
      b=mover.localToWorld(c.position.clone().set(...b)).toArray();
    }
    c.position.set(...a);c.lookAt(...b);c.near=.1;c.fov=f+(innerWidth<innerHeight?20:0);
    c.updateProjectionMatrix();c.updateMatrixWorld(true);
    e.shadowFocus.copy(c.position);
    g.sky.update(c.position);g.world.update(c.position);
    g.zone.npcs.update(0,hero.pos,c.position,null);
    e.time=7.6;e.render(0);
    return {passes:e.passes,info:[e.renderer.info.render.calls,e.renderer.info.render.triangles],device:e.renderer.getContext().getError()};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
  for(const view of views){
    const [w,h,dpr]={d:[1440,900,1],p:[402,874,2],l:[874,402,2]}[view];
    const rows=[];
    await p.viewport(w,h,dpr);
    await p.open(url.replace(/\/$/,'')+'/?media&fresh&nogov&tier='+(view==='d'?'desktop':'phone')+'&look='+look);
    await p.eval('new Promise((ok,fail)=>{let i=0; const ready=()=>window.__dbg?.game?ok(1):++i>135?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
    await p.eval('('+start+')()');
    for(const [name,a,b,f,anchor] of cameras){
      if(only&&!only.split(',').includes(name))continue;
      const stem=name+'-'+view;
      const row=await p.eval('renderView(...'+JSON.stringify([a,b,f,anchor])+')');
      if(errors.length)throw Error(errors.join(' ').slice(-2000));
      if(row.device)throw Error('GL error '+row.device);
      rows.push({stem,...row});console.log(stem,row.info.join(' '));
      fs.writeFileSync(join(folder,stem+'.jpg'),await p.shot(w,h,1,94));
    }
    fs.writeFileSync(join(folder,'skyline-'+view+'.json'),JSON.stringify(rows,null,2)+'\n');
  }
} catch(e){console.log(errors.join('\n').slice(-1400));throw e}finally{p.close();await closeSession(id)}
