import { Vector3 } from 'three';
import type { Humanoid } from '../../entities/humanoid';
import { Foot } from '../../entities/movement/foot';
import { angleDelta, clamp, smoothstep } from '../../util/noise';
import { mossbackBackY } from './back';

const vertical = new Vector3(0,1,0);
const start = new Vector3(), end = new Vector3(), loaded = new Vector3();
const { sin, cos, PI } = Math;

/** A step across the path of the incoming hook. All the marks are
 * relative to her post on the deck, including the two planted boots. */
export class SuliStep {
  private readonly boots = [new Foot(1,'legL','shinL','footL'), new Foot(-1,'legR','shinR','footR')];
  private readonly from = new Vector3();
  private readonly to = new Vector3();
  private readonly at = new Vector3();
  private initial = 0;
  private arc = 0;
  private elapsed = 1;
  private side = 1;
  private leading = 0;
  private trailing = 0;
  heading = 0;

  begin(yaw: number, hook: Vector3) {
    this.heading = yaw;
    this.at.set(0,0,0);
    const turn = Math.atan2(hook.x, hook.z);
    this.side = angleDelta(yaw, turn) > 0 ? 1 : -1;
    this.step(.61 * this.side * cos(turn) - .117*sin(turn),
      -.61 * this.side * sin(turn) - .117*cos(turn), turn - this.side * .296);
  }

  get ready() { return this.elapsed > .79; }

  step(x: number, z: number, yaw: number) {
    this.elapsed = 0;
    this.from.copy(this.at);
    this.to.set(x,0,z);
    this.initial = this.heading;
    this.arc = angleDelta(this.initial, yaw);
    this.side = Math.abs(this.arc) > .46 ? Math.sign(this.arc)
      : Math.sign((x-this.at.x)*cos(yaw) - (z-this.at.z)*sin(yaw)) || 1;
  }

  face(yaw: number) { this.step(this.at.x, this.at.z, yaw); }

  move(dt: number, m: Humanoid, parentYaw: number, post: Vector3, weight: number) {
    this.elapsed += dt;
    this.leading = smoothstep(.026,.359,this.elapsed);
    this.trailing = smoothstep(.254,.586,this.elapsed);
    const load = .546*this.leading + .454*this.trailing;
    this.heading = this.initial + this.arc*load;
    // The player may have circled her while she was stepping home.
    if (this.elapsed > .34 && weight < 1) this.heading += angleDelta(this.heading,parentYaw)*(1-weight);
    this.at.lerpVectors(this.from,this.to,load);
    m.root.position.copy(this.at).applyAxisAngle(vertical,-parentYaw);
    m.root.position.y = weight * (mossbackBackY(post.x + this.at.x,post.z + this.at.z)-post.y);
    m.root.rotation.y = this.heading - parentYaw;
  }

  settle(m: Humanoid, bend: number, weight: number) {
    const hips = m.rig.bone('hips');
    loaded.copy(hips.position).y -= (.039 + .132*bend
      + .056*Math.sin(PI*(.5*this.leading + .5*this.trailing)));
    for (const boot of this.boots) {
      const sign = boot.side;
      const phase = sign === this.side ? this.leading : this.trailing;
      const lift = sin(PI*phase);
      start.set(sign*.167,0,sign*.063).applyAxisAngle(vertical,this.initial).add(this.from);
      end.set(sign*.167,0,sign*.063).applyAxisAngle(vertical,this.initial+this.arc).add(this.to);
      const p = boot.ankle.lerpVectors(start,end,phase).sub(this.at)
        .applyAxisAngle(vertical,-this.heading).multiplyScalar(1/m.scale);
      // Step around the other knee rather than scissoring on a reversal.
      p.x = sign*clamp(sign*p.x+.047*lift,.087,.318);
      p.z = clamp(p.z+.127*lift*sign*this.side,-.345,.347);
      p.y = .09 + .125*lift;
      const swivel = this.initial + phase*this.arc - this.heading;
      boot.sole.setFromAxisAngle(vertical, clamp(swivel,-.49,.49) + sign*.131);
      boot.solve(m.rig, loaded, hips.quaternion, weight);
    }
    hips.position.lerp(loaded,weight);
  }
}
