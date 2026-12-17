import { Quaternion, Vector3 } from 'three';
import { palm, takeHold } from '../../entities/people/reach';
import { angleDelta, clamp, damp, smoothstep } from '../../util/noise';
import type { NpcActors } from '../npcs';
import type { Zone } from '../zone';
import { SuliHawk } from './suliHawk';
import { SuliStep } from './suliStep';

type Actor = NonNullable<ReturnType<NpcActors['get']>>;
const v = () => new Vector3();
const target = v(), hook = v(), shoulder = v(), left = v(), right = v();
const head = new Quaternion(), pitch = new Quaternion();
const vertical = v().set(0,1,0), lateral = v().set(1,0,0);
const release = 1.216;
const ramp = (t:number, a:number, b:number) => smoothstep(a,b,t);
const beat = (t:number, a:number, b:number, c:number, d:number) =>
  ramp(t,a,b) * (1-ramp(t,c,d));

/** The same paper hawk that Suli unfolds for the listener flies on
 * her signal. The gesture, flinch and release run on the rope clock. */
export class KiteMother {
  private scout = new SuliHawk();
  private step = new SuliStep();
  private page = '';
  private reading = 0;
  private craft = 0;
  private spread = 0;
  private bow = 0;
  private readonly lastL = v();
  private readonly lastR = v();
  private readonly lastHead = new Quaternion();
  private readonly lastChest = new Quaternion();
  private warning = 0;
  private carry = 0;
  private active = false;
  private returning = false;
  private rest = 0;
  private gaze = 0;
  private elevation = 0;
  private defend = 0;
  private alarm = 0;
  private time = 0;
  private threat = -1;

  constructor(private actor: Actor, private z: Zone, private anchor: Vector3, private hit: number) {
    actor.node.parent!.add(this.scout.root);
  }

  reset(flying = false) {
    if (!flying) {
      this.time = 0;
      this.scout.hide();
    }
    if (!this.active && !this.carry) return;
    const {man} = this.actor;
    this.active = this.returning = false;
    this.threat = -1;
    this.rest = this.defend = this.alarm = this.gaze = this.elevation = 0;
    this.page = '';
    this.reading = this.craft = this.warning = this.carry = this.spread = this.bow = 0;
    man.root.position.set(0,0,0);
    man.root.rotation.y = 0;
  }

  /** Winning the last wave also releases her stance, without the
   * rope's recoil. A restored save has no pose to unwind. */
  finish(dt: number) {
    if (!this.active && !this.scout.root.visible) return;
    if (!this.active && this.time < release) { this.reset(); return; }
    this.pose(dt, this.time + dt, this.anchor, Infinity);
  }

  /** Only the reading pauses on a page. The player can interrupt at any
   * word and the bird still leaves from the hand's actual position. */
  private tell(dt:number) {
    const { man, node } = this.actor;
    const r = man.rig;
    const page = man.anim.line ?? '';
    if (page !== this.page) { this.page = page; this.reading = 0; }
    this.reading += dt;
    const opening = page.includes('fold kites');
    const signal = page.includes('red line');
    this.craft = damp(this.craft, opening ? 1 : 0, 6, dt);
    this.warning = damp(this.warning, signal ? 1 : 0, 5, dt);
    this.carry = damp(this.carry, 1, 6, dt);
    const t = this.reading, show = this.craft;
    const crease = show * beat(t,.16,.59,1.12,1.86);
    const lift = this.spread = damp(this.spread, show * ramp(t,.46,1.01), 12, dt);
    const warn = this.bow = damp(this.bow,this.warning * beat(t,.24,.69,1.39,2.35), 13, dt);
    const look = show*beat(t,.1,.52,.86,1.43);
    r.bone('head').rotation.x += .334*look;
    r.bone('head').rotation.y += .177*look + .514*warn;
    r.bone('chest').rotation.y += .192*warn;
    r.bone('spine').rotation.x += .122*look;
    left.set(.272 - .295*show, .892 + .329*show + .119*warn, .25 + .088*show);
    takeHold(r,true,r.mesh.localToWorld(left),this.carry);
    const touch = node.parent!.worldToLocal(r.bone('handL').localToWorld(left.copy(palm)));
    this.scout.hold(touch, this.actor.yaw - .76 + lift*.42, 1.253 - 1.111*lift, .224 + .171*lift, .386*lift);
    takeHold(r,false,this.scout.notch(right),crease);
    if (warn > 0) {
      right.set(-.673,1.27,.239);
      takeHold(r,false,r.mesh.localToWorld(right),warn);
    }
    const chest = r.bone('chest');
    this.lastHead.copy(r.bone('head').quaternion);
    this.lastChest.copy(chest.quaternion);
    chest.worldToLocal(r.bone('handL').localToWorld(this.lastL.copy(palm)));
    chest.worldToLocal(r.bone('handR').localToWorld(this.lastR.copy(palm)));
  }

