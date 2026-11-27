/**
 * Zone integrity: build the real world headlessly (islands, the hand-made
 * zone, flora, colliders — everything Game's constructor builds before the
 * player exists) and check that it provides every site, interactable and
 * collectible the game data refers to, and that what stands there has
 * ground under it.
 *
 * The world is unfinished, so ids that are known to be missing live in the
 * PENDING sets below. A check passes when the only problems are PENDING
 * entries, and fails when a problem is not PENDING or a PENDING entry is no
 * longer a problem (delete its line: the lists only shrink).
 *
 * ZONE_PRINT=1 npx vitest run tests/world/zone.test.ts  prints the full picture.
 */
import { Scene, Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bus } from '../../src/core/events';
import { Physics, RAPIER } from '../../src/core/physics';
import { HINT_FLAGS, SHRINE_PREFIX, type DirectorHost } from '../../src/game/director';
import { Spawner } from '../../src/game/director/spawner';
import { DIALOG } from '../../src/game/data/dialog';
import { NPCS } from '../../src/game/data/npcs';
import { BOUNTIES, COLLECTIBLES, HAPPENINGS, QUEST_LIST } from '../../src/game/data/quests';
import { SHOPS } from '../../src/game/data/shops';
import { AMBIENT_SPAWNS, BOSSES, ENCOUNTERS, GALLERIES, HAPPENING_RAID, HELD_BY, SITE_AMBIENT } from '../../src/game/data/spawns';
import type { SpawnGroup } from '../../src/game/contracts';
import { Flows } from '../../src/world/flow';
import { ZONE } from '../../src/world/layout';
import { Sites, type Interactable, type Site } from '../../src/world/sites';
import { World } from '../../src/world/world';
import { Zone } from '../../src/world/zone';

// ───────────────────────── PENDING: known gaps (delete lines as you build) ─────────────────────────

/** Site ids the data refers to that the world does not register yet. */
const PENDING_SITES = new Set<string>([
  'cinder_gull',
  'ferry_deck',
  'gull_deck',
  'gull_gundeck',
  'gull_hold',
  'gull_rigging',
  'hint_mossback_landed',
  'merchant_balloon',
  'mossback',
  'mossback_shrine',
  'storm_crown_arena',
  'stormwall',
]);

/** Interactable ids (npcs, quest objects, shrines) the data refers to that do not exist yet. */
const PENDING_INTERACTABLES = new Set<string>([
  'bartleby',
  'chime_gale',
  'crows_brazier',
  'hesk',
  'merchant_balloon',
  'shrine_echo',
  'shrine_ember',
  'shrine_gale',
  'suli',
  'windheart',
]);

/** Collectible kinds whose count is still short of COLLECTIBLES[kind].total. */
const PENDING_COLLECTIBLES = new Set<string>([
  'cache',
  'chime',
  'vista',
]);

/** Geometry problems: `npc:<id>`, `shrine:<siteId>`, `spawn:<groupId>`, `pair:<a>~<b>`, `reach:<siteId>`. */
const PENDING_GEOMETRY = new Set<string>([
]);

// ───────────────────────── setup ─────────────────────────

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env;
const PRINT = !!env?.ZONE_PRINT;

/** The director's balloon interactables (BALLOON_IDS in src/game/director/index.ts, not exported). */
const BALLOON_IDS = ['merchant_balloon', 'bartleby'];
/** The npc whose dialog carries the bounty board (hard-coded in src/game/rpg/dialog.ts). */
const BOUNTY_NPC = 'wick';

interface Built {
  world: World;
  physics: Physics;
  sites: Sites;
  zone: Zone;
  /** Ambient groups resolved by the real Spawner (island + offset → centre). */
  ambient: Map<string, SpawnGroup>;
}

let B: Built;
let buildMs = 0;

