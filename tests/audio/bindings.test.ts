import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { Emitter, type GameEvents } from '../../src/core/events';
import type { PlayOpts, SfxName, StingKind } from '../../src/core/audio';
import type { Enemy, EnemyKind, Projectile, Rank } from '../../src/game/contracts';
import { AMBIENT_SETTLE, bindAudio, COMBAT_HOLD, MoodDirector, musicMoodFor, type MoodContext } from '../../src/game/audioBindings';
import { createRpg } from '../../src/game/rpg';
import { memoryStorage } from '../../src/game/rpg/save';

function fakeAudio() {
  const calls: { name: SfxName; opts: PlayOpts }[] = [];
  const stings: StingKind[] = [];
  const dialogue: boolean[] = [];
  const unread: [number, boolean][] = [];
  const scores: number[] = [];
  return {
    calls,
    stings,
    dialogue, unread, scores,
    names: () => calls.map((c) => c.name),
    play(name: SfxName, opts?: PlayOpts) {
      calls.push({ name, opts: { ...opts } });
    },
    sting(kind: StingKind) {
      stings.push(kind);
    },
    setDialogue(active: boolean) { dialogue.push(active); },
    setReachUnread(count: number, quiet = false) { unread.push([count, quiet]); },
    setChimes(mask: number) { scores.push(mask); },
  };
}

function rig() {
  const bus = new Emitter<GameEvents>();
  const audio = fakeAudio();
  let t = 100;
  const off = bindAudio(audio, bus, { now: () => t });
  return { bus, audio, off, tick: (s = 1) => (t += s) };
}

function enemy(kind: EnemyKind, o: { rank?: Rank; fx?: Record<string, number>; attackId?: string } = {}): Enemy {
  return {
    id: 1, kind, defId: kind, name: kind, level: 3, rank: o.rank ?? 'normal', pos: new Vector3(5, 100, 2), vel: new Vector3(),
    yaw: 0, hp: 50, maxHp: 100, state: 'idle', stateTime: 0, stateDur: 0, attackId: o.attackId ?? '', grounded: true,
    radius: 0.5, height: 1.8, scale: 1, flying: false, alive: true, engaged: true, spawnId: '', platform: null, fx: o.fx ?? {},
  };
}

const hit = (e: Enemy, o: Partial<GameEvents['enemyHit']> = {}): GameEvents['enemyHit'] => ({
  enemy: e, amount: 10, crit: false, pos: new Vector3(1, 2, 3), dir: new Vector3(1, 0, 0), tag: 'fan', killed: false,
  fromPlayer: true, shove: 4, ...o,
});

const proj = (kind: Projectile['kind']): Projectile => ({
  id: 1, kind, fromPlayer: true, pos: new Vector3(), vel: new Vector3(), charge: 1, age: 0, alive: false, fx: {},
});

const flush = () => new Promise<void>((r) => queueMicrotask(r));

it('coalesces a Reach invitation and restores the badge silently', async () => {
  const { bus, audio } = rig();
  bus.emit('happeningStarted', { id: 'merchant_balloon', title: '', description: '', duration: 10 });
  bus.emit('reachChanged', { unread: 1 });
  bus.emit('reachChanged', { unread: 1 });
  await flush();
  expect(audio.unread).toEqual([[1, false]]);
  expect(audio.stings).toEqual([]);

  // The ferry can close one call and post its replacement in a single event chain.
  bus.emit('reachChanged', { unread: 0 });
  bus.emit('reachChanged', { unread: 1 });
  await flush();
  expect(audio.unread.slice(-2)).toEqual([[0, false], [1, false]]);

  bus.emit('reachChanged', { unread: 0 });
  bus.emit('reachChanged', { unread: 1 });
  bus.emit('rpgRestored', {});
  await flush();
  expect(audio.unread.at(-1)).toEqual([1, true]);
  bus.emit('flagChanged', { flag: 'reach_muted', value: 1 });
  bus.emit('reachChanged', { unread: 0 });
  await flush();
  expect(audio.unread.at(-1)).toEqual([0, true]);
});

