// Local staged lenses for comparisons. One disposable agent-browser session,
// fresh in memory, never imports saves from the operator's profile.
// node tools/v2/frames.mjs http://localhost:5278 shots/build [look] [dpl] [name,...]
import { connect, browserUrlAsync, closeSession } from '../media/cdp.mjs';
import fs from 'node:fs';
import { join } from 'node:path';
const [url, dest, look = 'plum', views = 'dpl', names=''] = process.argv.slice(2);
if (!url || !dest || !['localhost','127.0.0.1','[::1]'].includes(new URL(url).hostname)) throw Error('Supply a local game URL and output directory');
if (!['plum','paper','tide'].includes(look)) throw Error('Choose plum, paper or tide for the lighting');
const source = name => fs.readFileSync(new URL('../media/'+name+'.js', import.meta.url), 'utf8');
const session = 'sky-painter-'+process.pid;
const viewport = {p:[402,874,2], l:[874,402,2], d:[1440,900,1]};
const list = names ? names.split(',') : [...source('shots').matchAll(/^  GD\('([^']+)'/gm)].map(m=>m[1]);
const rows = [];
fs.mkdirSync(dest,{recursive:true});
const p = await connect(await browserUrlAsync(session));
try {
  const inject = source('runner')+'\n'+source('adapter')+'\n;(()=>{'+source('shots')+'\nMEDIA.shots=MEDIA_SHOTS;})();';
  await p.initScript('window.__MEDIA_OPTS={touch:false,virtualNow:true,fresh:false};\n'+source('init'));
  const errors=[];
  p.on(m=>{
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && m.params.type==='error')errors.push(m.params.args.map(x=>x.value).join(' '));
  });
  for(const view of views){
    const [w,h,dpr]=viewport[view], phone=view!=='d';
    await p.viewport(w,h,dpr);
    await p.send('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5});
    for(const name of list){
      const id=name.includes('/')?name:'golden/'+name;
      const stem=name.replaceAll('/','_')+'-'+view;
      const q='?media&fresh&nogov&tier='+(phone?'phone':'desktop')+'&look='+look;
      await p.open(url.replace(/\/$/,'')+'/'+q);
      await p.eval(inject);
      const status=await p.eval(`MEDIA.start(${JSON.stringify(id)},'${view}',{fast:true,real:3}),MEDIA.done`,45000);
      if(status!=='done'||errors.length)throw Error(stem+' '+status+' '+await p.eval('MEDIA.error')+' '+errors.join('; ').slice(-800));
      const data=await p.eval(`(()=>{const g=__dbg.game,e=g.engine;return {...__dbg.stats(),tier:e.quality.name,passes:e.passes,player:g.player.pos.toArray(),lens:e.camera.position.toArray(),fov:e.camera.fov,clock:g.time}})()`);
      const row={stem,look,...data};
      rows.push(row);
      fs.writeFileSync(join(dest,stem+'.jpg'),await p.shot(w,h,1/dpr,92));
      fs.writeFileSync(join(dest,'frames.json'),JSON.stringify(rows,null,2)+'\n');
      console.log(stem,data.tier,data.calls,data.tris)
    }
  }
} finally { p.close();await closeSession(session) }
