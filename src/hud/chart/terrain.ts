/** Plan view on coloured paper. Only the rock below a coast is drawn in
 * perspective. Paths, lakes, the central shaft and bridge endpoints stay
 * under the same point as the player's finger. */
import { Rng, hashStr } from '../../util/rng';
import { roads } from '../../world/trails/routes';
import type { MenuIsland } from '../menus';
import { bead, etch, townscape } from './miniatures';

type Ink=CanvasRenderingContext2D;
const tau=2*Math.PI;
const edge='#683d41';
const paints:Record<string, readonly [string,string,string,string]>={
  // Lit crest, middle, lip, pale fine lines
  road:['#efed9d','#afc96d','#548663','#ffeda1'],
  orchard:['#ffe995','#bdc35d','#7c9859','#fff1b8'],
  farm:['#ffe696','#ebbc5a','#91964d','#ffedbe'],
  village:['#ffed9a','#d4cd72','#62965e','#ffe1a2'],
  forest:['#c5d485','#6ca369','#336e60','#c8e39b'],
  low:['#ddbcd4','#ae82ac','#685888','#ffe2c3'],
  mushroom:['#f1c1bf','#ce8bad','#634879','#fbd6b6'],
  high:['#fff5d2','#c4d7bd','#7ba2a4','#fff7da'],
  crag:['#fce7a8','#b0b7a9','#8f899b','#ffffd7'],
  crown:['#ffe9ae','#e5914e','#9f4852','#fffbdc'],
};

const paperCloud='M-69 5Q-50-3-38-3Q-32-17-20-14Q-12-28 0-26Q14-26 22-12Q39-20 48-4Q62-5 69 3Q12 15-69 5Z';
const whorl='M-67 6Q-50-3-38-2Q-32-17-19-14Q-13-28 0-26Q11-26 17-18C28-5 9 4 9-9Q10-15 15-13M24-13Q37-19 48-5Q61-5 67 3M-59 11Q-19 17 66 6M-39 15Q-22 19 4 16';
let paper:HTMLCanvasElement|undefined;
function cloudPaper(){
  if(paper)return paper;
  paper=document.createElement('canvas');
  paper.width=paper.height=1152;
  const g=paper.getContext('2d')!;
  g.scale(2,2);
  const roll=new Rng(1089);
  // Cloud banks overlap the four margins of this repeating sheet.
  for(let i=0;i<21;i++){
    const x=roll.range(0,576),y=roll.range(0,576),s=roll.range(.14,.95);
    for(const dx of [-576,0,576])for(const dy of [-576,0,576]){
      if(x+dx<-85||x+dx>661||y+dy<-35||y+dy>612)continue;
      g.save();g.translate(x+dx,y+dy);g.scale(s,s);
      etch(g,paperCloud,'#fff2d177',null);
      etch(g,whorl,null,'#9756535a',1.25);
      g.restore();
    }
  }
  for(let i=0;i<2000;i++){
    const x=roll.range(0,574),y=roll.range(0,575);
    g.fillStyle=roll.chance(.5)?'#712e3e1b':'#fffbd554';
    g.fillRect(x,y,roll.range(.5,2.7),roll.range(.38,1.2));
  }
  return paper;
}

export function skyChart(g:Ink,w:number,h:number,x:number,y:number,s:number){
  const sea=g.createLinearGradient(0,-8,w*.56,h);
  sea.addColorStop(0,'#e6be91');sea.addColorStop(.23,'#f4dba6');
  sea.addColorStop(.53,'#e2d8ab');sea.addColorStop(1,'#e8bc92');
  g.fillStyle=sea;g.fillRect(0,0,w,h);
  g.save();
  const tile=cloudPaper();
  const span=Math.max(387,Math.min(764,488*s**.34));
  const ox=((x%span)+span)%span,oy=((y%span)+span)%span;
  for(let dx=ox-span;dx<w;dx+=span)for(let dy=oy-span;dy<h;dy+=span)
    g.drawImage(tile,dx,dy,span+.2,span+.2);
  // Meridians. Every fifth line carries the little alignment marks
  // used by the shipwrights on either side of a transfer.
  const step=s>2.6?20:50;
  g.lineWidth=.75;g.strokeStyle='#8e464233';g.beginPath();
  for(let d=-500;d<=500;d+=step){
    g.moveTo(x+d*s,0);g.lineTo(x+d*s,h);
    g.moveTo(0,y+d*s);g.lineTo(w,y+d*s);
  }
  g.stroke();g.beginPath();
  for(let i=-300;i<=300;i+=step*2)for(let j=-300;j<=300;j+=step*2){
    const a=x+i*s,b=y+j*s;
    g.moveTo(a-3,b);g.lineTo(a+3,b);g.moveTo(a,b-3);g.lineTo(a,b+3);
  }
  g.strokeStyle='#73364169';g.lineWidth=1;g.stroke();
  const r=250*s;
  for(let i=0;i<3;i++){
    g.lineWidth=i===1?2:.76;g.strokeStyle=i===1?'#90482c7f':'#7b35458c';
    const m=r+3*i+3;
    g.strokeRect(x-m,y-m,m*2,m*2);
  }
  g.lineWidth=1;g.strokeStyle='#63344364';g.beginPath();
  for(let i=-250;i<=250;i+=5){
    const len=i%50===0?9:i%10===0?4:2;
    for(const j of [-1,1]){
      g.moveTo(x+i*s,y+j*(r+10));g.lineTo(x+i*s,y+j*(r+10+len));
      g.moveTo(x+j*(r+10),y+i*s);g.lineTo(x+j*(r+10+len),y+i*s);
    }
  }
  g.stroke();g.restore();
}