/** What Game's constructor does up to the colliders, without a renderer. */
async function buildWorld(): Promise<Built> {
  const physics = await Physics.create(ZONE.cloudY);
  const scene = new Scene();
  const flows = new Flows();
  const sites = new Sites();
  // grass is view-only (and its own rng stream runs after flora), so skip it
  const world = new World(scene, { grassDensity: 0 });
  for (const isl of world.islands) {
    const d = isl.def;
    sites.set(d.id, new Vector3(d.x, isl.topY(d.x, d.z) ?? d.y, d.z), { radius: d.r, halfHeight: 34, yaw: Math.PI / 2 });
  }
  const zone = new Zone({ scene, world, physics, sites, flows });
  zone.build();
  world.dress();
  for (const isl of world.islands) physics.addTrimesh(isl.colliderVerts, isl.colliderIndices, { surface: 'grass' });
  for (const isl of world.rockIslands) physics.addTrimesh(isl.colliderVerts, isl.colliderIndices, { surface: 'stone' });
  for (const t of world.trunkColliders) physics.addCylinder(t.x, t.y - 0.3, t.z, t.r, t.h + 0.3);
  physics.windFn = flows.windAt;
  physics.step(1 / 60);
  sites.update();

  // the director's own spawner places ambient groups; give it a combat that just records them
  const ambient = new Map<string, SpawnGroup>();
  const host = {
    islands: world.byId,
    sites,
    world: physics,
    combat: { addSpawnGroup: (g: SpawnGroup) => void ambient.set(g.id, g), removeSpawnGroup: () => {} },
  } as unknown as DirectorHost;
  new Spawner(host, bus, AMBIENT_SPAWNS);
  return { world, physics, sites, zone, ambient };
}

// ───────────────────────── references from the data ─────────────────────────

/** id → where the data refers to it. */
type Refs = Map<string, string[]>;

function ref(m: Refs, id: string | undefined, from: string): void {
  if (!id) return;
  let l = m.get(id);
  if (!l) m.set(id, (l = []));
  if (!l.includes(from)) l.push(from);
}

/** Site ids the data / director look up (`placeOk` ones may also resolve to an interactable). */
function siteRefs(sites: Sites): { strict: Refs; place: Refs } {
  const strict: Refs = new Map();
  const place: Refs = new Map();
  for (const q of QUEST_LIST) {
    ref(place, q.zone, `${q.id}.zone`);
    for (const s of q.steps) {
      ref(place, s.hint, `${q.id}/${s.id}.hint`);
      for (const o of s.objectives) {
        if (o.type === 'reach') ref(strict, o.location, `${q.id}/${s.id} reach`);
        if (o.type === 'kill' && o.area) ref(strict, o.area, `${q.id}/${s.id} kill area`);
      }
    }
  }
  for (const b of BOUNTIES) ref(strict, b.location, `bounty ${b.id}`);
  for (const h of Object.values(HAPPENINGS)) if (h.objective.type === 'reach') ref(strict, h.objective.location, `happening ${h.id}`);
  for (const g of GALLERIES) ref(strict, g.site, `GALLERIES ${g.id}`);
  for (const b of BOSSES) ref(strict, b.site, `BOSSES ${b.id}`);
  for (const s of SITE_AMBIENT) ref(strict, s.site, `SITE_AMBIENT ${s.id}`);
  for (const e of ENCOUNTERS) ref(strict, e.site, `ENCOUNTERS ${e.id}`);
  for (const a of AMBIENT_SPAWNS) ref(strict, a.island, `AMBIENT_SPAWNS ${a.id} island`);
  for (const id of HAPPENING_RAID.islands) ref(strict, id, 'HAPPENING_RAID island');
  for (const n of Object.values(NPCS)) ref(place, n.location, `NPCS ${n.id}.location`);
  // the director
  ref(strict, 'westgate', 'director respawn fallback');
  ref(strict, 'mossback', "director 'mossback_song' gate");
  for (const f of HINT_FLAGS) ref(strict, `hint_${f}`, `director HINT_FLAGS ${f}`);
  // every wind shrine respawns the player at its site
  for (const it of sites.interactables) {
    if (it.id.startsWith(SHRINE_PREFIX)) ref(strict, it.id.slice(SHRINE_PREFIX.length), `shrine interactable ${it.id}`);
  }
  return { strict, place };
}

