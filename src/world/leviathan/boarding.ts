import { DynamicDrawUsage, Group, Mesh, Vector3, type BufferAttribute } from 'three';
import { audio } from '../../core/audio';
import { RaiderSail } from '../../entities/raiderSail';
import { COL } from '../../fx/fx';
import type { Director } from '../../game/director';
import { LAYER_SHADOW } from '../../render/engine';
import { propMaterial } from '../../render/materials';
import { hexRgb, KIND, MeshBuilder, type Paint } from '../../util/meshBuilder';
import type { Kit } from '../kit';
import { brass, ease, hemp, panel, PI, SIDES, stay, TAU, V } from '../kitewick/craft';
import type { Zone } from '../zone';
import { KiteMother } from './kiteMother';

const { cos, sin } = Math;
const lacquer: Paint = { color: [0x721631, 0xf74926], finish: 12 };
const iron: Paint = { color: [0x201124, 0x574252], kind: KIND.metal, ao:[.64,.98] };
const bone: Paint = { color: [0xbb773c, 0xfff4c0], finish: 3 };
const fuse: Paint = { color: 0xff9b27, kind: KIND.glow, emissive: 2.36 };
const edge: Paint = { color: [0x2b213e, 0xccac93], kind: KIND.metal };
const scarlet = 0xc92429;
const eye = 1.312;
const distance = 22.38;
const hit = .421;
const loose = 1.64;

/** A bladed grapnel. The two copper eyes let the working end turn
 * as the flukes bite. Local +Z goes outboard, toward the red kite. */
function grapnel({b}: Kit) {
  b.push().rotateX(.136);
  b.lathe([[.045,-.48],[.124,-.31],[.108,.151],[.146,.179],[.146,.329],[.091,.39],
    [.088,.72],[.127,.75],[.13,.946],[.089,1.038]],12,iron);
  for (let i=0;i<5;i++) b.ring(.101,.023,5,12,i===1||i===4?brass:lacquer,0,.468+i*.052,0);
  for (const s of SIDES) {
    b.push().rotateY(s*PI/2);
    b.pole(V(0,.16,0),V(0,.431,.376),.114,8,iron,.085);
    b.pole(V(0,.431,.376),V(0,.224,.632),.091,8,iron,.078);
    b.pole(V(0,.23,.63),V(0,-.234,.77),.115,6,edge,.018);
    b.pole(V(0,.23,.63),V(0,.118,.412),.068,6,brass,.006);
    b.pole(V(0,.263,.59),V(0,.202,.643),.119,8,brass);
    b.torus(.15,.033,5,12,brass,0,.245,.122);
    b.sphere(.091,8,5,iron,0,.245,.119);
    b.box(.267,.071,.074,brass,0,.809,.105);
    b.box(.182,.123,.039,lacquer,0,.879,.126);
    b.pop();
  }
  b.pop();
  b.push().translate(0,eye,.177).rotateY(PI/2);
  b.torus(.312,.084,8,20,iron);
  for (const s of SIDES) {
    b.torus(.32,.03,6,24,brass,0,0,s*.073);
    b.torus(.263,.016,5,24,edge,0,0,s*.061);
    for(let tooth=0;tooth<6;tooth++){
      b.push().rotateZ(PI*tooth/3);
      b.box(.048,.094,.176,brass,0,.307,0);
      b.sphere(.023,5,4,bone,0,.316,s*.092);
      b.pop();
    }
  }
  b.pop();
  // A short length of the severed tackle stays on the eye.
  b.pole(V(0,eye,.39),V(0,eye,.81),.092,10,lacquer);
  for(let i=0;i<6;i++){
    b.push().translate(0,eye,.429+i*.062).rotateX(PI/2);
    b.ring(.097,.041,6,11,i===0||i===5?brass:i===2?bone:hemp);
    b.pop();
  }
}

