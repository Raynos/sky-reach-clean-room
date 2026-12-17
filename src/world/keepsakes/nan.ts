/** Four recovered sections and the pair of booms that carry them.
 * All offsets below are measured from the real lower landing. */
import type { MeshBuilder, Paint } from '../../util/meshBuilder';
import { PI, TAU, SIDES, V, brass, beam, redwood, hemp, stay } from '../kitewick/craft';
import { caption } from '../kitewick/lettering';
import { night, bronze, verde, gilt } from '../heights/palette';
import type { Zone } from '../zone';

const glass:Paint={color:[0x3b89a5,0x91ffe4],kind:4,emissive:1.63};
const dye:Paint={color:[0x92313e,0xf25128],finish:16};
const linen:Paint={color:0xffe4ad,finish:16};
const thread:Paint={color:0xb17049,finish:16};
const {sin,cos}=Math;

function cork(b:MeshBuilder,x:number,y:number,z:number,turn:number){
  b.push().translate(x,y,z).rotateZ(turn);
  b.lathe([[.001,-.262],[.117,-.231],[.184,-.136],[.198,.062],[.143,.188],[.079,.242],[.001,.247]],11,dye);
  b.cyl(.193,.197,.068,11,linen,0,-.017,0);
  b.cyl(.081,.123,.047,9,brass,0,.202,0);
  b.torus(.065,.014,5,13,hemp,0,.296,0);
  b.pop();
}

function sling(b:MeshBuilder){
  // At the bottom of the hanging net one quadrant is sewn in blue.
  // The continuous top surface remains flat enough for a running step.
  const point=(u:number,w:number)=>{
    const d=(1.-Math.pow(Math.abs(u),2.591))*(1.-w*w);
    return V(4.197*u,-.145-.823*d,2.774*w);
  };
  for(let i=0;i<=18;i++)for(let j=0;j<=12;j++){
    const u=i/9-1,w=j/6-1;
    const p=point(u,w),mat=i<9&&j<6?verde:thread;
    if(i<18)b.pole(p,point(u+1/9,w),.026,5,mat);
    if(j<12)b.pole(p,point(u,w+1/6),.031,5,i===9?hemp:mat);
    if((i+j)%3===0)b.blob(.063,.057,.058,0,i===9||j===6?dye:hemp,p.x,p.y,p.z);
  }
  for(const side of SIDES){
    for(let i=0;i<7;i++){
      const x=(i-3)*1.277,z=2.871*side;
      b.torus(.197,.038,5,14,hemp,x,-.114,z);
      cork(b,x,-.517,z,.126*sin(i*2+side));
    }
    stay(b,V(-4.3,-.081,2.86*side),V(4.3,-.083,2.86*side),.273,.051,hemp,12);
  }
  // The central bronze eye marks the point the hoist takes hold.
  for(let j=0;j<20;j++){
    b.push().rotateY(j*TAU/20);
    b.box(.179,.057,j%5?.212:.494,j%5?bronze:gilt,0,.021,1.33);
    b.pop();
  }
  b.ring(1.311,.071,6,32,verde,0,.011,0);
  b.ring(1.19,.049,6,30,glass,0,.021,0);
  for(const s of SIDES){
    b.push().rotateY(s*.038);
    b.beam(V(s*.845,.046,-.276),V(.011,.046,.517),.118,linen);
    b.beam(V(s*.516,.05,-.596),V(0,.05,-.176),.127,dye);
    b.pop();
  }
}

function wheel(b:MeshBuilder,r:number){
  b.torus(r,.071,6,22,bronze);
  b.torus(r*.79,.047,6,22,brass);
  b.push().rotateX(PI/2);
  b.cyl(.141,.158,.396,12,night,0,-.202,0);
  b.cyl(.083,.111,.076,8,gilt,0,.18,0);
  b.pop();
  for(let i=0;i<8;i++){
    b.push().rotateZ(TAU*i/8);
    b.box(.046,r,.091,gilt,0,r*.49,0);
    b.blob(.068,.092,.059,0,i%2?dye:linen,0,r,.05);
    b.pop();
  }
}

function rig(z:Zone){
  const net=z.h.sites.get('nan_net_platform')!;
  const point=z.h.sites.pos('nan_landing_net')!;
  const fairleads=SIDES.map(s=>{
    const edge=z.rim('fisher_cove',point.x+7.53*s,point.z-17,.851);
    return edge.sub(point);
  });
  const fixed=z.piece(({b})=>{
    sling(b);
    for(let i=0;i<2;i++){
      const p=fairleads[i],s=SIDES[i],x=4.283*s;
      const head=V(x,p.y+3.651,2.5);
      const foot=V(p.x,p.y-.855,p.z);
      b.pole(foot,V(p.x,head.y,p.z),.266,9,beam,.194);
      b.pole(V(p.x,head.y,p.z),head,.194,8,redwood,.145);
      b.pole(foot,head.clone().lerp(V(p.x,head.y,p.z),.237),.129,8,beam,.093);
      b.pole(V(p.x,p.y,p.z),V(p.x,p.y+.457,p.z),.321,9,bronze,.283);
      b.pole(V(p.x,head.y,p.z),V(p.x,head.y+1.491,p.z),.083,7,brass,.036);
      stay(b,V(p.x,head.y+1.478,p.z),head,.126,.051,hemp);
      for(const side of SIDES){
        const h=4.281*s+side*.354;
        b.pole(V(h,head.y,head.z),V(h,.099,head.z),.037,6,hemp);
        b.pole(V(h,.099,head.z),V(x,-.024,2.836),.053,6,bronze);
      }
      b.pole(V(x,.349,head.z),V(x,.349,2.779),.082,6,redwood);
      stay(b,V(x,-.176,-2.814),V(x,4.762,head.z),.493,.046,hemp);
      b.pole(head,V(x,p.y+3.548,head.z+.236),.133,9,gilt);
      b.push().translate(x,head.y,head.z);
      wheel(b,.356);
      b.pop();
      // Small marker lamps are deliberately off the centreline.
      b.cyl(.181,.184,.364,12,glass,p.x,head.y+1.268,p.z);
      b.cyl(.036,.208,.129,9,bronze,p.x,head.y+1.631,p.z);
    }
    b.push().translate(0,-.264,-3.046).rotateY(PI);
    b.box(3.456,.631,.149,gilt);
    b.box(3.362,.571,.166,verde);
    b.push().translate(0,0,.091);
    caption(b,'NAN’S HOIST',.261,2.943,linen);
    b.pop().pop();
  });
  fixed.name='Nan • four knots';
  net.anchor!.add(fixed);
  const drums=SIDES.map(s=>{
    const drum=z.piece(({b})=>wheel(b,.357));
    drum.position.set(4.281*s,.212,2.5);
    drum.name='Net winch';
    net.anchor!.add(drum);
    return drum;
  });
  let pulse=0,aboard=false,turn=0;
  return (dt:number)=>{
    const player=z.ctx!.player;
    if(player.platform===net.platform&&!aboard)pulse=1.1;
    if(player.platform!==net.platform&&aboard&&player.launched)pulse=4.667;
    aboard=player.platform===net.platform;
    pulse*=Math.exp(-dt*1.431);
    turn+=pulse*3.139*dt;
    for(let i=0;i<2;i++)drums[i].rotation.z=SIDES[i]*turn;
  };
}

export function lowerLanding(z:Zone){
  let run:ReturnType<typeof rig>|undefined;
  return (dt:number)=>{
    if(!z.ctx!.rpg.flag('nan_nets_rehung'))return;
    run??=rig(z);
    run(dt);
  };
}
