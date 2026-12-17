// This is the only synchronous entry. The player can tug the paper kite
// while the rest of the game downloads, even before WebGL is available.
import { windMark } from './hud/windMark';
const splash = document.querySelector<HTMLElement>('#arrival')!;
const wordmark = splash.querySelector('h1')!;
wordmark.setAttribute('aria-label','Sky Reach');
// The two views overlap for one frame. Each needs its own paint IDs.
wordmark.innerHTML = windMark.replaceAll('reach-', 'splash-').replaceAll('sail-rune', 'splash-star');
const kite = document.querySelector<SVGGElement>('#paper-kite')!;
const thread = document.querySelector<SVGPathElement>('#kite-thread')!;
const tail = document.querySelector<SVGPathElement>('#kite-tail')!;
const statusLine = document.querySelector<HTMLElement>('#arrival-step')!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let x=527,y=207, vx=0,vy=0, tx=x,ty=y, last=0;
let held: PointerEvent | undefined;
let live=true;
const tug = (ev:PointerEvent) => {
  held=ev;
  const w=innerWidth,h=innerHeight,k=Math.max(w/1000,h/620);
  tx=500+(ev.clientX-w/2)/k;
  ty=Math.min(334,Math.max(68,310+(ev.clientY-h*.5)/k));
};
splash.onpointerdown = ev=>{
  if(!ev.isPrimary || ev.button!==0 || (ev.target as Element).closest('button'))return;
  splash.setPointerCapture(ev.pointerId);
  tug(ev);
};
splash.onpointermove = ev=>{if(held?.pointerId===ev.pointerId)tug(ev)};
splash.onlostpointercapture=ev=>{if(held?.pointerId===ev.pointerId)held=undefined};
const tick=(t:number)=>{
  if(!live)return;
  const dt = Math.min(.05,Math.max(0,(t-last)/1000));
  last=t;
  const b=reduced?0:Math.sin(t*.0013);
  if(!held){
    tx=527+31*b;
    ty=reduced?207:204+15*Math.sin(t*.0019);
  }
  vx+=(tx-x)*dt*42;vy+=(ty-y)*dt*44;
  const k=Math.exp(-dt*9);
  x+=(vx*=k)*dt;y+=(vy*=k)*dt;
  kite.setAttribute('transform','translate('+x+','+y+') rotate('+(13+8*b+Math.max(-24,Math.min(24,vx*.1)))+')');
  thread.setAttribute('d','M'+x+' '+y+' Q'+(x+12+b*25)+' 318 286 562');
  tail.setAttribute('d','M'+(x-13)+' '+(y+50)+' q-8 28 -35 29 t-44 '+(16+9*b)+' q-6 16 -30 15');
  requestAnimationFrame(tick);
};
requestAnimationFrame(tick);
function step(label:string){statusLine.textContent=label}
async function start(){
  try {
    const {boot}=await import('./main');
    await boot(step);
    live=false;
    // The title and paper overlap while the first 3D frame is built.
    // A press can begin on the paper during that last frame.
    if(held && splash.hasPointerCapture(held.pointerId)){
      splash.dispatchEvent(new CustomEvent('passkite',{detail:held}));
    }
    held=undefined;
    splash.remove();
  } catch(e) {
    live=false;
    console.error('Sky Reach could not start',e);
    step('The Reach could not open. Check WebGL and your connection.');
    const again=splash.querySelector('button')!;
    again.hidden=false;
    again.onclick=()=>location.reload();
  }
}
void start();

export {};
