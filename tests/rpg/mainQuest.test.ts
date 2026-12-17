import { describe, expect, it } from 'vitest';
import { MAIN_QUEST_IDS, QUESTS } from '../../src/game/data/quests';
import { BAG_CAPACITY } from '../../src/game/rpg/inventory';
import { makeHarness } from './helpers';

describe('main quest "The Stolen Wind", driven purely by bus events', () => {
  it('can be completed start to finish, every step advancing', () => {
    const h = makeHarness({ seed: 42 });
    const { rpg, bus } = h;
    const step = () => {
      const t = rpg.trackedQuest;
      return t ? `${t.id}/${QUESTS[t.id].steps[t.stepIndex].id}` : null;
    };
    const visited: string[] = [];
    const expectStep = (s: string) => {
      expect(step()).toBe(s);
      visited.push(s);
    };
    const talk = (npcId: string) => bus.emit('npcTalked', { npcId });
    const reach = (id: string) => bus.emit('locationReached', { id });
    const interact = (id: string) => bus.emit('interacted', { id });
    const flag = (f: string, count?: number) => bus.emit('questFlag', { flag: f, count });

    // ── mq01 auto-starts on a new game
    expect(h.events('questStarted')).toContainEqual({ questId: 'mq01', title: 'A Step Into Sky' });
    expect(rpg.equipped.board?.itemId).toBe('board_plank');
    expect(rpg.equipped.melee?.itemId).toBe('fan_reed');
    expectStep('mq01/oda');
    talk('oda');
    expect(rpg.dialog.current?.lines[0]).toMatch(/new Reachwarden/);
    expect(rpg.equipped.melee?.itemId).toBe('fan_reed');
    expectStep('mq01/goats');
    h.kill('goat', 'goat', 1, { spawnId: 'elsewhere' });
    expect(rpg.trackedQuest?.objectives[0]).toMatchObject({ have: 0, need: 1, done: false });
    h.kill('goat', 'goat', 1, { spawnId: 'westgate_duel' });
    expectStep('mq01/bridges');
    reach('kitewick');
    expectStep('mq01/maren');
    talk('maren');
    expect(rpg.level).toBe(2);

    // ── mq02
    expect(QUESTS.mq01 && rpg.quests.isComplete('mq01')).toBe(true);
    expectStep('mq02/tam');
    talk('tam');
    expectStep('mq02/patch');
    expect(rpg.dialog.current?.lines).toEqual([
      'Brisa gave it away again? Keep it. Pick any patch. If you’ve road pay to spend, I can fit the plank for tighter turns or a longer glide.',
    ]);
    expect(rpg.dialog.current?.choices[0]?.id).toBe('patch:orchard');
    rpg.dialog.close();
    talk('tam');
    expect(rpg.dialog.current?.lines).toEqual(['Which patch do you want?']);
    rpg.dialog.choose('patch:courier');
    expect(rpg.boardPatch).toBe('courier');
    expect(rpg.dialog.current?.lines.at(-1)).toMatch(/broken lines at Goatfell/);
    expectStep('mq02/glass');
    interact('windglass_line_1');
    interact('windglass_line_2');
    for (let i = 0; i < 3; i++) h.kill('wisp', 'wisp', 2);
    expect(rpg.has('windglass', 5)).toBe(true);
    expectStep('mq02/return');
    talk('tam');
    expect(rpg.unlocked('threaded_line')).toBe(true);
    expect(rpg.equipped.board?.itemId).toBe('board_plank');
    expectStep('mq02/mount');
    flag('first_road_drawn');
    flag('first_road_passenger');

    // ── mq03
    expectStep('mq03/roads');
    flag('glowbridge_ridden');
    flag('windriver_ridden');
    flag('updraft_ridden');
    reach('windfall_lookout');
    expectStep('mq03/pim');
    talk('pim');

    // ── mq04
    expectStep('mq04/raid');
    expect(h.events('encounterRequested')).toContainEqual({ id: 'windfall_raid' });
    expect(rpg.pendingEncounters).toEqual(['windfall_raid']);
    h.kill('goat', 'goat', 4); // a kill outside the raid does not count
    expect(rpg.trackedQuest?.objectives[0].have).toBe(0);
    for (let i = 0; i < 6; i++) h.kill('kite_raider', 'kiteRaider', 4, { spawnId: 'windfall_raid' });
    expect(rpg.has('pirate_orders')).toBe(true);
    expectStep('mq04/ilse');
    talk('ilse');
    expect(rpg.unlocked('gust')).toBe(true);
    expect(rpg.equipped.melee?.itemId).toBe('fan_gale');
    expectStep('mq04/corwin');
    talk('corwin');
    expect(rpg.weapon('ranged')?.maxPumps).toBe(3);
    expectStep('mq04/kites');
    for (let i = 0; i < 2; i++) flag('kite_target_shot');
    expectStep('mq04/kites');
    flag('kite_target_shot');
    expectStep('mq04/orders');
    talk('corwin');
    expect(rpg.has('pirate_orders')).toBe(false);

    // ── mq05
    expectStep('mq05/anchorhold');
    reach('anchorhold');
    expectStep('mq05/entrance');
    reach('rootvault_entrance');
    expectStep('mq05/galleries');
    flag('rootvault_g1');
    flag('rootvault_g2');
    flag('rootvault_g3');
    expectStep('mq05/keelwarden');
    h.kill('boss_keelwarden', 'keelwarden', 6, { rank: 'boss' });
    expect(rpg.has('glaive_keel')).toBe(true); // guaranteed signature drop
    expectStep('mq05/chime');
    interact('chime_depths');
    expect(rpg.has('chime_depths')).toBe(true);

    // ── mq06
    expectStep('mq06/nan');
    talk('nan');
    expectStep('mq06/gloomwings');
    h.kill('gloomwing', 'gloomwing', 6, { spawnId: 'elsewhere' }); // wrong area: ignored
    expect(rpg.trackedQuest?.objectives[0].have).toBe(0);
    for (let i = 0; i < 8; i++) h.kill('gloomwing', 'gloomwing', 6, { spawnId: 'sunken_belfry_a' });
    expectStep('mq06/bell');
    interact('belfry_bell');
    expect(rpg.unlocked('great_updraft')).toBe(true);

    // ── mq07
    expectStep('mq07/land');
    flag('mossback_landed');
    expectStep('mq07/suli');
    talk('suli');
    expectStep('mq07/boarding');
    expect(h.events('encounterRequested')).toContainEqual({ id: 'mossback_boarding' });
    bus.emit('encounterCleared', { id: 'mossback_boarding' });
    expectStep('mq07/gifts');
    talk('suli');
    expect(rpg.has('chime_tides')).toBe(true);
    expect(rpg.has('hawk_paper')).toBe(true);

    // ── mq08
    expectStep('mq08/dock');
    reach('heights_dock');
    expectStep('mq08/tides');
    talk('maren');
    expect(rpg.flag('kitewick_launch_ready')).toBe(1);
    expectStep('mq08/launch');
    flag('kitewick_launched');
    expectStep('mq08/hesk');
    talk('hesk');
    expectStep('mq08/shrines');
    interact('shrine_ember');
    interact('shrine_echo');
    expectStep('mq08/shrines');
    interact('shrine_gale');
    expect(rpg.unlocked('cinder_gull')).toBe(true);
    expect(rpg.flag('stormwall_thinned')).toBe(1);
    expect(rpg.shrineOrder).toEqual(['ember', 'echo', 'gale']);
    expectStep('mq08/report');
    flag('kitewick_broadside');

    // ── mq09
    expectStep('mq09/rigging');
    flag('gull_rigging');
    expectStep('mq09/deck');
    flag('gull_deck');
    expectStep('mq09/gundeck');
    flag('gull_gundeck');
    expectStep('mq09/grask');
    h.kill('boss_grask', 'grask', 10, { rank: 'boss' });
    expect(rpg.has('glaive_tempest')).toBe(true);
    expectStep('mq09/chime');
    interact('chime_gale');

    // ── mq10
    expectStep('mq10/crown');
    reach('storm_crown');
    expectStep('mq10/windheart');
    interact('windheart');
    expectStep('mq10/vane');
    for (let i = 0; i < 3; i++) flag('zephra_lock');
    h.kill('boss_zephra', 'zephra', 12, { rank: 'boss', byPlayer: false });
    expectStep('mq10/vane');
    h.kill('boss_vane', 'vane', 12, { rank: 'boss', knockedOff: true });
    expect(rpg.flag('boss_defeated:vane')).toBe(1);
    expect(rpg.has('fan_dawn')).toBe(true);
    expectStep('mq10/homeward');
    flag('kitewick_home');
    expectStep('mq10/epilogue');
    talk('oda');
    expect(rpg.dialog.current?.lines.join(' ')).toMatch(/Show me where to put my feet/);
    expectStep('mq10/last_ride');
    flag('oda_last_ride');

    // ── done
    for (const id of MAIN_QUEST_IDS) expect(rpg.quests.isComplete(id), id).toBe(true);
    expect(rpg.trackedQuest).toBeNull();
    expect(rpg.has('hawk_gilded')).toBe(true);
    const totalSteps = MAIN_QUEST_IDS.reduce((n, id) => n + QUESTS[id].steps.length, 0);
    expect(new Set(visited).size).toBe(totalSteps);
    const stepEvents = h.events('questStepChanged') as { questId: string }[];
    expect(stepEvents.filter((e) => e.questId.startsWith('mq')).length).toBe(totalSteps);
    expect(h.events('questCompleted').length).toBe(10);
    rpg.dispose();
  });

  it('does not let a turn-in talk skip unfinished work', () => {
    const h = makeHarness();
    h.bus.emit('npcTalked', { npcId: 'oda' });
    h.bus.emit('npcTalked', { npcId: 'maren' }); // before goats / bridges
    expect(h.rpg.trackedQuest?.stepTitle).toBe('A ram on the shoulder');
    expect(h.rpg.npcMarker('maren')).toBeNull(); // her talk step is not current yet
    h.rpg.dispose();
  });

  it.each([
    ['ember', 'echo', 'gale'],
    ['ember', 'gale', 'echo'],
    ['echo', 'ember', 'gale'],
    ['echo', 'gale', 'ember'],
    ['gale', 'ember', 'echo'],
    ['gale', 'echo', 'ember'],
  ])('lets the player light %s, %s, then %s and remembers the choice on Continue', (first, second, third) => {
    const a = makeHarness();
    for (const id of MAIN_QUEST_IDS.slice(0, 7)) a.rpg.dev.completeQuest(id);
    a.bus.emit('locationReached', { id: 'heights_dock' });
    a.bus.emit('npcTalked', { npcId: 'maren' });
    a.bus.emit('questFlag', { flag: 'kitewick_launched' });
    a.bus.emit('npcTalked', { npcId: 'hesk' });
    const light = (shrine: string) => a.bus.emit('interacted', { id: `shrine_${shrine}` });
    light(first);
    light(first);
    light(second);
    expect(a.rpg.shrineOrder).toEqual([first, second]);
    expect(a.rpg.flag('stormwall_thinned')).toBe(0);
    light(third);
    expect(a.rpg.flag('stormwall_thinned')).toBe(1);
    a.rpg.save();
    a.rpg.dispose();

    const b = makeHarness({ storage: a.storage });
    expect(b.rpg.shrineOrder).toEqual([first, second, third]);
    expect(b.rpg.trackedQuest?.stepTitle).toBe('Bring Kitewick alongside');
    b.rpg.dispose();
  });

  it('reserves finds and guaranteed slivers through a full pack, cloud kills and Continue', () => {
    const a = makeHarness({ rng: () => 0.999 });
    a.autoCollect = false;
    while (a.rpg.inventory.used() < BAG_CAPACITY) a.rpg.dev.give('fan_paper');
    a.bus.emit('locationReached', { id: 'orchard1' });
    a.bus.emit('questFlag', { flag: 'starter_ram_reversal' });
    a.bus.emit('locationReached', { id: 'kitewick' });
    a.rpg.dialog.open('maren');
    expect(a.rpg.level).toBe(2);
    a.rpg.dialog.open('tam');
    a.rpg.dialog.choose('patch:gull');
    a.bus.emit('interacted', { id: 'windglass_line_1' });
    a.bus.emit('interacted', { id: 'windglass_line_1' });
    a.bus.emit('interacted', { id: 'windglass_line_2' });
    expect(a.rpg.inventory.count('windglass')).toBe(2);
    a.kill('wisp', 'wisp', 2, { knockedOff: true });
    expect(a.rpg.inventory.count('windglass')).toBe(3);
    expect(a.rpg.shop.sell('windglass').ok).toBe(false);
    a.rpg.save();
    a.rpg.dispose();

    const b = makeHarness({ rng: () => 0.999, storage: a.storage });
    expect(b.rpg.boardPatch).toBe('gull');
    expect(b.rpg.inventory.count('windglass')).toBe(3);
    b.bus.emit('interacted', { id: 'windglass_line_1' });
    b.kill('wisp', 'wisp', 2, { knockedOff: true });
    b.kill('wisp', 'wisp', 2, { knockedOff: true });
    expect(b.rpg.inventory.count('windglass')).toBe(5);
    b.rpg.dialog.open('tam');
    expect(b.rpg.unlocked('threaded_line')).toBe(true);
    expect(b.rpg.inventory.count('windglass')).toBe(0);
    expect(b.rpg.inventory.used()).toBe(BAG_CAPACITY);
    expect(b.rpg.equipped.board?.itemId).toBe('board_plank');
    b.rpg.dispose();
  });

  it('dev.completeStep walks the main quest too', () => {
    const h = makeHarness();
    for (let i = 0; i < 200 && !h.rpg.quests.isComplete('mq10'); i++) h.rpg.dev.completeStep();
    for (const id of MAIN_QUEST_IDS) expect(h.rpg.quests.isComplete(id)).toBe(true);
    h.rpg.dispose();
  });
});