/** Interactable ids the data / director use (`npc` ones must be kind 'npc'). */
function interactRefs(): { npc: Refs; any: Refs } {
  const npc: Refs = new Map();
  const any: Refs = new Map();
  for (const q of QUEST_LIST) {
    ref(npc, q.giver, `${q.id}.giver`);
    for (const s of q.steps) {
      for (const o of s.objectives) {
        if (o.type === 'talk') ref(npc, o.npc, `${q.id}/${s.id} talk`);
        if (o.type === 'interact') for (const id of o.ids) ref(any, id, `${q.id}/${s.id} interact`);
      }
    }
  }
  for (const id of Object.keys(NPCS)) ref(npc, id, 'NPCS');
  for (const id of Object.keys(DIALOG)) ref(npc, id, 'DIALOG');
  for (const s of Object.values(SHOPS)) ref(npc, s.npc, `SHOPS ${s.id}`);
  ref(npc, BOUNTY_NPC, 'bounty dialog (rpg/dialog.ts)');
  for (const id of Object.keys(HELD_BY)) ref(any, id, 'HELD_BY');
  for (const h of Object.values(HAPPENINGS)) if (h.objective.type === 'interact') ref(any, h.objective.id, `happening ${h.id}`);
  for (const id of BALLOON_IDS) ref(any, id, 'director BALLOON_IDS');
  return { npc, any };
}

// ───────────────────────── helpers ─────────────────────────

const f1 = (n: number) => n.toFixed(1);
const fmtPos = (p: Vector3) => `(${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)})`;
const onMover = (s: Site) => !!(s.platform || s.anchor);

interface Problem {
  key: string;
  detail: string;
}

/**
 * Compare problems against a PENDING set. Returns the lines that make the
 * check fail: problems not PENDING, and PENDING entries that are not problems.
 */
function judge(problems: Problem[], pending: Set<string>): string[] {
  const keys = new Set(problems.map((p) => p.key));
  const out: string[] = [];
  for (const p of problems) if (!pending.has(p.key)) out.push(`NEW      ${p.key}: ${p.detail}`);
  for (const k of pending) if (!keys.has(k)) out.push(`FIXED    ${k} (no longer a problem: delete it from PENDING)`);
  return out;
}

const report: string[] = [];
function section(title: string, problems: Problem[]): void {
  report.push(`── ${title}: ${problems.length}`);
  for (const p of problems) report.push(`   ${p.key}: ${p.detail}`);
}

/** Ground under a point: null, or its height. Casts from 0.7 m above `p`. */
function ground(p: Vector3, drop: number): number | null {
  return B.physics.groundY(p.x, p.z, p.y, drop);
}

/** Non-mesh solid colliders (boxes, cylinders) containing the point. */
function solidsAt(p: Vector3): number {
  let n = 0;
  B.physics.world.intersectionsWithPoint({ x: p.x, y: p.y, z: p.z }, (c) => {
    const t = c.shapeType();
    if (t !== RAPIER.ShapeType.TriMesh) n++;
    return true;
  });
  return n;
}

// ───────────────────────── the checks ─────────────────────────

