/**
 * Spawn-group runtime: ambient groups by island, site-anchored groups that
 * follow their (possibly moving) site, dungeon galleries, bosses, scripted
 * encounters and happening raids. Owns every SpawnGroup it hands to combat.
 */
import { Vector3 } from 'three';
import type { Emitter, GameEvents } from '../../core/events';
import type { SpawnGroup } from '../contracts';
import {
  BOSSES, DEFAULT_RARE_CHANCE, DEFAULT_RESPAWN, ELITE_RESPAWN, ENCOUNTERS, GALLERIES, SITE_AMBIENT,
  type AmbientSpawn, type BossSpawn, type EncounterSpawn, type GallerySpawn, type SiteGroupSpec,
} from '../data/spawns';
import type { DirectorHost, DirectorIsland } from './types';

/** A group the director placed (or will place) into combat. */
export interface GroupRec {
  readonly g: SpawnGroup;
  /** Anchor site id (centre = site.pos + off), or null for island / fixed groups. */
  readonly site: string | null;
  readonly off: Vector3;
  readonly localArrival?: Vector3;
  readonly fromFlag?: string;
  readonly untilFlag?: string;
  readonly fromBounty?: string;
  added: boolean;
  /** Director time at which to remove it (lets death animations finish); -1 = not scheduled. */
  removeAt: number;
}

export interface GalleryRt {
  readonly def: GallerySpawn;
  readonly recs: GroupRec[];
  active: boolean;
  activeT: number;
  cleared: boolean;
}

export interface BossRt {
  readonly def: BossSpawn;
  readonly rec: GroupRec;
}

export type EncounterState = 'idle' | 'armed' | 'running' | 'done';

export interface EncounterRt {
  readonly def: EncounterSpawn;
  state: EncounterState;
  /** Groups per wave. */
  readonly waves: GroupRec[][];
  wave: number;
  /** Seconds in the current wave (or waiting for the next). */
  t: number;
  waiting: boolean;
  /** Seconds the player has been far from the site while running. */
  awayT: number;
  /** Approach from the opposite end of the moving arena on a rematch. */
  reverseArrival: boolean;
}

const tmp = new Vector3();

/** An encounter's groups hold her (SpawnGroup.hold) this far past its start radius. */
export const ENCOUNTER_HOLD_MARGIN = 10;
/** A gallery's groups hold her this far past its site's radius (one room: not the deck above). */
export const GALLERY_HOLD_MARGIN = 4;

function encounterRadius(encounter: EncounterRt, siteRadius: number): number {
  return encounter.def.startRadius ?? (siteRadius > 0 ? siteRadius : 30);
}

/** Find a ground height near an island point, shrinking the offset toward the centre if needed. */
export function islandPoint(isl: DirectorIsland, fx: number, fz: number, out: Vector3): boolean {
  const d = isl.def;
  for (let k = 0; k < 6; k++) {
    const s = 1 - k * 0.18;
    const x = d.x + fx * d.r * s;
    const z = d.z + fz * d.r * s;
    const y = isl.topY(x, z);
    if (y !== null) {
      out.set(x, y, z);
      return true;
    }
  }
  // ring around a central shaft (Anchorhold): try the four sides
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const x = d.x + Math.cos(a) * d.r * 0.45;
    const z = d.z + Math.sin(a) * d.r * 0.45;
    const y = isl.topY(x, z);
    if (y !== null) {
      out.set(x, y, z);
      return true;
    }
  }
  return false;
}

function isElite(defId: string): boolean {
  return defId.startsWith('elite_');
}

export class Spawner {
  readonly ambient: GroupRec[] = [];
  readonly siteAmbient: GroupRec[] = [];
  readonly galleries: GalleryRt[] = [];
  readonly bosses: BossRt[] = [];
  readonly encounters = new Map<string, EncounterRt>();
  /** Every rec the director knows (for waypoints / per-frame anchoring). */
  readonly all: GroupRec[] = [];
  /** Recs anchored to a site (refreshed per frame while added). */
  private anchored: GroupRec[] = [];
  private readonly seasonal: GroupRec[] = [];
  private time = 0;

