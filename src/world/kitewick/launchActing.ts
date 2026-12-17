/** The shop is a release mechanism. The first two taps walk its
 * bronze pawl down two teeth. The third lets the village bridle go. */
import { Quaternion, Vector3 } from 'three';
import { takeHold } from '../../entities/people/reach';
import { metal } from '../../entities/people/shape';
import { COL } from '../../fx/fx';
import type { MeshBuilder } from '../../util/meshBuilder';
import { P, PI, SIDES, V, beam, brass, ease, hemp, redwood } from './craft';
import { planeGrip } from './tools';
import type { Zone } from '../zone';
import type { Humanoid } from '../../entities/humanoid';

const rivet=metal(0x53363d),gold=metal(0xffca62);
const paint={color:P.red,finish:16};
const roll=V(0,0,1),nod=V(1,0,0),turn=V(0,1,0);
const q=new Quaternion(),hand=new Vector3(),at=new Vector3();
export const LAUNCH_STRIKES=[.375,.563,1.125] as const;
const knob=V(-15.316,1.286,-5.835);
const face=V(-.346,-.124,0);

function mallet(b:MeshBuilder){
  b.pole(V(.088,0,0),V(-.406,0,0),.029,11,redwood);
  b.pole(V(.088,0,0),V(.117,0,0),.038,10,brass);
  b.pole(V(-.101,0,0),V(-.083,0,0),.033,10,gold);
  for(let j=0;j<7;j++){
    const x=-.079+.021*j;
    b.pole(V(x,0,0),V(x+.021,0,0),.032,10,j%2?paint:beam);
  }
  b.push().translate(-.346,0,0);
  b.cyl(.082,.077,.144,12,rivet,0,-.077,0);
  for(const s of SIDES){
    b.cyl(.082,.081,.036,14,brass,0,-.021+.079*s,0);
    b.cyl(.071,.072,.026,14,beam,0,s*.111-.013,0);
    b.blob(.041,.042,.011,1,gold,0,0,.079*s);
    b.blob(.027,.029,.012,1,paint,0,0,.087*s);
  }
  b.pop();
}

function foot(b:MeshBuilder){
  b.box(.37,.029,.254,redwood,0,-.094,0);
  b.box(.171,.126,.173,beam,-.091,-.063,-.169);
  b.box(.202,.014,.192,brass,-.091,-.008,-.169);
  b.box(.162,.016,.158,redwood,-.091,-.007,-.163);
  b.box(.348,.051,.248,brass,0,-.057,0);
  b.cyl(.088,.111,.048,11,rivet,0,-.04,0);
  b.cyl(.091,.094,.011,11,gold,0,-.011,0);
  for(const side of SIDES){
    b.beam(V(.161*side,-.09,.079),V(.14*side,-.321,.713),.039,brass);
    b.box(.039,.053,.12,beam,.147*side,-.021,0);
    b.blob(.011,.012,.015,0,brass,side*.147,0,.052);
  }
  b.box(.394,.371,.087,beam,0,-.324,.743);
  b.cyl(.012,.012,.18,6,rivet,0,-.25,.706);
  for(let j=0;j<2;j++)b.pole(V(-.13,-.61,.766),V(-.13,-1.07,.95+j*.05),.023,6,hemp);
}
function ratchet(b:MeshBuilder){
  b.torus(.143,.016,5,18,brass);
  b.torus(.127,.007,5,18,redwood);
  for(let i=0;i<12;i++){
    b.push().rotateZ(i*PI/6);
    if(i%2===0)b.box(.021,.136,.024,brass,0,.065,0);
    b.box(.042,.053,.04,redwood,0,.158,0);
    b.box(.043,.023,.041,gold,0,.177,0);
    b.pop();
  }
  b.torus(.054,.017,5,12,redwood);
  b.blob(.048,.048,.041,1,gold,0,0,.017);
  b.blob(.025,.025,.014,1,rivet,0,0,.052);
  for(const s of SIDES)b.box(.022,.02,.058,paint,.031*s,.121,0);
}
const pulse=(t:number,start:number,top:number,end:number)=>
  t<top?ease(start,top,t):1-ease(top,end,t);

/** Shared by the bar and the palm. At the three strikes the underside
 * of the mallet is at (-15.662, 1.162, -5.835) on the actual anvil. */
export function launchStrike(t:number,out:Vector3):number{
  const power=.697*pulse(t,.118,.26,.375)+.308*pulse(t,.375,.459,.563)
    +1.107*pulse(t,.563,.934,1.125)+.291*pulse(t,1.125,1.203,1.382);
  out.copy(knob);
  // Rest the handle on the far side of the stock. Tam still needs
  // the full width of the blank when he is planing it by hand.
  const stowed=1-ease(.054,.187,t)+ease(1.245,1.471,t);
  out.z-=stowed*.163;
  out.x-=stowed*.091;
  out.y+=.166*power;
  out.x+=.024*power;
  out.z-=.092*power;
  return -power;
}
function tilt(m:Humanoid,name:string,axis:Vector3,angle:number){
  const bone=m.rig.bone(name);
  bone.quaternion.multiply(q.setFromAxisAngle(axis,angle));
}

