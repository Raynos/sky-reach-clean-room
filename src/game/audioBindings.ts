/**
 * Game-event → audio bindings, plus the music mood director.
 *
 *   const unbind = bindAudio(audio);          // once, after creating rpg + combat
 *   const moods = new MoodDirector();
 *   // each frame:
 *   audio.setMood(moods.update(dt, { inCombat: combat.inCombat(), bossActive, tier, ... }));
 *
 * Covers combat (hits, deaths, knock-offs, enemy tells, projectile impacts,
 * boss phases), rpg (xp, levels, loot, marks, quests, vitals, collectibles,
 * shrines, equipment, consumables, dialog, happenings) and the world events
 * playerFell / playerRespawned. Player-action sounds (swings, skills, jumps,
 * board, shots, reloads) are played by the player controller, not here.
 *
 * Anything that can fire many times in one frame is throttled per sound, and
 * a few beats that arrive together in one emit chain are coalesced on a
 * microtask (quest_update vs. quest_accept/complete, coin vs. loot pickup).
 */
import { bus as defaultBus, type Emitter, type GameEvents } from '../core/events';
import type { GameAudio, MusicMood, PlayOpts, SfxName } from '../core/audio';
import { CAMPAIGN_CHIMES, chimeMask } from '../core/audio/music/chimes';
import type { Enemy } from './contracts';
import { Vector3 } from 'three';
import { zephraLockPos } from './combat/bosses';
import { GREAT_UPDRAFT } from '../world/layout';
import './combat/events';
import './director/events';
import './rpg/events';
import '../world/worldEvents';

/** The part of GameAudio the bindings use (GameAudio itself satisfies it). */
export type AudioSink = Pick<GameAudio, 'play' | 'sting'> &
  Partial<Pick<GameAudio, 'setDialogue' | 'setReachUnread' | 'setChimes' | 'setSoundPlace'>>;

export interface BindAudioOptions {
  /** Seconds; defaults to performance.now() / 1000. */
  now?: () => number;
  /** Play the level phrase together with the visible celebration. */
  presentLevel?: (play:()=>void)=>void;
}

/** Minimum seconds between two plays of the same sound from these bindings. */
const GAP: Partial<Record<SfxName, number>> = {
  fan_hit: 0.035, glaive_hit: 0.035, hit_crit: 0.05, hit_stone: 0.05, bolt_hit: 0.04, hawk_hit: 0.04,
  enemy_die: 0.05, knock_off: 0.1, explosion: 0.06, wisp_puff: 0.08, lightning: 0.1, chain_break: 0.2,
  pirate_shout: 1.4, goat_bleat: 0.6, bat_squeak: 0.25, root_burst: 0.15, golem_step: 0.3, crow_caw: 0.6,
  kite_flap: 0.3, elite_roar: 2, boss_roar: 1, eel_cry: 1, gun_fire: 0.06, bomb_fuse: 0, thunder: 0.15,
  practice_kite_hit: 0,
  xp: 0.35, level_up: 0.5, coin: 0.12, loot: 0.08, loot_rare: 0.15, hurt: 0.15, quest_update: 0.4,
  ui_equip: 0.1, talk_blip: 0.08, tonic: 0.2,
};
const DEFAULT_GAP = 0.03;
const BELFRY_RESPONSE = { x: GREAT_UPDRAFT.x, y: GREAT_UPDRAFT.y0 + GREAT_UPDRAFT.r, z: GREAT_UPDRAFT.z };

interface Cue {
  name: SfxName;
  volume?: number;
  pitch?: number;
  power?: number;
}