  constructor(private host: DirectorHost, private bus: Emitter<GameEvents>, ambient: readonly AmbientSpawn[]) {
    for (const a of ambient) this.addAmbient(a);
    for (const s of SITE_AMBIENT) {
      const rec = this.makeRec(s.id, s.site, s, s.respawn, false, s.untilFlag);
      this.siteAmbient.push(rec);
      if (s.untilFlag) this.seasonal.push(rec);
    }
    for (const gdef of GALLERIES) {
      const recs = gdef.groups.map((s, i) => this.makeRec(`${gdef.id}_${i}`, gdef.site, s, 0, true));
      this.galleries.push({ def: gdef, recs, active: false, activeT: 0, cleared: false });
    }
    for (const b of BOSSES) {
      const rec = this.makeRec(b.id, b.site, { defId: b.defId, count: 1, level: b.level, radius: b.arena }, 0, false);
      rec.g.rareChance = 0;
      this.bosses.push({ def: b, rec });
    }
    for (const e of ENCOUNTERS) {
      const waves = e.waves.map((w, wi) => w.groups.map((s, gi) => this.makeRec(`${e.id}_w${wi + 1}_${gi}`, e.site, s, 0, true)));
      this.encounters.set(e.id, { def: e, state: 'idle', waves, wave: 0, t: 0, waiting: false, awayT: 0, reverseArrival: false });
    }
  }

  // ───────────────────────── building ─────────────────────────

  private addAmbient(a: AmbientSpawn): void {
    const isl = this.host.islands.get(a.island);
    if (!isl) return; // unknown island: skip quietly
    const c = new Vector3();
    const fx = a.off?.[0] ?? 0;
    const fz = a.off?.[1] ?? 0;
    const lift = a.lift ?? 0;
    if (Math.hypot(fx, fz) > 0.95) {
      // out in the gap beside the island (flyers)
      const d = isl.def;
      c.set(d.x + fx * d.r, d.y + lift, d.z + fz * d.r);
    } else if (islandPoint(isl, fx, fz, c)) {
      c.y += lift;
    } else {
      return;
    }
    const elite = isElite(a.defId);
    const g: SpawnGroup = {
      id: a.id,
      defId: a.defId,
      center: c,
      radius: a.radius,
      leash: a.leash,
      count: a.count,
      level: a.level,
      respawn: a.respawn ?? (elite ? ELITE_RESPAWN : DEFAULT_RESPAWN),
      rareChance: elite ? 0 : a.rareChance ?? DEFAULT_RARE_CHANCE,
    };
    const rec: GroupRec = {
      g, site: null, off: new Vector3(), fromFlag: a.fromFlag, untilFlag: a.untilFlag, fromBounty: a.fromBounty, added: false, removeAt: -1,
    };
    this.add(rec);
    if (a.fromFlag || a.untilFlag || a.fromBounty) this.seasonal.push(rec);
    this.ambient.push(rec);
    this.all.push(rec);
  }

  private makeRec(id: string, site: string, s: SiteGroupSpec, respawn: number, dormant: boolean, untilFlag?: string): GroupRec {
    const g: SpawnGroup = {
      id,
      defId: s.defId,
      center: new Vector3(),
      radius: s.radius ?? 8,
      leash: s.leash,
      count: s.count,
      level: s.level,
      respawn,
      rareChance: isElite(s.defId) ? 0 : s.rareChance ?? DEFAULT_RARE_CHANCE,
      dormant,
      platform: null,
      arriveFrom: s.arriveFrom ? new Vector3(s.arriveFrom[0], s.arriveFrom[1], s.arriveFrom[2]) : undefined,
    };
    const off = new Vector3(s.off?.[0] ?? 0, s.off?.[1] ?? 0, s.off?.[2] ?? 0);
    const localArrival = s.localArrival ? g.arriveFrom?.clone() : undefined;
    const rec: GroupRec = { g, site, off, localArrival, untilFlag, added: false, removeAt: -1 };
    this.all.push(rec);
    return rec;
  }

