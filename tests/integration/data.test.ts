import { describe, expect, it } from 'vitest';
import { ENEMY_DEFS } from '../../src/game/data/enemies';
import { ITEMS } from '../../src/game/data/items';
import { KIND_DROPS, RARE_DROPS, SIGNATURE_DROPS } from '../../src/game/data/loot';
import { BOUNTIES, HAPPENINGS, QUEST_LIST } from '../../src/game/data/quests';
import { killMatches } from '../../src/game/rpg/quests';

const defs = Object.values(ENEMY_DEFS);
const kinds = new Set(defs.map((d) => d.kind));

/** Every kill objective in quests, bounties and happenings. */
function killObjectives(): { where: string; defIds?: string[]; kinds?: string[] }[] {
  const out: { where: string; defIds?: string[]; kinds?: string[] }[] = [];
  for (const q of QUEST_LIST) {
    for (const s of q.steps) for (const o of s.objectives) if (o.type === 'kill') out.push({ where: `${q.id}/${s.id}`, ...o });
  }
  for (const b of BOUNTIES) out.push({ where: b.id, defIds: b.defIds, kinds: b.kinds });
  for (const h of Object.values(HAPPENINGS)) if (h.objective.type === 'kill') out.push({ where: h.id, ...h.objective });
  return out;
}

describe('cross-layer ids', () => {
  it('every enemy def has a loot table (kind drops, rare extras, elite / boss signatures)', () => {
    for (const d of defs) {
      if (d.rank === 'normal') expect(KIND_DROPS[d.kind]?.length, d.id).toBeGreaterThan(0);
      if (d.rank === 'rare') {
        expect(KIND_DROPS[d.kind]?.length, d.id).toBeGreaterThan(0);
        expect(RARE_DROPS[d.id]?.length, d.id).toBeGreaterThan(0);
      }
      if (d.rank === 'elite' || d.rank === 'boss') expect(SIGNATURE_DROPS[d.id], d.id).toBeDefined();
    }
  });

  it('loot tables reference real defs, kinds and items', () => {
    for (const k of Object.keys(KIND_DROPS)) expect(kinds.has(k as never), k).toBe(true);
    for (const id of [...Object.keys(RARE_DROPS), ...Object.keys(SIGNATURE_DROPS)]) expect(ENEMY_DEFS[id], id).toBeDefined();
    for (const table of [...Object.values(KIND_DROPS), ...Object.values(RARE_DROPS), ...Object.values(SIGNATURE_DROPS)]) {
      for (const e of table ?? []) expect(ITEMS[e.item], e.item).toBeDefined();
    }
  });

  it('bosses drop their signature items for sure; Zephra drops nothing (she is freed)', () => {
    const sure = (id: string) => SIGNATURE_DROPS[id].filter((e) => e.chance >= 1).map((e) => e.item);
    expect(sure('boss_keelwarden')).toContain('glaive_keel');
    expect(sure('boss_grask')).toContain('glaive_tempest');
    expect(sure('boss_vane')).toContain('fan_dawn');
    expect(SIGNATURE_DROPS.boss_zephra).toEqual([]);
    expect(KIND_DROPS.brute?.some((e) => e.item === 'maul_anchor')).toBe(true);
    expect(KIND_DROPS.gunner?.some((e) => e.item === 'pistol_spark')).toBe(true);
  });

  it('kill objectives name real defs / kinds and none needs a Zephra kill', () => {
    for (const o of killObjectives()) {
      for (const id of o.defIds ?? []) {
        expect(ENEMY_DEFS[id], `${o.where}: ${id}`).toBeDefined();
        expect(id, o.where).not.toBe('boss_zephra');
      }
      for (const k of o.kinds ?? []) {
        expect(kinds.has(k as never), `${o.where}: ${k}`).toBe(true);
        expect(k, o.where).not.toBe('zephra');
      }
    }
  });

  it('every kill objective can be satisfied by some killable def', () => {
    const killable = defs.filter((d) => d.id !== 'boss_zephra');
    for (const o of killObjectives()) {
      const hit = killable.some((d) => killMatches(o, { defId: d.id, kind: d.kind, rank: d.rank }));
      expect(hit, o.where).toBe(true);
    }
  });

  it('rare variants and elites count for their base id; exact ids stay exact', () => {
    const k = (defId: string) => ({ defId, kind: ENEMY_DEFS[defId].kind, rank: ENEMY_DEFS[defId].rank });
    expect(killMatches({ defIds: ['gloomwing'] }, k('gloomwing_rare'))).toBe(true);
    expect(killMatches({ defIds: ['gloomwing'] }, k('elite_mothergloom'))).toBe(true);
    expect(killMatches({ defIds: ['stormcrow'] }, k('elite_skyrender'))).toBe(true);
    expect(killMatches({ defIds: ['goat_rare'] }, k('goat'))).toBe(false);
    expect(killMatches({ defIds: ['goat_rare'] }, k('elite_butterhorn'))).toBe(false);
    expect(killMatches({ defIds: ['elite_meg'] }, k('wisp'))).toBe(false);
    expect(killMatches({ defIds: ['boss_vane'] }, k('boss_zephra'))).toBe(false);
  });
});
