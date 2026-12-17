import type { Vector3 } from 'three';
import type { Enemy } from '../../game/contracts';
import { clamp, smoothstep } from '../../util/noise';
import type { Pose } from '../rig';

// A strike lands on the trunk. The jaw or the ends of the wings arrive
// later. Use the simulation clock so hit stop also holds this little pose.
function stroke(t:number):number {
  if(t<=0||t>=.352)return 0;
  const compression=smoothstep(0,.053,t)*(1-smoothstep(.068,.177,t));
  const spring=smoothstep(.111,.188,t)*(1-smoothstep(.196,.352,t));
  return compression-.285*spring;
}

export class Impact {
  private push=0;
  private side=0;
  private along=0;

  take(e:Enemy,dir:Vector3,power:number) {
    const c=Math.cos(e.yaw),s=Math.sin(e.yaw);
    this.side=clamp(dir.x*c-dir.z*s,-1,1);
    this.along=clamp(dir.x*s+dir.z*c,-1,1);
    this.push=clamp(power,.26,1.23);
  }

  fallSide(id:number) {
    return Math.abs(this.side)>.16?Math.sign(this.side):id%2?1:-1;
  }

  apply(e:Enemy,p:Pose,age:number) {
    if(age>.473||!this.push)return;
    // The player must still be able to see a committed attack and its
    // true line. A flinch is never a pretend stagger or interrupt.
    const free=e.state==='windup'?.25:e.state==='attack'?.17:e.state==='airborne'?.4:1;
    const rock=e.kind==='sentinel'||e.kind==='keelwarden';
    const t=age*(rock?.821:1);
    const push=this.push*free;
    const w=push*stroke(t),follow=push*stroke(t-.048);
    const x=this.side,z=this.along;
    switch(e.kind) {
      case 'goat': {
        p.add(1,.127*z*w,0,-.184*x*w);
        p.add(2,.195*z*w-.074*w,.176*x*w,-.132*x*w);
        p.add(3,.192*z*follow-.04*follow,.129*x*follow,.078*x*follow);
        p.add(17,-.531*z*follow,.08*x*w,.329*x*follow);
        p.add(18,-.312*z*follow);
        p.add(19,.62*follow,-.344*w,.24*x*w).add(20,.62*follow,.344*w,.24*x*w);
        p.add(8,.33*follow,-.43*x*follow);
        // Fold the near knee while the other hoof takes the load.
        const a=x<0?5:4,b=a===4?9:11;
        p.add(a,-.341*w,0,.073*x*w).add(b,.636*w).add(b+1,-.273*w);
        break;
      }
      case 'wisp': {
        p.add(1,.384*z*w,.157*x*w,-.462*x*w);
        p.add(5,.787*z*follow,.684*x*follow);
        p.add(9,-.49*follow,.226*w,.81*follow).add(10,-.49*follow,-.226*w,-.81*follow);
        p.off.y-=.087*w;
        break;
      }
      case 'skyray': case 'gloomwing': case 'stormcrow': {
        const crow=e.kind==='stormcrow';
        const incoming=x<0?-1:1;
        p.add(1,.263*z*w,0,-.438*x*w);
        for(const s of [-1,1]){
          const bone=(crow?3:2)+(s>0?0:2);
          const force=s===incoming?1:.48;
          p.add(bone,.229*z*w,.331*s*w,s*.58*w*force);
          p.add(bone+1,.274*follow,0,-.616*s*force*follow);
        }
        if(crow)p.add(2,.417*z*follow,.269*x*follow);
        if(e.kind==='gloomwing')p.add(6,.295*z*follow,.14*x*follow);
        else p.add(7,.47*z*follow,-.58*x*follow);
        break;
      }
      case 'rootling': {
        p.add(1,.319*z*w,-.306*x*w,-.363*x*w);
        p.add(2,.81*z*follow,.196*w,-.662*x*follow);
        p.add(3,-.56*w,.151*x*follow,.281*w).add(4,-.56*w,.151*x*follow,-.281*w);
        p.add(7,-.6*follow).add(8,-.6*follow);
        p.off.y-=.033*w;
        break;
      }
      case 'sentinel': case 'keelwarden': {
        p.add(2,.118*z*w,.091*x*w,-.141*x*w);
        p.add(3,.09*follow,.093*x*w,-.161*x*follow);
        p.add(x<0?4:6,.22*w,0,.083*x*w);
        p.add(x<0?5:7,.228*follow);
        break;
      }
    }
  }
}