it('lets the Belfry response carry its own progression cue from the updraft', async () => {
  const { bus, audio } = rig();
  bus.emit('unlocked', { id: 'great_updraft' });
  bus.emit('questCompleted', { questId: 'mq06', title: 'Under the Islands' });
  bus.emit('questStarted', { questId: 'mq07', title: 'Riding Old Mossback' });
  bus.emit('questUpdated', { questId: 'mq07' });
  await flush();
  expect(audio.names()).toEqual(['belfry_wake']);
  expect(audio.calls[0].opts.pos).toMatchObject({ x: 106, z: 106 });
  expect(audio.stings).toEqual([]);
});

it('rebuilds the score from an actual Continue and plays the homecoming instead of the ordinary quest sting', () => {
  const { bus, audio } = rig();
  const rpg = createRpg({ bus, storage: memoryStorage(), autoload: false });
  try {
    rpg.dev.give('chime_depths');
    rpg.dev.give('chime_gale');
    expect(audio.scores.at(-1)).toBe(5);
    expect(audio.names()).toEqual(expect.arrayContaining(['chime_depths', 'chime_gale']));
    const save = rpg.savePayload();
    rpg.reset(false);
    expect(audio.scores.at(-1)).toBe(0);
    audio.calls.length = 0;
    expect(rpg.load(save)).toBe(true);
    expect(audio.scores.at(-1)).toBe(5);
    expect(audio.names()).not.toContain('chime_depths');
    expect(audio.names()).not.toContain('chime_gale');
    bus.emit('questCompleted', { questId: 'mq10', title: 'The Storm Crown' });
    expect(audio.stings.at(-1)).toBe('homecoming');
  } finally {
    rpg.dispose();
  }
});