/** Enemy tells / attack sounds, keyed `${kind}:${attackId}`. */
const ATTACK_SFX: Record<string, { windup?: Cue; active?: Cue }> = {
  'goat:ram': { windup: { name: 'goat_bleat' }, active: { name: 'goat_charge' } },
  'goat:butt': { windup: { name: 'goat_bleat', volume: 0.6, pitch: 1.1 } },
  'wisp:puff': { windup: { name: 'wisp_chime' }, active: { name: 'wisp_puff', volume: 0.7 } },
  'kiteRaider:combo': { windup: { name: 'pirate_shout', volume: 0.8 } },
  'kiteRaider:crosscut': { windup: { name: 'gale_draw', volume: 0.58 }, active: { name: 'glaive_swing', pitch: 0.82 } },
  'deckhand:slash2': { windup: { name: 'pirate_shout', volume: 0.7 } },
  'gunner:bash': { windup: { name: 'pirate_shout', volume: 0.6 } },
  'gunner:shot': { windup: { name: 'rifle_ready' }, active: { name: 'gun_fire' } },
  'gunner:bomb': { windup: { name: 'powder_lift', pitch: 0.85 } },
  'bombardier:bomb': { windup: { name: 'powder_lift' } },
  'brute:slam': { windup: { name: 'pirate_shout', pitch: 0.75 }, active: { name: 'golem_slam', power: 0.7 } },
  'brute:swing': { active: { name: 'maul_swing', pitch: 0.85 } },
  'skyray:swoop': { windup: { name: 'ray_whoosh' } },
  'gloomwing:bite': { windup: { name: 'bat_squeak' } },
  'gloomwing:brood_screech': { windup: { name: 'bat_squeak', volume: 1.15, pitch: 0.68 }, active: { name: 'ray_whoosh', pitch: 1.18, volume: 0.72 } },
  'rootling:hop': { windup: { name: 'root_burst', volume: 0.5 } },
  'sentinel:punch': { windup: { name: 'golem_step' } },
  'sentinel:slam': { windup: { name: 'golem_step' }, active: { name: 'golem_slam' } },
  'stormcrow:dive': { windup: { name: 'crow_caw' } },
  'stormcrow:spit': { windup: { name: 'crow_caw', volume: 0.5 }, active: { name: 'thunder', volume: 0.7 } },
  'stormcrow:shrine_gust': { windup: { name: 'crow_caw', pitch: 0.81 }, active: { name: 'gale_burst', volume: 0.77 } },
  'keelwarden:fist': { windup: { name: 'golem_step', pitch: 0.7 }, active: { name: 'boss_slam' } },
  'keelwarden:sweep': { windup: { name: 'golem_step', pitch: 0.7 }, active: { name: 'boss_slam', power: 0.6 } },
  'grask:anchor': { windup: { name: 'rigging_pull' }, active: { name: 'maul_swing', pitch: 0.7 } },
  'grask:chain': { windup: { name: 'pirate_shout', pitch: 0.7 }, active: { name: 'whirl', pitch: 0.8 } },
  'grask:leap': { windup: { name: 'pirate_shout', pitch: 0.7 }, active: { name: 'boss_slam' } },
  'grask:kegs': { windup: { name: 'powder_lift', volume: 1.13, pitch: 0.76 } },
  'vane:dash': { windup: { name: 'gale_draw', pitch: 1.16, power: 0.25 }, active: { name: 'gale_burst', pitch: 1.18, volume: 0.66 } },
  'vane:whirl': { windup: { name: 'rigging_pull', volume: 0.57, pitch: 1.28 }, active: { name: 'whirl' } },
  'vane:hawks': { windup: { name: 'hawk_cry', volume: 0.74 }, active: { name: 'thunder', pitch: 1.1, volume: 0.47 } },
  'vane:gust': { windup: { name: 'boss_roar', volume: 0.6 }, active: { name: 'gust', power: 1 } },
  'vane:gale_sweep': { windup: { name: 'gale_draw', power: 1 }, active: { name: 'gale_burst', power: 1 } },
  'zephra:breath': { windup: { name: 'eel_cry' }, active: { name: 'thunder' } },
  'zephra:rain': { windup: { name: 'eel_cry', volume: 0.6 }, active: { name: 'lightning' } },
  'zephra:tail': { windup: { name: 'eel_cry', volume: 0.5 }, active: { name: 'boss_slam' } },
};

