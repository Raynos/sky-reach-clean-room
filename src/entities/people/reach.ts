/** Two-link arm in the local frame of the upper chest. Drive the pose from
 * the handle, so a moving deck and a bent spine can't make a tool skate. */
import { Quaternion, Vector3 } from 'three';
import type { Rig } from '../rig';
import { clamp } from '../../util/noise';

const goal=new Vector3(),elbow=new Vector3(),pole=new Vector3(),direct=new Vector3();
const bind=new Vector3(),far=new Vector3(),rotation=new Quaternion(),lower=new Quaternion(),idle=new Quaternion();
export const palm=new Vector3(0,-.079,.013);

export function takeHold(r:Rig,left:boolean,target:Vector3,weight:number) {
  if(weight<.001)return;
  const side=left?'L':'R';
  const arm=r.bone('arm'+side),fore=r.bone('fore'+side),hand=r.bone('hand'+side);
  const pivot=arm.parent!;
  goal.copy(target);
  pivot.worldToLocal(goal).sub(arm.position);
  const u=fore.position.length();
  bind.copy(hand.position).add(palm);
  const f=bind.length();
  const d=clamp(goal.length(),Math.abs(f-u)+.002,u+f-.001);
  direct.copy(goal).normalize();
  goal.copy(direct).multiplyScalar(d);
  // Project the preferred elbow plane onto the circle perpendicular to
  // the hand direction. The pole points down and a little out.
  pole.set(left?.55:-.55,-1,-.24);
  pole.addScaledVector(direct,-direct.dot(pole)).normalize();
  const along=(d*d+u*u-f*f)/Math.max(.0001,2*d);
  elbow.copy(direct).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)));
  rotation.setFromUnitVectors(far.copy(fore.position).normalize(),elbow.normalize());
  far.copy(goal).addScaledVector(elbow,-u).normalize();
  idle.copy(rotation).invert();
  lower.setFromUnitVectors(bind.normalize(),far.applyQuaternion(idle));
  arm.quaternion.slerp(rotation,weight);
  fore.quaternion.slerp(lower,weight);
  hand.quaternion.slerp(idle.identity(),weight);
}