describe('bindAudio: combat', () => {
  it('weapon-appropriate hit sounds with position; crits and stone bodies add their own', () => {
    const { bus, audio, tick } = rig();
    bus.emit('enemyHit', hit(enemy('deckhand')));
    expect(audio.calls[0].name).toBe('fan_hit');
    expect(audio.calls[0].opts.pos).toEqual({ x: 1, y: 2, z: 3 });
    tick();
    bus.emit('enemyHit', hit(enemy('deckhand'), { tag: 'glaive', crit: true }));
    expect(audio.names().slice(1)).toEqual(['glaive_hit', 'hit_crit']);
    tick();
    bus.emit('enemyHit', hit(enemy('sentinel')));
    bus.emit('enemyHit', hit(enemy('keelwarden', { rank: 'boss' }), { tag: 'bolt' }));
    expect(audio.names().slice(3)).toEqual(['hit_stone']); // second is throttled (same frame)
    tick();
    // projectile impacts come from projectileHit, not enemyHit
    bus.emit('enemyHit', hit(enemy('deckhand'), { tag: 'bolt' }));
    bus.emit('enemyHit', hit(enemy('deckhand'), { tag: 'bomb', fromPlayer: false }));
    expect(audio.names().length).toBe(4);
    bus.emit('projectileHit', { p: proj('bolt'), pos: new Vector3(), normal: new Vector3(), enemy: null, hitPlayer: false });
    bus.emit('projectileHit', { p: proj('hawk'), pos: new Vector3(), normal: new Vector3(), enemy: null, hitPlayer: false });
    bus.emit('projectileHit', { p: proj('enemyBomb'), pos: new Vector3(), normal: new Vector3(), enemy: null, hitPlayer: true });
    expect(audio.names().slice(4)).toEqual(['bolt_hit', 'hawk_hit', 'explosion']);
  });

  it('throttles a sound that fires many times in one frame', () => {
    const { bus, audio, tick } = rig();
    for (let i = 0; i < 8; i++) bus.emit('enemyHit', hit(enemy('deckhand')));
    expect(audio.names()).toEqual(['fan_hit']);
    tick(0.05);
    bus.emit('enemyHit', hit(enemy('deckhand')));
    expect(audio.names()).toEqual(['fan_hit', 'fan_hit']);
  });

  it('deaths and knock-offs (one knock_off per enemy)', () => {
    const { bus, audio, tick } = rig();
    const e = enemy('goat');
    bus.emit('enemyLeftEdge', { enemy: e });
    tick();
    bus.emit('enemyKilled', { enemy: e, pos: new Vector3(), knockedOff: true, byPlayer: true });
    expect(audio.names()).toEqual(['knock_off', 'enemy_die']);
    tick();
    bus.emit('enemyKilled', { enemy: enemy('wisp'), pos: new Vector3(), knockedOff: true, byPlayer: true });
    expect(audio.names().slice(2)).toEqual(['enemy_die', 'knock_off']);
    tick();
    bus.emit('enemyKilled', { enemy: enemy('vane', { rank: 'boss' }), pos: new Vector3(), knockedOff: true, byPlayer: true });
    expect(audio.names().at(-1)).toBe('three_winds');
    expect(audio.stings).toEqual([]);
  });

  it('per-kind attack tells and active sounds', () => {
    const { bus, audio, tick } = rig();
    const cases: [EnemyKind, string, 'windup' | 'active', SfxName][] = [
      ['goat', 'ram', 'windup', 'goat_bleat'],
      ['goat', 'ram', 'active', 'goat_charge'],
      ['gunner', 'shot', 'windup', 'rifle_ready'],
      ['gunner', 'shot', 'active', 'gun_fire'],
      ['bombardier', 'bomb', 'windup', 'powder_lift'],
      ['grask', 'anchor', 'windup', 'rigging_pull'],
      ['vane', 'gale_sweep', 'windup', 'gale_draw'],
      ['vane', 'gale_sweep', 'active', 'gale_burst'],
      ['sentinel', 'slam', 'active', 'golem_slam'],
      ['keelwarden', 'fist', 'active', 'boss_slam'],
      ['stormcrow', 'spit', 'active', 'thunder'],
      ['zephra', 'breath', 'windup', 'eel_cry'],
      ['gloomwing', 'bite', 'windup', 'bat_squeak'],
    ];
    for (const [kind, attackId, phase, want] of cases) {
      tick();
      const n = audio.calls.length;
      bus.emit('enemyAttack', { enemy: enemy(kind), attackId, phase });
      expect(audio.calls[n]?.name, `${kind}:${attackId}:${phase}`).toBe(want);
      expect(audio.calls[n].opts.pos).toBeDefined();
    }
  });

  it('repeats each acquired Chime at release and resumes a partly freed dragon quietly', () => {
    const {bus, audio, tick} = rig();
    for(const itemId of ['chime_depths','chime_tides','chime_gale']) {
      bus.emit('itemAdded', {itemId,count:1,total:1});
    }
    const z=enemy('zephra',{rank:'boss',fx:{lock0:0,lock1:1,lock2:1,openLock:1}});
    tick();
    bus.emit('bossPhase',{enemy:z,phase:2});
    bus.emit('enemyHit',hit(z,{tag:'bolt'}));
    expect(audio.names()).toEqual(['chime_depths','chime_tides','chime_gale','captive_wind','eel_cry']);
    tick();
    z.fx.lock1=0;
    bus.emit('enemyHit',hit(z,{tag:'bolt'}));
    const pos = new Vector3(4, 103, -14);
    bus.emit('zephraLockBroken', { enemy: z, index: 1, pos });
    bus.emit('projectileHit', { p: proj('bolt'), pos, normal: new Vector3(), enemy: z, hitPlayer: false, lock: 'broken' });
    expect(audio.names().slice(-2)).toEqual(['chain_break','chime_tides']);
    expect(audio.calls.at(-1)?.opts.pos).toEqual(pos);
  });
  it('gives each accepted practice kite hit its own spatial note', () => {
    const { bus, audio } = rig();
    const dir = new Vector3(1, 0, 0);
    const first = new Vector3(8, 108, -12), second = new Vector3(10, 111, 9);
    bus.emit('practiceKiteHit', { index: 0, pos: first, dir, kind: 'spark', charge: 1 });
    bus.emit('practiceKiteHit', { index: 1, pos: second, dir, kind: 'bolt', charge: 0.12 });
    expect(audio.names()).toEqual(['practice_kite_hit', 'practice_kite_hit']);
    expect(audio.calls.map(({ opts }) => opts.pos)).toEqual([first, second]);
    expect(audio.calls[1].opts.pitch).toBeGreaterThan(audio.calls[0].opts.pitch!);
  });
  it('spawns, boss phases, Zephra chain-locks', () => {
    const { bus, audio, tick } = rig();
    bus.emit('enemySpawned', { enemy: enemy('kiteRaider', { fx: { kite: 1 } }) });
    bus.emit('enemySpawned', { enemy: enemy('goat', { rank: 'elite' }) });
    bus.emit('enemySpawned', { enemy: enemy('deckhand') });
    expect(audio.names()).toEqual(['kite_flap', 'elite_roar']);
    tick();
    bus.emit('bossPhase', { enemy: enemy('grask', { rank: 'boss' }), phase: 0 });
    bus.emit('bossPhase', { enemy: enemy('grask', { rank: 'boss' }), phase: 1 });
    expect(audio.names().slice(2)).toEqual(['boss_roar']);
    expect(audio.stings).toEqual(['bossIntro']);
    tick();
    const z = enemy('zephra', { rank: 'boss', fx: { lock0: 1, lock1: 1, lock2: 1 } });
    bus.emit('enemyHit', hit(z, { tag: 'bolt' }));
    expect(audio.names()).not.toContain('chain_break');
    const pos = new Vector3(2, 105, 3);
    bus.emit('projectileHit', { p: proj('bolt'), pos, normal: new Vector3(), enemy: z, hitPlayer: false, lock: 'closed' });
    expect(audio.names().at(-1)).toBe('collar_impact');
    expect(audio.calls.at(-1)?.opts.power).toBe(0.2);
    bus.emit('enemyKilled', { enemy: enemy('grask', { rank: 'boss' }), pos, knockedOff: false, byPlayer: true });
    expect(audio.stings).toEqual(['bossIntro', 'victory']);
  });

  it('plays each fuse from its own resting point, including two kegs that land together', () => {
    const { bus, audio } = rig();
    const first = new Vector3(-2, 102, 3);
    const second = new Vector3(3, 102, 1);
    bus.emit('projectileArmed', { p: proj('enemyBomb'), pos: first, duration: 0.85 });
    bus.emit('projectileArmed', { p: proj('enemyBomb'), pos: second, duration: 0.85 });
    expect(audio.names()).toEqual(['bomb_fuse', 'bomb_fuse']);
    expect(audio.calls.map(call => call.opts.pos)).toEqual([first, second]);
  });
});

