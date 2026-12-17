import { Mesh } from 'three';
import { propMaterialDouble } from '../../render/materials';
import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import { PI, TAU, P, SIDES, V, brass, hemp } from './craft';

const glaze:Paint={ color:[0xb6223d,0xff7744], finish:20, emissive:.24 };
const butter:Paint={color:[0xb95726,0xffcf70],sss:.41};
const blue:Paint={color:[0x1d536d,0x83ccc2],finish:20};
const milk:Paint={color:[0xe3c788,0xfff8cf]};
const ochre:Paint={color:[0x713e24,0xd78a42],grain:true};

export function plum(b:MeshBuilder) {
  b.lathe([[.014,-.128],[.097,-.11],[.139,-.069],[.161,.027],[.141,.089],[.081,.13],[.027,.106],[.009,.091]],
    14,{color:[0x781949,0xe94b52],finish:18,sss:.593,emissive:.37});
  b.pole(V(0,.091,0),V(-.034,.197,0),.015,6,ochre,.01);
  for(const side of SIDES) {
    const mid=V(.078,.199,.022);
    const p=V(.09,.18,.025+side*.066);
    const tip=V(.202,.223,.04);
    b.tri(V(-.022,.146,0),mid,p,{color:0x92b53b,sss:.6},true);
    b.tri(p,tip,mid,{color:0xc4cb41,sss:.56},true);
  }
  b.blob(.031,.013,.017,0,milk,.057,.083,.121);
  b.blob(.012,.007,.011,0,milk,.108,.068,.097);
}

function letter(b:MeshBuilder){
  b.push().rotateX(-.61);
  b.box(.345,.232,.056,milk);
  for(const s of SIDES) {
    b.beam(V(.167*s,.109,.032),V(0,-.022,.032),.013,ochre);
    b.beam(V(.167*s,-.109,.032),V(.039*s,.005,.032),.011,hemp);
  }
  b.pole(V(0,-.023,.022),V(0,-.023,.049),.042,9,glaze);
  b.pole(V(0,-.023,.049),V(0,-.023,.053),.027,7,brass);
  for(let j=0;j<3;j++)b.box(.17-j*.018,.012,.018,ochre,-.031,-.044+j*.036,-.026);
  b.box(.073,.064,.012,glaze,-.115,.055,-.028);
  b.pop();
}

function spool(b:MeshBuilder){
  b.push().rotateZ(1.32);
  b.cyl(.118,.118,.308,10,blue,0,-.154,0);
  for(let i=0;i<6;i++)b.ring(.117,.007,4,10,i%4?blue:milk,0,-.136+.05*i,0);
  for(const s of SIDES) {
    b.cyl(.156,.149,.044,10,brass,0,s*.172-.02,0);
    b.cyl(.068,.068,.068,8,ochre,0,s*.197-.034,0);
  }
  b.pop();
}

function honey(b:MeshBuilder) {
  b.lathe([[.011,-.142],[.12,-.137],[.141,-.119],[.149,-.015],[.109,.109],[.094,.151],[.009,.157]],
    11,{color:[0xad4930,0xffb32b],finish:25,emissive:.311});
  b.cyl(.084,.079,.051,9,ochre,0,.128,0);
  b.cyl(.088,.142,.069,9,glaze,0,.083,0);
  b.ring(.111,.014,4,10,brass,0,.134,0);
  for(let j=0;j<3;j++){
    b.push().rotateY(j*TAU/3).translate(0,-.025,.141).rotateZ(PI*.25);
    b.box(.109,.109,.017,milk);
    b.box(.059,.059,.023,glaze);
    b.pop();
  }
}

function tray(b:MeshBuilder) {
  b.cyl(.384,.313,.068,14,ochre,0,-.039,0);
  b.ring(.378,.017,5,14,brass,0,.03,0);
}

function buns(b:MeshBuilder) {
  tray(b);
  for(let j=0;j<5;j++){
    b.push().rotateY(j*TAU/5).translate(0,.101,.202);
    b.blob(.107,.101,.15,1,butter);
    for(let i=-1;i<2;i++){
      b.push().translate(0,.193-.101-.013*Math.abs(i),i*.052).rotateY(.453);
      b.box(.103,.013,.022,milk);
      b.pop();
    }
    b.pop();
  }
  b.cyl(.089,.073,.094,9,blue,0,.025,0);
  b.cyl(.054,.055,.071,9,glaze,0,.09,0);
}

/** Share the six shapes across the square. */
export function marketGoods() {
  const material=propMaterialDouble();
  const stock=[plum,letter,spool,honey,buns,tray].map(draw=>{
    const b=new MeshBuilder();
    draw(b);
    return b.build();
  });
  return {
    item:(i:number)=>new Mesh(stock[i],material),
    change:(item:Mesh,i:number)=>{item.geometry=stock[i];},
  };
}

export type Stock=ReturnType<typeof marketGoods>;