function telltale({b,cloth:c}:Kit) {
  b.pole(V(0,-.164,0),V(0,.68,0),.039,7,iron,.023);
  b.sphere(.076,7,6,brass,0,.69,0);
  // A double swallowtail. The black border comes back through the
  // swallow's bill on each pennant, visible against snow and cloud.
  const high=V(0,.641,.017),low=V(0,-.148,.041);
  const middle=V(.148,.274,.731),top=V(.132,.616,.734),bottom=V(.175,-.097,.728);
  panel(c,high,top,middle,V(0,.251,.024),scarlet,0,.096);
  panel(c,V(0,.251,.024),middle,bottom,low,scarlet,0,.096);
  for(const s of SIDES){
    const p=V(-.135,.27+s*.412,1.476),q=V(.042,.27+s*.176,.937);
    const a=s>0?top:bottom;
    panel(c,a,p,q,middle,scarlet,.096,.24);
    panel(c,V(0,.27+s*.333,.02),V(.153,.27+s*.321,.734),
      V(.157,.27+s*.262,.734),V(0,.27+s*.254,.02),0x32182c,0,.096);
    panel(c,V(.141,.27+s*.322,.736),V(-.127,.27+s*.406,1.454),
      V(-.085,.27+s*.35,1.357),V(.16,.27+s*.264,.73),0xffd376,.096,.224);
    b.push().translate(.053,.244,.302).rotateX(PI/4*s);
    b.box(.101,.105,.632,bone);
    b.pop();
  }
}

function unpicked({b}:Kit) {
  for (let i=0;i<13;i++){
    const t=i*TAU/13;
    const a=V(cos(t)*.071,eye+sin(t)*.071,.747);
    const p=V(cos(t)*.122,eye+sin(t)*.164-.056,.953);
    const q=V(cos(t)*.193,eye+sin(t)*.183-.302,1.013+.173*sin(t*4));
    const dye=[hemp,lacquer,bone,iron][i%4];
    b.pole(a,p,.029,5,dye,.021);
    b.pole(p,q,.021,5,dye,.003);
  }
}

function runner({b}:Kit) {
  // A loose block is dropped on the bank ahead of the harpoon.
  // Its copper wheel is the turning point of the taut line.
  for(const s of SIDES){
    b.pole(V(.48*s,-.32,.165),V(.136*s,1.616,0),.073,8,iron,.047);
    b.pole(V(.394*s,.145,.109),V(.383*s,.229,.107),.092,8,brass);
    b.pole(V(.228*s,1.208,0),V(.179*s,1.78,0),.081,8,lacquer);
    b.pole(V(.571*s,-.35,-.327),V(.26*s,.933,0),.058,7,edge);
    b.push().translate(.168*s,1.76,0).rotateY(PI/2);
    b.torus(.247,.044,6,14,iron);
    b.torus(.242,.024,5,16,brass,0,0,.041*s);
    b.cyl(.092,.088,.387,8,brass,0,-.18,0);
    for (let i=0;i<6;i++){
      b.push().rotateZ(TAU*i/6);
      b.box(.051,.239,.057,lacquer,0,.121,0);
      b.pop();
    }
    b.pop();
  }
  b.pole(V(-.274,1.76,0),V(.274,1.76,0),.083,9,brass);
  b.pole(V(-.19,1.76,0),V(.19,1.76,0),.194,12,iron);
  b.push().translate(0,.25,0).rotateX(-.097);
  b.box(.873,.073,.146,iron);
  b.box(.79,.084,.079,lacquer);
  b.pop();
}

function bridle({b}:Kit){
  for (const s of SIDES){
    stay(b,V(0,0,0),V(.88*s,1.753,.263),.06,.026,hemp);
    stay(b,V(0,0,0),V(.174*s,1.795,-.549),.048,.021,brass);
  }
  b.torus(.245,.057,7,16,iron);
  b.torus(.207,.047,5,15,brass);
  b.pole(V(0,0,-.343),V(0,0,0),.125,9,lacquer);
}

const samples = 148, ends = 4, sides = 6;
/** Real laid rope rather than a scrolling stripe. At each ring the cross
 * section rotates by a sixth turn. We keep the frame through the block
 * even when the free end snaps back vertically. */
