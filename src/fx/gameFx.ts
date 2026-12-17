/**
 * Game feel: turns what happens in the game into what you see — trails,
 * sparks, dust, wind, projectiles, shockwaves and the air itself.
 */
import { Mesh, Object3D, Vector3, type Scene } from 'three';
import { bus } from '../core/events';
import type { Projectile, WorldQuery } from '../game/contracts';
import type { Combat } from '../game/combat';
import type { Player } from '../player/player';
import type { CameraRig } from '../player/camera';
import { makeBolt, makeBomb, makePaperHawk } from '../entities/weapons';
import { COL, Fx, type Rgb } from './fx';
import { P } from './particles';
import { PartingWind } from './partingWind';

const _v = new Vector3();
const _v2 = new Vector3();
const _d = new Vector3();
const muzzle = new Vector3();

interface Pending {
  t: number;
  fn: () => void;
}

interface ProjView {
  p: Projectile;
  obj: Object3D | null;
  kind: string;
}

export class GameFx {
  readonly fx: Fx;
  private readonly paper:PartingWind;
  private pending: Pending[] = [];
  private levelPhrase?:()=>void;
  private afterTalk=false;
  private projs = new Map<number, ProjView>();
  private pools: Record<string, Object3D[]> = { bolt: [], hawk: [], hawkSilk: [], hawkGold: [], bomb: [] };
  private seenHazards = new Map<number, number>();
  private moteT = 0;
  private windT = 0;
  private trailT = 0;
  /** 0..1 how much ambient life to draw (quality). */
  ambient = 1;

