/**
 * A string of little Mossbacks above the water. Each is a real open
 * tube. Walk under the line and the inside of the cloth is visible.
 * Pitch is integrated from the bridle to the tail to keep the seam at
 * its cut length as each pocket of air empties.
 */
import { BufferAttribute, DynamicDrawUsage, Mesh, type Vector3 } from 'three';
import { propMaterialDouble } from '../../render/materials';
import { LAYER_SHADOW } from '../../render/engine';
import { hexRgb, KIND, MeshBuilder } from '../../util/meshBuilder';
import { brass, redwood, hemp, beam, V, PI, TAU, ease } from '../kitewick/craft';
import { gilt, bronze, night } from '../heights/palette';
import type { Zone } from '../zone';

const {sin,cos,abs}=Math;
const ink=0x372344,ivory=0xffedbd,gold=0xffbd43;
const dyes=[
  [0x9a2138,0xe94523,0xff7c3a],[0x223464,0x008993,0x2de4c3],
  [0x7d244d,0xf04655,0xff907a],[0x9a3c20,0xff8920,0xffcb38],
  [0x402263,0x6150b1,0xc585dd]
];
const sections=[0,.134,.155,.181,.205,.239,.276,.308,.331,.358,.391,.435,.486,.535,.587,.637,.687,.748,.783,.823,.846,.907,.988,1.045];
const rings=20;
interface Strip {entry:number;last:number;t:number}
interface Sock {at:Vector3;size:number;strips:Strip[];seed:number}

function staff(b:MeshBuilder,at:Vector3,base:number){
  const h=at.y-base;
  b.push().translate(at.x,at.y,at.z);
  b.cyl(.069,.128,h+.523,10,redwood,0,-h-.312,0);
  for(let i=0;i<5;i++){
    const y=-i*h/5;
    b.cyl(.094+.011*i,.098+.011*i,.157,10,i?beam:bronze,0,y-.078,0);
    for(const s of [-1,1])b.cyl(.1+.011*i,.1+.011*i,.023,10,i?hemp:gilt,0,y+s*.067,0);
  }
  b.lathe([[.069,.171],[.122,.201],[.097,.252],[.166,.32],[.093,.377],[.087,.403],[.027,.412]],11,brass);
  b.blob(.107,.177,.107,0,night,0,.447,0);
  b.torus(.149,.018,5,16,gilt,0,.511,0);
  b.cyl(.08,.025,.146,7,brass,0,.656,0);
  b.pop();
}

function weave(b:MeshBuilder,at:Vector3,size:number,index:number):Sock{
  const c=dyes[index%dyes.length];
  const strips:Strip[]=[];
  const last=sections.length-1;
  function swatch(i:number,j:number){
    const h=Math.min(j,rings-1-j);
    if(!i)return gold;
    if(i===1||i===8||i===18||i===last-1)return gold;
    if(i===2||i===7||i===17)return ivory;
    if(i>=3&&i<7)return h<7?c[1]:c[2];
    if(h>=8)return ivory;
    if(i>8&&i<17){
      if(h===7)return c[2];
      if(i===10||i===14)return gold;
      if(i===12||i===16)return c[0];
      return c[h<=2?1:2];
    }
    return c[h<2?0:h>5?2:1];
  }
  // x is distance along a stitch. y,z define a fabric section in its
  // own moving frame. The notch at the end splits the two tail lobes.
  function row(i:number){
    const t=sections[i];
    const f=ease(.783,1.045,t);
    const start=b.vertexCount;
    for(let j=0;j<rings;j++){
      if(i===0)continue;
      const cords=i===1&&j%5===0;
      for(let side=0;side<2;side++){
        if(i<last){
          const col=hexRgb(swatch(i,j));
          span(j+side,col);
        }
        if(i>1){
          const col=hexRgb(swatch(i-1,j));
          span(j+side,col);
        }
      }
      if(cords){
        const col=hexRgb(0x784338);
        const first=b.vertexCount;
        for(const k of [j,j+.38]){
          span(k,col);
          b.rawVertex(-t,0,0,0,1,0,...col,1,KIND.plain,0,0,.32,undefined,16);
        }
        b.rawTri(first,first+1,first+2);b.rawTri(first+1,first+3,first+2);
      }
    }
    if(i===5){
      // Sew the eye in concentric layers just proud of the curved silk.
      for(const side of [-1,1]){
        for(const [diameter,dx,dy,lift,dye] of [
          [.061,0,0,.009,c[0]],[.054,0,0,.011,gold],[.039,0,0,.013,ivory],
          [.032,-.004,0,.015,ink],[.013,-.015,.011,.017,ivory]
        ]){
          const col=hexRgb(dye);
          const first=b.vertexCount;
          for(let j=0;j<18;j++){
            const x=dx+diameter*cos(j*TAU/18),h=dy+diameter*sin(j*TAU/18);
            const a=Math.acos(h/.14)*side;
            const r=nearRadius(.122+.018*sin((t+x)*PI)+lift,a,t+x);
            b.rawVertex(x,h,r*sin(a),0,cos(a),sin(a),...col,1,KIND.plain,0,0,.328,undefined,16);
          }
          for(let j=1;j<17;j++)b.rawTri(first,first+j,first+j+1);
        }
      }
    }
    function span(j:number,col:[number,number,number]){
      const a=TAU*j/rings;
      const width=(.122+.018*sin(PI*t)-.066*ease(.375,.783,t))+.102*f;
      const radius=nearRadius(width,a,t);
      const back=f*.131*abs(sin(a));
      const edge=t>.39&&t<.748?(.026-.053*(j%2)):.0;
      b.rawVertex(edge-back,cos(a)*radius,sin(a)*radius*(1-.91*f),0,cos(a),sin(a),...col,
        .923+.077*cos(a),KIND.plain,0,0,.58,undefined,16);
    }
    strips.push({t,entry:start,last:b.vertexCount});
  }
  function nearRadius(r:number,a:number,t:number){
    return r*(1+.044*sin(6*a+t*8)+.024*cos(a*3));
  }
  for(let i=0;i<=last;i++)row(i);
  // Faces on either side of a colour break have independent vertices.
  for(let i=1;i<last;i++){
    const first=i===1;
    const end=i+1===last;
    for(let j=0;j<rings;j++){
      const a=strips[i].entry+(first?2:4)*j+(first?4*Math.ceil(j/5):0);
      const d=strips[i+1].entry+(end?2:4)*j+(end?0:1);
      b.rawTri(a,a+(first?1:2),d);b.rawTri(d,a+(first?1:2),d+(end?1:2));
    }
  }
  return {at,size,strips,seed:index};
}

