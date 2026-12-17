import { Group, Vector3 } from 'three';
import { Humanoid } from '../../entities/humanoid';
import { takeHold } from '../../entities/people/reach';
import { LAYER_SHADOW } from '../../render/engine';
import { angleDelta, clamp, damp, dampAngle } from '../../util/noise';
import { neighbours } from './neighbours';

const target=new Vector3();

export class Neighbour {
  readonly root=new Group();
  readonly body:Humanoid;
  readonly name:string;
  readonly pos=this.root.position;
  readonly grip=new Vector3();
  readonly head=new Vector3();
  readonly seed:number;
  distance=0;
  private clock=0;
  private first=true;
  private close=false;
  private refreshed=false;
  private nearest=false;
  private greeted=false;
  private wave=0;
  private watch=0;

  constructor(index:number, parent:Group) {
    this.seed=(index+.3)*2.37;
    this.clock=index*.007;
    const look=neighbours[index];
    this.name=look.id![0].toUpperCase()+look.id!.slice(1);
    this.body=new Humanoid(look,this.seed);
    this.root.name='Square • '+this.name;
    this.root.add(this.body.root);
    this.root.visible=false;
    parent.add(this.root);
  }

  show(dt:number,eye:Vector3,rider:Vector3,yaw:number,speed:number,
    line:string,carry:number,reach:number,lift:number,wind:number,cheer=0):void {
    const r=this.root,b=this.body,a=b.anim;
    const d=this.distance=this.pos.distanceTo(eye);
    const near=this.pos.distanceToSquared(rider);
    this.clock+=dt;
    this.refreshed=false;
    r.visible=d<54 && d>.77 && near>.3**2;
    if(!r.visible){this.first=true;return}
    b.rig.ghost=1-Math.min(1,(d-.77)*1.89,(Math.sqrt(near)-.3)*2.71,(54-d)*.154);
    this.nearest=near<12.25;
    if(!this.greeted&&this.nearest) {
      this.watch=1.08+Math.abs(Math.cos(this.seed));
      if(!carry&&!line&&Math.cos(this.seed)>.17)this.wave=1.4;
      this.greeted=true;
    }else if(near>81)this.greeted=false;

    r.rotation.y=this.first?yaw:dampAngle(r.rotation.y,yaw,speed>.15?12:7.6,dt);
    this.head.copy(this.pos);
    this.head.y+=b.scale*1.83+.11;
    b.rig.mesh.layers[d<21?'enable':'disable'](LAYER_SHADOW);
    if(!this.first&&d>15&&this.clock<(d<24?.052:.122))return;
    const step=Math.min(.155,this.clock);
    this.refreshed=true;
    this.first=false;
    this.clock=0;
    this.wave=Math.max(0,this.wave-step);
    this.watch=Math.max(0,this.watch-step);
    const crisp=d<(this.close?7.9:6.4);
    if(crisp!==this.close) {
      b.setDetail(crisp);
      this.close=crisp;
    }
    if(carry>.08||line||speed>.3)this.wave=0;
    a.speed=speed;
    a.stride=b.scale*1.062;
    a.line=line;
    a.talking=!!line;
    a.action=cheer>0?'cheer':this.wave>0?'wave':'';
    a.actionT=cheer>0?cheer:1-this.wave/1.4;
    a.wind=.27+.59*wind;
    const greet=this.watch>.01&&!line&&reach<.08&&speed<.2;
    const glance=greet?Math.atan2(rider.x-this.pos.x,rider.z-this.pos.z):yaw;
    a.lookYaw=damp(a.lookYaw,clamp(angleDelta(r.rotation.y,glance),-.6,.6),8,step);
    a.lookPitch=damp(a.lookPitch,.35*lift-(greet?.035:.17*carry*(1-reach)),8,step);
    b.handover=reach;
    b.update(step);
  }

  /** In village coordinates, after the body has turned. A throw starts
   * here even when the back of the village is facing upwind. */
  palm(side:number,y:number,z:number):Vector3{
    const yaw=this.root.rotation.y;
    const h=this.body.scale;
    return this.grip.set((side*Math.cos(yaw)+z*Math.sin(yaw))*h,y*h,
      (z*Math.cos(yaw)-side*Math.sin(yaw))*h).add(this.pos);
  }

  hold(point:Vector3, left:boolean, weight:number, drop=.073,side=0):void{
    if(!this.refreshed||weight<.001||this.distance>23)return;
    const yaw=this.root.rotation.y;
    target.set(point.x+side*Math.cos(yaw),point.y-drop,point.z-side*Math.sin(yaw));
    target.applyMatrix4(this.root.parent!.matrixWorld);
    takeHold(this.body.rig,left,target,weight);
  }
}
