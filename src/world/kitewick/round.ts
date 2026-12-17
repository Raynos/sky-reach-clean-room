/** The stall behind the player still trades with the same person.
 * A resident's clock is local to the village, never a camera or an LOD. */
import { Vector3 } from 'three';
import { V, PI, ease } from './craft';

export const shops = [
  { name:'Orchard', x:-7.22, z:-6, h:1.43 },
  { name:'Post', x:7.02, z:-6, h:1.75 },
  { name:'Silk', x:7.15, z:6, h:1.37 },
  { name:'Pell’s', x:-7.78, z:6, h:1.30 },
] as const;

// Walking lanes curve inside the canopy posts, around the well and Maren.
// The path is measured in metres. Short walks get more time at the counter.
const bends = [
  [[-6.5,-3.05],[-2.3,-3.09],[.8,-3.46],[5.1,-2.86],[7.43,-3.52]],
  [[8.33,-3.8],[8.79,-1.81],[8.18,1.09],[7.31,2.63],[6.28,3.41]],
  [[5.44,3.01],[3.54,2.1],[1.8,2.31],[-.31,2.72],[-4.9,3.02],[-7.35,3.65]],
  [[-8.22,3.47],[-8.35,2.44],[-7.72,.55],[-7.86,-2.42]],
];
const landing=(j:number)=>V(shops[j].x,.018,shops[j].z*.733);
const facing=(j:number)=>shops[j].z<0?PI:0;
export const paths = bends.map((points,j)=>{
  const p=[landing(j),...points.map(([x,z])=>V(x,.018,z)),landing((j+1)%4)];
  const d=[0];
  for(let i=1;i<p.length;i++)d.push(d[i-1]+p[i].distanceTo(p[i-1]));
  return {p,d,length:d[d.length-1]};
});

// Give the departing customer time to clear the next arrival and
// stagger the parcel throws across the square.
const phase = [0, -.29, -1.15, .46];
export const inbound = 2.73;
export const outbound = 5.34;
export const flight = .728;
const stop = [8.0, 9.4, 8.35, 9.2];
const slot = [17.2, 15.7, 17.8, 15.3];
const pass = [0,slot[0],slot[0]+slot[1],slot[0]+slot[1]+slot[2]];
export const day = slot.reduce((a,b)=>a+b,0);

export class Customer {
  readonly here=new Vector3();
  readonly ahead=new Vector3();
  readonly stand=new Vector3();
  index=0;
  yaw=0;
  speed=0;
  age=0;
  walk=0;
  until=0;
  visit=0;
  constructor(readonly id:number) {}

  private at(length:number,target:Vector3):void {
    const {p,d}=paths[this.index];
    let i=1;
    while(i<d.length-1&&length>d[i])i++;
    target.lerpVectors(p[i-1],p[i],Math.min(1,(length-d[i-1])/(d[i]-d[i-1])));
  }

  sample(t:number):void {
    const current=t+day+pass[this.id]+phase[this.id];
    const since=current%day;
    let j=this.index=0;
    while(j<3&&since>=pass[j+1])j++;
    this.index=j;
    const a=this.age=since-pass[j];
    this.visit=Math.floor(current/day)+j+this.id*3;
    this.until=slot[j]-a;
    const u=this.walk=Math.max(0,(a-stop[j])/(slot[j]-stop[j]));
    const k=.087;
    const amount=(u<k?u*u/(2*k):u>1-k?1-k-(1-u)**2/(2*k):u-k/2)/(1-k);
    const dist=amount*paths[j].length;
    this.speed=paths[j].length/(slot[j]-stop[j])/(1-k)*Math.min(1,u/k,(1-u)/k);
    this.at(dist,this.here);
    this.at(dist+.42,this.ahead);
    this.at(Math.max(0,dist-.28),this.stand);
    const bearing=Math.atan2(this.ahead.x-this.stand.x,this.ahead.z-this.stand.z);
    const from=facing(j);
    const to=facing((j+1)%4);
    this.yaw=angle(from,bearing,ease(stop[j]-.56,stop[j]+.42,a));
    this.yaw=angle(this.yaw,to,ease(.944,1,u));
  }
}

const angle=(a:number,b:number,u:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;

