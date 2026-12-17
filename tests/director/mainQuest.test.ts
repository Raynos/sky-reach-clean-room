/**
 * The whole main quest, mq01 → mq10, driven only through director-level
 * inputs: the player is teleported between sites, talks and interacts via the
 * prompt + interact button, and kills what the director spawned through
 * combat. Flags the player controller raises (board_mounted, the sky roads,
 * mossback_landed, practice kites) are emitted on the bus as the view would.
 */
import { afterEach, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { bus } from '../../src/core/events';
import { MAIN_QUEST_IDS, QUESTS } from '../../src/game/data/quests';
import { advanceTo, ambient, ISLAND_Y, makeRig, type Rig } from './helpers';

let r: Rig | null = null;
afterEach(() => {
  r?.dispose();
  r = null;
});

const flag = (f: string) => bus.emit('questFlag', { flag: f });

function step(rig: Rig): string | null {
  const t = rig.rpg.trackedQuest;
  return t ? `${t.id}/${QUESTS[t.id].steps[t.stepIndex].id}` : null;
}

function layout(rig: Rig): void {
  const S = (id: string, x: number, z: number, radius: number, yaw = 0) => rig.site(id, x, z, radius, yaw);
  S('westgate', -180, 0, 20, Math.PI / 2);
  S('kitewick', -90, 0, 30);
  S('kitewick_square', -90, 0, 8);
  S('kitewick_boardwright', -100, 20, 5);
  S('kitewick_fanmaker', -80, -20, 5);
  S('kitewick_dock', -65, 10, 5);
  S('windfall_lookout', 0, -150, 10);
  S('anchorhold', 60, -60, 20);
  S('rootvault_entrance', 100, -60, 6);
  S('rootvault_g1', 140, -60, 10);
  S('rootvault_g2', 170, -20, 10);
  S('rootvault_g3', 170, 30, 10);
  S('rootvault_heart', 130, 70, 16);
  S('fisher_cove', -40, 100, 12);
  S('sunken_belfry', 40, 160, 20);
  S('mossback_shrine', -120, 130, 12);
  S('heights_dock', -140, -110, 10);
  S('gull_rigging', 0, 0, 8);
  S('gull_deck', 0, 40, 8);
  S('gull_gundeck', 40, 40, 8);
  S('gull_hold', 40, 0, 12);
  S('storm_crown', 0, 95, 15);
  S('storm_crown_arena', 0, 95, 28);
  S('oda_ride_watch', -168, 12, 7);
  S('oda_ride_finish', -155, 15, 6);
  S('shrine_gale_check', 63, -161, 6);
  S('shrine_gale_finish', 75, -160, 6);
  const N = (id: string, x: number, z: number) => rig.npc(id, x, z);
  N('oda', -175, 5);
  N('maren', -88, 2);
  N('tam', -100, 22);
  N('ilse', -80, -18);
  N('corwin', -65, 12);
  N('pim', 2, -148);
  N('nan', -40, 102);
  N('suli', -118, 128);
  N('hesk', -138, -108);
  const O = (id: string, x: number, z: number) => rig.npc(id, x, z, 'object');
  O('chime_depths', 130, 72);
  O('rootvault_air_1', 137, -58);
  O('rootvault_air_2', 168, -18);
  O('rootvault_air_3', 168, 32);
  O('windglass_line_1', -136, 60);
  O('windglass_line_2', -144, 60);
  O('belfry_bell', 40, 165);
  O('shrine_ember', -55, -180);
  S('shrine_ember_tow', -46, -178, 5);
  O('shrine_ember_tow', -46, -178);
  O('shrine_gale', 65, -170);
  O('shrine_gale_vane', 57, -170);
  O('shrine_echo', -190, -50);
  O('shrine_echo_answer', -185, -42);
  O('gull_yard', -5, 0);
  O('gull_louvers', 47, 2);
  O('chime_gale', 42, 2);
  O('windheart', 0, 97);
  O('oda_ride_start', -178, 10);
}

/** Kill enemies of an encounter wave by wave until the director reports it cleared. */
function clearEncounter(rig: Rig, id: string): void {
  for (let i = 0; i < 40 && !rig.of('encounterCleared').some((e) => e.id === id); i++) {
    rig.kill(id);
    rig.run(1);
  }
  expect(rig.of('encounterCleared').map((e) => e.id)).toContain(id);
}

function clearGallery(rig: Rig, id: string): void {
  rig.goto(id);
  rig.run(0.5);
  expect(rig.combat.groupAlive(`${id}_0`), id).toBeGreaterThan(0);
  rig.kill(id);
  rig.run(0.5);
  expect(rig.of('questFlag').map((f) => f.flag)).toContain(id);
}

it('mq01 → mq10 is reachable through the director', () => {
  r = makeRig({
    seed: 11,
    ambient: ambient(
      'westgate_road', 'orchard_steps_a', 'sunken_belfry_nest', 'sunken_belfry_tower', 'sunken_belfry_mothergloom',
      'shrine_ember_warden', 'shrine_gale_warden', 'shrine_echo_warden',
    ),
    islands: {
      westgate: [-180, 0], orchard1: [-140, 60], sunken_belfry: [40, 160],
      shrine_ember: [-60, -180], shrine_gale: [60, -170], shrine_echo: [-195, -50],
    },
  });
  const rig = r;
  const { rpg } = rig;
  layout(rig);
  rig.player.invulnerable = true; // perfect dodging: this walks the chain, not the balance
  rpg.dev.setLevel(12);
  rpg.dev.give('glaive_tempest');
  rpg.equip('glaive_tempest');
  rig.goto('westgate');
  rig.run(0.5);

  // ── mq01
  expect(step(rig)).toBe('mq01/oda');
  rig.talk('oda');
  expect(step(rig)).toBe('mq01/goats');
  rig.at(-170, 0);
  rig.run(0.5);
  rig.kill('westgate_road');
  expect(step(rig)).toBe('mq01/bridges');
  rig.goto('kitewick');
  expect(step(rig)).toBe('mq01/maren');
  rig.talk('maren');

  // ── mq02: two finds and three Zephyrlings provide all five slivers
  rig.use('tam');
  rpg.dialog.choose('patch:orchard');
  rpg.dialog.close();
  expect(step(rig)).toBe('mq02/glass');
  rig.use('windglass_line_1');
  rig.use('windglass_line_2');
  rig.at(-140, 60);
  rig.run(0.5);
  rig.kill('orchard_steps');
  rig.run(1);
  expect(rpg.has('windglass', 5)).toBe(true);
  expect(rig.of('lootOrbCollected').length).toBeGreaterThan(0);
  rig.talk('tam');
  expect(rpg.unlocked('threaded_line')).toBe(true);
  flag('first_road_drawn');
  flag('first_road_passenger');

  // ── mq03
  flag('glowbridge_ridden');
  flag('windriver_ridden');
  flag('updraft_ridden');
  expect(step(rig)).toBe('mq03/roads');
  rig.goto('windfall_lookout');
  rig.use('pim');

  // ── mq04: the wind drops while Pim is still speaking; the raiders arrive on release.
  expect(step(rig)).toBe('mq04/raid');
  expect(rpg.dialog.current?.npcId).toBe('pim');
  rig.run(8);
  expect(rig.director.windfallStillness).toBe(1);
  expect(rig.of('encounterStarted')).toEqual([]);
  rpg.dialog.close();
  rig.run(0.5);
  expect(rig.of('encounterStarted').map((e) => e.id)).toEqual(['windfall_raid']);
  rig.run(1.3);
  expect(rig.director.windfallStillness).toBe(0);
  clearEncounter(rig, 'windfall_raid');
  expect(rpg.has('pirate_orders')).toBe(true);
  rig.talk('ilse');
  rig.talk('corwin');
  for (let i = 0; i < 5; i++) flag('kite_target_shot');
  rig.talk('corwin');

  // ── mq05: the Rootvault
  expect(step(rig)).toBe('mq05/anchorhold');
  rig.goto('anchorhold');
  rig.goto('rootvault_entrance');
  expect(step(rig)).toBe('mq05/galleries');
  for (let i = 1; i <= 3; i++) {
    rig.use(`rootvault_air_${i}`);
    clearGallery(rig, `rootvault_g${i}`);
  }
  expect(step(rig)).toBe('mq05/keelwarden');
  rig.goto('rootvault_heart');
  rig.run(1);
  rig.bossKill('rootvault_heart');
  expect(rig.of('bossCleared').map((b) => b.defId)).toContain('boss_keelwarden');
  expect(step(rig)).toBe('mq05/chime');
  rig.use('chime_depths');
  expect(rpg.has('chime_depths')).toBe(true);

  // ── mq06: the Belfry swarm counts by spawn group
  rig.talk('nan');
  expect(step(rig)).toBe('mq06/gloomwings');
  rig.goto('sunken_belfry');
  rig.run(0.5);
  rig.kill('sunken_belfry');
  expect(step(rig)).toBe('mq06/bell');
  rig.use('belfry_bell');
  expect(step(rig)).toBe('mq06/bell');
  expect(rpg.flag('belfry_bell_rung')).toBe(1);
  rig.run(1.3);

  // ── mq07: Old Mossback
  expect(step(rig)).toBe('mq07/land');
  flag('mossback_landed');
  rig.talk('suli');
  expect(step(rig)).toBe('mq07/boarding');
  rig.run(0.5);
  clearEncounter(rig, 'mossback_boarding');
  expect(step(rig)).toBe('mq07/gifts');
  rig.talk('suli');
  expect(rpg.has('hawk_paper')).toBe(true);

  // ── mq08: each shrine is held by its warden
  rig.goto('heights_dock');
  rig.talk('maren');
  expect(rpg.flag('kitewick_launch_ready')).toBe(1);
  flag('kitewick_launched');
  rig.talk('hesk');
  for (const s of ['shrine_gale', 'shrine_ember', 'shrine_echo']) {
    const it = rig.sites.interactable(s)!;
    rig.player.teleport(it.pos.clone().add(new Vector3(0.5, 0, 0)));
    rig.run(0.5);
    expect(rig.director.prompt, `${s} is held`).toBe(null);
    rig.kill(`${s}_warden`);
    if (s === 'shrine_gale') {
      rig.use('shrine_gale_vane');
      rig.player.mode = 'board';
      rig.goto('shrine_gale_check');
      rig.goto('shrine_gale_finish');
      rig.player.mode = 'foot';
    }
    if (s === 'shrine_ember') {
      rig.use('shrine_ember_tow');
      rig.run(1);
      const attackers = rig.combat.enemies.filter((enemy) => enemy.alive && enemy.spawnId.startsWith('ember_tow_defense'));
      expect(attackers.length).toBeGreaterThan(0);
      expect(rig.director.waypoint!.hold).toBe('the raiders at the towline');
      expect(attackers.some((enemy) => enemy.pos.distanceTo(rig.director.waypoint!.target!) < 2)).toBe(true);
      clearEncounter(rig, 'ember_tow_defense');
    }
    if (s === 'shrine_echo') rig.use('shrine_echo_answer');
    rig.use(s);
  }
  expect(rpg.shrineOrder).toEqual(['gale', 'ember', 'echo']);
  expect(step(rig)).toBe('mq08/report');
  flag('kitewick_broadside');

  // ── mq09: the Cinder Gull, deck by deck
  expect(step(rig)).toBe('mq09/rigging');
  rig.use('gull_yard');
  for (const g of ['gull_rigging', 'gull_deck', 'gull_gundeck']) clearGallery(rig, g);
  expect(step(rig)).toBe('mq09/grask');
  rig.goto('gull_hold');
  rig.run(1);
  bus.emit('playerFell', {});
  rig.run(1);
  expect(step(rig)).toBe('mq09/grask');
  expect(rpg.flag('gull_yard')).toBe(1);
  for (const id of ['gull_rigging', 'gull_deck', 'gull_gundeck']) {
    expect(rig.director.spawner.galleries.find((gallery) => gallery.def.id === id)?.cleared).toBe(true);
  }
  rig.goto('gull_hold');
  rig.run(1);
  rig.bossKill('gull_hold');
  rig.use('gull_louvers');
  rig.use('chime_gale');

  // ── mq10: the Storm Crown
  expect(step(rig)).toBe('mq10/crown');
  rig.goto('storm_crown');
  expect(step(rig)).toBe('mq10/windheart');
  expect(rig.combat.enemies.some((e) => e.defId === 'boss_vane')).toBe(false);
  rig.use('windheart');
  rig.run(1);
  expect(rig.combat.enemies.some((e) => e.defId === 'boss_vane')).toBe(true);
  rig.bossKill('storm_crown');
  expect(rpg.flag('zephra_freed')).toBe(1);
  expect(rpg.flag('boss_defeated:vane')).toBe(1);
  expect(step(rig)).toBe('mq10/homeward');
  flag('kitewick_home');
  expect(step(rig)).toBe('mq10/epilogue');
  rig.goto('westgate');
  rig.talk('oda');
  rig.use('oda_ride_start');
  rig.player.mode = 'board';
  rig.goto('oda_ride_watch');
  rig.goto('oda_ride_finish');
  rig.player.mode = 'foot';

  for (const id of MAIN_QUEST_IDS) expect(rpg.quests.isComplete(id), id).toBe(true);
  expect(rig.of('bossCleared').map((b) => b.defId)).toEqual(['boss_keelwarden', 'boss_grask', 'boss_vane']);
  expect(rig.player.pos.y).toBe(ISLAND_Y);
});

it('plays Pim’s quiet beat after a short talk and restores the pending raid on Continue', () => {
  const rig = r = makeRig();
  layout(rig);
  advanceTo(rig, 'mq03', 'pim');
  rig.use('pim');
  rig.rpg.dialog.close();
  rig.run(1.3);
  expect(rig.director.windfallStillness).toBe(1);
  expect(rig.of('encounterStarted')).toEqual([]);
  expect(rig.director.save()).toBe(true);
  expect(rig.director.load()).toBe(true);
  expect(step(rig)).toBe('mq04/raid');
  expect(rig.director.windfallStillness).toBe(0);
  rig.goto('windfall_lookout');
  rig.run(0.5);
  expect(rig.of('encounterStarted').map(({ id }) => id)).toEqual(['windfall_raid']);
});

it('keeps nearby conversations out of both the approach and active raid, while leaving the sail usable', () => {
  const rig = r = makeRig();
  layout(rig);
  rig.npc('brisa', 7, -150);
  rig.npc('dell', 80, -150);
  advanceTo(rig, 'mq03', 'pim');
  rig.use('pim');
  const firstTalk = rig.rpg.dialog.current;
  const pim = rig.sites.interactable('pim')!;
  const raid = rig.director.spawner.encounters.get('windfall_raid')!;
  expect(firstTalk?.npcId).toBe('pim');
  expect(rig.player.frozen).toBe(true);

  rig.rpg.dialog.close();
  rig.press();
  rig.run(.1);
  expect(raid.state).toBe('armed');
  expect(rig.director.prompt).toBeNull();
  expect(rig.rpg.dialog.current).toBeNull();
  expect(rig.player.frozen).toBe(false);

  const raiders = () => rig.combat.enemies.filter((enemy) => enemy.alive && enemy.spawnId.startsWith('windfall_raid'));
  for (let i = 0; i < 180 && !raiders().length; i++) rig.run(1 / 60);
  expect(raiders()).toHaveLength(3);
  expect(raiders().every((enemy) => enemy.pos.distanceTo(rig.player.pos) > 25)).toBe(true);
  rig.director.use(pim);
  rig.run(1 / 60);
  expect(rig.director.prompt).toBeNull();
  expect(rig.rpg.dialog.current).toBeNull();
  rig.at(7, -150);
  rig.run(.1);
  expect(rig.director.prompt).toBeNull();

  rig.talk('dell');
  expect(raid.state).toBe('running');
  rig.npc('windfall_raider_sail', 8, -150, 'object');
  rig.use('windfall_raider_sail');
  expect(raid.state).toBe('done');
  expect(rig.rpg.flag('windfall_raider_sail')).toBe(1);
  expect(step(rig)).toBe('mq04/ilse');
  rig.talk('pim');
  expect(rig.of('npcTalked').map(({ npcId }) => npcId)).toEqual(['pim', 'dell', 'pim']);
});

it('dismisses an ordinary conversation when a live enemy closes in', () => {
  const rig = r = makeRig();
  layout(rig);
  rig.use('pim');
  expect(rig.rpg.dialog.current?.npcId).toBe('pim');
  expect(rig.player.frozen).toBe(true);

  const foe = rig.combat.spawnOne('kite_raider', rig.player.pos.clone().add(new Vector3(0, 0, 10)), 2, { engaged: true });
  rig.run(.06);
  expect(rig.rpg.dialog.current).toBeNull();
  expect(rig.player.frozen).toBe(false);
  expect(rig.director.prompt).toBeNull();

  foe.pos.x += 50;
  rig.run(.06);
  expect(rig.director.prompt?.id).toBe('pim');
});

it('exposes the two ends and cut age of the boarding line without replaying the cut on Continue', () => {
  const rig = r = makeRig();
  layout(rig);
  rig.site('mossback_approach_line', -115, 127);
  rig.npc('mossback_approach_line', -115, 127, 'object');
  rig.site('mossback_line_landing', -108, 125);
  const { director, sites } = rig;
  const cuts: { at: Vector3; landing: Vector3 }[] = [];
  const off = bus.on('mossbackApproachCut', (event) => cuts.push(event));
  try {
    expect(director.mossbackLine).toMatchObject({ phase: 'hidden', age: null });
    advanceTo(rig, 'mq07', 'boarding');
    rig.run(.4);
    const taut = director.mossbackLine!;
    expect(taut.phase).toBe('taut');
    expect(taut.age).toBeCloseTo(.4);
    expect(taut.anchor).toBe(sites.get('mossback_approach_line'));
    expect(taut.landing).toBe(sites.get('mossback_line_landing'));

    rig.use('mossback_approach_line');
    expect(step(rig)).toBe('mq07/gifts');
    expect(director.mossbackLine).toMatchObject({ phase: 'cut', age: 0 });
    expect(cuts).toEqual([{ at: taut.anchor.pos, landing: taut.landing.pos }]);
    rig.run(.4);
    expect(director.mossbackLine?.age).toBeCloseTo(.4);
    expect(director.save()).toBe(true);
    expect(director.load()).toBe(true);
    expect(director.mossbackLine).toMatchObject({ phase: 'cut', age: null });
    expect(cuts).toHaveLength(1);
  } finally {
    off();
  }
});

it.each([0, 3.05, 8.15, 33.3])('takes the exact three airborne riders into combat after %s s of reading', seconds => {
  const rig = r = makeRig();
  layout(rig);
  advanceTo(rig, 'mq03', 'pim');
  rig.use('pim');
  const flight=rig.director.lookout;
  const raiders=()=>rig.combat.enemies.filter(e=>e.alive&&e.spawnId.startsWith('windfall_raid'));
  rig.run(seconds);
  expect(raiders()).toHaveLength(0);
  if(seconds>2.5)expect(flight.riders.every(k=>k.visible)).toBe(true);
  rig.rpg.dialog.close();
  for(let j=0;j<180&&!raiders().length;j++)rig.run(1/60);
  expect(raiders()).toHaveLength(3);
  for(const kite of flight.riders){
    const near=raiders().filter(e=>e.fx.kite&&e.pos.distanceTo(kite.pos)<.01);
    expect(near).toHaveLength(1);
  }
  rig.run(.1);
  expect(flight.riders.every(k=>!k.visible)).toBe(true);
  expect(rig.director.spawner.encounters.get('windfall_raid')!.waves[0][0].g.inbound).toBeUndefined();
  rig.run(5.2);
  expect(raiders().every(e=>!e.fx.kite)).toBe(true);
});
