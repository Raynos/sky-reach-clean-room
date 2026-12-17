/**
 * createCombat: spawn groups (activation / despawn / respawn), the fixed-step
 * update loop, player melee & shots, and spatial queries. See types.ts for
 * the Combat interface and events.ts for emitted events.
 */
import { Vector3 } from 'three';
import { bus } from '../../core/events';
import type {
  Enemy,
  MeleeSweep,
  Platform,
  PlayerCombatStats,
  PlayerPort,
  PlayerShot,
  SpawnGroup,
  WorldQuery,
} from '../contracts';
import { getEnemyDef } from '../data/enemies';
import { think } from './ai';
import { beginWindup } from './attacks';
import { CROWN_COUNTER, startCrownCounter } from './crownCounter';
import { DangerReader } from './dangers';
import { clamp, GRAVITY } from './math';
import { integrate } from './physics';
import { ProjectileSystem } from './projectiles';
import { Sim } from './sim';
import type { ArenaAction, Combat, GroupRt, Slot } from './types';
import type { Mob } from './types';

export const ACTIVATE_DIST = 110;
export const DESPAWN_DIST = 150;
export const RESPAWN_CLEAR = 25;
/** Overdue this long (s), a slot respawns even with the player inside RESPAWN_CLEAR, unless she is within RESPAWN_NEAR of it. */
export const RESPAWN_PATIENCE = 20;
export const RESPAWN_NEAR = 8;
/** A held member (SpawnGroup.hold) that has not been fighting the player for this long (s) is brought to her... */
export const STRAGGLER_AFTER = 9;
/** Getting this much (m) nearer her restarts that count: it is on its way. */
export const STRAGGLER_GAIN = 2;
/** ...onto ground at her level (within RECALL_LEVEL m) this far from her (m); nearer only when nothing that far has ground. */
export const RECALL_MIN = 8;
export const RECALL_MAX = 12;
export const RECALL_LEVEL = 3;
const RECALL_RINGS: readonly (readonly [number, number])[] = [[RECALL_MIN, RECALL_MAX], [5, RECALL_MIN], [3.5, 5]];
const MAX_STEP = 1 / 30;

const tmpP = new Vector3();
const tmpW = new Vector3();
const tmpR = new Vector3();
const tmpE = new Vector3();

export interface CombatDeps {
  world: WorldQuery;
  player: PlayerPort;
  stats: () => PlayerCombatStats;
  rng?: () => number;
}

