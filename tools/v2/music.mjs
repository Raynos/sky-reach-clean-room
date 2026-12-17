import { closeSession, connect, browserUrlAsync } from '../media/cdp.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

// Usage with pnpm dev running: node tools/v2/music.mjs http://127.0.0.1:5173 /tmp/score
const [site,root,format] = process.argv.slice(2);
if (!site || !root || !['localhost','127.0.0.1','[::1]'].includes(new URL(site).hostname)) {
  throw new Error('Use a local development URL and a capture folder');
}
const target = new URL(site).origin;
await mkdir(root,{recursive:true});
const session = 'skyreach-tide-score-' + randomUUID().slice(0, 8);
const page = await connect(await browserUrlAsync(session));
function encodeWav(buffer) {
  const wav = new Uint8Array(44 + buffer.length * 4);
  const view = new DataView(wav.buffer);
  const write = (offset, str) => [...str].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  write(0, 'RIFF'); view.setUint32(4, wav.length - 8, true); write(8, 'WAVE');
  write(12, 'fmt '); view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,2,true);
  view.setUint32(24,buffer.sampleRate,true); view.setUint32(28,buffer.sampleRate*4,true);
  view.setUint16(32,4,true); view.setUint16(34,16,true); write(36,'data'); view.setUint32(40,wav.length-44,true);
  const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
  let sum=0, peak=0, finite=true;
  for (let i=0;i<buffer.length;i++) {
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
    sum+=l[i]**2+r[i]**2;
    finite &&= Number.isFinite(l[i]) && Number.isFinite(r[i]);
    view.setInt16(44+i*4, Math.round(Math.max(-1,Math.min(1,l[i]))*32767),true);
    view.setInt16(46+i*4, Math.round(Math.max(-1,Math.min(1,r[i]))*32767),true);
  }
  let chars='';
  for(let i=0;i<wav.length;i+=16384) chars+=String.fromCharCode(...wav.subarray(i,i+16384));
  return { wav:btoa(chars), peak, rms:Math.sqrt(sum/(buffer.length*2)), finite };
}
async function score(options, encodeWav) {
  const {mood,mode,seconds=15,transitions=[],chimes=0,muted=false}=options;
  const { Engine } = await import('/src/core/audio/engine.ts');
  const { Sequencer } = await import('/src/core/audio/music/sequencer.ts');
  const sr = options.sampleRate ?? 24000, ctx = new OfflineAudioContext(2, sr * seconds, sr);
  const eng = new Engine(ctx);
  const seq = new Sequencer(eng);
  const report = {plucks:{},voiceStarts:0,peakRing:0,transitions:[]};
  const start=eng.lib.pluck.bind(eng.lib);
  eng.lib.pluck=(m,kind)=>{
    const k=kind+':'+m;
    report.plucks[k]=(report.plucks[k]??0)+1;
    return start(m,kind);
  };
  const bufferSource=ctx.createBufferSource.bind(ctx), createOsc=ctx.createOscillator.bind(ctx);
  for(const [name,builder] of [['createBufferSource',bufferSource],['createOscillator',createOsc]])ctx[name]=()=>{
    const node=builder(),start=node.start.bind(node);
    node.start=(...args)=>{report.voiceStarts++;return start(...args);};
    return node;
  };
  const snap=()=>seq.tracks.map(t=>({mood:t.mood,bar:t.bar,next:t.nextBar,tide:t.tideAudible,g:t.tideOut?.out.gain.value??null}));
  eng.setVolumes(.9, muted ? 0 : (options.music ?? .7), options.sfx ?? .9);
  if(options.cues?.length){
    const { SFX } = await import('/src/core/audio/sfx.ts');
    const { Voice } = await import('/src/core/audio/voice.ts');
    const host={ctx,lib:eng.lib,revIn:eng.sfxRevIn,dlyIn:eng.sfxDlyIn,duck(){}};
    for(const [beat,name,gain] of options.cues){
      const r=SFX[name];
      if(!r)throw new Error('Unknown cue '+name);
      const v=new Voice(host,ctx,beat*60/options.bpm);
      v.power=.6;
      v.rate=1;
      v.out.gain.value=r.vol*gain;
      v.out.connect(eng.sfxBus);
      r.fn(v,v.power);
      v.rev(r.rev??.08);
      if(r.dly)v.dly(r.dly);
    }
  }
  seq.lanternTide=mode;
  seq.chimes=chimes;
  seq.setMood(mood,true);
  seq.update(0);
  const stamps=[];
  for(let t=.1;t<seconds-.2;t+=.1) stamps.push(ctx.suspend(t).then(()=>{
    const now=ctx.currentTime;
    while(transitions.length && transitions[0].t<=now+.009){
      const signal=transitions.shift(), before=snap();
      if(signal.mood)seq.setMood(signal.mood);
      if(signal.mode)seq.lanternTide=signal.mode;
      if(signal.sting)seq.sting(signal.sting);
      report.transitions.push({now,before,after:snap(),signal});
    }
    eng.updateMix(now,false,0);
    seq.update(now);
    return ctx.resume();
  }));
  const rendered=await ctx.startRendering();
  await Promise.all(stamps);
  return {...encodeWav(rendered),...report,remaining:snap()};
}
// Pass --reel to render the 52 beat edit on the game's own mix graph.
const cut = format==='--reel' ? JSON.parse(await readFile(new URL('./bring-home.json',import.meta.url),'utf8')) : null;
const run = cut ? [['bring-home',{mood:'flight',mode:'off',sampleRate:48000,
  seconds:cut.beats*60/cut.bpm, music:2.25, sfx:.74, bpm:cut.bpm, cues:cut.cues,
  transitions:[{t:35*60/cut.bpm,mode:'voyage'},{t:46.8*60/cut.bpm,mode:'off',sting:'vista'}],
}]] : [
  ['flight-normal',{mood:'flight',mode:'off'}],
  ['flight-eclipse',{mood:'flight',mode:'eclipse'}],
  ['flight-voyage',{mood:'flight',mode:'voyage'}],
  ['village-eclipse',{mood:'village',mode:'eclipse'}],
  ['village-voyage',{mood:'village',mode:'voyage'}],
  ['muted',{mood:'flight',mode:'voyage',seconds:6,muted:true}],
  ['transition',{mood:'flight',mode:'off',seconds:18,chimes:7,transitions:[
    {t:2.1,mode:'eclipse'},{t:5.0,mode:'voyage'},{t:8.8,sting:'questComplete'},
    {t:10.2,mood:'boss'},{t:15.5,mood:'flight'},
  ]}],
  ['boss-under-tide',{mood:'boss',mode:'voyage',seconds:8}],
];
const summary={};
try {
  await page.open(target+'/src/core/audio/music/lantern.ts');
  for (const [label,options] of run) {
    const {wav,...stats}=await page.eval('('+score+')('+JSON.stringify(options)+','+encodeWav+')',60000);
    await writeFile(root+'/'+label+'.wav',Buffer.from(wav,'base64'));
    summary[label]=stats;
    const zither=Object.entries(stats.plucks).filter(([id])=>id.startsWith('zither:')).reduce((s,[,n])=>s+n,0);
    console.log(label,JSON.stringify({peakDb:+(20*Math.log10(stats.peak)).toFixed(1),rmsDb:+(20*Math.log10(stats.rms)).toFixed(1),finite:stats.finite,zither,sourcesAndOscillators:stats.voiceStarts}));
    if(!stats.finite)throw new Error(label+' invalid samples');
    if(label==='muted' && stats.peak!==0)throw new Error('Music slider leaks');
    if(label==='boss-under-tide' && zither)throw new Error('Festival leaked into boss');
  }
  await writeFile(root+(cut?'/reel-score.json':'/score.json'),JSON.stringify(summary,null,2));
} finally {
  page.close();
  await closeSession(session);
}