  // ───────────────────────── add / remove ─────────────────────────

  private inSeason(rec: GroupRec): boolean {
    // Old journeys can already have the beacon lit without ever turning the vane.
    if ((rec.g.id === 'shrine_gale_guns' || rec.g.id === 'shrine_gale_flock') &&
        (this.host.rpg?.flag('shrine_gale_ready') || this.host.rpg?.flag('shrine_order:gale'))) return false;
    return (!rec.fromFlag || !!this.host.rpg?.flag(rec.fromFlag)) && (!rec.untilFlag || !this.host.rpg?.flag(rec.untilFlag)) &&
      (!rec.fromBounty || !!this.host.rpg?.bounties.wantsQuarry(rec.fromBounty));
  }

  /** Add a group to combat once its site exists and its chapter is active. */
  add(rec: GroupRec): boolean {
    rec.removeAt = -1;
    if (rec.added) return true;
    if (!this.inSeason(rec)) return false;
    if (rec.site) {
      const site = this.host.sites.get(rec.site);
      if (!site) return false;
      rec.g.center.copy(site.pos).add(rec.off);
      rec.g.platform = site.platform;
      this.anchored.push(rec);
    }
    this.host.combat.addSpawnGroup(rec.g);
    rec.added = true;
    return true;
  }

  /** Remove now. */
  remove(rec: GroupRec): void {
    rec.removeAt = -1;
    if (!rec.added) return;
    this.host.combat.removeSpawnGroup(rec.g.id);
    rec.added = false;
    const i = this.anchored.indexOf(rec);
    if (i >= 0) this.anchored.splice(i, 1);
  }

  /** Remove after a short delay (death animations, loot pops). */
  removeSoon(rec: GroupRec, delay = 3.5): void {
    if (!rec.added || rec.removeAt >= 0) return;
    rec.removeAt = this.time + delay;
  }

  alive(rec: GroupRec): number {
    return rec.added ? this.host.combat.groupAlive(rec.g.id) : 0;
  }

  /** Per frame: follow moving sites, run scheduled removals. */
  update(dt: number): void {
    this.time += dt;
    for (const rec of this.siteAmbient) if (!rec.added && !rec.untilFlag) this.add(rec);
    for (const rec of this.seasonal) {
      if (!this.inSeason(rec)) {
        // Let a swept battery or flock finish falling before unloading it.
        const exit = rec.fromBounty || rec.untilFlag === 'shrine_gale_ready' || rec.untilFlag === 'shrine_gale_aligned';
        if (exit && rec.added && this.alive(rec) === 0 && (rec.removeAt < 0 || rec.removeAt > this.time)) this.removeSoon(rec);
        else this.remove(rec);
      } else if (!rec.added || rec.removeAt >= 0) {
        this.remove(rec);
        this.add(rec);
      }
    }
    const sites = this.host.sites;
    for (let i = this.anchored.length - 1; i >= 0; i--) {
      const rec = this.anchored[i];
      if (rec.removeAt >= 0 && this.time >= rec.removeAt) {
        this.remove(rec);
        continue;
      }
      const site = sites.get(rec.site!);
      if (site) rec.g.center.copy(site.pos).add(rec.off);
    }
  }

  // ───────────────────────── galleries ─────────────────────────

  /**
   * `wanted(flag)`: an active quest step wants this gallery's flag. `inside(site)`: the
   * player stands in that site's zone. Returns gallery ids cleared this call.
   */
  updateGalleries(dt: number, wanted: (flag: string) => boolean, inside: (site: string) => boolean, out: string[]): void {
    for (const gal of this.galleries) {
      if (gal.cleared) continue;
      if (!wanted(gal.def.id)) {
        if (!gal.active) for (const r of gal.recs) this.removeSoon(r, 0);
        continue;
      }
      let ok = true;
      for (const r of gal.recs) ok = this.add(r) && ok;
      if (!ok) continue;
      if (!gal.active) {
        if (inside(gal.def.site)) {
          gal.active = true;
          gal.activeT = 0;
          const hold = (this.host.sites.get(gal.def.site)?.radius ?? 0) + GALLERY_HOLD_MARGIN;
          for (const r of gal.recs) {
            r.g.hold = hold;
            this.host.combat.activateGroup(r.g.id);
          }
        }
        continue;
      }
      gal.activeT += dt;
      if (gal.activeT < 0.5) continue;
      let n = 0;
      for (const r of gal.recs) n += this.alive(r);
      if (n === 0) {
        gal.cleared = true;
        gal.active = false;
        for (const r of gal.recs) this.removeSoon(r);
        out.push(gal.def.id);
      }
    }
  }

