import { Quaternion, Vector3, type CatmullRomCurve3 } from 'three';
import { zephraBodyPos } from '../../game/combat';
import type { Enemy } from '../../game/contracts';
import { clamp, damp, smoothstep } from '../../util/noise';
import { createGale, SEGMENTS, SPAN, wings } from './body';
import { S } from './plumes';

const {sin,cos,PI,abs,atan2,hypot}=Math;
const direction=new Vector3(),inside=new Vector3(),relative=new Vector3();
const local=new Quaternion();

export class Gale {
  readonly body=createGale();
  readonly mouth=new Vector3();
  readonly points=Array.from({length:SEGMENTS+1},()=>new Vector3());
  private readonly head=this.body.bone('head');
  private readonly jaw=this.body.bone('jaw');
  private readonly eyes=S.map(s=>this.body.bone('iris'+s));
  private readonly feelers=S.map(s=>Array.from({length:5},(_,j)=>this.body.bone('w'+s+'/'+j)));
  private readonly ears=S.map(s=>this.body.bone('cheek'+s));
  private readonly flukes=wings.map((_,j)=>S.map(s=>[this.body.bone('fin'+j+'/'+s),this.body.bone('tip'+j+'/'+s)]));
  private tension=0;
  private freedom=0;
  private cast=0;
  private headTurn=-.21;
  private headPitch=.19;

  pose(e:Enemy,dt:number){
    const {points}=this,fx=e.fx,t=fx.t??0;
    const freed=!!fx.freed, charge=e.state==='windup', beam=!!fx.beam;
    const progress=clamp(e.stateTime/Math.max(.001,e.stateDur),0,1);
    this.tension=damp(this.tension,charge?smoothstep(0,.86,progress):beam?1:0,9,dt);
    this.freedom=damp(this.freedom,freed?1:0,2.2,dt);
    this.cast=damp(this.cast,beam?1:0,12,dt);
    const free=this.freedom,tight=this.tension,angle=fx.angle??0;
    const tail=e.attackId==='tail'?tight:0;
    const uncoiling=e.state==='special'&&e.attackId==='roar'?sin(progress*PI):0;
    for(let j=0;j<=SEGMENTS;j++){
      const f=j/SEGMENTS;
      const p=zephraBodyPos(e,f,points[j]);
      inside.set(p.x-fx.cx,0,p.z-fx.cz).normalize();
      // Any lateral wave has nodes at the three shackles, including during
      // tail casts. Do not drag the latch when the muscles shift under it.
      const loosen=j>36&&fx.lock2<=0?1:free;
      const wave=sin(f*4*PI);
      const amplitude=.61+1.88*f**3+loosen*1.116;
      p.addScaledVector(inside,wave*amplitude*sin(t*2.41-f*12));
      p.y+=wave*(.594*sin(t*1.89-11*f)+loosen*1.29*cos(t*1.2-7*f));
      if(f>.75)p.y+=(1.96*tail+1.7*sin(t*2.3))*smoothstep(.75,1,f);
      if(free>.01)p.y+=free*(1-f)*3;
    }
    this.orient(t,.12+free*.26);
    // The dragon looks inwards at whoever stands under the ring. During
    // breath she tracks the actual sweep, from the chest to the last ember.
    let pitch=.24+.08*sin(t*1.371), turn=-.435+.14*sin(t*1.7);
    if(beam){
      relative.set(fx.bx,fx.by,fx.bz).sub(points[0]);
      const across=relative.x*cos(angle)+relative.z*sin(angle);
      const forward=relative.z*cos(angle)-relative.x*sin(angle);
      turn=clamp(atan2(Math.min(-.001,across),forward),-1.9,-.15);
      pitch=atan2(-relative.y,hypot(relative.x,relative.z))-.16;
    }else if(charge&&e.attackId==='breath'){
      turn-=.74*tight;pitch-=.27*tight;
    }
    this.headTurn=damp(this.headTurn,turn,beam?19:4.28,dt);
    this.headPitch=damp(this.headPitch,pitch,beam?18:4.2,dt);
    this.head.rotation.set(this.headPitch-free*.743-.326*uncoiling,this.headTurn*(1-free*.714),
      -.132+.087*sin(1.33*t)-this.cast*.13,'YXZ');
    this.expression(t,free,tight,uncoiling);
    // The release keeps the whole serpent intact as it leaves the cloud.
    // The shackles and the creature they hold enter on the same frame.
    this.body.dissolve=freed?smoothstep(3.34,4,e.stateTime):0;
  }

