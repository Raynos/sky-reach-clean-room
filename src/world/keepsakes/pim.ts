/** Eight small woodcuts at Windfall. Each piece is pinned to a cord
 * in the same order as the overlooks and has its own empty space. */
import type { Group } from 'three';
import type { MeshBuilder, Paint } from '../../util/meshBuilder';
import { PI, SIDES, V, brass, beam, hemp, redwood } from '../kitewick/craft';
import { caption } from '../kitewick/lettering';
import type { Zone } from '../zone';

const paper: Paint={color:0xffe0a0, finish:16};
const sky: Paint={color:0xf9aa65, finish:16};
const haze: Paint={color:0xbc735e, finish:16};
const indigo: Paint={color:0x3d3554, finish:16};
const jade: Paint={color:0x397781, finish:16};
const persimmon: Paint={color:0xc64133, finish:16};
const plum: Paint={color:0x4f263c, finish:16};
const names=['KITEWICK','WINDFALL','GOATFELL','BELFRY','PERCH','CROWN','GALESPINE','AERIE'];
const {cos,sin}=Math;

function print(b:MeshBuilder,index:number) {
  // Lithographic layers on the same sheet. The thin offset also
  // separates silhouettes from the paper's shadow from low angles.
  let z=.22;
  function strokes(dye:Paint,...xy:number[]){
    for(let i=0;i+3<xy.length;i+=2) {
      const x=xy[i],y=xy[i+1],dx=xy[i+2]-x,dy=xy[i+3]-y;
      const width=.795/Math.max(.01,Math.hypot(dx,dy)),u=-width*dy,v=width*dx;
      b.quad(V(x-u,y-v,z),V(x+dx-u,y+dy-v,z),V(x+dx+u,y+dy+v,z),V(x+u,y+v,z),dye);
    }
  }
  function rect(dye:Paint,x:number,y:number,w:number,h:number){
    b.quad(V(x,y,z),V(x+w,y,z),V(x+w,y+h,z),V(x,y+h,z),dye);
  }
  function hill(dye:Paint,x:number,y:number,w:number,h:number){
    b.tri(V(x-w,y,z),V(x+w,y,z),V(x+.151*w,y+h,z),dye);
  }
  function disc(dye:Paint,x:number,y:number,w:number,h=w){
    const pt=(a:number)=>V(x+cos(a*PI/10)*w,y+sin(a*PI/10)*h,z);
    for(let i=0;i<20;i++)b.tri(V(x,y,z),pt(i),pt(i+1),dye);
  }
  const next=()=>{z+=.125;};
  b.push().scale(.0081);
  b.box(88,62,.364,paper,0,0,0);
  rect(sky,-40,-16,80,43);
  next();
  const phase=index%2?1:-1;
  disc(paper,phase*22,14,9);
  disc(paper,-phase*23,9,16,1.6);
  disc(paper,-phase*17,10.4,7,2.1);
  next();
  for(let i=0;i<3;i++)hill(haze,-26+26*i,-16,14,13+9*cos((i+.41)*2.17+index*1.36));
  next();
  function gull(x:number,y:number){
    strokes(indigo,x-5,y+2,x-2,y+1,x,y-1.5,x+2,y+1.25,x+6,y+2.5);
  }
  gull(-phase*25,19);
  if(index===0){ // Gables and the red diamond on the mast.
    hill(jade,-15,-15,22,23);
    hill(jade,11,-14,20,19);
    rect(indigo,-36,-16,73,6);
    strokes(indigo,4,-9,4,18);
    next();
    b.quad(V(-4,13,z),V(4,3,z),V(12,13,z),V(4,23,z),persimmon);
    hill(indigo,-17,-10,14,14);
    hill(indigo,12,-10,23,12);
    next();
    for(const x of [-19,-14,4,9,14,19])rect(paper,x,-13,2.1,4.5);
    strokes(paper,4,6,4,20,-1,14,9,14);
  } else if(index===1){
    rect(jade,-40,-16,80,13);
    rect(indigo,-12,-3,17,14);
    next();
    rect(persimmon,-15,10,23,2);
    hill(indigo,-4,12,14,10);
    for(let i=0;i<5;i++)rect(paper,-32+i*9,-6-2*(i%4),6+3*(i%2),1.6);
    for(const x of [-10,-6,-2,2])rect(paper,x,4,1.5,3.5);
    strokes(indigo,-4,20,-4,24);
    strokes(persimmon,-3,24,8,22,-2,21);
  } else if(index===2){
    disc(jade,0,-8,38,7);
    for(const x of [-28,-14,0,14,28]){
      const h=21-.294*Math.abs(x);
      rect(indigo,x-4,-9,8,h);
      rect(indigo,x-5,-9+h,10,3);
    }
    next();
    disc(persimmon,-.3,6,3.1);
    disc(paper,-.3,6,1.1);
    for(const x of [-31,-18,9,22])rect(paper,x,-12,5,1.09);
    gull(10,16);
  } else if(index===3){
    for(const s of SIDES){
      rect(indigo,20*s-3,-15,6,27);
      hill(indigo,20*s,12,6,8);
      strokes(jade,19*s,10,14*s,13,8*s,14,0,14);
    }
    next();
    disc(persimmon,0,2,9);
    rect(persimmon,-9,-6,18,8);
    rect(indigo,-13,-9,26,3);
    disc(indigo,0,-12,2.9);
    strokes(indigo,0,10,0,14);
    next();
    strokes(paper,-6,-2,-6,4,-2,7);
  } else if(index===4){
    for(let i=0;i<4;i++){
      const h=i*4+11;
      rect(i%2?indigo:jade,-24+9*i,-15,9,h);
      hill(indigo,-19+9*i,-15+h,6,5);
      next();
    }
    rect(indigo,-4,8,23,2);
    strokes(indigo,16,9,16,15);
    disc(persimmon,16,18,3.5);
    gull(-12,17);gull(28,6);
  } else if(index===5){
    disc(indigo,0,1,35,11);
    next();
    disc(jade,0,4,28,7);
    for(let i=0;i<5;i++){
      const x=-27+i*13;
      rect(indigo,x-2.5,2,5,5+(i%3)*5);
    }
    next();
    strokes(persimmon,-28,14,-13,20,8,19,18,15,15,7,0,2,-7,-3,1,-13);
    disc(paper,16,14,1.4);
    strokes(paper,-23,-2,-13,-5,-3,-6);
  } else if(index===6){
    for(const x of [-23,13,0]){
      const h=x?27:37;
      hill(x===13?jade:indigo,x,-16,17,h);
      next();
      hill(paper,x+1.8,-16+h*.71,4.8,h*.29);
      next();
    }
    strokes(paper,-14,-11,7,-5,16,1);
    gull(18,18);
  } else {
    for(const x of [-16,15]){
      rect(indigo,x-5,-14,10,22);
      hill(indigo,x,7,11,16);
      next();
      rect(paper,x-1,0,2,5);
      strokes(persimmon,x-10,7,x+10,7);
    }
    strokes(indigo,-15,-1,0,-6,15,-1);
    disc(jade,0,-13,29,2.5);
    gull(-1,14);gull(6,19);
  }
  next();
  rect(persimmon,32,-27,7,7);
  next();
  strokes(paper,33,-24,36,-22,37,-26);
  b.push().translate(-3,-23,z);
  caption(b,names[index],6.45,55,plum);
  b.pop().pop();
}

