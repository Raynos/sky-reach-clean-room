import { describe, expect, it } from 'vitest';
import { ENEMY_DEFS } from '../../src/game/data/enemies';
import { BOUNTIES, MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { makeHarness } from './helpers';

describe('bounty board', () => {
  it('has one bounty per named elite', () => {
    const elites = ['butterhorn', 'meg', 'jory', 'tollkeeper', 'mothergloom', 'sunscale', 'pell', 'skyrender', 'ember', 'gale', 'echo'];
    for (const e of elites) expect(BOUNTIES.some((b) => b.defIds?.includes(`elite_${e}`)), e).toBe(true);
  });

  it('offers 3, rotates the turned-in slot, and refreshes with level', () => {
    const h = makeHarness({ seed: 3 });
    const { rpg } = h;
    let board = rpg.bounties.list();
    expect(board.length).toBe(3);
    expect(new Set(board.map((b) => b.id)).size).toBe(3);
    for (const b of board) {
      const def = BOUNTIES.find((x) => x.id === b.id)!;
      expect(def.minLevel).toBeLessThanOrEqual(1);
    }
    expect(rpg.npcMarker('wick')).toBe('available');
    const target = board[0];
    const def = BOUNTIES.find((x) => x.id === target.id)!;
    expect(rpg.bounties.accept(target.id).ok).toBe(true);
    expect(rpg.bounties.turnIn(target.id).ok).toBe(false);
    for (let i = 0; i < def.count; i++) h.kill(def.defIds![0], 'goat', 1); // kind irrelevant: defId matches
    board = rpg.bounties.list();
    expect(board[0]).toMatchObject({ id: target.id, done: true });
    expect(rpg.npcMarker('wick')).toBe('turnin');

    // turn in through Wick's dialog
    h.bus.emit('npcTalked', { npcId: 'wick' });
    const choice = rpg.dialog.current!.choices.find((c) => c.id === `bounty_turnin:${target.id}`)!;
    expect(choice.kind).toBe('turnin');
    const marks = rpg.marks;
    const others = board.slice(1).map((b) => b.id);
    rpg.dialog.choose(choice.id);
    expect(rpg.marks).toBe(marks + def.marks);
    board = rpg.bounties.list();
    expect(board.length).toBe(3);
    expect(board[0].id).not.toBe(target.id);
    expect(board.slice(1).map((b) => b.id)).toEqual(others);

    // out-grow the low band: unaccepted offers re-roll
    rpg.dev.setLevel(10);
    for (const b of rpg.bounties.list()) {
      const d = BOUNTIES.find((x) => x.id === b.id)!;
      expect(d.maxLevel).toBeGreaterThanOrEqual(10);
    }
    rpg.dispose();
  });

  it('posts older hunts again after homecoming without removing accepted contracts', () => {
    const { rpg } = makeHarness();
    try {
      rpg.dev.setLevel(12);
      expect(rpg.bounties.eligible(12).some((b) => b.id === 'b_butterhorn')).toBe(false);
      const taken = rpg.bounties.list()[0];
      expect(rpg.bounties.accept(taken.id).ok).toBe(true);
      for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
      expect(rpg.bounties.eligible(12)).toEqual(BOUNTIES);
      expect(rpg.bounties.list().find((b) => b.id === taken.id)?.accepted).toBe(true);
    } finally {
      rpg.dispose();
    }
  });

  it.each(BOUNTIES)('accepts, tracks and pays $title only when the proof is in', (contract) => {
    const h = makeHarness();
    const { rpg } = h;
    try {
      rpg.dev.setLevel(12);
      for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
      expect(rpg.bounties.eligible(rpg.level)).toContain(contract);
      // Put the specified eligible poster in the offer slot, then use Wick's normal choices.
      rpg.core.state.bounties.board = [{ id: contract.id, accepted: false, have: 0 }];
      rpg.dialog.open('wick');
      const poster = `bounty_accept:${contract.id}`;
      expect(rpg.dialog.choose('bounty')?.choices.map(({ id }) => id)).toContain(poster);
      rpg.dialog.choose(poster);
      rpg.dialog.choose(`bounty_track:${contract.id}`);
      expect(rpg.bounties.tracked).toMatchObject({ id: contract.id, have: 0, need: contract.count });

      const inhabitant = Object.values(ENEMY_DEFS).find((enemy) => contract.defIds?.includes(enemy.id) || contract.kinds?.includes(enemy.kind))!;
      const other = Object.values(ENEMY_DEFS).find((enemy) => enemy.rank === 'normal' &&
        !contract.defIds?.includes(enemy.id) && !contract.kinds?.includes(enemy.kind))!;
      h.kill(other.id, other.kind, contract.minLevel);
      h.kill(inhabitant.id, inhabitant.kind, contract.minLevel, { rank: inhabitant.rank, byPlayer: false });
      expect(rpg.bounties.tracked?.have).toBe(0);
      expect(rpg.bounties.turnIn(contract.id).ok).toBe(false);

      for (let i = 0; i < contract.count; i++) {
        h.kill(inhabitant.id, inhabitant.kind, contract.minLevel, { rank: inhabitant.rank });
        expect(rpg.bounties.tracked).toMatchObject({ have: i + 1, done: i + 1 === contract.count });
      }
      rpg.save();
      const continued = makeHarness({ storage: h.storage }).rpg;
      try {
        expect(continued.bounties.tracked?.tracker?.hint).toBe('kitewick_bounty');
        const takePayment = `bounty_turnin:${contract.id}`;
        const marks = continued.marks;
        expect(continued.dialog.open('wick')?.choices.map(({ id }) => id)).toContain(takePayment);
        continued.dialog.choose(takePayment);
        expect(continued.marks).toBe(marks + contract.marks);
        expect(continued.bounties.tracked).toBeNull();
        expect(continued.bounties.turnIn(contract.id).ok).toBe(false);
        expect(continued.marks).toBe(marks + contract.marks);
      } finally {
        continued.dispose();
      }
    } finally {
      rpg.dispose();
    }
  });
});