  /** Look for a fresh threat on this deck, giving a raised weapon
   * precedence over a closer raider in recovery. */
  private watch() {
    const {node} = this.actor;
    const at = node.getWorldPosition(shoulder);
    let closest = 15*15, focus = -1;
    for (const enemy of this.z.ctx!.combat.enemies) {
      if (!enemy.alive || !enemy.spawnId.startsWith('mossback_boarding_')) continue;
      const raised = enemy.state === 'windup' || enemy.state === 'attack';
      const distance = at.distanceToSquared(enemy.pos);
      const priority = distance * (raised ? .42 : 1) * (enemy.id === this.threat ? .71 : 1);
      if (priority >= closest) continue;
      focus = enemy.id;
      closest = priority;
      target.copy(enemy.pos).y += enemy.height*.81;
      this.alarm = (raised ? 1 : .32)*(1-ramp(distance,7,111));
    }
    this.threat = focus;
    if (focus >= 0) node.parent!.worldToLocal(target);
    else this.alarm = 0;
  }

  /** tip is the live grapple eye (or the recoiling loose end), in the
   * same deck coordinates as the launch point. cut is age since the
   * *blade hit*, after the Warden's approach to the strike. */
  pose(dt: number, t: number, tip: Vector3, cut: number | null) {
    const {man:m, node, yaw} = this.actor;
    const {anchor, hit} = this;
    if (cut !== null && !this.active) {
      // Her feet settle before the scout reaches open sky.
      if (this.scout.root.visible) {
        this.time = t;
        this.scout.fly(t-release, anchor);
      }
      return;
    }
    if (!node.visible || !node.parent || node.getWorldPosition(shoulder)
      .distanceToSquared(this.z.ctx!.player.pos) > 45**2) { this.reset(); return; }
    if (t === 0 && cut === null) {
      if (this.active || this.time > 0) this.reset();
      this.tell(dt);
      return;
    }
    const deck = node.parent;
    if (!this.active) {
      this.step.begin(yaw, hook.subVectors(anchor,node.position));
      this.active = true;
    }
    this.time = t;
    const age = cut ?? -1;
    // A rider already beside her can open the gift page immediately.
    // Gather the feet before the close camera reaches the post.
    const tempo = m.anim.talking ? 2.25 : 1;
    if (age > .619 || this.returning || m.anim.talking) this.comeBack(dt*tempo);
    if (this.rest >= .61) {
      this.reset(true);
      return;
    }
    const weight = ramp(t,0,.172) * (1-ramp(this.rest,.36,.61));
    target.copy(tip);
    if (cut === null && t > 1.9) this.watch();
    else this.alarm = 0;
    const guard = this.defend = damp(this.defend,this.alarm,12,dt);
    target.sub(node.position);
    const bearing = Math.atan2(target.x,target.z);
    const step = this.step;
    if (cut === null && step.ready && t > 1.9 && Math.abs(angleDelta(step.heading,bearing)) > 1.19) {
      step.face(bearing);
    }
    step.move(dt*tempo,m,yaw,node.position,weight);
    const twist = angleDelta(step.heading,bearing);
    const rise = Math.atan2(target.y - 1.68, Math.hypot(target.x,target.z));
    this.gaze = damp(this.gaze,clamp(twist,-1.42,1.42), t > 1.9 ? 9 : 15,dt);
    this.elevation = damp(this.elevation,clamp(rise,-.43,.72),12,dt);

    const shield = beat(t,hit-.282,hit-.017,hit+.103,hit+.397);
    const shock = beat(t,hit-.032,hit+.086,hit+.119,hit+.469);
    const throwArm = beat(t,.742,release,release+.085,1.908);
    const cast = beat(t,.854,1.313,1.66,2.197);
    const recoil = beat(age,-.001,.167,.219,.61);
    const duck = clamp(.24+.39*shield+.45*shock+.58*recoil+.58*guard-.23*cast,0,1);
    const alert = Math.max(shield,guard,recoil);
    const r = m.rig;
    // Crouch under the blast. Let the chest lead the casting hand out
    // of the crouch while the other arm calls attention to the line.
    r.bone('spine').rotation.x += (.452*duck-.119*throwArm)*weight;
    r.bone('spine').rotation.z += (.162*alert-.149*cast)*weight;
    const chest = r.bone('chest');
    chest.rotation.x += (.173*shock-.088*alert)*weight;
    chest.rotation.y += (.352*this.gaze-.322*cast)*weight;
    head.setFromAxisAngle(vertical,.614*this.gaze+.237*cast)
      .multiply(pitch.setFromAxisAngle(lateral,-this.elevation-.345*duck+.224*shock+.089*throwArm));
    r.bone('head').quaternion.slerp(head,weight);
    if (this.carry && t < .172) {
      r.bone('head').quaternion.slerp(this.lastHead,1-weight);
      chest.quaternion.slerp(this.lastChest,1-weight);
    }
    for (const side of ['L','R']) {
      const lid = r.bone('lid'+side);
      lid.scale.y = Math.min(lid.scale.y, 1 - Math.max(shock,.71*recoil,.35*guard)*weight*.962);
      r.bone('brow'+side).rotation.z = (side==='L'?1:-1)*(.15+.14*guard)*weight;
    }
    step.settle(m,duck,weight);

    const beckon = beat(t,1.36,1.927,2.248,2.8);
    // Targets follow her shoulders through the bend. Keeping the hands
    // ahead of the chest avoids an elbow flip as she ducks.
    left.set(.31 + .178*throwArm, -.199+.757*throwArm+.117*alert, .302+.083*throwArm);
    right.set(-.415 - .227*cast+.38*alert, -.16+.574*alert+.181*cast, .341+.037*alert);
    if (beckon > 0) right.lerp(shoulder.set(-.217,.16,.574),beckon);
    if (t > release) left.lerp(shoulder.set(.419-.078*guard,-.17+.436*guard,.317),1-throwArm);
    if (this.carry && t < .227) {
      left.lerp(this.lastL,1-ramp(t,0,.227));
      right.lerp(this.lastR,1-ramp(t,0,.227));
    }
    const handWeight = this.carry && t < .227 ? 1 : weight;
    takeHold(r,true,chest.localToWorld(left),handWeight);
    takeHold(r,false,chest.localToWorld(right),handWeight);
    if (t < release) {
      const touch = deck.worldToLocal(r.bone('handL').localToWorld(left.copy(palm)));
      this.spread = damp(this.spread,0,12,dt);
      this.scout.hold(touch,step.heading-.76+.83*throwArm+.42*this.spread,
        1.253-1.136*throwArm-1.111*this.spread,.224-.341*throwArm+.171*this.spread,.386*this.spread);
    } else this.scout.fly(t-release,anchor);
  }

  private comeBack(dt:number) {
    if (!this.returning) {
      this.step.step(0,0,this.actor.yaw);
      this.returning = true;
    }
    this.rest += dt;
  }
}