function frame(b:MeshBuilder){
  b.box(3.567,1.44,.124,beam,0,0,-.15);
  for(let i=0;i<7;i++)b.box(3.446,.191,.056,i%2?redwood:beam,0,(i-3)*.197,-.068);
  for(const side of SIDES){
    const x=side*1.693;
    b.box(.143,3.912,.154,redwood,x,-1.22,-.199);
    b.box(.205,.16,.217,brass,x,.777,-.199);
    b.box(3.622,.109,.198,brass,0,side*.728,-.097);
    b.beam(V(x,-1.25,-.202),V(side*1.074,-.729,-.146),.119,redwood);
    b.pole(V(x,.812,-.199),V(x,.959,-.199),.102,9,brass,.001);
    b.box(3.228,.608,.056,plum,0,side*.315,-.037);
  }
  for(const y of [-.044,.588]){
    b.pole(V(-1.743,y,.014),V(1.743,y,.014),.012,7,hemp);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.787;
      b.box(.068,.119,.049,brass,x,y+.008,.038);
      b.blob(.02,.018,.019,0,persimmon,x,y+.023,.066);
      b.torus(.077,.009,5,18,brass,x,y-.273,.003);
    }
  }
  b.box(1.356,.305,.149,redwood,0,.893,-.149);
  b.push().translate(0,.893,-.069);
  caption(b,'PIM',.176,.68,paper,true);
  b.pop();
  // A pencil ledge, two chalk sticks and a pot of vermilion.
  b.box(3.541,.084,.305,redwood,0,-.773,.021);
  b.cyl(.103,.082,.124,12,indigo,1.355,-.735,.078);
  b.cyl(.074,.074,.011,12,persimmon,1.355,-.616,.078);
  for(let i=0;i<2;i++){
    b.pole(V(1.35,-.62,.06),V(1.174+.253*i,-.282+.056*i,.076),.012,6,hemp);
    b.pole(V(-1.22,-.711,.035+.079*i),V(-.823,-.711,.081+.048*i),.015,7,i?paper:persimmon);
  }
}

export function pimWall(z:Zone){
  const pivot=z.pt('windfall',26.89,-14.3,1.523);
  let wall:Group|undefined;
  const sheets:Group[]=[];
  return ()=>{
    const rpg=z.ctx!.rpg;
    const visible=!!rpg.flag('pim_vista_sketches') && pivot.distanceToSquared(z.ctx!.player.pos)<67*67;
    if(wall)wall.visible=visible;
    if(!visible)return;
    if(!wall){
      wall=z.piece(({b})=>frame(b));
      wall.name='Pim • the eight horizons';
      wall.position.copy(pivot);
      wall.rotation.y=-.669;
    }
    const seen=rpg.core.state.collectibles.vista;
    for(let i=0;i<names.length;i++){
      const pinned=seen.includes('vista_'+(i+1));
      if(sheets[i])sheets[i].visible=pinned;
      if(!pinned)continue;
      if(!sheets[i]){
        const sheet=z.piece(({b})=>{
          b.push().translate(0,-.243,0);
          print(b,i);
          b.pop();
        },false);
        sheet.name=names[i];
        sheet.position.set((i%4-1.5)*.787,i<4?.588:-.044,.021);
        wall.add(sheet);
        sheets[i]=sheet;
      }
      sheets[i].rotation.set(-.061+.035*sin(z.time*2.86+i),0,.037*cos(i*12.35+z.time*.89)+.014*sin(z.time*4.1));
    }
  };
}
