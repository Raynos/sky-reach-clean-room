/** Loot orbs (rpg drops made physical) and starfall shards. Pooled; no per-frame allocation. */
import { Vector3 } from 'three';
import type { Emitter, GameEvents } from '../../core/events';
import type { Rarity } from '../contracts';
import type { LootEntry } from '../rpg';
import { RARITY_ORDER } from '../data/items';
import { SALVAGE_RETURN_WIND } from '../data/crew';
import type { HappeningAnnouncement } from '../rpg/events';
import type { Way } from '../../world/ways';
import { ZONE } from '../../world/layout';
import type { DirectorHost, LootOrb, StarShard } from './types';

export const ORB_MAGNET_R = 4.5;
export const ORB_COLLECT_R = 1;
export const ORB_AUTO_COLLECT = 45;
/** Seconds without ground below before an orb gives up and flies to the player. */
export const ORB_NO_GROUND = 1;
const GRAVITY = 18;
const HOVER = 0.35;
const CHEST = 0.9;

interface OrbRt extends LootOrb {
  pos: Vector3;
  vel: Vector3;
  /** rpg already granted it (auto-collect): just fly home and vanish. */
  granted: boolean;
  noGround: number;
}

const to = new Vector3();

export function bestRarityOf(drops: readonly LootEntry[]): Rarity | null {
  let best = -1;
  for (const d of drops) best = Math.max(best, RARITY_ORDER.indexOf(d.rarity));
  return best < 0 ? null : RARITY_ORDER[best];
}

export class LootOrbs {
  /** Live orbs (stable array; read-only for the view). */
  readonly orbs: LootOrb[] = [];
  private pool: OrbRt[] = [];
  private nextId = 1;

  constructor(private host: DirectorHost, private bus: Emitter<GameEvents>, private rng: () => number) {}

  spawn(dropId: number, pos: Vector3, drops: readonly LootEntry[]): LootOrb {
    const o: OrbRt = this.pool.pop() ?? { id: 0, dropId: 0, pos: new Vector3(), vel: new Vector3(), rarity: null, age: 0, state: 'pop', granted: false, noGround: 0 };
    o.id = this.nextId++;
    o.dropId = dropId;
    o.pos.copy(pos);
    o.pos.y += 0.6;
    const a = this.rng() * Math.PI * 2;
    const s = 1.2 + this.rng() * 1.6;
    o.vel.set(Math.cos(a) * s, 5.5 + this.rng() * 2, Math.sin(a) * s);
    o.rarity = bestRarityOf(drops);
    o.age = 0;
    o.state = 'pop';
    o.granted = false;
    o.noGround = 0;
    this.orbs.push(o);
    this.bus.emit('lootOrbSpawned', { orb: o });
    return o;
  }

  /** rpg collected the drop on its own (auto-collect): the orb flies home without granting again. */
  granted(dropId: number): void {
    for (const o of this.orbs as OrbRt[]) {
      if (o.dropId !== dropId || o.granted) continue;
      o.granted = true;
      o.state = 'fly';
    }
  }

  private release(i: number): void {
    const o = this.orbs[i] as OrbRt;
    const last = this.orbs.length - 1;
    this.orbs[i] = this.orbs[last];
    this.orbs.length = last;
    this.pool.push(o);
  }

  private collect(i: number): void {
    const o = this.orbs[i] as OrbRt;
    if (!o.granted) {
      o.granted = true;
      this.host.rpg.collectLoot(o.dropId);
    }
    this.bus.emit('lootOrbCollected', { orb: o });
    this.release(i);
  }