  constructor(
    private scene: Scene,
    private player: Player,
    private rig: CameraRig,
    private combat: Combat,
    maxParticles = 1400,
    floor?: Pick<WorldQuery, 'groundY'>,
  ) {
    const fx = (this.fx = new Fx(scene, maxParticles, floor));
    this.paper=new PartingWind(scene);

    // ── the player's own moves ──
    // Anticipation belongs to the rig. Make the stroke only when the
    // simulation commits the sweep. Dodge can interrupt up to that frame.
    bus.on('playerSwingHit', (e) => {
      if (e.tag === 'gust') return; // the gust already carries the picture
      const yaw = Math.atan2(e.dir.x, e.dir.z);
      const reverse = e.anim === 'fan2' || e.anim === 'glaive2' || e.anim === 'maul1';
      const plunge = e.anim === 'fan3' || e.anim === 'glaive3' || e.anim === 'maul1';
      const hammer = e.tag === 'maul', spin = e.arcDeg >= 360;
      const hot = hammer ? COL.ember : COL.white;
      const cool = hammer ? COL.gold : COL.cyan;
      fx.slash(e.origin, yaw, e.range, e.arcDeg, reverse ? -1 : 1, hot, {
        tilt: spin ? 0 : (reverse ? -1 : 1) * (plunge ? .278 : .108),
        pitch: plunge ? (e.tag === 'fan' ? -.147 : .165) : 0,
        color2: cool, dur: e.anim === 'fan4' ? .32 : hammer ? .262 : .219,
        inner: spin ? .32 : .438,
      });
      if (hammer && e.final) {
        _v.copy(e.origin).setY(e.origin.y - .9);
        if (spin) fx.ring(_v, .54, e.range, .43, COL.ember, .452);
        fx.dust(_v, 16, 2.2);
      } else if (e.anim === 'fan4') {
        const foot = e.origin.clone().setY(e.origin.y - .85);
        this.after(.06, () => fx.ring(foot, .6, e.range, .382, COL.cyan, .315));
      }
    });
    bus.on('playerGust', (e) => {
      fx.gust(e.origin, e.dir);
      if (e.air) {
        _v.copy(this.player.pos);
        fx.ring(_v, 0.3, 2.6, 0.4, COL.cyan, 0.4);
      } else {
        _v.copy(e.origin).setY(e.origin.y - 1).addScaledVector(e.dir, 1.5);
        fx.dust(_v, 4, 1.2);
        fx.flutter(_v, 10, COL.leaf, 7, 1.5);
      }
    });
    bus.on('playerShot', (e) => {
      const c = e.kind === 'spark' ? COL.ember : e.kind === 'hawk' ? COL.warm : COL.cyan;
      const power = e.kind === 'bolt' ? e.charge : 0.5;
      // The puff belongs at the tip of the tool. A metre-wide flash on
      // the sightline used to mask the target on the two frames after
      // release, exactly when you need to read the hit.
      if (!this.player.muzzle(muzzle)) muzzle.copy(e.origin);
      fx.parts.glow.emit({ x: muzzle.x, y: muzzle.y, z: muzzle.z, life:.077, size:.097+.123*power,
        size1:.34, r:c[0], g:c[1], b:c[2], a:.56 });
      if (e.kind === 'bolt' && e.charge > 0.9) {
        fx.ring(muzzle,.076,.57,.182,COL.cyan,.19,undefined,e.dir);
        for (let i = 0; i < 10; i++) {
          _v.set(e.dir.x + (Math.random() - 0.5) * 0.5, e.dir.y + (Math.random() - 0.5) * 0.5, e.dir.z + (Math.random() - 0.5) * 0.5);
          fx.parts.soft.emit({ x:muzzle.x, y:muzzle.y, z:muzzle.z, vx:_v.x*11, vy:_v.y*11, vz:_v.z*11, life:.38,
            size:.048, size1:.38, r:1, g:.97, b:.92, a:.28, kind:P.puff, drag:3 });
        }
      } else if (e.kind === 'spark') {
        fx.burst(muzzle, 6, COL.ember, 8, 0.04, 0.25, 6, P.streak);
      }
    });
    bus.on('playerJump', (e) => {
      const p = this.player.pos;
      if (e.air) {
        fx.ring(p, 0.25, 1.5, 0.32, COL.cyan, 0.22);
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * 6.283;
          fx.parts.glow.emit({ x: p.x + Math.cos(a) * 0.3, y: p.y, z: p.z + Math.sin(a) * 0.3, vx: Math.cos(a) * 2, vy: -4 - Math.random() * 3, vz: Math.sin(a) * 2, life: 0.3, size: 0.05, r: COL.cyan[0], g: COL.cyan[1], b: COL.cyan[2], kind: P.streak, stretch: 0.06 });
        }
      } else if (!e.board) fx.dust(p, 4, 0.8);
    });
    bus.on('playerLand', (e) => {
      const p = this.player.pos;
      if (this.player.mode === 'board') {
        // Two low fans of air peel out under the rails. A single ball of
        // dust directly in front of the lens hides the rider on landing.
        const sx = Math.cos(this.player.yaw), sz = -Math.sin(this.player.yaw);
        const power = Math.min(1, e.speed / 15);
        for (const s of [-1, 1]) {
          for (let j = 0; j < (e.hard ? 9 : 5); j++) {
            const along = Math.random() * 1.16 - .67;
            const speed = (2.7 + 4 * Math.random()) * (.59 + power * .41);
            const x = p.x + sx * s * .26 - sz * along, z = p.z + sz * s * .26 + sx * along;
            const vx = sx * s * speed, vz = sz * s * speed;
            fx.parts.soft.emit({ x, y:p.y-.23, z, vx, vy:.18+Math.random()*.31, vz,
              life:.42+Math.random()*.32, size:.11, size1:.38+power*.31,
              r:.94, g:.819, b:.722, a:.32, kind:P.puff, drag:2.5, spin:s*.86 });
            fx.parts.glow.emit({ x, y:p.y-.22, z, vx:vx*1.61, vy:.31+Math.random()*1.81, vz:vz*1.61,
              life:.25+Math.random()*.21, size:.042, size1:.009, r:.421, g:1.43, b:1.54, a:.74, kind:P.streak, gravity:6, drag:3, stretch:.051 });
          }
        }
        if (e.hard) fx.ring(_v.set(p.x, p.y-.19, p.z), .64, 2.66, .29, COL.cyan, .21);
      } else {
        fx.dust(p, e.hard ? 16 : 5, e.hard ? 2 : 1);
        if (e.hard) fx.ring(_v.set(p.x, p.y + 0.12, p.z), 0.4, 3.2, 0.4, COL.warm, 0.3);
        if (e.speed > 8) fx.flutter(p, e.hard ? 8 : 3, COL.leaf, 4, 0.8);
      }
    });
    bus.on('playerStep', (e) => {
      const p = e.pos;
      if (e.surface === 'water') {
        // Sun on droplets, backed by the water surface's foot rings.
        for (let j = 0; j < 6; j++) {
          const a = j * 1.047 + Math.random() * .39;
          const v = .5 + Math.random() * 1.3;
          fx.parts.glow.emit({ x:p.x+Math.cos(a)*.114, y:p.y+.19, z:p.z+Math.sin(a)*.114,
            vx:Math.cos(a)*v, vy:1.44+Math.random()*.853, vz:Math.sin(a)*v, life:.365, gravity:11,
            size:.041, size1:.012, r:.484, g:1.17, b:1.372, a:.69, kind:P.streak, stretch:.024 });
        }
      } else if (e.surface === 'grass') {
        if (Math.random() < 0.5) fx.flutter(p, 1, COL.leaf, 1.6, 0.3);
      } else fx.dust(p, 1, 0.55);
    });
    bus.on('playerDodge', (e) => {
      const p = this.player.pos;
      fx.dust(p, 6, 1.1);
      for (let i = 0; i < 6; i++) fx.parts.glow.emit({ x: p.x, y: p.y + 0.3 + Math.random() * 1.2, z: p.z, vx: e.dir.x * 4, vz: e.dir.z * 4, life: 0.25, size: 0.04, r: 2, g: 2, b: 1.8, a: 0.5, kind: P.streak, stretch: 0.09 });
    });
    bus.on('playerCatch', () => {
      const p = this.player.pos;
      fx.ring(p, 0.5, 5, 0.5, COL.cyan, 0.6);
      fx.ring(p, 0.3, 3, 0.35, COL.white, 0.3);
      fx.burst(p, 26, COL.cyan, 12, 0.07, 0.5, 0, P.streak);
    });
    bus.on('playerBoost', () => {
      const p = this.player;
      _d.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
      fx.ring(_v.set(p.pos.x, p.pos.y + 0.4, p.pos.z), 0.3, 2.4, 0.35, COL.cyan, 0.3, undefined, _d);
      for (let i = 0; i < 14; i++) fx.parts.glow.emit({ x: p.pos.x, y: p.pos.y + 0.2, z: p.pos.z, vx: _d.x * (8 + Math.random() * 10) + (Math.random() - 0.5) * 4, vy: (Math.random() - 0.3) * 3, vz: _d.z * (8 + Math.random() * 10) + (Math.random() - 0.5) * 4, life: 0.4, size: 0.06, r: COL.cyan[0], g: COL.cyan[1], b: COL.cyan[2], kind: P.streak, stretch: 0.05, drag: 2 });
    });
    bus.on('playerHurt', (e) => {
      const p = this.player.pos;
      if (this.player.firstPerson) {
        // through her own eyes the blow lands out in front, small: never a flash over the whole screen
        _v.set(p.x - e.dir.x * 1.7, p.y + 1.25, p.z - e.dir.z * 1.7);
        fx.spark(_v, e.dir, e.heavy ? 0.3 : 0.12, COL.blood);
        return;
      }
      _v.set(p.x, p.y + 1.1, p.z);
      fx.spark(_v, e.dir, e.heavy ? 1 : 0.5, COL.blood);
    });
    bus.on('playerMode', (e) => {
      if (e.mode === 'board') fx.ring(this.player.pos, 0.3, 1.8, 0.3, COL.cyan, 0.25);
    });

