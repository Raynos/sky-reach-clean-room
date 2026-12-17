// Exercise the pack's actual detail pane with disposable equipment.
// No campaign storage is touched. 'room' opens the same enlarged view
// as Inspect, 'turn' drags the same mesh through its pointer handlers.
import {connect,browserUrlAsync,closeSession} from '../media/cdp.mjs';
import fs from 'node:fs';
import {join} from 'node:path';
const [origin,out,views='dp',items='fan_paper,xbow_bellows,board_kite',modes='card,room,turn']=process.argv.slice(2);
if(!out||!['127.0.0.1','localhost'].includes(new URL(origin).hostname))throw Error('Use a disposable local origin');
const key='inspect-'+process.pid,p=await connect(await browserUrlAsync(key));
const errors=[];
fs.mkdirSync(out,{recursive:true});
p.on(m=>{
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description);
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(x=>x.value).join(' '));
});
const init=fs.readFileSync(new URL('../media/init.js',import.meta.url),'utf8');
const prep=()=>{
  const g=__dbg.game;
  __media.freeze();
  g.rpg.core.state.level=12;
  const select=id=>{
    const r=g.rpg,inv=r.core.inventory;
    if(!inv.owned(id))inv.add(id,1,{required:true,silent:true});
    if(!r.equip(id).ok&&!Object.values(r.equipped).some(it=>it?.itemId===id))throw Error('Cannot fit '+id);
    const slot=id.split('_')[0];
    g.menus.open('bag');
    g.menus.selectBag({kind:'eq',slot:slot==='board'?'board':['xbow','pistol','hawk'].includes(slot)?'ranged':'melee'});
  };
  window.gearShot=async(id,mode)=>{
    if(!g.menus.inspection||g.menus.inspection.item?.id!==id)select(id);
    // Equip queues a pack refresh. Let that transaction finish first.
    await Promise.resolve();
    const viewer=g.menus.inspection;
    if(!viewer)throw Error('No inspector');
    const expanded=mode!=='card';
    if(expanded&&!viewer.expanded)viewer.openBtn.click();
    if(!expanded&&viewer.expanded)viewer.dismiss();
    g.menus.update(1/30);
    await new Promise(resolve=>__media.raf(()=>__media.raf(resolve)));
    await new Promise(resolve=>setTimeout(resolve,260));
    g.menus.update(1/30);
    const rect=viewer.canvas.getBoundingClientRect();
    return {x:rect.x+rect.width/2,y:rect.y+rect.height/2,h:rect.height,w:rect.width};
  };
  window.gearStats=()=>{
    const v=g.menus.inspection;g.menus.update(.067);
    const c=v.canvas;
    const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let n=0,x=0,y=0;
    for(let i=3;i<bytes.length;i+=4)if(bytes[i]){n++;x+=((i-3)/4)%c.width;y+=Math.floor(i/4/c.width)}
    return {yaw:v.yaw,surface:n,pixels:c.width*c.height,centre:[x/n/c.width,y/n/c.height],expanded:v.expanded,
      overflow:document.documentElement.scrollWidth-innerWidth,held:g.player.weaponOut,save:localStorage.length};
  };
};
try{
  await p.initScript('window.__MEDIA_OPTS={fresh:false,touch:false,virtualNow:true};\n'+init);
  for(const view of views){
    const [w,h,dpr]={d:[1440,900,1],p:[402,874,2],l:[874,402,2],s:[355,711,2]}[view];
    await p.viewport(w,h,dpr);
    await p.open(origin+'/?media&fresh&res=1&nogov&tier='+(view==='d'?'desktop':'phone')+'&look=plum');
    await p.eval('new Promise((ok,fail)=>{let i=0;const ready=()=>window.__dbg?.game?ok(1):++i>200?fail(new Error(document.body.innerText)):setTimeout(ready,100);ready()})');
    await p.eval('('+prep+')()');
    for(const id of items.split(','))for(const mode of modes.split(',')){
      const pos=await p.eval('gearShot('+JSON.stringify(id)+','+JSON.stringify(mode)+')');
      if(mode==='turn'){
        for(let j=0;j<=8;j++){
          const x=Math.round(pos.x+Math.min(300,pos.w*.28)*j/8),y=Math.round(pos.y+pos.h*.04*j/8);
          if(view==='d'){
            await p.send('Input.dispatchMouseEvent',{type:j===0?'mousePressed':j===8?'mouseReleased':'mouseMoved',x,y,buttons:j===8?0:1,button:'left',clickCount:1});
          }else await p.send('Input.dispatchTouchEvent',{type:j===0?'touchStart':j===8?'touchEnd':'touchMove',touchPoints:j===8?[]:[{x,y,id:5}]});
        }
      }
      const stats=await p.eval('gearStats()');
      const label=view+'-'+id+'-'+mode;
      fs.writeFileSync(join(out,label+'.jpg'),await p.shot(w,h,1,96));
      console.log(label,JSON.stringify(stats));
      if(errors.length)throw Error(errors.join(' ').slice(-1800));
      if(stats.surface<42||stats.overflow>0||stats.expanded!==(mode!=='card')||mode==='turn'&&!stats.yaw)throw Error('Viewer failed '+label);
    }
  }
}finally{p.close();await closeSession(key)}
