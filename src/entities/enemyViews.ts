/**
 * Draws what the combat simulation simulates: one view per live enemy.
 */
import { Group, Object3D, Vector3, type Scene } from 'three';
import { bus } from '../core/events';
import type { Enemy, EnemyKind } from '../game/contracts';
import { ZephraView } from './zephra';
import { COL, type Fx } from '../fx/fx';
import { P } from '../fx/particles';
import { clamp, damp, smoothstep } from '../util/noise';
import { attackT, Creature, Gloomwing, Goat, Golem, Rootling, Skyray, Stormcrow, Wisp } from './creatures';
import { Humanoid, type HumanLook } from './humanoid';
import { GraskAnchor } from './graskAnchor';
import { RaiderSail } from './raiderSail';
import type { Rig } from './rig';
import { disposeHeldTool } from './armament/dispose';
import { FAN_STYLES, makeBomb, makeCutlass, makeFan, makeFlintlock, makeMaul } from './weapons';

// ───────────────────────── pirates ─────────────────────────

const NOTORIOUS: Record<string,string> = {
  elite_jory: 'redJory', elite_ember: 'emberjaw', elite_pell: 'sergeantPell',
};
const LOOKS: Record<string, HumanLook> = {
  redJory: { skin:0xb67550, hair:0x5a171e, hairStyle:'tail', beard:0x972d18, hat:'bandana', hatColor:0x961822,
    top:0xf2c17e, coat:0xae2026, trim:0xffca57, pants:0x2c213f, boots:0x422126, scarf:0xfd7027, gloves:0x532630, bandolier:0x4b2734 },
  sergeantPell: { skin:0x96563f, hair:0xeee5cb, hairStyle:'bun', hat:'tricorn',hatColor:0x133242, gloves:0x422938,
    top:0xe9dfce, coat:0x13616a,trim:0xe4ab52,pants:0x241b30,boots:0x2c1f2b,bandolier:0x492d28,cape:0x163949 },
  emberjaw: { skin:0x884436, hair:0xe45624, hairStyle:'tuft', bulk:1.55, top:0x5b202d, hat:'helm', hatColor:0x342535,
    trim:0xfc9d32, pants:0x271b31, boots:0x352027, pauldron:0x472f39, belly:1.08,gloves:0x382330 },

  kiteRaider: { skin: 0xd9a07a, hair: 0x5a3040, hairStyle: 'tail', hat: 'bandana', hatColor: 0xc8443c, top: 0xeadcc0, trim: 0xc8443c, pants: 0x6a5a86, boots: 0x5e3c2c, scarf: 0xc8443c, gloves: 0x6a4634 },
  kiteRaider_rare: { skin: 0xc98a6a, hair: 0x3a2438, hairStyle: 'tail', hat: 'bandana', hatColor: 0x9a1e2e, top: 0xb0283a, trim: 0xf2d27a, pants: 0x4a3a5a, boots: 0x4a2c2c, scarf: 0xf2d27a, gloves: 0x4a2c2c },
  deckhand: { skin: 0xe0b08a, hair: 0x7a4a30, hairStyle: 'short', hat: 'bandana', hatColor: 0xe0b040, top: 0x4a7fa0, trim: 0xf2e6c8, pants: 0x7a5a48, boots: 0x5a3c2c, beard: 0x7a4a30 },
  deckhand_rare: { skin: 0xc99a7a, hair: 0x4a3030, hairStyle: 'bald', top: 0x7a3a4a, trim: 0xe0b040, pants: 0x4a4a5a, boots: 0x4a2c2c, beard: 0x4a3030, eyepatch: true, pauldron: 0x9aa0a8 },
  gunner: { skin: 0xd9a888, hair: 0x4a3a50, hairStyle: 'long', hat: 'tricorn', hatColor: 0x5a3a56, top: 0xeadcc0, trim: 0xe0b040, pants: 0x4a4a6e, boots: 0x4a2c2c, coat: 0x8a3a4a, bandolier: 0x6a4634 },
  gunner_rare: { skin: 0xd0a080, hair: 0xe8e0e8, hairStyle: 'long', hat: 'tricorn', hatColor: 0x2a3a5a, top: 0xeadcc0, trim: 0xf2d27a, pants: 0x3a3a4a, boots: 0x3a2c2c, coat: 0x2a4a6a, bandolier: 0xf2d27a, eyepatch: true },
  bombardier: { height: 0.82, skin: 0xe0b890, hair: 0xd06a30, hairStyle: 'tuft', hat: 'cap', hatColor: 0x6a4634, top: 0xd98a3a, trim: 0x6a4634, pants: 0x5a4a60, boots: 0x4a2c2c, goggles: true, bandolier: 0x4a3a40, apron: 0x7a5a48 },
  bombardier_rare: { height: 0.82, skin: 0xe0b890, hair: 0xff5a30, hairStyle: 'tuft', hat: 'cap', hatColor: 0x3a2c40, top: 0x9a2e3a, trim: 0xf2d27a, pants: 0x3a3a4a, boots: 0x3a2c2c, goggles: true, bandolier: 0xf2d27a, apron: 0x4a3a40 },
  brute: { bulk: 1.4, skin: 0xcf9a78, hair: 0x4a3030, hairStyle: 'bald', top: 0x7a5a48, trim: 0x9aa0a8, pants: 0x5a4a66, boots: 0x4a2c2c, beard: 0x4a3030, pauldron: 0x9aa0a8, belly: 1.25, gloves: 0x5a4034 },
  brute_rare: { bulk: 1.45, skin: 0xb88a70, hair: 0x4a3030, hairStyle: 'bald', hat: 'helm', hatColor: 0x8a90a0, top: 0x5a5a6a, trim: 0xe0b040, pants: 0x4a4a5a, boots: 0x3a2c2c, beard: 0xd8d0c8, pauldron: 0x8a90a0, belly: 1.2, gloves: 0x8a90a0 },
  grask: { bulk: 1.5, skin: 0xcf9a78, hair: 0xd8d0c8, hairStyle: 'bald', hat: 'tricorn', hatColor: 0x172b37, top: 0x923622, trim: 0xe0b040, pants: 0x4a3a4a, boots: 0x3a2c2c, beard: 0xe8e0d8, coat: 0x164254, pauldron: 0x735343, belly: 1.4, gloves: 0x5a4034, eyepatch: true },
  vane: { height: 1.04, skin: 0xe8c0a8, hair: 0xf2ecff, hairStyle: 'long', hat: 'tricorn', hatColor: 0x4a2850, top: 0x251630, trim: 0xf4c66d, pants: 0x3a2a4a, boots: 0x4a2838, coat: 0x9d193a, cape: 0x33204b, gloves: 0x271a33, scarf: 0x7b0d35 },
};

