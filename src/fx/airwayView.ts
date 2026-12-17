/**
 * The way air moves belongs to the same curves the player rides. Each brush
 * has several off-centre wisps, a narrow working strand and a pair of pulses.
 * A hand-held line is redrawn on the CPU. A finished road keeps its geometry.
 */
import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, Group, Mesh,
  ShaderMaterial, Vector3, type Scene,
} from 'three';
import { Humanoid } from '../entities/humanoid';
import { BOARD_STYLES, turnBoard, makeBoard } from '../entities/weapons';
import type { ReachTravel } from '../game/director/reachTravel';
import type { Player } from '../player/player';
import { LAYER_SHADOW } from '../render/engine';
import { propMaterialDouble } from '../render/materials';
import { GLSL_UNIFORMS, withShared } from '../render/shared';
import { MeshBuilder, KIND, type Paint } from '../util/meshBuilder';
import { clamp } from '../util/noise';
import type { MillerJourney } from '../world/mill/miller';
import { Freight, carrierOffset, freightCut } from '../world/mill/carrier';
import { KitewickSwallow } from './kitewickSwallow';
import { NPC_LOOKS } from '../world/npcs';
import type { RoadCargo, RoadRide, WindRoad } from '../world/windRoads';
import type { Zone } from '../world/zone';
import { isMillstoneRoad, MILLSTONE_OUTBOUND, MILLSTONE_RETURN } from '../world/millstoneRoutes';

const VERT=/* glsl */`
${GLSL_UNIFORMS}
attribute vec3 aTangent;
attribute vec3 aStroke;
uniform float uWidth;
uniform float uType;
varying vec4 vLine;
varying float vDistance;
void main(){
  vec3 ray=cameraPosition-position;
  float d=length(ray);
  int index=int(aStroke.z);
  float theta=aStroke.z*2.4+aStroke.x*.082;
  vec3 normal=cross(aTangent,vec3(.07,.995,-.11));
  normal=normalize(normal+vec3(.0001));
  vec3 bi=cross(normal,aTangent);
  float spread=(index==0?0.:.25+.14*aStroke.z)*uWidth;
  float wave=aStroke.z*4.36+uTime*1.35-aStroke.x*.67;
  vec3 off=normal*cos(theta)+bi*sin(theta)*.66;
  vec3 centre=position+off*spread*(.86+.09*sin(wave));
  float size=(index==0 ? (uType<.5?.126:.052) : .116);
  size+=.004*min(d,74.);
  vec3 side=normalize(cross(aTangent,ray)+vec3(.0001));
  vec3 wp=centre+side*aStroke.y*size;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  vLine=vec4(aStroke,theta);
  vDistance=d;
}`;
const FRAG=/* glsl */`
${GLSL_UNIFORMS}
uniform vec3 uInk;
uniform float uLength;
uniform float uType;
uniform float uAlpha;
varying vec4 vLine;
varying float vDistance;
void main(){
  float run=vLine.x;
  float id=vLine.z;
  float s=abs(vLine.y);
  float tip=min(run,uLength-run);
  float alpha=smoothstep(.65,2.8,vDistance)*(1.-smoothstep(92.,185.,vDistance));
  float q=fract((run-uTime*(10.+id*.93))*.073+id*.63);
  float cut=smoothstep(.12,.70,q)*(1.-smoothstep(.75,.79,q));
  float stroke=1.-smoothstep(.0,1.,s);
  float core=1.-smoothstep(.02,.22,s);
  float base=uType<.5?.15:(uType<1.5?.61:.92);
  // A travelling knot of light, a wake and broken, calligraphic eddies.
  // Ease the sheet off the lens when the rider is in its near field.
  if(uType<.5){
    float tail=fract((run-uTime*(12.+id*.63))*.062+id*.29);
    float gust=smoothstep(.07,.7,tail)*(1.-smoothstep(.77,.86,tail));
    float taper=.15+.85*gust;
    float body=(1.-smoothstep(.02,.78,s/taper));
    float pen=1.-smoothstep(.004,.105,s/taper);
    float glitter=pow(max(0.,cos((run-uTime*12.)*1.92+id*2.7)),14.);
    vec3 hue=mix(uInk,vec3(3.6,3.1,2.32),.31*pen+.61*glitter);
    float w=body*(.18+.34*glitter)+pen*.46;
    float ink=id<.5 ? w*(.38+.55*gust)+.11*stroke : w*gust;
    alpha*=smoothstep(2.8,9.,vDistance)*smoothstep(.06,2.15,tip);
    gl_FragColor=vec4(hue,alpha*uAlpha*ink);
    return;
  }
  float glow=0.;
  if(id<.5){
    float pulse=pow(max(0.,sin(run*1.24-uTime*11.)),10.);
    glow=stroke*(base*.49+cut*.49)+core*(base*.8+pulse*.28);
  } else {
    glow=stroke*stroke*cut*(.61+.34*cos(.52*id+vLine.w));
  }
  vec3 col=mix(uInk,vec3(3.8,2.98,1.63),core*cut*.49);
  float edge=uType>1.5?1.:smoothstep(.0,2.7,tip);
  gl_FragColor=vec4(col,min(.96,alpha*glow*uAlpha*edge));
}`;

