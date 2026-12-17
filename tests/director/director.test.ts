import { afterEach, describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { bus } from '../../src/core/events';
import type { Game } from '../../src/game/game';
import type { DirectorHost } from '../../src/game/director';
import { DIRECTOR_SAVE_KEY, ORB_AUTO_COLLECT } from '../../src/game/director';
import { readSavePair } from '../../src/game/rpg/save';
import { ENEMY_DEFS } from '../../src/game/data/enemies';
import { ENCOUNTERS, HELD_BY } from '../../src/game/data/spawns';
import { ENCOUNTER_HOLD_MARGIN, GALLERY_HOLD_MARGIN } from '../../src/game/director/spawner';
import { advanceTo, ambient, DISC_R, ISLAND_Y, makeRig, type Rig } from './helpers';

// compile-time: the real Game provides everything the director needs
export const hostFromGame = (g: Game): DirectorHost => ({
  rpg: g.rpg, combat: g.combat, sites: g.sites, player: g.player, input: g.input, islands: g.world.byId, world: g.physics,
});

let r: Rig | null = null;
afterEach(() => {
  r?.dispose();
  r = null;
});

it('keeps the opening rope walk clear of ranged attacks and opens its wisp hunt with the patch', () => {
  r = makeRig({
    ambient: ambient('orchard_steps_a', 'orchard_steps_b', 'orchard_grazer'),
    islands: { orchard1: [0, 0], orchard2: [70, 0] },
  });
  const groups = () => r!.director.spawner.ambient.filter((rec) => rec.added).map((rec) => rec.g.id);
  r.run(0.25);
  expect(groups()).toEqual(['orchard_grazer']);
  advanceTo(r, 'mq02', 'patch');
  r.rpg.dialog.open('tam');
  r.rpg.dialog.choose('patch:orchard');
  r.run(0.25);
  expect(groups()).toEqual(['orchard_steps_a', 'orchard_steps_b']);
  r.rpg.flagEvent('kitewick_home');
  r.run(0.25);
  expect(groups()).toEqual([]);
});

describe('zones', () => {
  it('emits locationReached once per entry (hysteresis) and zoneEntered for the innermost zone', () => {
    r = makeRig();
    r.site('kitewick', 0, 0, 40);
    r.site('kitewick_dock', 30, 0, 6);
    r.at(-100, 0);
    r.run(0.1);
    expect(r.of('locationReached')).toEqual([]);
    r.at(-39.5, 0);
    r.run(0.1);
    expect(r.of('locationReached').map((p) => p.id)).toEqual(['kitewick']);
    // jitter around the edge: no spam
    for (let i = 0; i < 20; i++) {
      r.at(i % 2 ? -40.5 : -39.5, 0);
      r.run(1 / 60);
    }
    expect(r.of('locationReached')).toHaveLength(1);
    expect(r.of('zoneEntered')).toEqual([{ id: 'kitewick', first: true }]);
    r.at(30, 0);
    r.run(0.1);
    expect(r.director.zone).toBe('kitewick_dock');
    expect(r.of('locationReached').map((p) => p.id)).toEqual(['kitewick', 'kitewick_dock']);
    r.at(0, 0);
    r.run(0.1);
    expect(r.director.zone).toBe('kitewick');
    expect(r.of('zoneEntered').at(-1)).toEqual({ id: 'kitewick', first: false });
    r.at(-100, 0);
    r.run(0.1);
    expect(r.director.zone).toBe(null);
    expect(r.of('zoneLeft').map((p) => p.id)).toEqual(['kitewick_dock', 'kitewick']);
  });

  it('moving sites are tracked live', () => {
    r = makeRig();
    r.site('mossback', 100, 0, 10);
    r.at(0, 0);
    r.run(0.1);
    r.sites.get('mossback')!.pos.set(5, ISLAND_Y, 0);
    r.run(0.1);
    expect(r.of('locationReached').map((p) => p.id)).toEqual(['mossback']);
  });

  it('guides Brisa’s active rematch to the dock and restores the previous marker at the finish', () => {
    r = makeRig();
    r.npc('brisa', 2, 0);
    r.npc('pim', -48, 0);
    r.site('windfall_lookout', -50, 0, 3);
    r.site('kitewick_dock', 24, 0, 4);
    r.rpg.dev.completeQuest('mq01');
    r.rpg.dev.completeQuest('mq02');
    r.rpg.dev.setLevel(5);
    expect(r.rpg.quests.accept('sq_courier')).toBe(true);
    r.rpg.dev.completeQuest('sq_courier');
    r.run(0.2);
    expect(r.rpg.trackedQuest?.id).toBe('mq03');
    expect(r.director.waypoint?.target?.x).toBeLessThan(-40);

    r.use('brisa');
    r.rpg.dialog.choose('race:stock');
    r.run(0.2);
    expect(r.rpg.trackedActivity?.id).toBe('courier_stock');
    expect(r.director.waypoint?.target?.x).toBe(24);

    for (const x of [6, 12, 18, 22]) {
      r.at(x, 0);
      r.run(0.15);
    }
    expect(r.rpg.courier.records.stock).toBeGreaterThan(0);
    expect(r.rpg.trackedActivity?.id).toBe('mq03');
    expect(r.director.waypoint?.target?.x).toBeLessThan(-40);
  });

  it('keeps Ora’s clue off the chart unless tracked and chooses the noted post when asked', () => {
    r = makeRig();
    r.npc('tam', -20, 0);
    r.npc('ora', 5, 0);
    r.rpg.dev.completeQuest('mq01');
    r.sites.addCollectible({ id: 'chime_24', kind: 'chime', pos: new Vector3(14, ISLAND_Y + 1, 0) });
    r.sites.addCollectible({ id: 'chime_23', kind: 'chime', pos: new Vector3(43, ISLAND_Y + 1, 0) });
    r.use('ora');
    r.rpg.dialog.choose('accept:sq_chimes');
    r.rpg.dialog.choose('chime_rumours');
    r.rpg.dialog.choose('chime_where:village');
    r.rpg.dialog.close();
    r.run(0.3);
    expect(r.rpg.trackedQuest?.id).toBe('mq02');
    expect(r.director.waypoint?.target?.x).toBe(-20);
    r.rpg.quests.track('sq_chimes');
    r.run(0.3);
    expect(r.director.waypoint?.target?.x).toBe(43);
    r.at(43, 0);
    r.run(0.25);
    expect(r.rpg.oraChimeNote).toBeNull();
    expect(r.director.waypoint?.target?.x).toBe(14);
  });

  it('re-emits locationReached for zones the player is already in when a quest step changes', () => {
    r = makeRig();
    r.site('windfall_lookout', 0, 0, 40);
    advanceTo(r, 'mq02', 'mount');
    r.at(0, 0);
    r.run(0.1);
    bus.emit('questFlag', { flag: 'first_road_drawn' });
    bus.emit('questFlag', { flag: 'first_road_passenger' });
    r.run(0.1);
    expect(r.rpg.quests.currentStep(r.rpg.quests.progress('mq03')!)!.id).toBe('pim');
    expect(r.of('locationReached').filter((p) => p.id === 'windfall_lookout')).toHaveLength(2);
  });
});

describe('interaction', () => {
  it('npc: prompt → interact → dialog (npcTalked once), player frozen until the dialog closes', () => {
    r = makeRig();
    r.npc('oda', 10, 0);
    r.at(30, 0);
    r.run(0.1);
    expect(r.director.prompt).toBe(null);
    r.at(11, 0);
    r.run(0.05);
    expect(r.director.prompt?.id).toBe('oda');
    expect(r.of('promptChanged').at(-1)?.prompt?.id).toBe('oda');
    r.press();
    r.run(1 / 60);
    expect(r.of('npcTalked')).toEqual([{ npcId: 'oda' }]);
    expect(r.rpg.dialog.current?.npcId).toBe('oda');
    expect(r.player.frozen).toBe(true);
    // mq01 step 1 was the talk to Oda: she hands over the fan
    expect(r.rpg.equipped.melee?.itemId).toBe('fan_reed');
    r.run(0.1);
    expect(r.director.prompt).toBe(null); // no prompt while talking
    r.rpg.dialog.close();
    r.run(1 / 60);
    expect(r.player.frozen).toBe(false);
    expect(r.director.prompt?.id).toBe('oda');
  });

  it('no prompt on the board, while dead, or when canUse says no; shrine attunes and heals', () => {
    r = makeRig();
    r.site('kitewick', 50, 0, 6, 1.2);
    r.sites.addInteractable({ id: 'windshrine_kitewick', kind: 'shrine', pos: new Vector3(50, ISLAND_Y, 0), name: 'Wind Shrine' });
    const gated = r.sites.addInteractable({ id: 'chest_a', kind: 'chest', pos: new Vector3(80, ISLAND_Y, 0), name: 'Chest' });
    let open = false;
    gated.canUse = () => open;
    r.at(80.5, 0);
    r.run(0.05);
    expect(r.director.prompt).toBe(null);
    open = true;
    r.run(0.05);
    expect(r.director.prompt?.id).toBe('chest_a');
    r.player.mode = 'board';
    r.run(0.05);
    expect(r.director.prompt).toBe(null);
    r.player.mode = 'foot';

    r.rpg.takeDamage(50);
    expect(r.rpg.hp).toBeLessThan(r.rpg.maxHp);
    r.use('windshrine_kitewick');
    expect(r.rpg.lastShrine).toBe('kitewick');
    expect(r.rpg.shrines).toContain('kitewick');
    expect(r.rpg.hp).toBe(r.rpg.maxHp);
    expect(r.of('interacted')).toEqual([{ id: 'windshrine_kitewick' }]);
  });

  it('quest markers come from rpg.npcMarker for npc interactables', () => {
    r = makeRig();
    r.npc('oda', 10, 0);
    r.npc('maren', 20, 0);
    const m = r.director.questMarkers();
    expect(m.map((x) => [x.npcId, x.kind])).toEqual([['oda', 'questTurnIn']]);
    expect(r.director.markerFor('oda')).toBe('turnin');
    expect(r.director.questMarkers()).toBe(m); // reused
  });
});

describe('dungeon galleries', () => {
  it('stay dormant until the player enters the zone; clearing emits the gallery flag', () => {
    r = makeRig();
    r.rpg.dev.setLevel(12);
    advanceTo(r, 'mq05', 'galleries');
    r.at(-150, 0);
    r.run(0.6); // the gallery site does not exist yet: nothing happens
    r.site('rootvault_g1', 0, 0, 10);
    r.site('rootvault_g2', 60, 60, 10);
    r.site('rootvault_g3', -60, 60, 10);
    r.run(1);
    expect(r.combat.enemies.filter((e) => e.spawnId.startsWith('rootvault_g1'))).toHaveLength(0);
    r.goto('rootvault_g1');
    r.run(0.5);
    const g1 = r.combat.enemies.filter((e) => e.spawnId.startsWith('rootvault_g1_'));
    expect(g1.length).toBe(5);
    const gal = r.director.spawner.galleries.find((g) => g.def.id === 'rootvault_g1')!;
    for (const rec of gal.recs) expect(rec.g.hold).toBe(10 + GALLERY_HOLD_MARGIN);
    r.kill('rootvault_g1');
    r.run(1);
    expect(r.of('questFlag')).toContainEqual({ flag: 'rootvault_g1' });
    expect(r.rpg.trackedQuest?.objectives[0].done).toBe(true);
    for (const id of ['rootvault_g2', 'rootvault_g3']) {
      r.goto(id);
      r.run(0.5);
      r.kill(id);
      r.run(1);
    }
    expect(r.rpg.quests.currentStep(r.rpg.quests.progress('mq05')!)!.id).toBe('keelwarden');
  });

  it('an uncleared gallery resets when the player dies in it; cleared galleries stay cleared', () => {
    r = makeRig();
    r.site('westgate', -150, 0, 20, 0.5);
    r.rpg.dev.setLevel(12);
    advanceTo(r, 'mq05', 'galleries');
    r.site('rootvault_g1', 0, 0, 10);
    r.site('rootvault_g2', 60, 60, 10);
    r.goto('rootvault_g1');
    r.run(0.5);
    r.kill('rootvault_g1');
    r.goto('rootvault_g2');
    r.run(0.5);
    expect(r.combat.groupAlive('rootvault_g2_0')).toBeGreaterThan(0);
    r.rpg.takeDamage(1e6);
    r.run(0.1);
    expect(r.of('respawnBegin')).toEqual([{ reason: 'died', seconds: 2.6 }]);
    r.run(3);
    expect(r.combat.enemies.filter((e) => e.alive && e.spawnId.startsWith('rootvault_g2'))).toHaveLength(0);
    expect(r.player.pos.distanceTo(r.sites.get('westgate')!.pos)).toBeLessThan(0.2);
    expect(r.of('questFlag').filter((f) => f.flag === 'rootvault_g1')).toHaveLength(1);
    r.goto('rootvault_g1');
    r.run(1);
    expect(r.combat.enemies.filter((e) => e.spawnId.startsWith('rootvault_g1'))).toHaveLength(0);
    r.goto('rootvault_g2');
    r.run(0.5);
    expect(r.combat.groupAlive('rootvault_g2_0')).toBeGreaterThan(0);
  });
});

describe('encounters', () => {
  it('windfall_raid: two waves glide in at the lookout; clearing emits encounterCleared and finishes the step', () => {
    r = makeRig();
    r.rpg.dev.setLevel(12);
    r.site('windfall_lookout', 0, 0, 10);
    advanceTo(r, 'mq04', 'raid');
    r.at(-150, 0);
    r.run(1);
    expect(r.of('encounterStarted')).toEqual([]);
    r.goto('windfall_lookout');
    r.run(0.2);
    expect(r.of('encounterStarted')).toEqual([{ id: 'windfall_raid', waves: 2 }]);
    expect(r.combat.enemies.filter((e) => e.spawnId === 'windfall_raid_w1_0')).toHaveLength(3);
    expect(r.combat.enemies.every((e) => e.state === 'spawn')).toBe(true); // gliding in
    r.run(6);
    r.kill('windfall_raid_w1');
    r.run(3.5);
    expect(r.of('encounterWave')).toEqual([{ id: 'windfall_raid', wave: 2, waves: 2 }]);
    r.run(6);
    r.kill('windfall_raid');
    r.run(1);
    expect(r.of('encounterCleared')).toEqual([{ id: 'windfall_raid' }]);
    expect(r.rpg.has('pirate_orders')).toBe(true);
    expect(r.rpg.quests.currentStep(r.rpg.quests.progress('mq04')!)!.id).toBe('ilse');
  });

  it('the raiders keep at her anywhere within its start radius + margin of the site, past their leash, and give up past that', () => {
    r = makeRig();
    r.rpg.dev.setLevel(12);
    r.site('windfall_lookout', 0, 0, 10);
    advanceTo(r, 'mq04', 'raid');
    r.goto('windfall_lookout');
    r.run(6); // glided in
    const startR = ENCOUNTERS.find((e) => e.id === 'windfall_raid')!.startRadius!;
    const hold = startR + ENCOUNTER_HOLD_MARGIN;
    for (const rec of r.director.spawner.encounters.get('windfall_raid')!.waves.flat()) expect(rec.g.hold).toBe(hold);
    const raiders = () => r!.combat.enemies.filter((e) => e.alive && e.spawnId.startsWith('windfall_raid'));
    expect(raiders()).toHaveLength(3);
    r.player.invulnerable = true;
    // 53 m out: past a kite raider's leash (45 m from home) and its `lose` (50 m), inside the hold
    r.at(-(hold - 2), 0);
    r.run(20, () => {
      // (the hop back after a combo is a 'flee' too: only going home counts)
      for (const e of raiders()) expect(e.state === 'flee' && e.attackId === 'home', `${e.id} went home`).toBe(false);
    });
    for (const e of raiders()) {
      expect(e.engaged).toBe(true);
      expect(Math.hypot(e.pos.x - r.player.pos.x, e.pos.z - r.player.pos.z)).toBeLessThan(6);
    }
    // past the hold (but short of the 150 m that resets the encounter): an ordinary leash again
    r.at(-(hold + 40), 0);
    r.run(3);
    for (const e of raiders()) expect(e.engaged).toBe(false);
    expect(r.of('encounterReset')).toEqual([]);
  });

  it('resets when the player falls mid-encounter and restarts on return', () => {
    r = makeRig();
    r.rpg.dev.setLevel(12);
    r.site('westgate', -150, 0, 20);
    r.site('windfall_lookout', 0, 0, 10);
    advanceTo(r, 'mq04', 'raid');
    r.goto('windfall_lookout');
    r.run(0.5);
    expect(r.combat.groupAlive('windfall_raid_w1_0')).toBe(3);
    bus.emit('playerFell', {});
    r.run(1);
    expect(r.of('encounterReset')).toEqual([{ id: 'windfall_raid' }]);
    expect(r.combat.enemies.filter((e) => e.alive && e.spawnId.startsWith('windfall_raid'))).toHaveLength(0);
    expect(r.player.pos.distanceTo(r.sites.get('westgate')!.pos)).toBeLessThan(0.2);
    r.run(1);
    expect(r.of('encounterStarted')).toHaveLength(1);
    r.goto('windfall_lookout');
    r.run(0.3);
    expect(r.of('encounterStarted')).toHaveLength(2);
    expect(r.combat.groupAlive('windfall_raid_w1_0')).toBe(3);
  });

  it('re-requests pending encounters after load', () => {
    const rig = makeRig();
    r = rig;
    rig.rpg.dev.setLevel(12);
    advanceTo(rig, 'mq04', 'raid');
    rig.director.save();
    const rpgStorage = rig.rpgStorage;
    const dirStorage = rig.dirStorage;
    rig.dispose();
    r = makeRig({ rpgStorage, dirStorage });
    r.site('windfall_lookout', 0, 0, 10);
    expect(r.director.load()).toBe(true);
    r.goto('windfall_lookout');
    r.run(0.3);
    expect(r.of('encounterStarted')).toEqual([{ id: 'windfall_raid', waves: 2 }]);
  });
});

describe('loot orbs', () => {
  it('pop, settle, get magnetised and collected through rpg.collectLoot', () => {
    r = makeRig();
    r.rpg.dev.setLevel(5);
    r.at(0, 0);
    r.run(0.1);
    const e = r.combat.spawnOne('goat', new Vector3(10, ISLAND_Y, 0), 1, { spawnId: 'test' });
    r.at(30, 0); // far from the drop
    e.hp = 1;
    r.combat.playerMelee({
      origin: new Vector3(e.pos.x - 1, ISLAND_Y + 1, e.pos.z), dir: new Vector3(1, 0, 0), range: 3, arcDeg: 360, height: 2,
      power: 5, knock: 0, lift: 0, stagger: 0, tag: 'fan',
    });
    r.run(0.05);
    expect(r.of('lootOrbSpawned')).toHaveLength(1);
    const orb = r.of('lootOrbSpawned')[0].orb;
    expect(r.director.orbs).toContain(orb);
    r.run(2);
    expect(orb.state).toBe('rest');
    expect(orb.pos.y).toBeCloseTo(ISLAND_Y + 0.35, 1);
    const marks = r.rpg.marks;
    r.at(orb.pos.x + 3.5, orb.pos.z);
    r.run(1);
    expect(r.of('lootOrbCollected')).toHaveLength(1);
    expect(r.of('lootCollected')).toEqual([expect.objectContaining({ auto: false })]);
    expect(r.rpg.marks).toBeGreaterThan(marks);
    expect(r.director.orbs).toHaveLength(0);
  });

  it('an orb with no ground under it flies to the player after a second', () => {
    r = makeRig();
    r.at(DISC_R - 10, 0);
    r.run(0.1);
    bus.emit('lootDropped', { dropId: 999, pos: new Vector3(DISC_R + 20, ISLAND_Y, 0), drops: [], marks: 3 });
    r.run(0.5);
    const orb = r.of('lootOrbSpawned')[0].orb;
    expect(orb.state).toBe('pop');
    r.run(0.7);
    expect(['fly']).toContain(orb.state);
    r.run(3);
    expect(r.of('lootOrbCollected')).toHaveLength(1);
    expect(ORB_AUTO_COLLECT).toBe(45);
  });

  it("rpg's own auto-collect sends the orb home without granting twice", () => {
    r = makeRig();
    r.at(0, 0);
    const drop = r.rpg.loot.spawn(new Vector3(40, ISLAND_Y, 0), { drops: [], marks: 10 });
    r.run(1.5);
    const m0 = r.rpg.marks;
    r.run(19);
    expect(r.of('lootCollected')).toEqual([expect.objectContaining({ dropId: drop, auto: true })]);
    expect(r.rpg.marks).toBe(m0 + 10);
    r.run(4);
    expect(r.director.orbs).toHaveLength(0);
    expect(r.rpg.marks).toBe(m0 + 10);
  });
});

describe('collectibles', () => {
  it('walking into one calls rpg.collect and onFound', () => {
    r = makeRig();
    let found = 0;
    r.sites.addCollectible({ id: 'chime_01', kind: 'chime', pos: new Vector3(10, ISLAND_Y + 1, 0), onFound: () => found++ });
    r.run(0.1);
    r.at(10, 0);
    r.run(0.1);
    expect(found).toBe(1);
    expect(r.rpg.hasCollected('chime', 'chime_01')).toBe(true);
    r.run(0.5);
    expect(found).toBe(1);
  });
});

describe('falling and death', () => {
  it('a cloud-catch fades for 0.7 s and returns the player to the last shrine; rpg charges it once', () => {
    r = makeRig();
    r.site('westgate', -150, 0, 20, 0.5);
    r.site('kitewick', 0, 0, 30, 2);
    r.rpg.unlockShrine('kitewick');
    r.rpg.dev.addMarks(975); // 1000
    r.at(100, 0);
    r.player.pos.y = 5;
    bus.emit('playerFell', {});
    expect(r.of('respawnBegin')).toEqual([{ reason: 'fell', seconds: 0.7 }]);
    expect(r.director.respawnSite).toBe('kitewick');
    expect(r.rpg.marks).toBe(950); // 5 %, charged by rpg on the event
    const hp = r.rpg.hp;
    expect(hp).toBeLessThan(r.rpg.maxHp);
    r.run(0.5);
    expect(r.player.frozen).toBe(true);
    expect(r.of('playerRespawned')).toHaveLength(0);
    r.run(0.3);
    expect(r.of('playerRespawned')).toHaveLength(1);
    expect(r.player.pos.distanceTo(r.sites.get('kitewick')!.pos)).toBeLessThan(0.2);
    expect(r.player.yaw).toBe(2);
    expect(r.player.frozen).toBe(false);
    expect(r.rpg.marks).toBe(950);
    expect(r.rpg.hp).toBe(hp); // a fall is not a death: no free heal
  });

  it('death waits 2.6 s, revives at full hp at the shrine (Westgate fallback)', () => {
    r = makeRig();
    r.site('westgate', -150, 0, 20, 0.5);
    r.at(50, 0);
    r.run(0.1);
    r.rpg.takeDamage(1e6);
    expect(r.rpg.dead).toBe(true);
    r.run(0.1);
    expect(r.player.mode).toBe('dead');
    expect(r.of('respawnBegin')).toEqual([{ reason: 'died', seconds: 2.6 }]);
    r.run(2);
    expect(r.of('playerRespawned')).toHaveLength(0);
    r.run(0.6);
    expect(r.of('playerRespawned')).toHaveLength(1);
    expect(r.rpg.dead).toBe(false);
    expect(r.rpg.hp).toBe(r.rpg.maxHp);
    expect(r.player.mode).toBe('foot');
    expect(r.player.pos.distanceTo(r.sites.get('westgate')!.pos)).toBeLessThan(0.2);
  });

  it('a boss resets to full when the player dies mid-fight', () => {
    r = makeRig();
    r.site('westgate', -150, 0, 20);
    r.site('rootvault_heart', 0, 0, 16);
    r.rpg.dev.setLevel(6);
    advanceTo(r, 'mq05', 'keelwarden');
    r.at(0, 30);
    r.run(1);
    const boss = r.combat.enemies.find((e) => e.defId === 'boss_keelwarden')!;
    expect(boss).toBeTruthy();
    r.at(0, 5);
    r.run(1);
    expect(r.director.boss).toBe(boss);
    expect(r.of('bossEngaged')).toHaveLength(1);
    boss.hp = boss.maxHp * 0.7;
    r.rpg.takeDamage(1e6);
    r.run(0.1);
    expect(r.director.boss).toBe(null);
    expect(r.of('bossDisengaged')).toHaveLength(1);
    r.run(3);
    r.at(0, 30);
    r.run(1);
    const fresh = r.combat.enemies.find((e) => e.defId === 'boss_keelwarden')!;
    expect(fresh.alive).toBe(true);
    expect(fresh.hp).toBe(fresh.maxHp);
  });
});

describe('waypoint', () => {
  it('points at the npc, the location, and the kill group the step wants', () => {
    r = makeRig({ ambient: ambient('westgate_road'), islands: { westgate: [-150, 0] } });
    r.npc('oda', -140, 5);
    r.site('kitewick', 0, 0, 30);
    r.at(-100, 60);
    r.run(0.3);
    expect(r.director.waypoint?.pos.toArray()).toEqual([-140, ISLAND_Y, 5]);
    expect(r.director.waypoint?.label).toBe('Help Oda with her kite or set out for the Orchard');
    r.rpg.dev.completeStep();
    r.run(0.3);
    const g = r.director.spawner.ambient.find((x) => x.g.id === 'westgate_road')!;
    expect(r.director.waypoint?.pos.distanceTo(g.g.center)).toBeLessThan(1e-6);
    r.rpg.dev.completeStep();
    r.run(0.3);
    expect(r.director.waypoint?.pos.toArray()).toEqual([0, ISLAND_Y, 0]);
    r.rpg.dev.completeStep(); // bridges
    r.rpg.dev.completeStep(); // maren
    r.rpg.dev.completeStep(); // mq02 tam
    r.rpg.dev.completeStep(); // patch
    r.rpg.dev.completeStep(); // glass
    r.rpg.dev.completeStep(); // return → mount, the practice pennant
    r.site('kite_run_pennant', 25, 0, 0);
    r.run(0.3);
    expect(r.director.waypoint?.pos.toArray()).toEqual([25, ISLAND_Y, 0]);
  });

  it('picks the nearest of several open objectives', () => {
    r = makeRig();
    r.npc('shrine_ember', -100, 0, 'object');
    r.npc('shrine_gale', 100, 0, 'object');
    r.npc('shrine_echo', 0, 100, 'object');
    advanceTo(r, 'mq08', 'shrines');
    r.at(90, 0);
    r.run(0.3);
    expect(r.director.waypoint?.label).toBe('Light the Gale Shrine');
    r.at(0, 90);
    r.run(0.3);
    expect(r.director.waypoint?.pos.toArray()).toEqual([0, ISLAND_Y, 100]);
  });

  /** The live foe of `prefix` nearest the player. */
  const nearestFoe = (prefix: string) => {
    let best = null as null | { pos: Vector3 };
    for (const e of r!.combat.enemies) {
      if (!e.alive || !e.spawnId.startsWith(prefix)) continue;
      if (!best || e.pos.distanceTo(r!.player.pos) < best.pos.distanceTo(r!.player.pos)) best = e;
    }
    return best;
  };

  it('in a running gallery it leads to the nearest foe still standing, not the site (the Gull deck marker sat in her mainmast)', () => {
    r = makeRig();
    r.rpg.dev.setLevel(12);
    advanceTo(r, 'mq05', 'galleries');
    r.site('rootvault_g1', 0, 0, 10);
    r.site('rootvault_g2', 160, 0, 10);
    r.site('rootvault_g3', -160, 0, 10);
    r.player.invulnerable = true;
    r.at(-3, 2);
    r.run(0.6);
    const gal = r.director.spawner.galleries.find((g) => g.def.id === 'rootvault_g1')!;
    expect(gal.active).toBe(true);
    // the nearest falls, and the marker moves on to the next, down to the last one
    const site = r.sites.get('rootvault_g1')!.pos;
    let checked = 0;
    for (let guard = 0; guard < 20; guard++) {
      // (refreshed every 0.25 s: freeze the fight between the refresh and the look)
      r.run(0.3);
      const foe = nearestFoe('rootvault_g1');
      if (!foe) break;
      const wp = r.director.waypoint!;
      expect(wp.pos.distanceTo(foe.pos)).toBeLessThan(1);
      expect(foe.pos.distanceTo(site), 'a foe off the site').toBeGreaterThan(1);
      expect(wp.pos.distanceTo(site)).toBeGreaterThan(0.5);
      checked++;
      r.combat.playerMelee({
        origin: foe.pos.clone().setY(foe.pos.y + 0.5), dir: new Vector3(1, 0, 0), range: 0.3, arcDeg: 360, height: 3,
        power: 1e4, knock: 0, lift: 0, stagger: 0, tag: 'glaive',
      });
    }
    expect(checked).toBeGreaterThanOrEqual(3);
    expect(nearestFoe('rootvault_g1')).toBe(null);
  });

  it('in a running encounter it leads to the nearest raider of the wave', () => {
    r = makeRig();
    r.rpg.dev.setLevel(12);
    r.site('windfall_lookout', 0, 0, 10);
    advanceTo(r, 'mq04', 'raid');
    r.player.invulnerable = true;
    r.goto('windfall_lookout');
    r.run(6); // glided in
    expect(r.director.spawner.encounters.get('windfall_raid')!.state).toBe('running');
    // she backs off 25 m (inside the encounter's hold): they follow, and the marker with them
    r.at(-25, 0);
    r.run(4);
    const foe = nearestFoe('windfall_raid_w1')!;
    expect(foe.pos.distanceTo(r.sites.get('windfall_lookout')!.pos)).toBeGreaterThan(8);
    expect(r.director.waypoint!.pos.distanceTo(foe.pos)).toBeLessThan(1);
  });

  it('after defeat the kites can ground Galecaller again without restoring the flock or gun crews', () => {
    r = makeRig({ ambient: ambient('shrine_gale_warden','shrine_gale_flock','shrine_gale_guns'), islands: { shrine_gale: [100, 0] } });
    r.npc('shrine_gale', 100, 0, 'object');
    r.npc('shrine_gale_vane', 88, 1, 'object');
    r.site('shrine_gale_check', 91, 13, 3);
    r.site('shrine_gale_finish', 108, 12, 3);
    r.site('westgate', 0, 0, 10);
    advanceTo(r, 'mq08', 'shrines');
    for (const part of ['aligned', 'check', 'ready']) r.rpg.flagEvent('shrine_gale_' + part);
    r.at(91, 0);
    r.run(1);
    expect(r.combat.groupAlive('shrine_gale_warden')).toBe(1);
    r.rpg.takeDamage(1e6);
    r.run(3);
    expect(r.rpg.flag('shrine_gale_ready')).toBe(1);
    expect(r.rpg.flag('shrine_gale_recall')).toBe(1);
    r.player.invulnerable = true;
    r.use('shrine_gale_vane');
    r.player.mode = 'board';
    r.goto('shrine_gale_finish');
    expect(r.rpg.flag('shrine_gale_recall')).toBe(2);
    r.goto('shrine_gale_check');
    expect(r.rpg.flag('shrine_gale_recall')).toBe(3);
    r.goto('shrine_gale_finish');
    expect(r.rpg.flag('shrine_gale_recall')).toBe(0);
    expect(r.of('galeSignal').map((e) => e.stage)).toEqual(['vane', 'wing']);
    expect(r.combat.groupAlive('shrine_gale_flock')).toBe(0);
    expect(r.combat.groupAlive('shrine_gale_guns')).toBe(0);
    expect(r.combat.groupAlive('shrine_gale_warden')).toBe(1);
  });

  it('a shrine held by its warden names the warden while it lives, and nobody once it is dead', () => {
    r = makeRig({ ambient: ambient('shrine_gale_warden'), islands: { shrine_gale: [100, 0] } });
    r.npc('shrine_gale', 100, 0, 'object');
    advanceTo(r, 'mq08', 'shrines');
    r.at(80, 0);
    r.run(0.6);
    expect(r.combat.groupAlive(HELD_BY.shrine_gale)).toBe(1);
    expect(r.director.waypoint?.label).toBe('Light the Gale Shrine');
    expect(r.director.waypoint?.hold).toBe(ENEMY_DEFS.elite_gale.name);
    expect(ENEMY_DEFS.elite_gale.name).toBe('Galecaller');
    r.kill(HELD_BY.shrine_gale);
    expect(r.combat.groupAlive(HELD_BY.shrine_gale)).toBe(0);
    r.run(0.3);
    expect(r.director.waypoint?.label).toBe('Light the Gale Shrine');
    expect(r.director.waypoint?.hold).toBe('');
  });

  it('on a ship, on the deck above a gallery, it stands on the stairs down to that deck (`<site>_way`)', () => {
    r = makeRig();
    const ship = { id: 'ship', carry: () => 0 };
    const deck = (id: string, y: number, z: number) => r!.sites.set(id, new Vector3(0, ISLAND_Y + y, z), { radius: 9, halfHeight: 4, platform: ship });
    deck('gull_rigging', 13, 27);
    deck('gull_deck', 0, 8);
    deck('gull_gundeck', -5.5, -20);
    r.sites.set('gull_deck_way', new Vector3(5.2, ISLAND_Y + 6.5, 8.5), { platform: ship });
    r.sites.set('gull_gundeck_way', new Vector3(0, ISLAND_Y - 2.75, -11.75), { platform: ship });
    advanceTo(r, 'mq09', 'deck');
    r.player.invulnerable = true;
    // in the rigging, the main deck below: its stairs
    r.player.platform = ship;
    r.player.teleport(new Vector3(0, ISLAND_Y + 13, 27));
    r.run(0.3);
    expect(r.director.waypoint!.pos.toArray()).toEqual(r.sites.get('gull_deck_way')!.pos.toArray());
    // not on the ship (flying past above it): the deck itself
    r.player.platform = null;
    r.run(0.3);
    expect(r.director.waypoint!.pos.toArray()).toEqual(r.sites.get('gull_deck')!.pos.toArray());
    // the gun deck's step, on the main deck: the stairs down to the gun deck
    r.rpg.dev.completeStep();
    r.player.platform = ship;
    r.player.teleport(new Vector3(0, ISLAND_Y, 30));
    r.run(0.3);
    expect(r.director.waypoint!.label).toBe('Silence the gun deck');
    expect(r.director.waypoint!.pos.toArray()).toEqual(r.sites.get('gull_gundeck_way')!.pos.toArray());
  });

  it('flags the player controller raises use hint_<flag> sites', () => {
    r = makeRig();
    advanceTo(r, 'mq07', 'land');
    r.run(0.3);
    expect(r.director.waypoint).toBe(null);
    r.site('hint_mossback_landed', 70, 10, 0);
    r.run(0.3);
    expect(r.director.waypoint?.pos.toArray()).toEqual([70, ISLAND_Y, 10]);
  });
});

describe('save / load', () => {
  it('round-trips discovered zones, cleared galleries, collectibles and the shrine position', () => {
    const rig = makeRig();
    r = rig;
    rig.site('westgate', -150, 0, 20);
    rig.site('kitewick', 0, 0, 30, 1);
    rig.site('rootvault_g1', 100, 100, 10);
    rig.sites.addCollectible({ id: 'vista_1', kind: 'vista', pos: new Vector3(20, ISLAND_Y + 1, 0) });
    rig.rpg.dev.setLevel(12);
    advanceTo(rig, 'mq05', 'galleries');
    rig.goto('rootvault_g1');
    rig.run(0.5);
    rig.kill('rootvault_g1');
    rig.run(1);
    rig.at(20, 0);
    rig.run(0.2);
    rig.rpg.unlockShrine('kitewick');
    rig.at(5, 5);
    rig.run(0.2);
    rig.director.save();
    expect(rig.dirStorage.data.get(DIRECTOR_SAVE_KEY)).toBeTruthy();
    const rpgStorage = rig.rpgStorage;
    const dirStorage = rig.dirStorage;
    rig.dispose();

    r = makeRig({ rpgStorage, dirStorage });
    r.site('westgate', -150, 0, 20);
    r.site('kitewick', 0, 0, 30, 1);
    r.site('rootvault_g1', 100, 100, 10);
    let hidden = 0;
    r.sites.addCollectible({ id: 'vista_1', kind: 'vista', pos: new Vector3(20, ISLAND_Y + 1, 0), onFound: () => hidden++ });
    r.at(-100, -100);
    expect(r.director.load()).toBe(true);
    expect([...r.director.discovered].sort()).toEqual(['kitewick', 'rootvault_g1']);
    expect(hidden).toBe(1);
    expect(r.sites.collectibles[0].found).toBe(true);
    expect(r.player.pos.distanceTo(r.sites.get('kitewick')!.pos)).toBeLessThan(0.2);
    expect(r.player.yaw).toBe(1);
    r.run(0.5);
    // g1 stays cleared: entering it spawns nothing
    r.goto('rootvault_g1');
    r.run(1);
    expect(r.combat.enemies.filter((e) => e.spawnId.startsWith('rootvault_g1'))).toHaveLength(0);
    expect(r.rpg.trackedQuest?.objectives[0].done).toBe(true);
    r.director.reset();
    expect(JSON.parse(r.dirStorage.data.get(DIRECTOR_SAVE_KEY)!)).toMatchObject({ discovered: [], cleared: [] });
    expect(r.director.discovered.size).toBe(0);
    expect(r.rpg.trackedQuest?.id).toBe('mq01');
  });

  it('commits the current objective in the first frame, including a reward after the step event', () => {
    r = makeRig();
    r.run(0.1);
    r.rpg.dev.completeStep();
    r.rpg.dev.completeStep();
    r.rpg.core.setFlag('reward_after_step', 1);
    r.run(1 / 60);
    const pair = readSavePair(r.dirStorage);
    expect(pair.director).toBeTruthy();
    const save = JSON.parse(pair.rpg!);
    expect(save.quests.active).toContainEqual(expect.objectContaining({id:'mq01', stepId:'bridges'}));
    expect(save.flags.reward_after_step).toBe(1);
    expect(r.director.flushPendingSave()).toBe(false);
  });

  it('saves a paused change once, without waiting for the next update', () => {
    r = makeRig();
    r.director.reset();
    r.rpg.core.setFlag('changed_in_bag', 1);
    expect(r.director.flushPendingSave()).toBe(true);
    expect(JSON.parse(readSavePair(r.dirStorage).rpg!).flags.changed_in_bag).toBe(1);
    expect(r.director.flushPendingSave()).toBe(false);
  });
});
