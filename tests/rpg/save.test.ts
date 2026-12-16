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
    a.kill('goat', 'goat', 1, { spawnId: 'westgate_duel' });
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
    expect(r2.flag('starter_ram')).toBe(1);
    expect(r2.hasCollected('chime', 'chime_orchard')).toBe(true);
    expect(r2.lastShrine).toBe('kitewick');
    expect(r2.bounties.list()).toEqual(rpg.bounties.list());
    expect(r2.flag('board_mounted')).toBe(1);
    // progress continues after load
    b.bus.emit('locationReached', { id: 'kitewick' });
    expect(r2.trackedQuest?.stepTitle).toBe('Meet the Reeve');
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
    expect(h.rpg.equipped.melee?.itemId).toBe('fan_reed');
    expect(h.rpg.equipped.board?.itemId).toBe('board_plank');
    h.rpg.dispose();
  });

  it('retries an interrupted autosave after storage is available again', () => {
    const saved = memoryStorage();
    let blocked = true;
    const storage = { ...saved, setItem(key: string, value: string) {
      if (blocked) throw new Error('temporarily unavailable');
      saved.setItem(key, value);
    } };
    const { rpg } = makeHarness({ storage });
    rpg.dev.addMarks(22);
    for (let i = 0; i < 8; i++) rpg.update(0.25);
    expect(saved.getItem(SAVE_KEY)).toBeNull();
    blocked = false;
    for (let i = 0; i < 8; i++) rpg.update(0.25);
    expect(deserialize(saved.getItem(SAVE_KEY))?.marks).toBe(rpg.marks);
    rpg.dispose();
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

  it('keeps old ram credit, better equipment and pending glass while retrofitting the starter kit', () => {
    const st = memoryStorage();
    st.setItem(SAVE_KEY, JSON.stringify({
      v: 2, xp: 90,
      equipped: { melee: 'fan_paper' },
      quests: { active: [{ id: 'mq01', step: 1, progress: [1] }], tracked: 'mq01' },
      uncollected: { items: [{ itemId: 'windglass', count: 3 }], marks: 7 },
    }));
    const a = makeHarness({ storage: st });
    expect(a.rpg.equipped.melee?.itemId).toBe('fan_paper');
    expect(a.rpg.equipped.board?.itemId).toBe('board_plank');
    expect(a.rpg.trackedQuest?.stepTitle).toBe('Cross to Kitewick');
    expect(a.rpg.inventory.count('windglass')).toBe(3);
    expect(a.rpg.marks).toBe(32);
    a.rpg.save();
    a.rpg.dispose();
    const b = makeHarness({ storage: st });
    expect(b.rpg.inventory.count('windglass')).toBe(3);
    expect(b.rpg.inventory.count('board_plank')).toBe(0);
    expect(b.rpg.marks).toBe(32);
    b.rpg.dispose();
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

  it('maps legacy aggregate Crown counts to the first locks and honours a finished encounter', () => {
    const locks = deserialize(JSON.stringify({
      v: 2,
      quests: { active: [{ id: 'mq10', step: 2, progress: [0, 2] }] },
    }));
    expect(locks?.flags).toMatchObject({ crown_phase: 2, crown_locks: 0b011, zephra_lock: 2 });
    const cleared = deserialize(JSON.stringify({
      v: 2,
      flags: { 'boss_defeated:vane': 1, zephra_lock: 1 },
      quests: { active: [{ id: 'mq10', step: 2, progress: [0, 1] }] },
    }));
    expect(cleared?.flags).toMatchObject({ crown_phase: 3, crown_locks: 0b111, zephra_freed: 1, zephra_lock: 3 });
    expect(cleared?.quests.active[0].progress[0]).toBe(1);
  });
});