const cyan = new Vector3(.09,2.24,2.72), ice = new Vector3(.64,1.45,2.23);
const silk = new Vector3(3.6,1.72,.16), pomegranate = new Vector3(2.3,.32,.13);
const v = (x:number,y:number,z:number)=>new Vector3(x,y,z);
const dir = new Vector3(), prev = new Vector3(), next=new Vector3();

class Brush {
  readonly mesh: Mesh<BufferGeometry,ShaderMaterial>;
  private pos:BufferAttribute;
  private tangents:BufferAttribute;
  private stroke:BufferAttribute;

  constructor(scene:Scene,private n:number,ink:Vector3,width:number,kind:number,private strips=6){
    const count=(n+1)*2*strips;
    const geometry=new BufferGeometry();
    this.pos=new BufferAttribute(new Float32Array(count*3),3);
    this.tangents=new BufferAttribute(new Float32Array(count*3),3);
    this.stroke=new BufferAttribute(new Float32Array(count*3),3);
    geometry.setAttribute('position',this.pos);
    geometry.setAttribute('aTangent',this.tangents);
    geometry.setAttribute('aStroke',this.stroke);
    const indices:number[]=[];
    for(let band=0;band<strips;band++){
      for(let j=0;j<n;j++){
        const i=2*(band*(n+1)+j);
        indices.push(i,i+1,i+2,i+2,i+1,i+3);
      }
    }
    geometry.setIndex(indices);
    const mat=new ShaderMaterial({
      uniforms:withShared({uType:{value:kind},uLength:{value:1},uAlpha:{value:1},uWidth:{value:width},uInk:{value:ink.clone()}}),
      vertexShader:VERT,fragmentShader:FRAG,side:DoubleSide,transparent:true,depthWrite:false,
    });
    mat.forceSinglePass=true;
    this.mesh=new Mesh(geometry,mat);
    this.mesh.name=kind===2?'Kitewick • live bridle':kind===1?'Windglass • spun road':'Windglass • current';
    this.mesh.visible=false;
    this.mesh.renderOrder=410+kind;
    scene.add(this.mesh);
  }
  /** The positions of each strip share a centre, so calculate length once. */
  write(points:readonly Vector3[]){
    const n=this.n;
    let length=0;
    for(let i=0;i<=n;i++){
      const p=points[i];
      if(i>0)length+=prev.distanceTo(p);
      dir.subVectors(points[Math.min(n,i+1)],points[Math.max(0,i-1)]);
      if(dir.lengthSq()<1e-9)dir.set(1,0,0);
      dir.normalize();
      for(let b=0;b<this.strips;b++){
        const idx=2*(b*(n+1)+i);
        for(let k=0;k<2;k++){
          this.pos.setXYZ(idx+k,p.x,p.y,p.z);
          this.tangents.setXYZ(idx+k,dir.x,dir.y,dir.z);
          this.stroke.setXYZ(idx+k,length,k===0?-1:1,b);
        }
      }
      prev.copy(p);
    }
    this.pos.needsUpdate=this.tangents.needsUpdate=this.stroke.needsUpdate=true;
    this.mesh.geometry.computeBoundingSphere();
    this.mesh.geometry.boundingSphere!.radius+=6;
    this.mesh.material.uniforms.uLength.value=length;
    this.mesh.visible=length>.08;
    return this;
  }
  static path(scene:Scene,curve:CatmullRomCurve3,ink:Vector3,width:number,kind=0){
    const steps=Math.max(40,Math.ceil(curve.getLength()*(curve.getLength()<116?2.5:.96)));
    return new Brush(scene,steps,ink,width,kind).write(curve.getSpacedPoints(steps));
  }
  opacity(k:number){
    this.mesh.visible=k>.01;
    this.mesh.material.uniforms.uAlpha.value=k;
  }
  dispose(){
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
    this.mesh.geometry.dispose();
  }
}

