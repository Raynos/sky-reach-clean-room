/** An isolated inspection light for the pack and shops. Uses the actual
 * item in metres, with its original vertex colours, engraving, cloth
 * transmission and enamel. Renders only when the player changes a pose.
 * No second WebGL context or changes to the world or its shadow map. */
import { Box3, Color, DoubleSide, Group, OrthographicCamera, Scene, ShaderMaterial,
  Vector3, WebGLRenderTarget, type Object3D, type WebGLRenderer } from 'three';
import type { ItemDef } from '../game/data/items';
import type { BoardFitting, BoardPatch } from '../game/data/journey';
import { makeBoard, makeCrossbow, makeFan, makeFlintlock, makeGlaive, makeHawkLauncher,
  makeMaul, slingTool, BOARD_STYLES, FAN_STYLES } from '../entities/weapons';
import { disposeHeldTool } from '../entities/armament/dispose';
import { makeCharm, wearCharm } from '../entities/armament/charms';
import { Humanoid, type HumanLook } from '../entities/humanoid';
import { openFan } from '../entities/foldingFan';
import { DECK_TOP } from '../entities/board/stance';

const vertexShader=/* glsl */ `
#include <skinning_pars_vertex>
attribute vec4 aMat;
varying vec4 vTint,vMat;
varying vec3 vP,vN;
void main(){
  vTint=color;
  vMat=aMat;
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vN=normalMatrix*objectNormal;
  vP=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
}`;
const fragmentShader=/* glsl */ `
varying vec4 vTint,vMat;
varying vec3 vP,vN;
float sq(float f){return f*f;}
void main(){
  vec3 n=normalize(vN+vec3(0.,0.,.00001));
  if(n.z<0.)n=-n;
  float key=floor(vMat.x*255.+.5);
  float kind=floor(key/32.);
  float finish=key-32.*kind;
  float metal=step(6.5,kind);
  vec3 dye=pow(max(vec3(.0),vTint.rgb),vec3(2.2));
  float ao=vTint.a;
  vec3 l=normalize(vec3(-.51,.78,.686));
  vec3 bounce=normalize(vec3(.81,-.26,.622));
  float ndl=dot(l,n);
  float direct=smoothstep(-.37,.99,ndl);
  float rim=pow(1.-clamp(n.z,0.,1.),3.);
  vec3 sky=mix(vec3(.59,.364,.48),vec3(.44,.613,.886),n.y*.5+.5);
  vec3 light=sky*.884+vec3(1.06,.873,.684)*direct
             +vec3(.417,.209,.139)*max(.0,dot(n,bounce));
  vec3 color=dye*light*(ao*.82+.13);
  vec3 v=vec3(0.,0.,1.);
  vec3 r=reflect(-v,n);
  // Two long windows, one high and cool, the other a low slit of
  // sunset. A rounded fitting catches both as it turns in the hand.
  float lintel=smoothstep(.06,.22,r.y)*(1.-smoothstep(.44,.83,r.y));
  float strip=exp(-sq((r.x+.504-.17*r.y)*8.1));
  float edge=exp(-sq((r.y+.584+.19*r.x)*15.1));
  float pole=exp(-sq((r.x-.737+.11*r.y)*13.));
  vec3 window=vec3(.898,1.23,1.65)*lintel*.55+vec3(2.1,1.97,1.88)*strip
      +vec3(2.33,1.18,.58)*edge+vec3(.768,1.242,1.778)*pole;
  if(metal>.5){
    float skyGate=smoothstep(-.419,-.186,r.y)-smoothstep(-.183,.061,r.y);
    color*=.556+.419*direct-.29*skyGate;
    color+=mix(vec3(.093),dye,.8)*window*ao*.759;
    color+=vec3(1.143,.764,.421)*rim*ao;
  }else{
    float fabric=1.-step(.5,abs(finish-16.));
    float leather=1.-step(.5,abs(finish-20.));
    vec2 thread=(vP.xy+vP.z*vec2(.262,.814))*920.;
    vec2 fade=1.-smoothstep(vec2(.43),vec2(3.431),fwidth(thread));
    float stitch=dot(sin(thread),fade);
    color*=1.+stitch*(fabric*.069+leather*.035);
    color+=vec3(1.,.695,.422)*pow(max(0.,-ndl),2.)*vMat.w*.427;
    color+=window*(.022+.019*leather)+sky*rim*.401;
  }
  float sparkle=pow(max(0.,dot(r,l)),36.);
  color+=sparkle*vec3(1.,.896,.701)*(.081+1.225*metal);
  color+=dye*(8.*vMat.z)*1.06;
  // Soft shoulder for polished metal and the bright centre of a lamp.
  color=max(color,vec3(.0));
  color=min(color,vec3(.57))+.43*(1.-exp(-max(color-.57,vec3(0.))*2.3256));
  gl_FragColor=vec4(pow(color,vec3(1./2.2)),1.);
}`;

