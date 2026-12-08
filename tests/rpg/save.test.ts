import { describe, expect, it } from 'vitest';
import { Emitter, type GameEvents } from '../../src/core/events';
import { deserialize, memoryStorage, SAVE_KEY } from '../../src/game/rpg/save';
import { SAVE_VERSION } from '../../src/game/rpg/state';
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
});
