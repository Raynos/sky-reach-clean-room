// Hold the same pointer across the loading screen and the first view.
// Use a fresh local profile and the bare game URL, never a player's origin.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [url,out,views='dpl',phase='early']=process.argv.slice(2);
assert(['early','overlap'].includes(phase));
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required');
await mkdir(out,{recursive:true});
const id='arrival-'+process.pid;
const p=await connect(await browserUrlAsync(id)),errors=[],messages=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
p.on(m=>{
  if(m.method==='Runtime.consoleAPICalled')messages.push([m.params.type,...m.params.args.map(a=>a.value)]);
  if(m.method==='Network.responseReceived' && m.params.response.status>=400)
    errors.push([m.params.response.status,new URL(m.params.response.url).pathname]);
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '));
});
try{
  await p.send('Network.enable');
  await p.initScript(`(()=>{
    const record=window.arrivalRecord=[];
    for(const type of ['pointerdown','passkite','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture']){
      addEventListener(type,e=>record.push({ms:Math.round(performance.now()),type,id:e.pointerId??e.detail?.pointerId,
        paper:!!document.getElementById('arrival'),silk:!!document.querySelector('.tt.wind-title'),
        target:e.target.closest?.('#arrival')?'paper':e.target.closest?.('.tt.wind-title')?'silk':'other'}),true);
    }
  })()`);
  if(phase==='overlap'){
    // A real input can arrive in a one-frame interval between the two views.
    // Hold the next paint and its 100 ms fallback until pointerdown so that
    // even a busy CDP connection exercises this branch. Never change input,
    // capture, or the game state. Give up the hold after two seconds.
    await p.initScript(`(()=>{
      const frame=requestAnimationFrame.bind(window), timer=setTimeout.bind(window);
      const waiting=()=>document.querySelector('#arrival') && document.querySelector('.tt.wind-title');
      const hold=run=>{
        const release=()=>{if(sent)return;sent=true;run()};
        let sent=false;
        addEventListener('pointerdown',release,{once:true,capture:true});
        timer(release,2000);
      };
      window.requestAnimationFrame=callback=>frame(t=>{
        if(waiting() && !arrivalRecord.some(e=>e.type==='pointerdown'))hold(()=>frame(callback));
        else callback(t);
      });
      window.setTimeout=(fn,ms,...args)=>{
        if(ms===100 && waiting() && typeof fn==='function'){
          return timer(()=>{
            if(waiting() && !arrivalRecord.some(e=>e.type==='pointerdown'))hold(()=>timer(fn,0,...args));
            else fn(...args);
          },ms);
        }
        return timer(fn,ms,...args);
      };
    })()`);
  }
  for(const v of views){
    messages.length=0;
    const [w,h,d]={p:[402,874,2],l:[874,402,2],d:[1440,900,1],s:[355,711,2],m:[667,375,2]}[v];
    const touch=d===2;
    const shoot=async name=>writeFile(join(out,v+'-'+name+'.jpg'),await p.shot(w,h,1/d,94));
    const point=(mode,u=.68,b=.34)=>{
      const x=w*u,y=h*b;
      return touch?p.send('Input.dispatchTouchEvent',{type:['touchStart','touchMove','touchEnd'][mode],touchPoints:mode===2?[]:[{x,y,id:9}]}):
        p.send('Input.dispatchMouseEvent',{type:['mousePressed','mouseMoved','mouseReleased'][mode],x,y,buttons:mode===2?0:1,button:'left',clickCount:mode===1?0:1});
    };
    await p.viewport(w,h,d);
    await p.send('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:5});
    await p.open(url);
    // Exercise the narrow interval when the title is mounted behind the last
    // loading frame. A fast system can dispatch the first input this late.
    if(phase==='overlap')await p.eval(`new Promise(resolve=>{
      const mounted=()=>document.querySelector('.tt.wind-title');
      if(mounted())return resolve(true);
      const observer=new MutationObserver(()=>{
        if(mounted()){observer.disconnect();resolve(true)}
      });
      observer.observe(document.body,{childList:true,subtree:true});
    })`,60000);
    await point(0);
    await shoot('first');
    await p.eval('new Promise((ok,fail)=>{let i=0;const ready=()=>document.querySelector(".tt.wind-title")&&!document.querySelector("#arrival")?ok(1):++i>300?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
    await point(1,.78,.42);
    await wait(1300);
    await shoot('held');
    const holds=await p.eval("document.querySelector('.tt.wind-title').classList.contains('tugged')");
    await point(2,.78,.42);
    await wait(950);
    await shoot('ready');
    const events=await p.eval('window.arrivalRecord');
    const started=events.find(e=>e.type==='pointerdown');
    await writeFile(join(out,v+'-events.json'),JSON.stringify({view:v,phase,events,messages,errors},null,2)+'\n');
    assert(started?.paper && started.target==='paper','Press missed the paper on '+v);
    if(phase!=='early')assert(started.silk,'Title still absent on '+v);
    assert(events.some(e=>e.type==='passkite' && e.id===started.id),'Active pointer never transferred on '+v);
    assert(events.some(e=>e.type==='pointermove' && e.target==='silk' && e.id===started.id),'Lost pointer on the 3D title on '+v);
    assert.equal(holds,true,'Pointer did not cross from paper to silk on '+v);
    assert.deepEqual(errors,[]);
    console.log(v,'continuous drag, no errors');
    await p.send('Input.dispatchKeyEvent',{type:'keyDown',code:'Enter',key:'Enter',windowsVirtualKeyCode:13});
    await p.send('Input.dispatchKeyEvent',{type:'keyUp',code:'Enter',key:'Enter',windowsVirtualKeyCode:13});
    await wait(1460);
    assert.equal(await p.eval("!!document.querySelector('.tt.wind-title')"),false);
    await shoot('road');
    assert.deepEqual(errors,[]);
  }
}finally{p.close();await closeSession(id)}