  /** Put an uncleared, started gallery back to sleep (player died / fell). */
  resetGalleries(): void {
    for (const gal of this.galleries) {
      if (gal.cleared || !gal.active) continue;
      gal.active = false;
      for (const r of gal.recs) if (r.added) this.host.combat.resetGroup(r.g.id);
    }
  }

  markCleared(id: string): void {
    const gal = this.galleries.find((g) => g.def.id === id);
    if (!gal) return;
    gal.cleared = true;
    gal.active = false;
    for (const r of gal.recs) this.remove(r);
  }

  // ───────────────────────── bosses ─────────────────────────

  /** Boss groups whose member was killed since they were (re)armed (fed by the director). */
  readonly spentBosses = new Set<string>();

  updateBosses(wanted: (defId: string) => boolean): void {
    for (const b of this.bosses) {
      const id = b.rec.g.id;
      if (wanted(b.def.defId)) {
        if (!b.rec.added) this.spentBosses.delete(id);
        else if (this.spentBosses.has(id) && !this.hasBody(id)) {
          // killed while no step wanted it (lazy-removal window): re-arm a fresh one
          this.host.combat.resetGroup(id);
          this.spentBosses.delete(id);
        }
        this.add(b.rec);
      } else if (b.rec.added) {
        this.removeSoon(b.rec, 4);
      } else {
        this.spentBosses.delete(id);
      }
    }
  }

  private hasBody(spawnId: string): boolean {
    for (const e of this.host.combat.enemies) if (e.spawnId === spawnId) return true;
    return false;
  }

  bossFor(spawnId: string): BossRt | undefined {
    return this.bosses.find((b) => b.rec.g.id === spawnId);
  }

  resetBosses(): void {
    for (const b of this.bosses) {
      if (!b.rec.added || this.spentBosses.has(b.rec.g.id)) continue;
      this.host.combat.resetGroup(b.rec.g.id);
    }
  }

  // ───────────────────────── encounters ─────────────────────────

  arm(id: string, reverseArrival = false): boolean {
    const e = this.encounters.get(id);
    if (!e) return false;
    if (e.state === 'idle' || e.state === 'done') {
      e.state = 'armed';
      e.reverseArrival = reverseArrival;
    }
    return true;
  }

  /** Drop an encounter (quest abandoned / done elsewhere). */
  disarm(id: string): void {
    const e = this.encounters.get(id);
    if (!e) return;
    if (e.state === 'running') this.stopEncounter(e);
    e.state = 'idle';
  }

  /** Disperse an active approach by its rigging. No kill credit is fabricated. */
  divertEncounter(id: string): boolean {
    const e = this.encounters.get(id);
    if (!e || (e.state !== 'armed' && e.state !== 'running')) return false;
    this.stopEncounter(e);
    e.state = 'done';
    this.bus.emit('encounterCleared', { id });
    return true;
  }

  private stopEncounter(e: EncounterRt): void {
    for (const w of e.waves) for (const r of w) this.remove(r);
    e.wave = 0;
    e.t = 0;
    e.waiting = false;
    e.awayT = 0;
  }

  /** Abandon running encounters (they restart when the player returns). */
  resetEncounters(): void {
    for (const e of this.encounters.values()) {
      if (e.state !== 'running') continue;
      this.stopEncounter(e);
      e.state = 'armed';
      this.bus.emit('encounterReset', { id: e.def.id });
    }
  }

