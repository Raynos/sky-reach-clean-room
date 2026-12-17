import { audio } from '../../core/audio';
import { type MeshBuilder } from '../../util/meshBuilder';
import { detail } from '../artDistance';
import { TAU, V, hemp, SIDES } from '../kitewick/craft';
import type { Zone } from '../zone';
import { bronze, gold, sky, soot, SPAN, teal, TOWER_TURN } from './tower';

function casting(b:MeshBuilder,blue:boolean){
  const glaze=blue?teal:bronze;
  b.lathe([[.031,-.275],[.28,-.358],[.388,-.633],[.632,-1.233],[.746,-1.317],
    [.734,-1.248],[.606,-1.153],[.52,-.943],[.408,-.446],[.296,-.224],[.097,-.185],[.031,-.275]],24,glaze);
  b.ring(.705,.048,6,27,gold,0,-1.277);
  b.ring(.558,.036,6,22,sky,0,-1.032);
  b.ring(.413,.035,5,22,gold,0,-.444);
  b.torus(.162,.051,6,14,bronze,0,-.088);
  const close=detail(b,'near');
  for(let i=0;i<12;i++){
    b.push().rotateY(i*TAU/12);
    b.beam(V(0,-.43,.398),V(0,-1.013,.559),.029,gold);
    b.push().rotateY(TAU/24);
    b.quad(V(0,-.496,.437),V(-.089,-.733,.492),V(0,-.968,.558),V(.089,-.733,.492),gold,true);
    b.blob(.046,.109,.045,0,blue?bronze:teal,0,-.733,.501);
    b.pop().pop();
  }
  close();
}

/** Swing within reach of the nests. A white ring traces the actual
 * eight metre pulse. The two castings are tuned a fifth apart. */
export function lureBells(z:Zone) {
  const c=z.pt('sunken_belfry',0,0);
  for(const sign of SIDES){
    const it=z.h.sites.interactable(sign<0?'belfry_lure_bell_1':'belfry_lure_bell_2');
    if(!it)continue;
    const ageStart=10,high=sign<0?3.91:4.314;
    const pos=it.pos;
    const a=TOWER_TURN+Math.PI*.25;
    const x=c.x+Math.sin(a)*SPAN*Math.SQRT2*sign-pos.x;
    const zz=c.z+Math.cos(a)*SPAN*Math.SQRT2*sign-pos.z;
    const frame=z.piece(({b})=>{
      const above=c.y+6.061-pos.y;
      const head=V(0,high+.54,0);
      const tie=V(x,above,zz),brace=V(x,above-2.5,zz);
      const wood={color:0x663439,grain:true} as const;
      b.beam(tie,head,.29,wood,.283);
      b.beam(brace,head.clone().lerp(tie,.26),.203,wood);
      b.pole(V(x,above+2.018,zz),head,.042,7,hemp);
      b.cyl(.173,.173,.573,8,bronze,0,high+.036);
      b.pole(V(-.359,high,0),V(.359,high,0),.073,8,soot);
      for(const s of SIDES){
        b.box(.103,.422,.187,gold,s*.189,high+.063,0);
        b.pole(V(s*.27,high,0),V(s*.356,high,0),.109,8,gold);
      }
      b.torus(.274,.038,5,18,bronze,0,high+.904);
      b.blob(.128,.196,.13,1,sky,0,high+.915);
    });
    frame.name=it.name+' • boom';
    frame.position.copy(pos);
    const hood=z.piece(({b})=>casting(b,sign<0));
    const tongue=z.piece(({b})=>{
      b.cyl(.046,.064,1.292,8,soot,0,-1.292);
      b.sphere(.178,12,7,bronze,0,-1.191);
      b.ring(.171,.022,5,12,gold,0,-1.19);
      b.cyl(.034,.035,.6,7,hemp,0,-1.862);
      b.torus(.099,.029,5,12,gold,0,-1.906);
    });
    hood.name=it.name;
    hood.position.y=high;
    frame.add(hood);
    hood.add(tongue);
    let t=ageStart;
    const p=pos.clone();
    it.onUse=()=>{
      t=0;
      audio.play('bell_toll',{pos,pitch:sign<0?1.224:1.836,volume:.753});
      const fx=z.ctx!.fx;
      fx.ring(p.set(pos.x,pos.y+.307,pos.z),.152,8,.518,[.63,2.13,2.37],.189);
      fx.burst(p.set(pos.x,pos.y+high-1.19,pos.z),18,[2.83,1.78,.518],2.56,.067,.472,4.52);
    };
    z.ticks.push(dt=>{
      if(t>=ageStart)return;
      t+=dt;
      hood.rotation.x=1.029*Math.sin(5.734*t)*Math.exp(-.55*t);
      tongue.rotation.x=.353*Math.sin(9.98*t-1.181)*Math.exp(-.369*t);
    });
  }
}
