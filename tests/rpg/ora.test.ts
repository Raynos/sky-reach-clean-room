import { describe, expect, it } from 'vitest';
import { CHIME_RUMOURS } from '../../src/game/data/chimeRumours';
import { MAIN_QUEST_IDS } from '../../src/game/data/quests';
import { CHIME_NOTE, CHIME_QUEST } from '../../src/game/rpg/ora';
import { makeHarness } from './helpers';

describe('Ora’s wind-chime notes', () => {
  it('offers free, optional leads for unclaimed chimes and remembers just the latest one on Continue', () => {
    const { rpg, storage } = makeHarness();
    try {
      rpg.dev.completeQuest('mq01');
      expect(rpg.dialog.open('ora')?.choices.map(c => c.id)).not.toContain('chime_rumours');
      expect(rpg.dialog.choose(`accept:${CHIME_QUEST}`)?.choices.map(c => c.id))
        .toEqual(expect.arrayContaining(['chime_rumours', 'shop:ora']));
      rpg.collect('chime', 'chime_23');
      const marks = rpg.marks, xp = rpg.xp;
      const tracked = rpg.trackedActivity?.id;
      expect(rpg.dialog.choose('chime_rumours')?.choices.map(c => c.id))
        .toEqual(['chime_where:village', 'chime_where:gates', 'chime_back']);
      expect(rpg.dialog.choose('chime_where:low')?.npcId).toBe('ora');
      expect(rpg.oraChimeNote).toBeNull();
      expect(rpg.dialog.choose('chime_where:village')?.lines[0]).toMatch(/Millstone/);
      expect(rpg.flag(CHIME_NOTE)).toBe(24);
      expect(rpg.dialog.choose('chime_another:village')?.lines[0]).toMatch(/Lanternwood/);
      expect(rpg.flag(CHIME_NOTE)).toBe(25);
      expect(rpg.dialog.choose('chime_back')?.choices.map(c => c.id)).toContain('shop:ora');
      expect(rpg.marks).toBe(marks);
      expect(rpg.xp).toBe(xp);
      expect(rpg.trackedActivity?.id).toBe(tracked);
      expect(rpg.questLog.find(q => q.id === CHIME_QUEST)?.step?.hint).toBeNull();
      rpg.save();
    } finally {
      rpg.dispose();
    }
    const { rpg: continued } = makeHarness({ storage });
    try {
      expect(continued.oraChimeNote?.line).toMatch(/Lanternwood/);
      continued.collect('chime', 'chime_25');
      expect(continued.oraChimeNote).toBeNull();
      expect(continued.questLog.find(q => q.id === CHIME_QUEST)?.step?.objectives[0])
        .toMatchObject({ have: 2, need: 5, done: false });
    } finally {
      continued.dispose();
    }
  });

  it('keeps the return step and reward distinct, with later hearsay opening through travel', () => {
    const { rpg } = makeHarness();
    try {
      rpg.dev.completeQuest('mq01');
      rpg.quests.accept(CHIME_QUEST);
      for (const id of [23, 24, 25, 29, 30]) rpg.collect('chime', `chime_${id}`);
      expect(rpg.questLog.find(q => q.id === CHIME_QUEST)?.step).toMatchObject({
        stepTitle: 'Return to Ora', hint: 'kitewick_square', objectives: [{ done: false }],
      });
      expect(rpg.has('charm_pocket_bell')).toBe(false);
      rpg.dialog.open('ora');
      expect(rpg.has('charm_pocket_bell')).toBe(true);
      rpg.unlockShrine('fisher_cove');
      rpg.unlockShrine('heights_dock');
      rpg.dialog.open('ora');
      expect(rpg.dialog.choose('chime_rumours')?.choices.map(c => c.id)).toEqual([
        'chime_where:gates', 'chime_where:low', 'chime_where:heights', 'chime_back',
      ]);
      expect(rpg.dialog.choose('chime_where:low')?.lines[0]).toMatch(/Driftwood Shoal/);
      rpg.unlockShrine('storm_crown');
      expect(rpg.dialog.choose('chime_rumours')?.choices.map(c => c.id)).toContain('chime_where:rim');
      for (const { chime } of CHIME_RUMOURS) rpg.collect('chime', `chime_${chime}`);
      expect(rpg.dialog.open('ora')?.choices.map(c => c.id)).not.toContain('chime_rumours');
      expect(rpg.oraChimeNote).toBeNull();
    } finally {
      rpg.dispose();
    }
  });

  it('leaves a vacant postgame tracker free until the rider asks for the Chime-Collector marker', () => {
    const { rpg, storage } = makeHarness();
    try {
      for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
      expect(rpg.trackedQuest).toBeNull();
      expect(rpg.quests.accept(CHIME_QUEST)).toBe(true);
      expect(rpg.trackedQuest).toBeNull();
      rpg.quests.track(CHIME_QUEST);
      rpg.save();
    } finally {
      rpg.dispose();
    }
    const { rpg: continued } = makeHarness({ storage });
    try {
      expect(continued.trackedQuest?.id).toBe(CHIME_QUEST);
    } finally {
      continued.dispose();
    }
  });
});