/** Melee weapon tag → impact sound (projectile impacts come from projectileHit). */
const MELEE_HIT: Record<string, Cue> = {
  fan: { name: 'fan_hit' },
  glaive: { name: 'glaive_hit' },
  whirl: { name: 'glaive_hit' },
  maul: { name: 'glaive_hit', pitch: 0.7, power: 1 },
  plunge: { name: 'glaive_hit', pitch: 0.8, power: 1 },
};

const STONE = new Set<string>(['sentinel', 'keelwarden']);
export function bindAudio(audio: AudioSink, bus: Emitter<GameEvents> = defaultBus, opts: BindAudioOptions = {}): () => void {
  const now = opts.now ?? (() => performance.now() / 1000);
  const last: Partial<Record<SfxName, number>> = {};
  const knocked = new WeakSet<Enemy>();
  const latch = new Vector3();
  function whistle(e: Enemy) {
    const i = e.fx.openLock;
    if (i >= 0 && i < CAMPAIGN_CHIMES.length) play('captive_wind', zephraLockPos(e, i, latch), {power:i*.5});
  }
  const po: PlayOpts = {};

  function play(name: SfxName, pos?: { x: number; y: number; z: number }, cue?: Partial<Cue>, focus?: PlayOpts['focus']): void {
    const t = now();
    const prev = last[name];
    if (prev !== undefined && t - prev < (GAP[name] ?? DEFAULT_GAP)) return;
    last[name] = t;
    po.pos = pos;
    po.volume = cue?.volume;
    po.pitch = cue?.pitch;
    po.power = cue?.power;
    po.focus = focus;
    audio.play(name, po);
  }

  // ── beats coalesced over one emit chain ──
  let queued = false;
  let wantCoin = false;
  let wantQuestUpdate = false;
  let sawLoot = false;
  let sawQuestBeat = false;
  let reachUnread: number | undefined;
  let clearedReach = false;
  let quietReach = false;
  const flush = () => {
    queued = false;
    if (wantCoin && !sawLoot) play('coin');
    if (wantQuestUpdate && !sawQuestBeat) play('quest_update');
    if (reachUnread !== undefined) {
      if (clearedReach && reachUnread > 0 && !quietReach) audio.setReachUnread?.(0);
      audio.setReachUnread?.(reachUnread, quietReach);
    }
    reachUnread = undefined;
    clearedReach = false;
    quietReach = false;
    wantCoin = wantQuestUpdate = sawLoot = sawQuestBeat = false;
  };
  const later = () => {
    if (queued) return;
    queued = true;
    queueMicrotask(flush);
  };

  const offs: (() => void)[] = [];
  const on = <K extends keyof GameEvents>(k: K, fn: (p: GameEvents[K]) => void) => offs.push(bus.on(k, fn));

  // ───────────────────────── combat ─────────────────────────
  on('enemyHit', (p) => {
    const e = p.enemy;
    if (!p.fromPlayer || e.kind === 'zephra') return;
    const power = Math.min(1, Math.max(0.2, p.amount / Math.max(1, e.maxHp) * 3 + p.shove / 40));
    if (p.tag === 'fan_reversal' || p.tag === 'harrow_reversal') play('wind_return', p.pos);
    const melee = MELEE_HIT[p.tag];
    if (STONE.has(e.kind)) play('hit_stone', p.pos, { power, volume: melee ? 1 : 0.6 });
    else if (melee) play(melee.name, p.pos, { pitch: melee.pitch, power: melee.power ?? power });
    if (p.crit) play('hit_crit', p.pos, { power });
  });

  on('enemyKilled', (p) => {
    const e = p.enemy;
    play('enemy_die', p.pos, { pitch: e.rank === 'boss' ? 0.6 : e.rank === 'elite' ? 0.8 : 1, power: e.rank === 'normal' ? 0.5 : 1 });
    if (p.knockedOff && !knocked.has(e)) {
      knocked.add(e);
      play('knock_off', p.pos);
    }
    if (e.kind === 'vane') play('three_winds');
    else if (e.rank === 'boss') audio.sting('victory');
  });

  on('enemyLeftEdge', (p) => {
    if (knocked.has(p.enemy)) return;
    knocked.add(p.enemy);
    play('knock_off', p.enemy.pos);
  });

  on('ramFenceBroken',({point})=>play('rail_split',point));
  on('puffReversed',({origin})=>play('wind_return',origin,{pitch:1.126}));
  on('kiteRaiderLanded', ({enemy, point}) => play('kite_touchdown', point, { power: enemy.platform ? 1 : 0.25 }));
  on('practiceKiteHit', ({ pos, index, charge }) => {
    play('practice_kite_hit', pos, { power: 0.45 + charge * 0.55, pitch: 1 + (index % 3) * 0.076 });
  });
  on('galeSignal', ({point, stage}) => {
    if (stage === 'vane') {
      play('rigging_latch', point, { power: 1, pitch: .83 });
      play('wind_return', point, { power: 1, pitch: 1.146, volume: .82 });
    } else {
      play('gale_burst', point, { power: .89, pitch: .736, volume: .84 });
      play('practice_kite_hit', point, { power: .72, pitch: 1.13, volume: .8 });
    }
  });
  on('arenaMechanismOpened', ({action, point}) => {
    const gale = action === 'crown_gale_vane';
    play('rigging_latch', point, { power: 1, pitch: gale ? 1.05 : 0.72 });
    play('wind_return', point, { power: 1, pitch: gale ? 0.8 : 0.67, volume: 0.75 });
  });
  on('enemyAttack', (p) => {
    if (p.enemy.kind==='zephra' && p.phase==='windup') whistle(p.enemy);
    const a = ATTACK_SFX[`${p.enemy.kind}:${p.attackId}`]?.[p.phase];
    if (a) play(a.name, p.enemy.pos, a, p.phase === 'windup' ? 'tell' : undefined);
  });

  on('enemySpawned', (p) => {
    const e = p.enemy;
    if (e.rank === 'elite') play('elite_roar', e.pos);
    if (e.kind === 'kiteRaider' && e.fx.kite === 1) play('kite_flap', e.pos);
    else if (e.kind === 'rootling' && e.attackId === 'burst') play('root_burst', e.pos);
  });

  on('projectileArmed', ({pos}) => play('bomb_fuse', pos));
  on('projectileHit', (p) => {
    if (p.lock) {
      if (p.lock !== 'broken') play('collar_impact', p.pos, { power: p.lock === 'closed' ? 0.2 : 0.82 });
      return;
    }
    switch (p.p.kind) {
      case 'bolt':
        play('bolt_hit', p.pos, { power: Math.max(0.3, p.p.charge) });
        break;
      case 'hawk':
        play('hawk_hit', p.pos);
        break;
      case 'spark':
        play('bolt_hit', p.pos, { volume: 0.55, pitch: 1.35, power: 0.3 });
        break;
      case 'enemyBomb':
        play('explosion', p.pos, { power: 1 });
        break;
      case 'enemyPuff':
        play('wisp_puff', p.pos, { volume: 0.6 });
        break;
      case 'lightning':
        play('lightning', p.pos, { volume: 0.5 });
        break;
      case 'enemyShot':
        if (!p.hitPlayer) play('bolt_hit', p.pos, { volume: 0.35, pitch: 0.8 });
        break;
    }
  });

  on('bossPhase', (p) => {
    const e = p.enemy;
    if (p.phase <= 0) return;
    if (e.kind === 'zephra') {
      if (p.phase === 2) whistle(e);
      play('eel_cry', e.pos, { power: 1, volume: .73 });
      return;
    }
    play('boss_roar', e.pos, { power: 1 });
    if (p.phase === 1) audio.sting('bossIntro');
  });

  // ───────────────────────── rpg ─────────────────────────
  let chimes = 0;
  on('itemAdded', ({ itemId }) => {
    const got = CAMPAIGN_CHIMES.find(chime => chime === itemId);
    if (!got) return;
    const next = chimes | chimeMask([got]);
    if (next === chimes) return;
    chimes = next;
    audio.setChimes?.(chimes);
    play(got);
  });
  on('zephraLockBroken', ({index, pos}) => {
    play('chain_break', pos, { power: 1 });
    if (CAMPAIGN_CHIMES[index]) play(CAMPAIGN_CHIMES[index], pos, { volume: 1.15 });
  });
  const levelPhrase=()=>{
    audio.sting('levelUp');
    play('level_up');
  };
  on('levelUp', () => opts.presentLevel ? opts.presentLevel(levelPhrase) : levelPhrase());
  on('xpGained', () => play('xp'));
  on('lootCollected', (p) => {
    sawLoot = true;
    later();
    const r = p.rarity;
    if (r === 'rare' || r === 'epic' || r === 'legendary') play('loot_rare', undefined, { power: r === 'rare' ? 0.6 : 1 });
    else if (r) play('loot');
    else play('coin');
  });
  on('marksChanged', (p) => {
    if (p.delta <= 0) return;
    wantCoin = true;
    later();
  });
  on('questStarted', ({ questId }) => {
    sawQuestBeat = true;
    later();
    if (questId !== 'mq04' && questId !== 'mq07') play('quest_accept');
  });
  on('questUpdated', () => {
    wantQuestUpdate = true;
    later();
  });
  on('questStepChanged', () => {
    wantQuestUpdate = true;
    later();
  });
  on('questCompleted', ({ questId }) => {
    sawQuestBeat = true;
    later();
    // The Windfall calm and the opening updraft carry their own responses.
    if (questId === 'mq03' || questId === 'mq06') return;
    if (questId === 'mq10') {
      audio.sting('homecoming');
      return;
    }
    play('quest_complete');
    audio.sting('questComplete');
  });
  on('playerDamaged', (p) => {
    if (p.source === 'cloud') return; // cloud_catch covers it
    play('hurt', undefined, { power: Math.min(1, Math.max(0.2, (p.amount / Math.max(1, p.maxHp)) * 6)) });
  });
  on('playerDied', () => {
    play('death');
    audio.sting('death');
  });
  on('collectibleFound', (p) => {
    if (p.kind === 'cache') play('chest_open');
    else play('chime_collect');
    if (p.kind === 'vista') audio.sting('vista');
  });
  on('shrineUnlocked', () => play('shrine_light'));
  on('unlocked', ({ id }) => {
    if (id === 'great_updraft') play('belfry_wake', BELFRY_RESPONSE);
  });
  on('equipmentChanged', () => play('ui_equip'));
  on('itemUsed', (p) => play('tonic', undefined, p.effect === 'stamina' ? { pitch: 1.3 } : undefined));
  on('dialogChanged', (p) => {
    audio.setDialogue?.(!!p.view);
    if (p.view) play('talk_blip');
  });
  on('reachChanged', ({ unread }) => {
    reachUnread = unread;
    if (unread === 0) clearedReach = true;
    later();
  });
  on('flagChanged', ({ flag }) => {
    if (flag !== 'reach_muted') return;
    quietReach = true;
    later();
  });
  on('rpgRestored', ({ ownedChimes = [] }) => {
    chimes = chimeMask(ownedChimes);
    audio.setChimes?.(chimes);
    quietReach = true;
    audio.setDialogue?.(false);
    later();
  });
  on('happeningStarted', ({ id }) => {
    if (id !== 'merchant_balloon' && id !== 'mossback_song') audio.sting('discover');
  });

  // ───────────────────────── world ─────────────────────────
  on('locationReached', ({ id }) => audio.setSoundPlace?.(id, true));
  on('zoneLeft', ({ id }) => audio.setSoundPlace?.(id, false));
  on('ferryTieSecured', ({at, final}) => play('rigging_latch', at, { power: final ? 1 : 0.45, volume: final ? 1.15 : 1 }));
  on('kitewickPhase', ({phase}) => {
    if (phase === 'unfurling') play('kitewright');
    else if (phase === 'sailing') play('village_lift');
    else if (phase === 'berth' || phase === 'broadside') play('ferry_horn',undefined,{volume:.65});
    else if (phase === 'returning') play('whale_song',undefined,{volume:.54});
    else if (phase === 'moored') play('bell_toll',undefined,{volume:.45,pitch:1.4});
  });
  on('windRoad', ({status,reason}) => {
    if(status==='woven')play('thread_taut');
    else if(status==='armed')play('kite_flap');
    else if(status==='arrived')play('chime_collect',undefined,{volume:.42});
    else if(reason!=='cancelled')play('bridge_creak',undefined,{volume:.32});
  });
  on('playerFell', () => play('cloud_catch'));
  on('playerRespawned', () => play('respawn'));

  return () => {
    for (const off of offs) off();
    offs.length = 0;
  };
}

