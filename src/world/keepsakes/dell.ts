/** The bells on Dell's hay cart answer a moving fan. Three lengths
 * of ribbon carry their colours back to the free herd at Goatfell. */
import { type Group, Mesh, type Object3D, type Vector3, type BufferGeometry } from 'three';
import type { EnemyViews } from '../../entities/enemyViews';
import { MeshBuilder, type Paint } from '../../util/meshBuilder';
import { audio } from '../../core/audio';
import { propMaterialDouble } from '../../render/materials';
import { P, PI, SIDES, V, beam, brass, hemp, redwood } from '../kitewick/craft';
import { caption } from '../kitewick/lettering';
import { bronze, gilt, night } from '../heights/palette';
import type { Zone } from '../zone';

const hues=[0xe84530,0x32896b,0x5c438b];
const names=['BISCUIT','TURNIP','HER LADYSHIP'];
const {cos,sin}=Math;

function bell(b:MeshBuilder,i:number){
  const strap:Paint={color:hues[i],finish:16};
  b.pole(V(0,.059,0),V(0,-.141,0),.026,7,hemp);
  b.torus(.069,.019,7,13,brass,0,-.124,0);
  b.torus(.055,.018,7,13,strap,0,-.125,.019);
  b.cyl(.067,.108,.086,12,bronze,0,-.239,0);
  const row=(u:number,a:number)=>{
    // A dent in the lower lip of Biscuit's bell.
    const dent=i===0?Math.exp(-((a-.44)**2)*7.2)*Math.max(0,u-.524)*.16:0;
    const r=.083+.153*Math.pow(u,.56)+.049*Math.pow(u,8)+.042*sin(6.29*u)-dent;
    return V(sin(a)*r,-.225-u*.342+dent*.573,cos(a)*r);
  };
  for(let j=0;j<32;j++){
    const a=PI*(j/16-1),A=a+PI/16;
    for(let r=0;r<10;r++){
      const u=r*.1,v=u+.1;
      b.quad(row(u,a),row(v,a),row(v,A),row(u,A),r===3?strap:r===9?gilt:bronze,true);
    }
    b.tri(row(1,a),row(1,A),V(0,-.507,0),night,true);
  }
  b.ring(.193,.014,6,20,gilt,0,-.311,0);
  b.ring(.201,.011,6,20,gilt,0,-.369,0);
  b.blob(.065,.081,.064,1,gilt,0,-.581,0);
  for(let j=0;j<=i;j++){
    b.push().rotateY((j-i/2)*.534).translate(0,-.451,.192).rotateZ(PI/4);
    b.box(.059,.059,.022,gilt);
    b.box(.033,.033,.032,strap);
    b.pop();
  }
}

function arch(b:MeshBuilder){
  for(const s of SIDES){
    b.box(.093,1.821,.116,beam,s*.784,2.135,1.2);
    b.beam(V(s*.784,2.354,1.2),V(s*.781,1.364,.496),.074,redwood);
    b.box(.148,.169,.137,brass,s*.784,1.472,1.2);
    b.box(.153,.096,.151,bronze,s*.784,2.798,1.2);
    b.pole(V(s*.784,2.968,1.2),V(s*.784,3.118,1.2),.064,8,brass,.013);
  }
  b.box(2.242,.136,.134,redwood,0,2.853,1.2);
  b.box(2.276,.04,.149,brass,0,2.898,1.2);
  names.forEach((text,j)=>{
    b.push().translate(.672*(j-1),2.989,1.297);
    b.box(.655,.174,.063,brass);
    b.box(.627,.137,.072,{color:hues[j],finish:16});
    b.push().translate(0,0,.04);
    caption(b,text,.079,.537,{color:P.ivory});
    b.pop().pop();
  });
}