function hawser(root: Group) {
  const b=new MeshBuilder();
  const arc=Array.from({length:samples+1},()=>new Vector3());
  const colors=[scarlet,0x462033,0xffca78,0xea3e23].map(hexRgb);
  const shape:{x:number;y:number;nx:number;ny:number}[][]=[];
  for(let i=0;i<=samples;i++){
    const ring=[];
    for(let j=0;j<ends;j++){
      const a=TAU*(j/ends+i*.123);
      const start=b.vertexCount;
      for(let k=0;k<sides;k++){
        const turn=a+TAU*k/sides;
        const nx=cos(turn),ny=sin(turn);
        ring.push({x:.063*cos(a)+nx*.053,y:.063*sin(a)+ny*.053,nx,ny});
        const idx=b.rawVertex(0,0,0,nx,ny,0,...colors[j],.87+.13*cos(turn-a),KIND.plain,0,0,.17,undefined,16);
        if(i===samples)continue;
        const d=start+(k+1)%sides;
        const next=ends*sides;
        b.rawTri(idx,d,idx+next);
        b.rawTri(d,d+next,idx+next);
      }
    }
    shape.push(ring);
  }
  const geo=b.build();
  const points=(geo.getAttribute('position') as BufferAttribute).setUsage(DynamicDrawUsage);
  const normals=(geo.getAttribute('normal') as BufferAttribute).setUsage(DynamicDrawUsage);
  const rope=new Mesh(geo,propMaterial());
  rope.name='The Gull’s four-strand line';
  rope.layers.enable(LAYER_SHADOW);
  rope.frustumCulled=false;
  root.add(rope);
  const u=new Vector3(),v=new Vector3(),w=new Vector3();
  function wind(){
    let j=0;
    u.set(1,0,0);
    for(let i=0;i<=samples;i++){
      const p=arc[i];
      w.subVectors(arc[Math.min(samples,i+1)],arc[Math.max(0,i-1)]).normalize();
      v.crossVectors(w,u).normalize();
      u.crossVectors(v,w);
      for(const {x,y,nx,ny} of shape[i]){
        points.setXYZ(j,p.x+u.x*x+v.x*y,p.y+u.y*x+v.y*y,p.z+u.z*x+v.z*y);
        normals.setXYZ(j,u.x*nx+v.x*ny,u.y*nx+v.y*ny,u.z*nx+v.z*ny);
        j++;
      }
    }
    points.needsUpdate=normals.needsUpdate=true;
  }
  return {arc,wind};
}

/** The barbed end strikes beside Suli. The upper line pulls against
 * the shoulder block until the player cuts the end free. All positions
 * are on Mossback so the flight and an arriving save share a frame. */