/** attack id → [windup action, strike action] on the humanoid rig. */
const HUMAN_ATK: Record<string, [string, string]> = {
  combo: ['slash1', 'slash1'],
  slash2: ['slash1', 'slash1'],
  bash: ['slash3', 'slash3'],
  shot: ['aim', 'shoot'],
  bomb: ['throw', 'throw'],
  slam: ['slam', 'slam'],
  swing: ['maul2', 'maul2'],
  anchor: ['throw', 'throw'],
  chain: ['whirl', 'whirl'],
  leap: ['slam', 'slam'],
  kegs: ['throw', 'throw'],
  call: ['cheer', 'cheer'],
  dash: ['slash1', 'slash1'],
  whirl: ['whirl', 'whirl'],
  hawks: ['throw', 'throw'],
  gust: ['gust', 'gust'],
  withdraw: ['cheer', 'cheer'],
  return: ['cheer', 'cheer'],
};

export interface EnemyView {
  readonly e: Enemy;
  readonly root: Object3D;
  /** Rigs whose flash/dissolve follow the enemy. */
  readonly rigs: Rig[];
  hurt: number;
  flash: number;
  update(dt: number): void;
  dispose(): void;
}

export function inboundRaider(){
  return new Humanoid({...LOOKS.kiteRaider,id:'kiteRaider'});
}

class HumanView implements EnemyView {
  readonly root = new Group();
  readonly rigs: Rig[];
  hurt = 9;
  flash = 0;
  readonly h: Humanoid;
  private kite: RaiderSail | null = null;
  private weapon: Object3D | null = null;
  private offhand: Object3D | null = null;
  private anchor?: GraskAnchor;