export function departureWork(z:Zone){
  const deck=z.kitewick!;
  const group=z.piece(({b})=>foot(b));
  group.name='Tam • bridle clutch';
  group.position.copy(knob).add(face);
  deck.node.add(group);
  const gear=z.piece(({b})=>ratchet(b));
  gear.position.set(0,-.326,.83);
  group.add(gear);
  const hammer=z.piece(({b})=>mallet(b));
  hammer.name='Tam • copper mallet';
  launchStrike(0,hammer.position);
  deck.node.add(hammer);
  let last=0;
  const crew=['tam','ilse','ora','wick','corwin','brisa','maren'];
  return (dt:number)=>{
    const t=deck.unfurlAge;
    if(!t&&!last)return;
    // On a loaded sky berth the wheel is already released.
    if(last>t&&t===0){
      launchStrike(0,hammer.position);
      hammer.rotation.z=0;
      gear.rotation.z=-PI*4;
      last=0;
      return;
    }
    const tam=z.npcs.get('tam');
    const available=!!tam&&tam.node.visible&&tam.node.position.distanceToSquared(knob)<2.58&&
      !tam.man.anim.talking&&tam.travel?.motion!=='walk';
    const swing=available?launchStrike(t,hammer.position):launchStrike(0,hammer.position);
    hammer.rotation.z=swing;
    gear.rotation.z=-PI/6*(ease(.375,.502,t)+ease(.563,.689,t))-PI*(4-1/3)*ease(1.125,2.824,t);
    if(available&&dt>0&&t<=1.752){
      const m=tam.man,weight=ease(0,.13,t)*(1-ease(1.327,1.57,t));
      const lastBlow=ease(.57,.981,t)*(1-ease(1.244,1.39,t));
      const rise=ease(1.061,1.4,t);
      const snap=pulse(t,1.091,1.152,1.347);
      tilt(m,'spine',nod,.104*weight+swing*.161+.118*snap);
      tilt(m,'chest',turn,-.237*lastBlow);
      tilt(m,'head',nod,.313*weight-.49*rise);
      tilt(m,'head',turn,-.107*weight+.238*rise);
      tilt(m,'spine',roll,.067*lastBlow);
      hammer.getWorldPosition(hand);
      takeHold(m.rig,false,hand,weight);
      planeGrip(z.npcs.workTime('tam',deck.time),deck.state.unfurl,hand);
      hand.x+=.258;hand.y-=.023;
      deck.node.localToWorld(hand);
      takeHold(m.rig,true,hand,ease(.024,.15,t)*(1-ease(1.127,1.464,t)));
    }
    for(const strike of LAUNCH_STRIKES)if(t>=strike&&last<strike&&available){
      group.getWorldPosition(at);
      const final=strike===LAUNCH_STRIKES[2];
      z.ctx!.fx.burst(at,final?21:7,COL.warm,final?2.92:1.48,.019,final?.41:.272,7.5);
      z.ctx!.fx.dust(at,final?7:2,.48,COL.dust,1.63);
    }
    // One sound passes through the street. The crew look up in turn.
    // Tam lunges after the slipping plane. Ora catches her jars.
    if(dt>0)for(let i=0;i<crew.length;i++){
      const a=z.npcs.get(crew[i]);
      if(!a?.node.visible||a.man.anim.talking||a.travel?.motion==='board')continue;
      if(a.node.parent!==deck.node)continue;
      const f=t-.078*i;
      const m=a.man,answer=ease(1.293,1.775,f)*(1-ease(2.67,3.08,t));
      if(answer<=0)continue;
      const own=i===0,reach=own?pulse(t,1.445,1.825,2.271):0;
      const stay=own||i===2;
      tilt(m,'chest',nod,reach*.451+answer*(i===2?.132:-.153));
      tilt(m,'head',nod,.489*reach-answer*(i===2?-.116:.45));
      tilt(m,'head',turn,.328*answer*(i%2?-1:1));
      tilt(m,'spine',roll,answer*(i%2?-.126:.109));
      if(stay){
        hand.set(own?.332:.252,own?1.009:1.203,own?.81:.529);
        a.node.localToWorld(hand);
        takeHold(m.rig,true,hand,own?reach:answer);
      }
      if(own||i===1||i===3||i===5){
        hand.set(-.112,1.732,.273).multiplyScalar(m.scale);
        a.node.localToWorld(hand);
        takeHold(m.rig,false,hand,own?answer*(1-reach):answer);
      }
      if(i===6&&a.staff){
        at.set(0,1.029,0);a.staff.localToWorld(at);
        takeHold(m.rig,false,at,1);
      }
    }
    last=t;
  };
}