function makeTackle(z:Zone, line:NonNullable<Director['mossbackLine']>){
  const from=line.anchor.local!, destination=line.landing.local!;
  const delta=destination.clone().sub(from);
  const span=Math.hypot(delta.x,delta.z);
  const root=new Group();
  root.position.copy(from);
  root.name='Boarding line';
  root.rotation.y=Math.atan2(delta.x,delta.z);
  line.anchor.anchor!.add(root);

  const light=z.piece(({b})=>{
    b.push().translate(0,eye,.177).rotateY(PI/2);
    for(const s of SIDES)b.torus(.311,.02,5,18,fuse,0,0,.104*s);
    b.pop();
    b.sphere(.146,10,8,fuse,0,eye,.175);
    b.push().translate(0,eye,.687).rotateX(PI/2);
    b.ring(.155,.021,6,14,fuse);
    b.pop();
  },false);
  const dart=z.piece(grapnel),fray=z.piece(unpicked),flag=z.piece(telltale);
  dart.add(light,fray,flag);
  flag.position.set(0,eye+.268,.28);
  const block=z.piece(runner);
  block.position.copy(V(0,delta.y-.157,span));
  const held=V(0,block.position.y+2.024,span);
  const moving=new Group(),wing=z.piece(bridle);
  const sail=new RaiderSail();
  sail.visible=true;
  sail.position.set(0,1.72,0);
  sail.scale.setScalar(2.572);
  wing.add(sail);
  const {arc,wind}=hawser(moving);
  const marks=[21,49,77,119].map((i,j)=>{
    const mark=z.piece(telltale);
    mark.scale.setScalar(j===0?.752:.625);
    moving.add(mark);
    return {mark,i};
  });
  moving.add(wing);
  root.add(moving,dart,block);
  const tip=new Vector3(),end=new Vector3(),signal=new Vector3();
  const split=Math.round((span-.819)/(distance-.819)*samples);
  const impact=()=>{
    const at=line.anchor.pos;
    const fx=z.ctx!.fx;
    audio.play('hit_stone',{pos:at,pitch:.72,volume:1.29});
    fx.burst(at,27,COL.dust,4.36,.147,.493,-10);
    fx.burst(at,16,COL.leaf,5.812,.124,.727,-9);
    fx.ring(at,.211,1.844,.278,COL.ember,.149);
  };
  let fired=false,latched=false,finished=false;
  const hide=()=>{
    root.visible=fired=latched=finished=false;
  };
  function animate(t:number,cut:boolean,age:number|null){
    if(finished&&cut&&(age===null||age>=loose))return;
    root.visible=true;
    const dt=cut?age??10:0;
    const thrown=cut?1:Math.min(t/hit,1);
    const flare=sin(PI*thrown);
    const arrival=1-thrown;
    const ringing=thrown===1&&!cut?Math.exp(-7*(t-hit))*sin(34*(t-hit)):0;
    if(!cut&&!fired){
      if(t<hit)audio.play('xbow_fire',{pos:line.landing.pos,pitch:.658});
      fired=true;
    }
    if(!cut&&t>=hit&&!latched){
      if(t<hit+.25)impact();
      latched=true;
    }
    const drop=ease(.021,.478,dt);
    const bounce=sin(Math.max(0,dt-.476)*19)*Math.max(0,1-ease(.478,.886,dt));
    dart.position.set(.312*flare,-.099+arrival*2.543+flare*2.84-.107*ringing,span*arrival);
    dart.rotation.set(arrival*.924+.156*ringing,0,-.226*flare+.027*ringing+1.372*drop-.143*bounce);
    block.rotation.x=-.608*ease(.055,.451,dt);
    block.rotation.z=.21*drop;
    light.visible=!cut;
    light.scale.y=1+.027*sin(7*t);
    flag.rotation.y=.166*sin(4.5*t)*(1-drop);
    flag.rotation.x=.624*drop;
    flag.scale.setScalar(1-.57*drop);
    fray.visible=cut;
    moving.visible=dt<loose;
    if(!moving.visible){
      finished=true;
      return;
    }
    // After the cut the open hook swings down. The weight of the
    // upper silk takes up the slack, lifting the line over the pulley.
    const roll=ease(.027,.736,dt);
    const away=ease(.27,1.76,dt);
    end.set(.932*sin(t*1.673)-7*away,5.479+1.235*arrival+.724*sin(2*t)+6.2*roll-37*away*away,
      distance+.865*cos(t)+6.2*roll+47*away);
    wing.position.copy(end);
    wing.rotation.set(.106-.204*cos(2.39*t)+.491*roll-.7*away,PI-.254+.624*roll,
      -.114+.161*sin(t*2.246)+roll*1.248+4.44*away,'ZXY');
    tip.set(0,eye,.804);
    if(!cut)tip.applyQuaternion(dart.quaternion);
    tip.x+=dart.position.x;
    tip.y+=dart.position.y;
    tip.z+=dart.position.z;
    for(let i=0;i<=samples;i++){
      const a=i/samples;
      const lower=i<split;
      const u=lower?i/split:(i-split)/(samples-split);
      const p=arc[i];
      p.lerpVectors(lower?tip:held,lower?held:end,u);
      const bend=sin(PI*u);
      p.y-=bend*((lower?.193:.356)+.174*ringing+.422*arrival);
      p.x+=sin(5.4*u-t*3.3)*.062*bend;
      if(cut){
        const recoil=ease(.0+.266*a,.397+.354*a,dt);
        const flutter=(1-a)*sin(PI*recoil);
        const tail=(1-a)*(1-a);
        p.y+=flutter*(2.862+1.321*sin(14*a-dt*15));
        p.x+=flutter*1.731*cos(11*a-dt*9);
        const slack=(1-a)*21.87;
        const wave=sin(dt*13-8*a);
        p.x+=(end.x+1.934*tail*wave-p.x)*recoil;
        p.y+=(end.y-slack*(.39+.291*tail)+1.34*tail*wave-p.y)*recoil;
        p.z+=(end.z-slack*(.804+.105*sin(a*7))-p.z)*recoil;
      }
    }
    wind();
    // Give the Kite-mother the loose end's actual flight on the deck.
    signal.copy(arc[0]).applyQuaternion(root.quaternion).add(root.position);
    for(const {mark,i} of marks){
      mark.position.copy(arc[i]);
      mark.rotation.set(-.12+sin(i+t*4.41)*.13,.121+.132*sin(t*3.6+i),
        PI+.177*sin(t*4.81+i)+roll*PI);
    }
  }
  hide();
  return {animate,hide,signal};
}