const oak:Paint={color:0x6b3a2a,grain:true}, gilt:Paint={color:0xefaf53,kind:KIND.metal};
const scarlet:Paint={color:0xc53027,finish:16,sss:.51};
const ivory:Paint={color:0xffefbe,finish:16,sss:.55};
const windglass:Paint={color:0x4ddfeb,emissive:1.9,kind:KIND.glow};

/** Brass swallow vanes face the current. The ribbon points at the first bend. */
function weathervane(b:MeshBuilder,at:Vector3,toward:Vector3,arrival:boolean,ground:(x:number,z:number)=>number|null){
  const yaw=Math.atan2(toward.x-at.x,toward.z-at.z);
  b.push().translate(at.x,at.y,at.z).rotateY(yaw);
  for(const sign of [-1,1]){
    b.push().translate(sign*2.85,-1.55,0);
    const foot=ground(at.x+sign*2.85*Math.cos(yaw),at.z-sign*2.85*Math.sin(yaw));
    const offset=Math.min(0,(foot??at.y-3.5)-at.y+1.36);
    b.cyl(.11,.19,5.43-offset,10,oak,0,offset);
    for(const y of [1.2,1.39,3.55,4.45,4.89,5.12])b.cyl(.175,.191,.098,10,gilt,0,y);
    b.cone(.24,.65,8,windglass,0,5.52);
    b.pole(v(0,3.42,0),v(-sign*.79,4.42,0),.065,6,oak);
    b.pole(v(.28*sign,4.45,0),v(-sign*1.3,4.45,0),.071,7,gilt);
    b.push().translate(-sign*.61,4.44,.05);
    b.tri(v(-.58,0,0),v(.58,0,0),v(0,-1.86,.38),{...scarlet,sway:.14},true);
    b.quad(v(-.32,-.63,.152),v(0,-.31,.087),v(.32,-.63,.152),v(0,-1.21,.273),arrival?windglass:ivory,true);
    b.pop();
    b.pop();
  }
  b.pop();
}

class Courier {
  readonly group=new Group();
  readonly basket:Freight;
  private rider?:Humanoid;
  private board?:Group;

  constructor(scene:Scene,crate:Mesh){
    this.basket=new Freight(this.group,crate);
    this.group.name='Millstone • delivery';
    scene.add(this.group);
  }
  display(kind:RoadCargo){
    if(kind==='post'&&!this.rider){
      this.rider=new Humanoid({
        ...NPC_LOOKS.pim, id:'courier', outfit:'courier', height:.96,
        skin:0xb87554, hair:0x322b44, hairStyle:'tail', scarf:0xfdcc56,
        top:0x255c6c, coat:0x1b646a, hatColor:0x2e5e62, gloves:0x512833,
      });
      this.rider.anim.mode='board';
      this.rider.anim.wind=1;
      this.board=makeBoard(BOARD_STYLES.board_swift,'courier');
      this.board.position.y=-.06;
      this.group.add(this.rider.root,this.board);
    }
    this.basket.hull.visible=kind==='freight';
    if(this.rider&&this.board)this.rider.root.visible=this.board.visible=kind==='post';
  }
  move(ride:RoadRide,dt:number,t:number,meters:number){
    this.display(ride.kind);
    this.group.position.copy(ride.pos);
    const d=ride.direction;
    if(ride.kind==='freight'){
      this.group.position.y+=carrierOffset(ride);
      this.group.rotation.set(0,Math.atan2(d.x,d.z),0);
      this.basket.tick(t,ride,meters);
    }else{
      this.group.position.y+=.3+.084*Math.sin(t*4.3);
      this.group.rotation.set(-Math.asin(clamp(d.y,-1,1))*.59,Math.atan2(d.x,d.z),.085*Math.sin(t*2.51),'YXZ');
    }
    if(this.rider?.root.visible){
      this.rider.anim.lean=Math.sin(t*2.51)*.54;
      this.rider.anim.action=ride.arrived?'wave':'';
      this.rider.anim.actionT=ride.arrived?t%1:0;
      this.rider.update(dt);
      turnBoard(this.board!,dt,.54);
    }
    this.group.visible=true;
  }
}