  constructor(readonly e: Enemy, private fx: Fx, private scene: Scene) {
    const rare = e.rank === 'rare' && LOOKS[e.kind + '_rare'];
    const id = NOTORIOUS[e.defId] ?? (rare ? e.kind + '_rare' : e.kind);
    this.h = new Humanoid({ ...LOOKS[id], id });
    this.rigs = [this.h.rig];
    this.root.add(this.h.root);
    const k = e.kind;
    if (k === 'kiteRaider' || k === 'deckhand') this.weapon = makeCutlass();
    else if (k === 'gunner') {
      const g = makeFlintlock(e.defId === 'elite_pell' ? 'pistol_sergeant' : rare ? 'pistol_deadeye' : 'pistol_spark').root;
      g.rotation.x = -Math.PI / 2;
      this.weapon = g;
    } else if (k === 'bombardier') {
      const bm = makeBomb();
      bm.scale.setScalar(0.8);
      bm.position.set(0, 0.12, 0);
      this.weapon = bm;
    } else if (k === 'brute') this.weapon = makeMaul();
    else if (k === 'grask') {
      this.anchor = new GraskAnchor(this.root,this.h,scene,fx);
      this.weapon = this.anchor.hand;
    } else if (k === 'vane') {
      this.weapon = makeFan(FAN_STYLES.fan_storm ?? FAN_STYLES.default, 0.8);
      this.offhand = makeCutlass();
      this.h.gripL.add(this.offhand);
    }
    if (this.weapon) this.h.gripR.add(this.weapon);
    if (k === 'kiteRaider') {
      this.kite = new RaiderSail(id === 'redJory' ? 0xc83319 : rare ? 0x95274a : 0xc8443c);
      this.root.add(this.kite);
    }
  }

  update(dt: number): void {
    const e = this.e;
    const a = this.h.anim;
    const sp = Math.hypot(e.vel.x, e.vel.z);
    const kite = !!e.fx.kite;
    a.speed = sp;
    a.grounded = e.grounded && e.state !== 'airborne';
    a.vy = e.vel.y;
    a.mode = kite ? 'glide' : e.state === 'dying' || e.state === 'dead' ? 'dead' : 'foot';
    a.hurt = this.hurt;
    a.guard = e.engaged ? 1 : 0;
    a.wind = 0.4 + sp * 0.08;
    a.stride = 1;
    if (this.kite) {
      if (this.weapon) this.weapon.visible = !kite;
    }
    const map = HUMAN_ATK[e.attackId];
    const k = attackT(e, 0.45, 0.66);
    if (e.attackId==='crown_gale_vane' && (e.state==='airborne'||e.state==='stagger')) {
      a.action=e.state==='airborne'?'galeThrow':'galeKneel';
      a.actionT=clamp(e.stateTime/Math.max(.02,e.stateDur),0,1);
      a.guard=0;
    } else if (k >= 0 && map) {
      const hits = e.attackId === 'combo' ? 3 : e.attackId === 'slash2' ? 2 : 1;
      if (e.state === 'windup') {
        a.action = map[0];
        a.actionT = map[0] === 'aim' ? 0.5 : k;
      } else if (e.state === 'attack' && hits > 1) {
        const u = clamp(e.stateTime / Math.max(0.05, e.stateDur), 0, 0.999) * hits;
        const i = Math.floor(u);
        a.action = i % 2 === 0 ? 'slash1' : 'slash2';
        a.actionT = i === 0 ? 0.45 + (u - i) * 0.3 : 0.3 + (u - i) * 0.45;
      } else {
        a.action = map[1];
        a.actionT = map[1] === 'shoot' ? (e.state === 'attack' ? clamp(e.stateTime * 3, 0, 1) * 0.3 : 0.3 + (k - 0.66) * 2) : k;
      }
    } else if (e.state === 'stagger') {
      a.action = 'hurt';
      a.actionT = clamp(e.stateTime * 2.5, 0, 1);
    } else {
      a.action = '';
    }
    // a marksman's sight line: beads of light march down it, and it burns bright once the aim locks (time to move)
    const aim = e.fx.aim ?? 0;
    if (aim > 0) {
      const s = this.root.scale.x;
      const ox = e.pos.x + Math.sin(e.yaw) * 0.7 * s, oy = e.pos.y + 1.25 * s, oz = e.pos.z + Math.cos(e.yaw) * 0.7 * s;
      const tx = e.fx.ax ?? ox, ty = e.fx.ay ?? oy, tz = e.fx.az ?? oz;
      const locked = aim >= 0.7;
      const g = this.fx.parts.glow;
      const c = COL.danger;
      const n = 14;
      const ph = (performance.now() * 0.003) % 1;
      for (let i = 0; i < n; i++) {
        const f = (i + ph) / n;
        g.emit({ x: ox + (tx - ox) * f, y: oy + (ty - oy) * f, z: oz + (tz - oz) * f, life: 0.05, size: locked ? 0.26 : 0.13, r: c[0], g: c[1], b: c[2], a: 0.3 + 0.7 * aim, fogless: 1 });
      }
      g.emit({ x: ox, y: oy, z: oz, life: 0.06, size: 0.3 + 0.7 * aim, r: c[0], g: c[1], b: c[2], a: 0.9, kind: P.star, fogless: 1 });
    }
    if (e.kind === 'vane') {
      // dashes leave an after-image of wind
      if (e.fx.dash) {
        const g = this.fx.parts.glow;
        for (let i = 0; i < 3; i++) g.emit({ x: e.pos.x + (Math.random() - 0.5) * 0.6, y: e.pos.y + 0.3 + Math.random() * 1.4, z: e.pos.z + (Math.random() - 0.5) * 0.6, vx: -e.vel.x * 0.2, vz: -e.vel.z * 0.2, life: 0.3, size: 0.07, r: COL.cyan[0], g: COL.cyan[1], b: COL.cyan[2], kind: P.streak, stretch: 0.06 });
      }
      this.root.visible = !e.fx.untargetable || e.state === 'special';
    }
    // Held objects use their own materials. Fold them into the hand
    // during the same beat so an empty sword never hangs over a drop.
    if(e.state==='dying') {
      const k=1-smoothstep(.57,.861,e.stateTime/Math.max(.1,e.stateDur));
      this.h.gripR.scale.setScalar(k);
      this.h.gripL.scale.setScalar(k);
    }
    this.h.update(dt);
    this.kite?.fly(this.h,dt,e.yaw,e.stateTime,e.stateDur,kite);
    this.anchor?.update(e,dt);
  }