describe('bindAudio: rpg + world', () => {
  it('lets the renderer wait for the conversation to finish before the level phrase', () => {
    const bus = new Emitter<GameEvents>();
    const audio = fakeAudio();
    const pending: (()=>void)[]=[];
    const off=bindAudio(audio,bus,{presentLevel:play=>pending.push(play)});
    bus.emit('levelUp',{level:3,maxHp:193});
    expect(audio.names()).toEqual([]);
    expect(audio.stings).toEqual([]);
    pending[0]();
    expect(audio.names()).toEqual(['level_up']);
    expect(audio.stings).toEqual(['levelUp']);
    off();
  });

  it('level, xp, loot by rarity, coins (not on top of a loot pickup)', async () => {
    const { bus, audio, tick } = rig();
    bus.emit('levelUp', { level: 2, maxHp: 156 });
    expect(audio.names()).toEqual(['level_up']);
    expect(audio.stings).toEqual(['levelUp']);
    bus.emit('xpGained', { amount: 10, source: 'kill', xp: 10, level: 1 });
    bus.emit('xpGained', { amount: 10, source: 'kill', xp: 20, level: 1 });
    expect(audio.names().filter((n) => n === 'xp')).toHaveLength(1);
    tick();
    bus.emit('marksChanged', { marks: 30, delta: 5 });
    bus.emit('lootCollected', { dropId: 1, auto: false, rarity: 'epic', marks: 5 });
    await flush();
    expect(audio.names().slice(2)).toEqual(['loot_rare']);
    tick();
    bus.emit('marksChanged', { marks: 20, delta: -10 });
    await flush();
    expect(audio.names()).not.toContain('coin');
    bus.emit('marksChanged', { marks: 40, delta: 20 });
    await flush();
    expect(audio.names().at(-1)).toBe('coin');
    tick();
    bus.emit('lootCollected', { dropId: 2, auto: false, rarity: 'common', marks: 0 });
    expect(audio.names().at(-1)).toBe('loot');
  });

  it('quests: accept / update / complete without stacking', async () => {
    const { bus, audio, tick } = rig();
    bus.emit('questStarted', { questId: 'mq01', title: 'A Step Into Sky' });
    bus.emit('questStepChanged', { questId: 'mq01', stepIndex: 0, stepId: 'oda', title: '' });
    await flush();
    expect(audio.names()).toEqual(['quest_accept']);
    tick();
    bus.emit('questUpdated', { questId: 'mq01' });
    await flush();
    expect(audio.names().at(-1)).toBe('quest_update');
    tick();
    bus.emit('questUpdated', { questId: 'mq01' });
    bus.emit('questCompleted', { questId: 'mq01', title: 'A Step Into Sky' });
    await flush();
    expect(audio.names().slice(2)).toEqual(['quest_complete']);
    expect(audio.stings).toEqual(['questComplete']);
  });

  it('leaves the Windfall lookout handoff quiet while preserving later raid feedback', async () => {
    const { bus, audio, tick } = rig();
    bus.emit('questUpdated', { questId: 'mq03' });
    bus.emit('questCompleted', { questId: 'mq03', title: 'The Wind Is a Road' });
    bus.emit('questStarted', { questId: 'mq04', title: 'Teeth of the Gale-Thief' });
    bus.emit('questStepChanged', { questId: 'mq04', stepIndex: 0, stepId: 'raid', title: 'Raid on the Windfall' });
    await flush();
    expect(audio.names()).toEqual([]);
    expect(audio.stings).toEqual([]);

    tick();
    bus.emit('questUpdated', { questId: 'mq04' });
    await flush();
    expect(audio.names()).toEqual(['quest_update']);
  });

  it('vitals, falls, collectibles, shrines, gear, consumables, dialog, happenings', () => {
    const { bus, audio, tick } = rig();
    const seq: [() => void, SfxName | null, StingKind | null][] = [
      [() => bus.emit('playerDamaged', { amount: 10, raw: 11, hp: 100, maxHp: 120 }), 'hurt', null],
      [() => bus.emit('playerDamaged', { amount: 24, raw: 24, hp: 76, maxHp: 120, source: 'cloud' }), null, null],
      [() => bus.emit('playerDied', { marksLost: 3 }), 'death', 'death'],
      [() => bus.emit('playerFell', {}), 'cloud_catch', null],
      [() => bus.emit('playerRespawned', {}), 'respawn', null],
      [() => bus.emit('collectibleFound', { kind: 'chime', id: 'c1', have: 1, total: 30 }), 'chime_collect', null],
      [() => bus.emit('collectibleFound', { kind: 'vista', id: 'v1', have: 1, total: 8 }), 'chime_collect', 'vista'],
      [() => bus.emit('shrineUnlocked', { id: 'westgate' }), 'shrine_light', null],
      [() => bus.emit('equipmentChanged', { slot: 'melee', itemId: 'fan_gale' }), 'ui_equip', null],
      [() => bus.emit('itemUsed', { itemId: 'tonic', effect: 'heal' }), 'tonic', null],
      [() => bus.emit('dialogChanged', { view: { npcId: 'oda', speaker: 'Oda', title: '', lines: [], choices: [] } }), 'talk_blip', null],
      [() => bus.emit('dialogChanged', { view: null }), null, null],
      [() => bus.emit('happeningStarted', { id: 'starfall', title: '', description: '', duration: 90 }), null, 'discover'],
    ];
    for (const [fire, sfx, sting] of seq) {
      tick();
      const n = audio.calls.length, s = audio.stings.length;
      fire();
      expect(audio.calls.slice(n).map((c) => c.name)).toEqual(sfx ? [sfx] : []);
      expect(audio.stings.slice(s)).toEqual(sting ? [sting] : []);
    }
  });

  it('unbinding stops everything', () => {
    const { bus, audio, off } = rig();
    off();
    bus.emit('levelUp', { level: 2, maxHp: 156 });
    bus.emit('enemyHit', hit(enemy('deckhand')));
    expect(audio.calls).toHaveLength(0);
    expect(audio.stings).toHaveLength(0);
  });
});