  update(dt: number, playerAlive: boolean): void {
    const p = this.host.player.pos;
    const world = this.host.world;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i] as OrbRt;
      o.age += dt;
      to.set(p.x - o.pos.x, p.y + CHEST - o.pos.y, p.z - o.pos.z);
      const d = to.length();
      if (o.age >= ORB_AUTO_COLLECT) {
        this.collect(i);
        continue;
      }
      if (playerAlive && (o.state === 'pop' || o.state === 'rest') && o.age > 0.35 && d < ORB_MAGNET_R) o.state = 'magnet';
      switch (o.state) {
        case 'pop': {
          o.vel.y -= GRAVITY * dt;
          o.pos.addScaledVector(o.vel, dt);
          const g = world.groundY(o.pos.x, o.pos.z, o.pos.y + 1, 40);
          if (g === null) {
            o.noGround += dt;
            if (o.noGround >= ORB_NO_GROUND) o.state = 'fly';
          } else {
            o.noGround = 0;
            if (o.vel.y <= 0 && o.pos.y <= g + HOVER) {
              o.pos.y = g + HOVER;
              o.vel.set(0, 0, 0);
              o.state = 'rest';
            }
          }
          break;
        }
        case 'rest':
          break;
        case 'magnet':
        case 'fly': {
          if (!playerAlive && o.state === 'magnet') {
            o.state = 'pop';
            break;
          }
          if (d < ORB_COLLECT_R || (o.granted && o.age > 30)) {
            this.collect(i);
            continue;
          }
          // accelerate toward the chest; speed grows with time so it always arrives
          const speed = Math.min(40, (o.state === 'fly' ? 14 : 8) + o.age * 3);
          to.multiplyScalar(1 / Math.max(d, 1e-4));
          const k = Math.min(1, dt * 10);
          o.vel.x += (to.x * speed - o.vel.x) * k;
          o.vel.y += (to.y * speed - o.vel.y) * k;
          o.vel.z += (to.z * speed - o.vel.z) * k;
          const step = Math.min(d, speed * dt);
          o.pos.addScaledVector(to, step);
          if (d - step < ORB_COLLECT_R) {
            this.collect(i);
            continue;
          }
          break;
        }
      }
    }
  }

  /** Drop every orb (load / reset); rpg's pending drops were cleared with it. */
  clear(): void {
    while (this.orbs.length) this.release(this.orbs.length - 1);
  }
}

const SHARD_COUNT = 12;
const SHARD_FALL = 7;
const SHARD_LIFE = 25;
const SHARD_CATCH_R = 1.8;
const STARFALL_ROADS = new Set([
  'orchard_overpass', 'kite_run', 'road:practice', 'kite_return',
  'gale_ring_1', 'gale_ring_2', 'gale_ring_3', 'gale_ring_4', SALVAGE_RETURN_WIND,
]);
const STARFALL_MOUTH = 'starfall_road_mouth';

interface ShardRt extends StarShard {
  pos: Vector3;
  groundY: number;
  heldY: number;
}

/** Starfall falls onto an open wind road and scatters onto its shores. */
export class Starfall {
  readonly shards: StarShard[] = [];
  running = false;
  private t = 0;
  private spawned = 0;
  private course: Way | null = null;
  private salvageOrder = false;

  constructor(private host: DirectorHost, private bus: Emitter<GameEvents>, private rng: () => number) {
    for (let i = 0; i < SHARD_COUNT; i++) {
      const s: ShardRt = { active: false, pos: new Vector3(), landed: false, age: 0, groundY: 0, heldY: 0 };
      this.shards.push(s);
    }
  }

  prepare(salvageVoyage = false): HappeningAnnouncement | undefined {
    const { ways, player, sites } = this.host;
    this.course = null;
    this.salvageOrder = false;
    if (!ways) return;
    let nearest = 130 ** 2;
    for (const way of ways.ways) {
      if (!STARFALL_ROADS.has(way.id) || !way.open() || way.path.length < 2) continue;
      if (Math.abs(player.pos.y - way.from.pos.y) > 66) continue;
      const distance = player.pos.distanceToSquared(way.from.pos);
      if (salvageVoyage && way.id === SALVAGE_RETURN_WIND && distance < 130 ** 2) {
        this.course = way;
        this.salvageOrder = true;
        break;
      }
      if (distance >= nearest) continue;
      nearest = distance;
      this.course = way;
    }
    if (!this.course) return;
    const { from, to } = this.course;
    sites.set(STARFALL_MOUTH, from.pos);
    const target = to.place ? ways.place(to.place)?.name : undefined;
    const text = this.salvageOrder
      ? 'Catch two falling shards on the board wind back to Kitewick, or lift two pieces from the meadow.'
      : target ? `Glass is falling across the road to ${target}. Catch it where the current slows it.`
      : 'Glass is falling across the wind road. Catch it where the current slows it.';
    return { site: STARFALL_MOUTH, text };
  }

  /** Local showers follow the player. Mark where a real shard will
   * land, without sending someone on foot after a point in midair. */
  localLanding(out: Vector3): boolean {
    if (!this.running || this.course) return false;
    const p = this.host.player.pos;
    let best = Infinity;
    out.copy(p);
    for (const s of this.shards as ShardRt[]) {
      if (!s.active) continue;
      const d = Math.hypot(s.pos.x - p.x, s.groundY - p.y, s.pos.z - p.z);
      if (d >= best) continue;
      best = d;
      out.set(s.pos.x, s.groundY, s.pos.z);
    }
    return true;
  }