    // ── combat ──
    const reverse=(point:Vector3,dir:Vector3)=>{
      const start=point.clone(),axis=dir.clone().normalize();
      fx.ring(start,.06,1.16,.162,COL.white,.103,undefined,axis);
      fx.ring(start,.1,1.743,.319,COL.cyan,.124,undefined,axis);
      this.after(.064,()=>{
        fx.ring(start.addScaledVector(axis,.48),.18,1.23,.241,COL.warm,.084,undefined,axis);
      });
      fx.burst(start,9,COL.gold,5.7,.061,.397,4,P.star);
    };
    bus.on('puffReversed',({origin,direction})=>reverse(origin,direction));
    bus.on('enemyHit', (e) => {
      const reversed=e.tag==='fan_reversal'||e.tag==='harrow_reversal';
      if(reversed)reverse(e.pos,e.dir);
      const c: Rgb = reversed || e.tag === 'gust' ? COL.cyan : e.crit ? COL.gold : e.tag === 'maul' ? COL.ember : COL.warm;
      const power = Math.min(1.4, (e.crit ? 0.8 : 0.4) + e.shove * 0.03 + (e.killed ? 0.3 : 0));
      const reach=Math.min(1,this.rig.camera.position.distanceTo(e.pos)/15);
      const core=Math.max(.23,Math.min(1,reach+.053));
      fx.spark(e.pos, e.dir, power, c, e.killed ? .84*core : e.enemy.state==='windup' ? .76*core : core);
      if (e.fromPlayer && (e.crit || e.killed)) fx.ring(e.pos, 0.15, 0.9 + power * 0.5, 0.2, c, 0.1, undefined, e.dir);
    });
    bus.on('enemyKilled', (e) => {
      const en = e.enemy;
      // Keep the last landing and the reward visible. The seam follows
      // the fallen body even when the whole street is in flight.
      if(en.kind==='zephra'||e.knockedOff)return;
      const boss=en.rank==='boss';
      this.after(boss?1.489:.418, () => {
        if(en.state!=='dying'||en.alive)return;
        this.paper.open(en);
        _v2.copy(en.pos).setY(en.pos.y+.114);
        if(en.grounded)fx.dust(_v2,boss?9:4,.61+Math.min(1,en.radius)*.372);
        _v2.y+=.236*en.height;
        fx.burst(_v2,boss?17:6,en.flying?COL.cyanSoft:COL.gold,3.33,.038,.438,-.77,P.streak);
        if(en.rank!=='normal')
          fx.pillar(_v2.setY(en.pos.y),en.rank==='rare'?COL.gold:COL.ember,boss?5.4:3.4,14);
      });
    });
    bus.on('enemyLeftEdge', (e) => {
      const en = e.enemy;
      _v.copy(en.pos).setY(en.pos.y + en.height * 0.5);
      _d.copy(en.vel).normalize();
      fx.ring(_v, 0.4, 3, 0.4, COL.cyan, 0.4, undefined, _d);
      fx.burst(_v, 12, COL.cyan, 6, 0.06, 0.5, 0, P.streak);
    });
    bus.on('aoeTelegraph', (t) => {
      fx.telegraph(t.kind, t.pos, t.radius, t.time, { dir: t.dir, length: t.length, arcDeg: t.arcDeg });
    });
    bus.on('enemyAttack', (e) => {
      const en = e.enemy;
      if (e.phase !== 'active') return;
      _v.copy(en.pos);
      const id = e.attackId;
      if (id === 'slam' || id === 'fist' || id === 'leap') {
        _v.x += Math.sin(en.yaw) * en.radius * 1.5;
        _v.z += Math.cos(en.yaw) * en.radius * 1.5;
        fx.dust(_v, 14, 1.4 + en.radius);
        fx.ring(_v.setY(_v.y + 0.15), 0.5, 3 + en.radius * 2, 0.45, COL.ember, 0.5);
      } else if (id === 'ram') fx.dust(_v, 6, 1.3);
      else if (id === 'gust') fx.ring(_v.setY(_v.y + 0.3), 0.5, 9, 0.6, COL.cyan, 0.8);
    });
    bus.on('bossPhase', (e) => {
      if (e.phase <= 1) return;
      const en = e.enemy;
      _v.copy(en.pos).setY(en.pos.y + 0.2);
      fx.ring(_v, 1, 14, 0.9, COL.ember, 1.2);
      fx.pillar(_v, COL.ember, 10, 60);
    });

