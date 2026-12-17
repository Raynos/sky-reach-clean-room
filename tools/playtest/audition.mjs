// Audition every declared effect in the running browser mix. Isolate the
// individual voice before the mixer for onset detection. No sound files.
import {browserUrlAsync,closeSession,connect} from '../media/cdp.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import assert from 'node:assert/strict';

const [site, destination] = process.argv.slice(2);
assert(site && destination && ['localhost','127.0.0.1','[::1]'].includes(new URL(site).hostname),
  'Use a local production URL and a destination JSON file');
const source = await readFile(new URL('../../src/core/audio/types.ts',import.meta.url),'utf8');
const strings = text => [...text.matchAll(/'([^']+)'/g)].map(m=>m[1]);
const names = strings(source.split('export const SFX_NAMES = [')[1].split('] as const')[0]);
const stings = strings(source.split('export type StingKind = ')[1].split(';')[0]);
assert(names.length && stings.length);
const session = 'reach-onsets-'+process.pid;
const p = await connect(await browserUrlAsync(session));
const errors = [];
p.on(m=>{
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a=>a.value));
});

// Split the post-limiter signal into two passive time-domain analysers.
// This leaves the ordinary connection to the device intact.
function monitorOutput(){
  const base = AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(target,...params){
    const connected=base.call(this,target,...params);
    if(!window.outputChannels && this instanceof DynamicsCompressorNode && target===this.context.destination){
      const split=this.context.createChannelSplitter(2);
      base.call(this,split);
      window.outputChannels=[0,1].map(index=>{
        const meter=split.context.createAnalyser();
        meter.fftSize=16384;
        base.call(split,meter,index);
        return meter;
      });
      AudioNode.prototype.connect=base;
    }
    return connected;
  };
}

async function measure(names,stings){
  const audio = __dbg.game.menus.d.audio, ctx=audio.ctx;
  const wait = ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const results={sampleRate:ctx.sampleRate,effects:{},stings:{}};
  const channels=window.outputChannels;
  const stereo=new Float32Array(channels[0].fftSize);
  const peaks=[0,0];
  const timer=setInterval(()=>{
    channels.forEach((meter,i)=>{
      meter.getFloatTimeDomainData(stereo);
      for (const x of stereo) peaks[i]=Math.max(peaks[i],Math.abs(x));
    });
  },85);
  const sample=async (voice,tail) => {
    const analyser=ctx.createAnalyser();
    analyser.fftSize=8192;
    voice.connect(analyser);
    const buf=new Float32Array(analyser.fftSize);
    let peak=0, finite=true;
    const start=ctx.currentTime;
    try {
      do {
        await wait(60);
        if (ctx.state!=='running') throw Error('Audio context suspended');
        analyser.getFloatTimeDomainData(buf);
        for (const x of buf) {
          finite &&= Number.isFinite(x);
          peak=Math.max(peak,Math.abs(x));
        }
      } while(ctx.currentTime-start < tail || (peak<.00001 && ctx.currentTime-start < .9));
    } finally {
      try { voice.disconnect(analyser) } catch { /* expired voice */ }
      analyser.disconnect();
    }
    return {peakDb:peak>0 ? Math.round(200*Math.log10(peak))/10 : null,finite};
  };
  for (const name of names){
    const previous=audio.voices.at(-1);
    audio.play(name,{power:.8});
    if (previous===audio.voices.at(-1)) {
      await wait(1600);
      audio.play(name,{power:.8});
    }
    const active=audio.voices.at(-1);
    results.effects[name]=active && previous!==active ? await sample(active.out,.16) : null;
  }
  for (const name of stings){
    await wait(1900);
    audio.sting(name);
    results.stings[name]=await sample(audio.eng.stingBus,.8);
  }
  clearInterval(timer);
  results.outputPeakDb=peaks.map(p=>p>0?Math.round(200*Math.log10(p))/10:null);
  return results;
}

try {
  await p.viewport(402,874,2);
  await p.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await p.initScript('('+monitorOutput+')()');
  await p.open(site);
  for (let i=0; i<280 && !await p.eval("!!document.querySelector('.tt-btn.gold')"); i++) await wait(100);
  for(const type of ['keyDown','keyUp']) await p.send('Input.dispatchKeyEvent',{type,code:'Enter',key:'Enter',windowsVirtualKeyCode:13});
  await wait(2400);
  assert(await p.eval('!__dbg.game.titleCam && __dbg.game.menus.d.audio.ready'),'Start the game and unlock audio');
  const result = await p.eval('('+measure+')('+JSON.stringify(names)+','+JSON.stringify(stings)+')',150000);
  const missing = Object.entries({...result.effects,...result.stings}).filter(([,r])=>!r?.finite || r.peakDb==null);
  console.log('Effects',names.length,'Stings',stings.length,'Missing',missing);
  await writeFile(destination,JSON.stringify({...result,errors},null,2)+'\n');
  console.log('Peak after limiter, stereo dBFS',result.outputPeakDb);
  assert(result.outputPeakDb.every(v=>Number.isFinite(v) && v<0));
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
} finally {
  p.close();
  await closeSession(session);
}
