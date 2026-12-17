/** Hand the little paper kite on the loading page to a full-size
 * spar and bridle in the sky over Westgate. Where the player held the
 * paper is the starting point, even after a resize. */
import { Quaternion, Vector3, type PerspectiveCamera } from 'three';
import type { CameraRig } from '../player/camera';
import { clamp, smoothstep } from '../util/noise';
import type { OdaKite } from '../world/kitewick/odaKite';
import type { BoardPatch } from '../game/data/journey';
import { audio } from '../core/audio';

const {sin,cos}=Math;
export class FirstWind {
  private face=new Quaternion();
  private spool=new Vector3();
  private away=new Vector3();

  private time=0;
  private x=.672;
  private y=.394;
  private vx=0;
  private vy=0;
  private held=false;
  private targetX=0;
  private targetY=0;
  private release=0;
  readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly motion=this.reducedMotion?0:1;
  get gustClock() {return this.time*this.motion}

  constructor(private start:Vector3) {
    const from=document.querySelector('#paper-kite')?.getBoundingClientRect();
    if(from?.width){
      this.x=(from.left+from.width*.5)/innerWidth;
      this.y=(from.top+from.height*.5)/innerHeight;
    }
  }

  tug(x:number,y:number,held:boolean) {
    if (held && !this.held) audio.play('thread_taut', { pitch: 1.3 - .39*y, volume: .52 });
    this.targetX=clamp(x,.066,.934);
    this.targetY=clamp(y,.075,.817);
    this.held=held;
  }

  view(rig:CameraRig,dt:number) {
    const a=rig.camera.aspect;
    const narrow=1-smoothstep(.65,1.38,a);
    const slow=this.gustClock*rig.motionScale;
    const sway=sin(slow*.128);
    // Hold on the eastern horizon. The opening in the gate stays
    // under the camera, including the entire descent to the road.
    rig.cinePos.copy(this.start).add(this.away.set(-1.276,16.6+1.94*sin(slow*.17),.15+1.73*sway));
    rig.cineLook.copy(this.start).add(this.away.set(134,12.1+6.6*narrow+1.88*sin(slow*.17),-32+34*narrow+4*sway));
    if(this.time===0)rig.cine=1;
    rig.cineTarget=1;
    this.time+=dt;
  }

  /** On the road the kite sails over the gate. Looking or moving
   * cancels the descent and puts the player in control at once. */
  draw(cam: PerspectiveCamera, dt: number, live: boolean, kite: OdaKite, lineStart: Vector3, patch: BoardPatch | null) {
    // The view steers the knot but the in-world pose keeps running
    // underneath. Blend to Oda's actual attachment and moving wrist.
    if (!live) {
      this.release+=dt;
      this.time+=dt;
    }
    const t=this.gustClock;
    const take=smoothstep(.04,1.08,this.release);
    if (take>=1) return;
    const {node}=kite;
    const tall=1-smoothstep(.61,1.27,cam.aspect);
    const px=this.held?this.targetX:.712-.166*tall+this.motion*(.056*sin(.61*t)+.023*cos(1.23*t));
    const py=this.held?this.targetY:.348+.137*tall+this.motion*(.047*cos(.93*t)+.013*sin(1.67*t));
    const k=Math.exp(-dt*7.6);
    this.vx=(this.vx+(px-this.x)*dt*43)*k;
    this.vy=(this.vy+(py-this.y)*dt*51)*k;
    this.x+=this.vx*dt;
    this.y+=this.vy*dt;
    const tan=Math.tan(cam.fov*Math.PI/360);
    const w=Math.min(.67,.52/cam.aspect);
    const range=2.15/(w*tan*cam.aspect)*(1+.094*cos(.745*t));
    const h=range*tan*2;
    this.away.copy(node.position);
    this.face.copy(node.quaternion);
    node.position.set((this.x-.5)*h*cam.aspect,(.5-this.y)*h,-range).applyQuaternion(cam.quaternion).add(cam.position);
    node.quaternion.copy(cam.quaternion);
    node.rotateZ(-.21+.14*sin(.843*t)-clamp(this.vx*.97,-.68,.68));
    node.rotateY(.31*cos(.71*t)+clamp(this.vx*1.04,-.43,.43));
    node.rotateX(-.12+.15*sin(.79*t)+clamp(this.vy,-.29,.29));
    this.spool.set(.09*h*cam.aspect,-.83*h,-range*.68).applyQuaternion(cam.quaternion).add(cam.position);
    this.spool.lerp(lineStart,take);
    node.position.lerp(this.away,take);
    node.quaternion.slerp(this.face,take);
    const wind=Math.hypot(this.vx,this.vy);
    kite.pose(t,.84+Math.min(.47,wind),patch);
    return this.spool;
  }
}
