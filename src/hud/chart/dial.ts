/** A heading-up chart for the Warden's compass. Same measured coasts,
 * base roads, entry pins and open spans as the folding chart. */
import type { Island } from '../../world/island';
import type { Way } from '../../world/ways';
import type { Vector3 } from 'three';
import { rim, roadInk, shore, strokeRoad } from './terrain';
import { bead } from './miniatures';

type Ink=CanvasRenderingContext2D;
const tau=2*Math.PI;
const coasts=new WeakMap<Island,Path2D>();
const shades: Record<string,[string,string]> = {
  road:['#d7d983','#749851'],low:['#c4a1be','#886996'],high:['#ecdfaf','#87b4a8'],crown:['#edc474','#b86648'],
  farm:['#efd580','#cf8f4e'],forest:['#aad287','#5a9269'],orchard:['#ffd880','#b58a4e'],
  village:['#ffdf93','#b89b53'],mushroom:['#e699b2','#926696'],
};

/** Keep heading, north, target and map panning in one convention. The
 * world faces +Z at zero yaw. North on paper is −Z. */
export function compassPoint(dx:number,dz:number,yaw:number){
  const s=Math.sin(yaw),c=Math.cos(yaw);
  return [-dx*c+dz*s,-dx*s-dz*c] as const;
}

function panels(c:Ink,islands:readonly Island[],p:Vector3,range:number,k:number){
  for(let pass=0;pass<2;pass++)for(const isle of islands){
    const d=isle.def;
    const ahead=d.y-p.y;
    const here=Math.abs(ahead)<39;
    if((pass===1)!==here||Math.abs(ahead)>113)continue;
    const x=(d.x-p.x)*k,y=(d.z-p.z)*k;
    if(x*x+y*y>((range+d.r*1.4)*k)**2)continue;
    let path=coasts.get(isle);
    if(!path){
      path=shore(isle,rim(isle,32));
      coasts.set(isle,path);
    }
    c.save();c.translate(x,y);c.scale(k,k);
    const r=d.r;
    if(!here){
      c.globalAlpha=.42;
      c.fillStyle=ahead>0?'#b4b1bd':'#78587f';
      c.fill(path,'evenodd');
      c.strokeStyle='#f4cfac';c.lineWidth=1/k;c.setLineDash([4/k,5/k]);c.stroke(path);
    }else{
      const [lit,shade]=shades[d.biome]??shades[d.tier]??shades.road;
      c.save();c.translate(0,2.35/k);c.lineWidth=2.45/k;c.strokeStyle='#28152db5';c.stroke(path);c.restore();
      const hue=c.createLinearGradient(-r*.6,-r,r*.5,r);
      hue.addColorStop(0,lit);hue.addColorStop(1,shade);
      c.fillStyle=hue;c.fill(path,'evenodd');
      c.lineWidth=2.65/k;c.strokeStyle='#432638';c.stroke(path);
      c.lineWidth=1.3/k;c.strokeStyle='#fbe5b1';c.stroke(path);
      c.clip(path,'evenodd');
      for(const lake of d.ponds??[]){
        bead(c,lake.x,lake.z,lake.r+.8,'#f6f4bb');bead(c,lake.x,lake.z,lake.r,'#378d96');
      }
      for(const trail of roadInk(d))strokeRoad(c,trail,true);
      if(r>10){
        c.scale(.84,.84);c.lineWidth=.89/k;
        c.strokeStyle='#60333160';c.stroke(path);
      }
    }
    c.restore();
  }
}

function spans(c:Ink,ways:readonly Way[],p:Vector3,k:number,r:number,focus:string|null|undefined){
  c.lineCap=c.lineJoin='round';
  const near=(at:Vector3)=>Math.abs(at.y-p.y)<49&&
    (p.x-at.x)**2+(p.z-at.z)**2<(r+55)**2;
  for(const w of ways){
    const active=focus===w.id;
    if(!active&&(!near(w.from.pos)&&!near(w.to.pos)))continue;
    const lift=w.kind==='updraft'||w.kind==='vent';
    if(!active&&!lift&&w.kind!=='rope'&&w.kind!=='glow'&&w.kind!=='river')continue;
    if(!w.open())continue;
    if(lift){
      const {x,z}=w.from.pos;
      bead(c,(x-p.x)*k,(z-p.z)*k,3.28,'#16586a');
      bead(c,(x-p.x)*k,(z-p.z)*k,1.99,'#a7ffff');
      continue;
    }
    c.beginPath();
    for(const pt of w.path)c.lineTo((pt.x-p.x)*k,(pt.z-p.z)*k);
    c.lineWidth=active?6.8:4.15;c.strokeStyle=active?'#a83821':'#402134d9';c.stroke();
    c.lineWidth=active?3.6:2.28;c.strokeStyle=active?'#ffed85':w.kind==='rope'?'#f7b974':'#71dfdf';
    c.stroke();
  }
}

