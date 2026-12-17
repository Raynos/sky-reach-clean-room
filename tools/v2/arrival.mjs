// Hold the same pointer across the loading screen and the first view.
// Use a fresh local profile and the bare game URL, never a player's origin.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [url,out,views='dpl']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname))throw Error('Local build and output folder required');
await mkdir(out,{recursive:true});
const id='arrival-'+process.pid;
const p=await connect(await browserUrlAsync(id)),errors=[];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
p.on(m=>{
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value).join(' '));
});
try{
  for(const v of views){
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
    assert.equal(holds,true,'Pointer did not cross from paper to silk on '+v);
    assert.deepEqual(errors,[]);
    console.log(v,'continuous drag, no errors');
    await p.send('Input.dispatchKeyEvent',{type:'keyDown',code:'Enter',key:'Enter',windowsVirtualKeyCode:13});
    await p.send('Input.dispatchKeyEvent',{type:'keyUp',code:'Enter',key:'Enter',windowsVirtualKeyCode:13});
    await wait(1460);
    assert.equal(await p.eval("!!document.querySelector('.tt.wind-title')"),false);
    await shoot('road');
  }
}finally{p.close();await closeSession(id)}

