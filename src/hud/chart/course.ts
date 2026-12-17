import type { ChartLeg, ChartPoint, ChartRoute } from '../../game/director/chart';
import type { Way, WayKind } from '../../world/ways';
import { bead } from './miniatures';

type Ink=CanvasRenderingContext2D;
type Axis=(m:number)=>number;
export const travelName:Record<WayKind,string>={
  rope:'Rope bridge',glow:'Glow bridge',river:'Wind river',updraft:'Updraft',vent:'Gust vent',
  ferry:'Ferry',mover:'Moving dock',skiff:'Windskiff',road:'Road',glide:'Glide',shrine:'Wind shrine',
};

const length=(a:ChartPoint,b:ChartPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const drop=(a:ChartPoint,b:ChartPoint)=>Math.round(b[1])-Math.round(a[1]);
export const bearingText=(a:ChartPoint,b:ChartPoint)=>{
  const dy=drop(a,b);
  const range=Math.round(length(a,b));
  return range+' m'+(Math.abs(dy)>=4?' · '+Math.abs(dy)+' m '+(dy>0?'above':'below'):'');
};

export function legText(leg:ChartLeg){
  const from=leg.points[0]??leg.entry;
  const dy=drop(from,leg.exit);
  const action=leg.kind==='mover'?'Transfer':leg.kind==='glide'?'Descent':leg.onWay?'Crossing':travelName[leg.kind];
  return action+' · '+Math.round(from[1])+' m'+(dy!==0?' → '+Math.round(leg.exit[1])+' m':'');
}

export function routeState(route:ChartRoute) {
  if(route.recovery==='landing')return 'Recovery landing';
  if(route.recovery==='shrine')return 'Return by shrine';
  if(route.recovery==='wait')return 'Wait for passage';
  const l=route.legs[0];
  if(!l)return 'Next stop';
  if(l.kind==='mover')return 'Moving dock';
  if(l.kind==='shrine')return 'Ride the wind';
  if(l.onWay)return 'Landing';
  if(l.kind==='glide')return 'Descent';
  if(l.kind==='updraft'||l.kind==='river'||l.kind==='vent'||l.kind==='glow')return 'Takeoff';
  return travelName[l.kind];
}

/** Heights come only from the way the tracker actually chose. A gap
 * between two ways is a transfer, never a claim of a walkable surface. */
export function riseProfile(route:ChartRoute){
  const spans:{start:ChartPoint; pts:ChartPoint[]; distance:number; kind:WayKind}[]=[];
  let lo=Infinity,hi=-Infinity,total=0;
  for(const leg of route.legs){
    const pts=leg.points.length>=2?[...leg.points]:[leg.onWay?route.origin:leg.entry,leg.exit];
    let distance=0;
    for(let k=0;k<pts.length;k++){
      const p=pts[k];lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1]);
      if(k)distance+=length(pts[k-1],p);
    }
    total+=Math.sqrt(Math.max(12,distance));
    spans.push({start:pts[0],pts,distance,kind:leg.kind});
  }
  if(!spans.length)return [];
  const gap=Math.min(14,95/spans.length);
  const scale=(252-gap*(spans.length-1))/total;
  const range=Math.max(35,hi-lo);
  let x=4;
  return spans.map(({pts,distance,kind})=>{
    const width=Math.sqrt(Math.max(12,distance))*scale;
    let d=0;
    const points=pts.map((p,k)=>{
      if(k)d+=length(pts[k-1],p);
      const xx=x+width*(distance>0?d/distance:k/(pts.length-1));
      const yy=16-(p[1]-(lo+hi)*.5)*21/range;
      return [+xx.toFixed(2),+yy.toFixed(2)] as const;
    });
    x+=width+gap;
    return {kind,points};
  });
}

/** This profile is a section through the live route. It is unrolled
 * at transfer points to keep the shortest connections visible. */
export function section(route:ChartRoute) {
  const legs=riseProfile(route);
  if(!legs.length)return '';
  const bodies:string[]=[];
  const mark=(p:readonly number[],fill:string)=>`<circle cx="${p[0]}" cy="${p[1]}" r="2.6" stroke="#461f3a" stroke-width="1" fill="${fill}"/>`;
  for(let i=0;i<legs.length;i++){
    const {points}=legs[i];
    const a=points[0],b=points.at(-1)!;
    const prev=legs[i-1]?.points.at(-1);
    if(prev)bodies.push(`<path d="M${prev}L${a}" stroke="#fff3c0" stroke-opacity=".75" stroke-dasharray="2 2" fill="none"/>`);
    const colour=i>0?'#a1e5db':'#ffdc7c';
    const path='M'+points.join('L');
    const link=legs[i].kind==='shrine'||legs[i].kind==='glide';
    bodies.push(`<path d="${path}V31H${a[0]}Z" fill="${colour}" opacity=".14"/>
      <path d="${path}" stroke="${colour}" ${link?'stroke-dasharray="4 3"':''} stroke-width="2" fill="none" stroke-linejoin="round" />
      ${mark(a,colour)}${mark(b,colour)}`);
  }
  return `<svg class="chart-section" viewBox="0 0 260 32" preserveAspectRatio="none" aria-hidden="true">
    <path d="M2 6H258M2 16H258M2 26H258" stroke="#ecc991" opacity=".18" stroke-width=".9" stroke-dasharray="2 3"/>
    ${bodies.join('')}
  </svg>`;
}

