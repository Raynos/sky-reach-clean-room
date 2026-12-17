import { describe, expect, it } from 'vitest';
import { SIGHTINGS, HUNT_REWARD } from '../../src/game/data/sightings';
import { ENEMY_DEFS } from '../../src/game/data/enemies';
import { AMBIENT_SPAWNS } from '../../src/game/data/spawns';
import { makeHarness } from './helpers';

describe('Wick’s Twelve', () => {
  it('each lead points to one guaranteed member of the right species', () => {
    const rare = Object.values(ENEMY_DEFS).filter((d) => d.rank === 'rare');
    expect(SIGHTINGS.map((s) => s.defId).sort()).toEqual(rare.map((d) => d.id).sort());
    for (const s of SIGHTINGS) {
      expect(AMBIENT_SPAWNS.filter((a) => a.fromBounty === s.id)).toMatchObject([
        { id: s.spawn, defId: s.defId, count: 1, island: s.island, level: s.level },
      ]);
    }
  });

  it('pins each sighting via dialogue, returns to Wick, and gives one permanent reward through a reload', () => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      rpg.dev.setLevel(12);
      for (const [index, s] of SIGHTINGS.entries()) {
        const page = 'sightings:' + Math.floor(index / 4);
        expect(rpg.dialog.open('wick')?.choices.map(c => c.id)).toContain(page);
        rpg.dialog.choose(page);
        expect(rpg.dialog.choose('lead:' + s.id)?.lines).toContain(s.lead);
        expect(rpg.dialog.choose('hunt:' + s.id)).toBeNull();
        expect(rpg.bounties.tracked?.id).toBe(s.id);
        expect(rpg.bounties.wantsQuarry(s.id)).toBe(true);
        const def = ENEMY_DEFS[s.defId];
        h.kill(def.baseId, def.kind, s.level);
        expect(rpg.keepsakes.rareCount).toBe(index);
        h.kill(s.defId, def.kind, s.level, { rank: 'rare' });
        expect(rpg.keepsakes.rareCount).toBe(index + 1);
        expect(rpg.bounties.tracked?.done).toBe(true);
        rpg.dialog.open('wick');
        rpg.dialog.choose('bounty_turnin:' + s.id);
        rpg.dialog.close();
        expect(rpg.bounties.tracked).toBeNull();
      }
      rpg.save();
      const continued = makeHarness({ storage: h.storage }).rpg;
      try {
        expect(continued.npcMarker('wick')).toBe('turnin');
        expect(continued.dialog.open('wick')?.choices.map(c => c.id)).toContain('night_watch');
        continued.dialog.choose('night_watch');
        expect(continued.keepsakes.claimWatch()).toBe(false);
        expect(continued.core.inventory.owned(HUNT_REWARD)).toBe(1);
        if (continued.equipped.charm?.itemId !== HUNT_REWARD) expect(continued.equip(HUNT_REWARD).ok).toBe(true);
        continued.save();
        const again = makeHarness({ storage: h.storage }).rpg;
        expect(again.equipped.charm?.itemId).toBe(HUNT_REWARD);
        expect(again.keepsakes.claimWatch()).toBe(false);
        again.dispose();
      } finally { continued.dispose(); }
    } finally { rpg.dispose(); }
  });

  it('counts chance encounters once, hides unearned leads and never displaces a signed poster', () => {
    const { rpg } = makeHarness();
    try {
      rpg.keepsakes.earn('goat_rare');
      rpg.keepsakes.earn('goat_rare');
      expect(rpg.keepsakes.rareCount).toBe(1);
      expect(rpg.keepsakes.claimWatch()).toBe(false);
      expect(rpg.bounties.followLead('r_iron').ok).toBe(false);
      const board = rpg.core.state.bounties.board;
      for (const slot of board) rpg.bounties.accept(slot.id);
      board[0].have = 10;
      const signed = structuredClone(board);
      rpg.core.state.level = 12;
      expect(rpg.bounties.followLead('r_iron').ok).toBe(false);
      expect(board).toEqual(signed);
    } finally { rpg.dispose(); }
  });
});
