import type { BoardFitting, BoardPatch } from '../../game/data/journey';
import { MeshBuilder } from '../../util/meshBuilder';
import { cloth, curve, metal, mix, patch, sweep, v } from '../people/shape';
import { enamel, ivory, lamp, lin, type Profile, sides } from './profile';

const dyes:Record<BoardPatch,number>={orchard:0x80ae3a,courier:0xdf302c,gull:0xfff6dd};
/** Brisa cuts hers in a swallowtail. Oda's crew cut a wider paper feather.
 * A repaired tail keeps its offcut colour when Tam changes the rigging. */
export function pennants(p:Profile,repair:BoardPatch|null){
  const b=new MeshBuilder(),{style:{trim,sail,deck},dark,aft,plank,gale,swift}=p;
  const base=repair?dyes[repair]:sail;
  const hem=mix(dark,base,.24),gold=metal(trim);
  const height=swift?.183:gale?.29:plank?.194:.238;
  const rootY=p.rise(aft)+.042;
  for(const s of sides){
    const at=(u:number,t:number)=>{
      const foot=lin(-.56,aft+.016,u),top=lin(aft-.136,aft-.154,u);
      const scallop=.065*Math.sin(t*Math.PI)*u;
      const z=lin(foot,top,t)+scallop;
      const y=(1-t)*(p.rise(foot)+.041)+t*(rootY+height)+.018*Math.sin(u*Math.PI)*t;
      const x=s*(lin(.087,.081,u)+t*(plank?.061:gale?.165:.144)+.019*Math.sin(Math.PI*u)*Math.sin(Math.PI*t)+t*.01*Math.cos(10*u));
      return v(x,y,z);
    };
    patch(b,10,14,cloth(base,.45),(i,j,u,t)=>{
      const belly=(u-.5)*1.35;
      const vshape=t+.36*Math.abs(belly);
      const seam=i===0||i===10||j===0||j===14;
      const tone=seam?hem:j===1||i===1?trim:vshape>.65&&vshape<.757?ivory:vshape>.60&&vshape<.81?dark:base;
      return {p:at(u,t),color:tone,ao:.78+.22*t};
    },false,s<0);
    const leading=Array.from({length:15},(_,j)=>at(0,j/14));
    sweep(b,leading,t=>({w:.009*(1-.44*t)}),gold,6);
    sweep(b,Array.from({length:11},(_,i)=>at(i/10,0)),.011,metal(dark),6);
    const finial=at(0,1);
    b.sphere(.014,8,5,gold,finial.x,finial.y,finial.z);
    if(repair){
      for(let j=0;j<6;j++){
        const dot=at(.855,.1+.09*j);
        b.sphere(.0047,5,3,cloth(repair==='gull'?dark:ivory),dot.x,dot.y,dot.z);
      }
    }
    // Half-hidden tongue of colour sewn flush over the last laminate.
    patch(b,5,9,cloth(base,.23),(i,j,u,t)=>({
      p:p.point(s*(.16+u*.52),lin(-.485-.035*Math.sin(Math.PI*u),aft+.054,t),.044),
      color:i===0||i===5||j===0||j===9?trim:base,
    }),false,s<0);
  }
  return b;
}

export function fittings(p:Profile,fit:BoardFitting){
  const b=new MeshBuilder(),{style:{trim,glow},dark}=p;
  const quick=fit==='quick_turn';
  const root=quick?-.471:p.kite?.045:.327;
  const color=quick?0xd44427:0x158d9f;
  for(const s of sides){
    const x=s*.211;
    const h=p.rise(root)-.017;
    b.cyl(.037,.041,.083,12,metal(trim),x,h-.016,root);
    b.cyl(.026,.031,.009,12,enamel(dark),x,h+.065,root);
    b.cyl(.018,.018,.011,10,lamp(glow,1.44),x,h+.073,root);
    const reach=quick?.407:.612;
    const q=curve(v(x,h,root),v(s*(reach-.046),h-.068,root+.077),v(s*reach,h+(quick?.198:.009),root-(quick?.237:.434)),14);
    sweep(b,q,t=>({w:.031*(1-.82*t),d:.084*Math.sin(Math.PI*t)**.8+.001,twist:s*(quick?.48:.12),
      color:t<.185?dark:t>.75?trim:color}),enamel(color),11,v(0,1,0));
    const forward=q.map((a,i)=>v(a.x,a.y+.024*(1-.76*i/14),a.z));
    sweep(b,forward,.006,metal(trim),5);
    if(!quick){
      patch(b,9,14,cloth(color,.46),(i,j,u,t)=>{
        const at=q[j].clone().lerp(v(s*.202,h-.027,root-.55*t),u);
        at.y-=.052*Math.sin(Math.PI*t)*Math.sin(Math.PI*u);
        return {p:at,color:i===2||i===5?ivory:j===0||j===14?trim:color};
      },false,s>0);
    }
  }
  return b;
}