  dispose(): void {
    this.h.rig.dispose();
    if (this.anchor) this.anchor.dispose();
    else disposeHeldTool(this.weapon);
    disposeHeldTool(this.offhand);
  }
}

// ───────────────────────── beasts ─────────────────────────

class CreatureView implements EnemyView {
  readonly root = new Group();
  readonly rigs: Rig[];
  hurt = 9;
  flash = 0;
  constructor(readonly e: Enemy, private c: Creature) {
    this.rigs = [c.rig];
    this.root.add(c.root);
  }
  setDetail(d:number):void {this.c.setDetail(d);}
  strike(dir:Vector3,power:number){this.c.hit.take(this.e,dir,power)}
  get modelHeight(): number {
    return this.c.modelHeight;
  }
  update(dt: number): void {
    this.c.hurt = Math.max(0,this.hurt-dt);
    this.c.update(this.e, dt);
  }
  dispose(): void {
    this.c.dispose();
  }
}

// ───────────────────────── manager ─────────────────────────

const MODEL_H: Partial<Record<EnemyKind, number>> = { kiteRaider: 1.8, deckhand: 1.8, gunner: 1.8, bombardier: 1.4, brute: 1.8, grask: 1.8, vane: 1.9 };

function makeView(e: Enemy, fx: Fx, scene: Scene): EnemyView {
  const rare = e.rank === 'rare';
  switch (e.kind) {
    case 'goat':
      return new CreatureView(e, new Goat(rare,e.rank==='elite'));
    case 'wisp':
      return new CreatureView(e, new Wisp(rare,e.rank==='elite'));
    case 'skyray':
      return new CreatureView(e, new Skyray(rare,e.rank==='elite'));
    case 'gloomwing':
      return new CreatureView(e, new Gloomwing(rare,e.rank==='elite'));
    case 'rootling':
      return new CreatureView(e, new Rootling(rare));
    case 'sentinel':
      return new CreatureView(e, new Golem(e.defId==='elite_echo'?'echo':e.defId==='elite_tollkeeper'?'toll':rare?'runed':'sentinel'));
    case 'keelwarden':
      return new CreatureView(e, new Golem('warden'));
    case 'stormcrow':
      return new CreatureView(e, new Stormcrow(rare,e.defId));
    case 'zephra':
      return new ZephraView(e, fx);
    default:
      return new HumanView(e, fx, scene);
  }
}

const _p = new Vector3();

export class EnemyViews {
  readonly views = new Map<number, EnemyView>();
  constructor(private scene: Scene, private fx: Fx) {
    bus.on('enemySpawned', ({ enemy }) => this.add(enemy));
    bus.on('enemyRemoved', ({ enemy }) => this.remove(enemy));
    bus.on('enemyHit', ({ enemy, fromPlayer, dir, shove, crit, killed }) => {
      const v = this.views.get(enemy.id);
      if (!v) return;
      v.hurt = 0;
      if(v instanceof CreatureView)v.strike(dir,(fromPlayer?.58:.364)+shove*.027+(crit?.24:0)+(killed?.18:0));
      v.flash = fromPlayer ? 1 : 0.5;
    });
  }