describe('zone integrity (real world, headless)', () => {
  beforeAll(async () => {
    const t0 = performance.now();
    B = await buildWorld();
    buildMs = performance.now() - t0;
  }, 120_000);

  afterAll(() => {
    if (!PRINT) return;
    const s = B?.sites;
    const head = s ? `zone report (build ${Math.round(buildMs)} ms; ${s.sites.size} sites, ${s.interactables.length} interactables, ${s.collectibles.length} collectibles)` : 'zone report';
    // straight to stdout: vitest hides console output of passing tests
    const text = [head, ...report].join('\n');
    const out = (globalThis as { process?: { stdout?: { write(s: string): unknown } } }).process?.stdout;
    if (out) out.write(`${text}\n`);
    else console.log(text);
  });

  it('registers every site the data refers to', () => {
    const { sites } = B;
    const { strict, place } = siteRefs(sites);
    const problems: Problem[] = [];
    for (const [id, from] of strict) {
      if (!sites.get(id)) problems.push({ key: id, detail: from.join(', ') });
    }
    for (const [id, from] of place) {
      if (strict.has(id)) continue;
      if (!sites.get(id) && !sites.interactable(id)) problems.push({ key: id, detail: `${from.join(', ')} (no site or interactable)` });
    }
    problems.sort((a, b) => a.key.localeCompare(b.key));
    section('missing sites', problems);
    expect(judge(problems, PENDING_SITES), 'site ids').toEqual([]);
  });

  it('provides every interactable the data refers to', () => {
    const { sites } = B;
    const { npc, any } = interactRefs();
    const problems: Problem[] = [];
    for (const [id, from] of npc) {
      const it = sites.interactable(id);
      if (!it) problems.push({ key: id, detail: from.join(', ') });
      else if (it.kind !== 'npc') problems.push({ key: id, detail: `${from.join(', ')} (exists as kind '${it.kind}', want 'npc')` });
    }
    for (const [id, from] of any) {
      if (npc.has(id)) continue;
      if (!sites.interactable(id)) problems.push({ key: id, detail: from.join(', ') });
    }
    // the other way round: npcs the data does not know, and ids registered twice
    const seen = new Map<string, number>();
    for (const it of sites.interactables) {
      seen.set(it.id, (seen.get(it.id) ?? 0) + 1);
      if (it.kind === 'npc' && !NPCS[it.id]) problems.push({ key: it.id, detail: 'npc interactable with no NPCS entry' });
    }
    for (const [id, n] of seen) if (n > 1) problems.push({ key: id, detail: `registered ${n} times` });
    problems.sort((a, b) => a.key.localeCompare(b.key));
    section('missing interactables', problems);
    expect(judge(problems, PENDING_INTERACTABLES), 'interactable ids').toEqual([]);
  });

  it('places every collectible COLLECTIBLES counts on', () => {
    const { sites } = B;
    const problems: Problem[] = [];
    const ids = new Map<string, number>();
    for (const c of sites.collectibles) ids.set(c.id, (ids.get(c.id) ?? 0) + 1);
    for (const def of Object.values(COLLECTIBLES)) {
      const n = sites.collectibles.filter((c) => c.kind === def.kind).length;
      if (n < def.total) problems.push({ key: def.kind, detail: `${n} / ${def.total} placed` });
    }
    const hard: string[] = [];
    for (const def of Object.values(COLLECTIBLES)) {
      const n = sites.collectibles.filter((c) => c.kind === def.kind).length;
      if (n > def.total) hard.push(`${def.kind}: ${n} placed, COLLECTIBLES says ${def.total}`);
    }
    for (const [id, n] of ids) if (n > 1) hard.push(`collectible ${id} registered ${n} times`);
    section('collectibles short', problems);
    for (const h of hard) report.push(`   ${h}`);
    expect([...hard, ...judge(problems, PENDING_COLLECTIBLES)], 'collectibles').toEqual([]);
  });

  it('stands npcs, shrine wake points and ambient spawns on ground', () => {
    const { sites, ambient } = B;
    const problems: Problem[] = [];
    const add = (key: string, detail: string) => {
      const p = problems.find((x) => x.key === key);
      if (p) p.detail += `; ${detail}`;
      else problems.push({ key, detail });
    };
    const skipped: string[] = [];

    // npcs: ground within 2 m below the feet, nothing solid through the body
    const npcs: Interactable[] = sites.interactables.filter((i) => i.kind === 'npc');
    for (const it of npcs) {
      if (it.anchor) {
        skipped.push(`npc:${it.id} (rides a moving anchor)`);
        continue;
      }
      const g = ground(it.pos, 2);
      if (g === null) add(`npc:${it.id}`, `${fmtPos(it.pos)} no ground within 2 m below`);
      else if (g > it.pos.y + 0.35) add(`npc:${it.id}`, `${fmtPos(it.pos)} feet ${f1(g - it.pos.y)} m under a collider top`);
      const chest = it.pos.clone().setY(it.pos.y + 1.1);
      if (solidsAt(chest) > 0) add(`npc:${it.id}`, `${fmtPos(it.pos)} body inside a solid collider`);
    }
    // npcs not on top of each other
    for (let i = 0; i < npcs.length; i++) {
      for (let j = i + 1; j < npcs.length; j++) {
        const a = npcs[i];
        const b = npcs[j];
        const d = a.pos.distanceTo(b.pos);
        if (d < 1) add(`pair:${a.id}~${b.id}`, `${f1(d)} m apart at ${fmtPos(a.pos)}`);
      }
    }
    // wind shrines: you wake on the shrine's site
    for (const it of sites.interactables) {
      if (!it.id.startsWith(SHRINE_PREFIX)) continue;
      const id = it.id.slice(SHRINE_PREFIX.length);
      const s = sites.get(id);
      if (!s) continue; // reported by the site check
      if (onMover(s) || it.anchor) {
        skipped.push(`shrine:${id} (rides a moving platform)`);
        continue;
      }
      const g = ground(s.pos, 2);
      if (g === null) add(`shrine:${id}`, `wake point ${fmtPos(s.pos)} no ground within 2 m below`);
      else if (g > s.pos.y + 0.35) add(`shrine:${id}`, `wake point ${fmtPos(s.pos)} ${f1(g - s.pos.y)} m under a collider top`);
      if (solidsAt(s.pos.clone().setY(s.pos.y + 1.1)) > 0) add(`shrine:${id}`, `wake point ${fmtPos(s.pos)} inside a solid collider`);
    }
    // ambient spawns, centred where the director's spawner put them
    for (const a of AMBIENT_SPAWNS) {
      if (!B.world.byId.has(a.island)) continue; // reported by the site check
      const g = ambient.get(a.id);
      if (!g) {
        add(`spawn:${a.id}`, `spawner found no ground point on ${a.island} (off ${a.off?.join(', ') ?? '0, 0'})`);
        continue;
      }
      const fx = a.off?.[0] ?? 0;
      const fz = a.off?.[1] ?? 0;
      if (Math.hypot(fx, fz) > 0.95) {
        skipped.push(`spawn:${a.id} (flyers out in the gap)`);
        continue;
      }
      const lift = a.lift ?? 0;
      const y = ground(g.center, lift + 2);
      if (y === null) add(`spawn:${a.id}`, `centre ${fmtPos(g.center)} on ${a.island}: no ground within ${f1(lift + 2)} m below`);
    }
    // a reach objective only fires on a site with a trigger radius
    for (const q of QUEST_LIST) {
      for (const st of q.steps) {
        for (const o of st.objectives) {
          if (o.type !== 'reach') continue;
          const s = sites.get(o.location);
          if (s && s.radius <= 0) add(`reach:${o.location}`, `${q.id}/${st.id} reach, but the site has radius 0 (never fires)`);
        }
      }
    }
    problems.sort((a, b) => a.key.localeCompare(b.key));
    section('geometry', problems);
    if (skipped.length) report.push(`   (skipped: ${skipped.join(', ')})`);
    expect(judge(problems, PENDING_GEOMETRY), 'geometry').toEqual([]);
  });
});
