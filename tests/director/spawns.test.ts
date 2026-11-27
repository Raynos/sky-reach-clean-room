import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { buildLayout } from '../../src/world/layout';
import { Island } from '../../src/world/island';
import { ENEMY_DEFS } from '../../src/game/data/enemies';
import { BOUNTIES, QUEST_LIST } from '../../src/game/data/quests';
import {
  AMBIENT_SPAWNS, BOSSES, ENCOUNTERS, GALLERIES, HAPPENING_RAID, HELD_BY, SITE_AMBIENT,
} from '../../src/game/data/spawns';
import { islandPoint } from '../../src/game/director/spawner';

const layout = buildLayout();
const islands = new Map(layout.islands.map((d) => [d.id, new Island(d)]));
const TIER_BAND: Record<string, [number, number]> = { road: [1, 6], low: [4, 8], high: [7, 11], crown: [12, 12] };

const allGroups = [
  ...AMBIENT_SPAWNS.map((a) => ({ id: a.id, defId: a.defId, level: a.level })),
  ...GALLERIES.flatMap((g) => g.groups.map((s, i) => ({ id: `${g.id}_${i}`, defId: s.defId, level: s.level }))),
  ...BOSSES.map((b) => ({ id: b.id, defId: b.defId, level: b.level })),
  ...SITE_AMBIENT.map((s) => ({ id: s.id, defId: s.defId, level: s.level })),
  ...ENCOUNTERS.flatMap((e) => e.waves.flatMap((w, wi) => w.groups.map((s, gi) => ({ id: `${e.id}_w${wi + 1}_${gi}`, defId: s.defId, level: s.level })))),
];

function matches(defId: string, want: { defIds?: string[]; kinds?: string[] }): boolean {
  const d = ENEMY_DEFS[defId];
  if (want.defIds?.some((id) => id === defId || d.baseId === id || `${defId}_rare` === id || d.rareId === id)) return true;
  return !!want.kinds?.includes(d.kind);
}

describe('spawn tables', () => {
  it('every group uses a known def at a level inside its band', () => {
    for (const g of allGroups) {
      const d = ENEMY_DEFS[g.defId];
      expect(d, g.id).toBeTruthy();
      if (d.rank === 'normal') expect(g.level, `${g.id} ${g.defId}`).toBeGreaterThanOrEqual(d.levelMin);
      if (d.rank === 'normal') expect(g.level, `${g.id} ${g.defId}`).toBeLessThanOrEqual(d.levelMax);
      if (d.rank !== 'normal') expect(g.level, g.id).toBe(d.levelMin);
    }
    for (const w of HAPPENING_RAID.waves) expect(ENEMY_DEFS[w.defId]).toBeTruthy();
  });

  it('ids are unique and no ambient id is taken for an encounter kill', () => {
    const ids = allGroups.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of AMBIENT_SPAWNS) for (const e of ENCOUNTERS) expect(a.id.startsWith(e.id), a.id).toBe(false);
  });

  it('every ambient group lands on ground of a real island, in its tier band', () => {
    const c = new Vector3();
    for (const a of AMBIENT_SPAWNS) {
      const isl = islands.get(a.island);
      expect(isl, `${a.id}: island ${a.island}`).toBeTruthy();
      const [fx, fz] = a.off ?? [0, 0];
      if (Math.hypot(fx, fz) <= 0.95) expect(islandPoint(isl!, fx, fz, c), a.id).toBe(true);
      const band = TIER_BAND[isl!.def.tier];
      expect(a.level, `${a.id} on ${isl!.def.tier}`).toBeGreaterThanOrEqual(band[0]);
      expect(a.level, `${a.id} on ${isl!.def.tier}`).toBeLessThanOrEqual(band[1]);
    }
  });

  it('every quest kill objective and every bounty has something to hunt', () => {
    for (const q of QUEST_LIST) {
      for (const s of q.steps) {
        for (const o of s.objectives) {
          if (o.type !== 'kill') continue;
          const ok = allGroups.some((g) => matches(g.defId, o) && (!o.area || g.id.startsWith(o.area)));
          expect(ok, `${q.id}/${s.id}`).toBe(true);
        }
      }
    }
    for (const b of BOUNTIES) {
      // rare-variant hunts are rolled from the base def's groups
      const ok = allGroups.some((g) => matches(g.defId, b) || (b.defIds ?? []).includes(ENEMY_DEFS[g.defId].rareId ?? '-'));
      expect(ok, b.id).toBe(true);
      if (b.location && b.elite) {
        const g = AMBIENT_SPAWNS.find((a) => b.defIds!.includes(a.defId));
        expect(g?.id.startsWith(b.location), `${b.id} lives at ${b.location}`).toBe(true);
      }
    }
  });

  it('every quest encounter and gallery flag has a spawn script; held shrines have wardens', () => {
    for (const q of QUEST_LIST) {
      for (const s of q.steps) {
        for (const o of s.objectives) {
          if (o.type === 'encounter') {
            const e = ENCOUNTERS.find((x) => x.id === o.id);
            expect(e, o.id).toBeTruthy();
            const total = e!.waves.reduce((n, w) => n + w.groups.reduce((m, g) => m + g.count, 0), 0);
            expect(total, o.id).toBeGreaterThanOrEqual(o.kills ?? 1);
          }
        }
      }
    }
    for (const f of ['rootvault_g1', 'rootvault_g2', 'rootvault_g3', 'gull_rigging', 'gull_deck', 'gull_gundeck']) {
      expect(GALLERIES.some((g) => g.id === f), f).toBe(true);
    }
    for (const g of Object.values(HELD_BY)) expect(AMBIENT_SPAWNS.some((a) => a.id === g), g).toBe(true);
  });
});
