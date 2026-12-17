// Examine actual forward draws for the level's packed material attributes.
// No input, character or save mutation outside the temporary studio.
import {browserUrlAsync, closeSession, connect} from '../media/cdp.mjs';
import {writeFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';

const [site, destination, layout='desktop'] = process.argv.slice(2);
const sizes = {desktop:[1440,900,1],portrait:[402,874,2],landscape:[874,402,2]};
assert(site && destination && Object.hasOwn(sizes,layout) &&
  ['localhost','127.0.0.1','[::1]'].includes(new URL(site).hostname),
  'Use a local studio URL, a destination JSON file and a layout');
const start = new URL(site);
start.search = '?studio=world';
const session = 'reach-finish-'+process.pid;
const p = await connect(await browserUrlAsync(session));
const errors = [];
p.on(m=>{
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a=>a.value));
});

function watch(){
  const {scene,camera,renderer} = __dbg.game.engine;
  const draw = renderer.renderBufferDirect;
  const bySource=new Map(), attributes=new WeakMap();
  const hash = code=>{
    let x=2166136261;
    for(let i=0; i<code.length; i++) x=Math.imul(x^code.charCodeAt(i),16777619);
    return (x>>>0).toString(16).padStart(8,'0');
  };
  const families = ['plain','grass','rock','foliage','glow','water','path','metal'];
  const shaderKey = material=>{
    const id=material.id;
    if(!bySource.has(id)){
      const code=(material.vertexShader||'')+'\n'+(material.fragmentShader||'');
      const name=material.name||material.type;
      bySource.set(id,name+'-'+hash(code));
    }
    return bySource.get(id);
  };
  const packed = geom=>{
    const at=geom.attributes?.aMat;
    if(!at || !(at.array instanceof Uint8Array) || at.itemSize!==4) return [];
    const saved=attributes.get(at);
    if(saved?.version===at.version)return saved.values;
    const used=new Uint8Array(256);
    for(let a=at.array,i=0;i<a.length;i+=4)used[a[i]]=1;
    const values=[];
    used.forEach((yes,code)=>{if(yes)values.push(families[code>>5]+'/'+(code&31))});
    attributes.set(at,{version:at.version,values});
    return values;
  };
  const bucket=()=>({sources:new Set(),materials:new Set(),shapes:new Set(),finishes:new Set(),draws:0});
  let views=bucket();
  const shadows=bucket();
  const add=(b,geom,mat)=>{
    b.draws++;
    b.materials.add(mat.id);
    b.sources.add(shaderKey(mat));
    if (b.shapes.has(geom.id)) return;
    b.shapes.add(geom.id);
    if (mat.uniforms?.uSwayScale) for(const code of packed(geom))b.finishes.add(code);
  };
  const report=b=>({calls:b.draws,shapes:b.shapes.size,materials:b.materials.size,
    shaders:[...b.sources].sort(),finishes:[...b.finishes].sort()});
  renderer.renderBufferDirect=function(cam,s,geom,mat,...tail){
    const value=draw.call(this,cam,s,geom,mat,...tail);
    if(cam===camera && scene===s)add(views,geom,mat);
    if(cam!==camera && scene===s)add(shadows,geom,mat);
    return value;
  };
  window.finishPass={
    reset:()=>{views=bucket()},
    read:()=>report(views),
    finish:()=>{
      renderer.renderBufferDirect=draw;
      const resident=bucket(), structure={};
      scene.traverse(o=>{
        if (!o.geometry || !o.material) return;
        for(const mat of [o.material].flat())if(mat){
          add(resident,o.geometry,mat);
          const key=shaderKey(mat);
          if(!structure[key]){
            const uniforms=Object.keys(mat.uniforms||{}).sort();
            structure[key]={uniforms,example:o.name||o.parent?.name||'',objects:0};
          }
          structure[key].objects++;
        }
      });
      return {...report(resident),structure,shadows:report(shadows)};
    },
  };
  return [...document.querySelectorAll('[data-scene]')].map(b=>b.dataset.scene);
}

try{
  await p.viewport(...sizes[layout]);
  if(layout!=='desktop')await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await p.open(start.href);
  for (let i=0; i<320 && !await p.eval("!!document.querySelector('.st-head')"); i++) await wait(100);
  const scenes=await p.eval('('+watch+')()');
  assert(scenes.length>1);
  const rows={};
  const tap=async code=>{
    for(const type of ['keyDown','keyUp']){
      await p.send('Input.dispatchKeyEvent',{type,key:code.toLowerCase(),code:'Key'+code});
      if(type==='keyDown') await wait(78);
    }
  };
  for(const scene of scenes.filter(id=>id!=='hunts').concat('hunts')){
    assert(/^[a-z]+$/.test(scene));
    await p.eval(`document.querySelector('[data-scene="${scene}"]').click()`);
    await wait(690);
    await p.eval('finishPass.reset()');
    await wait(860);
    const r=await p.eval('finishPass.read()');
    console.log(scene,r.shapes,r.materials,r.finishes.length);
    assert(r.shapes>0 && r.finishes.length>0);
    rows[scene]=r;
    if(scene==='meadow'){
      await p.eval('finishPass.reset()');
      await tap('G');
      for(let j=0;j<17;j++){await tap('K');await wait(221)}
      rows.ram=await p.eval('finishPass.read()');
    }
    if(scene==='heights'){
      await p.eval('finishPass.reset()');
      await p.send('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW'});
      await wait(1550);
      await p.send('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW'});
      await wait(2000);
      rows.strings=await p.eval('finishPass.read()');
      await p.eval("document.querySelector('[data-take=song]').click()");
      await wait(470);
      await p.eval('finishPass.reset()');
      await tap('F');
      await wait(4210);
      rows.horn=await p.eval('finishPass.read()');
    }
    if(scene==='crown'){
      await p.eval('finishPass.reset()');
      await tap('G');
      await wait(3980);
      rows.harrow=await p.eval('finishPass.read()');
    }
  }
  // The water in the shepherds’ trough is unique to Skyfold.
  // Use Wick’s Iron Brute posting to reach the pasture.
  await p.eval("document.querySelector('.hunt-card:last-child').click()");
  await wait(330);
  await p.eval("document.querySelector('.hunt-copy .mbx.gold').click()");
  await wait(480);
  await p.eval("document.querySelector('[data-do=trail]').click()");
  await wait(230);
  await p.eval('finishPass.reset()');
  await wait(1550);
  rows.skyfold=await p.eval('finishPass.read()');
  assert(rows.skyfold.shapes>0);
  const resident=await p.eval('finishPass.finish()');
  const union=key=>[...new Set(Object.values(rows).flatMap(s=>s[key]))].sort();
  const shaders=union('shaders'),finishes=union('finishes');
  const unseen=resident.finishes.filter(x=>!finishes.includes(x));
  const shadowOnly=resident.shadows.shaders.filter(x=>!shaders.includes(x));
  const dormant=resident.shaders.filter(x=>!shaders.includes(x)&&!shadowOnly.includes(x));
  const unobserved=Object.fromEntries(dormant.map(key=>[key,resident.structure[key]]));
  console.log('Shader sources',shaders.length,'finishes',finishes.length,'unseen',unseen,'resident shaders not sampled',dormant.length);
  await writeFile(destination,JSON.stringify({layout,finishes,unseen,shaders,shadowOnly,unobserved,rows,errors},null,2)+'\n');
  assert.deepEqual(errors,[]);
} finally {
  p.close();
  await closeSession(session);
}
