/** Suli takes the six bundles and flies one hawk for each.
 * Poses are in Mossback's deck frame, even during the launch. */
import { Group, Mesh, type Vector3 } from 'three';
import { makePaperHawk } from '../../entities/weapons';
import { LAYER_SHADOW } from '../../render/engine';
import { V, P, SIDES, brass, beam, redwood, hemp, ease, TAU } from '../kitewick/craft';
import type { Zone } from '../zone';

const {sin,cos}=Math;
const rackCentre=V(5.45,0,-3.81);
const spot=(i:number)=>V(rackCentre.x+((i%3)-1)*1.173,1.26+.87*Math.floor(i/3),rackCentre.z);
const dye={color:P.red,sss:.54,finish:16};

function rack(z:Zone){
  const frame=z.piece(({b})=>{
    b.push().translate(rackCentre.x,0,rackCentre.z);
    for(const s of SIDES){
      const x=s*1.744;
      b.cyl(.052,.081,2.79,9,redwood,x,-.51,0);
      b.cyl(.081,.086,.29,9,brass,x,2.073,0);
      b.torus(.105,.019,6,14,brass,x,2.434,0);
      for(const d of SIDES){
        b.beam(V(x,.722,0),V(x,-.16,d*.431),.078,beam);
        b.beam(V(x,1.631,0),V(x*.77,2.04,0),.061,redwood);
      }
      for(let i=0;i<5;i++)b.ring(.092,.013,5,13,hemp,x,.429+i*.031,0);
    }
    b.pole(V(-1.74,2.437,0),V(1.74,2.437,0),.012,6,hemp);
    for(const y of [1.148,2.018]){
      b.box(3.704,.068,.071,beam,0,y,0);
      b.box(3.691,.018,.093,brass,0,y+.014,0);
      for(const x of [-1.173,0,1.173]){
        b.box(.12,.061,.145,redwood,x,y+.045,0);
        b.torus(.046,.011,5,10,brass,x,y+.07,0);
        b.box(.137,.102,.029,dye,x,y-.094,.015);
      }
    }
    b.pop();
  });
  frame.name='Suli • kite rack';
  return frame;
}

function glide(a:number,t:number,i:number,out:Vector3){
  const lag=i*1.84;
  const x=2.048+5.51*sin(a)+.586*sin(2*a);
  const y=4.493-1.37*sin(a+.45)+.63*sin(2*a-.28)+.284*sin(2.65*t+lag);
  const z=-2.056+3.651*cos(a)+.461*sin(2.4*t+lag);
  return out.set(x,y,z);
}

export function kiteMothersFlock(z:Zone){
  const deck=z.h.sites.get('mossback')!;
  const launch=Array.from({length:6},(_,i)=>spot(i));
  let root:Group|undefined;
  const birds:Mesh[]=[];
  let paper:Mesh|undefined,silk:Mesh|undefined;
  const heading=Array(6).fill(0) as number[];
  let age=-1;
  const p=V(0,0,0),v=p.clone();
  return (dt:number)=>{
    const done=!!z.ctx!.rpg.flag('suli_flock_repaired');
    const near=deck.pos.distanceToSquared(z.ctx!.player.pos)<(done?123*123:70*70);
    if(root)root.visible=near;
    if(!near)return;
    if(!root){
      root=new Group();
      root.name='Six lengths of silk';
      deck.anchor!.add(root);
      root.add(rack(z));
      const hawk=paper=makePaperHawk(.893);
      hawk.layers.enable(LAYER_SHADOW);
      for(let i=0;i<6;i++){
        const bird=i?new Mesh(hawk.geometry,hawk.material):hawk;
        bird.name='Suli • '+(i+1);
        bird.layers.enable(LAYER_SHADOW);
        root.add(bird);
        birds.push(bird);
      }
      // A player returning on a restored save can see the full flock
      // from below. Only the actual hand-in plays the launch.
      if(done)age=8;
    }
    if(done){
      silk??=makePaperHawk(.893,1);
      age=Math.max(0,age)+dt;
    }else age=-1;
    for(let i=0;i<6;i++){
      const bird=birds[i],delay=.216*i;
      const start=done?ease(delay,delay+1.32,age):0;
      bird.geometry=done&&age>=delay?silk!.geometry:paper!.geometry;
      const t=z.time;
      const a=.761*t-TAU*i/6+.08*sin(.97*t+1.11*i);
      glide(a,t,i,p);
      glide(a+.01522,t+.02,i,v).sub(p);
      bird.position.copy(launch[i]).lerp(p,start);
      bird.position.y+=1.178*sin(Math.PI*start);
      const yaw=Math.atan2(v.x,v.z),pitch=-Math.atan2(v.y,Math.hypot(v.x,v.z));
      const bank=.475+.128*sin(2.71*t+i*2.44)+.177*sin(a*2.0);
      // Unwrap the heading while easing off a peg. Crossing the -π / π
      // seam mid-turn must not reverse a bird for a single frame.
      heading[i]=start>0&&start<1?yaw+TAU*Math.round((heading[i]-yaw)/TAU):yaw;
      bird.rotation.set(pitch*start-.215*(1-start),heading[i]*start,bank*start+.031*sin(4*t+i),'YXZ');
      bird.scale.setScalar(1+.465*start);
    }
  };
}
