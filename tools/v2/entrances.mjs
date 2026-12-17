// Open each published workshop link at the local journal and compare
// the pressed scene and take to what the link actually asked for.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import {setTimeout as wait} from 'node:timers/promises';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const [journal,destination,scope='all'] = process.argv.slice(2);
const base = new URL(journal);
assert(['localhost','127.0.0.1','[::1]'].includes(base.hostname) && destination);
const session='sky-entrances-'+process.pid;
const page=await connect(await browserUrlAsync(session));
const errors=[],results=[];
page.on(m=>{
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '));
});
try{
  await page.viewport(874,402,2);
  await page.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.open(base.href);
  const links=await page.eval(`[...document.querySelectorAll('#areas button')].flatMap(btn=>{
    btn.click();
    return [...document.querySelectorAll('#alternatives a')].map(a=>a.href);
  })`);
  assert(links.length>0);
  assert(new Set(links).size===links.length);
  for(const link of links){
    const target=new URL(link),q=target.searchParams,scene=q.get('studio');
    assert(target.origin===base.origin && scene);
    if(scope!=='all' && scope!==scene && scope!==q.get('variant'))continue;
    const take=q.get('variant')??q.get('look');
    await page.open(target.href);
    let actual;
    for(let i=0;i<270;i++){
      actual=await page.eval(`(()=>{
        const a=document.querySelector('[data-scene][aria-pressed=true]');
        const b=document.querySelector('[data-take][aria-pressed=true]');
        return a && {scene:a.dataset.scene,take:b?.dataset.take??null,query:location.search};
      })()`);
      if(actual)break;
      await wait(100);
    }
    const query=new URLSearchParams(actual?.query);
    const ok=actual?.scene===scene && actual?.take===take && query.get('studio')===scene &&
      (!take || query.get(scene==='light'?'look':'variant')===take);
    results.push({requested:target.search,actual,ok});
    console.log(results.length,scene,take,ok?'ok':JSON.stringify(actual));
  }
  await writeFile(destination,JSON.stringify({results,errors},null,2)+'\n');
  assert(results.length>0);
  assert.deepEqual(errors,[]);
  assert(results.every(r=>r.ok),'A link opened a different trial');
}finally{page.close();await closeSession(session)}
