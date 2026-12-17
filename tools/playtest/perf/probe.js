(() => {
  let dbg, lastFrame = 0, game, renderMs = 0;
  const width = 15;
  const rows = new Float32Array(50000 * width);
  let count = 0;
  const events = [];
  const states = new Map();
  const gpu = [];
  const pending = [];
  let gl, timer, every = 0;
  const time = () => performance.now();
  const event = (kind, data) => { events.push({t:time(),kind,data}); };
  const state = (x) => {
    if (!states.has(x)) states.set(x,states.size);
    return states.get(x);
  };
  const span = (obj,name,kind) => {
    const fn = obj?.[name];
    if (typeof fn !== 'function') return;
    obj[name] = function (...args) {
      const start = time();
      try { return fn.apply(this,args); }
      finally {
        const length = time()-start;
        event(kind,{length,args:args.slice(0,1).map(p => p?.kind ?? String(p)),pos:game.player.pos.toArray()});
      }
    }
  };
  Object.defineProperty(window,'__dbg',{configurable:true,get(){return dbg;},set(value){
    dbg=value; game=value.game;
    const {engine,rpg,player,fx,combat}=game;
    const frame=game.frame,render=engine.render;
    let last='', lastEquipment='', lastPrompt='';
    engine.render=function(dt) {
      if(timer && pending.length && gl.getQueryParameter(pending[0].token,gl.QUERY_RESULT_AVAILABLE)) {
        const head=pending.shift();
        if(!gl.getParameter(timer.GPU_DISJOINT_EXT))gpu.push({t:head.t,ms:gl.getQueryParameter(head.token,gl.QUERY_RESULT)/1e6});
        gl.deleteQuery(head.token);
      }
      const start=time();
      const token=every && count%every===0 && pending.length===0 ? gl.createQuery() : null;
      if(token)gl.beginQuery(timer.TIME_ELAPSED_EXT,token);
      try { return render.call(this,dt); }
      finally {
        if(token){gl.endQuery(timer.TIME_ELAPSED_EXT);pending.push({token,t:start});}
        renderMs=time()-start;
      }
    };
    span(combat,'playerShoot','shot-simulation');
    span(player,'refreshGear','gear-build');
    span(fx,'addProj','projectile-viz');
    span(fx.fx,'slash','melee-stroke');
    game.frame=function(dt) {
      const start=time(), gap=lastFrame ? start-lastFrame : 0;
      lastFrame=start;
      renderMs=0;
      frame.call(this,dt);
      const finish=time();
      const info=engine.renderer.info;
      const phase=game.zone.kitewick?.state.phase??'';
      const tag=[game.titleCam?'title':game.overlay?'overlay':game.paused?'pause':rpg.dialog.current?'dialog':player.mode,phase,game.director.boss?.defId??''].join('|');
      if(tag!==last){last=tag;event('state',{tag,pos:player.pos.toArray(),zones:game.zone.clock,mode:player.mode,hp:rpg.hp});}
      const gear=[rpg.equipped.melee?.itemId,rpg.equipped.ranged?.itemId,rpg.equipped.board?.itemId].join('|');
      if(gear!==lastEquipment){lastEquipment=gear;event('equipment',gear);}
      const prompt=game.director.prompt?.id??'';
      if(prompt!==lastPrompt){lastPrompt=prompt;event('prompt',prompt);}
      if(count < rows.length/width){
        let k=count++*width;
        rows[k++]=start; rows[k++]=gap; rows[k++]=finish-start; rows[k++]=renderMs;
        rows[k++]=info.render.calls; rows[k++]=info.render.triangles; rows[k++]=engine.pixelW; rows[k++]=engine.pixelH;
        rows[k++]=engine.governor?.tier??-1; rows[k++]=state(tag); rows[k++]=info.memory.geometries;
        rows[k++]=info.programs?.length??0; rows[k++]=player.pos.x; rows[k++]=player.pos.y; rows[k++]=player.pos.z;
      }
    };
    event('boot',{main:performance.getEntriesByType('resource').filter(e=>e.initiatorType==='script').map(e=>[e.name.split('/').at(-1),e.transferSize,e.responseEnd]),initial:game.hud.layout,calls:engine.renderer.info.render.calls});
  }});
  window.__livePerf={
    event,
    startGpu(period){gl=game.engine.renderer.getContext();timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');every=timer?period:0;return !!timer;},
    summary:()=>({count,width,states:[...states.keys()],events,gpuTimers:gpu,now:time(),visible:!document.hidden,
      gpu:(()=>{const gl=game?.engine.renderer.getContext();const x=gl?.getExtension('WEBGL_debug_renderer_info');return x&&gl.getParameter(x.UNMASKED_RENDERER_WEBGL);})()}),
    frames:(from,to)=>Array.from(rows.subarray(from*width,Math.min(count,to)*width)),
  };
})();
