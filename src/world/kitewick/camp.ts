/** Gabled canvas, sewn in strips from the same sailcloth as the town.
 * A hidden lower skirt stays grounded at camps on sloping turf. */
import type { Paint } from '../../util/meshBuilder';
import { detail } from '../artDistance';
import type { Kit } from '../kit';
import { V } from '../growth';
import { lantern } from './fittings';

const oak:Paint={color:[0x43271d,0x875432],grain:true};
const oxblood:Paint={color:0x662e23,finish:20};
const brass:Paint={color:[0xa76027,0xf4ba5b],kind:7};
const twine:Paint={color:0xdab284};
const fabric=(color:number,sway=.024):Paint=>({color,sss:.3,finish:16,sway});
const bone=0xf7e0b7;
const ink=0x24384a;
const gold=0xf2ad3d;

export function pavilion(k:Kit,color:number,s:number){
  const b=k.b, c=k.cloth;
  b.push().scale(s);c.push().scale(s);
  const main=fabric(color);
  const canvas=fabric(bone);
  const binding=fabric(ink);
  const rim=fabric(gold);
  // Each hoop bows out to carry the weight of the ridge. The belt of
  // darker canvas hangs down over the bedrolls at each side.
  const sample=(side:number,u:number,t:number,raised=0)=>{
    const along=Math.sin(Math.PI*t);
    const turn=Math.sin(u*Math.PI);
    const billow=Math.cos(t*Math.PI*6)*turn*.041;
    const x=2.02*u+.37*turn+billow+.024*along+raised*.66;
    const y=2.56-1.93*u-.166*along-.141*turn+billow+raised*.76;
    return V(side*x,y,(t-.5)*(3.45+.15*u));
  };
  for(const side of [-1,1]){
    const cloth=(u:number,v:number,t:number,t2:number,p:Paint,up=0)=>
      c.quad(sample(side,u,t,up),sample(side,v,t,up),sample(side,v,t2,up),sample(side,u,t2,up),p);
    for(let j=0;j<6;j++){
      const t=j/6, end=(j+1)/6;
      for(let i=0;i<4;i++) cloth(i/4,(i+1)/4,t,end,(j===1||j===4)?canvas:main);
      const edge=sample(side,1,t),next=sample(side,1,end);
      c.quad(edge,next,V(2.19*side,-.38,next.z),V(2.19*side,-.38,edge.z),binding);
      const mid=detail(c,'throughMid');
      cloth(.82,.904,t,end,binding,.038);
      cloth(.902,.941,t,end,rim,.046);
      const corner=edge.clone().add(V(.071*side,-.167,0));
      const latch=next.clone().add(V(.071*side,-.167,0));
      const low=corner.clone().lerp(latch,.5);low.y-=.174;
      const panel=j%3===0?rim:main;
      c.quad(edge,next,latch,corner,panel);
      c.tri(corner,latch,low,panel);
      mid();
    }
    for(const t of [0,1]){
      const front=t===1;
      const z=front?1.826:-1.826;
      const edgeX=side*2.04;
      const p=V(0,2.51,z);
      c.tri(p,V(edgeX,.61,z),V(0,.61,z),front?binding:main);
      c.quad(V(0,.612,z),V(edgeX,.612,z),V(edgeX,-.36,z),V(0,-.36,z),binding);
      const start=V(.008*side,2.52,z*1.025);
      const flap=V(.59*side,.91,z*1.101);
      const end=V(.36*side,-.13,z*1.058);
      c.quad(start,V(edgeX,.61,z*1.03),V(edgeX,-.28,z*1.027),flap,front?main:binding);
      c.tri(flap,V(edgeX,-.28,z*1.027),end,front?main:binding);
      if(front){
        const sideStep=V(side*.088,0,.004);
        c.quad(start,start.clone().add(sideStep),flap.clone().add(sideStep),flap,canvas);
        c.quad(flap,flap.clone().add(sideStep),end.clone().add(sideStep),end,canvas);
        b.pole(flap,V(side*1.12,.91,z*1.035),.037,5,brass);
      }
      // Front and rear seams have a raised bead, protecting the fabric
      // where the stays pull against the eyelets.
      for(let i=0;i<6;i++){
        const u=i/6,v=(i+1)/6;
        const a=sample(side,u,t,.023);a.z=z*1.03;
        const b2=sample(side,v,t,.023);b2.z=z*1.03;
        b.pole(a,b2,.056,6,twine);
        c.quad(sample(side,u,t),sample(side,v,t),b2,a,canvas);
      }
      const peg=V(2.5*side,.09,z*1.28);
      b.pole(V(2.41*side,-.34,z*1.28),peg,.061,5,oak);
      b.pole(peg,sample(side,.81,t),.022,4,twine);
    }
    // Split diamond appliqué on the outer sails.
    const mid=detail(c,'throughMid');
    for(const [w,p,rise] of [[1,binding,.083],[.74,rim,.118],[.43,main,.138]] as const){
      const u=.432,t=.5;
      const top=sample(side,u-.212*w,t,rise);
      const bot=sample(side,u+.212*w,t,rise);
      const left=sample(side,u,t-.112*w,rise);
      const right=sample(side,u,t+.112*w,rise);
      const centre=sample(side,u,t,rise);
      c.tri(top,left,centre,p);c.tri(centre,left,bot,p);
      c.tri(top,centre,right,p);c.tri(centre,bot,right,p);
    }
    mid();
    const close=detail(b,'near');
    for(let j=1;j<6;j++){
      for(let i=0;i<4;i++) b.pole(sample(side,i/4,j/6,.022),sample(side,(i+1)/4,j/6,.022),.014,4,twine);
    }
    close();
  }
  b.pole(V(0,2.516,-2.11),V(0,2.516,2.41),.076,7,oak);
  for(const d of [-1,1]){
    const z=d*1.97;
    b.pole(V(0,-.22,z),V(0,2.91,z),.071,7,oak,.052);
    b.cyl(.088,.09,.14,8,brass,0,2.634,z);
    b.blob(.094,.137,.094,1,brass,0,2.967,z);
    b.box(.19,.36,.19,oxblood,0,.12,z);
    const mid=detail(b,'throughMid');
    for(const y of [.304,1.1,2.2,2.36,2.56])b.ring(.079,.018,4,8,twine,0,y,z);
    mid();
  }
  // Roll of felt at the mouth and a little enamel cup.
  const near=detail(b,'near');
  b.pole(V(.61,.156,1.98),V(1.43,.156,1.98),.17,10,{color:0xc89c72,finish:16});
  for(const x of [.738,1.29])b.pole(V(x,.156,1.98),V(x+.075,.156,1.98),.178,10,oxblood);
  b.cyl(.085,.074,.131,8,{color:0x42818a,kind:7},-.94,.04,2.21);
  b.ring(.082,.009,4,9,brass,-.94,.172,2.21);
  near();
  b.pole(V(0,2.53,2.31),V(0,2.226,2.31),.019,4,twine);
  lantern(b,0,2.083,2.31,.63,0xffbd61);
  k.light(0,2.083*s,2.31*s,.72*s,0xffbf6c);
  // A folded wind sock lets a rider spot camp from the opposite bank.
  const p=V(0,2.84,1.97);
  c.tri(p,V(0,2.62,1.97),V(.39,2.74,1.08),fabric(color,.41));
  b.pop();c.pop();
  k.solid(0,1.1*s,0,1.32*s,1.1*s,1.6*s,'cloth');
}
