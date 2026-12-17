import type { Rig } from '../rig';
import type { HumanAnim } from '../humanoid';
import type { Delivery } from './delivery';
import { smoothstep } from '../../util/noise';

/** Blink timing, aim and lip shapes follow intent in the same clock as the
 * body. Hold a glance rather than sweeping eyes continuously on a sine. */
export function perform(r:Rig,a:HumanAnim,t:number,read:Delivery){
  const blinkT=(t+.31*Math.sin(t*.71))%4.27;
  const close=1-smoothstep(.009,.097,Math.abs(blinkT-.17));
  const pain=smoothstep(.26,.02,a.hurt);
  const { attention:speaking, open, spread, accent, brow:lift, indicate } = read;
  const closed=a.mode==='dead'?1:Math.max(close,pain);
  const eyelid=1-.98*closed-.14*a.guard*(1-closed);
  const glance=.6*Math.tanh(Math.sin(t*1.46)*6)+.32*Math.sin(t*3.72);
  for(let i=0;i<2;i++){
    const lid=r.bones[23+i],eye=r.bones[25+i],brow=r.bones[27+i],corner=r.bones[30+i];
    lid.scale.y=eyelid;
    lid.position.y=r.rest(lid.name).y-closed*.0021;
    eye.position.x=r.rest(eye.name).x+.0027*glance*(1-.57*speaking)+a.lookYaw*.003+.0031*indicate;
    eye.position.y=r.rest(eye.name).y-.0014*Math.sin(t*.63)-.004*a.lookPitch;
    brow.position.y=r.rest(brow.name).y+.0024*accent+.005*lift*(i?.73:1)+.0008*Math.sin(t*3.58+i*.92)-.002*pain;
    brow.rotation.z=(i?1:-1)*(.09*lift+.038*read.tilt-.14*a.guard);
    corner.position.y=r.rest(corner.name).y+(.0009+.00072*i)*speaking+.0019*spread-.0032*pain+.00072*Math.sin(t*2.13+i*.59);
    corner.position.x=r.rest(corner.name).x+(i?-1:1)*.0038*spread;
  }
  const jaw=r.bones[29];
  jaw.position.y=r.rest(jaw.name).y-.0107*open-.0012*pain;
  jaw.position.z=r.rest(jaw.name).z-.0014*open-.0008*spread;
}