export class AirwayView {
  private staticPaths:Brush[]=[];
  private pilot:Brush[]=[];
  private transfers=new Map<string,{stroke:Brush;curve:CatmullRomCurve3}>();
  private isTransfer(id:string) {
    return id==='orchard_reed'||id==='tides_home_wake'||id==='great_updraft'||id.startsWith('kitewick_voyage_')
      ||id.startsWith('kitewick_gull_wake')||id==='kitewick_echo_return'||id.startsWith('kitewick_crown_return')
      ||id.startsWith('gull_departure')||id.startsWith('brisa_rescue')||id.startsWith('corwin_rescue');
  }
  private completed=new Map<WindRoad,Brush>();
  private forks:{id:string,art:Brush}[]=[];
  private couriers:Courier[]=[];
  private freight=freightCut();
  private line:Brush;
  private drawn:Brush;
  private warp:Brush;
  private bird?:KitewickSwallow;
  private tether=Array.from({length:41},()=>new Vector3());
  private marks=Array.from({length:81},()=>new Vector3());
  private start=new Vector3();
  private finish=new Vector3();
  private t=0;

  constructor(private scene:Scene,private zone:Zone,private rider:Player,private travel:ReachTravel,private miller:MillerJourney){
    for(const [id,ink] of [['orchard_overpass',silk],['orchard_underpass',cyan]] as const){
      const current=zone.h.flows.river(id)!;
      this.staticPaths.push(Brush.path(scene,current.curve,ink,1.64));
    }
    if(zone.kitewick) for(const [key,pts] of Object.entries(zone.kitewick.pilotRoutes)){
      this.pilot.push(Brush.path(scene,new CatmullRomCurve3([...pts]),key==='high'?silk:cyan,3.32));
    }
    this.line=new Brush(scene,40,silk,.16,2,2);
    this.warp=new Brush(scene,52,silk,.189,2,3);
    if(zone.kitewick)this.bird=new KitewickSwallow(zone.kitewick);
    this.drawn=new Brush(scene,80,silk,.36,1,3);
    const b=new MeshBuilder();
    for(const def of zone.windRoads.definitions.values()){
      if(isMillstoneRoad(def.id)){
        for(const lane of def.lanes)this.forks.push({id:def.id,art:Brush.path(scene,lane.curve,lane.cargo==='freight'?silk:cyan,lane.width)});
        continue;
      }
      weathervane(b,def.start,def.lanes[0].points[1],false,(x,z)=>zone.isl(def.from).topY(x,z));
      weathervane(b,def.end,def.lanes[0].points[def.lanes[0].points.length-2],true,(x,z)=>zone.isl(def.to).topY(x,z));
    }
    if(!b.isEmpty()){
      const pennants=new Mesh(b.build(),propMaterialDouble());
      pennants.name='Wind roads • paired swallow vanes';
      pennants.layers.enable(LAYER_SHADOW);
      scene.add(pennants);
    }
  }

