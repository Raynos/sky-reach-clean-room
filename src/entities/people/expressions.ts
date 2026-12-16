import type { Rig } from '../rig';
import type { HumanAnim } from '../humanoid';
import { smoothstep } from '../../util/noise';

/** Blink timing, aim and lip shapes follow intent in the same clock as the
 * body. Hold a glance rather than sweeping eyes continuously on a sine. */
export function perform(r:Rig,a:HumanAnim,t:number){
  const blinkT=(t+.31*Math.sin(t*.71))%4.27;
  const close=1-smoothstep(.009,.097,Math.abs(blinkT-.17));
  const pain=smoothstep(.26,.02,a.hurt);
  const speaking=Number(a.talking);
  const syllable=Math.max(0,Math.sin(17*t)+.37*Math.sin(29*t+1.32));
  const accent=speaking*syllable*(.5+.44*Math.sin(t*2.71));
  const closed=a.mode==='dead'?1:Math.max(close,pain);
  const eyelid=1-.98*closed-.14*a.guard*(1-closed);
  const glance=.6*Math.tanh(Math.sin(t*1.46)*6)+.32*Math.sin(t*3.72);
  for(let i=0;i<2;i++){
    const lid=r.bones[23+i],eye=r.bones[25+i],brow=r.bones[27+i],corner=r.bones[30+i];
    lid.scale.y=eyelid;
    lid.position.y=r.rest(lid.name).y-closed*.0021;
    eye.position.x=r.rest(eye.name).x+.0027*glance+a.lookYaw*.003;
    eye.position.y=r.rest(eye.name).y-.0014*Math.sin(t*.63)-.004*a.lookPitch;
    brow.position.y=r.rest(brow.name).y+.0032*accent+(.0018*speaking+.0006)*Math.sin(t*3.58+i*.92)-.002*pain;
    brow.rotation.z=(i?1:-1)*(.07*speaking*Math.sin(3*t+i)-.14*a.guard);
    corner.position.y=r.rest(corner.name).y+(.001+.0007*i)*speaking-.0032*pain+.00072*Math.sin(t*2.13+i*.59);
    corner.position.x=r.rest(corner.name).x+(i?-1:1)*.0023*accent;
  }
  const jaw=r.bones[29];
  jaw.position.y=r.rest(jaw.name).y-.0064*accent-.0012*pain;
  jaw.position.z=r.rest(jaw.name).z-.0015*accent;
}