interface Selection {
  model:Object3D;
  family:string;
  cached:boolean;
}
export interface ModelKit {
  melee?: ItemDef;
  charm?: ItemDef;
  board?: ItemDef;
  patch: BoardPatch | null;
  fitting: BoardFitting | null;
}
export type StudyPose='bust'|'standing'|'riding'|'charm';
export function itemStudy(d:ItemDef,patch:BoardPatch|null=null,fit:BoardFitting|null=null):Selection|null{
  if(d.kind==='charm')return {model:makeCharm(d.id,true),family:'charm',cached:false};
  if(d.slot==='board'&&BOARD_STYLES[d.id])return {model:makeBoard(BOARD_STYLES[d.id],patch,fit),family:'board',cached:true};
  const id=d.id,family=d.weaponClass;
  let model:Object3D;
  switch(family){
    case 'fan':model=makeFan(FAN_STYLES[id]);break;
    case 'glaive':model=makeGlaive(id);break;
    case 'maul':model=makeMaul(id);break;
    case 'crossbow':model=makeCrossbow(id).root;break;
    case 'hawk':model=makeHawkLauncher(id).root;break;
    case 'flintlock':model=makeFlintlock(id,'display').root;break;
    default:return null;
  }
  return {model,family,cached:false};
}

export class Collection {
  private readonly scene=new Scene();
  private readonly stand=new Group();
  private readonly camera=new OrthographicCamera(-1,1,1,-1,.01,22);
  private readonly light=new ShaderMaterial({vertexShader,fragmentShader,vertexColors:true,side:DoubleSide});
  private readonly bounds=new Box3();
  private readonly saved=new Color();
  private readonly centre=new Vector3();
  private readonly size=new Vector3();
  private rt:WebGLRenderTarget|null=null;
  private pixels:Uint8Array<ArrayBuffer>|null=null;
  private frame:ImageData|null=null;
  private selected:Selection|null=null;
  private id='';
  private actor?:Humanoid;
  private worn?:Object3D;
  private charm?:Object3D;
  constructor(private renderer:WebGLRenderer){
    this.scene.add(this.stand);
    this.scene.overrideMaterial=this.light;
  }
  load(d:ItemDef,patch:BoardPatch|null,fit:BoardFitting|null){
    const tag=d.id+'/'+patch+'/'+fit;
    if(this.selected&&tag===this.id)return true;
    this.clear();
    this.selected=itemStudy(d,patch,fit);
    if(!this.selected)return false;
    this.stand.add(this.selected.model);
    this.id=tag;
    return true;
  }
  /** Stand-ins share the immutable tailored geometry with the world.
   * Never reparent a quest actor, touch a live skeleton or advance RNG
   * just to draw the letter she sent. */
  portrait(look:HumanLook,pose:StudyPose,kit?:ModelKit) {
    this.clear();
    const man=this.actor=new Humanoid(look,.47);
    man.setDetail(true);
    const group=new Group();
    group.add(man.root);
    this.stand.add(group);
    this.selected={model:group,family:pose,cached:true};
    this.id='';
    man.anim.wind=pose==='riding'?.71:.31;
    man.anim.lookYaw=pose==='bust'?-.095:0;
    if(pose==='riding'&&kit?.board){
      const board=itemStudy(kit.board,kit.patch,kit.fitting);
      if(board){
        man.anim.mode='board';
        man.anim.lean=.29;
        board.model.position.y=-DECK_TOP;
        group.add(board.model);
      }
    }
    if(kit?.melee&&pose!=='bust'){
      const tool=itemStudy(kit.melee);
      if(tool){
        const fan=tool.family==='fan';
        this.worn=tool.model;
        man.back.add(tool.model);
        slingTool(tool.model,tool.family,!!kit.charm);
        if(fan)openFan(tool.model,.096);
      }
    }
    if(kit?.charm&&pose!=='bust')this.charm=wearCharm(man,kit.charm.id);
    for(let i=0;i<14;i++)man.update(1/30);
  }
  animate(dt:number) {
    this.actor?.update(dt);
  }
  private clear(){
    if(!this.selected)return;
    const {model,cached}=this.selected;
    if(this.worn){disposeHeldTool(this.worn);this.worn=undefined}
    if(this.charm){disposeHeldTool(this.charm);this.charm=undefined}
    if(this.actor){this.actor.rig.dispose();this.actor=undefined}
    // Board pieces share their buffers with the hero and the couriers.
    if(cached)model.removeFromParent();
    else disposeHeldTool(model);
    this.selected=null;
  }
  private pose(aspect:number,yaw:number,pitch:number,zoom:number){
    const {family,model}=this.selected!;
    if(this.actor){
      const s=this.actor.scale;
      const bust=family==='bust',ride=family==='riding';
      const pendant=family==='charm'?this.charm:null;
      const h=(pendant?Math.max(.243,.241/aspect):bust?.263:ride?Math.max(1.024,1.31/aspect):Math.max(1.02,.49/aspect))*s/zoom;
      const centre=(bust?1.576:ride?.689:.905)*s;
      const lens=this.camera;
      this.stand.rotation.set(pitch,yaw,0,'XYZ');
      if(pendant)pendant.localToWorld(this.centre.set(0,-.097,0));
      else this.centre.set(0,centre,0).applyQuaternion(this.stand.quaternion);
      lens.left=-h*aspect;lens.right=h*aspect;lens.top=h;lens.bottom=-h;
      lens.position.copy(this.centre);lens.position.z+=10;
      lens.updateProjectionMatrix();
      return;
    }
    const upright=aspect<.9;
    const angles:Record<string,[number,number,number]>={
      charm:[.088,-.247,.046],
      fan:[-.219,.167,-.104],flintlock:[.383,1.156, .11],
      hawk:upright?[.86,2.938,-.196]:[.797,2.173,-.28],crossbow:upright?[1.04,2.719,.57]:[.899,2.807,-.063],
      board:upright?[.99,2.97,-.149]:[.933,1.688,.183],
      glaive:[-.086,.15,upright?.41:-Math.atan(aspect*.913)],
      maul:[-.121,.161,upright?.307:-Math.atan(aspect*.887)]
    };
    const [x,y,z]=angles[family];
    model.rotation.set(x,y,z,'ZXY');
    this.stand.rotation.set(pitch,yaw,0,'XYZ');
    this.bounds.setFromObject(this.stand,true);
    this.bounds.getCenter(this.centre);
    this.bounds.getSize(this.size);
    const lens=this.camera;
    const h=Math.max(this.size.y,this.size.x/aspect,this.size.length()*.274)*.567/zoom;
    lens.left=-h*aspect;lens.right=h*aspect;lens.top=h;lens.bottom=-h;
    lens.position.copy(this.centre);lens.position.z+=10;
    lens.updateProjectionMatrix();
  }
  draw(canvas:HTMLCanvasElement,yaw:number,pitch:number,zoom=1){
    const w=canvas.width,h=canvas.height;
    if(!this.selected||!w||!h)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    if(!this.rt)this.rt=new WebGLRenderTarget(w,h,{samples:4,depthBuffer:true});
    if(!this.frame||w!==this.frame.width||h!==this.frame.height){
      this.rt.setSize(w,h);
      this.pixels=new Uint8Array(w*h*4);
      this.frame=new ImageData(new Uint8ClampedArray(this.pixels.buffer),w,h);
    }
    this.pose(w/h,yaw,pitch,zoom);
    const r=this.renderer;
    const target=r.getRenderTarget(),alpha=r.getClearAlpha();
    r.getClearColor(this.saved);
    try{
      r.setRenderTarget(this.rt);
      r.setClearColor(0x000000,0);
      r.clear(true,true,false);
      r.render(this.scene,this.camera);
      r.readRenderTargetPixels(this.rt,0,0,w,h,this.pixels!);
    }finally{
      r.setRenderTarget(target);
      r.setClearColor(this.saved,alpha);
    }
    // The canvas is reflected vertically by its style. Keep the GPU's
    // row order and transfer edge pixels without a CPU resampling pass.
    ctx.putImageData(this.frame,0,0);
  }
  dispose(){
    this.clear();
    this.light.dispose();
    this.rt?.dispose();this.rt=null;
    this.pixels=null;this.frame=null;
  }
}