    // ── projectiles ──
    bus.on('projectileSpawned', ({ p }) => this.addProj(p));
    bus.on('projectileRemoved', ({ p }) => this.removeProj(p));
    bus.on('projectileHit', (e) => {
      const p = e.p;
      const n = e.normal;
      switch (p.kind) {
        case 'bolt':
          fx.spark(e.pos, n, 0.5 + p.charge * 0.7, p.charge > 0.9 ? COL.cyan : COL.warm);
          if (p.charge > 0.9) {
            fx.ring(e.pos, 0.3, 3.5, 0.35, COL.cyan, 0.4, undefined, n);
            fx.burst(e.pos, 14, COL.cyan, 10, 0.06, 0.45, 0, P.streak);
          }
          if (!e.enemy) fx.dust(e.pos, 3, 0.7);
          break;
        case 'spark':
          fx.spark(e.pos, n, 0.35, COL.ember);
          break;
        case 'hawk':
          fx.spark(e.pos, n, 0.8, COL.warm);
          fx.flutter(e.pos, 12, [1.0, 0.95, 0.85], 6, 0.3);
          fx.ring(e.pos, 0.3, 2.6, 0.3, COL.warm, 0.3);
          break;
        case 'enemyBomb':
          fx.parts.glow.emit({ x: e.pos.x, y: e.pos.y + 0.4, z: e.pos.z, life: 0.22, size: 1.5, size1: 5, r: 3.2, g: 1.8, b: 0.7, a: 0.9 });
          fx.burst(e.pos, 26, COL.ember, 13, 0.09, 0.6, 14, P.streak);
          fx.dust(e.pos, 16, 2.6, [0.7, 0.6, 0.58]);
          fx.ring(_v.copy(e.pos).setY(e.pos.y + 0.15), 0.5, 4.2, 0.4, COL.ember, 0.6);
          break;
        case 'enemyPuff':
          fx.burst(e.pos, 12, COL.cyan, 6, 0.08, 0.4);
          fx.dust(e.pos, 6, 1.4, COL.cloud);
          fx.ring(e.pos, 0.2, 1.8, 0.28, COL.cyan, 0.25, undefined, n);
          break;
        case 'lightning':
          fx.parts.glow.emit({ x: e.pos.x, y: e.pos.y, z: e.pos.z, life: 0.14, size: 1, size1: 3.5, r: 2.4, g: 2.8, b: 3.2, a: 0.9 });
          fx.burst(e.pos, 16, COL.cyan, 12, 0.05, 0.3, 0, P.streak);
          break;
        default:
          fx.spark(e.pos, n, 0.45, COL.ember);
      }
    });