// ───────────────────────── music moods ─────────────────────────

export type Tier = 'low' | 'road' | 'high' | 'crown';

export interface MoodContext {
  inCombat: boolean;
  bossActive: boolean;
  tier: Tier;
  inVillage: boolean;
  inDungeon: boolean;
  flying: boolean;
  title: boolean;
  victory: boolean;
}

const TIER_MOOD: Record<Tier, MusicMood> = { low: 'underglow', road: 'explore', high: 'heights', crown: 'crown' };

/** Stateless mapping, highest priority first. */
export function musicMoodFor(ctx: MoodContext): MusicMood {
  if (ctx.title) return 'title';
  if (ctx.victory) return 'victory';
  if (ctx.bossActive) return 'boss';
  if (ctx.inCombat) return 'combat';
  if (ctx.inDungeon) return 'dungeon';
  if (ctx.flying) return 'flight';
  if (ctx.inVillage) return 'village';
  return TIER_MOOD[ctx.tier];
}

/** Seconds the combat / boss score keeps playing after the fight goes quiet. */
export const COMBAT_HOLD = 4;
/** Seconds an ambient mood must be wanted before it replaces another ambient mood. */
export const AMBIENT_SETTLE = 1;

/**
 * Stateful wrapper: combat and boss start at once and are held for
 * COMBAT_HOLD seconds after they end (no flapping between swings); ambient
 * moods (explore / flight / village …) settle for AMBIENT_SETTLE seconds so
 * a short hop off the board does not restart the score. Title and victory
 * always switch at once.
 */