  add(e: Enemy): EnemyView {
    let v = this.views.get(e.id);
    if (v) return v;
    v = makeView(e, this.fx, this.scene);
    for(const r of v.rigs)r.material.uniforms.uActorHeight.value=v instanceof CreatureView?v.modelHeight:1.79;
    this.views.set(e.id, v);
    this.scene.add(v.root);
    if (e.rank === 'elite') for (const r of v.rigs) r.setTint(1.12, 0.96, 0.9);
    this.place(v, 0);
    return v;
  }

  remove(e: Enemy): void {
    const v = this.views.get(e.id);
    if (!v) return;
    this.scene.remove(v.root);
    v.dispose();
    this.views.delete(e.id);
  }

  private place(v: EnemyView, dt: number): void {
    const e = v.e;
    if (v instanceof ZephraView) return;
    const natural = v instanceof CreatureView ? v.modelHeight : (MODEL_H[e.kind] ?? 1.8);
    const s = e.height / natural;
    v.root.position.copy(e.pos);
    v.root.rotation.y = dt > 0 ? v.root.rotation.y + shortest(v.root.rotation.y, e.yaw) * Math.min(1, dt * 18) : e.yaw;
    v.root.scale.setScalar(s);
  }

  update(dt: number, camPos: Vector3, real = dt): void {
    const fx = this.fx;
    for (const v of this.views.values()) {
      const e = v.e;
      v.hurt += dt;
      v.flash = Math.max(0, v.flash - real * 7);
      // far-off enemies are not worth animating
      const far = e.pos.distanceToSquared(camPos) > 150 * 150 && e.kind !== 'zephra';
      v.root.visible = !far;
      if (far) continue;
      if (v instanceof CreatureView) v.setDetail(e.pos.distanceTo(camPos) / Math.max(1,e.scale));
      if (v instanceof HumanView) v.h.setDetail(e.pos.distanceToSquared(camPos) < 14 * 14);
      this.place(v, dt);
      v.update(dt);
      // the tell: a body winding up pulses hot
      let tell = 0;
      if (e.state === 'windup' && e.stateDur > 0) {
        const k = clamp(e.stateTime / e.stateDur, 0, 1);
        tell = k * k * (0.28 + 0.14 * Math.sin(e.stateTime * 22));
      }
      let dis = 0;
      // Let the feet or wing touch down before opening the seam.
      // On a boss, keep the full weight of the kneel for the longer fall.
      if (e.state === 'dying') {
        const t=e.stateTime/Math.max(.1,e.stateDur||.9);
        dis=smoothstep(e.rank==='boss'?.54:.408,.993,t);
      }
      else if (e.state === 'spawn' && e.attackId!=='burst' && !e.fx.kite && !e.fx.buried) dis = 1 - clamp(e.stateTime / 0.5, 0, 1);
      for (const r of v.rigs) {
        // A hit in the middle of a tell may brighten the rim, but
        // the enemy keeps the colour of the swing throughout.
        const impact=v.flash*v.flash;
        if(e.state==='windup') {
          r.setFlashColor(2.2,.5,.2);
          r.flash=tell+.18*impact;
        }else{
          r.setFlashColor(1.32,1.057,.64);
          r.flash=impact*(e.rank==='boss'?.37:.52);
        }
        r.dissolve = dis;
      }
      // rares glitter, elites smoulder
      if (e.rank === 'rare' && Math.random() < dt * 5) {
        _p.set(e.pos.x + (Math.random() - 0.5) * e.radius * 2, e.pos.y + Math.random() * e.height, e.pos.z + (Math.random() - 0.5) * e.radius * 2);
        fx.parts.glow.emit({ x: _p.x, y: _p.y, z: _p.z, vy: 0.5, life: 0.7, size: 0.1, size1: 0.02, r: COL.gold[0], g: COL.gold[1], b: COL.gold[2], kind: P.star, spin: 3, inOut: 1 });
      } else if ((e.rank === 'elite' || e.rank === 'boss') && e.kind !== 'zephra' && Math.random() < dt * 9) {
        _p.set(e.pos.x + (Math.random() - 0.5) * e.radius * 2.4, e.pos.y + Math.random() * e.height * 0.6, e.pos.z + (Math.random() - 0.5) * e.radius * 2.4);
        fx.parts.glow.emit({ x: _p.x, y: _p.y, z: _p.z, vy: 1.6 + Math.random(), life: 0.9, size: 0.07, size1: 0.01, r: COL.ember[0], g: COL.ember[1], b: COL.ember[2], inOut: 1 });
      }
    }
  }
}

function shortest(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