  update(dt:number){
    const {windRoads:roads,kitewick:town}=this.zone;
    const p=this.rider;
    this.t+=dt;
    // Mooring on the opposite side can replace a wake. Keep the visible
    // curve in sync with the one the board is sampling.
    const flows=this.zone.h.flows;
    for(const [id,art] of this.transfers){
      const stream=flows.river(id);
      if(stream?.curve!==art.curve){
        art.stroke.dispose();this.transfers.delete(id);
      }else art.stroke.opacity(stream.active?.88:0);
    }
    for(const r of flows.rivers){
      if(!r.active||this.transfers.has(r.id)||!this.isTransfer(r.id))continue;
      const ink=r.id.includes('rescue')?silk:ice;
      const stroke=Brush.path(this.scene,r.curve,ink,Math.min(2.83,r.radius*.48));
      stroke.opacity(.88);
      this.transfers.set(r.id,{stroke,curve:r.curve});
    }
    const atOrchard=p.pos.distanceToSquared(this.zone.orchardRun.start)<86*86;
    this.staticPaths.forEach((path,i)=>{
      const selected = p.currentRiver === (i ? 'orchard_underpass' : 'orchard_overpass');
      const other = !selected && p.currentRiver.startsWith('orchard_');
      path.opacity(atOrchard && !other ? (selected ? .76 : .96) : 0);
    });
    if(this.bird?.update(dt,p.pos))this.warp.write(this.bird.thread);
    else this.warp.mesh.visible=false;
    const pilot=town?.lifting;
    // Once the line carries the town, let the thin bridle lead the eye
    // back to the sail. Keep both choices visible at the actual fork.
    const caught=town?.state.leading && town.state.progress>.14;
    this.pilot.forEach((stroke,i)=>{
      const selected=town?.state.route===(i===0?'high':'low');
      const show=pilot&&(p.mode==='board'||town?.state.variant==='handoff');
      stroke.opacity(show ? (selected ? (caught ? .22 : .96) : (caught ? 0 : .36)) : 0);
    });
    this.line.mesh.visible=false;
    if(town && pilot && p.mode==='board' && town.state.leading){
      town.lineAnchor(this.start);
      this.finish.copy(p.pos).y+=.18;
      const slack=Math.min(8,this.start.distanceTo(this.finish)*.13)*(1.18-town.state.tension);
      const tension=town.state.tension;
      for(let i=0;i<this.tether.length;i++){
        const u=i/40;
        const wave=4*u*(1-u);
        const pt=this.tether[i].lerpVectors(this.start,this.finish,u);
        pt.y-=wave*slack;
        pt.z+=Math.sin(this.t*6-u*13)*wave*.21;
      }
      this.line.mesh.material.uniforms.uInk.value.lerpVectors(pomegranate,silk,tension);
      this.line.write(this.tether);
    }
    // Show only one direction of wind. The two roads cross when the
    // town vane turns, so four equally bright trails hide both forks.
    const outbound=roads.definitions.get(MILLSTONE_OUTBOUND);
    const inbound=roads.definitions.get(MILLSTONE_RETURN);
    const preview=outbound&&p.pos.distanceToSquared(outbound.start)<34*34?MILLSTONE_OUTBOUND:
      inbound&&roads.get(MILLSTONE_OUTBOUND)&&p.pos.distanceToSquared(inbound.start)<18*18?MILLSTONE_RETURN:null;
    const draft=roads.active?.definition.id;
    for(const {id,art} of this.forks)art.opacity(draft?(id===draft?.92:0):id===preview&&!roads.get(id)?.47:0);
    const active=roads.active;
    this.drawn.mesh.visible=false;
    if(active?.started&&active.points.length>1){
      const n=active.points.length;
      for(let i=0;i<=80;i++){
        const a=i*n/80, j=Math.min(n-1,Math.floor(a));
        this.marks[i].lerpVectors(active.points[j],active.points[j+1]??p.pos,a-j).y+=.04;
      }
      this.drawn.write(this.marks);
      this.drawn.mesh.material.uniforms.uInk.value.lerpVectors(silk,pomegranate,Math.min(1,active.slack*1.4));
    }
    for(const [road,art] of this.completed){
      if(roads.get(road.id)!==road){art.dispose();this.completed.delete(road)}
    }
    for(const road of roads.roads){
      if(!this.completed.has(road))this.completed.set(road,Brush.path(this.scene,road.curve,isMillstoneRoad(road.id)&&road.cargo==='post'?cyan:silk,road.width,1));
      if(isMillstoneRoad(road.id))this.completed.get(road)!.opacity(draft&&isMillstoneRoad(draft)?.17:.91);
    }
    let used=0;
    for(const ride of roads.rides){
      if(this.travel.ownsRide(ride)||ride.pos.distanceToSquared(p.pos)>160*160) continue;
      const miller=this.miller.aboard(ride);
      if(miller&&ride.kind==='post')continue;
      const courier=this.couriers[used++]??=new Courier(this.scene,this.freight);
      courier.move(ride,dt,this.t,ride.pos.distanceTo(p.pos));
      if(miller){
        // The site and the basket use the same sample of the crossing.
        courier.group.position.copy(this.miller.hull);
        courier.group.rotation.y=this.miller.pose.yaw;
      }
    }
    for(let i=used;i<this.couriers.length;i++)this.couriers[i].group.visible=false;
  }
}
