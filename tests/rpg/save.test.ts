import { describe, expect, it } from 'vitest';
import { Emitter, type GameEvents } from '../../src/core/events';
import {
  deserialize, DIRECTOR_KEY, DIRECTOR_VERSION, memoryStorage, newerSave,
  readSavePair, SAVE_KEY, serialize, writeSavePair,
} from '../../src/game/rpg/save';
import { newState, SAVE_VERSION } from '../../src/game/rpg/state';
import { makeHarness } from './helpers';

describe('save / load', () => {
  it('round-trips through storage', () => {
    const storage = memoryStorage();
    const a = makeHarness({ storage });
    const { rpg, bus } = a;
    bus.emit('npcTalked', { npcId: 'oda' });
    for (let i = 0; i < 2; i++) a.kill('goat', 'goat', 1);
    rpg.dev.give('windglass', 7);
    rpg.dev.addMarks(33);
    rpg.dev.setLevel(4);
    rpg.dev.give('fan_hornrib');
    rpg.equip('fan_hornrib');
    rpg.collect('chime', 'chime_orchard');
    rpg.unlockShrine('kitewick');
    rpg.bounties.accept(rpg.bounties.list()[1].id);
    bus.emit('questFlag', { flag: 'board_mounted' });
    a.autoCollect = false;
    a.kill('wisp', 'wisp', 4); // pending loot is kept
    rpg.save();
    expect(storage.data.has(SAVE_KEY)).toBe(true);
    rpg.dispose();

    const b = makeHarness({ storage, bus: new Emitter<GameEvents>() });
    const r2 = b.rpg;
    expect(r2.level).toBe(4);
    expect(r2.xp).toBe(rpg.xp);
    expect(r2.marks).toBeGreaterThanOrEqual(rpg.marks); // + uncollected loot marks
    expect(r2.inventory.count('windglass')).toBeGreaterThanOrEqual(7);
    expect(r2.equipped.melee?.itemId).toBe('fan_hornrib');
    expect(r2.trackedQuest).toEqual(rpg.trackedQuest);
    expect(r2.trackedQuest?.objectives[0].have).toBe(2);
    expect(r2.hasCollected('chime', 'chime_orchard')).toBe(true);
    expect(r2.lastShrine).toBe('kitewick');
    expect(r2.bounties.list()).toEqual(rpg.bounties.list());
    expect(r2.flag('board_mounted')).toBe(1);
    // progress continues after load
    b.kill('goat', 'goat', 1);
    b.kill('goat', 'goat', 1);
    expect(r2.trackedQuest?.stepTitle).toBe('Cross the rope bridges');
    r2.dispose();
  });

  it('autosaves after changes and reset() starts over', () => {
    const storage = memoryStorage();
    const h = makeHarness({ storage });
    storage.data.clear();
    h.rpg.dev.addMarks(10);
    for (let i = 0; i < 7; i++) h.rpg.update(0.25);
    expect(storage.data.has(SAVE_KEY)).toBe(false);
    h.rpg.update(0.25);
    expect(storage.data.has(SAVE_KEY)).toBe(true);
    h.bus.emit('npcTalked', { npcId: 'oda' });
    h.rpg.reset();
    expect(h.rpg.quests.isActive('mq01')).toBe(true);
    expect(h.rpg.trackedQuest?.stepIndex).toBe(0);
    expect(h.rpg.equipped.melee).toBeNull();
    h.rpg.dispose();
  });

  it('rejects garbage and future versions, drops unknown ids', () => {
    expect(deserialize('not json')).toBeNull();
    expect(deserialize(JSON.stringify({ v: 99 }))).toBeNull();
    const s = deserialize(JSON.stringify({ v: SAVE_VERSION, xp: 400, slots: [{ itemId: 'nope', count: 1 }, { itemId: 'windglass', count: 3 }] }))!;
    expect(s.level).toBe(3);
    expect(s.slots).toEqual([{ itemId: 'windglass', count: 3 }]);
  });

  it('translates v2 indices and interaction bits by objective identity', () => {
    const s = deserialize(JSON.stringify({
      v: 2,
      quests: {
        active: [{ id: 'mq05', step: 2, progress: [1, 0, 1] }, { id: 'sq_lanterns', step: 1, progress: [20] }],
        completed: ['mq01', 'mq02', 'mq03', 'mq04'],
        tracked: 'sq_lanterns',
      },
    }))!;
    const saved = JSON.parse(serialize(s));
    expect(saved.quests.active).toEqual([
      { id: 'mq05', stepId: 'galleries', progress: { 'flag:rootvault_g1': 1, 'flag:rootvault_g2': 0, 'flag:rootvault_g3': 1 } },
      {
        id: 'sq_lanterns', stepId: 'light',
        progress: { 'interact:lantern_1,lantern_2,lantern_3,lantern_4,lantern_5': ['lantern_3', 'lantern_5'] },
      },
    ]);
    expect(deserialize(JSON.stringify(saved))?.quests).toEqual(s.quests);
  });

  it('loads both payloads after a write is interrupted and leaves a newer pair untouched', () => {
    const st = memoryStorage();
    const director = { v: DIRECTOR_VERSION as typeof DIRECTOR_VERSION, world: 'stamp', savedAt: 0, discovered: [], cleared: [], at: 'westgate' };
    const original = serialize(newState());
    expect(writeSavePair(st, original, director)).toBe(true);
    const updated = serialize({ ...newState(), xp: 123 });
    const blocked = { ...st, setItem(key: string, value: string) {
      if (key === DIRECTOR_KEY) throw new Error('interrupted');
      st.setItem(key, value);
    } };
    expect(writeSavePair(blocked, updated, { ...director, at: 'kitewick' })).toBe(false);
    const pair = readSavePair(st);
    expect(deserialize(pair.rpg)?.xp).toBe(123);
    expect(JSON.parse(pair.director!).at).toBe('kitewick');
    const newer = JSON.stringify({ ...director, v: DIRECTOR_VERSION + 1 });
    st.setItem(DIRECTOR_KEY, newer);
    expect(newerSave(st)).toBe(true);
    expect(readSavePair(st)).toEqual({ rpg: null, director: null });
    expect(writeSavePair(st, original, director)).toBe(false);
    expect(st.getItem(DIRECTOR_KEY)).toBe(newer);
  });
});