export class MoodDirector {
  mood: MusicMood = 'none';
  private hold = 0;
  private pending: MusicMood = 'none';
  private pendingT = 0;

  update(dt: number, ctx: MoodContext): MusicMood {
    const want = musicMoodFor(ctx);
    if (want === 'boss' || want === 'combat') {
      // boss outranks combat while both are held
      if (!(this.mood === 'boss' && want === 'combat' && this.hold > 0)) this.mood = want;
      if (want === this.mood) this.hold = COMBAT_HOLD;
      else this.hold -= dt;
      this.pending = want;
      this.pendingT = 0;
      return this.mood;
    }
    const urgent = want === 'title' || want === 'victory';
    if (!urgent && this.hold > 0) {
      this.hold -= dt;
      if (this.hold > 0) return this.mood;
      this.mood = want; // the fight is over: straight back to the ambient score
      this.pending = want;
      this.pendingT = 0;
      return this.mood;
    }
    this.hold = 0;
    if (want === this.mood) {
      this.pending = want;
      this.pendingT = 0;
      return this.mood;
    }
    if (want !== this.pending) {
      this.pending = want;
      this.pendingT = 0;
    } else {
      this.pendingT += dt;
    }
    if (urgent || this.mood === 'none' || this.mood === 'title' || this.mood === 'victory' || this.pendingT >= AMBIENT_SETTLE) {
      this.mood = want;
      this.pendingT = 0;
    }
    return this.mood;
  }

  /** Forget held / pending state (e.g. after a respawn or load). */
  reset(): void {
    this.mood = 'none';
    this.hold = 0;
    this.pending = 'none';
    this.pendingT = 0;
  }
}