    bus.on('rpgRestored',()=>{this.levelPhrase=undefined;this.afterTalk=false;});
  }

  // XP and health change immediately. Let a close conversation finish
  // before sounding the level chord or filling the frame with gold.
  queueLevel(phrase:()=>void){this.levelPhrase=phrase;}

  private after(t: number, fn: () => void): void {
    if (t <= 0) fn();
    else this.pending.push({ t, fn });
  }

  private addProj(p: Projectile): void {
    // The geometry itself carries Suli's cloth, including projectiles
    // still in flight after an equipment change. Pool each dye separately.
    let key = '';
    if (p.kind === 'bolt') key = 'bolt';
    if (p.kind === 'enemyBomb') key = 'bomb';
    if (p.kind === 'hawk') key = p.fx.weave === 1 ? 'hawkSilk' : p.fx.weave === 2 ? 'hawkGold' : 'hawk';
    let obj: Object3D | null = null;
    if (key) {
      obj = this.pools[key].pop() ?? null;
      if (!obj) {
        obj = key === 'bolt' ? makeBolt() : p.kind === 'hawk' ? makePaperHawk(1.5,p.fx.weave) : makeBomb();
        (obj as Mesh).frustumCulled = false;
        this.scene.add(obj);
      }
      obj.visible = true;
      obj.position.copy(p.pos);
      if (key === 'bolt') obj.scale.setScalar(1.6);
      if (key === 'bomb') obj.scale.setScalar(1.25);
    }
    this.projs.set(p.id, { p, obj, kind: key });
  }

  private removeProj(p: Projectile): void {
    const v = this.projs.get(p.id);
    if (!v) return;
    if (v.obj) {
      v.obj.visible = false;
      this.pools[v.kind].push(v.obj);
    }
    this.projs.delete(p.id);
  }

  update(dt: number, real: number, talking=false): void {
    const fx = this.fx;
    if(this.levelPhrase){
      if(talking)this.afterTalk=true;
      else if(dt>0&&(!this.afterTalk||this.rig.cine<.1)){
        this.levelPhrase();
        this.levelPhrase=undefined;
        if(this.afterTalk){
          // Conversation rewards often coincide with an incoming threat.
          fx.ring(this.player.pos,.31,3.23,.727,COL.gold,.61);
          fx.burst(this.player.pos,22,COL.gold,2.63,.051,.667,1.5);
        }else{
          fx.pillar(this.player.pos,COL.gold,7,70);
          this.after(.25,()=>fx.ring(_v.copy(this.player.pos).setY(this.player.pos.y+.2),.5,8,.8,COL.gold,.8));
        }
        this.afterTalk=false;
      }
    }
    const glow = fx.parts.glow;
    const soft = fx.parts.soft;
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const q = this.pending[i];
      q.t -= dt;
      if (q.t <= 0) {
        this.pending.splice(i, 1);
        q.fn();
      }
    }

    // projectiles
    for (const v of this.projs.values()) {
      const p = v.p;
      const o = v.obj;
      const sp = p.vel.length();
      if (o) {
        o.position.copy(p.pos);
        if (sp > 0.1) {
          _v.copy(p.pos).add(p.vel);
          if (v.kind === 'bomb') o.rotation.set(p.age * 7, p.age * 5, 0);
          else o.lookAt(_v);
        }
        if (p.kind === 'hawk') o.rotateZ(Math.sin(p.age * 18) * 0.25);
      }
      switch (p.kind) {
        case 'bolt': {
          const c = p.charge > 0.9 ? COL.cyan : COL.warm;
          glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel.x * 0.02, vy: p.vel.y * 0.02, vz: p.vel.z * 0.02, life: 0.14 + p.charge * 0.2, size: 0.05 + p.charge * 0.09, size1: 0.01, r: c[0], g: c[1], b: c[2], a: 0.8 });
          if (p.charge > 0.9) soft.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: 0.5, size: 0.12, size1: 0.5, r: 1, g: 0.98, b: 0.95, a: 0.28, kind: P.puff });
          break;
        }
        case 'hawk':
          if (p.fx.phase === 1) glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: 0.22, size: 0.09, size1: 0.01, r: COL.warm[0], g: COL.warm[1], b: COL.warm[2], a: 0.7 });
          else if (Math.random() < 0.3) glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: 0.4, size: 0.05, r: COL.gold[0], g: COL.gold[1], b: COL.gold[2], kind: P.star, spin: 3 });
          break;
        case 'spark':
          glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, life: 0.05, size: 0.07, r: 3.4, g: 2.0, b: 0.8, kind: P.streak, stretch: 0.012 });
          break;
        case 'enemyShot':
          glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: 0.06, size: 0.22, r: 3.4, g: 1.3, b: 0.4 });
          glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: 0.2, size: 0.1, size1: 0.01, r: 3, g: 1.0, b: 0.3, a: 0.7 });
          break;
        case 'enemyBomb':
          glow.emit({ x: p.pos.x, y: p.pos.y + 0.4, z: p.pos.z, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 2, life: 0.25, size: 0.06, r: 3.4, g: 2.0, b: 0.6, gravity: 6 });
          break;
        case 'enemyPuff': {
          const answer=!!p.fx.reversed;
          const c=answer?COL.gold:COL.cyan;
          // Threads wind in as the puff approaches, then unwind in gold.
          const sign=answer?-1:1;
          const a=p.age*8*sign;
          const radius=.289+.024*Math.cos(3*a);
          _d.copy(p.vel).normalize();
          _v.set(_d.z,0,-_d.x).normalize();
          _v2.crossVectors(_d,_v);
          for(let i=0;i<4;i++){
            const u=Math.cos(a+i*1.571)*radius,v=Math.sin(a+i*1.571)*radius;
            glow.emit({x:p.pos.x+_v.x*u+_v2.x*v,y:p.pos.y+_v2.y*v,z:p.pos.z+_v.z*u+_v2.z*v,
              life:.195,size:.077,size1:.019,r:c[0],g:c[1],b:c[2],a:.93,kind:P.star,spin:3.2});
          }
          glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: .073, size: .515, r:c[0],g:c[1],b:c[2],a:.98 });
          soft.emit({ x: p.pos.x + (Math.random() - 0.5) * 0.2, y: p.pos.y + (Math.random() - 0.5) * 0.2, z: p.pos.z + (Math.random() - 0.5) * 0.2, life: 0.35, size: 0.3, size1: 0.1, r: 1, g: 1, b: 1, a: 0.5, kind: P.puff, spin: 3 });
          break;
        }
        case 'lightning':
          glow.emit({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: 0.06, size: 0.5, r: 2.2, g: 2.8, b: 3.4 });
          glow.emit({ x: p.pos.x + (Math.random() - 0.5) * 0.5, y: p.pos.y + (Math.random() - 0.5) * 0.5, z: p.pos.z + (Math.random() - 0.5) * 0.5, life: 0.18, size: 0.12, size1: 0.01, r: 1.6, g: 2.4, b: 3.2, kind: P.star, spin: 9 });
          break;
      }
    }

    // travelling shockwaves and delayed strikes
    const hz = this.combat.hazards;
    for (let i = 0; i < hz.length; i++) {
      const h = hz[i];
      if (!h.alive) continue;
      if (h.kind === 'ring' || h.kind === 'gust') {
        const c = h.kind === 'gust' ? COL.cyan : COL.ember;
        const n = Math.min(14, 3 + Math.round(h.r * 0.8));
        for (let k = 0; k < n; k++) {
          const a = Math.random() * 6.283;
          const x = h.pos.x + Math.cos(a) * h.r;
          const z = h.pos.z + Math.sin(a) * h.r;
          glow.emit({ x, y: h.pos.y + 0.15 + Math.random() * 0.5, z, vx: Math.cos(a) * 3, vy: 1.5 + Math.random() * 2, vz: Math.sin(a) * 3, life: 0.28, size: 0.09, size1: 0.01, r: c[0], g: c[1], b: c[2], kind: P.streak, stretch: 0.08 });
          if (k % 3 === 0) soft.emit({ x, y: h.pos.y + 0.2, z, vx: Math.cos(a) * 1.5, vy: 1, vz: Math.sin(a) * 1.5, life: 0.5, size: 0.3, size1: 0.9, r: COL.dust[0], g: COL.dust[1], b: COL.dust[2], a: 0.4, kind: P.puff });
        }
      } else if (h.kind === 'line') {
        const sx = h.dir.z;
        const sz = -h.dir.x;
        for (let k = 0; k < 6; k++) {
          const w = (Math.random() - 0.5) * h.width;
          const x = h.pos.x + h.dir.x * h.r + sx * w;
          const z = h.pos.z + h.dir.z * h.r + sz * w;
          glow.emit({ x, y: h.pos.y + 0.2 + Math.random() * 0.8, z, vy: 3 + Math.random() * 3, life: 0.3, size: 0.1, size1: 0.01, r: COL.ember[0], g: COL.ember[1], b: COL.ember[2], kind: P.streak, stretch: 0.08 });
          if (k % 2 === 0) soft.emit({ x, y: h.pos.y + 0.2, z, vy: 1.2, life: 0.55, size: 0.35, size1: 1.1, r: COL.dust[0], g: COL.dust[1], b: COL.dust[2], a: 0.45, kind: P.puff });
        }
      } else if (h.kind === 'strike') {
        const prev = this.seenHazards.get(h.id);
        if (prev === undefined) fx.telegraph('circle', h.pos, h.r, Math.max(0.1, h.delay), { color: COL.cyan });
        else if (prev > 0 && h.delay <= 0) {
          // the bolt lands
          for (let k = 0; k < 14; k++) glow.emit({ x: h.pos.x + (Math.random() - 0.5) * 0.8, y: h.pos.y + k * 2.2, z: h.pos.z + (Math.random() - 0.5) * 0.8, life: 0.2, size: 0.9, size1: 0.2, r: 2.0, g: 2.8, b: 3.4, a: 0.9 });
          fx.ring(_v.copy(h.pos).setY(h.pos.y + 0.15), 0.4, h.r * 1.3, 0.35, COL.cyan, 0.5);
          fx.burst(h.pos, 18, COL.cyan, 12, 0.06, 0.4, 0, P.streak);
          this.rig.shake(Math.max(0, 0.5 - h.pos.distanceTo(this.player.pos) * 0.02));
        }
        this.seenHazards.set(h.id, h.delay);
      }
    }
    if (this.seenHazards.size > 64) this.seenHazards.clear();

    this.playerTrails(dt);
    this.air(real);
    this.paper.update(dt,this.rig.camera.position);
    fx.update(dt);
  }

  private playerTrails(dt: number): void {
    const p = this.player;
    const glow = this.fx.parts.glow;
    const soft = this.fx.parts.soft;
    const hs = Math.hypot(p.vel.x, p.vel.z);
    if (p.mode === 'board') {
      this.trailT += dt;
      // the board leaves a ribbon of cyan light; boosting tears it brighter
      const boost = p.boostT > 0 ? 1 : 0;
      const bx = -Math.sin(p.yaw);
      const bz = -Math.cos(p.yaw);
      const n = hs < .9 ? 0 : 1 + boost * 2 + (hs > 16 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        glow.emit({ x: p.pos.x + bx * .875 + (Math.random() - .5) * .082, y: p.pos.y - .162, z: p.pos.z + bz * .875 + (Math.random() - .5) * .082, vx: bx * 1.5, vy: -0.4, vz: bz * 1.5, life: 0.45 + boost * 0.3, size: 0.16 + boost * 0.1, size1: 0.02, r: COL.cyan[0] * 0.8, g: COL.cyan[1] * 0.8, b: COL.cyan[2] * 0.8, a: 0.6 });
      }
      if (this.trailT > .071 && hs > 7) {
        this.trailT = 0;
        const side = Math.random() < .5 ? -1 : 1;
        // Follow the slipstream to either side. A descending ribbon used
        // to hang between the rider and the lens as the board slowed down.
        const power = Math.min(1, (hs - 7) / 12);
        soft.emit({ x: p.pos.x + bx*.9 + bz*side*.241, y:p.pos.y-.217, z:p.pos.z+bz*.9-bx*side*.241,
          vx:bz*side*2.47, vy:Math.min(.12,p.vel.y*.561), vz:-bx*side*2.47,
          life:.48, size:.106, size1:.548, r:COL.cloud[0], g:COL.cloud[1], b:COL.cloud[2], a:.121*power, kind:P.puff, spin:1 });
      }
    }
    // speed and falling: the air streaks past
    const speed = Math.hypot(hs, p.vel.y);
    if ((p.mode === 'board' && hs > 15) || p.mode === 'dive' || speed > 22) {
      const k = Math.min(1, (speed - 12) / 22);
      const n = Math.round(1 + k * 3);
      _d.copy(p.vel).normalize();
      // any vector not parallel to the motion gives a ring around its axis
      _v.set(_d.z, 0.3, -_d.x).normalize();
      _v2.crossVectors(_d, _v).normalize();
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283;
        const r = 1.8 + Math.random() * 4.5;
        const ahead = 14 + Math.random() * 16;
        const x = p.pos.x + _d.x * ahead + (_v.x * Math.cos(a) + _v2.x * Math.sin(a)) * r;
        const y = p.pos.y + 1 + _d.y * ahead + (_v.y * Math.cos(a) + _v2.y * Math.sin(a)) * r;
        const z = p.pos.z + _d.z * ahead + (_v.z * Math.cos(a) + _v2.z * Math.sin(a)) * r;
        glow.emit({ x, y, z, vx: -_d.x * 6, vy: -_d.y * 6, vz: -_d.z * 6, life: 0.55, size: 0.035, r: 1.3, g: 1.5, b: 1.6, a: 0.35 + k * 0.3, kind: P.streak, stretch: 0.45, inOut: 1 });
      }
    }
  }

  /** The air is never empty: pollen, petals and threads of wind. */
  private air(dt: number): void {
    if (this.ambient <= 0) return;
    const cam = this.rig.camera.position;
    const f = this.rig.forward;
    const glow = this.fx.parts.glow;
    const soft = this.fx.parts.soft;
    this.moteT += dt * 16 * this.ambient;
    while (this.moteT >= 1) {
      this.moteT -= 1;
      const d = 3 + Math.random() * 14;
      const x = cam.x + f.x * d + (Math.random() - 0.5) * 16;
      const y = cam.y + (Math.random() - 0.4) * 7;
      const z = cam.z + f.z * d + (Math.random() - 0.5) * 16;
      if (Math.random() < 0.72) glow.emit({ x, y, z, vx: 0.9 + Math.random() * 0.6, vy: (Math.random() - 0.3) * 0.5, vz: 0.5 + Math.random() * 0.3, life: 3 + Math.random() * 2.5, size: 0.022 + Math.random() * 0.02, r: 1.9, g: 1.5, b: 0.8, a: 0.55, inOut: 1, ay: 0.05 });
      else {
        const petal = Math.random() < 0.5;
        const c = petal ? COL.petal : COL.leaf;
        soft.emit({ x, y: y + 2, z, vx: 1.8 + Math.random(), vy: -0.5 - Math.random() * 0.4, vz: 1 + Math.random() * 0.6, life: 4 + Math.random() * 2, size: 0.05 + Math.random() * 0.03, r: c[0], g: c[1], b: c[2], a: 0.95, kind: P.leaf, spin: 3 + Math.random() * 4, inOut: 1 });
      }
    }
    // threads of wind out in the open sky
    this.windT += dt * 5 * this.ambient;
    while (this.windT >= 1) {
      this.windT -= 1;
      const d = 18 + Math.random() * 50;
      const a = Math.atan2(f.x, f.z) + (Math.random() - 0.5) * 1.6;
      const x = cam.x + Math.sin(a) * d;
      const y = cam.y + (Math.random() - 0.35) * 26;
      const z = cam.z + Math.cos(a) * d;
      glow.emit({ x, y, z, vx: 15, vy: Math.sin(x * 0.1) * 1.5, vz: 8.7, life: 1.6 + Math.random(), size: 0.05 + d * 0.0016, r: 0.75, g: 1.15, b: 1.25, a: 0.35, kind: P.streak, stretch: 0.42, inOut: 1 });
    }
  }
}