export function streamers(z:Zone){
  const rock=z.h.sites.interactable('pim')!.pos;
  const p=(dx:number,h:number,dz:number)=>rock.clone().add(V(dx,h,dz));
  const heads=[p(.37,2.012,4.84),p(-18.6,.546,-2.231),p(-56.85,.935,-13.31)];
  const socks:Sock[]=[];
  const cloth=new MeshBuilder();
  const rig=z.piece(({b})=>{
    for(const top of heads){
      const foot=z.pt('windfall',top.x-22,top.z+72);
      staff(b,top,foot.y);
    }
    for(let n=0;n<2;n++){
      const top=heads[n],far=heads[n+1];
      const here=(s:number)=>{
        const point=top.clone().lerp(far,s);
        point.y-=4*s*(1-s)*(n?1.91:.557);
        return point;
      };
      for(let i=0;i<22;i++)b.pole(here(i/22),here((i+1)/22),.021,6,hemp);
      for(const u of (n?[.161,.393,.631,.883]:[.154,.283,.452,.642,.86])){
        const at=here(u);
        const size=n?3.32+2.4*u:1.396+1.938*u;
        b.pole(at,at.clone().setY(at.y-.106*size),.019,5,bronze);
        b.blob(.071,.047,.067,0,brass,at.x,at.y,at.z);
        at.y-=.106*size;
        b.blob(.059,.069,.057,0,brass,at.x,at.y,at.z);
        socks.push(weave(cloth,at,size,socks.length));
      }
    }
  });
  rig.name='Windfall • nine little whales';
  const geo=cloth.build();
  const pos=geo.getAttribute('position') as BufferAttribute;
  const nor=geo.getAttribute('normal') as BufferAttribute;
  const local=new Float32Array(pos.array);
  const normal=new Int8Array(nor.array);
  pos.setUsage(DynamicDrawUsage);nor.setUsage(DynamicDrawUsage);
  geo.boundingSphere!.center.copy(heads[0]).lerp(heads[2],.5);
  geo.boundingSphere!.radius=40;
  const mesh=new Mesh(geo,propMaterialDouble());
  mesh.name='Windfall • the wind dies up the hill';
  mesh.layers.enable(LAYER_SHADOW);rig.add(mesh);

  function bend(sock:Sock,t:number,still:number){
    const {size,at,strips,seed}=sock;
    const phase=t*(5.713-size*.476)+seed*3.839;
    const free=1-still;
    const phi=.822+free*.141*sin(phase*.655);
    let x=at.x,y=at.y,a=at.z;
    for(let i=1;i<strips.length;i++){
      const part=strips[i],u=part.t;
      const wave=sin(phase-8.3*u);
      const yaw=phi+free*u*.546*sin(phase-5.9*u);
      const tilt=still*(PI/2+.009*wave)+free*(.179+wave*(.126+u*.17));
      const up=cos(tilt),down=sin(tilt),dx=cos(yaw),dz=sin(yaw);
      const step=(u-strips[i-1].t)*size;
      x+=step*up*dx;y-=step*down;a+=step*up*dz;
      const thin=1-still*.857*ease(.17,.46,u);
      for(let j=part.entry;j<part.last;j++){
        const k=j*3;
        const advance=local[k]*size;
        const h=local[k+1]*size;
        const wide=local[k+2]*size*thin;
        const reach=advance*up+h*down;
        pos.setXYZ(j,x+reach*dx-wide*dz,y+h*up-advance*down,a+reach*dz+wide*dx);
        const v=j*4;
        const nh=normal[v+1]/127,nw=normal[v+2]/127;
        nor.setXYZ(j,dx*nh*down-dz*nw,nh*up,dz*nh*down+dx*nw);
      }
    }
  }
  let last=-1;
  return (still:number)=>{
    const t=z.time;
    const d=rock.distanceToSquared(z.ctx!.player.pos);
    rig.visible=d<197**2;
    if(!rig.visible||(!still&&t>=last&&t-last<(d>76**2?.113:.022)))return;
    last=t;
    for(const sock of socks){
      const delay=(8-sock.seed)*.078;
      bend(sock,t,ease(delay,delay+.365,still));
    }
    pos.needsUpdate=nor.needsUpdate=true;
  };
}
