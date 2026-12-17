import { describe, expect, it } from 'vitest';
import { DIALOG } from '../../src/game/data/dialog';
import { ITEMS } from '../../src/game/data/items';
import { KIND_DROPS, RARE_DROPS, SIGNATURE_DROPS } from '../../src/game/data/loot';
import { NPCS } from '../../src/game/data/npcs';
import { HAPPENINGS, MAIN_QUEST_IDS, QUEST_LIST, SIDE_QUEST_IDS } from '../../src/game/data/quests';
import { SHOPS } from '../../src/game/data/shops';
import { makeHarness } from './helpers';

describe('content integrity', () => {
  it('every referenced item and npc exists', () => {
    const items = new Set(Object.keys(ITEMS));
    for (const q of QUEST_LIST) {
      if (q.giver) expect(NPCS[q.giver], q.id).toBeDefined();
      for (const it of q.rewards.items ?? []) expect(items.has(it.item), `${q.id} ${it.item}`).toBe(true);
      for (const s of q.steps) {
        for (const a of [...(s.onStart ?? []), ...(s.onComplete ?? []), ...(s.onFail ?? [])]) {
          if (a.do === 'giveItem' || a.do === 'takeItem') expect(items.has(a.item), `${q.id} ${a.item}`).toBe(true);
        }
        for (const o of s.objectives) {
          if (o.type === 'talk') expect(NPCS[o.npc], `${q.id} ${o.npc}`).toBeDefined();
          if (o.type === 'collect') expect(items.has(o.item)).toBe(true);
        }
      }
    }
    for (const t of [...Object.values(KIND_DROPS), ...Object.values(RARE_DROPS), ...Object.values(SIGNATURE_DROPS)]) {
      for (const d of t ?? []) expect(items.has(d.item), d.item).toBe(true);
    }
    for (const s of Object.values(SHOPS)) {
      expect(NPCS[s.npc]).toBeDefined();
      for (const e of s.entries) if (e.item) expect(items.has(e.item), e.item).toBe(true);
    }
    for (const n of Object.values(NPCS)) {
      expect(DIALOG[n.id], n.id).toBeDefined();
      expect(n.barks.length).toBeGreaterThan(1);
    }
    expect(SIDE_QUEST_IDS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('dialog & side quests', () => {
  it('offers, accepts and turns in a side quest through dialog', () => {
    const h = makeHarness({ seed: 2 });
    const { rpg, bus } = h;
    rpg.dev.completeQuest('mq01');
    expect(rpg.npcMarker('dell')).toBe('available');
    bus.emit('npcTalked', { npcId: 'dell' });
    const v = rpg.dialog.current!;
    expect(v.speaker).toBe('Dell Hobb');
    expect(v.lines[0]).toMatch(/catch a goat/);
    const accept = v.choices.find((c) => c.kind === 'accept')!;
    expect(accept.id).toBe('accept:sq_goats');
    rpg.dialog.choose(accept.id);
    expect(rpg.quests.isActive('sq_goats')).toBe(true);
    expect(rpg.trackedQuest?.id).toBe('mq02');
    rpg.quests.track('sq_goats');
    expect(rpg.trackedQuest?.id).toBe('sq_goats');
    expect(rpg.npcMarker('dell')).toBe('progress');
    for (let i = 0; i < 80 && !rpg.has('goat_bell', 3); i++) h.kill('goat', 'goat', 2);
    expect(rpg.inventory.count('goat_bell')).toBe(3); // stops dropping once enough
    expect(rpg.npcMarker('dell')).toBe('turnin');
    bus.emit('npcTalked', { npcId: 'dell' });
    expect(rpg.dialog.current!.lines[0]).toMatch(/Biscuit/);
    expect(rpg.quests.isComplete('sq_goats')).toBe(true);
    expect(rpg.has('maul_mallet')).toBe(true);
    expect(rpg.has('goat_bell')).toBe(false);
    expect(rpg.dialog.choose('bye')).toBeNull();
    rpg.dispose();
  });

  it('shop and chatter choices', () => {
    const h = makeHarness();
    const v = h.rpg.dialog.open('ora')!;
    expect(v.choices.map((c) => c.kind)).toContain('shop');
    const chat = h.rpg.dialog.choose('chat')!;
    expect(chat.lines.length).toBeGreaterThan(0);
    expect(h.rpg.dialog.choose('shop:ora')).toBeNull();
    h.rpg.dispose();
  });

  it('lets a rider who knows Threaded Line ask Dell about the two Millstone courses', () => {
    const { rpg } = makeHarness();
    rpg.dev.completeQuest('mq01');
    expect(rpg.dialog.open('dell')?.choices.map(({ id }) => id)).not.toContain('millstone_vane');
    rpg.core.unlock('threaded_line');
    const choices = rpg.dialog.open('dell')?.choices.map(({ id }) => id);
    expect(choices).toEqual(expect.arrayContaining(['accept:sq_goats', 'millstone_vane']));
    const explanation = rpg.dialog.choose('millstone_vane')?.lines.join(' ');
    expect(explanation).toContain('the hollow for letters');
    expect(explanation).toContain('Kitewick’s return vane');
    expect(rpg.flag('millstone_vane')).toBe(0);
    rpg.dispose();
  });

  it('timed courier run fails back to the giver when the clock runs out', () => {
    const h = makeHarness();
    const { rpg, bus } = h;
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.setLevel(5);
    rpg.dialog.open('brisa');
    rpg.dialog.choose('accept:sq_courier');
    expect(rpg.has('courier_satchel')).toBe(true);
    expect(rpg.trackedActivity).toMatchObject({ id: 'sq_courier', hint: 'kitewick_dock', timeLeft: 90 });
    for (let i = 0; i < 91 * 4; i++) rpg.update(0.25);
    expect(rpg.quests.isActive('sq_courier')).toBe(false);
    expect(rpg.trackedActivity?.id).toBe('mq03');
    expect(rpg.has('courier_satchel')).toBe(false);
    expect(rpg.npcMarker('brisa')).toBe('available');
    // second try, made in time
    rpg.quests.accept('sq_courier');
    for (let i = 0; i < 40; i++) rpg.update(0.25);
    bus.emit('locationReached', { id: 'kitewick_dock' });
    bus.emit('npcTalked', { npcId: 'corwin' });
    bus.emit('npcTalked', { npcId: 'brisa' });
    expect(rpg.quests.isComplete('sq_courier')).toBe(true);
    expect(rpg.courier.records.post).toBe(10);
    expect(rpg.flag('courier_medal:post')).toBe(1);
    expect(rpg.dialog.current?.lines[0]).toMatch(/Sixty-one/);
    rpg.dispose();
  });

  it.each([
    [60.75, 1],
    [61, 0],
    [89.75, 0],
  ])('keeps a %s-second post and applies the strict record cutoff', (seconds, medal) => {
    const { rpg, bus } = makeHarness();
    try {
      rpg.dev.completeQuest('mq01');
      rpg.dev.completeQuest('mq02');
      rpg.dev.setLevel(5);
      expect(rpg.quests.accept('sq_courier')).toBe(true);
      for (let i = 0; i < seconds * 4; i++) rpg.update(0.25);
      bus.emit('locationReached', { id: 'kitewick_dock' });
      // Once the rider reaches the dock, normal signing and returning do not run down the race clock.
      for (let i = 0; i < 120 * 4; i++) rpg.update(0.25);
      expect(rpg.has('courier_satchel')).toBe(true);
      bus.emit('npcTalked', { npcId: 'corwin' });
      bus.emit('npcTalked', { npcId: 'brisa' });
      expect(rpg.quests.isComplete('sq_courier')).toBe(true);
      expect(rpg.courier.records.post).toBe(seconds);
      expect(rpg.flag('courier_medal:post')).toBe(medal);
      const later = Array.from({ length: 5 }, () => rpg.dialog.open('brisa')?.lines.join(' ')).join(' ');
      if (medal) {
        expect(later).toContain('That’s where you got me.');
        expect(later).not.toContain('Still mine.');
      } else expect(later).toContain('Still mine.');
    } finally {
      rpg.dispose();
    }
  });

  it('keeps separate rematch times and pays the first medal on each course once', () => {
    const h = makeHarness();
    const { rpg, bus } = h;
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.setLevel(5);
    expect(rpg.quests.accept('sq_courier')).toBe(true);
    rpg.dev.completeQuest('sq_courier');
    rpg.dialog.open('brisa');
    expect(rpg.dialog.choose('race:stock')).toBeNull();
    expect(rpg.trackedActivity).toMatchObject({ id: 'courier_stock', hint: 'kitewick_dock', timeLeft: 90 });
    expect(rpg.trackedQuest?.id).toBe('mq03');
    const elapse = (seconds: number) => {
      for (let i = 0; i < seconds * 4; i++) rpg.update(0.25);
    };
    elapse(66);
    expect(rpg.trackedActivity?.timeLeft).toBe(24);
    bus.emit('locationReached', { id: 'kitewick_dock' });
    expect(rpg.trackedActivity?.id).toBe('mq03');
    expect(rpg.courier.records.stock).toBe(66);
    expect(rpg.flag('courier_medal:stock')).toBe(0);
    const marks = rpg.marks;
    for (const seconds of [58, 50, 55]) {
      expect(rpg.courier.start('stock').ok).toBe(true);
      elapse(seconds);
      bus.emit('locationReached', { id: 'kitewick_dock' });
    }
    expect(rpg.courier.records.stock).toBe(50);
    expect(rpg.marks).toBe(marks + 45);

    rpg.core.setFlag('board_fitting', 1);
    expect(rpg.courier.start('stock').ok).toBe(false);
    expect(rpg.courier.start('exhibition').ok).toBe(true);
    expect(rpg.trackedActivity).toMatchObject({ id: 'courier_exhibition', timeLeft: 90 });
    rpg.courier.observe({ x: 0, y: 250, z: 0 }, 0.1);
    rpg.courier.observe({ x: 70, y: 250, z: 0 }, 0.1);
    expect(rpg.courier.active).toBeNull();
    expect(rpg.courier.records.exhibition).toBeNull();
    expect(rpg.courier.start('exhibition').ok).toBe(true);
    elapse(48);
    bus.emit('locationReached', { id: 'kitewick_dock' });
    expect(rpg.courier.records.exhibition).toBe(48);
    expect(rpg.marks).toBe(marks + 45 + 25);
    rpg.save();
    const continued = makeHarness({ storage: h.storage });
    expect(continued.rpg.courier.records).toEqual(rpg.courier.records);
    expect(continued.rpg.courier.active).toBeNull();
    continued.rpg.dispose();
    rpg.dispose();
  });

  it('interact objectives need each distinct id', () => {
    const h = makeHarness();
    const { rpg, bus } = h;
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.setLevel(4);
    rpg.quests.accept('sq_lanterns');
    rpg.quests.track('sq_lanterns');
    rpg.dev.give('lamp_oil', 5);
    expect(rpg.trackedQuest?.stepTitle).toBe('Light the lamps');
    bus.emit('interacted', { id: 'lantern_1' });
    bus.emit('interacted', { id: 'lantern_1' });
    expect(rpg.trackedQuest?.objectives[0].have).toBe(1);
    for (let i = 2; i <= 5; i++) bus.emit('interacted', { id: `lantern_${i}` });
    expect(rpg.trackedQuest?.stepTitle).toBe('Glow again');
    rpg.dispose();
  });

  it('lets Wick hang earned hunt proof and Ilse finish the village kite using actual materials', () => {
    const h = makeHarness();
    const { rpg, bus } = h;
    rpg.dev.completeQuest('mq01');
    rpg.dev.completeQuest('mq02');
    rpg.dev.give('kite_silk', 3);
    rpg.dialog.open('ilse');
    rpg.dialog.choose('village_kite');
    expect(rpg.dialog.choose('kite:gull')?.lines[0]).toMatch(/five chimes/);
    rpg.dialog.close();
    expect(rpg.inventory.count('kite_silk')).toBe(3);
    expect(rpg.quests.accept('sq_chimes')).toBe(true);
    for (let i = 0; i < 5; i++) rpg.collect('chime', `chime_${i}`);
    bus.emit('npcTalked', { npcId: 'ora' });
    expect(rpg.flag('ora_chimes_arranged')).toBe(1);
    rpg.dialog.open('ilse');
    rpg.dialog.choose('village_kite');
    expect(rpg.dialog.choose('kite:gull')?.lines[0]).toMatch(/the square has a kite/i);
    expect(rpg.inventory.count('kite_silk')).toBe(0);

    h.kill('elite_butterhorn', 'goat', 4, { rank: 'elite', byPlayer: false });
    expect(rpg.keepsakes.trophies).toEqual([]);
    h.kill('elite_butterhorn', 'goat', 4, { rank: 'elite' });
    h.kill('elite_butterhorn', 'goat', 4, { rank: 'elite' });
    h.kill('wisp_rare', 'wisp', 3, { rank: 'rare' });
    expect(rpg.keepsakes.trophies.map(({ id }) => id)).toEqual(expect.arrayContaining(['elite_butterhorn', 'wisp_rare']));
    expect(rpg.keepsakes.trophies).toHaveLength(2);
    rpg.dialog.open('wick');
    rpg.dialog.choose('trophies');
    rpg.dialog.choose('trophy:elite_butterhorn');
    expect(rpg.keepsakes.trophy).toBe('elite_butterhorn');
    rpg.dialog.choose('trophy:wisp_rare');
    expect(rpg.keepsakes.trophy).toBe('wisp_rare');
    rpg.save();
    const continued = makeHarness({ storage: h.storage });
    expect(continued.rpg.keepsakes.kite).toBe('gull');
    expect(continued.rpg.keepsakes.trophy).toBe('wisp_rare');
    continued.rpg.dispose();
    rpg.dispose();
  });
});

describe('Reach calls', () => {
  it('shows one badge, waits for a reply at the named site and expires the invitation', () => {
    const { rpg, bus } = makeHarness();
    const replies: string[] = [];
    bus.on('reachReplied', (p) => replies.push(`${p.npc}:${p.site}:${p.reply}`));
    rpg.happenings.start('starfall');
    rpg.happenings.start('merchant_balloon');
    expect(rpg.reach.unread).toBe(1);
    expect(rpg.reach.calls.map((p) => p.id)).toEqual(['merchant_balloon', 'starfall']);
    rpg.reach.markRead();
    expect(rpg.reach.unread).toBe(0);
    expect(rpg.reach.reply('starfall', 'meet')).toBe(true);
    expect(rpg.reach.waitingAt('brisa')).toBe('kitewick_dock');
    expect(rpg.reach.reply('starfall', 'go_ahead')).toBe(false);
    expect(rpg.reach.reply('merchant_balloon', 'go_ahead')).toBe(true);
    expect(rpg.reach.waitingAt('bartleby')).toBeNull();
    expect(replies).toEqual(['brisa:kitewick_dock:meet', 'bartleby:merchant_bartleby_post:go_ahead']);
    expect(rpg.reach.secondsLeft('starfall')).toBe(90);
    rpg.reach.update(89.9);
    expect(rpg.reach.secondsLeft('starfall')).toBe(1);
    rpg.reach.update(1.1);
    expect(rpg.reach.secondsLeft('starfall')).toBe(0);
    expect(rpg.reach.secondsLeft('merchant_balloon')).toBe(89);
    expect(rpg.reach.waitingAt('brisa')).toBeNull();
    expect(rpg.reach.calls.find((p) => p.id === 'starfall')?.active).toBe(false);
    rpg.happenings.stop('merchant_balloon');
    expect(rpg.reach.calls.find((p) => p.id === 'merchant_balloon')?.active).toBe(false);
    rpg.dispose();
  });

  it('lets a replied call temporarily take the tracker and resumes a previous bounty on stop or expiry', () => {
    const { rpg, bus } = makeHarness();
    const markers: (string | null)[] = [];
    bus.on('reachTrackingChanged', ({ id }) => markers.push(id));
    const quest = rpg.trackedQuest?.id;
    const bounty = rpg.bounties.list()[0];
    expect(rpg.bounties.accept(bounty.id).ok).toBe(true);
    rpg.bounties.track(bounty.id);
    const previous = rpg.trackedActivity?.id;

    expect(rpg.reach.post('merchant_balloon')).toBe(true);
    expect(rpg.reach.follow('merchant_balloon')).toBe(false);
    expect(rpg.reach.reply('merchant_balloon', 'go_ahead')).toBe(true);
    expect(rpg.trackedActivity?.id).toBe(previous);
    expect(rpg.reach.follow('merchant_balloon')).toBe(true);
    expect(rpg.trackedActivity).toMatchObject({ id: 'reach:merchant_balloon', title: 'Bartleby’s call', timeLeft: 180 });
    expect(rpg.trackedQuest?.id).toBe(quest);
    expect(rpg.bounties.tracked?.id).toBe(bounty.id);
    expect(rpg.reach.follow('merchant_balloon')).toBe(false);

    rpg.reach.stopFollowing();
    expect(rpg.trackedActivity?.id).toBe(previous);
    expect(rpg.reach.follow('merchant_balloon')).toBe(true);
    rpg.reach.update(179);
    expect(rpg.trackedActivity?.timeLeft).toBe(1);
    rpg.reach.update(1);
    expect(rpg.reach.following).toBeNull();
    expect(rpg.trackedActivity?.id).toBe(previous);
    expect(rpg.reach.follow('merchant_balloon')).toBe(false);
    expect(rpg.reach.post('merchant_balloon')).toBe(true);
    expect(rpg.reach.follow('merchant_balloon')).toBe(false);
    expect(markers).toEqual(['merchant_balloon', null, 'merchant_balloon', null]);
    rpg.dispose();
  });

  it('remembers mute but leaves a stale reply behind on Continue', () => {
    const h = makeHarness();
    h.rpg.reach.setMuted(true);
    h.rpg.reach.post('first_road');
    expect(h.rpg.reach.unread).toBe(0);
    expect(h.rpg.reach.calls[0].heard).toBe(true);
    h.rpg.reach.reply('first_road', 'meet');
    expect(h.rpg.reach.follow('first_road')).toBe(true);
    h.rpg.save();
    const continued = makeHarness({ storage: h.storage });
    expect(continued.rpg.reach.muted).toBe(true);
    expect(continued.rpg.reach.waitingAt('brisa')).toBeNull();
    expect(continued.rpg.reach.calls).toEqual([]);
    expect(continued.rpg.reach.following).toBeNull();
    continued.rpg.dispose();
    h.rpg.dispose();
  });
});

describe('happenings', () => {
  it.each(['kite_raid', 'starfall', 'mossback_song', 'merchant_balloon'] as const)(
    'lets an unvisited %s expire without granting any tier', (id) => {
      const h = makeHarness();
      const { rpg } = h;
      try {
        const marks = rpg.marks;
        const xp = rpg.xp;
        expect(rpg.happenings.start(id)).toBe(true);
        for (let i = 0; i < HAPPENINGS[id].duration * 4 + 1; i++) rpg.update(0.25);
        expect(h.events('happeningEnded')).toEqual([{ id, success: false, tier: -1 }]);
        expect(rpg.happenings.isActive(id)).toBe(false);
        expect(rpg.marks).toBe(marks);
        expect(rpg.xp).toBe(xp);
        expect(rpg.reach.calls.find((call) => call.id === id)?.active).not.toBe(true);
        expect(rpg.shop.view('balloon')?.open).toBe(false);
      } finally {
        rpg.dispose();
      }
    },
  );

  it('kite raid: kills within the timer, tiered reward', () => {
    const h = makeHarness();
    const { rpg } = h;
    expect(rpg.happenings.start('kite_raid')).toBe(true);
    expect(rpg.happenings.start('kite_raid')).toBe(false);
    h.kill('kite_raider', 'kiteRaider', 4, { spawnId: 'windfall_raid' });
    for (let i = 0; i < 4; i++) h.kill('kite_raider', 'kiteRaider', 4, { spawnId: 'ferry_escort' });
    expect(rpg.happenings.active[0]).toMatchObject({ have: 4, need: 8, tier: 0 });
    const marks = rpg.marks;
    for (let i = 0; i < 130 * 4; i++) rpg.update(0.25);
    expect(rpg.happenings.active.length).toBe(0);
    expect(h.events('happeningEnded')).toEqual([{ id: 'kite_raid', success: true, tier: 0 }]);
    expect(rpg.marks).toBeGreaterThanOrEqual(marks + HAPPENINGS.kite_raid.tiers[0].marks);
    rpg.dispose();
  });

  it('starfall pays windglass per catch and ends early on gold', () => {
    const h = makeHarness();
    h.rpg.happenings.start('starfall');
    for (let i = 0; i < 8; i++) h.bus.emit('questFlag', { flag: 'starfall_glass' });
    expect(h.rpg.inventory.count('windglass')).toBeGreaterThanOrEqual(8);
    expect(h.events('happeningEnded')).toEqual([{ id: 'starfall', success: true, tier: 2 }]);
    h.rpg.dispose();
  });

  it('keeps a partial aerial salvage order through Continue and accepts a ground piece to finish', () => {
    const { rpg } = makeHarness();
    try {
      for (const id of MAIN_QUEST_IDS) rpg.dev.completeQuest(id);
      expect(rpg.crew.select('salvage')).toBe(true);
      rpg.crew.arrive('salvage', 'kitewick_voyage_salvage');
      rpg.crew.noteHappening(true);
      expect(rpg.happenings.startSalvageStarfall(0)).toBe(true);
      const glass = rpg.inventory.count('windglass');
      rpg.flagEvent('starfall_glass');
      rpg.crew.catchSalvageGlass(true);
      expect(rpg.inventory.count('windglass')).toBe(glass + 1);
      expect(rpg.crew.nextTask?.id).toBe('crew_salvage_drop_2');

      expect(rpg.load(rpg.savePayload())).toBe(true);
      expect(rpg.crew.ashore).toBe(true);
      expect(rpg.crew.hasHappening).toBe(false);
      expect(rpg.crew.nextTask?.id).toBe('crew_salvage_drop_2');
      expect(rpg.flag('crew_salvage_air_catches')).toBe(1);
      const marks = rpg.marks;
      expect(rpg.happenings.startSalvageStarfall(rpg.crew.salvageCount)).toBe(true);
      expect(rpg.happenings.active[0]).toMatchObject({ have: 1, need: 2 });
      expect(rpg.crew.doTask('crew_salvage_drop_1')).toBe(false);
      expect(rpg.crew.doTask('crew_salvage_drop_2')).toBe(true);
      rpg.happenings.creditSalvageGather();
      expect(rpg.inventory.count('windglass')).toBe(glass + 2);
      expect(rpg.marks).toBe(marks + 12);
      expect(rpg.crew.returnHome('salvage')).toBe(true);
      expect(rpg.flag('crew_home:salvage')).toBe(1);
      expect(rpg.flag('crew_home:salvage_aloft')).toBe(0);
      expect(rpg.crew.select('salvage')).toBe(true);
      rpg.crew.arrive('salvage', 'kitewick_voyage_salvage');
      expect(rpg.crew.nextTask?.id).toBe('crew_salvage_drop_1');
      expect(rpg.flag('crew_salvage_air_catches')).toBe(0);
      expect(rpg.happenings.startSalvageStarfall(0)).toBe(true);
      for (let i = 0; i < 2; i++) {
        expect(rpg.crew.doTask(rpg.crew.nextTask!.id)).toBe(true);
        rpg.happenings.creditSalvageGather();
      }
      expect(rpg.marks).toBe(marks + 12);
      expect(rpg.inventory.count('windglass')).toBe(glass + 4);
    } finally {
      rpg.dispose();
    }
  });

  it('finishing Bartleby’s call restores the previous tracker while his shop stays open', () => {
    const h = makeHarness();
    h.rpg.dev.addMarks(1000);
    expect(h.rpg.shop.view('balloon')!.open).toBe(false);
    const previous = h.rpg.trackedActivity?.id;
    h.rpg.happenings.start('merchant_balloon');
    expect(h.rpg.reach.reply('merchant_balloon', 'meet')).toBe(true);
    expect(h.rpg.reach.follow('merchant_balloon')).toBe(true);
    h.bus.emit('interacted', { id: 'merchant_balloon' });
    expect(h.rpg.reach.calls[0].active).toBe(false);
    expect(h.rpg.reach.following).toBeNull();
    expect(h.rpg.trackedActivity?.id).toBe(previous);
    expect(h.rpg.happenings.isActive('merchant_balloon')).toBe(true);
    expect(h.rpg.shop.buy('balloon', 'tonic_major').ok).toBe(true);
    h.rpg.happenings.stop('merchant_balloon');
    expect(h.rpg.shop.view('balloon')!.open).toBe(false);
    h.rpg.dispose();
  });

  it('turns a saved ferry shipment into one shop bolt and one persistent commission', () => {
    const { rpg, storage } = makeHarness();
    expect(rpg.ferry.warn()).toBe(true);
    expect(rpg.ferry.finish(true)).toBe(true);
    rpg.dev.addMarks(100);
    rpg.happenings.start('merchant_balloon');
    expect(rpg.shop.view('balloon')?.items.find(({ id }) => id === 'gale_weave')).toMatchObject({ locked: null, price: 20 });
    expect(rpg.shop.buy('balloon', 'gale_weave', 5).ok).toBe(true);
    expect(rpg.inventory.count('gale_weave')).toBe(1);
    expect(rpg.shop.buy('balloon', 'gale_weave').ok).toBe(false);
    expect(rpg.shop.buy('ilse', 'service:cloth_commission').ok).toBe(true);
    expect(rpg.inventory.count('gale_weave')).toBe(0);
    expect(rpg.flag('service:cloth_commission')).toBe(1);
    rpg.save();
    const continued = makeHarness({ storage });
    expect(continued.rpg.ferry.status).toBe('saved');
    expect(continued.rpg.flag('stock:balloon:gale_weave')).toBe(1);
    expect(continued.rpg.shop.buy('ilse', 'service:cloth_commission').ok).toBe(false);
    continued.rpg.dispose();
    rpg.dispose();
  });

  it('mossback song credits listening at the shrine during the rendezvous', () => {
    const h = makeHarness();
    h.rpg.happenings.start('mossback_song');
    h.bus.emit('locationReached', { id: 'mossback' });
    expect(h.rpg.happenings.isActive('mossback_song')).toBe(true);
    h.bus.emit('questFlag', { flag: 'mossback_song_heard' });
    expect(h.events('happeningEnded')).toEqual([{ id: 'mossback_song', success: true, tier: 0 }]);
    h.rpg.dispose();
  });
});
