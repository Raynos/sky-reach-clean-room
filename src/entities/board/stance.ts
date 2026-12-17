import { Quaternion, Vector3 } from 'three';
import type { Rig } from '../rig';
import { smoothstep } from '../../util/noise';

/** Board coordinates from the ankle to the grips under both boots. Positive Z
 * is the bow. Front toes look into the turn. The back boot is nearly square. */
export const RIDING_STANCE = [
  { thigh:'legL', shin:'shinL', ankle:'footL', z:.272, x:.039, yaw:-.93 },
  { thigh:'legR', shin:'shinR', ankle:'footR', z:-.303, x:.050, yaw:-1.64 },
] as const;
export const DECK_TOP=.06;

const base=new Vector3(),from=new Vector3(),dir=new Vector3(),mount=new Vector3(),knee=new Vector3();
const bend=new Vector3(),axis=new Vector3(),to=new Vector3(),Y=new Vector3(0,1,0);
const pelvis=new Quaternion(),upper=new Quaternion(),lower=new Quaternion(),sole=new Quaternion(),joint=new Quaternion();

/** Solve in the deck frame. Never feed back the previous frame's knee. Even
 * with a rolling stage and a moving camera the soles stay parallel to the pad.
 * The rig is already scaled as a whole and shares the roll of its board. */
export function plantBoots(rig:Rig,blend:number,scale:number){
  const root=rig.bones[0],hips=rig.bones[1];
  const w=smoothstep(.14,.97,blend);
  if(!w)return;
  pelvis.multiplyQuaternions(root.quaternion,hips.quaternion);
  base.copy(hips.position).applyQuaternion(root.quaternion).add(root.position);
  for(const boot of RIDING_STANCE){
    const thigh=rig.bone(boot.thigh),shin=rig.bone(boot.shin),foot=rig.bone(boot.ankle);
    from.copy(thigh.position).applyQuaternion(pelvis).add(base);
    mount.set(boot.x/scale,.089,boot.z/scale);
    dir.subVectors(mount,from);
    const a=shin.position.length(),b=foot.position.length();
    const d=Math.min(a+b-.0001,Math.max(.01,dir.length()));
    dir.normalize();
    const along=(d*d+a*a-b*b)/ (2*d);
    const away=Math.sqrt(Math.max(0,a*a-along*along));
    sole.setFromAxisAngle(Y,boot.yaw);
    bend.set(0,0,1).applyQuaternion(sole);
    bend.addScaledVector(dir,-bend.dot(dir)).normalize();
    knee.copy(from).addScaledVector(dir,along).addScaledVector(bend,away);
    // Preserve the direction of the laces when the knee folds.
    axis.copy(shin.position).applyQuaternion(sole).normalize();
    to.subVectors(knee,from).normalize();
    upper.setFromUnitVectors(axis,to).multiply(sole);
    axis.copy(foot.position).applyQuaternion(sole).normalize();
    to.subVectors(mount,knee).normalize();
    lower.setFromUnitVectors(axis,to).multiply(sole);
    thigh.quaternion.slerp(joint.copy(pelvis).invert().multiply(upper),w);
    shin.quaternion.slerp(joint.copy(upper).invert().multiply(lower),w);
    foot.quaternion.slerp(joint.copy(lower).invert().multiply(sole),w);
  }
}