export function boardingView(z:Zone,director:Director) {
  let kit:ReturnType<typeof makeTackle>|undefined;
  let mother:KiteMother|undefined;
  let wait=0, played=0, pending=false;
  z.listen('mossbackApproachCut',({at,landing})=>{
    const point=at.clone().lerp(landing,.05);
    wait=z.ctx!.player.cutLine(point);
    pending=true;
  });
  function cut(at:Vector3,landing:Vector3){
    const fx=z.ctx!.fx;
    const direction=landing.clone().sub(at).normalize();
    const point=at.clone().addScaledVector(direction,.763);
    point.y=at.y+eye;
    const from=z.ctx!.player.pos.clone();
    from.y+=1.214;
    const yaw=Math.atan2(point.x-from.x,point.z-from.z);
    const reach=Math.max(1.04,from.distanceTo(point)+.247);
    fx.slash(from,yaw,reach,132,1,COL.gold,{tilt:.637,pitch:.007,dur:.216,inner:.453,color2:COL.cyan});
    fx.ring(point,.181,1.723,.339,COL.warm,.183,undefined,direction);
    fx.burst(point,35,COL.gold,8.841,.087,.579,-12);
    fx.burst(point,19,COL.blood,6.3,.146,.487,-8.5);
    audio.play('chain_break',{pos:point,pitch:.836});
  }
  return (dt:number)=>{
    const line=director.mossbackLine;
    if(line?.phase==='taut'&&!mother){
      const actor=z.npcs.get('suli');
      if(actor)mother=new KiteMother(actor,z,line.anchor.local!,hit);
    }
    if(!line||line.phase==='hidden'||line.age===0&&line.phase==='taut'){
      if(line?.phase==='taut')mother?.pose(dt,0,line.anchor.local!,null);
      else mother?.finish(dt);
      kit?.hide();
      wait=0;
      pending=false;
      played=0;
      return;
    }
    kit??=makeTackle(z,line);
    if(line.phase==='taut'){
      played=line.age??0;
      kit.animate(played,false,null);
      mother?.pose(dt,played,kit.signal,null);
    }else if(line.age===null){
      // A Continue with the diversion complete only needs the two remnants.
      wait=0;
      pending=false;
      kit.animate(0,true,null);
      mother?.reset();
    }else{
      const age=line.age-wait;
      if(age<0){
        kit.animate(played+line.age,false,null);
        mother?.pose(dt,played+line.age,kit.signal,null);
      }else{
        if(pending){
          cut(line.anchor.pos,line.landing.pos);
          pending=false;
        }
        kit.animate(played+line.age,true,age);
        mother?.pose(dt,played+line.age,kit.signal,age);
      }
    }
  };
}