export function dial(c:Ink,S:number,p:Vector3,yaw:number,range:number,
  islands:readonly Island[],ways:readonly Way[],focus?:string|null) {
  const k=S*.5/range;
  c.clearRect(0,0,S,S);
  const g=c.createRadialGradient(S*.39,S*.32,0,S/2,S/2,S*.57);
  g.addColorStop(0,'#755267ee');g.addColorStop(.7,'#422f50ef');g.addColorStop(1,'#211932fb');
  c.fillStyle=g;c.fillRect(0,0,S,S);
  c.save();c.translate(S/2,S/2);c.rotate(Math.PI+yaw);
  c.save();
  c.lineWidth=S*.004;c.strokeStyle='#f2bd8d2c';
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,0);c.lineTo(0,S*.46);c.stroke();
  }
  for(const rr of [.21,.37]){c.beginPath();c.arc(0,0,S*rr,0,tau);c.stroke()}
  c.restore();
  panels(c,islands,p,range,k);
  spans(c,ways,p,k,range,focus);
  c.restore();

  // Bearing card and lubber line. North travels around the dial when
  // the camera turns, even if the player is facing another direction.
  c.save();c.translate(S/2,S/2);
  c.lineWidth=S*.049;c.strokeStyle='#2c1734cc';c.beginPath();c.arc(0,0,S*.476,0,tau);c.stroke();
  c.lineWidth=S*.004;c.strokeStyle='#ebcd8ec9';c.beginPath();c.arc(0,0,S*.452,0,tau);c.stroke();
  for(let i=0;i<48;i++){
    const alpha=i*Math.PI/24+yaw;
    const major=i%4===0;
    c.lineWidth=S*(major?.009:.004);c.strokeStyle=major?'#ffdc98':'#f5d39388';
    const x=Math.sin(alpha)*S,y=-Math.cos(alpha)*S;
    c.beginPath();c.moveTo(x*.493,y*.493);c.lineTo(x*(major?.461:.477),y*(major?.461:.477));c.stroke();
  }
  c.beginPath();c.moveTo(0,-.426*S);c.lineTo(-.04*S,-.505*S);c.lineTo(.04*S,-.505*S);c.closePath();
  c.fillStyle='#ffd477';c.strokeStyle='#4f283a';c.lineWidth=S*.009;c.fill();c.stroke();
  const [nx,ny]=compassPoint(0,-.435*S,yaw);
  bead(c,nx,ny,S*.058,'#ffce74');bead(c,nx,ny,S*.051,'#622437');
  c.fillStyle='#fff5ca';c.font=`bold ${S*.077}px Georgia,serif`;
  c.textBaseline='middle';c.textAlign='center';c.fillText('N',nx,ny+S*.004);
  c.restore();
}

export function wish(c:Ink,S:number,x:number,y:number,altitude:number) {
  const h=S*.5;
  const ox=x-h,oy=y-h,d=Math.hypot(ox,oy);
  const next=Math.max(.127*S,Math.min(.369*S,d));
  const xt=h+(d>.0001?ox/d:0)*next,yt=h+(d>.0001?oy/d:-1)*next;
  c.save();
  if(d>S*.2){
    c.beginPath();c.moveTo(h,h);c.lineTo(xt,yt);
    c.strokeStyle='#522936ca';c.lineWidth=S*.019;c.stroke();
    c.setLineDash([.02*S,.021*S]);c.strokeStyle='#fff7ac';c.lineWidth=S*.011;c.stroke();c.setLineDash([]);
  }
  c.translate(xt,yt);
  c.scale(S/200,S/200);
  if(Math.abs(altitude)>15){
    const dy=altitude<0?1:-1;
    c.beginPath();c.moveTo(-4.4,11*dy);c.lineTo(0,15*dy);c.lineTo(4.4,11*dy);
    c.lineWidth=5.5;c.strokeStyle='#512632';c.stroke();c.lineWidth=2.7;c.strokeStyle='#fff1be';c.stroke();
  }
  c.rotate(Math.PI/4);
  c.lineWidth=2;c.fillStyle='#ffd350';c.strokeStyle='#632c35';c.fillRect(-7,-7,14,14);c.strokeRect(-7,-7,14,14);
  c.strokeStyle='#fff9d4';c.strokeRect(-5,-5,10,10);
  c.restore();
}
