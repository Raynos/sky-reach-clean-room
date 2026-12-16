import { Group, Mesh, Vector3 } from 'three';
import { LAYER_SHADOW } from '../render/engine';
import { propMaterialDouble } from '../render/materials';
import { KIND, MeshBuilder, type Paint } from '../util/meshBuilder';
import { clamp, damp, lerp, smoothstep } from '../util/noise';
import type { KitewickJourney } from '../world/kitewickJourney';
import { TAM_LAUNCH } from '../world/kitewickJourney';

const paper:Paint={color:0xffedbb,finish:16,sss:.68,emissive:.45};
const sun:Paint={color:0xffb531,kind:KIND.glow,emissive:1.65};
const plum:Paint={color:0x762548,finish:16,sss:.4};
const vermilion:Paint={color:0xe44717,finish:16,sss:.72};
const v=(x:number,y:number,z:number)=>new Vector3(x,y,z);
const tmp=v(0,0,0);
const tip=v(0,0,0);

/** A folded dispatch kite. Tam reels out the gold warp over the boards.
 * The loose end takes the same turn as the pilots, over the rail. */
export class KitewickSwallow {
  readonly kite=new Group();
  readonly thread=Array.from({length:53},()=>new Vector3());
  private wings:Mesh[]=[];
  private x=TAM_LAUNCH.x;
  private bank=0;
  private t=0;
  private released=false;
  constructor(private town:KitewickJourney){
    const root=this.kite;
    root.name='Tam • the swallow at the end of the line';
    const hull=new MeshBuilder();
    for (const side of [-1,1]){
      const p=(x:number,y:number,z:number)=>v(x*side,y,z);
      const nose=p(0,.072,.53), boot=p(.123,0,-.125), breast=p(0,-.079,.029);
      hull.tri(nose,boot,breast,plum,true);
      hull.tri(nose,p(0,.087,-.09),boot,sun,true);
      hull.tri(boot,breast,p(.215,.142,-.65),vermilion,true);
      hull.tri(boot,p(.124,-.021,-.032),p(.215,.142,-.65),sun,true);
      hull.blob(.034,.04,.048,1,plum,side*.035,.074,.31);
      const w=new MeshBuilder();
      const joint=p(.045,0,.255),ext=p(.857,.138,-.145),aft=p(.078,-.017,-.142);
      const ridge=p(.45,.107,.001),corner=p(.57,.049,-.285);
      w.tri(joint,ridge,aft,paper,true);
      w.tri(ridge,corner,aft,sun,true);
      w.tri(ridge,ext,corner,vermilion,true);
      w.tri(joint,ext,ridge,sun,true);
      w.quad(p(.213,.05,.136),p(.289,.068,.091),p(.192,.025,-.11),p(.113,.0,-.10),vermilion,true);
      w.pole(joint,ext,.013,6,sun);
      w.pole(ext,corner,.013,6,plum);
      w.pole(aft,corner,.014,6,plum);
      const wing=new Mesh(w.build(),propMaterialDouble());
      this.wings.push(wing);
      wing.layers.enable(LAYER_SHADOW);
      root.add(wing);
    }
    const body=new Mesh(hull.build(),propMaterialDouble());
    body.layers.enable(LAYER_SHADOW);
    root.add(body);
    root.visible=false;
    town.node.add(root);
  }

  update(dt:number, feet:Vector3):boolean{
    const {town,kite}=this;
    if(!town.lifting||town.state.variant!=='handoff'||town.state.progress>.19){
      this.released=false;
      kite.visible=false;
      this.x=TAM_LAUNCH.x;
      this.t=0;
      return false;
    }
    const p=town.node.worldToLocal(tmp.copy(feet));
    this.t+=dt;
    const t=this.t;
    this.released ||= p.x>19.2||town.state.leading;
    const target=this.released?32:clamp(p.x+7.8,-9,21.4);
    this.x=Math.min(this.x+dt*(this.released?18:13),damp(this.x,target,5.2,dt));
    const end=this.x;
    if(end>31.9) return kite.visible=false;
    kite.visible=true;
    const wave=Math.sin(t*3.1);
    const fly=1+smoothstep(19,30,end)*2.83;
    const z=lerp(-3.9,0,smoothstep(-15,23,end))-.78*Math.exp(-Math.pow(end/6,2))+.54*wave;
    this.bank=damp(this.bank,Math.cos(t*3.1)*.31,4.5,dt);
    const y=(1.05+.194*Math.sin(4.25*t))*fly;
    kite.position.set(end,y,z);
    kite.rotation.set(-.11-fly*.066,Math.PI/2-.154*Math.cos(t*3.1),this.bank,'YXZ');
    const stroke=Math.sin(t*12.3+wave)*.277+.17;
    this.wings[0].rotation.z=-stroke;
    this.wings[1].rotation.z=stroke;
    kite.scale.setScalar(1-smoothstep(28,32,end));
    tip.copy(kite.position);
    const startX=Math.max(TAM_LAUNCH.x, p.x-2.7);
    const count=this.thread.length-1;
    for(let i=0;i<=count;i++){
      const u=i/count, x=lerp(Math.min(startX,end),end,u), raise=smoothstep(.62,1,u);
      const guide=-3.9+3.9*smoothstep(-14,24,x)-.8*Math.exp(-Math.pow(x/6,2));
      this.thread[i].set(x, .13+.048*Math.sin(2*x-t*7)+raise*tip.y,
        lerp(guide+.078*Math.sin(2.53*x-t*4),tip.z,raise)).applyMatrix4(town.node.matrixWorld);
    }
    return true;
  }
}