  private startWave(e: EncounterRt, wi: number): void {
    e.wave = wi;
    e.t = 0;
    e.waiting = false;
    for (const r of e.waves[wi]) {
      this.add(r);
      const arrival = r.localArrival;
      if (arrival && r.g.arriveFrom) {
        const offset = r.g.arriveFrom.copy(arrival);
        if (e.reverseArrival) offset.set(-offset.x, offset.y, -offset.z);
        const site = this.host.sites.get(e.def.site);
        if (site?.anchor && site.local) offset.add(site.local).applyMatrix4(site.anchor.matrixWorld).sub(site.pos);
      }
      this.host.combat.activateGroup(r.g.id);
    }
  }

  /** The space in which an encounter can reach the player. */
  encounterThreatNear(position: Vector3, includeArmed: boolean): boolean {
    for (const encounter of this.encounters.values()) {
      if (encounter.state !== 'running' && !(includeArmed && encounter.state === 'armed')) continue;
      const site = this.host.sites.get(encounter.def.site);
      if (!site) continue;
      const margin = encounter.state === 'running' ? ENCOUNTER_HOLD_MARGIN : 0;
      const radius = encounterRadius(encounter, site.radius) + margin;
      if (site.pos.distanceToSquared(position) <= radius * radius) return true;
    }
    return false;
  }

  /** Returns ids of encounters cleared this call (pushed to `out`). */
  updateEncounters(dt: number, canStart: boolean, out: string[]): void {
    const pp = this.host.player.pos;
    for (const e of this.encounters.values()) {
      if (e.state === 'armed') {
        if (!canStart) continue;
        const site = this.host.sites.get(e.def.site);
        if (!site) continue;
        const r = encounterRadius(e, site.radius);
        if (tmp.copy(site.pos).sub(pp).lengthSq() > r * r) continue;
        // every wave's groups need the site; add them all dormant up front
        let ok = true;
        for (const w of e.waves) for (const rec of w) ok = this.add(rec) && ok;
        if (!ok) continue;
        // while she stays about the place, the raiders keep at her: no leash, no stragglers
        for (const w of e.waves) for (const rec of w) rec.g.hold = r + ENCOUNTER_HOLD_MARGIN;
        e.state = 'running';
        this.startWave(e, 0);
        this.bus.emit('encounterStarted', { id: e.def.id, waves: e.waves.length });
        continue;
      }
      if (e.state !== 'running') continue;
      e.t += dt;
      const site = this.host.sites.get(e.def.site);
      if (site && site.pos.distanceToSquared(pp) > 150 * 150) {
        e.awayT += dt;
        if (e.awayT > 6) {
          this.stopEncounter(e);
          e.state = 'armed';
          this.bus.emit('encounterReset', { id: e.def.id });
          continue;
        }
      } else e.awayT = 0;
      if (e.waiting) {
        const delay = e.def.waves[e.wave + 1].delay ?? 2.5;
        if (e.t >= delay) {
          this.startWave(e, e.wave + 1);
          this.bus.emit('encounterWave', { id: e.def.id, wave: e.wave + 1, waves: e.waves.length });
        }
        continue;
      }
      if (e.t < 0.5) continue;
      let n = 0;
      for (const r of e.waves[e.wave]) n += this.alive(r);
      if (n > 0) continue;
      if (e.wave + 1 < e.waves.length) {
        e.waiting = true;
        e.t = 0;
        continue;
      }
      e.state = 'done';
      for (const w of e.waves) for (const r of w) this.removeSoon(r);
      out.push(e.def.id);
    }
  }

  /** Drop everything scripted (load / reset); ambient groups stay. */
  clearScripted(): void {
    for (const e of this.encounters.values()) {
      this.stopEncounter(e);
      e.state = 'idle';
    }
    for (const gal of this.galleries) {
      gal.active = false;
      gal.cleared = false;
      for (const r of gal.recs) this.remove(r);
    }
    for (const b of this.bosses) this.remove(b.rec);
    this.spentBosses.clear();
  }

  dispose(): void {
    this.clearScripted();
    for (const r of this.all) this.remove(r);
  }
}