describe('music moods', () => {
  const base: MoodContext = {
    inCombat: false, bossActive: false, tier: 'road', inVillage: false, inDungeon: false, flying: false, title: false, victory: false,
  };
  it('maps context to a mood by priority', () => {
    expect(musicMoodFor(base)).toBe('explore');
    expect(musicMoodFor({ ...base, tier: 'low' })).toBe('underglow');
    expect(musicMoodFor({ ...base, tier: 'high' })).toBe('heights');
    expect(musicMoodFor({ ...base, tier: 'crown' })).toBe('crown');
    expect(musicMoodFor({ ...base, inVillage: true })).toBe('village');
    expect(musicMoodFor({ ...base, inVillage: true, flying: true })).toBe('flight');
    expect(musicMoodFor({ ...base, inDungeon: true, flying: true })).toBe('dungeon');
    expect(musicMoodFor({ ...base, inDungeon: true, inCombat: true })).toBe('combat');
    expect(musicMoodFor({ ...base, inCombat: true, bossActive: true })).toBe('boss');
    expect(musicMoodFor({ ...base, bossActive: true, victory: true })).toBe('victory');
    expect(musicMoodFor({ ...base, victory: true, title: true })).toBe('title');
  });

  it('holds combat ~4 s after the fight, settles ambient changes, switches title/victory at once', () => {
    const d = new MoodDirector();
    const step = (s: number, ctx: MoodContext) => {
      let m = d.mood;
      for (let t = 0; t < s - 1e-9; t += 0.1) m = d.update(0.1, ctx);
      return m;
    };
    expect(d.update(0.1, { ...base, title: true })).toBe('title');
    expect(d.update(0.1, base)).toBe('explore');
    expect(d.update(0.1, { ...base, inCombat: true })).toBe('combat');
    // brief lulls between swings keep the combat score
    expect(step(1.5, base)).toBe('combat');
    expect(d.update(0.1, { ...base, inCombat: true })).toBe('combat');
    expect(step(COMBAT_HOLD - 0.3, base)).toBe('combat');
    expect(step(0.5, base)).toBe('explore');
    // a short hop on the board does not restart the score
    expect(step(AMBIENT_SETTLE - 0.3, { ...base, flying: true })).toBe('explore');
    expect(step(0.5, { ...base, flying: true })).toBe('flight');
    // boss outranks combat while held
    expect(d.update(0.1, { ...base, bossActive: true, inCombat: true })).toBe('boss');
    expect(d.update(0.1, { ...base, inCombat: true })).toBe('boss');
    expect(d.update(0.1, { ...base, victory: true })).toBe('victory');
  });
});
