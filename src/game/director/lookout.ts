import { Euler, Vector3 } from 'three';
import type { SpawnGroup } from '../contracts';

const {sin,cos,PI}=Math;
const launchAt=[1.268,1.792,2.317];

/** A single clock for the Gull, her three outriders, and the transition
 * to combat. The wind can stay still while the player reads. The kites
 * keep circling. No hostiles exist before the conversation closes. */
export class LookoutPass {
  time=-1;
  readonly hull=new Vector3();
  readonly bank=new Euler(0,0,0,'YXZ');
  readonly riders=launchAt.map(depart=>({
    depart,origin:new Vector3(),pos:new Vector3(),yaw:0,visible:false,
  }));
  private group?:SpawnGroup;
  private slots=this.riders.map(r=>r.pos);

  reset(){
    this.time=-1;
    if(this.group)this.group.inbound=undefined;
    this.group=undefined;
    for(const r of this.riders)r.visible=false;
  }

  // Pass east of Mossback's head and west of Highmeadow. The stem
  // points along the line of travel, even before the first kite leaves.
  prow(rock:Vector3,t:number){
    this.hull.copy(rock);
    this.hull.x+=-132.5+11.4*t;
    this.hull.y+=23+1.56*sin(t*.98)+.28*t*t;
    this.hull.z+=96-27*t;
    this.bank.set(-.018-.015*t,PI-Math.atan2(11.4,27),-.072*sin(.912*t),'YXZ');
  }

  begin(rock:Vector3){
    this.reset();
    for(const r of this.riders){
      this.prow(rock,r.depart);
      r.origin.set(-9.41,6.9,37.4).applyEuler(this.bank).add(this.hull);
    }
    this.time=0;
    this.prow(rock,0);
  }

  update(dt:number,rock:Vector3,armed?:SpawnGroup){
    if(this.time<0)return;
    const t=this.time+=dt;
    if(this.group&&armed!==this.group)this.group.inbound=undefined;
    this.group=armed;
    if(!armed&&t>27){this.reset();return;}
    this.prow(rock,t);
    for(let i=0;i<this.riders.length;i++){
      const r=this.riders[i];
      const age=t-r.depart;
      r.visible=!!armed&&age>=0;
      if(!r.visible)continue;
      // A cubic bend out of the yard joins the orbit tangentially.
      // This leaves each sail at a different place on the same circle.
      const u=Math.min(1,age/4.356);
      const a=(age-4.356)*1.068+i*2*PI/3+1.42;
      const ca=cos(a),sa=sin(a);
      const endX=rock.x-51+ca*13;
      const endZ=rock.z+4+sa*13;
      const blend=u*(2-u);
      const db=(2-2*u)/4.356;
      const dx=endX-r.origin.x,dz=endZ-r.origin.z;
      r.pos.set(r.origin.x+dx*blend,r.origin.y+(rock.y+14.52+3.1*cos(a+.617)-r.origin.y)*blend+5.7*sin(PI*u),r.origin.z+dz*blend);
      r.yaw=Math.atan2(dx*db-13*sa*1.068*blend,dz*db+13*ca*1.068*blend);
    }
    // Activation copies each vector once. On a retry the encounter
    // again uses the normal approach from beyond the western shore.
    if(armed&&t>=launchAt[2])armed.inbound=this.slots;
  }
}