  /** Each vertebra follows the line the nose took. Lag is in metres,
   * so braking for Oda never compresses the tail into the wings. */
  escort(path:CatmullRomCurve3,length:number,travel:number,t:number,dt:number,rider:Vector3,call:number){
    const {points,body}=this;
    for(let j=0;j<=SEGMENTS;j++){
      const f=j/SEGMENTS;
      const p=path.getPointAt(clamp((travel-SPAN*f)/length,0,1),points[j]);
      p.y+=(.67+1.29*f*f)*sin(2.26*t-6.42*f);
      p.z+=(.31+2.17*f*f)*sin(2.71*t-8.73*f);
    }
    this.orient(t,0,true);
    relative.subVectors(rider,points[0]);
    const gaze=1-smoothstep(32,57,relative.length());
    const neck=body.bones[0].rotation;
    relative.applyQuaternion(local.copy(body.bones[0].quaternion).invert());
    const nod=atan2(-relative.y,hypot(relative.x,relative.z));
    this.headTurn=damp(this.headTurn,clamp(relative.x*.079,-.862,.862)*gaze,4.1,dt);
    this.headPitch=damp(this.headPitch,clamp(nod,-.35,.56)*gaze-call*.194,5.2,dt);
    this.head.rotation.set(this.headPitch,this.headTurn,-.57*neck.z+.076*sin(t*2.36),'YXZ');
    this.expression(t,.73,0,call);
    body.setTint(1.06,1.114,1.16);
    body.dissolve=0;
  }

  private orient(t:number,roll:number,air=false){
    const {points,body}=this;
    for(let j=0;j<=SEGMENTS;j++){
      const f=j/SEGMENTS,b=body.bones[j];
      direction.subVectors(points[Math.max(0,j-1)],points[Math.min(SEGMENTS,j+1)]);
      b.position.copy(points[j]);
      let bank=(.122+.28*f)*sin(f*11.8-2.69*t)+roll;
      if(air){
        inside.subVectors(points[j],points[Math.min(SEGMENTS,j+6)]);
        const turn=atan2(inside.x*direction.z-inside.z*direction.x,inside.x*direction.x+inside.z*direction.z);
        bank+=clamp(turn*1.82,-.71,.71);
      }
      b.rotation.set(-atan2(direction.y,hypot(direction.x,direction.z)),atan2(direction.x,direction.z),bank,'YXZ');
    }
  }

  private expression(t:number,free:number,tight:number,uncoiling:number){
    const {points,body}=this;
    this.jaw.rotation.x=.046+.041*sin(t*2.116)+.267*tight+.233*this.cast+.44*uncoiling+.114*free;
    const blinkT=(t+2.17)%4.31;
    const shut=smoothstep(0,.112,abs(blinkT-.164));
    for(const [i,s] of S.entries()){
      this.eyes[i].scale.y=.068+.932*shut;
      this.ears[i].rotation.y=-s*(.046+.081*sin(t*2.34)+.136*tight-.197*free);
      this.ears[i].rotation.z=s*(.15*sin(t*1.641)-.15*tight+.08*uncoiling);
      for(const [k,w] of this.feelers[i].entries()){
        w.rotation.y=s*.11*sin(t*2.84-k*1.02);
        w.rotation.x=(.047+k*.034)*sin(t*3.65-k*1.36+i*.6)-.033*free;
      }
      for(let j=0;j<wings.length;j++){
        const [bone,tip]=this.flukes[j][i];
        const beat=2.631*t-j*1.74+i*.28;
        bone.rotation.z=s*((.33+.154*free)*sin(beat)+.086*cos(2*beat)+.32*tight+.286*free-.124);
        bone.rotation.y=s*(.119*sin(beat-.313)+.064-.16*free);
        bone.rotation.x=.127*cos(beat);
        tip.rotation.z=s*(.286*sin(beat-.997)-.151);
        tip.rotation.y=s*(.16*sin(beat+.281)+.09*tight);
      }
    }
    this.mouth.set(0,-.611,4.59).applyQuaternion(this.head.quaternion).add(this.head.position)
      .applyQuaternion(body.bones[0].quaternion).add(points[0]);
    body.setTint(.97+.29*free,1+.34*free,1.06+.36*free);
  }
}