export function rim(isle:MenuIsland,n=52){
  const out=new Float32Array(n*2);
  for(let j=0;j<n;j++){
    const th=tau*j/n,p=isle.pointAt(th,1);
    out[2*j]=p.x;out[2*j+1]=p.z;
  }
  return out;
}

/** A single unbroken coast, as a local path. Mask the pit in Anchorhold. */
export function shore(isle:MenuIsland,line:Float32Array){
  const d=isle.def,p=new Path2D();
  for(let i=0;i<line.length;i+=2){
    const x=line[i]-d.x,y=line[i+1]-d.z;
    if(!i)p.moveTo(x,y);else p.lineTo(x,y);
  }
  p.closePath();
  if(d.hole){p.moveTo(d.hole,0);p.arc(0,0,d.hole,0,tau,true)}
  return p;
}

type Trail={pts:[number,number][];w:number};
export function roadInk(def:MenuIsland['def']):Trail[]{return roads[def.id]??def.paths??[]}

function onRoad(paths:Trail[],x:number,y:number){
  for(const p of paths)for(let i=1;i<p.pts.length;i++){
    const [ax,ay]=p.pts[i-1],[bx,by]=p.pts[i],dx=bx-ax,dy=by-ay;
    const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    if((x-ax-u*dx)**2+(y-ay-u*dy)**2<(p.w*.6+1.4)**2)return true;
  }
  return false;
}

export function strokeRoad(g:Ink,h:Trail,mini=false){
  if(!h.pts.length)return;
  g.lineCap=g.lineJoin='round';
  g.beginPath();
  for(const [x,y] of h.pts)g.lineTo(x,y);
  g.lineWidth=h.w+(mini?2:.95);g.strokeStyle=mini?'#5533439c':'#884638b0';g.stroke();
  g.lineWidth=mini?Math.max(h.w,2.2):h.w;g.strokeStyle=mini?'#fdd990':'#ffeaae';g.stroke();
  if(!mini){
    g.lineWidth=.38;g.strokeStyle='#bd7037';g.setLineDash([1,.93]);g.stroke();g.setLineDash([]);
  }
}

