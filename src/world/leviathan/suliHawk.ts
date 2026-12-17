/** The Kite-mother's own wind scout. The pleats fold over the brass keel.
 * Once released it follows the line up to the raider's sail. */
import { Quaternion, Vector3 } from 'three';
import { Rig } from '../../entities/rig';
import { KIND, type Paint } from '../../util/meshBuilder';
import { clamp, smoothstep } from '../../util/noise';

const ink: Paint = { color: 0x132448, finish: 15 };
const ivory: Paint = { color: 0xfff1ce, sss: .51, finish: 16 };
const sun: Paint = { color: 0xffb128, sss: .39, finish: 16 };
const ocean: Paint = { color: [0x164878, 0x23ccc4], sss: .43, finish: 16 };
const gold: Paint = { color: 0xffd274, kind: KIND.metal };
const eye: Paint = { color: 0x68fff6, emissive: .85 };
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const { sin, cos, PI } = Math;

function scout() {
  return new Rig([
    { name: 'keel', parent: null, pos: [0, 0, 0] },
    { name: 'port', parent: 'keel', pos: [.032, .06, 0] },
    { name: 'starboard', parent: 'keel', pos: [-.032, .06, 0] },
  ], (b, bone) => {
    for (const s of [1, -1]) {
      bone('keel');
      const beak = v(0, .082, .196), crown = v(0, .108, .108);
      const chin = v(0, .029, .101), grip = v(0, 0, -.037), tail = v(0, .064, -.193);
      const brow = v(.028 * s, .078, .113), saddle = v(.032 * s, .06, .067);
      const hip = v(.032 * s, .06, -.091);
      b.tri(beak, crown, brow, gold).tri(beak, chin, brow, ink);
      b.tri(crown, saddle, brow, ivory).tri(saddle, chin, brow, ink);
      b.tri(crown, hip, saddle, sun).tri(crown, hip, tail, ivory);
      b.tri(grip, chin, saddle, sun).tri(grip, hip, saddle, ink).tri(grip, hip, tail, ocean);
      b.blob(.006, .009, .011, 0, eye, .027 * s, .079, .113);
      const tip = v(.088 * s, .074, -.258);
      b.tri(hip, tip, tail, ink).tri(hip, tip, v(.107 * s, .088, -.222), ocean);
      b.tri(v(.022 * s,.083,.109), v(.057 * s,.126,.041), crown, sun);
      bone(s > 0 ? 'port' : 'starboard');
      // Double rows of cuts along the primary and secondary feathers.
      function fold(x: number, t: number, crest = 0) {
        return v(s * (.032 + .279 * x + .045 * x * t), .06 + .046 * sin(2.8*x) + crest - .011*t,
          .067 + .027*x - .17*x*x - t * (.158 - .026*x));
      }
      for (let j = 0; j < 7; j++) {
        const a = j / 7, c = (j + 1) / 7;
        const row = [0, .085, .155, .33, .6];
        const dyes = [ink, sun, ivory, ocean];
        for (let i = 0; i < dyes.length; i++) {
          const u = row[i], w = row[i + 1];
          b.quad(fold(a,u), fold(c,u), fold(c,w), fold(a,w), dyes[i]);
        }
        const end = fold(c-.01,1.064 + .16*sin(a*3.34));
        const ridge = fold((a+c)/2,.57,.017);
        const dart = ridge.clone().lerp(end,.712);
        b.tri(fold(a,.6),ridge,dart,ivory).tri(ridge,fold(c,.6),dart,sun);
        b.tri(fold(a,.6),dart,end,ink).tri(dart,fold(c,.6),end,ocean);
      }
      // Gold eye on a dark ground, visible on both sides of the paper.
      for (const face of [-1,1]) for (const [i, dye] of [ink,gold,ink,eye].entries()) {
        const radius = [.132,.112,.076,.037][i], h = face * (.002 + i*.0012);
        const at = (t:number) => fold(.493 + radius*cos(t),.34 + radius*1.72*sin(t),h);
        for (let j=0;j<16;j++) b.tri(fold(.493,.34,h), at(j*PI/8), at((j+1)*PI/8), dye);
      }
    }
  });
}

const ahead = new Vector3(), turn = new Quaternion();

export class SuliHawk {
  private rig = scout();
  readonly root = this.rig.root;
  private thrown = false;
  private from = new Vector3();
  private lift = new Quaternion();
  private path = new Vector3();
  private wing = new Vector3();

  constructor() {
    this.root.name = 'Suli • the wind scout';
    this.hide();
  }

  hide() {
    this.thrown = this.root.visible = false;
  }

  hold(palm: Vector3, yaw: number, fold: number, bank: number, tilt = 0) {
    this.root.visible = true;
    this.root.position.copy(palm);
    this.root.rotation.set(-.082 + tilt, yaw, bank, 'YXZ');
    this.open(fold);
  }

  /** The outer notch in the folded batten, for her free hand. */
  notch(out: Vector3) {
    return this.rig.bone('starboard').localToWorld(out.set(-.187,.042,-.052));
  }

  private open(rake: number) {
    this.rig.bone('port').rotation.z = rake;
    this.rig.bone('starboard').rotation.z = -rake;
  }

  private point(t: number, p: Vector3) {
    // Ascend on the open side of the flukes, clear of the cutting eye.
    const arc = sin(t*1.72) * (1-smoothstep(1.19,1.83,t));
    p.copy(this.from).addScaledVector(this.path, t).addScaledVector(this.wing, arc);
    p.y += 1.95 * arc + 1.43 * t + 3.16 * Math.max(t-1.28, 0)**2;
  }

  fly(time: number, hook: Vector3) {
    if (!this.root.visible) return;
    if (time > 5.1) { this.hide(); return; }
    if (!this.thrown) {
      this.thrown = true;
      this.from.copy(this.root.position);
      this.lift.copy(this.root.quaternion);
      this.path.subVectors(hook, this.from).setY(0).setLength(6.84);
      this.wing.set(this.path.z, 0, -this.path.x).setLength(1.74);
    }
    this.point(time, this.root.position);
    this.point(time+.012, ahead);
    ahead.sub(this.root.position).normalize();
    turn.setFromUnitVectors(aheadAxis, ahead);
    this.root.quaternion.slerpQuaternions(this.lift, turn, smoothstep(0, .22, time));
    this.root.rotateZ(.41*sin(time*3.3)*clamp(6*time,0,1));
    this.open(.117 + .48*sin(time*19.4)*Math.exp(-1.1*time));
  }
}
const aheadAxis = v(0,0,1);