  get mouth(): string | null { return this.course ? STARFALL_MOUTH : null; }
  get courseId(): string | null { return this.course?.id ?? null; }
  get forSalvageOrder(): boolean { return this.salvageOrder; }

  start(): void {
    this.running = true;
    this.t = 0;
    this.spawned = 0;
    if (!this.course) this.prepare();
    if (this.course) this.spawnCourse(this.course);
  }

  stop(): void {
    this.running = false;
    this.course = null;
    this.salvageOrder = false;
    for (const s of this.shards) s.active = false;
  }

  private spawnOne(): void {
    const slot = this.shards.find((s) => !s.active) as ShardRt | undefined;
    if (!slot) return;
    const p = this.host.player.pos;
    for (let k = 0; k < 6; k++) {
      const a = this.rng() * Math.PI * 2;
      const r = 6 + this.rng() * 18;
      const x = p.x + Math.cos(a) * r;
      const z = p.z + Math.sin(a) * r;
      const g = this.host.world.groundY(x, z, p.y + 8, 24);
      if (g === null) continue;
      slot.active = true;
      slot.landed = false;
      slot.age = 0;
      slot.groundY = g + 0.6;
      slot.heldY = g;
      slot.pos.set(x, g + 34, z);
      this.spawned++;
      return;
    }
  }

  private spawnCourse(way: Way): void {
    const path = way.path;
    const count = this.salvageOrder ? 2 : this.shards.length;
    for (let i = 0; i < count; i++) {
      const slot = this.shards[i] as ShardRt;
      if (slot.active) continue;
      const fraction = this.salvageOrder ? 0.25 + 0.43 * i : 0.09 + 0.82 * i / (count - 1);
      const index = (path.length - 1) * fraction;
      const segment = Math.floor(index);
      slot.pos.lerpVectors(path[segment], path[segment + 1], index - segment);
      const offset = Math.sin(i * 2.1) * 0.85;
      slot.pos.x += offset;
      slot.pos.z -= offset;
      const ground = this.host.world.groundY(slot.pos.x, slot.pos.z, slot.pos.y + 4, 24);
      slot.groundY = ground === null ? -Infinity : ground + 0.6;
      slot.heldY = Math.max(slot.pos.y + 0.68, slot.groundY);
      slot.pos.y = slot.heldY + 9.5 + i * 0.38;
      slot.active = true;
      slot.landed = false;
      slot.age = 0;
    }
  }

  update(dt: number, playerAlive: boolean): void {
    if (this.running) {
      this.t += dt;
      const period = this.course ? 28 : 5;
      if (this.t >= period && this.spawned < 30) {
        this.t = 0;
        if (this.course) this.spawnCourse(this.course);
        else this.spawnOne();
      }
    }
    const p = this.host.player.pos;
    for (const s of this.shards as ShardRt[]) {
      if (!s.active) continue;
      s.age += dt;
      if (!s.landed) {
        if (this.course && s.age < 23) s.pos.y = Math.max(s.heldY - Math.sin(s.age * 0.5) * 0.25, s.pos.y - SHARD_FALL * dt);
        else s.pos.y -= SHARD_FALL * dt;
        if (s.pos.y < ZONE.cloudY + 1) {
          s.active = false;
          continue;
        }
        if (s.pos.y <= s.groundY) {
          s.pos.y = s.groundY;
          s.landed = true;
          s.age = 0;
          this.bus.emit('starfallShard', { pos: s.pos, caught: false });
        }
      } else if (s.age > SHARD_LIFE) {
        s.active = false;
        continue;
      }
      if (playerAlive && s.pos.distanceToSquared(p) < SHARD_CATCH_R * SHARD_CATCH_R + (s.landed ? 0 : 4)) {
        const player = this.host.player;
        const airborneSalvage = !s.landed && this.courseId === SALVAGE_RETURN_WIND && player.mode === 'board' &&
          !player.grounded && player.currentRiver === SALVAGE_RETURN_WIND;
        const forSalvage = this.salvageOrder || airborneSalvage;
        s.active = false;
        this.bus.emit('starfallShard', { pos: s.pos, caught: true });
        this.bus.emit('questFlag', { flag: 'starfall_glass' });
        if (forSalvage) this.host.rpg.crew.catchSalvageGlass(airborneSalvage);
      }
    }
  }
}