interface Painting { sheet:HTMLCanvasElement; half:number }
function illustrate(isle:MenuIsland,p:Path2D,line:Float32Array):Painting {
  const {def:d}=isle;
  const rnd=new Rng(hashStr(d.id)),r=d.r,f=Math.max(.4,Math.min(1.26,r/25));
  const biome=d.biome??'meadow';
  const [lit,mid,lip,foam]=paints[biome]??paints[d.tier]??paints.road;
  let half=r;
  for(let i=0;i<line.length;i+=2)half=Math.max(half,Math.abs(line[i]-d.x),Math.abs(line[i+1]-d.z));
  half=Math.ceil(half+4+11*f);
  const sheet=document.createElement('canvas');
  sheet.width=sheet.height=Math.ceil(half*2*Math.min(8,390/half));
  const g=sheet.getContext('2d')!;
  const sc=sheet.width/(2*half);
  g.scale(sc,sc);g.translate(half,half);
  g.lineJoin=g.lineCap='round';
  // Each shelf has a dark fault line on its underside. Carve individual
  // columns from the rim instead of shrinking a copy of the top.
  const depth=f*(d.tier==='low'?3.25:d.tier==='road'?4.6:6.4);
  for(let j=2;j<=5;j+=3){
    g.save();g.translate(j*f,depth+j*f);
    g.fillStyle=j===2?'#7434394f':'#84484426';g.fill(p,'evenodd');g.restore();
  }
  const n=line.length;
  let start=.71;
  for(let i=0;i<n;i+=2){
    const x=line[i]-d.x,y=line[i+1]-d.z;
    const u=line[(i+2)%n]-d.x,v=line[(i+3)%n]-d.z;
    const high=(.79+.14*Math.sin(i*2.31)+.19*rnd.next());
    if(u<x) {
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
      g.lineTo(.898*u+.73*f,v+depth*high);g.lineTo(.898*x+.73*f,y+depth*start);g.closePath();
      g.fillStyle=x<0?rnd.pick(['#ab6151','#e29156','#cb8251','#f2b773']):rnd.pick(['#865266','#9d5a58','#633c54','#ae6258']);
      g.fill();g.strokeStyle=edge;g.lineWidth=.35;g.stroke();
      if(i%4===0){
        g.beginPath();g.moveTo(x,y);g.lineTo(.91*x,y+depth*start*.72);
        g.strokeStyle='#ffdc8f';g.lineWidth=.37;g.stroke();
      }
    }
    start=high;
  }
  g.fillStyle=lip;g.fill(p,'evenodd');g.strokeStyle=edge;g.lineWidth=.98;g.stroke(p);
  g.save();g.clip(p,'evenodd');
  const grass=g.createRadialGradient(-.35*r,-.42*r,0,0,0,r*1.14);
  grass.addColorStop(0,lit);grass.addColorStop(.64,mid);grass.addColorStop(1,lip);
  g.fillStyle=grass;g.fillRect(-half,-half,half*2,half*2);
  const paths=roadInk(d);
  for(let i=0;i<Math.max(12,r*1.35);i++){
    bead(g,rnd.range(-r,r),rnd.range(-r,r),rnd.range(1.9,7)*f,
      rnd.chance(.43)?'#783d4920':'#ffe69656',rnd.range(.84,3.6)*f);
  }
  // Cadastral marks, concentric cuts in the lip and warmer sun lines.
  g.lineWidth=1.65*f;g.strokeStyle='#5b37464f';g.stroke(p);
  for(const a of [.963,.897,.81]){
    g.save();g.scale(a,a);g.lineWidth=.42;g.strokeStyle=a===.963?foam:'#6742375e';
    if(a<.9)g.setLineDash([2.4,1,1,.7]);
    g.stroke(p);g.restore();
  }
  for(let j=0;j<r*4.1;j++){
    const x=rnd.range(-r,r),y=rnd.range(-r,r),l=f*rnd.range(.48,2.1);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+l,y-.5*l);g.lineWidth=.29*f;g.strokeStyle='#5943385e';g.stroke();
    g.beginPath();g.moveTo(x,y-.38);g.lineTo(x+l,y-.5*l-.38);g.strokeStyle=foam;g.stroke();
  }
  for(const lake of d.ponds??[]){
    const {x,z,r:rr}=lake;
    bead(g,x,z,rr+.8,edge);bead(g,x,z,rr+.57,'#ffecbf');
    bead(g,x,z,rr,'#479a98'); bead(g,x+.5,z+1,rr*.87,'#56c3b6');
    for(let i=0;i<18;i++)bead(g,x+rnd.range(-.76,.76)*rr,z+rnd.range(-.75,.75)*rr,rnd.range(.48,2.3),'#d3f8de',.24);
  }
  if(d.hole){
    g.lineWidth=3.7;g.strokeStyle='#5d3b58';g.beginPath();g.arc(0,0,d.hole,0,tau);g.stroke();
    g.lineWidth=.59;g.strokeStyle='#ffcf87';g.setLineDash([3.7,1.4]);
    g.beginPath();g.arc(0,0,d.hole+2.4,0,tau);g.stroke();g.setLineDash([]);
  }
  for(const path of paths)strokeRoad(g,path);
  g.restore();
  g.lineWidth=.68;g.strokeStyle=edge;g.stroke(p);

  if(r>4.8)townscape(g,d,biome,rnd,(x,y)=>
    Math.hypot(x,y)>(d.hole??0)+1.5&&!(d.ponds??[]).some(a=>Math.hypot(x-a.x,y-a.z)<a.r+1)&&
    !onRoad(paths,x,y)&&g.isPointInPath(p,(x+half)*sc,(y+half)*sc,'evenodd'));
  return {sheet,half};
}

/** Never keep the full world at maximum zoom in memory. Crop before a
 * painting is made. Panning round the world recycles the oldest sheets. */
export class ChartPaint {
  private painted=new Map<string,Painting>();
  private area=0;
  draw(g:Ink,isle:MenuIsland,line:Float32Array,x:number,y:number,s:number,known:boolean,selected:boolean){
    const d=isle.def;
    let item=this.painted.get(d.id);
    let coast:Path2D|undefined;
    if(!item){
      coast=shore(isle,line);
      item=illustrate(isle,coast,line);
      this.area+=item.sheet.width**2;
      this.painted.set(d.id,item);
    }
    g.save();g.translate(x,y);
    const r=item.half*s;
    if(!known)g.globalAlpha*=.66;
    g.drawImage(item.sheet,-r,-r,r*2,r*2);
    if(!known||selected){
      g.scale(s,s);
      coast??=shore(isle,line);
      if(!known){g.fillStyle='#fff0d041';g.fill(coast,'evenodd')}
      if(selected){
        g.strokeStyle='#693044';g.lineWidth=4.3/s;g.stroke(coast);
        g.strokeStyle='#fff5b9';g.lineWidth=2.5/s;g.stroke(coast);
      }
    }
    g.restore();
  }
  release(){
    if(this.area>2200000){this.painted.clear();this.area=0}
  }
}
