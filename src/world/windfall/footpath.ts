import { smoothstep } from '../../util/noise';
import type { Trail } from '../trails/routes';

/** From the reed bed, bend around the Wind Cup and meet the painted
 * post on the summit. Heights are relative to the 270 m rim. */
const climb=[
  [6.7,-11.3,-.17],[10.4,-13.2,1.29],[13.2,-16.1,3.13],
  [16.8,-18,5.24],[18.19,-18.28,6.078],[18.9,-18.2,6.59],
  [19.34,-17.59,7.04],[19.65,-15.9,7.94],[20.46,-15.36,8.49],
  [21.9,-15.1,9.27],[23.55,-14.45,9.831]
];
export const lookoutClimb:Trail={w:1.86,pts:climb.slice(0,-1).map(([x,z])=>[x,z])};

/** Evaluate the same grade on both sides of a bend. Blend overlapping
 * sections near the turn so that even the inside lane is continuous. */
export function walkUp(x:number,z:number,h:number){
  if(x<3||x>24||z< -22||z> -7)return h;
  let near=16,total=0,sum=0;
  for(let i=1;i<climb.length;i++){
    const [a,b,y]=climb[i-1], [u,v,top]=climb[i];
    const dx=u-a,dz=v-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    const px=a+t*dx-x,pz=b+t*dz-z;
    const d=px*px+pz*pz;
    if(d>=16)continue;
    near=Math.min(near,d);
    const w=(16-d)**2/(d+.822)**2;
    sum+=(y+(top-y)*t)*w;
    total+=w;
  }
  if(!total)return h;
  const cut=(1-smoothstep(1.49,3.74,Math.sqrt(near)))*(1-smoothstep(21.8,23.55,x));
  return h+(sum/total-h)*cut;
}