export function createCombat(deps: CombatDeps): Combat {
  const rng = deps.rng ?? Math.random;
  const sim = new Sim(deps.world, deps.player, deps.stats, rng);
  const proj = new ProjectileSystem(sim);
  const dangers = new DangerReader(sim);
  sim.proj = proj;
  const groups = new Map<string, GroupRt>();
  const groupList: GroupRt[] = [];

  // ───────────────────────── groups ─────────────────────────

  function addSpawnGroup(g: SpawnGroup): void {
    if (groups.has(g.id)) removeSpawnGroup(g.id);
    const slots: Slot[] = [];
    for (let i = 0; i < g.count; i++) {
      slots.push({ mob: null, respawnAt: 0, killed: false, spawnPos: new Vector3(), hasPos: false });
    }
    const rt: GroupRt = { g, home: g.center.clone(), awake: false, dormant: !!g.dormant, forced: false, slots };
    groups.set(g.id, rt);
    groupList.push(rt);
  }

  function despawnGroupMobs(rt: GroupRt, includeAdds: boolean): void {
    const prefix = `${rt.g.id}:`;
    const belongs = (m: Mob) => m.group === rt || (includeAdds && m.spawnId.startsWith(prefix));
    sim.clearThreatEffects(belongs);
    for (const m of sim.mobs) {
      if (belongs(m)) sim.despawn(m);
    }
    for (const s of rt.slots) s.mob = null;
  }

  function removeSpawnGroup(id: string): void {
    const rt = groups.get(id);
    if (!rt) return;
    despawnGroupMobs(rt, true);
    for (const m of sim.mobs) if (m.group === rt) m.group = null;
    groups.delete(id);
    const i = groupList.indexOf(rt);
    if (i >= 0) groupList.splice(i, 1);
  }

  /** Spawn offset (relative to the group home) with ground under it. */
  function pickSpawnOffset(rt: GroupRt, out: Vector3): void {
    const g = rt.g;
    const flying = getEnemyDef(g.defId).flying;
    for (let tries = 0; tries < 8; tries++) {
      const a = rng() * Math.PI * 2;
      // a boss waits at the heart of its arena; everything else scatters round its home
      const r = getEnemyDef(g.defId).rank === 'boss' ? 0 : Math.sqrt(rng()) * g.radius * 0.7;
      out.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      if (flying || g.count === 1) return;
      const gy = sim.world.groundY(rt.home.x + out.x, rt.home.z + out.z, rt.home.y + 4, 12);
      if (gy !== null) {
        out.y = gy - rt.home.y;
        return;
      }
    }
    out.set(0, 0, 0);
  }

  function spawnSlot(rt: GroupRt, i: number, glide: boolean): Mob {
    const g = rt.g;
    const s = rt.slots[i];
    if (!s.hasPos) {
      pickSpawnOffset(rt, s.spawnPos);
      s.hasPos = true;
    }
    tmpP.copy(rt.home).add(s.spawnPos);
    const base = getEnemyDef(g.defId);
    const defId = base.rareId && rng() < (g.rareChance ?? 0.08) ? base.rareId : g.defId;
    let glideFrom: Vector3 | null = null;
    if (glide && base.kind === 'kiteRaider') {
      glideFrom = new Vector3();
      if (g.arriveFrom) {
        glideFrom.copy(tmpP).add(g.arriveFrom);
      } else {
        sim.world.windAt(tmpP, tmpW);
        let wx = tmpW.x, wz = tmpW.z;
        let wl = Math.hypot(wx, wz);
        if (wl < 0.5) {
          const a = rng() * Math.PI * 2;
          wx = Math.cos(a);
          wz = Math.sin(a);
          wl = 1;
        }
        glideFrom.set(tmpP.x - (wx / wl) * 40, tmpP.y + 14, tmpP.z - (wz / wl) * 40);
      }
      // stagger arrivals a little
      glideFrom.x += (rng() - 0.5) * 6;
      glideFrom.z += (rng() - 0.5) * 6;
      if(g.inbound?.[i])glideFrom.copy(g.inbound[i]);
    }
    const m = sim.spawnMob(defId, tmpP, g.level, { group: rt, slot: i, engaged: rt.forced, glideFrom });
    s.mob = m;
    s.killed = false;
    s.respawnAt = 0;
    return m;
  }

  function wake(rt: GroupRt): void {
    rt.awake = true;
    for (let i = 0; i < rt.slots.length; i++) {
      const s = rt.slots[i];
      if (s.mob) continue;
      if (s.killed && sim.time < s.respawnAt) continue;
      spawnSlot(rt, i, false);
    }
  }

  function sleep(rt: GroupRt): void {
    rt.awake = false;
    for (const s of rt.slots) {
      if (s.mob) {
        sim.despawn(s.mob);
        s.mob = null;
      }
    }
  }

  function activateGroup(id: string): void {
    const rt = groups.get(id);
    if (!rt) return;
    rt.forced = true;
    rt.dormant = false;
    rt.awake = true;
    for (let i = 0; i < rt.slots.length; i++) {
      const s = rt.slots[i];
      if (s.mob && !s.mob.removed) {
        if (s.mob.alive) sim.engage(s.mob);
        continue;
      }
      spawnSlot(rt, i, true);
    }
  }

  function resetGroup(id: string): void {
    const rt = groups.get(id);
    if (!rt) return;
    despawnGroupMobs(rt, true);
    for (const s of rt.slots) {
      s.mob = null;
      s.killed = false;
      s.respawnAt = 0;
      s.hasPos = false;
    }
    rt.home.copy(rt.g.center);
    rt.awake = false;
    rt.forced = false;
    rt.dormant = !!rt.g.dormant;
  }

  function groupAlive(id: string): number {
    let n = 0;
    for (const m of sim.mobs) if (m.alive && !m.removed && m.spawnId === id) n++;
    return n;
  }

  function updateGroups(): void {
    const pp = sim.player.pos;
    for (const rt of groupList) {
      const plat = rt.g.platform;
      if (plat) plat.carry(rt.home);
      if (rt.dormant && !rt.forced) continue;
      const d = pp.distanceTo(rt.home);
      if (!rt.awake) {
        if (d < ACTIVATE_DIST) wake(rt);
        continue;
      }
      if (!rt.forced && d > DESPAWN_DIST) {
        sleep(rt);
        continue;
      }
      if (rt.forced && (rt.g.hold ?? 0) > 0) holdGroup(rt);
      for (let i = 0; i < rt.slots.length; i++) {
        const s = rt.slots[i];
        if (s.mob || !s.killed || sim.time < s.respawnAt) continue;
        tmpP.copy(rt.home).add(s.spawnPos);
        // never in the player's face; but a hunter waiting on the spot is not made to walk away for ever:
        // well overdue, it comes back as long as she is not standing right on it
        const pd = tmpP.distanceTo(pp);
        if (pd <= RESPAWN_CLEAR && (pd < RESPAWN_NEAR || sim.time - s.respawnAt < RESPAWN_PATIENCE)) continue;
        spawnSlot(rt, i, true);
      }
    }
  }

  // ───────────────────────── held groups: stragglers ─────────────────────────

  /** Doing its part: arriving, attacking, being knocked about, or engaged close to her at her level. */
  function fighting(m: Mob): boolean {
    switch (m.state) {
      case 'spawn':
      case 'windup':
      case 'attack':
      case 'recover':
      case 'stagger':
      case 'airborne':
        return true;
      default:
        break;
    }
    if (!m.engaged) return false;
    const p = sim.player.pos;
    const h = Math.hypot(m.pos.x - p.x, m.pos.z - p.z);
    const dy = m.pos.y - p.y;
    const def = m.def;
    if (m.flying) return h <= Math.max(8, def.keepMax + 4) && dy > -3 && dy < def.hover + 6;
    return h <= Math.max(8, def.keepMax + 3) && Math.abs(dy) <= 2.5;
  }

  /**
   * A member that has spent STRAGGLER_AFTER seconds neither fighting her nor getting
   * STRAGGLER_GAIN m nearer her while she is inside the hold (stranded on a ledge, a ramp or a deck above or below her, walled
   * off, or simply not engaged) is brought to her: a kite raider takes to his kite and
   * glides down beside her, anything else reappears there.
   */
  function holdGroup(rt: GroupRt): void {
    const pp = sim.player.pos;
    for (const s of rt.slots) {
      const m = s.mob;
      if (!m || m.removed || !m.alive) continue;
      const d = m.pos.distanceTo(pp);
      // fighting, or still making its way to her (a long run in is not being stuck)
      if (!sim.held(m) || fighting(m) || d < m.closeD - STRAGGLER_GAIN) {
        m.closeAt = sim.time;
        m.closeD = d;
        continue;
      }
      if (sim.time - m.closeAt < STRAGGLER_AFTER) continue;
      // no footing near her this time: look again in a second
      m.closeAt = recall(rt, m) ? sim.time : sim.time - STRAGGLER_AFTER + 1;
    }
  }

  /** Ground at her level RECALL_MIN-RECALL_MAX m from her, on the mob's side first, with footing round it and a clear view of her. */
  function recallPoint(m: Mob, out: Vector3): boolean {
    const p = sim.player.pos;
    const w = sim.world;
    const a0 = Math.atan2(m.pos.z - p.z, m.pos.x - p.x);
    const top = p.y + RECALL_LEVEL, drop = RECALL_LEVEL * 2;
    tmpE.set(p.x, p.y + 1.2, p.z);
    for (const [r0, r1] of RECALL_RINGS) {
      for (let k = 0; k < 12; k++) {
        const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 6);
        const r = r0 + rng() * (r1 - r0);
        const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        const g = w.groundY(x, z, top, drop);
        if (g === null) continue;
        let footing = true;
        for (let j = 0; j < 4 && footing; j++) {
          const b = (j * Math.PI) / 2;
          if (w.groundY(x + Math.cos(b), z + Math.sin(b), top, drop) === null) footing = false;
        }
        if (!footing) continue;
        tmpR.set(x, g + 1.2, z);
        if (!w.lineOfSight(tmpR, tmpE)) continue;
        out.set(x, g, z);
        return true;
      }
    }
    return false;
  }

  function recall(rt: GroupRt, m: Mob): boolean {
    const plat = sim.player.platform;
    // a group riding a deck waits until she stands on one, or he lands where the deck was
    if (rt.g.platform && !plat) return false;
    if (!recallPoint(m, tmpP)) return false;
    m.atk = null;
    m.committed = false;
    m.kinematic = false;
    m.tumble = false;
    m.edgeBlocked = false;
    m.edgeFlag = false;
    m.kv.set(0, 0, 0);
    m.vel.set(0, 0, 0);
    m.mv.set(0, 0, 0);
    m.engaged = true;
    m.platform = plat;
    m.home.copy(tmpP);
    if (m.kind === 'kiteRaider') {
      // up off his perch on his kite, and down beside her (the arrival glide, from where he stands)
      m.aux.copy(m.pos);
      m.aux2.copy(m.pos).add(tmpP).multiplyScalar(0.5);
      m.aux2.y = Math.max(m.pos.y, tmpP.y) + 6;
      m.kinematic = true;
      m.grounded = false;
      m.fx.kite = 1;
      sim.setState(m, 'spawn', clamp(m.pos.distanceTo(tmpP) / 11, 1.5, 5), 'glide');
    } else {
      m.pos.copy(tmpP);
      if (m.flying) {
        m.pos.y += Math.max(2, m.def.hover * 0.6);
        m.home.y = m.pos.y;
        m.grounded = false;
      } else {
        m.grounded = true;
      }
      sim.setState(m, 'spawn', 0.5);
    }
    return true;
  }

  // ───────────────────────── loop ─────────────────────────

  function separation(): void {
    const mobs = sim.mobs;
    const n = mobs.length;
    const p = sim.player;
    for (let i = 0; i < n; i++) mobs[i].sep.set(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const a = mobs[i];
      if (a.removed || !a.alive || a.kinematic || a.state === 'airborne' || a.buried) continue;
      for (let j = i + 1; j < n; j++) {
        const b = mobs[j];
        if (b.removed || !b.alive || b.kinematic || b.state === 'airborne' || b.buried) continue;
        const dy = Math.abs(b.pos.y - a.pos.y);
        if (dy > Math.max(a.height, b.height)) continue;
        let dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
        const rr = a.radius + b.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 >= rr * rr) continue;
        let d = Math.sqrt(d2);
        if (d < 1e-4) {
          dx = Math.cos(a.id);
          dz = Math.sin(a.id);
          d = 1;
        }
        const push = (rr - Math.min(d, rr)) * 4;
        const nx = dx / d, nz = dz / d;
        const wa = b.def.mass / (a.def.mass + b.def.mass);
        a.sep.x -= nx * push * wa;
        a.sep.z -= nz * push * wa;
        b.sep.x += nx * push * (1 - wa);
        b.sep.z += nz * push * (1 - wa);
      }
      if (a.boss) {
        // a boss does not give way, and nobody stands inside one: the hero is shouldered out of its body
        const bx = p.pos.x - a.pos.x, bz = p.pos.z - a.pos.z;
        const br = a.radius * 0.8 + p.radius;
        const b2 = bx * bx + bz * bz;
        if (b2 < br * br && p.pos.y - a.pos.y < a.height && a.pos.y - p.pos.y < 2) {
          const bd = Math.sqrt(b2);
          const nx = bd > 1e-3 ? bx / bd : Math.sin(a.yaw), nz = bd > 1e-3 ? bz / bd : Math.cos(a.yaw);
          const want = Math.min(9, (br - bd) * 12);
          const cur = p.vel.x * nx + p.vel.z * nz;
          if (cur < want) {
            p.vel.x += nx * (want - cur);
            p.vel.z += nz * (want - cur);
          }
        }
        continue;
      }
      if (a.committed) continue;
      const dx = a.pos.x - p.pos.x, dz = a.pos.z - p.pos.z;
      const rr = a.radius + p.radius;
      const d2 = dx * dx + dz * dz;
      if (d2 < rr * rr && d2 > 1e-8 && Math.abs(a.pos.y - p.pos.y) < a.height + 0.5) {
        const d = Math.sqrt(d2);
        const push = (rr - d) * 5;
        a.sep.x += (dx / d) * push;
        a.sep.z += (dz / d) * push;
      }
    }
  }

  function compact(): void {
    const mobs = sim.mobs;
    let w = 0;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (!m.removed) {
        mobs[w++] = m;
        continue;
      }
      m.state = 'dead';
      const g = m.group;
      if (g && m.slot >= 0 && g.slots[m.slot] && g.slots[m.slot].mob === m) g.slots[m.slot].mob = null;
      bus.emit('enemyRemoved', { enemy: m });
    }
    mobs.length = w;
  }

  function step(dt: number): void {
    sim.time += dt;
    sim.stats = deps.stats();
    updateGroups();
    separation();
    const mobs = sim.mobs;
    const n = mobs.length;
    for (let i = 0; i < n; i++) {
      const m = mobs[i];
      if (m.removed) continue;
      m.stateTime += dt;
      if (m.platform && !m.kinematic) {
        m.yaw += m.platform.carry(m.pos);
        m.platform.carry(m.home);
      } else if (m.platform && m.state === 'spawn' && m.attackId === 'glide') {
        // a raider swooping onto a moving deck: the whole glide path rides with the ship,
        // or he lands where the ship was and drops into the clouds
        m.platform.carry(m.home);
        m.platform.carry(m.aux);
        m.platform.carry(m.aux2);
      }
      think(sim, m, dt);
      integrate(sim, m, dt);
      if (m.state === 'dying' && m.stateTime >= m.stateDur) sim.despawn(m);
    }
    for (let m = sim.nextAttacker(); m; m = sim.nextAttacker()) {
      const attack = m.readyAttack!;
      sim.requestAttack(m, null);
      beginWindup(sim, m, attack);
    }
    proj.update(dt);
    sim.updateHazards(dt);
    compact();
  }

  function update(dt: number): void {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    const steps = Math.ceil(dt / MAX_STEP - 1e-6);
    const h = dt / steps;
    for (let i = 0; i < steps; i++) step(h);
  }

  // ───────────────────────── player actions ─────────────────────────

  function playerMelee(sweep: MeleeSweep, phase?: 'followThrough'): number {
    if (phase && (sweep.tag !== 'fan' || !sim.mobs.some(m => m.attackId === 'ram' && m.state === 'attack'))) return 0;
    const st = (sim.stats = deps.stats());
    const o = sweep.origin;
    let fx = sweep.dir.x, fz = sweep.dir.z;
    const fl = Math.hypot(fx, fz) || 1;
    fx /= fl;
    fz /= fl;
    const half = (sweep.arcDeg * Math.PI) / 360;
    let count = 0;
    if (!phase && (sweep.tag === 'fan' || sweep.isGust)) count += proj.reversePuffs(sweep);
    // snapshot the length: adds summoned by a boss mid-swing must not be hit by it
    const mobs = sim.mobs;
    const n = mobs.length;
    for (let i = 0; i < n; i++) {
      const m = mobs[i];
      if (!sim.targetable(m) || m.kind === 'zephra') continue;
      const cx = m.pos.x - o.x, cz = m.pos.z - o.z;
      const d = Math.hypot(cx, cz);
      const lateTell = m.state === 'windup' && m.stateTime >= m.stateDur * 0.5;
      const reversingRam = sweep.tag === 'fan' && m.kind === 'goat' && m.attackId === 'ram' &&
        (lateTell || (m.state === 'attack' && m.hitMask === 0));
      if (phase && (!reversingRam || m.state !== 'attack')) continue;
      const reversingGale = sweep.tag === 'fan' && m.kind === 'vane' && m.attackId === 'gale_sweep' && lateTell;
      if (d - m.radius > (reversingRam || reversingGale ? Math.max(4.5, sweep.range) : sweep.range)) continue;
      if (m.pos.y > o.y + sweep.height || m.pos.y + m.height < o.y - sweep.height) continue;
      if (sweep.arcDeg < 360 && d > 1e-3) {
        const c = Math.max(-1, Math.min(1, (cx * fx + cz * fz) / d));
        if (Math.acos(c) > half + Math.atan2(m.radius, d)) continue;
      }
      let nx = d > 1e-3 ? cx / d : fx, nz = d > 1e-3 ? cz / d : fz;
      if (reversingRam) {
        const side = fx * nz - fz * nx >= 0 ? 1 : -1;
        [nx, nz] = [nx * 0.6 + nz * 0.8 * side, nz * 0.6 - nx * 0.8 * side];
        m.mv.set(0, 0, 0);
        m.yaw = Math.atan2(nx, nz);
      } else if (sweep.isGust) {
        nx = nx * 0.4 + fx * 0.6;
        nz = nz * 0.4 + fz * 0.6;
        const l = Math.hypot(nx, nz) || 1;
        nx /= l;
        nz /= l;
      }
      const eliteRam = reversingRam && m.defId === 'elite_butterhorn';
      if (eliteRam) m.ramRedirectUntil = sim.time + 0.8;
      const hs = sim.playerHitSpec(m, sweep.power, st.meleePower);
      hs.dx = nx;
      hs.dz = nz;
      hs.knock = (reversingRam ? Math.max(sweep.knock, 8) : sweep.knock) * st.knockPower;
      if (eliteRam) hs.knock = Math.max(hs.knock, m.def.mass * 15);
      hs.lift = reversingRam ? 0 : sweep.lift;
      hs.stagger = reversingRam ? Math.max(sweep.stagger, 0.9) : sweep.stagger;
      hs.big = !!sweep.isGust;
      hs.tag = reversingRam ? 'fan_reversal' : reversingGale ? 'harrow_reversal' : sweep.tag;
      if (reversingGale) hs.amount *= 1.65;
      hs.poise = sweep.isGust ? 1 : sweep.power >= 1.4 || sweep.tag === 'maul' || sweep.tag === 'plunge' ? 1 : 0.25;
      hs.px = m.pos.x - nx * m.radius;
      hs.py = m.pos.y + m.height * 0.5;
      hs.pz = m.pos.z - nz * m.radius;
      const killed = sim.damageEnemy(m, hs);
      if (reversingGale && !killed) sim.arenaOpening(m, 'harrow_reversal', 3.8);
      if (reversingRam && (m.spawnId === 'westgate_road' || m.spawnId === 'westgate_duel')) {
        if (!killed) sim.restOpeningRam(m);
        bus.emit('questFlag', { flag: 'starter_ram_reversal' });
      }
      count++;
    }
    return count;
  }

  function playerShoot(shot: PlayerShot) {
    sim.stats = deps.stats();
    sim.lastCombatAt = Math.max(sim.lastCombatAt, sim.time - 4);
    return proj.playerShoot(shot);
  }

  function inCombat(): boolean {
    if (sim.time - sim.lastCombatAt < 5) return true;
    const p = sim.player.pos;
    for (const m of sim.mobs) {
      if (m.alive && m.engaged && m.pos.distanceToSquared(p) < 40 * 40) return true;
    }
    return false;
  }

  function arenaActor(action: ArenaAction, point: Vector3): Mob | undefined {
    return sim.mobs.find((m) => {
      if (!m.boss || !m.alive || !m.engaged || m.untargetable || !m.grounded) return false;
      if (action === 'rootvault_turn_wind') return m.kind === 'keelwarden' && (m.state === 'windup' || m.state === 'attack');
      if (action === 'gull_louvers') return m.kind === 'grask' && m.attackId === action && m.aux2.distanceToSquared(point) < 1;
      return m.kind === 'vane' && m.boss.phase === 3 && !m.fx.galeTurned && m.attackId === 'gale_sweep' &&
        (m.state === 'windup' || m.state === 'attack');
    });
  }

  function useArenaAction(action: ArenaAction, point: Vector3): boolean {
    const m = arenaActor(action, point);
    if (!m) return false;
    if (action === CROWN_COUNTER) startCrownCounter(sim, m, point);
    else if (action !== 'gull_louvers') {
      sim.arenaOpening(m, action, 4);
      bus.emit('arenaMechanismOpened', { action, enemy: m, point: point.clone() });
    }
    return true;
  }

  /** Two passes of the same gust. The rider turns it into the battery,
   * then tows the flight across the bell. The warden still has to be
   * beaten. Clear shots already on the way before handing back control. */
  function galeSignal(point: Vector3, stage: 'vane' | 'wing'): number {
    const turn = stage === 'vane';
    const support = turn ? 'shrine_gale_guns' : 'shrine_gale_flock';
    let hit = 0;
    for (const m of sim.mobs) {
      const warden = m.spawnId === 'shrine_gale_warden';
      if (!warden && m.spawnId !== support) continue;
      sim.clearThreats(m);
      if (!m.alive || m.removed || m.pos.distanceToSquared(point) > 61 ** 2) continue;
      if (!sim.targetable(m)) continue;
      const hs = sim.playerHitSpec(m, 0, 0);
      hs.amount = warden ? (turn ? 0 : Math.min(m.hp - 1, .23 * m.maxHp)) : m.hp;
      hs.crit = false;
      hs.dx = turn ? .863 : -.543;
      hs.dz = turn ? -.505 : -.84;
      hs.knock = warden ? .5 : 5.1;
      hs.lift = warden ? 0 : 6.4;
      hs.big = true;
      hs.tag = 'gale_' + stage;
      hs.px = m.pos.x;
      hs.py = m.pos.y + m.height * .47;
      hs.pz = m.pos.z;
      if (hs.amount > 0) sim.damageEnemy(m, hs);
      if (warden) {
        // The vane buys a moment to mount even if the crow is hanging
        // too far above the ground to drop straight to the terrace.
        m.atk = null;
        m.committed = m.kinematic = false;
        m.mv.set(0, 0, 0);
        m.fx.beam = m.fx.reach = m.fx.dash = 0;
        const window = turn ? 3.8 : 5.6;
        sim.setState(m, 'stagger', window, 'gale_' + stage);
        const floor = turn ? null : sim.world.groundY(point.x, point.z, point.y + 3, 6);
        const dx = point.x - m.pos.x, dz = point.z - m.pos.z;
        const distance = Math.hypot(dx, dz);
        if (floor !== null && distance > 1 && distance < 30 && Math.abs(floor - m.pos.y) < 13) {
          // The arriving wing scoops the bird into the south arch.
          // The same gravity, pillars and landing test as a fan launch
          // determine the actual impact. No relocation through masonry.
          const time = clamp(.86 + distance * .034, 1.13, 1.62);
          m.kv.set(0, 0, 0);
          m.vel.set(dx / time, (floor - m.pos.y) / time - .5 * GRAVITY * time, dz / time);
          m.landingOpening = window;
          m.groundOpeningUntil = 0;
          m.fx.groundedOpening = 0;
          m.tumble = true;
          m.grounded = false;
          m.leftGroundY = m.airPeakY = m.pos.y;
        } else sim.dropToOpening(m, window);
      }
      hit++;
    }
    bus.emit('galeSignal', { point: point.clone(), stage });
    return hit;
  }

  function pulseBelfryBell(point: Vector3): number {
    let touched = 0;
    for (const m of sim.mobs) {
      if (m.kind !== 'gloomwing' || !m.spawnId.startsWith('sunken_belfry') || !m.engaged || !sim.targetable(m)) continue;
      if (m.pos.distanceToSquared(point) > 8 * 8) continue;
      const hs = sim.playerHitSpec(m, 0.45, sim.stats.meleePower);
      const dx = m.pos.x - point.x, dz = m.pos.z - point.z;
      const d = Math.hypot(dx, dz) || 1;
      hs.dx = dx / d;
      hs.dz = dz / d;
      hs.knock = 1.6;
      hs.big = true;
      hs.tag = 'belfry_bell';
      hs.px = m.pos.x;
      hs.py = m.pos.y;
      hs.pz = m.pos.z;
      if (!sim.damageEnemy(m, hs)) sim.dropToOpening(m, 1.8);
      touched++;
    }
    return touched;
  }

  return {
    get enemies() {
      return sim.mobs as readonly Enemy[];
    },
    get projectiles() {
      return proj.active;
    },
    get hazards() {
      return sim.hazards;
    },
    offscreenDangers(isVisible, onTell) {
      return dangers.sample(isVisible, onTell);
    },
    addSpawnGroup,
    removeSpawnGroup,
    activateGroup,
    resetGroup,
    setCrownCheckpoint(checkpoint) {
      sim.crownCheckpoint = { ...checkpoint };
    },
    canUseArenaAction(action, point) {
      return arenaActor(action, point) !== undefined;
    },
    useArenaAction,
    pulseBelfryBell,
    galeSignal,
    setRamFence(point) {
      sim.ramFence = point ? (sim.ramFence ?? new Vector3()).copy(point) : null;
    },
    setShoulderApple(point) {
      sim.shoulderApple = point ? (sim.shoulderApple ?? new Vector3()).copy(point) : null;
    },
    setGraskAnchorRing(point) {
      sim.graskRing = point ? (sim.graskRing ?? new Vector3()).copy(point) : null;
    },
    setPracticeKites(kites, time) {
      proj.setPracticeKites(kites, time);
    },
    groupAlive,
    spawnOne(defId: string, pos: Vector3, level: number, opts?: { spawnId?: string; platform?: Platform | null; engaged?: boolean }) {
      return sim.spawnMob(defId, pos, level, {
        spawnId: opts?.spawnId ?? '',
        platform: opts?.platform ?? null,
        engaged: opts?.engaged,
      });
    },
    update,
    playerMelee,
    playerShoot,
    nearest(pos, maxDist, opts) {
      return sim.nearest(pos, maxDist, opts?.cone, opts?.needLos);
    },
    rayEnemies(origin, dir, maxDist, radiusPad, outPoint) {
      return sim.rayEnemies(origin, dir, maxDist, radiusPad, outPoint);
    },
    inCombat,
    def: getEnemyDef,
    aimPoint(e, from, out) {
      return sim.aimPoint(e as Mob, from, out);
    },
  };
}