function inkLine(g:Ink,w:number,hue:string,dash?:number[]){
  g.lineWidth=w;g.strokeStyle=hue;
  if(dash)g.setLineDash(dash);
  g.stroke();
  if(dash)g.setLineDash([]);
}

function arrow(g:Ink,x:number,y:number,t:number,fill:string,s:number){
  g.save();g.translate(x,y);g.rotate(t);g.scale(s,s);
  g.beginPath();g.moveTo(-4,-4);g.lineTo(4,0);g.lineTo(-4,4);g.closePath();
  inkLine(g,2.6,'#583143');g.fillStyle=fill;g.fill();g.restore();
}

/** Crossings under the inked itinerary. A rope has plank ties. A current
 * has a pale wake and a directional head. Closed ways disappear. */
export function bridges(g:Ink,ways:readonly Way[],sx:Axis,sy:Axis,scale:number,limit:(y:number)=>boolean,mini=false){
  g.save();g.lineJoin='round';g.lineCap='round';
  for(const w of ways){
    if(!['rope','glow','river','updraft','vent','ferry'].includes(w.kind)||
        (!limit(w.from.pos.y)&&!limit(w.to.pos.y))||!w.open())continue;
    const points=w.path;
    if(points.length<2)continue;
    const kind=w.kind;
    const x=sx(points[0].x),y=sy(points[0].z);
    if(kind==='updraft'||kind==='vent'){
      if(!mini){
        const radius=Math.max(4,Math.min(9,scale*2.9));
        g.beginPath();
        for(let i=0;i<45;i++){
          const a=i*.34;g.lineTo(x+Math.cos(a)*radius*i/44,y+Math.sin(a)*radius*i/44);
        }
        inkLine(g,3.9,'#fff0bd');inkLine(g,1.75,'#138387');
      }
      continue;
    }
    g.beginPath();for(const p of points)g.lineTo(sx(p.x),sy(p.z));
    if(kind==='rope'){
      const width=Math.min(9,Math.max(2.4,scale*1.81));
      inkLine(g,width+1.3,'#75483c');
      g.lineCap='butt';inkLine(g,width,'#ffdc89',[width*.57,.94]);g.lineCap='round';
    }else if(kind==='ferry'){
      inkLine(g,2,'#74324e',[2,5]);
    }else{
      const w=Math.min(8,Math.max(2,scale*1.7));
      inkLine(g,w+1.4,'#33747b');
      inkLine(g,w,'#81dbcc');
      inkLine(g,.5*w,'#fff5bd',[3,4]);
      if(kind==='river'&&!mini){
        const i=Math.max(1,Math.floor(points.length*.51)),a=points[i-1],b=points[i];
        arrow(g,(sx(a.x)+sx(b.x))*.5,(sy(a.z)+sy(b.z))*.5,Math.atan2(b.z-a.z,b.x-a.x),'#76ffe4',.94);
      }
    }
  }
  g.restore();
}

export function itinerary(g:Ink,route:ChartRoute,sx:Axis,sy:Axis,chosen:number){
  g.save();g.lineJoin='round';g.lineCap='round';
  const x=(p:ChartPoint)=>sx(p[0]),y=(p:ChartPoint)=>sy(p[2]);
  let at=route.origin;
  const bearing=(p:ChartPoint)=>{
    if(Math.hypot(x(p)-x(at),y(p)-y(at))<18)return;
    g.beginPath();g.moveTo(x(at),y(at));g.lineTo(x(p),y(p));
    inkLine(g,3.5,'#733343b8',[.74,7]);inkLine(g,1.6,'#fff19f',[.74,7]);
  };
  if(!route.legs.length)bearing(route.waypoint);
  for(let i=0;i<route.legs.length;i++){
    const l=route.legs[i],points=l.points;
    if(!points.length)continue;
    if(i===0&&!l.onWay){
      bearing(route.waypoint);at=route.waypoint;
    }
    bearing(points[0]);
    const active=i===chosen||i===0,colour=i===0?'#ffe477':'#b4f9f3';
    const width=active?5.1:3.1;
    const dash=l.kind==='shrine'||l.kind==='glide'?[7,6]:undefined;
    g.beginPath();for(const p of points)g.lineTo(x(p),y(p));
    inkLine(g,width+2.4,'#662440',dash);inkLine(g,width,i===0?'#cc3e31':'#275875',dash);inkLine(g,width*.5,colour,dash);
    let mid=0,dist=0;
    for(let j=1;j<points.length;j++){
      const m=length(points[j-1],points[j]);
      if(m>dist){mid=j;dist=m}
    }
    const end=points.at(-1)!;
    if(mid>0&&Math.hypot(x(end)-x(points[0]),y(end)-y(points[0]))>33){
      const a=points[mid-1],b=points[mid];
      arrow(g,(x(a)+x(b))/2,(y(a)+y(b))/2,Math.atan2(y(b)-y(a),x(b)-x(a)),colour,active?1.26:1);
    }
    for(const p of [points[0],end]){
      bead(g,x(p),y(p),active?5.7:4.2,'#492438');bead(g,x(p),y(p),active?3.7:2.6,colour);
    }
    at=end;
  }
  g.restore();
}