function bow(index:number){
  const b=new MeshBuilder();
  const dye:Paint={color:hues[index],finish:16,sss:.464};
  for(const s of SIDES){
    b.push().rotateZ(s*.366);
    const loop=V(s*.124,.021,.022);
    b.tri(V(0,0,0),V(s*.098,.072,-.016),loop,dye);
    b.tri(V(0,0,0),loop,V(s*.126,-.043,-.013),dye);
    b.pole(V(.008*s,.011,0),loop,.006,5,gilt);
    b.quad(V(0,0,0),V(.037*s,-.009,0),V(.093*s,-.13,.014),V(.025*s,-.119,.019),dye);
    b.quad(V(.025*s,-.119,.019),V(.093*s,-.13,.014),V(.119*s,-.189,-.024),V(.068*s,-.213,-.012),dye);
    b.pop();
  }
  b.blob(.036,.026,.022,1,brass,0,0,.014);
  return b.build();
}

function ribbonColours(z:Zone,views:EnemyViews){
  const cloth=new WeakMap<Object3D,Mesh>();
  const ties:BufferGeometry[]=[];
  return ()=>{
    for(const {e,root,rigs} of views.views.values()){
      if(e.kind!=='goat'||!e.spawnId.startsWith('goatfell_')||!rigs.length)continue;
      const neck=rigs[0].bone('chime');
      if(!neck)continue;
      let ribbon=cloth.get(root);
      if(!e.alive||e.pos.distanceToSquared(z.ctx!.player.pos)>41*41){
        if(ribbon)ribbon.visible=false;
        continue;
      }
      if(!ribbon){
        const i=e.id%3;
        ties[i]??=bow(i);
        ribbon=new Mesh(ties[i],propMaterialDouble());
        ribbon.name=names[i];
        neck.add(ribbon);
        ribbon.position.set(0,.017,.014);
        cloth.set(root,ribbon);
      }
      ribbon.visible=true;
      const t=z.time-(e.fx.herdNote??-5);
      const kick=t>=0&&t<1?sin(t*24)*Math.exp(-3*t):0;
      neck.rotation.z+=kick*.582;
      ribbon.rotation.set(.214*sin(z.time*5+e.id),.106*sin(z.time*8+e.id),-.126*sin(z.time*9.68));
    }
  };
}

export function cartBells(z:Zone,views:EnemyViews){
  const at=z.pt('millstone',1.5,-1.5);
  const braid=ribbonColours(z,views);
  let cart:Group|undefined;
  const voices:Group[]=[],struck=[-10,-10,-10];
  const sound=V(0,0,0),to=V(0,0,0);
  const update=()=>{
    if(!z.ctx!.rpg.flag('dell_bells_returned'))return;
    braid();
    const near=at.distanceToSquared(z.ctx!.player.pos)<76*76;
    if(cart)cart.visible=near;
    if(!near)return;
    if(!cart){
      cart=z.piece(({b})=>arch(b));
      cart.name='Dell • recovered bells';
      cart.position.copy(at);
      cart.rotation.y=.3;
      for(let i=0;i<3;i++){
        const body=z.piece(({b})=>bell(b,i));
        body.name=names[i];
        body.position.set(.672*(i-1),2.777,1.201);
        body.scale.setScalar([.97,.847,1.013][i]);
        cart.add(body);
        voices.push(body);
      }
    }
    for(let i=0;i<3;i++){
      const t=z.time-struck[i];
      const turn=sin(t*16)*Math.exp(-2.51*t);
      voices[i].rotation.set(.076+.126*sin(2.1*z.time+.63*i)+turn,.145*cos(z.time+i),turn*.368);
    }
  };
  function strike(origin:Vector3,dir:Vector3,range:number,arc:number){
    if(!cart?.visible||origin.distanceToSquared(at)>169)return;
    for(let i=0;i<voices.length;i++){
      if(z.time-struck[i]<.163)continue;
      voices[i].getWorldPosition(sound);
      sound.y-=.439;
      to.subVectors(sound,origin);
      if(Math.abs(to.y)>2.4)continue;
      to.y=0;
      if(to.lengthSq()>range*range||to.normalize().dot(dir)<cos(arc*PI/360))continue;
      struck[i]=z.time;
      audio.play('wisp_chime',{pos:sound,power:.467,pitch:[.842,1.251,1.494][i],volume:.76});
    }
  }
  return {update,strike};
}
